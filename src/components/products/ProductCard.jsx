import React from 'react';
import { motion } from 'framer-motion';
import { Pencil, Trash2, FileText, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { SERVICE_TAGS } from '@/lib/serviceTags';
import ContractRow from './ContractRow';

export default function ProductCard({
  product,
  contracts,
  onEdit,
  onDelete,
  onAddContract,
  onEditContract,
  onDeleteContract,
}) {
  const cfg = SERVICE_TAGS[product.service_tag] || SERVICE_TAGS.SEO;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl bg-card border border-border/60 overflow-hidden"
    >
      {/* Header coloré selon le service */}
      <div className="p-5 flex items-start gap-4" style={{ background: cfg.bg }}>
        <div className="flex-1 min-w-0">
          <div
            className="inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider mb-2"
            style={{ background: cfg.fg, color: cfg.bg }}
          >
            {cfg.label}
          </div>
          <h3 className="text-lg font-semibold leading-tight" style={{ color: cfg.fg }}>
            {product.name}
          </h3>
          {product.description && (
            <p className="text-xs mt-1.5 leading-relaxed" style={{ color: cfg.fg, opacity: 0.8 }}>
              {product.description}
            </p>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onEdit(product)}>
            <Pencil className="w-3.5 h-3.5" style={{ color: cfg.fg }} />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-7 w-7"
            onClick={() => onDelete(product)}
          >
            <Trash2 className="w-3.5 h-3.5" style={{ color: cfg.fg }} />
          </Button>
        </div>
      </div>

      {product.deliverables && (
        <div className="px-5 py-3 border-b border-border/40 bg-muted/30">
          <div className="flex items-start gap-2 text-xs text-muted-foreground">
            <FileText className="w-3.5 h-3.5 mt-0.5 shrink-0" />
            <div className="whitespace-pre-line leading-relaxed">{product.deliverables}</div>
          </div>
        </div>
      )}

      {/* Contrats */}
      <div className="p-4 space-y-2">
        <div className="flex items-center justify-between mb-1">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">
            Contrats disponibles ({contracts.length})
          </div>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onAddContract(product)}
            className="h-7 px-2 text-xs gap-1"
          >
            <Plus className="w-3 h-3" /> Ajouter
          </Button>
        </div>

        {contracts.length === 0 ? (
          <div className="text-xs text-muted-foreground/70 italic px-1 py-2">
            Aucun contrat configuré pour ce produit.
          </div>
        ) : (
          <div className="space-y-1.5">
            {contracts.map((c) => (
              <ContractRow
                key={c.id}
                contract={c}
                onEdit={() => onEditContract(c)}
                onDelete={() => onDeleteContract(c)}
              />
            ))}
          </div>
        )}
      </div>
    </motion.div>
  );
}