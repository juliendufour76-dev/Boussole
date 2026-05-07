import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, GripVertical } from 'lucide-react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { groupBy } from 'lodash';
import TaskRow from './TaskRow';
import QuickAddTask from './QuickAddTask';
import { cn } from '@/lib/utils';

export default function TaskList({ tasks, onToggle, onOpen, onReorder, onAdd, onSave, isAdmin, identity, members = [] }) {
  const groups = useMemo(() => {
    const sorted = [...tasks].sort((a, b) => (a.order || 0) - (b.order || 0));
    return groupBy(sorted, (t) => t.section || 'Tâches');
  }, [tasks]);

  const [collapsed, setCollapsed] = useState({});
  const toggleCollapse = (s) => setCollapsed((c) => ({ ...c, [s]: !c[s] }));

  const handleDragEnd = (result) => {
    if (!isAdmin) return;
    const { destination, source } = result;
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;
    onReorder?.(result);
  };

  const canAdd = isAdmin && !!onAdd;

  if (!tasks.length && !canAdd) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <p className="font-serif text-2xl text-foreground italic mb-2">Tout est calme.</p>
        <p className="text-sm">Aucune tâche pour le moment — l'équipe en ajoutera bientôt.</p>
      </div>
    );
  }

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="space-y-8">
        {Object.entries(groups).map(([section, items], idx) => {
          const total = items.length;
          const done = items.filter((t) => t.status === 'done').length;
          const isCollapsed = collapsed[section];

          return (
            <motion.section
              key={section}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
            >
              <button
                onClick={() => toggleCollapse(section)}
                className="w-full flex items-baseline justify-between mb-3 px-1 group"
              >
                <div className="flex items-center gap-2">
                  <ChevronDown
                    className={cn(
                      'w-4 h-4 text-muted-foreground transition-transform',
                      isCollapsed && '-rotate-90'
                    )}
                  />
                  <h3 className="font-serif text-xl text-foreground">{section}</h3>
                </div>
                <span className="text-xs font-mono text-muted-foreground">
                  {done}/{total}
                </span>
              </button>

              <AnimatePresence initial={false}>
                {!isCollapsed && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden"
                  >
                    <div className="bg-card border border-border rounded-2xl overflow-hidden">
                      <Droppable droppableId={section}>
                        {(provided, snapshot) => (
                          <div
                            ref={provided.innerRef}
                            {...provided.droppableProps}
                            className={cn(
                              'transition-colors',
                              snapshot.isDraggingOver && 'bg-muted/30'
                            )}
                          >
                            {items.map((t, i) => (
                              <Draggable key={t.id} draggableId={t.id} index={i} isDragDisabled={!isAdmin}>
                                {(prov, snap) => (
                                  <div
                                    ref={prov.innerRef}
                                    {...prov.draggableProps}
                                    className={cn(
                                      'relative group/row',
                                      snap.isDragging && 'shadow-lg bg-card ring-1 ring-border rounded-md'
                                    )}
                                  >
                                    {isAdmin && (
                                      <span
                                        {...prov.dragHandleProps}
                                        className="absolute left-1 top-1/2 -translate-y-1/2 opacity-0 group-hover/row:opacity-100 transition-opacity cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground z-10"
                                        aria-label="Réordonner"
                                      >
                                        <GripVertical className="w-4 h-4" />
                                      </span>
                                    )}
                                    <TaskRow task={t} onToggle={onToggle} onOpen={onOpen} onSave={onSave} isAdmin={isAdmin} identity={identity} members={members} />
                                  </div>
                                )}
                              </Draggable>
                            ))}
                            {provided.placeholder}
                            {canAdd && <QuickAddTask section={section} onAdd={onAdd} />}
                          </div>
                        )}
                      </Droppable>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.section>
          );
        })}

        {/* Add a brand-new section */}
        {canAdd && (
          <NewSectionAdder
            onAdd={(name) => onAdd({ title: 'Nouvelle tâche', section: name, autoCreateSection: true })}
          />
        )}
      </div>
    </DragDropContext>
  );
}

function NewSectionAdder({ onAdd }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('');

  const submit = () => {
    const v = value.trim();
    if (v) onAdd(v);
    setValue('');
    setEditing(false);
  };

  if (!editing) {
    return (
      <button
        onClick={() => setEditing(true)}
        className="text-sm text-muted-foreground hover:text-foreground transition-colors px-1"
      >
        + Ajouter une section
      </button>
    );
  }

  return (
    <div className="px-1">
      <input
        autoFocus
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={submit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit();
          if (e.key === 'Escape') {
            setValue('');
            setEditing(false);
          }
        }}
        placeholder="Nom de la section"
        className="font-serif text-xl bg-transparent outline-none border-b border-border focus:border-foreground py-1 w-full max-w-sm"
      />
    </div>
  );
}