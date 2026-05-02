"use client";

import { useState, useRef, useEffect } from "react";
import { Bot, Send, X, Minimize2, Maximize2, Loader2 } from "lucide-react";
import clsx from "clsx";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useQueryClient } from "@tanstack/react-query";

interface Message {
  role: "user" | "assistant";
  content: string;
  actions?: string[];
}

const SUGGESTIONS = [
  "Ver tickets abiertos",
  "Tickets de alta prioridad",
  "Crear un ticket de prueba",
  "Ver todos los usuarios",
];

export function AiChat() {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "¡Hola! Soy tu asistente de tickets. Puedo ayudarte a consultar, crear y gestionar tickets. ¿En qué te puedo ayudar?",
    },
  ]);
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const queryClient = useQueryClient();

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  const sendMessage = async (text?: string) => {
    const content = text ?? input;
    if (!content.trim() || loading) return;

    const userMessage: Message = { role: "user", content };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/ai/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: newMessages.map((m) => ({
            role: m.role,
            content: m.content,
          })),
        }),
      });

      const data = await response.json();

      // Si el asistente ejecutó acciones, refrescar los datos
      if (data.actions && data.actions.length > 0) {
        queryClient.invalidateQueries({ queryKey: ["tickets"] });
        queryClient.invalidateQueries({ queryKey: ["notifications"] });
        queryClient.invalidateQueries({ queryKey: ["notifications", "unread"] });
      }

      setMessages([
        ...newMessages,
        {
          role: "assistant",
          content: data.text,
          actions: data.actions,
        },
      ]);
    } catch {
      setMessages([
        ...newMessages,
        { role: "assistant", content: "Ocurrió un error. Intenta de nuevo." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {/* Botón flotante */}
      {!open && (
        <button
          onClick={() => setOpen(true)}
          className="fixed bottom-6 right-6 w-14 h-14 bg-red-600 text-white rounded-full shadow-lg hover:bg-red-700 transition-all flex items-center justify-center z-50 hover:scale-110"
        >
          <Bot className="w-6 h-6" />
        </button>
      )}

      {/* Panel del chat */}
      {open && (
        <div
          className={clsx(
            "fixed bottom-6 right-6 w-96 bg-white rounded-2xl shadow-2xl border border-gray-200 z-50 flex flex-col transition-all",
            minimized ? "h-14" : "h-[560px]"
          )}
        >
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 bg-red-600 rounded-t-2xl shrink-0">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5 text-white" />
              <span className="text-white font-semibold text-sm">Asistente IA</span>
              <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse" />
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setMinimized(!minimized)}
                className="text-white/70 hover:text-white transition-colors"
              >
                {minimized ? <Maximize2 className="w-4 h-4" /> : <Minimize2 className="w-4 h-4" />}
              </button>
              <button
                onClick={() => setOpen(false)}
                className="text-white/70 hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {!minimized && (
            <>
              {/* Mensajes */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4">
                {messages.map((msg, i) => (
                  <div key={i} className={clsx("flex", msg.role === "user" ? "justify-end" : "justify-start")}>
                    <div className={clsx(
                      "max-w-[85%] rounded-2xl px-4 py-2 text-sm",
                      msg.role === "user"
                        ? "bg-red-600 text-white rounded-br-sm"
                        : "bg-gray-100 text-gray-800 rounded-bl-sm"
                    )}>
                      {/* Acciones ejecutadas */}
                      {msg.actions && msg.actions.length > 0 && (
                        <div className="mb-2 pb-2 border-b border-gray-200 space-y-1">
                          {msg.actions.map((action, j) => (
                            <p key={j} className="text-xs text-gray-500 italic">{action}</p>
                          ))}
                        </div>
                      )}

                      {/* Contenido con markdown */}
                      {msg.role === "assistant" ? (
                        <ReactMarkdown
                            remarkPlugins={[remarkGfm]}
                            components={{
                            p: ({ children }) => <p className="mb-2 last:mb-0 leading-relaxed">{children}</p>,
                            strong: ({ children }) => <strong className="font-semibold text-gray-900">{children}</strong>,
                            ul: ({ children }) => <ul className="space-y-1.5 my-2">{children}</ul>,
                            ol: ({ children }) => <ol className="space-y-1.5 my-2 list-none">{children}</ol>,
                            li: ({ children }) => (
                                <li className="flex items-start gap-2 text-sm">
                                <span className="text-red-500 mt-0.5 shrink-0">•</span>
                                <span>{children}</span>
                                </li>
                            ),
                            table: ({ children }) => (
                                <div className="my-2 rounded-lg overflow-hidden border border-gray-200">
                                <table className="text-xs w-full">{children}</table>
                                </div>
                            ),
                            thead: ({ children }) => <thead className="bg-gray-100">{children}</thead>,
                            tbody: ({ children }) => <tbody className="divide-y divide-gray-100">{children}</tbody>,
                            tr: ({ children }) => <tr>{children}</tr>,
                            th: ({ children }) => (
                                <th className="px-3 py-2 text-left font-semibold text-gray-600">{children}</th>
                            ),
                            td: ({ children }) => (
                                <td className="px-3 py-2 text-gray-700">{children}</td>
                            ),
                            code: ({ children }) => (
                                <code className="bg-gray-200 px-1.5 py-0.5 rounded text-xs font-mono">{children}</code>
                            ),
                            a: ({ children, href }) => (
                                <a href={href} className="text-red-600 hover:underline" target="_blank">{children}</a>
                            ),
                            }}
                        >
                          {msg.content}
                        </ReactMarkdown>
                      ) : (
                        <p>{msg.content}</p>
                      )}
                    </div>
                  </div>
                ))}

                {/* Loading */}
                {loading && (
                  <div className="flex justify-start">
                    <div className="bg-gray-100 rounded-2xl rounded-bl-sm px-4 py-3 flex items-center gap-2">
                      <Loader2 className="w-4 h-4 animate-spin text-gray-500" />
                      <span className="text-sm text-gray-500">Pensando...</span>
                    </div>
                  </div>
                )}
                <div ref={bottomRef} />
              </div>

              {/* Sugerencias — solo al inicio, click directo envía */}
              {messages.length === 1 && !loading && (
                <div className="px-4 pb-2">
                  <p className="text-xs text-gray-400 mb-2">Prueba preguntando:</p>
                  <div className="flex flex-wrap gap-2">
                    {SUGGESTIONS.map((suggestion) => (
                      <button
                        key={suggestion}
                        onClick={() => sendMessage(suggestion)}
                        className="text-xs bg-gray-100 hover:bg-red-50 hover:text-red-600 text-gray-600 px-3 py-1.5 rounded-full transition-colors border border-gray-200"
                      >
                        {suggestion}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Input */}
              <div className="px-4 pb-4 flex gap-2 shrink-0">
                <input
                  type="text"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && sendMessage()}
                  placeholder="Escribe un mensaje..."
                  disabled={loading}
                  className="flex-1 border border-gray-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500 disabled:opacity-50"
                />
                <button
                  onClick={() => sendMessage()}
                  disabled={!input.trim() || loading}
                  className="bg-red-600 text-white p-2 rounded-xl hover:bg-red-700 disabled:opacity-50 transition-colors"
                >
                  <Send className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </div>
      )}
    </>
  );
}