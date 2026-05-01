"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ticketsApi } from "@/lib/api";
import { useTicketStore } from "@/store/useTicketStore";
import { TicketFilters } from "@/components/tickets/TicketFilters";
import { TicketListView } from "@/components/tickets/TicketListView";
import { KanbanView } from "@/components/kanban/KanbanView";
import { CreateTicketModal } from "@/components/tickets/CreateTicketModal";
import { Plus } from "lucide-react";

export default function TicketsPage() {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const { viewMode, filters } = useTicketStore();

  const { data: tickets = [], isLoading } = useQuery({
    queryKey: ["tickets", filters],
    queryFn: () => ticketsApi.getAll(filters as Record<string, string>),
  });

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Tickets</h1>
          <p className="text-sm text-gray-500">{tickets.length} tickets encontrados</p>
        </div>
        <button
          onClick={() => setShowCreateModal(true)}
          className="flex items-center gap-2 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
        >
          <Plus className="w-4 h-4" />
          Nuevo ticket
        </button>
      </div>

      {/* Filtros y toggle de vista */}
      <TicketFilters />

      {/* Contenido */}
      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600" />
        </div>
      ) : viewMode === "list" ? (
        <TicketListView tickets={tickets} />
      ) : (
        <KanbanView tickets={tickets} />
      )}

      {/* Modal */}
      {showCreateModal && (
        <CreateTicketModal onClose={() => setShowCreateModal(false)} />
      )}
    </div>
  );
}