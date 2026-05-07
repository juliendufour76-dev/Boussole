import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X, Calendar, User, Tag, Clock, History, MessageCircle,
  Paperclip, Upload, Trash2, Edit3, FileText
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { base44 } from '@/api/base44Client';
import { formatDateRange } from '@/lib/clientPortal';
import ReactMarkdown from 'react-markdown';
import TaskComments from './TaskComments';
import { DateEditor, AssigneeEditor } from './TaskInlineEditor';
import { PriorityEditor, PriorityChip } from './PriorityEditor';
import InlineEditableText from './InlineEditableText';
import { formatDistanceToNow } from 'date-fns';
import { fr } from 'date-fns/locale';

const STATUS_LABEL = {
  todo: 'À faire',
  in_progress: 'En cours',
  blocked: 'Bloquée',
  done: 'Terminée',
};

const ACTION_LABEL = {
  created: 'a créé la tâche',
  updated: 'a mis à jour',
  status_changed: 'a changé le statut',
  assigned: 'a assigné',
  due_date_changed: 'a modifié la deadline',
  completed: 'a marqué terminée',
  reopened: 'a rouvert',
  commented: 'a commenté',
};

export default function TaskDetailDrawer({ task, identity, onClose, onUpdated, onSave, onDelete, isAdmin = false, members = [] }) {
  const [tab, setTab] = useState('details');
  const [history, setHistory] = useState([]);
  const [editingDesc, setEditingDesc] = useState(false);
  const [descValue, setDescValue] = useState('');
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!task) return;
    setDescValue(task.description || '');
    setEditingDesc(false);
    base44.entities.TaskHistory.filter({ task_id: task.id }, '-created_date', 50).then(setHistory);
  }, [task?.id]);

  if (!task) return null;

  const saveDescription = async () => {
    setEditingDesc(false);
    if (descValue !== (task.description || '')) {
      await onSave?.(task, { description: descValue }, { reason: 'updated' });
    }
  };

  const handleUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    const { file_url } = await base44.integrations.Core.UploadFile({ file });
    const next = [...(task.attachments || []), { name: file.name, url: file_url }];
    await onSave?.(task, { attachments: next }, { reason: 'updated' });
    setUploading(false);
    e.target.value = '';
  };

  const removeAttachment = async (idx) => {
    const next = (task.attachments || []).filter((_, i) => i !== idx);
    await onSave?.(task, { attachments: next }, { reason: 'updated' });
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="fixed inset-0 z-50 bg-black/30 backdrop-blur-sm"
        onClick={onClose}
      >
        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 28, stiffness: 240 }}
          className="absolute right-0 top-0 bottom-0 w-full max-w-2xl bg-background shadow-2xl flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="flex items-start justify-between px-8 py-6 border-b border-border">
            <div className="flex-1 pr-4">
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2 flex items-center gap-2">
                <span>{task.section || 'Tâche'} · {STATUS_LABEL[task.status]}</span>
                <PriorityChip priority={task.priority || 'medium'} size="sm" />
              </div>
              {isAdmin ? (
                <InlineEditableText
                  as="h2"
                  value={task.title}
                  onSave={async (v) => {
                    if (v) await onSave?.(task, { title: v }, { reason: 'updated' });
                  }}
                  className="font-serif text-3xl font-light leading-tight"
                  inputClassName="font-serif text-3xl font-light leading-tight w-full"
                  placeholder="Titre de la tâche"
                  showEditIcon={false}
                />
              ) : (
                <h2 className="font-serif text-3xl font-light leading-tight">{task.title}</h2>
              )}
            </div>
            <div className="flex items-center gap-1">
              {isAdmin && onDelete && (
                <button
                  onClick={() => {
                    if (window.confirm(`Supprimer la tâche « ${task.title} » ? Cette action est irréversible.`)) {
                      onDelete(task);
                    }
                  }}
                  className="p-2 hover:bg-destructive/10 hover:text-destructive rounded-full transition text-muted-foreground"
                  title="Supprimer la tâche"
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              )}
              <button onClick={onClose} className="p-2 hover:bg-muted rounded-full transition">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Tabs */}
          <div className="flex gap-1 px-8 pt-4 border-b border-border">
            {[
              { id: 'details', label: 'Détails', icon: Tag },
              { id: 'comments', label: 'Commentaires', icon: MessageCircle },
              { id: 'history', label: 'Historique', icon: History },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 -mb-px transition-colors ${
                  tab === id
                    ? 'border-foreground text-foreground'
                    : 'border-transparent text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>

          {/* Body */}
          <div className="flex-1 overflow-y-auto scrollbar-thin">
            {tab === 'details' && (
              <div className="p-8 space-y-8">
                {/* Editable meta grid */}
                <div className="grid grid-cols-2 gap-4">
                  <DateEditor task={task} onSave={onSave} canEdit={isAdmin}>
                    <button
                      disabled={!isAdmin}
                      className="text-left p-3 rounded-lg border border-border enabled:hover:bg-muted/50 transition-colors disabled:cursor-default"
                    >
                      <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground mb-1.5">
                        <Calendar className="w-3.5 h-3.5" /> Échéance
                      </div>
                      <div className="text-sm text-foreground">
                        {formatDateRange(task.start_date, task.due_date) || (
                          <span className="text-muted-foreground italic">
                            {isAdmin ? 'Cliquer pour définir' : 'Non définie'}
                          </span>
                        )}
                      </div>
                    </button>
                  </DateEditor>

                  <AssigneeEditor task={task} onSave={onSave} canEdit={isAdmin} members={members}>
                    <button
                      disabled={!isAdmin}
                      className="text-left p-3 rounded-lg border border-border enabled:hover:bg-muted/50 transition-colors disabled:cursor-default"
                    >
                      <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground mb-1.5">
                        <User className="w-3.5 h-3.5" /> Responsable
                      </div>
                      <div className="text-sm text-foreground">
                        {task.assignee_name ? (
                          <div className="flex items-center gap-2">
                            <span>{task.assignee_name}</span>
                            {task.notify_assignee && task.assignee_email && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-brand/15 text-brand font-medium">
                                Notif activée
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-muted-foreground italic">
                            {isAdmin ? 'Cliquer pour assigner' : 'Non assignée'}
                          </span>
                        )}
                      </div>
                    </button>
                  </AssigneeEditor>

                  <div className="p-3 rounded-lg border border-border">
                    <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground mb-1.5">
                      <Clock className="w-3.5 h-3.5" /> Statut
                    </div>
                    <div className="text-sm text-foreground">{STATUS_LABEL[task.status]}</div>
                  </div>

                  <PriorityEditor task={task} onSave={onSave} canEdit={isAdmin}>
                    <button
                      disabled={!isAdmin}
                      className="text-left p-3 rounded-lg border border-border enabled:hover:bg-muted/50 transition-colors disabled:cursor-default w-full"
                    >
                      <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground mb-1.5">
                        <Tag className="w-3.5 h-3.5" /> Priorité
                      </div>
                      <PriorityChip priority={task.priority || 'medium'} size="sm" />
                    </button>
                  </PriorityEditor>
                </div>

                {/* Description */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="text-xs uppercase tracking-wider text-muted-foreground">
                      Description
                    </div>
                    {!editingDesc && isAdmin && (
                      <button
                        onClick={() => setEditingDesc(true)}
                        className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1"
                      >
                        <Edit3 className="w-3 h-3" /> Modifier
                      </button>
                    )}
                  </div>
                  {editingDesc && isAdmin ? (
                    <div className="space-y-2">
                      <Textarea
                        value={descValue}
                        onChange={(e) => setDescValue(e.target.value)}
                        placeholder="Décrivez la tâche, le contexte, les attentes… (markdown supporté)"
                        className="min-h-[160px]"
                        autoFocus
                      />
                      <div className="flex gap-2 justify-end">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => {
                            setDescValue(task.description || '');
                            setEditingDesc(false);
                          }}
                        >
                          Annuler
                        </Button>
                        <Button size="sm" onClick={saveDescription}>
                          Enregistrer
                        </Button>
                      </div>
                    </div>
                  ) : task.description ? (
                    <div className="prose prose-sm max-w-none text-foreground">
                      <ReactMarkdown>{task.description}</ReactMarkdown>
                    </div>
                  ) : isAdmin ? (
                    <button
                      onClick={() => setEditingDesc(true)}
                      className="w-full text-sm text-muted-foreground italic text-left p-4 border border-dashed border-border rounded-lg hover:border-foreground/40 hover:text-foreground transition"
                    >
                      Aucune description. Cliquer pour en ajouter…
                    </button>
                  ) : (
                    <p className="text-sm text-muted-foreground italic">Aucune description.</p>
                  )}
                </div>

                {/* Attachments */}
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
                      <Paperclip className="w-3.5 h-3.5" /> Pièces jointes
                      {task.attachments?.length > 0 && (
                        <span className="font-mono">({task.attachments.length})</span>
                      )}
                    </div>
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 disabled:opacity-50"
                    >
                      <Upload className="w-3 h-3" />
                      {uploading ? 'Envoi…' : 'Ajouter'}
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      onChange={handleUpload}
                      className="hidden"
                    />
                  </div>
                  {task.attachments?.length > 0 ? (
                    <div className="space-y-2">
                      {task.attachments.map((a, i) => (
                        <div
                          key={i}
                          className="group flex items-center gap-3 px-4 py-3 rounded-lg border border-border hover:bg-muted/50 transition"
                        >
                          <FileText className="w-4 h-4 text-muted-foreground shrink-0" />
                          <a
                            href={a.url}
                            target="_blank"
                            rel="noreferrer"
                            className="flex-1 text-sm text-foreground hover:underline truncate"
                          >
                            {a.name}
                          </a>
                          <button
                            onClick={() => removeAttachment(i)}
                            className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive transition"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <button
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full text-sm text-muted-foreground italic p-4 border border-dashed border-border rounded-lg hover:border-foreground/40 hover:text-foreground transition flex items-center justify-center gap-2"
                    >
                      <Upload className="w-4 h-4" />
                      Glisser un fichier ou cliquer pour téléverser
                    </button>
                  )}
                </div>
              </div>
            )}

            {tab === 'comments' && <TaskComments task={task} identity={identity} />}

            {tab === 'history' && (
              <div className="p-8">
                {history.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Aucune modification enregistrée.</p>
                ) : (
                  <ol className="relative border-l border-border ml-2 space-y-6">
                    {history.map((h) => (
                      <li key={h.id} className="pl-6 relative">
                        <span className="absolute -left-1.5 top-1.5 w-3 h-3 rounded-full bg-background border-2 border-foreground" />
                        <div className="text-sm text-foreground">
                          <strong className="font-medium">{h.actor_name || 'Système'}</strong>{' '}
                          <span className="text-muted-foreground">
                            {ACTION_LABEL[h.action] || h.action}
                          </span>
                          {h.note && <span className="text-muted-foreground"> — {h.note}</span>}
                          {h.old_value && h.new_value && (
                            <div className="mt-1 text-xs text-muted-foreground">
                              <span className="line-through">{h.old_value}</span> →{' '}
                              <span className="text-foreground">{h.new_value}</span>
                            </div>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          {formatDistanceToNow(new Date(h.created_date), {
                            addSuffix: true,
                            locale: fr,
                          })}
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}