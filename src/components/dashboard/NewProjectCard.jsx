import React from 'react';
import { motion } from 'framer-motion';
import { Plus } from 'lucide-react';

export default function NewProjectCard({ onClick }) {
  return (
    <motion.button
      whileHover={{ y: -2 }}
      onClick={onClick}
      className="group text-left rounded-2xl p-5 border-2 border-dashed border-border/70 bg-transparent transition-all hover:border-primary/60 hover:bg-card w-full min-h-[280px] flex flex-col items-center justify-center gap-3"
    >
      <div className="w-12 h-12 rounded-full flex items-center justify-center bg-card border border-border/60 group-hover:bg-primary group-hover:border-primary transition-colors">
        <Plus className="w-5 h-5 text-muted-foreground group-hover:text-primary-foreground transition-colors" />
      </div>
      <div className="text-center">
        <div className="text-base font-semibold text-foreground">Nouveau projet</div>
        <div className="text-xs text-muted-foreground mt-1">
          Créer un projet vierge
        </div>
      </div>
    </motion.button>
  );
}