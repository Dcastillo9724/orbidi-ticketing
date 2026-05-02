"use client";

import { useParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ticketsApi, commentsApi, attachmentsApi, usersApi } from "@/lib/api";
import { useState } from "react";
import { ArrowLeft, Paperclip, Send, Trash2 } from "lucide-react";
import Link from "next/link";
import { clsx } from "clsx";
import { Comment, Attachment } from "@/types";
import { AuditLog } from "@/components/tickets/AuditLog";
import { SidebarDetails } from "@/components/tickets/SidebarDetails";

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

  const invalidateAll = () => {
    queryClient.invalidateQueries({ queryKey: ["tickets"] });
    queryClient.invalidateQueries({ queryKey: ["tickets", id] });
    queryClient.invalidateQueries({ queryKey: ["audit", id] });
  };

  const updateTicket = useMutation({
    mutationFn: (data: object) => ticketsApi.update(id, data),
    onSuccess: invalidateAll,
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
        <div className="lg:col-span-2 space-y-6">

          {/* 1. Título y descripción — siempre primero */}
          <div className="bg-white rounded-xl border border-gray-200 p-6">
            <h1 className="text-xl font-bold text-gray-900 mb-3">{ticket.title}</h1>
            <p className="text-gray-600 text-sm">
              {ticket.description ?? <span className="text-gray-400 italic">Sin descripción</span>}
            </p>
          </div>

          {/* 2. Detalles — visible solo en móvil aquí */}
          <div className="lg:hidden">
            <SidebarDetails
              ticket={ticket}
              users={users}
              onSave={(data) => updateTicket.mutate(data)}
              isSaving={updateTicket.isPending}
            />
          </div>

          {/* 3. Adjuntos */}
          ...adjuntos igual...

          {/* 4. Comentarios */}
          ...comentarios igual...

          {/* 5. Historial — siempre último */}
          <AuditLog ticketId={id} />
        </div>

        {/* Sidebar — solo visible en desktop */}
        <div className="hidden lg:block">
          <SidebarDetails
            ticket={ticket}
            users={users}
            onSave={(data) => updateTicket.mutate(data)}
            isSaving={updateTicket.isPending}
          />
        </div>

      </div>

    </div>
  );
}