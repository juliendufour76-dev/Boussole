import React from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock } from 'lucide-react';
import { daysUntil } from '@/lib/clientPortal';

export default function PortalHeader({ project, identity }) {
  const dDay = daysUntil(project.delivery_date);
  const launched = project.start_date && new Date(project.start_date) <= new Date();

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="relative overflow-hidden rounded-3xl bg-card border border-border"
    >
      {project.cover_image_url && (
        <div className="absolute inset-0 opacity-20">
          <img src={project.cover_image_url} alt="" className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-card via-card/60 to-transparent" />
        </div>
      )}
      <div className="relative p-8 md:p-12">
        <div className="flex items-center gap-2 mb-6">
          <div
            className="w-2 h-2 rounded-full"
            style={{ background: project.color || 'hsl(var(--brand))' }}
          />
          <span className="text-xs font-medium tracking-[0.15em] text-muted-foreground uppercase">
            {launched ? 'En cours' : 'À venir'} · Projet
          </span>
        </div>
        <h1 className="font-serif text-4xl md:text-6xl font-light text-foreground leading-[1.05] tracking-tight max-w-3xl">
          {identity?.name && (
            <span className="block text-muted-foreground text-2xl md:text-3xl mb-2 italic font-light">
              Bonjour {identity.name},
            </span>
          )}
          {project.name}
        </h1>
        {project.description && (
          <p className="mt-6 text-muted-foreground text-pretty max-w-2xl leading-relaxed">
            {project.description}
          </p>
        )}

        <div className="mt-8 flex flex-wrap gap-6 text-sm">
          {project.start_date && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Calendar className="w-4 h-4" />
              <span>Lancement <strong className="text-foreground font-medium ml-1">
                {new Date(project.start_date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
              </strong></span>
            </div>
          )}
          {project.delivery_date && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Clock className="w-4 h-4" />
              <span>Livraison <strong className="text-foreground font-medium ml-1">
                {new Date(project.delivery_date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}
              </strong>
              {dDay !== null && dDay >= 0 && (
                <span className="ml-2 text-xs px-2 py-0.5 rounded-full bg-accent text-accent-foreground">
                  J−{dDay}
                </span>
              )}
              </span>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}