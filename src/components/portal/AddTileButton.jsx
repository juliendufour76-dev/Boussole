import React from 'react';
import { Plus } from 'lucide-react';

export default function AddTileButton({ onClick }) {
  return (
    <button
      onClick={onClick}
      className="flex flex-col items-center justify-center min-h-[120px] p-4 rounded-2xl border-2 border-dashed border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground hover:bg-muted/30 transition-all"
    >
      <div className="w-9 h-9 rounded-xl bg-background border border-border flex items-center justify-center mb-2">
        <Plus className="w-4 h-4" />
      </div>
      <span className="text-xs font-medium">Ajouter une tuile</span>
    </button>
  );
}