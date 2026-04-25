import React, { useMemo, useRef, useEffect } from 'react';
import { Rocket, Flag, PackageCheck, Eye, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';
import { PRIORITY_META } from './PriorityEditor';
import { cn } from '@/lib/utils';

const TYPE_META = {
  launch: { icon: Rocket, label: 'Lancement', color: 'hsl(var(--brand))' },
  milestone: { icon: Flag, label: 'Étape', color: 'hsl(var(--gold))' },
  delivery: { icon: PackageCheck, label: 'Livraison', color: 'hsl(var(--foreground))' },
  review: { icon: Eye, label: 'Revue', color: 'hsl(var(--muted-foreground))' },
};

const MS_PER_DAY = 1000 * 60 * 60 * 24;

export default function KeyDatesTimeline({ project, tasks = [], onOpenTask }) {
  const scrollRef = useRef(null);

  const { items, start, end, totalDays, todayPos, todayInside } = useMemo(() => {
    const list = [...(project.key_dates || [])];
    if (project.start_date && !list.find((d) => d.type === 'launch')) {
      list.push({ label: 'Lancement du projet', date: project.start_date, type: 'launch' });
    }
    if (project.delivery_date && !list.find((d) => d.type === 'delivery')) {
      list.push({ label: 'Livraison finale', date: project.delivery_date, type: 'delivery' });
    }
    if (!list.length) {
      return { items: [], start: null, end: null, totalDays: 0, todayPos: 0, todayInside: false };
    }
    list.sort((a, b) => new Date(a.date) - new Date(b.date));
    // Include task dates in the range so they always fit on the timeline
    const taskDates = tasks.filter((t) => t.due_date).map((t) => new Date(t.due_date));
    const allDates = [...list.map((d) => new Date(d.date)), ...taskDates];
    const startDate = new Date(Math.min(...allDates.map((d) => d.getTime())));
    const endDate = new Date(Math.max(...allDates.map((d) => d.getTime())));
    // Padding visuel : +/- 4 jours
    startDate.setDate(startDate.getDate() - 4);
    endDate.setDate(endDate.getDate() + 4);
    const total = Math.max(1, Math.round((endDate - startDate) / MS_PER_DAY));
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayDelta = (today - startDate) / MS_PER_DAY;
    const inside = todayDelta >= 0 && todayDelta <= total;
    return {
      items: list.map((d) => {
        const date = new Date(d.date);
        const pos = ((date - startDate) / MS_PER_DAY / total) * 100;
        return { ...d, pos, dateObj: date };
      }),
      start: startDate,
      end: endDate,
      totalDays: total,
      todayPos: (todayDelta / total) * 100,
      todayInside: inside,
    };
  }, [project, tasks]);

  // Position filtered tasks on the same timeline scale
  const taskPoints = useMemo(() => {
    if (!start || !totalDays) return [];
    return tasks
      .filter((t) => t.due_date)
      .map((t) => {
        const d = new Date(t.due_date);
        return {
          task: t,
          dateObj: d,
          pos: ((d - start) / MS_PER_DAY / totalDays) * 100,
        };
      })
      .sort((a, b) => a.dateObj - b.dateObj);
  }, [tasks, start, totalDays]);

  // Auto-scroll to today on mount
  useEffect(() => {
    if (!scrollRef.current || !todayInside) return;
    const el = scrollRef.current;
    const target = (todayPos / 100) * el.scrollWidth - el.clientWidth / 2;
    el.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
  }, [todayInside, todayPos]);

  // Build month markers across the range (must be before any early return)
  const monthMarkers = useMemo(() => {
    if (!start || !end) return [];
    const markers = [];
    const cursor = new Date(start.getFullYear(), start.getMonth(), 1);
    while (cursor <= end) {
      const pos = ((cursor - start) / MS_PER_DAY / totalDays) * 100;
      if (pos >= 0 && pos <= 100) {
        markers.push({
          label: cursor.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' }),
          pos,
          key: `${cursor.getFullYear()}-${cursor.getMonth()}`,
        });
      }
      cursor.setMonth(cursor.getMonth() + 1);
    }
    return markers;
  }, [start, end, totalDays]);

  if (!items.length) return null;

  const elapsedPct = todayInside ? Math.min(100, Math.max(0, todayPos)) : todayPos < 0 ? 0 : 100;

  return (
    <div>
      <div className="flex items-baseline justify-end mb-2">
        <div className="text-xs font-mono text-muted-foreground">
          {start?.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })} →{' '}
          {end?.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
        </div>
      </div>

      <div className="bg-card border border-border rounded-2xl p-6 md:p-8">
        <div ref={scrollRef} className="overflow-x-auto scrollbar-thin">
          <div className="relative" style={{ minWidth: Math.max(700, totalDays * 14) }}>
            {/* Month band */}
            <div className="relative h-5 mb-3">
              {monthMarkers.map((m) => (
                <div
                  key={m.key}
                  className="absolute top-0 -translate-x-1/2 text-[10px] uppercase tracking-wider text-muted-foreground"
                  style={{ left: `${m.pos}%` }}
                >
                  {m.label}
                </div>
              ))}
            </div>

            {/* Track */}
            <div className="relative h-2 rounded-full bg-muted overflow-hidden">
              {/* Elapsed */}
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${elapsedPct}%` }}
                transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
                className="absolute inset-y-0 left-0 rounded-full"
                style={{
                  background:
                    'linear-gradient(90deg, hsl(var(--brand)) 0%, hsl(var(--gold)) 100%)',
                }}
              />
            </div>

            {/* Today marker */}
            {todayInside && (
              <motion.div
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="absolute -translate-x-1/2 z-10"
                style={{ left: `${todayPos}%`, top: '20px' }}
              >
                <div className="flex flex-col items-center">
                  <div className="px-2 py-0.5 rounded-full bg-foreground text-background text-[10px] font-medium tracking-wide flex items-center gap-1 shadow-md whitespace-nowrap">
                    <MapPin className="w-2.5 h-2.5" />
                    Aujourd'hui
                  </div>
                  <div className="w-px h-20 bg-foreground/30 mt-1" />
                </div>
              </motion.div>
            )}

            {/* Tasks lane (filtered) */}
            {taskPoints.length > 0 && (
              <div className="relative h-8 mt-3 mb-1">
                <div className="absolute inset-x-0 top-1/2 h-px bg-border" />
                {taskPoints.map((tp, i) => {
                  const meta = PRIORITY_META[tp.task.priority || 'medium'];
                  const isDone = tp.task.status === 'done';
                  return (
                    <motion.button
                      key={tp.task.id}
                      initial={{ opacity: 0, scale: 0.5 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ delay: 0.05 + i * 0.02 }}
                      onClick={() => onOpenTask?.(tp.task)}
                      className={cn(
                        'absolute -translate-x-1/2 top-1/2 -translate-y-1/2 group/tp',
                        'w-4 h-4 rounded-full ring-2 ring-card hover:ring-foreground/40 transition-all hover:scale-125',
                        meta.dot,
                        isDone && 'opacity-40'
                      )}
                      style={{ left: `${tp.pos}%` }}
                      title={`${tp.task.title} — ${tp.dateObj.toLocaleDateString('fr-FR')}`}
                    >
                      <span className="absolute left-1/2 -translate-x-1/2 -top-7 px-1.5 py-0.5 rounded bg-foreground text-background text-[10px] whitespace-nowrap opacity-0 group-hover/tp:opacity-100 transition-opacity pointer-events-none max-w-[160px] truncate">
                        {tp.task.title}
                      </span>
                    </motion.button>
                  );
                })}
              </div>
            )}

            {/* Milestones */}
            <div className="relative h-32 mt-1">
              {items.map((d, i) => {
                const meta = TYPE_META[d.type] || TYPE_META.milestone;
                const Icon = meta.icon;
                const past = d.dateObj < new Date().setHours(0, 0, 0, 0);
                // Alternate above/below to avoid label collisions
                const above = i % 2 === 0;

                return (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, scale: 0.6 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.1 + i * 0.06, type: 'spring', stiffness: 220 }}
                    className="absolute -translate-x-1/2"
                    style={{ left: `${d.pos}%`, top: 0 }}
                  >
                    <div className="flex flex-col items-center">
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center ring-4 ring-card shadow-sm"
                        style={{
                          background: meta.color,
                          color: 'white',
                          opacity: past ? 0.55 : 1,
                        }}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </div>
                      <div
                        className={`mt-2 text-center px-2 max-w-[140px] ${
                          above ? '' : 'order-first mb-2 mt-0'
                        }`}
                      >
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                          {d.dateObj.toLocaleDateString('fr-FR', {
                            day: 'numeric',
                            month: 'short',
                          })}
                        </div>
                        <div
                          className={`text-xs font-medium leading-tight mt-0.5 ${
                            past ? 'text-muted-foreground line-through' : 'text-foreground'
                          }`}
                        >
                          {d.label}
                        </div>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Legend */}
        <div className="flex flex-wrap gap-4 mt-6 pt-4 border-t border-border text-xs text-muted-foreground">
          {Object.entries(TYPE_META).map(([key, m]) => {
            const Icon = m.icon;
            return (
              <div key={key} className="flex items-center gap-1.5">
                <span
                  className="w-3 h-3 rounded-full flex items-center justify-center"
                  style={{ background: m.color }}
                >
                  <Icon className="w-2 h-2 text-white" />
                </span>
                {m.label}
              </div>
            );
          })}
          {taskPoints.length > 0 && (
            <>
              <span className="w-px bg-border mx-1" />
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500" /> Faible
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-amber-500" /> Moyenne
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-red-500" /> Forte
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}