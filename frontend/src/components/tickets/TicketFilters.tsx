"use client";

import { useTicketStore } from "@/store/useTicketStore";
import { LayoutList, Kanban, X } from "lucide-react";
import clsx from "clsx";

export function TicketFilters() {
  const { viewMode, setViewMode, filters, setFilter, clearFilters } = useTicketStore();

  return (
    <div className="flex flex-wrap items-center gap-3 mb-6">
      {/* Toggle vista */}
      <div className="flex border border-gray-200 rounded-lg overflow-hidden">
        <button
          onClick={() => setViewMode("list")}
          className={clsx("flex items-center gap-1 px-3 py-2 text-sm transition-colors", {
            "bg-red-600 text-white": viewMode === "list",
            "bg-white text-gray-600 hover:bg-gray-50": viewMode !== "list",
          })}
        >
          <LayoutList className="w-4 h-4" />
          Lista
        </button>
        <button
          onClick={() => setViewMode("kanban")}
          className={clsx("flex items-center gap-1 px-3 py-2 text-sm transition-colors", {
            "bg-red-600 text-white": viewMode === "kanban",
            "bg-white text-gray-600 hover:bg-gray-50": viewMode !== "kanban",
          })}
        >
          <Kanban className="w-4 h-4" />
          Kanban
        </button>
      </div>

      {/* Filtro estado */}
      <select
        value={filters.status ?? ""}
        onChange={(e) => setFilter("status", e.target.value || undefined)}
        className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white text-gray-700"
      >
        <option value="">Todos los estados</option>
        <option value="open">Abierto</option>
        <option value="in_progress">En progreso</option>
        <option value="in_review">En revisión</option>
        <option value="closed">Cerrado</option>
      </select>

      {/* Filtro prioridad */}
      <select
        value={filters.priority ?? ""}
        onChange={(e) => setFilter("priority", e.target.value || undefined)}
        className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white text-gray-700"
      >
        <option value="">Todas las prioridades</option>
        <option value="low">Baja</option>
        <option value="medium">Media</option>
        <option value="high">Alta</option>
        <option value="critical">Crítica</option>
      </select>

      {/* Limpiar filtros */}
      {(filters.status || filters.priority) && (
        <button
          onClick={clearFilters}
          className="flex items-center gap-1 text-sm text-gray-500 hover:text-red-600 transition-colors"
        >
          <X className="w-4 h-4" />
          Limpiar
        </button>
      )}
    </div>
  );
}