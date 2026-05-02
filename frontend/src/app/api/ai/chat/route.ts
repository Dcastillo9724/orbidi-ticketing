import Anthropic from "@anthropic-ai/sdk";
import { auth } from "@/lib/auth";
import { NextRequest, NextResponse } from "next/server";

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY!,
});

const BACKEND_URL = process.env.BACKEND_INTERNAL_URL || process.env.NEXT_PUBLIC_API_URL;

// Tools que el asistente puede usar
const tools: Anthropic.Tool[] = [
  {
    name: "get_tickets",
    description: "Obtiene la lista de tickets. Puede filtrar por estado, prioridad o asignado.",
    input_schema: {
      type: "object" as const,
      properties: {
        status: { type: "string", enum: ["open", "in_progress", "in_review", "closed"], description: "Filtrar por estado" },
        priority: { type: "string", enum: ["low", "medium", "high", "critical"], description: "Filtrar por prioridad" },
      },
      required: [],
    },
  },
  {
    name: "get_ticket",
    description: "Obtiene el detalle de un ticket específico por su ID.",
    input_schema: {
      type: "object" as const,
      properties: {
        ticket_id: { type: "string", description: "ID del ticket" },
      },
      required: ["ticket_id"],
    },
  },
  {
    name: "create_ticket",
    description: "Crea un nuevo ticket.",
    input_schema: {
      type: "object" as const,
      properties: {
        title: { type: "string", description: "Título del ticket" },
        description: { type: "string", description: "Descripción del ticket" },
        priority: { type: "string", enum: ["low", "medium", "high", "critical"], description: "Prioridad" },
      },
      required: ["title"],
    },
  },
  {
    name: "update_ticket",
    description: "Actualiza el estado, prioridad o asignado de un ticket.",
    input_schema: {
      type: "object" as const,
      properties: {
        ticket_id: { type: "string", description: "ID del ticket" },
        status: { type: "string", enum: ["open", "in_progress", "in_review", "closed"], description: "Nuevo estado" },
        priority: { type: "string", enum: ["low", "medium", "high", "critical"], description: "Nueva prioridad" },
        assignee_id: { type: "string", description: "ID del usuario a asignar" },
      },
      required: ["ticket_id"],
    },
  },
  {
    name: "add_comment",
    description: "Añade un comentario a un ticket.",
    input_schema: {
      type: "object" as const,
      properties: {
        ticket_id: { type: "string", description: "ID del ticket" },
        content: { type: "string", description: "Contenido del comentario" },
      },
      required: ["ticket_id", "content"],
    },
  },
  {
    name: "get_users",
    description: "Obtiene la lista de usuarios del sistema.",
    input_schema: {
      type: "object" as const,
      properties: {},
      required: [],
    },
  },
];

async function callBackend(endpoint: string, method: string, token: string, body?: object) {
  const res = await fetch(`${BACKEND_URL}${endpoint}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  return res.json();
}

async function executeTool(name: string, input: any, token: string): Promise<string> {
  try {
    switch (name) {
      case "get_tickets": {
        const params = new URLSearchParams();
        if (input.status) params.append("status", input.status);
        if (input.priority) params.append("priority", input.priority);
        const data = await callBackend(`/api/tickets/?${params}`, "GET", token);
        if (!data.length) return "No se encontraron tickets con esos filtros.";
        return JSON.stringify(data.map((t: any) => ({
          id: t.id,
          title: t.title,
          status: t.status,
          priority: t.priority,
          author: t.author?.name,
          assignee: t.assignee?.name ?? "Sin asignar",
        })));
      }
      case "get_ticket": {
        const data = await callBackend(`/api/tickets/${input.ticket_id}`, "GET", token);
        return JSON.stringify(data);
      }
      case "create_ticket": {
        const data = await callBackend("/api/tickets/", "POST", token, input);
        return `Ticket creado exitosamente con ID: ${data.id} — "${data.title}"`;
      }
      case "update_ticket": {
        const { ticket_id, ...updateData } = input;
        const data = await callBackend(`/api/tickets/${ticket_id}`, "PATCH", token, updateData);
        return `Ticket "${data.title}" actualizado exitosamente.`;
      }
      case "add_comment": {
        await callBackend(`/api/tickets/${input.ticket_id}/comments/`, "POST", token, {
          content: input.content,
        });
        return `Comentario añadido al ticket ${input.ticket_id}.`;
      }
      case "get_users": {
        const data = await callBackend("/api/users/", "GET", token);
        return JSON.stringify(data.map((u: any) => ({ id: u.id, name: u.name, email: u.email })));
      }
      default:
        return "Tool no reconocida.";
    }
  } catch (e) {
    return `Error ejecutando ${name}: ${e}`;
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.backendToken) {
    return NextResponse.json({ error: "No autenticado" }, { status: 401 });
  }

  const { messages } = await req.json();

  // Agentic loop — Claude puede usar múltiples tools en secuencia
  const anthropicMessages = [...messages];
  let finalText = "";
  const actions: string[] = [];

  while (true) {
    const response = await anthropic.messages.create({
        model: "claude-haiku-4-5",
        max_tokens: 1024,
        system: `Eres un asistente de gestión de tickets para Orbidi.
        Ayudas a los usuarios a consultar, crear y gestionar tickets en lenguaje natural.
        Responde siempre en español y de forma conversacional.

        REGLAS DE FORMATO:
        - Los tickets tienen un número secuencial (ticket_number) — úsalo siempre como "#1", "#2", etc.
        - Para listas de tickets usa: "#Número — **Título** (Estado · Prioridad · Asignado a Nombre)"
        - Para usuarios usa formato simple: "**Nombre** — email"
        - Evita mostrar UUIDs completos
        - Sé conciso y amigable
        - Confirma acciones claramente mencionando el número del ticket`,
        tools,
        messages: anthropicMessages,
    });

    anthropicMessages.push({ role: "assistant", content: response.content });

    if (response.stop_reason === "end_turn") {
      finalText = response.content
        .filter((b) => b.type === "text")
        .map((b) => (b as any).text)
        .join("\n");
      break;
    }

    if (response.stop_reason === "tool_use") {
      const toolResults: Anthropic.MessageParam = {
        role: "user",
        content: [],
      };

      for (const block of response.content) {
        if (block.type === "tool_use") {
          actions.push(`🔧 Ejecutando: **${block.name}**`);
          const result = await executeTool(block.name, block.input, session.backendToken);
          (toolResults.content as any[]).push({
            type: "tool_result",
            tool_use_id: block.id,
            content: result,
          });
        }
      }

      anthropicMessages.push(toolResults);
    } else {
      break;
    }
  }

  return NextResponse.json({ text: finalText, actions });
}