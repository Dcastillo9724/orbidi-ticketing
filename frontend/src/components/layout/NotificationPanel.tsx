"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { notificationsApi } from "@/lib/api";
import { Notification } from "@/types";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { X, Bell, CheckCheck, Trash2 } from "lucide-react";
import Link from "next/link";
import clsx from "clsx";

interface Props {
  onClose: () => void;
}

export function NotificationPanel({ onClose }: Props) {
  const queryClient = useQueryClient();

    const { data: notifications = [] } = useQuery({
      queryKey: ["notifications"],
      queryFn: notificationsApi.getAll,
      refetchOnMount: true,
      refetchOnWindowFocus: true,
      staleTime: 0,
    });

  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ["notifications"] });
    queryClient.invalidateQueries({ queryKey: ["notifications", "unread"] });
  };

  const markAsRead = useMutation({
    mutationFn: notificationsApi.markAsRead,
    onSuccess: invalidate,
  });

  const markAllAsRead = useMutation({
    mutationFn: notificationsApi.markAllAsRead,
    onSuccess: invalidate,
  });

  const unread = notifications.filter((n: Notification) => !n.is_read);
  const read = notifications.filter((n: Notification) => n.is_read);

  return (
    <div className="absolute right-0 top-12 w-96 bg-white rounded-xl shadow-xl border border-gray-200 z-50 flex flex-col max-h-[520px]">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 shrink-0">
        <div className="flex items-center gap-2">
          <Bell className="w-4 h-4 text-gray-600" />
          <span className="font-semibold text-gray-800 text-sm">Notificaciones</span>
          {unread.length > 0 && (
            <span className="bg-red-100 text-red-600 text-xs font-bold px-1.5 py-0.5 rounded-full">
              {unread.length} nuevas
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unread.length > 0 && (
            <button
              onClick={() => markAllAsRead.mutate()}
              className="text-xs text-red-600 hover:underline flex items-center gap-1"
            >
              <CheckCheck className="w-3 h-3" />
              Marcar todas
            </button>
          )}
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Contenido scrollable */}
      <div className="overflow-y-auto flex-1">
        {notifications.length === 0 ? (
          <div className="text-center py-10 text-gray-400 text-sm">
            <Bell className="w-8 h-8 mx-auto mb-2 opacity-30" />
            No tienes notificaciones
          </div>
        ) : (
          <>
            {/* No leídas */}
            {unread.length > 0 && (
              <div>
                <p className="text-xs text-gray-400 font-medium px-4 py-2 bg-gray-50 sticky top-0">
                  SIN LEER
                </p>
                {unread.map((n: Notification) => (
                  <NotificationItem
                    key={n.id}
                    notification={n}
                    onRead={() => markAsRead.mutate(n.id)}
                    onClose={onClose}
                  />
                ))}
              </div>
            )}

            {/* Leídas */}
            {read.length > 0 && (
              <div>
                <p className="text-xs text-gray-400 font-medium px-4 py-2 bg-gray-50 sticky top-0">
                  ANTERIORES
                </p>
                {read.slice(0, 10).map((n: Notification) => (
                  <NotificationItem
                    key={n.id}
                    notification={n}
                    onRead={() => {}}
                    onClose={onClose}
                  />
                ))}
                {read.length > 10 && (
                  <p className="text-xs text-gray-400 text-center py-2">
                    +{read.length - 10} notificaciones anteriores
                  </p>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function NotificationItem({
  notification: n,
  onRead,
  onClose,
}: {
  notification: Notification;
  onRead: () => void;
  onClose: () => void;
}) {
  return (
    <div
      className={clsx(
        "px-4 py-3 border-b border-gray-50 last:border-0 transition-colors",
        !n.is_read ? "bg-red-50 hover:bg-red-100" : "hover:bg-gray-50"
      )}
    >
      <div className="flex items-start gap-2">
        {!n.is_read && (
          <div className="w-2 h-2 rounded-full bg-red-500 mt-1.5 shrink-0" />
        )}
        <div className={clsx("flex-1 min-w-0", n.is_read && "ml-4")}>
          {n.ticket_id ? (
            <Link
              href={`/dashboard/tickets/${n.ticket_id}`}
              className="text-sm text-gray-700 hover:text-red-600 line-clamp-2"
              onClick={() => { onRead(); onClose(); }}
            >
              {n.message}
            </Link>
          ) : (
            <p className="text-sm text-gray-700 line-clamp-2">{n.message}</p>
          )}
          <p className="text-xs text-gray-400 mt-0.5">
            {formatDistanceToNow(new Date(n.created_at), {
              addSuffix: true,
              locale: es,
            })}
          </p>
        </div>
        {!n.is_read && (
          <button
            onClick={onRead}
            className="text-gray-300 hover:text-green-500 transition-colors shrink-0"
            title="Marcar como leída"
          >
            <CheckCheck className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </div>
  );
}