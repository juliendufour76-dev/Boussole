import React, { useMemo } from 'react';
import { Users, X } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function TaskFilters({ tasks, value, onChange }) {
  const assignees = useMemo(() => {
    const map = new Map();
    tasks.forEach((t) => {
      if (!t.assignee_name) return;
      if (!map.has(t.assignee_name)) {
        map.set(t.assignee_name, {
          name: t.assignee_name,
          avatar: t.assignee_avatar_url,
          count: 0,
        });
      }
      map.get(t.assignee_name).count += 1;
    });
    return Array.from(map.values()).sort((a, b) => b.count - a.count);
  }, [tasks]);

  const unassignedCount = tasks.filter((t) => !t.assignee_name).length;

  if (assignees.length === 0) return null;

  const Pill = ({ active, onClick, children }) => (
    <button
      onClick={onClick}
      className={cn(
        'inline-flex items-center gap-2 px-3 h-8 rounded-full border text-sm transition-colors',
        active
          ? 'bg-foreground text-background border-foreground'
          : 'bg-card text-muted-foreground border-border hover:text-foreground hover:border-foreground/40'
      )}
    >
      {children}
    </button>
  );

  const initials = (n) =>
    n.split(' ').map((s) => s[0]).slice(0, 2).join('').toUpperCase();

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <div className="flex items-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground mr-1">
        <Users className="w-3.5 h-3.5" />
        Filtrer
      </div>
      <Pill active={!value} onClick={() => onChange(null)}>
        Tous
        <span className="text-[10px] font-mono opacity-70">{tasks.length}</span>
      </Pill>
      {assignees.map((a) => (
        <Pill
          key={a.name}
          active={value === a.name}
          onClick={() => onChange(value === a.name ? null : a.name)}
        >
          {a.avatar ? (
            <img src={a.avatar} alt="" className="w-5 h-5 rounded-full object-cover" />
          ) : (
            <span className="w-5 h-5 rounded-full bg-secondary text-secondary-foreground text-[9px] font-medium flex items-center justify-center">
              {initials(a.name)}
            </span>
          )}
          {a.name}
          <span className="text-[10px] font-mono opacity-70">{a.count}</span>
        </Pill>
      ))}
      {unassignedCount > 0 && (
        <Pill
          active={value === '__unassigned__'}
          onClick={() => onChange(value === '__unassigned__' ? null : '__unassigned__')}
        >
          Non assignées
          <span className="text-[10px] font-mono opacity-70">{unassignedCount}</span>
        </Pill>
      )}
      {value && (
        <button
          onClick={() => onChange(null)}
          className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
        >
          <X className="w-3 h-3" /> réinitialiser
        </button>
      )}
    </div>
  );
}