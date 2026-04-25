import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import TaskRow from './TaskRow';
import { groupBy } from 'lodash';

export default function TaskList({ tasks, onToggle, onOpen }) {
  const groups = useMemo(() => {
    const sorted = [...tasks].sort((a, b) => {
      if (a.section !== b.section) return (a.section || 'zzz').localeCompare(b.section || 'zzz');
      return (a.order || 0) - (b.order || 0);
    });
    return groupBy(sorted, (t) => t.section || 'Tâches');
  }, [tasks]);

  if (!tasks.length) {
    return (
      <div className="text-center py-16 text-muted-foreground">
        <p className="font-serif text-2xl text-foreground italic mb-2">Tout est calme.</p>
        <p className="text-sm">Aucune tâche pour le moment — l'équipe en ajoutera bientôt.</p>
      </div>
    );
  }

  return (
    <div className="space-y-10">
      {Object.entries(groups).map(([section, items], idx) => {
        const total = items.length;
        const done = items.filter((t) => t.status === 'done').length;
        return (
          <motion.section
            key={section}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
          >
            <div className="flex items-baseline justify-between mb-4 px-1">
              <h3 className="font-serif text-xl text-foreground">{section}</h3>
              <span className="text-xs font-mono text-muted-foreground">
                {done}/{total}
              </span>
            </div>
            <div className="bg-card border border-border rounded-2xl overflow-hidden">
              {items.map((t) => (
                <TaskRow key={t.id} task={t} onToggle={onToggle} onOpen={onOpen} />
              ))}
            </div>
          </motion.section>
        );
      })}
    </div>
  );
}