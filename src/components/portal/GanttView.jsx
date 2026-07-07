import React, { useMemo, useState } from 'react';
import { format, differenceInCalendarDays, addDays, startOfDay, isWeekend, isSameMonth } from 'date-fns';
import { fr } from 'date-fns/locale';
import { CalendarOff } from 'lucide-react';

const DAY_WIDTH = 28; // largeur d'un jour en px
const ROW_HEIGHT = 40;
const LEFT_COL_WIDTH = 240;
const HEADER_HEIGHT = 56;

const STATUS_COLORS = {
  todo: 'hsl(var(--muted-foreground))',
  in_progress: 'hsl(var(--primary))',
  blocked: 'hsl(var(--destructive))',
  done: 'hsl(var(--success))',
};

function parseDate(str) {
  if (!str) return null;
  const d = new Date(str);
  return isNaN(d.getTime()) ? null : startOfDay(d);
}

/**
 * Vue Gantt : affiche les tâches ayant au moins une date (start_date ou due_date).
 * Les tâches sans date sont listées dans un bloc dédié en bas.
 */
export default function GanttView({ tasks, onOpen }) {
  const [hoverTaskId, setHoverTaskId] = useState(null);

  const { rows, tasksWithoutDates, rangeStart, rangeEnd, totalDays } = useMemo(() => {
    const withDates = [];
    const without = [];
    tasks.forEach((t) => {
      const start = parseDate(t.start_date);
      const due = parseDate(t.due_date);
      if (!start && !due) {
        without.push(t);
        return;
      }
      // Si une seule date : on affiche une barre d'une journée sur cette date.
      const s = start || due;
      const e = due || start;
      withDates.push({ task: t, start: s, end: e });
    });

    if (withDates.length === 0) {
      return {
        rows: [],
        tasksWithoutDates: without,
        rangeStart: null,
        rangeEnd: null,
        totalDays: 0,
      };
    }

    let minDate = withDates[0].start;
    let maxDate = withDates[0].end;
    withDates.forEach(({ start, end }) => {
      if (start < minDate) minDate = start;
      if (end > maxDate) maxDate = end;
    });

    // Padding : 2 jours avant / 2 jours après pour respirer.
    const rStart = addDays(minDate, -2);
    const rEnd = addDays(maxDate, 2);
    const days = differenceInCalendarDays(rEnd, rStart) + 1;

    // Tri chronologique par date de début.
    withDates.sort((a, b) => a.start - b.start);

    return {
      rows: withDates,
      tasksWithoutDates: without,
      rangeStart: rStart,
      rangeEnd: rEnd,
      totalDays: days,
    };
  }, [tasks]);

  if (rows.length === 0) {
    return (
      <div className="rounded-2xl border border-border/60 bg-card p-10 text-center">
        <div className="w-12 h-12 rounded-full mx-auto mb-4 flex items-center justify-center bg-muted">
          <CalendarOff className="w-5 h-5 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-semibold text-foreground mb-1">Aucune tâche datée</h3>
        <p className="text-sm text-muted-foreground max-w-md mx-auto">
          Ajoutez une date de début et/ou une échéance à vos tâches pour les visualiser sur le Gantt.
        </p>
        {tasksWithoutDates.length > 0 && (
          <p className="text-xs text-muted-foreground mt-4">
            {tasksWithoutDates.length} tâche{tasksWithoutDates.length > 1 ? 's' : ''} sans date.
          </p>
        )}
      </div>
    );
  }

  // Génération des mois pour l'en-tête (regroupement des jours par mois).
  const months = [];
  let cursor = rangeStart;
  while (cursor <= rangeEnd) {
    const monthStart = cursor;
    let monthEnd = monthStart;
    while (
      addDays(monthEnd, 1) <= rangeEnd &&
      isSameMonth(addDays(monthEnd, 1), monthStart)
    ) {
      monthEnd = addDays(monthEnd, 1);
    }
    const dayCount = differenceInCalendarDays(monthEnd, monthStart) + 1;
    months.push({
      label: format(monthStart, 'MMMM yyyy', { locale: fr }),
      days: dayCount,
    });
    cursor = addDays(monthEnd, 1);
  }

  const today = startOfDay(new Date());
  const todayOffset =
    today >= rangeStart && today <= rangeEnd
      ? differenceInCalendarDays(today, rangeStart)
      : null;

  const gridWidth = totalDays * DAY_WIDTH;
  const totalHeight = HEADER_HEIGHT + rows.length * ROW_HEIGHT;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-border/60 bg-card overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <div style={{ minWidth: LEFT_COL_WIDTH + gridWidth }}>
            {/* En-tête */}
            <div
              className="flex sticky top-0 z-10 bg-card border-b border-border/60"
              style={{ height: HEADER_HEIGHT }}
            >
              <div
                className="shrink-0 border-r border-border/60 flex items-end px-4 pb-2"
                style={{ width: LEFT_COL_WIDTH }}
              >
                <span className="text-[11px] uppercase tracking-[0.15em] text-muted-foreground font-medium">
                  Tâche
                </span>
              </div>
              <div className="relative" style={{ width: gridWidth }}>
                {/* Bandeau mois */}
                <div className="flex border-b border-border/40" style={{ height: HEADER_HEIGHT / 2 }}>
                  {months.map((m, i) => (
                    <div
                      key={i}
                      className="border-r border-border/40 flex items-center px-2 text-[11px] font-medium text-foreground capitalize"
                      style={{ width: m.days * DAY_WIDTH }}
                    >
                      {m.label}
                    </div>
                  ))}
                </div>
                {/* Bandeau jours */}
                <div className="flex" style={{ height: HEADER_HEIGHT / 2 }}>
                  {Array.from({ length: totalDays }).map((_, i) => {
                    const d = addDays(rangeStart, i);
                    const weekend = isWeekend(d);
                    const isToday = todayOffset === i;
                    return (
                      <div
                        key={i}
                        className={`shrink-0 flex flex-col items-center justify-center border-r border-border/30 text-[10px] ${
                          weekend ? 'bg-muted/40' : ''
                        } ${isToday ? 'text-primary font-semibold' : 'text-muted-foreground'}`}
                        style={{ width: DAY_WIDTH }}
                      >
                        <span className="leading-none">{format(d, 'EEEEEE', { locale: fr })}</span>
                        <span className="leading-tight mt-0.5">{format(d, 'd')}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Lignes */}
            <div className="flex">
              {/* Colonne de gauche : noms des tâches */}
              <div
                className="shrink-0 border-r border-border/60"
                style={{ width: LEFT_COL_WIDTH }}
              >
                {rows.map(({ task }) => (
                  <button
                    key={task.id}
                    onClick={() => onOpen && onOpen(task)}
                    onMouseEnter={() => setHoverTaskId(task.id)}
                    onMouseLeave={() => setHoverTaskId(null)}
                    className={`w-full text-left px-4 flex items-center border-b border-border/30 hover:bg-muted/50 transition ${
                      hoverTaskId === task.id ? 'bg-muted/50' : ''
                    }`}
                    style={{ height: ROW_HEIGHT }}
                  >
                    <span className="text-sm text-foreground truncate">{task.title}</span>
                  </button>
                ))}
              </div>

              {/* Grille + barres */}
              <div className="relative" style={{ width: gridWidth, height: rows.length * ROW_HEIGHT }}>
                {/* Colonnes weekend */}
                {Array.from({ length: totalDays }).map((_, i) => {
                  const d = addDays(rangeStart, i);
                  const weekend = isWeekend(d);
                  return (
                    <div
                      key={i}
                      className={`absolute top-0 bottom-0 border-r border-border/20 ${
                        weekend ? 'bg-muted/30' : ''
                      }`}
                      style={{ left: i * DAY_WIDTH, width: DAY_WIDTH }}
                    />
                  );
                })}

                {/* Ligne "aujourd'hui" */}
                {todayOffset !== null && (
                  <div
                    className="absolute top-0 bottom-0 w-px bg-primary/70 z-10 pointer-events-none"
                    style={{ left: todayOffset * DAY_WIDTH + DAY_WIDTH / 2 }}
                  />
                )}

                {/* Barres tâches */}
                {rows.map(({ task, start, end }, rowIdx) => {
                  const offsetDays = differenceInCalendarDays(start, rangeStart);
                  const durationDays = differenceInCalendarDays(end, start) + 1;
                  const color = STATUS_COLORS[task.status] || STATUS_COLORS.todo;
                  const isHover = hoverTaskId === task.id;
                  return (
                    <div
                      key={task.id}
                      className="absolute flex items-center border-b border-border/30"
                      style={{
                        top: rowIdx * ROW_HEIGHT,
                        left: 0,
                        right: 0,
                        height: ROW_HEIGHT,
                      }}
                    >
                      <button
                        onClick={() => onOpen && onOpen(task)}
                        onMouseEnter={() => setHoverTaskId(task.id)}
                        onMouseLeave={() => setHoverTaskId(null)}
                        title={`${task.title}\n${format(start, 'd MMM', { locale: fr })} → ${format(end, 'd MMM yyyy', { locale: fr })}`}
                        className={`absolute rounded-md text-white text-[11px] font-medium px-2 py-1 truncate transition shadow-sm hover:shadow-md ${
                          isHover ? 'ring-2 ring-offset-1 ring-foreground/40' : ''
                        }`}
                        style={{
                          left: offsetDays * DAY_WIDTH + 2,
                          width: Math.max(durationDays * DAY_WIDTH - 4, 20),
                          height: ROW_HEIGHT - 14,
                          background: color,
                          opacity: task.status === 'done' ? 0.7 : 1,
                        }}
                      >
                        <span className="truncate block">
                          {task.assignee_name ? `${task.assignee_name} · ` : ''}
                          {task.title}
                        </span>
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Légende + tâches sans date */}
      <div className="flex flex-wrap items-center gap-4 text-xs text-muted-foreground px-1">
        <span className="font-medium">Statut :</span>
        {[
          { id: 'todo', label: 'À faire' },
          { id: 'in_progress', label: 'En cours' },
          { id: 'blocked', label: 'Bloquée' },
          { id: 'done', label: 'Terminée' },
        ].map((s) => (
          <span key={s.id} className="inline-flex items-center gap-1.5">
            <span
              className="w-3 h-3 rounded-sm"
              style={{ background: STATUS_COLORS[s.id] }}
            />
            {s.label}
          </span>
        ))}
      </div>

      {tasksWithoutDates.length > 0 && (
        <div className="rounded-2xl border border-dashed border-border bg-card p-4">
          <div className="text-xs uppercase tracking-[0.15em] text-muted-foreground font-medium mb-3">
            Sans date ({tasksWithoutDates.length})
          </div>
          <div className="flex flex-wrap gap-2">
            {tasksWithoutDates.map((t) => (
              <button
                key={t.id}
                onClick={() => onOpen && onOpen(t)}
                className="px-3 py-1.5 rounded-lg text-xs bg-muted hover:bg-muted/70 text-foreground transition"
              >
                {t.title}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}