import React, { useState, useRef, useEffect } from 'react';
import { Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function QuickAddTask({ onAdd, section }) {
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState('');
  const inputRef = useRef(null);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const submit = async () => {
    const title = value.trim();
    if (!title) {
      setEditing(false);
      return;
    }
    await onAdd({ title, section });
    setValue('');
    // Stay in editing mode for fast successive entries — Asana-style
    inputRef.current?.focus();
  };

  const handleKey = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    } else if (e.key === 'Escape') {
      setValue('');
      setEditing(false);
    }
  };

  return (
    <div
      className={cn(
        'flex items-center gap-3 px-5 py-3 text-sm border-t border-border/60 transition-colors',
        editing ? 'bg-muted/40' : 'hover:bg-muted/30 cursor-text'
      )}
      onClick={() => !editing && setEditing(true)}
    >
      <Plus className="w-4 h-4 text-muted-foreground shrink-0" />
      {editing ? (
        <input
          ref={inputRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKey}
          onBlur={submit}
          placeholder="Titre de la tâche, puis Entrée"
          className="flex-1 bg-transparent outline-none placeholder:text-muted-foreground/70 text-foreground"
        />
      ) : (
        <span className="text-muted-foreground">Ajouter une tâche…</span>
      )}
    </div>
  );
}