import React, { useState } from 'react';
import { Calendar, Clock, X, Plus, Sparkles } from 'lucide-react';
import QuickSetupDialog from './QuickSetupDialog';
import { daysUntil } from '@/lib/clientPortal';
import InlineEditableText from './InlineEditableText';
import CompactVideoButton from './CompactVideoButton';
import BentoDialog from './BentoDialog';
import AdminSection from './AdminSection';
import ResourcesSection from './ResourcesSection';
import FAQSection from './FAQSection';
import KeyDatesView from './KeyDatesView';
import BentoGrid from './BentoGrid';
import CustomTileDialog from './CustomTileDialog';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarPicker } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import { fr } from 'date-fns/locale';
import { cn } from '@/lib/utils';
import ReactMarkdown from 'react-markdown';
import { getOrderedTiles, reindex } from '@/lib/bentoTiles';
import ServiceTagPicker from '@/components/ServiceTagPicker';
import { SERVICE_TAGS } from '@/lib/serviceTags';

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
  const [quickSetupOpen, setQuickSetupOpen] = useState(false);

  const tiles = getOrderedTiles(project);

  const saveTiles = (next) => onProjectSave?.({ custom_tiles: next });

  const handleTileSubmit = (tile) => {
    const list = tiles.filter((t) => t.id !== tile.id);
    saveTiles(reindex([...list, tile]));
  };

  const handleTileDelete = (tile) => {
    if (!confirm('Supprimer cette tuile ?')) return;
    const raw = Array.isArray(project.custom_tiles) ? project.custom_tiles : [];
    let next;
    if (tile.system) {
      // Mark the system tile as hidden so it is not re-seeded on next load.
      const idx = raw.findIndex((t) => t.id === tile.id);
      if (idx >= 0) {
        next = raw.slice();
        next[idx] = { ...next[idx], hidden: true };
      } else {
        // System tile not yet persisted (only seeded in memory) — store a hidden marker.
        next = [...raw, { ...tile, hidden: true }];
      }
    } else {
      next = raw.filter((t) => t.id !== tile.id);
    }
    saveTiles(reindex(next));
  };

  const handleTileResize = (tile) => {
    const next = tiles.map((t) =>
      t.id === tile.id ? { ...t, width: t.width === 2 ? 1 : 2 } : t
    );
    saveTiles(next);
  };

  const handleTileEdit = (tile) => {
    setEditingTile(tile);
    setTileDialogOpen(true);
  };

  const handleClickSystem = (tile) => {
    if (tile.type === 'progress') return; // no popup
    setDialog(tile.type);
  };

  const handleClickCustom = (tile) => {
    if (tile.type === 'link' && tile.url) {
      window.open(tile.url, '_blank', 'noopener,noreferrer');
    } else if (tile.type === 'note' && !tile.display_inline) {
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
              {/* Tag de service — lecture seule pour clients, éditable pour admin via popover */}
              {project.service_tag && !isAdmin && (() => {
                const cfg = SERVICE_TAGS[project.service_tag];
                if (!cfg) return null;
                return (
                  <span
                    className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
                    style={{ background: cfg.bg, color: cfg.fg }}
                  >
                    {cfg.label}
                  </span>
                );
              })()}
              {isAdmin && (
                <Popover>
                  <PopoverTrigger asChild>
                    <button
                      className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full transition border hover:bg-muted/60"
                      style={(() => {
                        const cfg = project.service_tag && SERVICE_TAGS[project.service_tag];
                        return cfg
                          ? { background: cfg.bg, color: cfg.fg, borderColor: cfg.ring }
                          : { borderColor: 'rgba(0,0,0,0.15)', color: 'rgba(0,0,0,0.55)' };
                      })()}
                      title="Changer la taxonomie de service"
                    >
                      {project.service_tag ? SERVICE_TAGS[project.service_tag]?.label : '+ Service'}
                    </button>
                  </PopoverTrigger>
                  <PopoverContent align="start" className="w-auto p-2">
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-2 px-1">
                      Taxonomie de service
                    </div>
                    <ServiceTagPicker
                      value={project.service_tag}
                      onChange={(tag) => onProjectSave?.({ service_tag: tag || null })}
                    />
                  </PopoverContent>
                </Popover>
              )}
              {isAdmin && (
                <button
                  onClick={() => setQuickSetupOpen(true)}
                  className="ml-auto inline-flex items-center gap-1 text-[10px] font-medium px-2 py-1 rounded-full bg-primary/10 text-primary hover:bg-primary/15 transition"
                  title="Configurer le projet automatiquement avec l'IA"
                >
                  <Sparkles className="w-3 h-3" /> Configuration rapide
                </button>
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

        {/* Vidéo compacte */}
        {project.onboarding_video_url && (
          <CompactVideoButton url={project.onboarding_video_url} title="Découvrir l'espace" />
        )}

        {/* Bento grid (drag & drop) */}
        <BentoGrid
          tiles={tiles}
          isAdmin={isAdmin}
          onReorder={saveTiles}
          onEdit={handleTileEdit}
          onDelete={handleTileDelete}
          onResize={handleTileResize}
          onClickSystem={handleClickSystem}
          onClickCustom={handleClickCustom}
          onOpenKeyDates={() => setDialog('key_dates')}
          tasks={tasks}
          documents={documents}
          resources={resources}
          faqs={faqs}
          project={project}
        />

        {/* Add tile button (admin only) */}
        {isAdmin && (
          <button
            onClick={() => {
              setEditingTile(null);
              setTileDialogOpen(true);
            }}
            className="w-full py-3 rounded-2xl border border-dashed border-border hover:border-foreground/40 hover:bg-muted/40 transition text-sm text-muted-foreground hover:text-foreground flex items-center justify-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Ajouter une tuile
          </button>
        )}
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

      <QuickSetupDialog
        open={quickSetupOpen}
        onOpenChange={setQuickSetupOpen}
        project={project}
        onApplied={() => {
          // Recharge complète pour récupérer tasks, dates clés, ressources, etc.
          if (typeof window !== 'undefined') window.location.reload();
        }}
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
        open={dialog === 'key_dates'}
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
        open={dialog === 'documents'}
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