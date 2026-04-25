import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { PRIORITY_META } from './PriorityEditor';

const WEEKDAYS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];
const MS_PER_DAY = 1000 * 60 * 60 * 24;

function startOfMonth(d) {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}
function endOfMonth(d) {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0);
}
function isoDay(d) {
  return d.toISOString().split('T')[0];
}

export default function KeyDatesCalendar({ tasks, project, onOpenTask }) {
  const [cursor, setCursor] = useState(() => {
    const today = new Date();
    return new Date(today.getFullYear(), today.getMonth(), 1);
  });

  const today = useMemo(() => {
    const t = new Date();
    t.setHours(0, 0, 0, 0);
    return t;
  }, []);

  // Map: 'YYYY-MM-DD' -> array of items
  const byDay = useMemo(() => {
    const map = new Map();
    const push = (day, item) => {
      if (!map.has(day)) map.set(day, []);
      map.get(day).push(item);
    };
    tasks.forEach((t) => {
      if (!t.due_date) return;
      push(t.due_date, { type: 'task', task: t });
    });
    (project.key_dates || []).forEach((d) => {
      if (d.date) push(d.date, { type: 'milestone', milestone: d });
    });
    if (project.start_date) {
      push(project.start_date, {
        type: 'milestone',
        milestone: { label: 'Lancement', type: 'launch', date: project.start_date },
      });
    }
    if (project.delivery_date) {
      push(project.delivery_date, {
        type: 'milestone',
        milestone: { label: 'Livraison', type: 'delivery', date: project.delivery_date },
      });
    }
    return map;
  }, [tasks, project]);

  // Build the calendar grid (6 rows × 7 days starting Monday)
  const cells = useMemo(() => {
    const first = startOfMonth(cursor);
    const last = endOfMonth(cursor);
    const startWeekday = (first.getDay() + 6) % 7; // Monday = 0
    const start = new Date(first);
    start.setDate(start.getDate() - startWeekday);
    const arr = [];
    for (let i = 0; i < 42; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      arr.push(d);
    }
    return arr;
  }, [cursor]);

  const monthLabel = cursor.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });

  return (
    <div className="bg-card border border-border rounded-2xl p-5 md:p-6">
      <div className="flex items-center justify-between mb-4">
        <button
          onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))}
          className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center"
          aria-label="Mois précédent"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <div className="font-serif text-lg capitalize">{monthLabel}</div>
        <button
          onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))}
          className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center"
          aria-label="Mois suivant"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 mb-1">
        {WEEKDAYS.map((w, i) => (
          <div
            key={i}
            className="text-[10px] uppercase tracking-wider text-muted-foreground text-center py-1"
          >
            {w}
          </div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          const inMonth = d.getMonth() === cursor.getMonth();
          const past = d < today;
          const isToday = d.getTime() === today.getTime();
          const items = byDay.get(isoDay(d)) || [];

          return (
            <div
              key={i}
              className={cn(
                'relative min-h-[80px] md:min-h-[100px] rounded-lg border p-1.5 flex flex-col gap-1 transition-colors',
                inMonth ? 'bg-background border-border' : 'bg-muted/20 border-transparent',
                past && inMonth && 'past-day',
                isToday && 'ring-2 ring-foreground ring-offset-2 ring-offset-background'
              )}
            >
              <div
                className={cn(
                  'text-[11px] font-mono leading-none flex items-center justify-between',
                  inMonth ? 'text-foreground' : 'text-muted-foreground/50',
                  past && inMonth && 'text-red-600/70 line-through decoration-red-500/60'
                )}
              >
                <span>{d.getDate()}</span>
                {isToday && (
                  <span className="text-[9px] uppercase tracking-wider text-foreground bg-foreground/10 px-1 rounded">
                    auj.
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-1 overflow-hidden">
                {items.slice(0, 3).map((it, idx) =>
                  it.type === 'task' ? (
                    <button
                      key={`t-${idx}`}
                      onClick={() => onOpenTask?.(it.task)}
                      className={cn(
                        'group text-left text-[10px] leading-tight px-1.5 py-1 rounded border truncate flex items-center gap-1.5 hover:shadow-sm transition',
                        PRIORITY_META[it.task.priority || 'medium'].chip,
                        PRIORITY_META[it.task.priority || 'medium'].chipDark,
                        it.task.status === 'done' && 'opacity-50 line-through'
                      )}
                      title={it.task.title}
                    >
                      <span
                        className={cn(
                          'w-1.5 h-1.5 rounded-full shrink-0',
                          PRIORITY_META[it.task.priority || 'medium'].dot
                        )}
                      />
                      <span className="truncate">{it.task.title}</span>
                    </button>
                  ) : (
                    <div
                      key={`m-${idx}`}
                      className="text-[10px] leading-tight px-1.5 py-1 rounded bg-foreground text-background truncate"
                      title={it.milestone.label}
                    >
                      ★ {it.milestone.label}
                    </div>
                  )
                )}
                {items.length > 3 && (
                  <div className="text-[10px] text-muted-foreground px-1.5">
                    +{items.length - 3} autre{items.length - 3 > 1 ? 's' : ''}
                  </div>
                )}
              </div>

              {past && inMonth && (
                <div className="absolute inset-0 pointer-events-none rounded-lg overflow-hidden">
                  <div
                    className="absolute inset-0 opacity-[0.07]"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(45deg, rgb(239 68 68) 0, rgb(239 68 68) 1px, transparent 1px, transparent 8px)',
                    }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap gap-3 mt-4 pt-4 border-t border-border text-[11px] text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500" /> Faible
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-amber-500" /> Moyenne
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-red-500" /> Forte
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2 h-2 rounded bg-foreground" /> Jalon projet
        </div>
        <div className="flex items-center gap-1.5">
          <span
            className="w-3 h-3 rounded border border-border"
            style={{
              backgroundImage:
                'repeating-linear-gradient(45deg, rgb(239 68 68 / 0.3) 0, rgb(239 68 68 / 0.3) 1px, transparent 1px, transparent 4px)',
            }}
          />{' '}
          Jour passé
        </div>
      </div>
    </div>
  );
}