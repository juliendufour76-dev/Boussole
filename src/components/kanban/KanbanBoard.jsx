import React, { useMemo, useState } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { Plus, Settings2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import KanbanCard from './KanbanCard';
import KanbanColumnsManager from './KanbanColumnsManager';
import { getProjectColumns, getTaskColumnId } from '@/lib/kanban';

export default function KanbanBoard({
  project,
  tasks,
  competency, // 'SEO' | 'SEA' | 'Data' | null (= toutes)
  canConfigure = false,
  canMove = false,
  canAdd = false,
  identity,
  onTaskClick,
  onTaskMove, // (task, newColumnId) => Promise
  onTaskCreate, // ({ title, kanban_column_id, competency }) => Promise
  onColumnsChange, // (columns[]) => Promise
}) {
  const [configOpen, setConfigOpen] = useState(false);
  const [adding, setAdding] = useState({}); // { [colId]: 'title' }

  const columns = useMemo(() => getProjectColumns(project), [project]);

  const visibleTasks = useMemo(() => {
    return tasks.filter((t) => (competency ? t.competency === competency : true));
  }, [tasks, competency]);

  const tasksByColumn = useMemo(() => {
    const map = {};
    columns.forEach((c) => (map[c.id] = []));
    visibleTasks.forEach((t) => {
      const colId = getTaskColumnId(t, columns);
      if (!map[colId]) map[colId] = [];
      map[colId].push(t);
    });
    Object.keys(map).forEach((k) =>
      map[k].sort((a, b) => (a.order || 0) - (b.order || 0))
    );
    return map;
  }, [visibleTasks, columns]);

  const onDragEnd = (result) => {
    if (!result.destination) return;
    if (!canMove) return;
    const { source, destination, draggableId } = result;
    if (source.droppableId === destination.droppableId && source.index === destination.index)
      return;
    const moved = tasks.find((t) => t.id === draggableId);
    if (!moved) return;
    onTaskMove?.(moved, destination.droppableId);
  };

  const submitAdd = (colId) => {
    const title = (adding[colId] || '').trim();
    if (!title) return;
    onTaskCreate?.({ title, kanban_column_id: colId, competency: competency || undefined });
    setAdding((a) => ({ ...a, [colId]: '' }));
  };

  return (
    <div className="space-y-3">
      {canConfigure && (
        <div className="flex justify-end">
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5 text-xs"
            onClick={() => setConfigOpen(true)}
          >
            <Settings2 className="w-3.5 h-3.5" />
            Configurer les colonnes
          </Button>
        </div>
      )}

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex gap-3 overflow-x-auto pb-3 -mx-2 px-2">
          {columns.map((col) => {
            const colTasks = tasksByColumn[col.id] || [];
            return (
              <Droppable key={col.id} droppableId={col.id} isDropDisabled={!canMove}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`shrink-0 w-72 rounded-2xl p-3 border transition ${
                      snapshot.isDraggingOver
                        ? 'bg-primary/5 border-primary/40'
                        : 'bg-muted/30 border-border/40'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2 px-1">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold uppercase tracking-wider text-foreground">
                          {col.label}
                        </span>
                        <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-background text-muted-foreground">
                          {colTasks.length}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 min-h-[40px]">
                      {colTasks.map((task, idx) => (
                        <Draggable
                          key={task.id}
                          draggableId={task.id}
                          index={idx}
                          isDragDisabled={!canMove}
                        >
                          {(p, snap) => (
                            <div
                              ref={p.innerRef}
                              {...p.draggableProps}
                              {...p.dragHandleProps}
                              className={snap.isDragging ? 'rotate-1' : ''}
                            >
                              <KanbanCard task={task} onClick={() => onTaskClick?.(task)} />
                            </div>
                          )}
                        </Draggable>
                      ))}
                      {provided.placeholder}
                    </div>

                    {canAdd && (
                      <div className="mt-2 flex items-center gap-1">
                        <Input
                          value={adding[col.id] || ''}
                          onChange={(e) =>
                            setAdding((a) => ({ ...a, [col.id]: e.target.value }))
                          }
                          onKeyDown={(e) => e.key === 'Enter' && submitAdd(col.id)}
                          placeholder="+ Ajouter une tâche…"
                          className="h-8 text-xs bg-background"
                        />
                      </div>
                    )}
                  </div>
                )}
              </Droppable>
            );
          })}
        </div>
      </DragDropContext>

      <KanbanColumnsManager
        open={configOpen}
        onOpenChange={setConfigOpen}
        project={project}
        onSave={onColumnsChange}
      />
    </div>
  );
}