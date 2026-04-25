import React, { useState, useRef, useEffect } from 'react';
import { Pencil } from 'lucide-react';
import { cn } from '@/lib/utils';

// Inline editable text. Click to edit; Enter to save, Esc to cancel.
// If `multiline` is true, uses a textarea (Cmd/Ctrl+Enter to save).
// `canEdit` controls whether the field is interactive at all.
export default function InlineEditableText({
  value,
  onSave,
  canEdit = true,
  multiline = false,
  placeholder = 'Cliquez pour ajouter…',
  className,
  inputClassName,
  showEditIcon = true,
  as: Tag = 'div',
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value || '');
  const ref = useRef(null);

  useEffect(() => {
    setDraft(value || '');
  }, [value]);

  useEffect(() => {
    if (editing && ref.current) {
      ref.current.focus();
      ref.current.select?.();
    }
  }, [editing]);

  const commit = async () => {
    setEditing(false);
    const next = draft.trim();
    if (next !== (value || '').trim()) {
      await onSave?.(next);
    }
  };

  const cancel = () => {
    setDraft(value || '');
    setEditing(false);
  };

  if (!canEdit) {
    return (
      <Tag className={className}>
        {value || <span className="text-muted-foreground italic">{placeholder}</span>}
      </Tag>
    );
  }

  if (editing) {
    if (multiline) {
      return (
        <textarea
          ref={ref}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Escape') cancel();
            if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) commit();
          }}
          className={cn(
            'w-full bg-transparent outline-none resize-none border border-foreground/30 rounded-md px-3 py-2',
            inputClassName,
            className
          )}
          rows={3}
          placeholder={placeholder}
        />
      );
    }
    return (
      <input
        ref={ref}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') commit();
          if (e.key === 'Escape') cancel();
        }}
        className={cn(
          'bg-transparent outline-none border-b border-foreground/40 focus:border-foreground',
          inputClassName,
          className
        )}
        placeholder={placeholder}
      />
    );
  }

  return (
    <Tag
      onClick={() => setEditing(true)}
      className={cn(
        'group/inline cursor-text rounded-md hover:bg-muted/40 transition-colors inline-flex items-baseline gap-2',
        className
      )}
    >
      <span className={cn(!value && 'text-muted-foreground italic')}>
        {value || placeholder}
      </span>
      {showEditIcon && (
        <Pencil className="w-3 h-3 text-muted-foreground opacity-0 group-hover/inline:opacity-100 transition-opacity self-center shrink-0" />
      )}
    </Tag>
  );
}