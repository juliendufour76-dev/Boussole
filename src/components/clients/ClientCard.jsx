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
import ServiceTagsSelector from './ServiceTagsSelector';

export default function ClientCard({ client, projectsCount = 0, onEdit, onDelete }) {
  const tms = client.traffic_managers || [];
  const serviceTags = client.service_tags || [];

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

      {/* Taxonomies de service */}
      {serviceTags.length > 0 && (
        <div className="mb-4">
          <ServiceTagsSelector value={serviceTags} readOnly size="sm" />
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