"use client";

import { useParams, useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ticketsApi, commentsApi, attachmentsApi, usersApi } from "@/lib/api";
import { useState } from "react";
import { ArrowLeft, Paperclip, Send, Trash2 } from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";
import { Comment, Attachment } from "@/types";
import { AuditLog } from "@/components/tickets/AuditLog";
import { SidebarDetails } from "@/components/tickets/SidebarDetails";
import { useSession } from "next-auth/react";
import Swal from "sweetalert2";

export default function TicketDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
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

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["tickets"] });
    queryClient.invalidateQueries({ queryKey: ["tickets", id] });
    queryClient.invalidateQueries({ queryKey: ["audit", id] });
  };

  const updateTicket = useMutation({
    mutationFn: (data: object) => ticketsApi.update(id, data),
    onSuccess: invalidateAll,
  });

  const deleteTicket = useMutation({
    mutationFn: () => ticketsApi.delete(id),
    onSuccess: () => router.push("/dashboard/tickets"),
  });

  const addComment = useMutation({
    mutationFn: () => commentsApi.create(id, comment),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", id] });
      queryClient.invalidateQueries({ queryKey: ["audit", id] });
      setComment("");
    },
  });

  const deleteComment = useMutation({
    mutationFn: (commentId: string) => commentsApi.delete(id, commentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["comments", id] });
      queryClient.invalidateQueries({ queryKey: ["audit", id] });
    },
  });

  const uploadAttachment = useMutation({
    mutationFn: (file: File) => attachmentsApi.upload(id, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attachments", id] });
      queryClient.invalidateQueries({ queryKey: ["audit", id] });
    },
  });

  const deleteAttachment = useMutation({
    mutationFn: (attachmentId: string) => attachmentsApi.delete(id, attachmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["attachments", id] });
      queryClient.invalidateQueries({ queryKey: ["audit", id] });
    },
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

  const handleDelete = () => {
    Swal.fire({
      title: "¿Eliminar ticket?",
      text: "Esta acción no se puede deshacer",
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#dc2626",
      cancelButtonColor: "#6b7280",
      confirmButtonText: "Sí, eliminar",
      cancelButtonText: "Cancelar",
    }).then((result) => {
      if (result.isConfirmed) deleteTicket.mutate();
    });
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
      <Link href="/dashboard/tickets" className="flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 mb-4 transition-colors">
        <ArrowLeft className="w-4 h-4" />
        Volver a tickets
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Columna principal */}
        <div className="lg:col-span-2 lg:col-start-1 lg:row-start-1 space-y-6">

          {/* Título y descripción */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-mono text-gray-400 bg-gray-100 px-2 py-0.5 rounded">
                #{ticket.ticket_number}
              </span>
            </div>
            <h1 className="text-xl font-bold text-gray-900 mb-3">{ticket.title}</h1>
            <p className="text-gray-600 text-sm">
              {ticket.description ?? <span className="text-gray-400 italic">Sin descripción</span>}
            </p>
          </div>

          {/* Sidebar visible solo en móvil */}
          <div className="lg:hidden">
            <SidebarDetails
              ticket={ticket}
              users={users}
              onSave={(data) => updateTicket.mutate(data)}
              isSaving={updateTicket.isPending}
              currentUserId={session?.backendId}
              onDelete={handleDelete}
            />
          </div>

          {/* Adjuntos */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <Paperclip className="w-4 h-4" />
              Adjuntos ({attachments.length})
            </h2>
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
            {uploadAttachment.isPending && (
              <p className="text-xs text-gray-400 mb-2 animate-pulse">Subiendo archivo...</p>
            )}
            {attachments.map((att: Attachment) => (
              <div key={att.id} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-gray-100 rounded flex items-center justify-center text-xs font-bold text-gray-500">
                    {att.filename.split(".").pop()?.toUpperCase() ?? "?"}
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-800">{att.filename}</p>
                    <p className="text-xs text-gray-400">{formatBytes(att.file_size)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => attachmentsApi.download(id, att.id, att.filename)}
                    className="text-xs text-blue-600 hover:text-blue-800 transition-colors px-2 py-1 border border-blue-200 rounded hover:bg-blue-50"
                  >
                    Descargar
                  </button>
                  <button
                    onClick={() => deleteAttachment.mutate(att.id)}
                    className="text-gray-400 hover:text-red-600 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Comentarios */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h2 className="font-semibold text-gray-800 mb-4">Comentarios ({comments.length})</h2>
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
                        {c.author_id === session?.backendId && (
                          <button
                            onClick={() => deleteComment.mutate(c.id)}
                            className="text-gray-300 hover:text-red-500 transition-colors"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 mt-1">{c.content}</p>
                  </div>
                </div>
              ))}
            </div>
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

          {/* Historial — siempre último */}
          <AuditLog ticketId={id} />
        </div>

        {/* Sidebar — solo desktop */}
        <div className="hidden lg:block lg:col-start-3 lg:row-start-1">
          <SidebarDetails
            ticket={ticket}
            users={users}
            onSave={(data) => updateTicket.mutate(data)}
            isSaving={updateTicket.isPending}
            currentUserId={session?.backendId}
            onDelete={handleDelete}
          />
        </div>

      </div>
    </div>
  );
}