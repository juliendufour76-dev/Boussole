import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ExternalLink, Globe2, User, Calendar, Wrench, Pencil, Trash2, Timer } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { TICKET_STATUSES, TICKET_PRIORITIES, statusMeta } from '@/lib/maintenance';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const UNASSIGNED_VALUE = '__unassigned__';
import StatusBadge from './StatusBadge';
import PriorityBadge from './PriorityBadge';
import TypeBadge from './TypeBadge';
import TicketMessageList from './TicketMessageList';
import TicketComposer from './TicketComposer';
import TicketEditDialog from './TicketEditDialog';

export default function TicketDetailDrawer({ ticket, site, identity, isAgency, onClose, onUpdated, onDeleted }) {
  const { toast } = useToast();
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [localTicket, setLocalTicket] = useState(ticket);
  const [assignableUsers, setAssignableUsers] = useState([]);
  const [editOpen, setEditOpen] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [durationInput, setDurationInput] = useState('');

  useEffect(() => {
    setLocalTicket(ticket);
    setDurationInput(
      ticket?.intervention_duration_minutes != null
        ? String(ticket.intervention_duration_minutes)
        : ''
    );
  }, [ticket]);

  // Fetch admins + développeurs pour le sélecteur d'assigné (agency uniquement, une fois ouvert).
  useEffect(() => {
    if (!isAgency || !ticket?.id || assignableUsers.length > 0) return;
    base44.functions.invoke('listAssignableUsers', {}).then((res) => {
      if (res?.data?.users) setAssignableUsers(res.data.users);
    });
  }, [isAgency, ticket?.id, assignableUsers.length]);

  useEffect(() => {
    if (!ticket?.id) return;
    let active = true;
    base44.entities.TicketMessage.filter({ ticket_id: ticket.id }, 'created_date').then((m) => {
      if (active) setMessages(m);
    });
    const unsub = base44.entities.TicketMessage.subscribe((event) => {
      if (event.data?.ticket_id !== ticket.id) return;
      setMessages((prev) => {
        if (event.type === 'create') return [...prev, event.data];
        if (event.type === 'update') return prev.map((m) => (m.id === event.id ? event.data : m));
        if (event.type === 'delete') return prev.filter((m) => m.id !== event.id);
        return prev;
      });
    });
    return () => {
      active = false;
      unsub();
    };
  }, [ticket?.id]);

  const handleSendMessage = async ({ content, attachments }) => {
    setSending(true);
    await base44.functions.invoke('postTicketMessage', {
      ticket_id: ticket.id,
      content,
      attachments,
      author_name: identity?.name || identity?.email || 'Utilisateur',
      author_email: identity?.email,
      author_type: isAgency ? 'agency' : 'client',
    });
    setSending(false);
  };

  const updateField = async (patch) => {
    const res = await base44.functions.invoke('updateTicketStatus', {
      ticket_id: ticket.id,
      patch,
      actor_name: identity?.name || identity?.email,
      actor_email: identity?.email,
      actor_type: isAgency ? 'agency' : 'client',
    });
    if (res?.data?.ticket) {
      setLocalTicket(res.data.ticket);
      onUpdated?.(res.data.ticket);
      return { ok: true };
    }
    if (res?.data?.error) {
      toast({
        title: 'Action impossible',
        description: res.data.error,
        variant: 'destructive',
      });
      return { ok: false, error: res.data.error };
    }
    return { ok: false };
  };

  const handleStatusChange = async (newStatus) => {
    const requiresDuration =
      (newStatus === 'waiting_validation' || newStatus === 'validated') &&
      newStatus !== localTicket.status;
    if (requiresDuration) {
      const current =
        localTicket.intervention_duration_minutes ??
        (durationInput ? Number(durationInput) : 0);
      if (!current || current <= 0) {
        toast({
          title: "Durée d'intervention requise",
          description:
            "Renseignez la durée d'intervention (en minutes) avant de clôturer le ticket.",
          variant: 'destructive',
        });
        return;
      }
      // S'assure que la durée saisie localement est bien persistée avec le changement de statut.
      if (
        durationInput &&
        Number(durationInput) !== localTicket.intervention_duration_minutes
      ) {
        await updateField({ intervention_duration_minutes: Number(durationInput) });
      }
    }
    await updateField({ status: newStatus });
  };

  const handleDurationBlur = async () => {
    const value = durationInput === '' ? null : Number(durationInput);
    if (value !== null && (Number.isNaN(value) || value < 0)) return;
    if (value === (localTicket.intervention_duration_minutes ?? null)) return;
    await updateField({ intervention_duration_minutes: value });
  };

  const handleDelete = async () => {
    if (!ticket?.id) return;
    setDeleting(true);
    try {
      await base44.entities.Ticket.delete(ticket.id);
      onDeleted?.(ticket.id);
      setConfirmDelete(false);
      onClose?.();
    } finally {
      setDeleting(false);
    }
  };

  return (
    <AnimatePresence>
      {ticket && localTicket && (
        <>
          <motion.div
            className="fixed inset-0 bg-black/40 z-40"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className="fixed inset-0 z-50 flex items-center justify-center p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          >
            <motion.div
              className="w-full max-w-2xl max-h-[90vh] bg-background rounded-2xl shadow-2xl flex flex-col overflow-hidden"
              initial={{ scale: 0.96, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.96, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              onClick={(e) => e.stopPropagation()}
            >
            {/* Header */}
            <div className="px-6 py-4 border-b border-border flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                  <span className="text-xs font-mono text-muted-foreground">
                    #{localTicket.ticket_number || '—'}
                  </span>
                  <StatusBadge status={localTicket.status} />
                  <TypeBadge type={localTicket.type} />
                  <PriorityBadge priority={localTicket.priority} />
                </div>
                <h2 className="font-serif text-2xl text-foreground leading-tight">
                  {localTicket.title}
                </h2>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                {isAgency && (
                  <>
                    <button
                      onClick={() => setEditOpen(true)}
                      title="Modifier le ticket"
                      className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center text-muted-foreground"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => setConfirmDelete(true)}
                      title="Supprimer le ticket"
                      className="w-8 h-8 rounded-full hover:bg-destructive/10 hover:text-destructive flex items-center justify-center text-muted-foreground"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
                <button
                  onClick={onClose}
                  className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center text-muted-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              {/* Site info */}
              {site && (
                <div className="rounded-xl bg-muted/50 p-4 space-y-2">
                  <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    <Globe2 className="w-3.5 h-3.5" /> Site
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="font-medium text-foreground">{site.name}</div>
                    {site.url && (
                      <a
                        href={site.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-primary hover:underline flex items-center gap-1"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Ouvrir
                      </a>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px] text-muted-foreground">
                    {site.cms && (
                      <div>
                        <span className="opacity-60">CMS :</span> {site.cms}
                      </div>
                    )}
                    {site.builder && (
                      <div>
                        <span className="opacity-60">Builder :</span> {site.builder}
                      </div>
                    )}
                    {site.theme && (
                      <div>
                        <span className="opacity-60">Thème :</span> {site.theme}
                      </div>
                    )}
                    {site.host && (
                      <div>
                        <span className="opacity-60">Hébergeur :</span> {site.host}
                      </div>
                    )}
                    {site.contract_description && (
                      <div className="col-span-2">
                        <span className="opacity-60">Contrat :</span> {site.contract_description}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Description */}
              {localTicket.description && (
                <div>
                  <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-2">
                    Description
                  </div>
                  <div className="text-sm whitespace-pre-wrap leading-relaxed text-foreground">
                    {localTicket.description}
                  </div>
                  {localTicket.page_url && (
                    <a
                      href={localTicket.page_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-xs text-primary hover:underline"
                    >
                      <ExternalLink className="w-3 h-3" />
                      {localTicket.page_url}
                    </a>
                  )}
                </div>
              )}

              {/* Agency controls */}
              {isAgency && (
                <div className="rounded-xl border border-border/60 p-4 space-y-3">
                  <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                    <Wrench className="w-3.5 h-3.5" /> Gestion
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-[11px] text-muted-foreground">Statut</label>
                      <Select
                        value={localTicket.status}
                        onValueChange={handleStatusChange}
                      >
                        <SelectTrigger className="h-9 text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {TICKET_STATUSES.map((s) => (
                            <SelectItem key={s.value} value={s.value}>
                              {s.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-[11px] text-muted-foreground">Priorité</label>
                      <Select
                        value={localTicket.priority}
                        onValueChange={(v) => updateField({ priority: v })}
                      >
                        <SelectTrigger className="h-9 text-sm">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {TICKET_PRIORITIES.map((p) => (
                            <SelectItem key={p.value} value={p.value}>
                              {p.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-[11px] text-muted-foreground">Responsable</label>
                      <Select
                        value={localTicket.assignee_email || UNASSIGNED_VALUE}
                        onValueChange={(v) => {
                          if (v === UNASSIGNED_VALUE) {
                            updateField({ assignee_email: null, assignee_name: null });
                          } else {
                            const u = assignableUsers.find((x) => x.email === v);
                            updateField({
                              assignee_email: v,
                              assignee_name: u?.full_name || v.split('@')[0],
                            });
                          }
                        }}
                      >
                        <SelectTrigger className="h-9 text-sm">
                          <SelectValue placeholder="Choisir un responsable" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value={UNASSIGNED_VALUE}>
                            <span className="italic text-muted-foreground">Non assigné</span>
                          </SelectItem>
                          {assignableUsers.map((u) => (
                            <SelectItem key={u.email} value={u.email}>
                              {u.full_name}{' '}
                              <span className="text-[10px] text-muted-foreground">
                                · {u.role === 'admin' ? 'Admin' : 'Dev'}
                              </span>
                            </SelectItem>
                          ))}
                          {/* Afficher l'assigné actuel s'il n'est plus dans la liste (rôle changé) */}
                          {localTicket.assignee_email &&
                            !assignableUsers.find((u) => u.email === localTicket.assignee_email) && (
                              <SelectItem value={localTicket.assignee_email}>
                                {localTicket.assignee_name || localTicket.assignee_email}
                              </SelectItem>
                            )}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <label className="text-[11px] text-muted-foreground">Échéance</label>
                      <Input
                        type="date"
                        defaultValue={localTicket.due_date || ''}
                        onBlur={(e) => updateField({ due_date: e.target.value || null })}
                        className="h-9 text-sm"
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                        <Timer className="w-3 h-3" />
                        Durée d'intervention (minutes) — requise pour clôturer
                      </label>
                      <Input
                        type="number"
                        min="0"
                        step="1"
                        value={durationInput}
                        onChange={(e) => setDurationInput(e.target.value)}
                        onBlur={handleDurationBlur}
                        placeholder="Ex. 45"
                        className="h-9 text-sm mt-1"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Meta */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <User className="w-3.5 h-3.5" />
                  <span>
                    Émetteur :{' '}
                    <strong className="text-foreground">
                      {localTicket.requester_name || localTicket.requester_email}
                    </strong>
                  </span>
                </div>
                {localTicket.due_date && (
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Calendar className="w-3.5 h-3.5" />
                    Échéance : <strong className="text-foreground">{localTicket.due_date}</strong>
                  </div>
                )}
              </div>

              {/* Attachments */}
              {localTicket.attachments?.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    Pièces jointes initiales
                  </div>
                  {localTicket.attachments.map((a, i) => (
                    <a
                      key={i}
                      href={a.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline flex items-center gap-1"
                    >
                      <ExternalLink className="w-3 h-3" /> {a.name || 'Fichier'}
                    </a>
                  ))}
                </div>
              )}

              <div className="border-t border-border pt-5">
                <div className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-3">
                  Conversation & historique
                </div>
                <TicketMessageList messages={messages} />
              </div>
            </div>

            {/* Composer */}
            <div className="border-t border-border px-6 py-4 bg-card">
              <TicketComposer onSubmit={handleSendMessage} sending={sending} />
            </div>
            </motion.div>
          </motion.div>

          <TicketEditDialog
            open={editOpen}
            onOpenChange={setEditOpen}
            ticket={localTicket}
            onUpdated={(t) => {
              setLocalTicket(t);
              onUpdated?.(t);
            }}
          />

          <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Supprimer ce ticket ?</AlertDialogTitle>
                <AlertDialogDescription>
                  Cette action est définitive. Le ticket #{localTicket.ticket_number || '—'}{' '}
                  et tous ses messages seront supprimés.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={deleting}>Annuler</AlertDialogCancel>
                <AlertDialogAction
                  onClick={handleDelete}
                  disabled={deleting}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  {deleting ? 'Suppression…' : 'Supprimer'}
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </AnimatePresence>
  );
}