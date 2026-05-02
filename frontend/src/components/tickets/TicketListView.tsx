"use client";

import { Ticket } from "@/types";
import { useRouter } from "next/navigation";
import { clsx } from "clsx";

const STATUS_LABELS: Record<string, string> = {
  open: "Abierto",
  in_progress: "En progreso",
  in_review: "En revisión",
  closed: "Cerrado",
};

const PRIORITY_COLORS: Record<string, string> = {
  low: "bg-gray-100 text-gray-600",
  medium: "bg-blue-100 text-blue-700",
  high: "bg-orange-100 text-orange-700",
  critical: "bg-red-100 text-red-700",
};

const STATUS_COLORS: Record<string, string> = {
  open: "bg-green-100 text-green-700",
  in_progress: "bg-blue-100 text-blue-700",
  in_review: "bg-yellow-100 text-yellow-700",
  closed: "bg-gray-100 text-gray-600",
};

const PRIORITY_LABELS: Record<string, string> = {
  low: "Baja",
  medium: "Media",
  high: "Alta",
  critical: "Crítica",
};

export function TicketListView({ tickets }: { tickets: Ticket[] }) {
  const router = useRouter();

  if (tickets.length === 0) {
    return (
      <div className="text-center py-16 text-gray-400">
        No hay tickets que mostrar
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
      <table className="w-full text-sm">
        <thead className="bg-gray-50 border-b border-gray-200">
          <tr>
            <th className="text-left px-4 py-3 text-gray-600 font-medium w-16">#</th>
            <th className="text-left px-4 py-3 text-gray-600 font-medium">Título</th>
            <th className="text-left px-4 py-3 text-gray-600 font-medium">Estado</th>
            <th className="text-left px-4 py-3 text-gray-600 font-medium">Prioridad</th>
            <th className="text-left px-4 py-3 text-gray-600 font-medium">Autor</th>
            <th className="text-left px-4 py-3 text-gray-600 font-medium">Asignado</th>
            <th className="text-left px-4 py-3 text-gray-600 font-medium">Actualizado</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {tickets.map((ticket) => (
            <tr
              key={ticket.id}
              onClick={() => router.push(`/dashboard/tickets/${ticket.id}`)}
              className="hover:bg-gray-50 transition-colors cursor-pointer"
            >
              <td className="px-4 py-3 text-gray-400 font-mono text-xs">
                #{ticket.ticket_number}
              </td>
              <td className="px-4 py-3 font-medium text-gray-900">
                {ticket.title}
              </td>
              <td className="px-4 py-3">
                <span className={clsx("text-xs px-2 py-0.5 rounded-full font-medium", STATUS_COLORS[ticket.status])}>
                  {STATUS_LABELS[ticket.status]}
                </span>
              </td>
              <td className="px-4 py-3">
                <span className={clsx("text-xs px-2 py-0.5 rounded-full font-medium", PRIORITY_COLORS[ticket.priority])}>
                  {PRIORITY_LABELS[ticket.priority]}
                </span>
              </td>
              <td className="px-4 py-3 text-gray-600">{ticket.author.name}</td>
              <td className="px-4 py-3 text-gray-600">{ticket.assignee?.name ?? "—"}</td>
              <td className="px-4 py-3 text-gray-500">
                {new Date(ticket.updated_at).toLocaleDateString("es-CO")}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}