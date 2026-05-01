import { Ticket } from "@/types";
import { clsx } from "clsx";
import Link from "next/link";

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

export function TicketCard({ ticket }: { ticket: Ticket }) {
  return (
    <Link href={`/dashboard/tickets/${ticket.id}`}>
      <div className="bg-white rounded-xl border border-gray-200 p-4 hover:shadow-md transition-shadow cursor-pointer">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-medium text-gray-900 text-sm line-clamp-2">{ticket.title}</h3>
          <span className={clsx("text-xs px-2 py-0.5 rounded-full font-medium shrink-0", PRIORITY_COLORS[ticket.priority])}>
            {ticket.priority}
          </span>
        </div>

        {ticket.description && (
          <p className="text-xs text-gray-500 line-clamp-2 mb-3">{ticket.description}</p>
        )}

        <div className="flex items-center justify-between">
          <span className={clsx("text-xs px-2 py-0.5 rounded-full font-medium", STATUS_COLORS[ticket.status])}>
            {STATUS_LABELS[ticket.status]}
          </span>
          {ticket.assignee && (
            <span className="text-xs text-gray-500">{ticket.assignee.name}</span>
          )}
        </div>
      </div>
    </Link>
  );
}