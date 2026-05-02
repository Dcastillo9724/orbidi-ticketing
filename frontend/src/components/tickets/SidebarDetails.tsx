"use client";

import { useState, useEffect } from "react";
import { Ticket } from "@/types";
import { useTicketOptions } from "@/hooks/useTicketOptions";
import Swal from "sweetalert2";

interface Props {
  ticket: Ticket;
  users: any[];
  onSave: (data: object) => void;
  isSaving: boolean;
  onDelete?: () => void;
  currentUserId?: string;
}

export function SidebarDetails({ ticket, users, onSave, isSaving, onDelete, currentUserId }: Props) {
  const { statuses, priorities } = useTicketOptions();
  const [status, setStatus] = useState(ticket.status);
  const [priority, setPriority] = useState(ticket.priority);
  const [assigneeId, setAssigneeId] = useState(ticket.assignee_id ?? "");

  useEffect(() => {
    setStatus(ticket.status);
    setPriority(ticket.priority);
    setAssigneeId(ticket.assignee_id ?? "");
  }, [ticket]);

  const confirm = async (message: string, onConfirm: () => void, onCancel: () => void) => {
    const result = await Swal.fire({
      title: "¿Confirmar cambio?",
      text: message,
      icon: "question",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Sí, guardar",
      cancelButtonText: "Cancelar",
    });
    if (result.isConfirmed) {
      onConfirm();
    } else {
      onCancel();
    }
  };

  const handleStatusChange = (newValue: string) => {
    const oldLabel = statuses.find((s: any) => s.value === status)?.label ?? status;
    const newLabel = statuses.find((s: any) => s.value === newValue)?.label ?? newValue;
    setStatus(newValue as any);
    confirm(
      `Cambiar estado de "${oldLabel}" a "${newLabel}"`,
      () => onSave({ status: newValue }),
      () => setStatus(ticket.status),
    );
  };

  const handlePriorityChange = (newValue: string) => {
    const oldLabel = priorities.find((p: any) => p.value === priority)?.label ?? priority;
    const newLabel = priorities.find((p: any) => p.value === newValue)?.label ?? newValue;
    setPriority(newValue as any);
    confirm(
      `Cambiar prioridad de "${oldLabel}" a "${newLabel}"`,
      () => onSave({ priority: newValue }),
      () => setPriority(ticket.priority),
    );
  };

  const handleAssigneeChange = (newValue: string) => {
    const oldName = users.find((u: any) => u.id === assigneeId)?.name ?? "Sin asignar";
    const newName = users.find((u: any) => u.id === newValue)?.name ?? "Sin asignar";
    setAssigneeId(newValue);
    confirm(
      `Reasignar ticket de "${oldName}" a "${newName}"`,
      () => onSave({ assignee_id: newValue || null }),
      () => setAssigneeId(ticket.assignee_id ?? ""),
    );
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-4">
      <h2 className="font-semibold text-gray-800">Detalles</h2>

      <div>
        <label className="text-xs text-gray-500 mb-1 block">Estado</label>
        <select
          value={status}
          onChange={(e) => handleStatusChange(e.target.value)}
          disabled={isSaving}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm disabled:opacity-50"
        >
          {statuses.map((s: any) => (
            <option key={s.value} value={s.value}>{s.label}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-xs text-gray-500 mb-1 block">Prioridad</label>
        <select
          value={priority}
          onChange={(e) => handlePriorityChange(e.target.value)}
          disabled={isSaving}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm disabled:opacity-50"
        >
          {priorities.map((p: any) => (
            <option key={p.value} value={p.value}>{p.label}</option>
          ))}
        </select>
      </div>

      <div>
        <label className="text-xs text-gray-500 mb-1 block">Asignado a</label>
        <select
          value={assigneeId}
          onChange={(e) => handleAssigneeChange(e.target.value)}
          disabled={isSaving}
          className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm disabled:opacity-50"
        >
          <option value="">Sin asignar</option>
          {users.map((u: any) => (
            <option key={u.id} value={u.id}>{u.name}</option>
          ))}
        </select>
      </div>

      <div className="pt-2 border-t border-gray-100 space-y-2">
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Autor</label>
          <p className="text-sm text-gray-800">{ticket.author.name}</p>
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Creado</label>
          <p className="text-sm text-gray-800">
            {new Date(ticket.created_at).toLocaleDateString("es-CO")}
          </p>
        </div>
        <div>
          <label className="text-xs text-gray-500 mb-1 block">Actualizado</label>
          <p className="text-sm text-gray-800">
            {new Date(ticket.updated_at).toLocaleDateString("es-CO")}
          </p>
        </div>
      </div>

      {currentUserId === ticket.author_id && onDelete && (
        <div className="pt-2 border-t border-gray-100">
          <button
            onClick={onDelete}
            className="w-full text-sm text-red-500 hover:text-red-700 hover:bg-red-50 py-2 rounded-lg transition-colors"
          >
            Eliminar ticket
          </button>
        </div>
      )}
    </div>
  );
}