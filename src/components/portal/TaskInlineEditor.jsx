import React, { useState } from 'react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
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

// Inline editor for assignee — popover with name + email + notif checkbox
export function AssigneeEditor({ task, onSave, children, canEdit = true }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(task.assignee_name || '');
  const [email, setEmail] = useState(task.assignee_email || '');
  const [notify, setNotify] = useState(!!task.notify_assignee);

  if (!canEdit) return <>{children}</>;

  const handleSave = async () => {
    setOpen(false);
    const changedAssignee = name !== (task.assignee_name || '') || email !== (task.assignee_email || '');
    await onSave(
      task,
      {
        assignee_name: name || null,
        assignee_email: email || null,
        notify_assignee: notify,
      },
      { reason: changedAssignee ? 'assigned' : 'updated' }
    );
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>{children}</PopoverTrigger>
      <PopoverContent className="w-80 p-4" align="end" onClick={(e) => e.stopPropagation()}>
        <div className="space-y-3">
          <div>
            <label className="text-[10px] uppercase tracking-wider text-muted-foreground">Nom du responsable</label>
            <Input
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="ex. Julien Dufour"
              className="mt-1 h-9"
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-wider text-muted-foreground">E-mail (pour notifications)</label>
            <Input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="responsable@exemple.com"
              className="mt-1 h-9"
            />
          </div>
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
                Le responsable recevra un e-mail à chaque mise à jour de la tâche.
              </div>
            </div>
          </label>
          <div className="flex gap-2 justify-end pt-1">
            <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>Annuler</Button>
            <Button size="sm" onClick={handleSave}>Enregistrer</Button>
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}