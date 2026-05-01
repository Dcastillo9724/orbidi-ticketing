"use client";

import { DragDropContext, Droppable, Draggable, DropResult } from "@hello-pangea/dnd";
import { Ticket } from "@/types";
import { TicketCard } from "@/components/tickets/TicketCard";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ticketsApi } from "@/lib/api";

const COLUMNS = [
  { id: "open", label: "Abierto" },
  { id: "in_progress", label: "En progreso" },
  { id: "in_review", label: "En revisión" },
  { id: "closed", label: "Cerrado" },
];

const COLUMN_COLORS: Record<string, string> = {
  open: "border-t-green-500",
  in_progress: "border-t-blue-500",
  in_review: "border-t-yellow-500",
  closed: "border-t-gray-400",
};

export function KanbanView({ tickets }: { tickets: Ticket[] }) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      ticketsApi.update(id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tickets"] });
    },
  });

  const handleDragEnd = (result: DropResult) => {
    const { destination, source, draggableId } = result;

    if (!destination) return;
    if (destination.droppableId === source.droppableId) return;

    mutation.mutate({
      id: draggableId,
      status: destination.droppableId,
    });
  };

  const getTicketsByStatus = (status: string) =>
    tickets.filter((t) => t.status === status);

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {COLUMNS.map((col) => {
          const colTickets = getTicketsByStatus(col.id);
          return (
            <div
              key={col.id}
              className={`bg-white rounded-xl border-t-4 border border-gray-200 ${COLUMN_COLORS[col.id]}`}
            >
              {/* Header columna */}
              <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                <h3 className="font-semibold text-gray-700 text-sm">{col.label}</h3>
                <span className="bg-gray-100 text-gray-600 text-xs font-medium px-2 py-0.5 rounded-full">
                  {colTickets.length}
                </span>
              </div>

              {/* Tickets droppable */}
              <Droppable droppableId={col.id}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`p-3 space-y-3 min-h-[200px] transition-colors ${
                      snapshot.isDraggingOver ? "bg-gray-50" : ""
                    }`}
                  >
                    {colTickets.map((ticket, index) => (
                      <Draggable
                        key={ticket.id}
                        draggableId={ticket.id}
                        index={index}
                      >
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.draggableProps}
                            {...provided.dragHandleProps}
                            className={snapshot.isDragging ? "opacity-80 rotate-1" : ""}
                          >
                            <TicketCard ticket={ticket} />
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </div>
          );
        })}
      </div>
    </DragDropContext>
  );
}