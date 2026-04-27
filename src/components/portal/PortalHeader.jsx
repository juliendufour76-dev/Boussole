import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, X, Link2, Check, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { daysUntil } from '@/lib/clientPortal';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarPicker } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import { fr } from 'date-fns/locale';
import InlineEditableText from './InlineEditableText';
import { cn } from '@/lib/utils';

function CopyClientLinkButton({ project }) {
  const [copied, setCopied] = useState(false);
  const token = project?.access_token;
  if (!token) return null;
  const url = `${window.location.origin}/portail?token=${encodeURIComponent(token)}`;
  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };
  return (
    <button
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-foreground/5 hover:bg-foreground/10 text-foreground transition"
      title="Copier le lien d'accès client"
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5" />
          Lien copié
        </>
      ) : (
        <>
          <Link2 className="w-3.5 h-3.5" />
          Copier le lien client
        </>
      )}
    </button>
  );
}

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
              <X className="w-3.5 h-3.5 mr-1.5" /> Retirer la date
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

export default function PortalHeader({ project, identity, isAdmin, onProjectSave }) {
  const dDay = daysUntil(project.delivery_date);
  const launched = project.start_date && new Date(project.start_date) <= new Date();

  const fmtDate = (d) =>
    d ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' }) : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="relative overflow-hidden rounded-3xl bg-card border border-border"
    >
      {project.cover_image_url && (
        <div className="absolute inset-0 opacity-20">
          <img src={project.cover_image_url} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-card via-card/60 to-transparent" />
        </div>
      )}
      <div className="relative p-8 md:p-12">
        <div className="flex items-center justify-between gap-3 mb-6 flex-wrap">
          <div className="flex items-center gap-2">
            <div
              className="w-2 h-2 rounded-full"
              style={{ background: project.color || 'hsl(var(--brand))' }}
            />
            <span className="text-xs font-medium tracking-[0.15em] text-muted-foreground uppercase">
              {launched ? 'En cours' : 'À venir'} · Projet
            </span>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {isAdmin && (
              <Link
                to="/projects"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-foreground/5 hover:bg-foreground/10 text-foreground transition"
                title="Retour à la liste des projets"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Tous les projets
              </Link>
            )}
            {isAdmin && <CopyClientLinkButton project={project} />}
          </div>
        </div>

        <h1 className="font-serif text-4xl md:text-6xl font-light text-foreground leading-[1.05] tracking-tight max-w-3xl">
          {identity?.name && (
            <span className="block text-muted-foreground text-2xl md:text-3xl mb-2 italic font-light">
              Bonjour {identity.name},
            </span>
          )}
          {isAdmin ? (
            <InlineEditableText
              as="span"
              value={project.name}
              onSave={(v) => v && onProjectSave?.({ name: v })}
              className="block"
              inputClassName="font-serif text-4xl md:text-6xl font-light w-full"
              placeholder="Nom du projet"
              showEditIcon={false}
            />
          ) : (
            project.name
          )}
        </h1>

        <div className="mt-6 max-w-2xl">
          {isAdmin ? (
            <InlineEditableText
              value={project.description}
              onSave={(v) => onProjectSave?.({ description: v })}
              multiline
              className="text-muted-foreground text-pretty leading-relaxed block"
              inputClassName="text-muted-foreground leading-relaxed"
              placeholder="Ajouter une description du projet…"
              showEditIcon={false}
            />
          ) : (
            project.description && (
              <p className="text-muted-foreground text-pretty leading-relaxed">
                {project.description}
              </p>
            )
          )}
        </div>

        <div className="mt-8 flex flex-wrap gap-6 text-sm">
          <ProjectDateEditor
            value={project.start_date}
            onChange={(d) => onProjectSave?.({ start_date: d })}
            canEdit={isAdmin}
          >
            <button
              disabled={!isAdmin}
              className={cn(
                'flex items-center gap-2 text-muted-foreground rounded-md px-2 -mx-2 py-1 transition-colors',
                isAdmin && 'hover:bg-muted/50 cursor-pointer',
                !isAdmin && 'cursor-default'
              )}
            >
              <Calendar className="w-4 h-4" />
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
                'flex items-center gap-2 text-muted-foreground rounded-md px-2 -mx-2 py-1 transition-colors',
                isAdmin && 'hover:bg-muted/50 cursor-pointer',
                !isAdmin && 'cursor-default'
              )}
            >
              <Clock className="w-4 h-4" />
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
                  <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-accent text-accent-foreground">
                    J−{dDay}
                  </span>
                )}
              </span>
            </button>
          </ProjectDateEditor>
        </div>
      </div>
    </motion.div>
  );
}