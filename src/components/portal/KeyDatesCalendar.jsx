import React, { useMemo } from 'react';
import { Rocket, Flag, PackageCheck, Eye } from 'lucide-react';
import { daysUntil } from '@/lib/clientPortal';

const TYPE_META = {
  launch: { icon: Rocket, label: 'Lancement' },
  milestone: { icon: Flag, label: 'Étape' },
  delivery: { icon: PackageCheck, label: 'Livraison' },
  review: { icon: Eye, label: 'Revue' },
};

export default function KeyDatesCalendar({ project }) {
  const dates = useMemo(() => {
    const list = [...(project.key_dates || [])];
    if (project.start_date && !list.find((d) => d.type === 'launch')) {
      list.push({ label: 'Lancement du projet', date: project.start_date, type: 'launch' });
    }
    if (project.delivery_date && !list.find((d) => d.type === 'delivery')) {
      list.push({ label: 'Livraison finale', date: project.delivery_date, type: 'delivery' });
    }
    return list.sort((a, b) => new Date(a.date) - new Date(b.date));
  }, [project]);

  if (!dates.length) return null;

  return (
    <div>
      <h2 className="font-serif text-2xl text-foreground mb-1">Dates clés</h2>
      <p className="text-sm text-muted-foreground mb-5">Le calendrier de votre projet.</p>
      <div className="bg-card border border-border rounded-2xl divide-y divide-border overflow-hidden">
        {dates.map((d, i) => {
          const meta = TYPE_META[d.type] || TYPE_META.milestone;
          const Icon = meta.icon;
          const days = daysUntil(d.date);
          const past = days !== null && days < 0;
          const date = new Date(d.date);
          const highlight = d.type === 'launch' || d.type === 'delivery';

          return (
            <div key={i} className={`flex items-center gap-5 p-5 ${past ? 'opacity-50' : ''}`}>
              <div className="shrink-0 text-center w-14">
                <div className="font-serif text-3xl leading-none text-foreground">
                  {date.getDate()}
                </div>
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground mt-1">
                  {date.toLocaleDateString('fr-FR', { month: 'short' })}
                </div>
              </div>
              <div className={`shrink-0 w-9 h-9 rounded-full flex items-center justify-center ${
                highlight ? 'bg-foreground text-background' : 'bg-accent text-accent-foreground'
              }`}>
                <Icon className="w-4 h-4" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{meta.label}</div>
                <div className="font-medium text-foreground">{d.label}</div>
              </div>
              {days !== null && days >= 0 && (
                <div className="text-xs font-mono text-muted-foreground">
                  {days === 0 ? "aujourd'hui" : `J−${days}`}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}