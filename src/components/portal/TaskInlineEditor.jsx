import React, { useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Bell, BellOff } from 'lucide-react';
import { fr } from 'date-fns/locale';

// Inline editor for due date — popover with calendar
export function DateEditor({ task, onSave, children, canEdit = true }) {
  const [open, setOpen] = useState(false);

  if (!canEdit) return <>{children}</>;

  const handleSelect = async (date) => {
    if (!date) return;
    const iso = date.toISOString().split('T')[0];
    setOpen(false);
    if (iso !== task.due_date) {
      await onSave(task, { due_date: iso }, { reason: 'due_date_changed' });
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent className="w-auto p-0" align="end" onClick={(e) => e.stopPropagation()}>
        <Calendar
          mode="single"
          selected={task.due_date ? new Date(task.due_date) : undefined}
          onSelect={handleSelect}
          locale={fr}
          initialFocus
        />
        {task.due_date && (
          <div className="p-2 border-t border-border">
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-muted-foreground"
              onClick={async () => {
                setOpen(false);
                await onSave(task, { due_date: null }, { reason: 'due_date_changed' });
              }}
            >
              Retirer la date
            </Button>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

// Inline editor for assignee — dropdown of project members + notif checkbox
export function AssigneeEditor({ task, onSave, children, canEdit = true, members = [] }) {
  const [open, setOpen] = useState(false);
  const initialEmail = task.assignee_email || '';
  const [selectedEmail, setSelectedEmail] = useState(initialEmail || '__none__');
  const [notify, setNotify] = useState(!!task.notify_assignee);

  // Reset state when popover opens
  const handleOpenChange = (o) => {
    if (o) {
      setSelectedEmail(task.assignee_email || '__none__');
      setNotify(!!task.notify_assignee);
    }
    setOpen(o);
  };

  if (!canEdit) return <>{children}</>;

  const handleSave = async () => {
    setOpen(false);
    let patch;
    if (selectedEmail === '__none__') {
      patch = { assignee_name: null, assignee_email: null, notify_assignee: false };
    } else {
      const m = members.find((mb) => mb.email === selectedEmail);
      patch = {
        assignee_name: m?.name || m?.email || null,
        assignee_email: m?.email || null,
        notify_assignee: notify,
      };
    }
    const changedAssignee =
      (patch.assignee_email || '') !== (task.assignee_email || '');
    await onSave(
      task,
      patch,
      { reason: changedAssignee ? 'assigned' : 'updated' }
    );
  };

  return (
    <Popover open={open} onOpenChange={handleOpenChange}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent className="w-80 p-4" align="end" onClick={(e) => e.stopPropagation()}>
        <div className="space-y-3">
          <div>
            <label className="text-[10px] uppercase tracking-wider text-muted-foreground">
              Responsable
            </label>
            {members.length === 0 ? (
              <p className="mt-2 text-xs text-muted-foreground italic leading-relaxed">
                Aucun membre dans le projet. Ajoutez-en depuis « Permissions » en bas de page
                pour pouvoir assigner cette tâche.
              </p>
            ) : (
              <Select value={selectedEmail} onValueChange={setSelectedEmail}>
                <SelectTrigger className="mt-1 h-9">
                  <SelectValue placeholder="Choisir un membre" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none__">— Non assignée —</SelectItem>
                  {members.map((m) => (
                    <SelectItem key={m.email} value={m.email}>
                      <div className="flex flex-col">
                        <span>{m.name || m.email}</span>
                        {m.name && (
                          <span className="text-[10px] text-muted-foreground">{m.email}</span>
                        )}
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>
          {selectedEmail !== '__none__' && (
            <label className="flex items-start gap-2.5 p-2.5 rounded-md bg-muted/50 cursor-pointer">
              <Checkbox
                checked={notify}
                onCheckedChange={setNotify}
                className="mt-0.5"
              />
              <div className="flex-1 text-xs">
                <div className="flex items-center gap-1.5 font-medium text-foreground">
                  {notify ? <Bell className="w-3 h-3" /> : <BellOff className="w-3 h-3" />}
                  Notifier par e-mail
                </div>
                <div className="text-muted-foreground mt-0.5">
                  Le responsable recevra un e-mail avec les informations de la tâche.
                </div>
              </div>
            </label>
          )}
          <div className="flex gap-2 justify-end pt-1">
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>Annuler</Button>
            <Button size="sm" onClick={handleSave} disabled={members.length === 0 && selectedEmail !== '__none__'}>
              Enregistrer
            </Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}