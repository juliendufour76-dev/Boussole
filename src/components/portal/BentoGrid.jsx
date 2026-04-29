import React, { useState } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { GripVertical, Maximize2, Minimize2, Edit3, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import CustomTile from './CustomTile';
import SystemTileContent from './SystemTileContent';
import { reindex } from '@/lib/bentoTiles';

function TileWrapper({ tile, isAdmin, onEdit, onDelete, onResize, onClick, children, dragHandleProps }) {
  return (
    <div
      onClick={onClick}
      className={cn(
        'relative group rounded-2xl',
        onClick && 'cursor-pointer',
        tile.width === 2 && 'col-span-2'
      )}
    >
      {children}

      {isAdmin && (
        <>
          {/* Drag handle */}
          <div
            {...(dragHandleProps || {})}
            onClick={(e) => e.stopPropagation()}
            className="absolute top-2 left-2 p-1.5 rounded-full bg-background/95 border border-border opacity-0 group-hover:opacity-100 transition-opacity cursor-grab active:cursor-grabbing text-muted-foreground hover:text-foreground"
            title="Déplacer"
          >
            <GripVertical className="w-3 h-3" />
          </div>

          {/* Actions */}
          <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <button
              onClick={(e) => {
                e.stopPropagation();
                onResize();
              }}
              className="p-1.5 rounded-full bg-background/95 border border-border hover:bg-muted text-muted-foreground hover:text-foreground"
              title={tile.width === 2 ? 'Réduire' : 'Agrandir'}
            >
              {tile.width === 2 ? (
                <Minimize2 className="w-3 h-3" />
              ) : (
                <Maximize2 className="w-3 h-3" />
              )}
            </button>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEdit();
              }}
              className="p-1.5 rounded-full bg-background/95 border border-border hover:bg-muted text-muted-foreground hover:text-foreground"
              title="Modifier"
            >
              <Edit3 className="w-3 h-3" />
            </button>
            {!tile.system && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
                className="p-1.5 rounded-full bg-background/95 border border-border hover:bg-destructive/10 text-muted-foreground hover:text-destructive"
                title="Supprimer"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

export default function BentoGrid({
  tiles,
  isAdmin,
  onReorder,
  onEdit,
  onDelete,
  onResize,
  onClickSystem,
  onClickCustom,
  onOpenKeyDates,
  tasks,
  documents,
  resources,
  faqs,
  project,
}) {
  const handleDragEnd = (result) => {
    if (!result.destination) return;
    if (result.source.index === result.destination.index) return;
    const next = Array.from(tiles);
    const [moved] = next.splice(result.source.index, 1);
    next.splice(result.destination.index, 0, moved);
    onReorder(reindex(next));
  };

  // Hide tiles that are now embedded elsewhere:
  // - key_dates is embedded inside the progress tile
  // - progress is now displayed at the top of the tasks column
  const visibleTiles = tiles.filter((t) => t.type !== 'key_dates' && t.type !== 'progress');

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <Droppable droppableId="bento" direction="horizontal" isDropDisabled={!isAdmin}>
        {(provided) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className="grid grid-cols-2 gap-3"
          >
            {visibleTiles.map((tile, index) => (
              <Draggable
                key={tile.id}
                draggableId={tile.id}
                index={index}
                isDragDisabled={!isAdmin}
              >
                {(prov, snapshot) => (
                  <div
                    ref={prov.innerRef}
                    {...prov.draggableProps}
                    style={{
                      ...prov.draggableProps.style,
                      ...(tile.width === 2 ? { gridColumn: 'span 2' } : {}),
                    }}
                    className={cn(snapshot.isDragging && 'z-50 shadow-2xl')}
                  >
                    {tile.type === 'link' || tile.type === 'note' ? (
                      <CustomTile
                        tile={tile}
                        isAdmin={isAdmin}
                        onClick={() => onClickCustom(tile)}
                        onEdit={() => onEdit(tile)}
                        onDelete={() => onDelete(tile)}
                        onResize={() => onResize(tile)}
                        dragHandleProps={prov.dragHandleProps}
                      />
                    ) : (
                      <TileWrapper
                        tile={tile}
                        isAdmin={isAdmin}
                        onEdit={() => onEdit(tile)}
                        onDelete={() => onDelete(tile)}
                        onResize={() => onResize(tile)}
                        onClick={() => onClickSystem(tile)}
                        dragHandleProps={prov.dragHandleProps}
                      >
                        <SystemTileContent
                          tile={tile}
                          tasks={tasks}
                          documents={documents}
                          resources={resources}
                          faqs={faqs}
                          project={project}
                          isAdmin={isAdmin}
                          onOpenKeyDates={onOpenKeyDates}
                        />
                      </TileWrapper>
                    )}
                  </div>
                )}
              </Draggable>
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </DragDropContext>
  );
}