import React, { useMemo } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import TicketCard from './TicketCard';
import LaunchableCard from './LaunchableCard';
import KanbanColumnHeader from './KanbanColumnHeader';

// Colonnes visibles du Kanban — les tickets "validated" sont archivés et masqués ici.
const COLUMNS = [
  { id: 'todo', label: 'À faire', hint: 'À prendre en charge', dot: 'bg-muted-foreground' },
  { id: 'in_progress', label: 'En cours', hint: 'Chrono lancé', dot: 'bg-primary' },
  { id: 'waiting_validation', label: 'À valider', hint: 'Retour client attendu', dot: 'bg-warning' },
];

export default function TicketKanban({ tickets, sites, onOpenTicket, onMoveTicket, onCompleteTicket, launching, onLaunched }) {
  const sitesById = useMemo(() => Object.fromEntries(sites.map((s) => [s.id, s])), [sites]);

  const grouped = useMemo(() => {
    const g = { todo: [], in_progress: [], waiting_validation: [] };
    tickets.forEach((t) => {
      // La carte en cours de lancement reste dans sa colonne d'origine le temps de l'animation.
      const status = t.id === launching?.id ? launching.fromStatus : t.status;
      if (g[status]) g[status].push(t);
    });
    return g;
  }, [tickets, launching]);

  const handleDragEnd = ({ destination, source, draggableId }) => {
    if (!destination || destination.droppableId === source.droppableId) return;
    onMoveTicket?.(draggableId, destination.droppableId);
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 overflow-x-clip">
        {COLUMNS.map((col) => {
          const items = grouped[col.id] || [];
          return (
            <section key={col.id} aria-label={col.label} className="flex flex-col min-w-0">
              <KanbanColumnHeader column={col} count={items.length} />
              <Droppable droppableId={col.id}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`flex-1 rounded-2xl p-2 space-y-2 min-h-[160px] transition border-2 border-dashed ${
                      snapshot.isDraggingOver ? 'bg-primary/5 border-primary/40' : 'bg-muted/40 border-transparent'
                    }`}
                  >
                    {items.length === 0 && !snapshot.isDraggingOver && (
                      <div className="text-xs text-muted-foreground text-center py-10">Glissez un ticket ici</div>
                    )}
                    {items.map((t, index) => (
                      <Draggable key={t.id} draggableId={t.id} index={index} isDragDisabled={t.id === launching?.id} disableInteractiveElementBlocking>
                        {(prov, snap) => (
                          <div ref={prov.innerRef} {...prov.draggableProps} {...prov.dragHandleProps} style={prov.draggableProps.style}>
                            <div className={snap.isDragging ? 'rotate-2 shadow-2xl rounded-xl' : ''}>
                              <LaunchableCard launching={t.id === launching?.id} onLaunched={() => onLaunched?.(t.id)}>
                                <TicketCard
                                  ticket={t}
                                  site={sitesById[t.site_id]}
                                  onClick={() => onOpenTicket?.(t)}
                                  onComplete={onCompleteTicket ? () => onCompleteTicket(t) : undefined}
                                />
                              </LaunchableCard>
                            </div>
                          </div>
                        )}
                      </Draggable>
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>
            </section>
          );
        })}
      </div>
    </DragDropContext>
  );
}