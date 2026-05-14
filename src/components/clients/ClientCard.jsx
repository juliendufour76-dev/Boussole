import React from 'react';
import { motion } from 'framer-motion';
import { Building2, Users, Briefcase, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { MoreHorizontal } from 'lucide-react';

const COMP_COLORS = {
  SEO: 'bg-emerald-500/10 text-emerald-700 border-emerald-500/30',
  SEA: 'bg-blue-500/10 text-blue-700 border-blue-500/30',
  Data: 'bg-purple-500/10 text-purple-700 border-purple-500/30',
};

export default function ClientCard({ client, projectsCount = 0, onEdit, onDelete }) {
  const tms = client.traffic_managers || [];
  const competencies = [...new Set(tms.map((tm) => tm.competency).filter(Boolean))];

  return (
    <motion.div
      whileHover={{ y: -2 }}
      className="group rounded-2xl p-5 border border-border/60 bg-card transition-all hover:shadow-md hover:border-primary/40"
    >
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
            <Building2 className="w-4 h-4 text-primary" />
          </div>
          <div className="min-w-0">
            <h3 className="text-lg font-semibold text-foreground truncate">{client.name}</h3>
            {client.contact_name && (
              <p className="text-xs text-muted-foreground truncate">{client.contact_name}</p>
            )}
          </div>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8 shrink-0">
              <MoreHorizontal className="w-4 h-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => onEdit?.(client)} className="gap-2">
              <Pencil className="w-3.5 h-3.5" /> Modifier
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => onDelete?.(client)}
              className="gap-2 text-destructive focus:text-destructive"
            >
              <Trash2 className="w-3.5 h-3.5" /> Supprimer
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* Compétences */}
      {competencies.length > 0 && (
        <div className="flex flex-wrap gap-1 mb-4">
          {competencies.map((c) => (
            <span
              key={c}
              className={`text-[10px] px-2 py-0.5 rounded-full font-medium border ${COMP_COLORS[c] || ''}`}
            >
              {c}
            </span>
          ))}
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl p-3 border border-border/40 bg-background">
          <div className="text-[10px] uppercase tracking-wider mb-1 flex items-center gap-1 text-muted-foreground">
            <Users className="w-2.5 h-2.5" /> Traffic Mgrs
          </div>
          <div className="text-xl font-semibold text-foreground">{tms.length}</div>
        </div>
        <div className="rounded-xl p-3 border border-border/40 bg-background">
          <div className="text-[10px] uppercase tracking-wider mb-1 flex items-center gap-1 text-muted-foreground">
            <Briefcase className="w-2.5 h-2.5" /> Projets
          </div>
          <div className="text-xl font-semibold text-foreground">{projectsCount}</div>
        </div>
      </div>
    </motion.div>
  );
}