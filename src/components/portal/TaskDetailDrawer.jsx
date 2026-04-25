import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Calendar, User, Tag, Clock, History, MessageCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import { formatDateRange } from '@/lib/clientPortal';
import ReactMarkdown from 'react-markdown';
import TaskComments from './TaskComments';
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

export default function TaskDetailDrawer({ task, identity, onClose, onUpdated }) {
  const [tab, setTab] = useState('details');
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (!task) return;
    base44.entities.TaskHistory.filter({ task_id: task.id }, '-created_date', 50).then(setHistory);
  }, [task?.id]);

  if (!task) return null;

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
              <div className="text-xs uppercase tracking-wider text-muted-foreground mb-2">
                {task.section || 'Tâche'} · {STATUS_LABEL[task.status]}
              </div>
              <h2 className="font-serif text-3xl font-light leading-tight">{task.title}</h2>
            </div>
            <button onClick={onClose} className="p-2 hover:bg-muted rounded-full transition">
              <X className="w-5 h-5" />
            </button>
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
              <div className="p-8 space-y-6">
                <div className="grid grid-cols-2 gap-6">
                  <Meta icon={Calendar} label="Période">
                    {formatDateRange(task.start_date, task.due_date) || '—'}
                  </Meta>
                  <Meta icon={User} label="Responsable">
                    {task.assignee_name || '—'}
                  </Meta>
                  <Meta icon={Clock} label="Statut">
                    {STATUS_LABEL[task.status]}
                  </Meta>
                  <Meta icon={Tag} label="Priorité">
                    <span className="capitalize">{task.priority}</span>
                  </Meta>
                </div>

                {task.description && (
                  <div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3">
                      Description
                    </div>
                    <div className="prose prose-sm max-w-none text-foreground">
                      <ReactMarkdown>{task.description}</ReactMarkdown>
                    </div>
                  </div>
                )}

                {task.attachments?.length > 0 && (
                  <div>
                    <div className="text-xs uppercase tracking-wider text-muted-foreground mb-3">
                      Pièces jointes
                    </div>
                    <div className="space-y-2">
                      {task.attachments.map((a, i) => (
                        <a
                          key={i}
                          href={a.url}
                          target="_blank"
                          rel="noreferrer"
                          className="block px-4 py-3 rounded-lg border border-border hover:bg-muted text-sm transition"
                        >
                          {a.name}
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {tab === 'comments' && (
              <TaskComments task={task} identity={identity} />
            )}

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
                          <span className="text-muted-foreground">{ACTION_LABEL[h.action] || h.action}</span>
                          {h.note && <span className="text-muted-foreground"> — {h.note}</span>}
                          {h.old_value && h.new_value && (
                            <div className="mt-1 text-xs text-muted-foreground">
                              <span className="line-through">{h.old_value}</span> → <span className="text-foreground">{h.new_value}</span>
                            </div>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground mt-1">
                          {formatDistanceToNow(new Date(h.created_date), { addSuffix: true, locale: fr })}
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

function Meta({ icon: Icon, label, children }) {
  return (
    <div>
      <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground mb-1.5">
        <Icon className="w-3.5 h-3.5" />
        {label}
      </div>
      <div className="text-sm text-foreground">{children}</div>
    </div>
  );
}