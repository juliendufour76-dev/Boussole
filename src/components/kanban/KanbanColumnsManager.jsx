import React, { useState, useEffect } from 'react';
import { Plus, X, GripVertical } from 'lucide-react';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { getProjectColumns, generateColumnId } from '@/lib/kanban';

export default function KanbanColumnsManager({ open, onOpenChange, project, onSave }) {
  const [columns, setColumns] = useState([]);
  const [newLabel, setNewLabel] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open) setColumns(getProjectColumns(project));
  }, [open, project]);

  const addColumn = () => {
    const label = newLabel.trim();
    if (!label) return;
    setColumns((prev) => [...prev, { id: generateColumnId(), label, order: prev.length }]);
    setNewLabel('');
  };

  const removeColumn = (id) => {
    setColumns((prev) => prev.filter((c) => c.id !== id).map((c, i) => ({ ...c, order: i })));
  };

  const updateLabel = (id, label) => {
    setColumns((prev) => prev.map((c) => (c.id === id ? { ...c, label } : c)));
  };

  const onDragEnd = (result) => {
    if (!result.destination) return;
    const items = Array.from(columns);
    const [moved] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, moved);
    setColumns(items.map((c, i) => ({ ...c, order: i })));
  };

  const submit = async () => {
    setSaving(true);
    await onSave?.(columns);
    setSaving(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogTitle>Colonnes du Kanban</DialogTitle>
        <p className="text-xs text-muted-foreground mb-3">
          Renommez et réorganisez les colonnes du Kanban pour ce projet.
        </p>

        <DragDropContext onDragEnd={onDragEnd}>
          <Droppable droppableId="cols">
            {(provided) => (
              <div ref={provided.innerRef} {...provided.droppableProps} className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
                {columns.map((col, idx) => (
                  <Draggable key={col.id} draggableId={col.id} index={idx}>
                    {(p) => (
                      <div
                        ref={p.innerRef}
                        {...p.draggableProps}
                        className="flex items-center gap-2 p-2 rounded-lg border border-border/60 bg-background"
                      >
                        <div {...p.dragHandleProps} className="text-muted-foreground cursor-grab">
                          <GripVertical className="w-4 h-4" />
                        </div>
                        <Input
                          value={col.label}
                          onChange={(e) => updateLabel(col.id, e.target.value)}
                          className="h-8 text-sm"
                        />
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          onClick={() => removeColumn(col.id)}
                          className="h-8 w-8 shrink-0"
                          title="Supprimer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>

        <div className="flex items-center gap-2 mt-3">
          <Input
            value={newLabel}
            onChange={(e) => setNewLabel(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addColumn()}
            placeholder="Nom de la colonne…"
            className="h-9 text-sm"
          />
          <Button type="button" variant="outline" size="sm" onClick={addColumn} className="gap-1">
            <Plus className="w-3.5 h-3.5" /> Ajouter
          </Button>
        </div>

        <div className="flex justify-end gap-2 pt-3">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Annuler
          </Button>
          <Button onClick={submit} disabled={saving || columns.length === 0}>
            Enregistrer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}