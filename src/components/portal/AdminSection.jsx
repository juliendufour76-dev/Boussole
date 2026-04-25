import React, { useMemo, useState } from 'react';
import { FileText, Receipt, FileCheck, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { base44 } from '@/api/base44Client';
import AddDocumentDialog from './AddDocumentDialog';

const ICONS = {
  quote: FileText,
  invoice: Receipt,
  contract: FileCheck,
  brief: FileText,
  other: FileText,
};

const LABEL = {
  quote: 'Devis',
  invoice: 'Facture',
  contract: 'Contrat',
  brief: 'Brief',
  other: 'Document',
};

const STATUS_COLOR = {
  pending: 'bg-muted text-muted-foreground',
  sent: 'bg-secondary text-secondary-foreground',
  signed: 'bg-brand/15 text-foreground',
  paid: 'bg-brand/15 text-foreground',
  overdue: 'bg-destructive/10 text-destructive',
};

const STATUS_LABEL = {
  pending: 'En attente',
  sent: 'Envoyé',
  signed: 'Signé',
  paid: 'Payé',
  overdue: 'En retard',
};

export default function AdminSection({ documents, projectId, isAdmin, onChange }) {
  const [adding, setAdding] = useState(false);

  const { financial, others } = useMemo(() => {
    const fin = documents.filter((d) => d.category === 'quote' || d.category === 'invoice');
    const oth = documents.filter((d) => d.category !== 'quote' && d.category !== 'invoice');
    return { financial: fin, others: oth };
  }, [documents]);

  const handleDelete = async (doc) => {
    if (!confirm(`Supprimer "${doc.title}" ?`)) return;
    await base44.entities.Document.delete(doc.id);
    onChange?.((prev) => prev.filter((d) => d.id !== doc.id));
  };

  const handleCreated = (doc) => {
    onChange?.((prev) => [doc, ...prev]);
  };

  return (
    <div className="space-y-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl md:text-4xl text-foreground">Administratif</h2>
          <p className="text-muted-foreground mt-1">
            Devis, factures et tous les documents liés au projet.
          </p>
        </div>
        {isAdmin && (
          <Button onClick={() => setAdding(true)} className="gap-2 shrink-0">
            <Plus className="w-4 h-4" />
            Ajouter un document
          </Button>
        )}
      </div>

      <DocsBlock
        title="Devis & factures"
        subtitle="Documents financiers du projet."
        docs={financial}
        isAdmin={isAdmin}
        onDelete={handleDelete}
        emptyText="Aucun devis ni facture pour l'instant."
      />

      <DocsBlock
        title="Autres documents"
        subtitle="Contrats, briefs et documents personnalisés."
        docs={others}
        isAdmin={isAdmin}
        onDelete={handleDelete}
        emptyText="Aucun document supplémentaire pour l'instant."
      />

      <AddDocumentDialog
        open={adding}
        onOpenChange={setAdding}
        projectId={projectId}
        onCreated={handleCreated}
      />
    </div>
  );
}

function DocsBlock({ title, subtitle, docs, isAdmin, onDelete, emptyText }) {
  return (
    <div>
      <div className="mb-4">
        <h3 className="font-serif text-xl text-foreground">{title}</h3>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </div>
      {docs.length === 0 ? (
        <p className="text-sm text-muted-foreground italic bg-muted/30 rounded-xl p-5">
          {emptyText}
        </p>
      ) : (
        <div className="grid sm:grid-cols-2 gap-3">
          {docs.map((doc) => (
            <DocCard key={doc.id} doc={doc} isAdmin={isAdmin} onDelete={onDelete} />
          ))}
        </div>
      )}
    </div>
  );
}

function DocCard({ doc, isAdmin, onDelete }) {
  const Icon = ICONS[doc.category] || FileText;
  const categoryLabel =
    doc.category === 'other' && doc.custom_category ? doc.custom_category : LABEL[doc.category];

  return (
    <div className="group relative flex items-center gap-4 p-4 rounded-xl border border-border bg-card hover:bg-muted/40 hover:border-foreground/20 transition-all">
      <a
        href={doc.file_url}
        target="_blank"
        rel="noreferrer"
        className="flex items-center gap-4 flex-1 min-w-0"
      >
        <div className="shrink-0 w-11 h-11 rounded-lg bg-accent flex items-center justify-center text-accent-foreground">
          <Icon className="w-5 h-5" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
              {categoryLabel}
            </span>
            {doc.status && (
              <span className={`text-[10px] px-1.5 py-0.5 rounded ${STATUS_COLOR[doc.status]}`}>
                {STATUS_LABEL[doc.status]}
              </span>
            )}
          </div>
          <div className="font-medium text-foreground truncate">{doc.title}</div>
          {doc.amount && (
            <div className="text-xs text-muted-foreground">
              {new Intl.NumberFormat('fr-FR', {
                style: 'currency',
                currency: doc.currency || 'EUR',
              }).format(doc.amount)}
            </div>
          )}
        </div>
        <ExternalLink className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition shrink-0" />
      </a>
      {isAdmin && (
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            onDelete(doc);
          }}
          className="absolute top-2 right-2 p-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 opacity-0 group-hover:opacity-100 transition"
          aria-label="Supprimer"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}