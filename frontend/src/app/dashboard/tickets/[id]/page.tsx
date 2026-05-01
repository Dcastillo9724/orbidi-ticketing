"use client";

import { useParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ticketsApi, commentsApi, attachmentsApi, usersApi } from "@/lib/api";
import { useState } from "react";
import { ArrowLeft, Paperclip, Send, Trash2 } from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";
import { Comment, Attachment } from "@/types";

const STATUS_OPTIONS = [
  { value: "open", label: "Abierto" },
  { value: "in_progress", label: "En progreso" },
  { value: "in_review", label: "En revisión" },
  { value: "closed", label: "Cerrado" },
];

const PRIORITY_OPTIONS = [
  { value: "low", label: "Baja" },
  { value: "medium", label: "Media" },
  { value: "high", label: "Alta" },
  { value: "critical", label: "Crítica" },
];

export default function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const [comment, setComment] = useState("");
  const [dragging, setDragging] = useState(false);

  const { data: ticket, isLoading } = useQuery({
    queryKey: ["tickets", id],
    queryFn: () => ticketsApi.getOne(id),
  });

  const { data: comments = [] } = useQuery({
    queryKey: ["comments", id],
    queryFn: () => commentsApi.getAll(id),
  });

  const { data: attachments = [] } = useQuery({
    queryKey: ["attachments", id],
    queryFn: () => attachmentsApi.getAll(id),
  });

  const { data: users = [] } = useQuery({
    queryKey: ["users"],
    queryFn: usersApi.getAll,
  });

  const updateTicket = useMutation({
    mutationFn: (data: object) => ticketsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
  });

  const addComment = useMutation({
    mutationFn: () => commentsApi.create(id, comment),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", id] });
      setComment("");
    },
  });

  const deleteComment = useMutation({
    mutationFn: (commentId: string) => commentsApi.delete(id, commentId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["comments", id] }),
  });

  const uploadAttachment = useMutation({
    mutationFn: (file: File) => attachmentsApi.upload(id, file),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["attachments", id] }),
  });

  const deleteAttachment = useMutation({
    mutationFn: (attachmentId: string) => attachmentsApi.delete(id, attachmentId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["attachments", id] }),
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) uploadAttachment.mutate(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) uploadAttachment.mutate(file);
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600" />
      </div>
    );
  }

  if (!ticket) return <div className="text-center py-16 text-gray-400">Ticket no encontrado</div>;

  return (
    <div className="max-w-4xl mx-auto">
      {/* Back */}
      <Link href="/dashboard/tickets" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 mb-4 transition-colors">
        <ArrowLeft className="w-4 h-4" />
        Volver a tickets
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Columna principal */}
        <div className="lg:col-span-2 space-y-6">
          {/* Título y descripción */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h1 className="text-xl font-bold text-gray-900 mb-2">{ticket.title}</h1>
            <p className="text-gray-600 text-sm">{ticket.description ?? "Sin descripción"}</p>
          </div>

          {/* Adjuntos */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Paperclip className="w-4 h-4" />
              Adjuntos ({attachments.length})
            </h2>

            {/* Drop zone */}
            <div
              onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
              className={clsx(
                "border-2 border-dashed rounded-lg p-4 text-center text-sm text-gray-500 mb-4 transition-colors",
                dragging ? "border-red-400 bg-red-50" : "border-gray-200"
              )}
            >
              Arrastra un archivo aquí o{" "}
              <label className="text-red-600 cursor-pointer hover:underline">
                selecciona uno
                <input type="file" className="hidden" onChange={handleFileChange} />
              </label>
              <p className="text-xs text-gray-400 mt-1">Máximo 10 MB</p>
            </div>

            {/* Lista de adjuntos */}
            {attachments.map((att: Attachment) => (
              <div key={att.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <div>
                  <p className="text-sm font-medium text-gray-800">{att.filename}</p>
                  <p className="text-xs text-gray-400">{formatBytes(att.file_size)}</p>
                </div>
                <button
                  onClick={() => deleteAttachment.mutate(att.id)}
                  className="text-gray-400 hover:text-red-600 transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>

          {/* Comentarios */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="font-semibold text-gray-800 mb-4">
              Comentarios ({comments.length})
            </h2>

            <div className="space-y-4 mb-4">
              {comments.map((c: Comment) => (
                <div key={c.id} className="flex gap-3">
                  <div className="w-8 h-8 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-xs font-bold shrink-0">
                    {c.author.name[0].toUpperCase()}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-800">{c.author.name}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-400">
                          {new Date(c.created_at).toLocaleString("es-CO")}
                        </span>
                        <button
                          onClick={() => deleteComment.mutate(c.id)}
                          className="text-gray-300 hover:text-red-500 transition-colors"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 mt-1">{c.content}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Input comentario */}
            <div className="flex gap-2">
              <input
                type="text"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && comment.trim() && addComment.mutate()}
                placeholder="Escribe un comentario..."
                className="flex-1 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-red-500"
              />
              <button
                onClick={() => addComment.mutate()}
                disabled={!comment.trim() || addComment.isPending}
                className="bg-red-600 text-white px-3 py-2 rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-4 space-y-4">
            <h2 className="font-semibold text-gray-800">Detalles</h2>

            {/* Estado */}
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Estado</label>
              <select
                value={ticket.status}
                onChange={(e) => updateTicket.mutate({ status: e.target.value })}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              >
                {STATUS_OPTIONS.map((s) => (
                  <option key={s.value} value={s.value}>{s.label}</option>
                ))}
              </select>
            </div>

            {/* Prioridad */}
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Prioridad</label>
              <select
                value={ticket.priority}
                onChange={(e) => updateTicket.mutate({ priority: e.target.value })}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              >
                {PRIORITY_OPTIONS.map((p) => (
                  <option key={p.value} value={p.value}>{p.label}</option>
                ))}
              </select>
            </div>

            {/* Asignado */}
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Asignado a</label>
              <select
                value={ticket.assignee_id ?? ""}
                onChange={(e) => updateTicket.mutate({ assignee_id: e.target.value || null })}
                className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm"
              >
                <option value="">Sin asignar</option>
                {users.map((u: any) => (
                  <option key={u.id} value={u.id}>{u.name}</option>
                ))}
              </select>
            </div>

            {/* Autor */}
            <div>
              <label className="text-xs text-gray-500 mb-1 block">Autor</label>
              <p className="text-sm text-gray-800">{ticket.author.name}</p>
            </div>

            {/* Fechas */}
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
        </div>
      </div>
    </div>
  );
}