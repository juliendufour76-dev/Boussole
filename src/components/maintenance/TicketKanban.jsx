import React, { useMemo } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import TicketCard from './TicketCard';

// Colonnes visibles du Kanban — les tickets "validated" sont archivés et masqués ici.
const COLUMNS = [
  { id: 'todo', label: 'À faire' },
  { id: 'in_progress', label: 'En cours' },
  { id: 'waiting_validation', label: 'À valider' },
];

export default function TicketKanban({ tickets, sites, onOpenTicket, onMoveTicket }) {
  const sitesById = useMemo(() => {
    const map = {};
    sites.forEach((s) => {
      map[s.id] = s;
    });
    return map;
  }, [sites]);

  const grouped = useMemo(() => {
    const g = { todo: [], in_progress: [], waiting_validation: [] };
    tickets.forEach((t) => {
      if (g[t.status]) g[t.status].push(t);
    });
    return g;
  }, [tickets]);

  const handleDragEnd = (result) => {
    const { destination, source, draggableId } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId) return;
    onMoveTicket?.(draggableId, destination.droppableId);
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {COLUMNS.map((col) => {
          const items = grouped[col.id] || [];
          return (
            <div key={col.id} className="flex flex-col min-w-0">
              <div className="flex items-center justify-between mb-3 px-1">
                <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {col.label}
                </div>
                <span className="text-[11px] text-muted-foreground">{items.length}</span>
              </div>
              <Droppable droppableId={col.id}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`flex-1 rounded-2xl p-2 space-y-2 min-h-[120px] transition border ${
                      snapshot.isDraggingOver
                        ? 'bg-primary/5 border-primary/40'
                        : 'bg-muted/30 border-transparent'
                    }`}
                  >
                    {items.length === 0 && !snapshot.isDraggingOver && (
                      <div className="text-[11px] text-muted-foreground/60 text-center py-6">
                        —
                      </div>
                    )}
                    {items.map((t, index) => (
                      <Draggable key={t.id} draggableId={t.id} index={index} disableInteractiveElementBlocking>
                        {(prov, snap) => (
                          <div
                            ref={prov.innerRef}
                            {...prov.draggableProps}
                            {...prov.dragHandleProps}
                            style={{
                              ...prov.draggableProps.style,
                              opacity: snap.isDragging ? 0.85 : 1,
                            }}
                          >
                            <TicketCard
                              ticket={t}
                              site={sitesById[t.site_id]}
                              onClick={() => onOpenTicket?.(t)}
                            />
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