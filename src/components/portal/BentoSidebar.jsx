import React, { useState } from 'react';
import { Calendar, Clock, FileText, BookOpen, HelpCircle, CalendarRange } from 'lucide-react';
import { daysUntil } from '@/lib/clientPortal';
import InlineEditableText from './InlineEditableText';
import MiniProgress from './MiniProgress';
import CompactVideoButton from './CompactVideoButton';
import BentoTile from './BentoTile';
import BentoDialog from './BentoDialog';
import AdminSection from './AdminSection';
import ResourcesSection from './ResourcesSection';
import FAQSection from './FAQSection';
import KeyDatesView from './KeyDatesView';
import CustomTile from './CustomTile';
import AddTileButton from './AddTileButton';
import CustomTileDialog from './CustomTileDialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarPicker } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import { fr } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import { X } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

function ProjectDateEditor({ value, onChange, canEdit, children }) {
  const [open, setOpen] = useState(false);
  if (!canEdit) return <>{children}</>;
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="start" onClick={(e) => e.stopPropagation()}>
        <CalendarPicker
          mode="single"
          selected={value ? new Date(value) : undefined}
          onSelect={(d) => {
            if (d) {
              setOpen(false);
              onChange(d.toISOString().split('T')[0]);
            }
          }}
          locale={fr}
          initialFocus
        />
        {value && (
          <div className="p-2 border-t border-border">
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-muted-foreground"
              onClick={() => {
                setOpen(false);
                onChange(null);
              }}
            >
              <X className="w-3.5 h-3.5 mr-1.5" /> Retirer
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

export default function BentoSidebar({
  project,
  identity,
  isAdmin,
  tasks,
  documents,
  resources,
  faqs,
  assigneeFilter,
  onProjectSave,
  onDocumentsChange,
  onOpenTask,
}) {
  const [dialog, setDialog] = useState(null);
  const [tileDialogOpen, setTileDialogOpen] = useState(false);
  const [editingTile, setEditingTile] = useState(null);
  const [activeNote, setActiveNote] = useState(null);

  const customTiles = project.custom_tiles || [];

  const saveTiles = (next) => onProjectSave?.({ custom_tiles: next });

  const handleTileSubmit = (tile) => {
    const list = customTiles.filter((t) => t.id !== tile.id);
    saveTiles([...list, tile]);
  };

  const handleTileDelete = (id) => {
    if (!confirm('Supprimer cette tuile ?')) return;
    saveTiles(customTiles.filter((t) => t.id !== id));
  };

  const handleTileClick = (tile) => {
    if (tile.type === 'link' && tile.url) {
      window.open(tile.url, '_blank', 'noopener,noreferrer');
    } else if (tile.type === 'note') {
      setActiveNote(tile);
    }
  };

  const dDay = daysUntil(project.delivery_date);
  const fmtDate = (d) =>
    d ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : null;

  return (
    <>
      <aside className="space-y-3">
        {/* Recap projet */}
        <div className="relative overflow-hidden rounded-2xl bg-card border border-border p-5">
          {project.cover_image_url && (
            <div className="absolute inset-0 opacity-15 pointer-events-none">
              <img src={project.cover_image_url} alt="" className="w-full h-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-card via-card/60 to-transparent" />
            </div>
          )}
          <div className="relative">
            <div className="flex items-center gap-2 mb-3">
              <div
                className="w-2 h-2 rounded-full"
                style={{ background: project.color || 'hsl(var(--brand))' }}
              />
              <span className="text-[10px] font-medium tracking-[0.15em] text-muted-foreground uppercase">
                Projet
              </span>
              {isAdmin && (
                <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-foreground text-background font-medium">
                  Admin
                </span>
              )}
            </div>

            {identity?.name && (
              <div className="text-muted-foreground text-sm italic font-light mb-1">
                Bonjour {identity.name},
              </div>
            )}

            <h1 className="font-serif text-2xl font-light text-foreground leading-tight tracking-tight">
              {isAdmin ? (
                <InlineEditableText
                  as="span"
                  value={project.name}
                  onSave={(v) => v && onProjectSave?.({ name: v })}
                  inputClassName="font-serif text-2xl font-light w-full"
                  placeholder="Nom du projet"
                  showEditIcon={false}
                />
              ) : (
                project.name
              )}
            </h1>

            <div className="mt-2">
              {isAdmin ? (
                <InlineEditableText
                  value={project.description}
                  onSave={(v) => onProjectSave?.({ description: v })}
                  multiline
                  className="text-muted-foreground text-xs leading-relaxed block"
                  inputClassName="text-muted-foreground text-xs leading-relaxed"
                  placeholder="Ajouter une description…"
                  showEditIcon={false}
                />
              ) : (
                project.description && (
                  <p className="text-muted-foreground text-xs leading-relaxed line-clamp-3">
                    {project.description}
                  </p>
                )
              )}
            </div>

            <div className="mt-4 flex flex-col gap-1.5 text-xs">
              <ProjectDateEditor
                value={project.start_date}
                onChange={(d) => onProjectSave?.({ start_date: d })}
                canEdit={isAdmin}
              >
                <button
                  disabled={!isAdmin}
                  className={cn(
                    'flex items-center gap-2 text-muted-foreground rounded-md px-1.5 -mx-1.5 py-0.5 transition-colors',
                    isAdmin && 'hover:bg-muted/50 cursor-pointer',
                    !isAdmin && 'cursor-default'
                  )}
                >
                  <Calendar className="w-3 h-3" />
                  <span>
                    Lancement{' '}
                    <strong className="text-foreground font-medium ml-1">
                      {fmtDate(project.start_date) || (
                        <span className="italic font-normal text-muted-foreground">
                          {isAdmin ? 'à définir' : '—'}
                        </span>
                      )}
                    </strong>
                  </span>
                </button>
              </ProjectDateEditor>

              <ProjectDateEditor
                value={project.delivery_date}
                onChange={(d) => onProjectSave?.({ delivery_date: d })}
                canEdit={isAdmin}
              >
                <button
                  disabled={!isAdmin}
                  className={cn(
                    'flex items-center gap-2 text-muted-foreground rounded-md px-1.5 -mx-1.5 py-0.5 transition-colors',
                    isAdmin && 'hover:bg-muted/50 cursor-pointer',
                    !isAdmin && 'cursor-default'
                  )}
                >
                  <Clock className="w-3 h-3" />
                  <span>
                    Livraison{' '}
                    <strong className="text-foreground font-medium ml-1">
                      {fmtDate(project.delivery_date) || (
                        <span className="italic font-normal text-muted-foreground">
                          {isAdmin ? 'à définir' : '—'}
                        </span>
                      )}
                    </strong>
                    {dDay !== null && dDay >= 0 && (
                      <span className="ml-1.5 text-[10px] px-1.5 py-0.5 rounded-full bg-accent text-accent-foreground">
                        J−{dDay}
                      </span>
                    )}
                  </span>
                </button>
              </ProjectDateEditor>
            </div>
          </div>
        </div>

        {/* Avancement */}
        {tasks.length > 0 && <MiniProgress tasks={tasks} />}

        {/* Vidéo compacte */}
        {project.onboarding_video_url && (
          <CompactVideoButton url={project.onboarding_video_url} title="Découvrir l'espace" />
        )}

        {/* Tuiles bento */}
        <div className="grid grid-cols-2 gap-3">
          <BentoTile
            icon={CalendarRange}
            label="Dates clés"
            count={(project.key_dates?.length || 0) + tasks.filter((t) => t.due_date).length}
            onClick={() => setDialog('dates')}
          />
          <BentoTile
            icon={FileText}
            label="Administratif"
            count={documents.length}
            onClick={() => setDialog('admin')}
            variant="accent"
          />
          <BentoTile
            icon={BookOpen}
            label="Ressources"
            count={resources.length}
            onClick={() => setDialog('resources')}
          />
          <BentoTile
            icon={HelpCircle}
            label="FAQ"
            count={faqs.length}
            onClick={() => setDialog('faq')}
          />

          {customTiles.map((tile) => (
            <CustomTile
              key={tile.id}
              tile={tile}
              isAdmin={isAdmin}
              onClick={() => handleTileClick(tile)}
              onEdit={() => {
                setEditingTile(tile);
                setTileDialogOpen(true);
              }}
              onDelete={() => handleTileDelete(tile.id)}
            />
          ))}

          {isAdmin && (
            <AddTileButton
              onClick={() => {
                setEditingTile(null);
                setTileDialogOpen(true);
              }}
            />
          )}
        </div>
      </aside>

      <CustomTileDialog
        open={tileDialogOpen}
        tile={editingTile}
        onClose={() => {
          setTileDialogOpen(false);
          setEditingTile(null);
        }}
        onSubmit={handleTileSubmit}
      />

      <BentoDialog
        open={!!activeNote}
        onClose={() => setActiveNote(null)}
        title={activeNote?.label || 'Note'}
        maxWidth="max-w-2xl"
      >
        {activeNote?.content ? (
          <div className="prose prose-sm max-w-none text-foreground">
            <ReactMarkdown>{activeNote.content}</ReactMarkdown>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground italic">Note vide.</p>
        )}
      </BentoDialog>

      <BentoDialog
        open={dialog === 'dates'}
        onClose={() => setDialog(null)}
        title="Dates clés"
        maxWidth="max-w-5xl"
      >
        <KeyDatesView
          project={project}
          tasks={tasks}
          assigneeFilter={assigneeFilter}
          onOpenTask={(t) => {
            setDialog(null);
            onOpenTask?.(t);
          }}
        />
      </BentoDialog>

      <BentoDialog
        open={dialog === 'admin'}
        onClose={() => setDialog(null)}
        title="Administratif"
      >
        <AdminSection
          documents={documents}
          projectId={project.id}
          isAdmin={isAdmin}
          onChange={onDocumentsChange}
        />
      </BentoDialog>

      <BentoDialog
        open={dialog === 'resources'}
        onClose={() => setDialog(null)}
        title="Ressources"
        maxWidth="max-w-2xl"
      >
        {resources.length > 0 ? (
          <ResourcesSection resources={resources} />
        ) : (
          <p className="text-sm text-muted-foreground italic">Aucune ressource pour le moment.</p>
        )}
      </BentoDialog>

      <BentoDialog
        open={dialog === 'faq'}
        onClose={() => setDialog(null)}
        title="Questions fréquentes"
        maxWidth="max-w-2xl"
      >
        {faqs.length > 0 ? (
          <FAQSection faqs={faqs} />
        ) : (
          <p className="text-sm text-muted-foreground italic">Aucune question pour le moment.</p>
        )}
      </BentoDialog>
    </>
  );
}