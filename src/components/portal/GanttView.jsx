import React, { useMemo, useRef, useState, useCallback, useEffect } from 'react';
import { format, differenceInCalendarDays, addDays, startOfDay, isWeekend, isSameMonth } from 'date-fns';
import { fr } from 'date-fns/locale';
import { CalendarOff, GripVertical } from 'lucide-react';

const ROW_HEIGHT = 40;
const LEFT_COL_WIDTH = 240;
const HEADER_HEIGHT = 56;
const HANDLE_WIDTH = 8; // largeur des poignées de resize

// Largeur d'un jour en px selon le niveau de zoom (CTA au-dessus du Gantt).
const ZOOM_LEVELS = {
  day: { label: 'Jour', dayWidth: 48, showDayNumbers: true },
  week: { label: 'Semaine', dayWidth: 20, showDayNumbers: true },
  month: { label: 'Mois', dayWidth: 6, showDayNumbers: false },
};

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

function toISODate(d) {
  // Format YYYY-MM-DD (compatible avec les champs "format: date" de l'entité Task).
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Vue Gantt : affiche les tâches ayant au moins une date (start_date ou due_date).
 * Drag & resize des barres → met à jour start_date / due_date via onSave.
 * Les tâches sans date sont listées dans un bloc dédié en bas.
 */
export default function GanttView({ tasks, onOpen, onSave, onReorder, isAdmin }) {
  const [hoverTaskId, setHoverTaskId] = useState(null);
  // Override local durant le drag : { taskId, startOffsetDays, durationDays, mode }
  const [drag, setDrag] = useState(null);
  // Ordre local des lignes datées, écrasé par une réorganisation en cours.
  // Chaque item : id de tâche. Recalculé quand la prop `tasks` change.
  const [orderOverride, setOrderOverride] = useState(null);
  // Drag de ligne : { taskId, fromIndex, toIndex, startY, moved }
  const [rowDrag, setRowDrag] = useState(null);
  // Niveau de zoom actif : 'day' | 'week' | 'month'. Défaut = semaine (équivalent à l'ancien 28px).
  const [zoom, setZoom] = useState('week');
  const DAY_WIDTH = ZOOM_LEVELS[zoom].dayWidth;
  const showDayNumbers = ZOOM_LEVELS[zoom].showDayNumbers;
  const gridRef = useRef(null);
  // Utilisé pour distinguer clic simple (ouverture drawer) et drag (mise à jour dates).
  const dragMovedRef = useRef(false);

  const canEdit = !!onSave && isAdmin !== false;
  const canReorder = !!onReorder && isAdmin !== false;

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

    // Ordre : on suit `task.order` si présent (utilisé dans la vue liste), sinon fallback chronologique.
    withDates.sort((a, b) => {
      const oa = a.task.order ?? null;
      const ob = b.task.order ?? null;
      if (oa != null && ob != null && oa !== ob) return oa - ob;
      if (oa != null && ob == null) return -1;
      if (oa == null && ob != null) return 1;
      return a.start - b.start;
    });

    return {
      rows: withDates,
      tasksWithoutDates: without,
      rangeStart: rStart,
      rangeEnd: rEnd,
      totalDays: days,
    };
  }, [tasks]);

  // Applique l'override d'ordre local (pendant/juste après le drag vertical).
  const orderedRows = useMemo(() => {
    if (!orderOverride) return rows;
    const byId = new Map(rows.map((r) => [r.task.id, r]));
    const arranged = [];
    orderOverride.forEach((id) => {
      const r = byId.get(id);
      if (r) {
        arranged.push(r);
        byId.delete(id);
      }
    });
    // Ajoute les nouvelles lignes non présentes dans l'override (au cas où).
    byId.forEach((r) => arranged.push(r));
    return arranged;
  }, [rows, orderOverride]);

  // Reset l'override quand la source (tasks) reflète l'ordre attendu.
  useEffect(() => {
    if (!orderOverride) return;
    const currentIds = rows.map((r) => r.task.id).join('|');
    const overrideIds = orderOverride.filter((id) => rows.some((r) => r.task.id === id)).join('|');
    if (currentIds === overrideIds) setOrderOverride(null);
  }, [rows, orderOverride]);

  /**
   * Démarre un drag sur une barre.
   * mode : 'move' | 'resize-left' | 'resize-right'
   */
  const startDrag = useCallback(
    (e, row, mode) => {
      if (!canEdit) return;
      e.preventDefault();
      e.stopPropagation();

      const startX = e.clientX;
      const offsetDays = differenceInCalendarDays(row.start, rangeStart);
      const durationDays = differenceInCalendarDays(row.end, row.start) + 1;
      dragMovedRef.current = false;

      const initial = { taskId: row.task.id, startOffsetDays: offsetDays, durationDays, mode };
      setDrag(initial);

      const onMove = (ev) => {
        const deltaDays = Math.round((ev.clientX - startX) / DAY_WIDTH);
        if (deltaDays !== 0) dragMovedRef.current = true;

        setDrag(() => {
          if (mode === 'move') {
            let next = offsetDays + deltaDays;
            if (next < 0) next = 0;
            if (next + durationDays > totalDays) next = totalDays - durationDays;
            return { ...initial, startOffsetDays: next };
          }
          if (mode === 'resize-left') {
            let newStart = offsetDays + deltaDays;
            const end = offsetDays + durationDays; // fixe
            if (newStart < 0) newStart = 0;
            if (newStart > end - 1) newStart = end - 1;
            return { ...initial, startOffsetDays: newStart, durationDays: end - newStart };
          }
          // resize-right
          let newDuration = durationDays + deltaDays;
          if (newDuration < 1) newDuration = 1;
          if (offsetDays + newDuration > totalDays) newDuration = totalDays - offsetDays;
          return { ...initial, durationDays: newDuration };
        });
      };

      const onUp = () => {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);

        // Lecture de l'état final via setter pour éviter les closures obsolètes.
        setDrag((current) => {
          if (!current) return null;
          if (!dragMovedRef.current) return null; // clic simple → pas de save

          const newStartDate = addDays(rangeStart, current.startOffsetDays);
          const newEndDate = addDays(newStartDate, current.durationDays - 1);
          const patch = {
            start_date: toISODate(newStartDate),
            due_date: toISODate(newEndDate),
          };
          const reason =
            mode === 'resize-left' || mode === 'resize-right'
              ? 'due_date_changed'
              : 'due_date_changed';
          Promise.resolve(onSave(row.task, patch, { reason })).catch(() => {});
          return null;
        });
      };

      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    },
    [canEdit, onSave, rangeStart, totalDays, DAY_WIDTH]
  );

  const handleBarClick = (task) => {
    if (dragMovedRef.current) {
      // Le mouseup vient d'être un drag → on ignore le click.
      dragMovedRef.current = false;
      return;
    }
    onOpen && onOpen(task);
  };

  /**
   * Démarre un drag vertical de ligne (réordonnancement).
   * `initialOrderIds` : snapshot de l'ordre au moment du mousedown.
   */
  const startRowDrag = useCallback(
    (e, task, fromIndex, initialOrderIds) => {
      if (!canReorder) return;
      e.preventDefault();
      e.stopPropagation();

      const startY = e.clientY;
      setRowDrag({ taskId: task.id, fromIndex, toIndex: fromIndex });

      const onMove = (ev) => {
        const deltaRows = Math.round((ev.clientY - startY) / ROW_HEIGHT);
        let toIndex = fromIndex + deltaRows;
        if (toIndex < 0) toIndex = 0;
        if (toIndex > initialOrderIds.length - 1) toIndex = initialOrderIds.length - 1;

        setRowDrag((prev) => (prev ? { ...prev, toIndex } : prev));

        // Recalcule un override d'ordre pour l'aperçu visuel.
        if (toIndex !== fromIndex) {
          const next = [...initialOrderIds];
          const [moved] = next.splice(fromIndex, 1);
          next.splice(toIndex, 0, moved);
          setOrderOverride(next);
        } else {
          setOrderOverride(initialOrderIds);
        }
      };

      const onUp = () => {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('mouseup', onUp);
        setRowDrag((prev) => {
          if (!prev) return null;
          if (prev.toIndex !== prev.fromIndex) {
            const next = [...initialOrderIds];
            const [moved] = next.splice(prev.fromIndex, 1);
            next.splice(prev.toIndex, 0, moved);
            // Persistance : on délègue au parent (identique à la logique de la vue liste).
            Promise.resolve(onReorder(next)).catch(() => {});
          } else {
            setOrderOverride(null);
          }
          return null;
        });
      };

      document.addEventListener('mousemove', onMove);
      document.addEventListener('mouseup', onUp);
    },
    [canReorder, onReorder]
  );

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

  return (
    <div className="space-y-4">
      {/* CTA de zoom */}
      <div className="flex items-center justify-end">
        <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-muted/70 border border-border/60">
          {Object.entries(ZOOM_LEVELS).map(([key, cfg]) => {
            const active = zoom === key;
            return (
              <button
                key={key}
                onClick={() => setZoom(key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition ${
                  active
                    ? 'bg-card text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {cfg.label}
              </button>
            );
          })}
        </div>
      </div>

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
                {/* Bandeau jours (masqué en zoom Mois pour éviter le surplus visuel) */}
                {showDayNumbers && (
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
                          {DAY_WIDTH >= 24 && (
                            <span className="leading-none">{format(d, 'EEEEEE', { locale: fr })}</span>
                          )}
                          <span className="leading-tight mt-0.5">{format(d, 'd')}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {/* Lignes */}
            <div className="flex">
              {/* Colonne de gauche : noms des tâches + poignée de réorganisation */}
              <div
                className="shrink-0 border-r border-border/60"
                style={{ width: LEFT_COL_WIDTH }}
              >
                {orderedRows.map(({ task }, idx) => {
                  const isRowDragged = rowDrag && rowDrag.taskId === task.id;
                  return (
                    <div
                      key={task.id}
                      onMouseEnter={() => setHoverTaskId(task.id)}
                      onMouseLeave={() => setHoverTaskId(null)}
                      className={`group w-full flex items-center border-b border-border/30 transition ${
                        hoverTaskId === task.id ? 'bg-muted/50' : ''
                      } ${isRowDragged ? 'bg-muted opacity-80' : ''}`}
                      style={{ height: ROW_HEIGHT }}
                    >
                      {canReorder && (
                        <div
                          onMouseDown={(e) =>
                            startRowDrag(
                              e,
                              task,
                              idx,
                              orderedRows.map((r) => r.task.id)
                            )
                          }
                          title="Glisser pour réordonner"
                          className="pl-2 pr-1 h-full flex items-center cursor-grab active:cursor-grabbing text-muted-foreground opacity-0 group-hover:opacity-100 transition"
                        >
                          <GripVertical className="w-3.5 h-3.5" />
                        </div>
                      )}
                      <button
                        onClick={() => onOpen && onOpen(task)}
                        className={`flex-1 min-w-0 text-left flex items-center h-full ${
                          canReorder ? 'pr-4' : 'px-4'
                        }`}
                        style={canReorder ? { paddingLeft: 4 } : undefined}
                      >
                        <span className="text-sm text-foreground truncate">{task.title}</span>
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Grille + barres */}
              <div
                ref={gridRef}
                className="relative"
                style={{ width: gridWidth, height: orderedRows.length * ROW_HEIGHT }}
              >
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
                {orderedRows.map((row, rowIdx) => {
                  const { task, start, end } = row;
                  const isDragging = drag && drag.taskId === task.id;
                  const baseOffset = differenceInCalendarDays(start, rangeStart);
                  const baseDuration = differenceInCalendarDays(end, start) + 1;
                  const offsetDays = isDragging ? drag.startOffsetDays : baseOffset;
                  const durationDays = isDragging ? drag.durationDays : baseDuration;
                  const color = STATUS_COLORS[task.status] || STATUS_COLORS.todo;
                  const isHover = hoverTaskId === task.id;

                  const previewStart = addDays(rangeStart, offsetDays);
                  const previewEnd = addDays(previewStart, durationDays - 1);
                  const tooltip = `${task.title}\n${format(previewStart, 'd MMM', { locale: fr })} → ${format(previewEnd, 'd MMM yyyy', { locale: fr })}`;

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
                      <div
                        onClick={() => handleBarClick(task)}
                        onMouseDown={(e) => startDrag(e, row, 'move')}
                        onMouseEnter={() => setHoverTaskId(task.id)}
                        onMouseLeave={() => setHoverTaskId(null)}
                        title={tooltip}
                        className={`absolute rounded-md text-white text-[11px] font-medium truncate transition-shadow shadow-sm hover:shadow-md select-none ${
                          isHover ? 'ring-2 ring-offset-1 ring-foreground/40' : ''
                        } ${canEdit ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer'}`}
                        style={{
                          left: offsetDays * DAY_WIDTH + 2,
                          width: Math.max(durationDays * DAY_WIDTH - 4, 20),
                          height: ROW_HEIGHT - 14,
                          background: color,
                          opacity: task.status === 'done' ? 0.7 : 1,
                        }}
                      >
                        {canEdit && (
                          <div
                            onMouseDown={(e) => startDrag(e, row, 'resize-left')}
                            className="absolute left-0 top-0 bottom-0 cursor-ew-resize hover:bg-black/20 rounded-l-md"
                            style={{ width: HANDLE_WIDTH }}
                          />
                        )}
                        <span
                          className="truncate block px-2 py-1"
                          style={{
                            paddingLeft: canEdit ? HANDLE_WIDTH + 4 : 8,
                            paddingRight: canEdit ? HANDLE_WIDTH + 4 : 8,
                          }}
                        >
                          {task.assignee_name ? `${task.assignee_name} · ` : ''}
                          {task.title}
                        </span>
                        {canEdit && (
                          <div
                            onMouseDown={(e) => startDrag(e, row, 'resize-right')}
                            className="absolute right-0 top-0 bottom-0 cursor-ew-resize hover:bg-black/20 rounded-r-md"
                            style={{ width: HANDLE_WIDTH }}
                          />
                        )}
                      </div>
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
        {canEdit && (
          <span className="ml-auto text-[11px] italic">
            Glissez une barre pour la déplacer, tirez ses bords pour ajuster les dates.
          </span>
        )}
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