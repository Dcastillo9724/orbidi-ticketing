"use client";

import { useQuery } from "@tanstack/react-query";
import { auditApi } from "@/lib/api";
import { formatDistanceToNow } from "date-fns";
import { es } from "date-fns/locale";
import { History } from "lucide-react";

interface AuditEntry {
  id: string;
  action: string;
  field_changed: string | null;
  old_value: string | null;
  new_value: string | null;
  created_at: string;
  user: { id: string; name: string; avatar: string | null };
}

export function AuditLog({ ticketId }: { ticketId: string }) {
  const { data: logs = [] } = useQuery({
    queryKey: ["audit", ticketId],
    queryFn: () => auditApi.getAll(ticketId),
  });

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <h2 className="font-semibold text-gray-800 mb-4 flex items-center gap-2">
        <History className="w-4 h-4" />
        Historial de cambios ({logs.length})
      </h2>

      {logs.length === 0 ? (
        <p className="text-sm text-gray-400 text-center py-4">Sin cambios registrados</p>
      ) : (
        <div className="space-y-3">
          {logs.map((log: AuditEntry) => (
            <div key={log.id} className="flex gap-3">
              {/* Avatar inicial */}
              <div className="w-7 h-7 rounded-full bg-gray-100 text-gray-600 flex items-center justify-center text-xs font-bold shrink-0">
                {log.user.name[0].toUpperCase()}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-medium text-gray-800">{log.user.name}</span>
                  <span className="text-xs text-gray-400 shrink-0">
                    {formatDistanceToNow(new Date(log.created_at), {
                      addSuffix: true,
                      locale: es,
                    })}
                  </span>
                </div>

                {log.field_changed ? (
                  <p className="text-xs text-gray-500 mt-0.5">
                    Cambió <span className="font-medium text-gray-700">{log.field_changed}</span>
                    {" de "}
                    <span className="bg-red-50 text-red-600 px-1 rounded">{log.old_value}</span>
                    {" a "}
                    <span className="bg-green-50 text-green-600 px-1 rounded">{log.new_value}</span>
                  </p>
                ) : (
                  <p className="text-xs text-gray-500 mt-0.5">{log.action}</p>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}