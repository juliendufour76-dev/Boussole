import React from 'react';
import { FileText, Receipt, FileCheck, ExternalLink } from 'lucide-react';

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

export default function AdminSection({ documents }) {
  if (!documents.length) return null;

  return (
    <div>
      <h2 className="font-serif text-2xl text-foreground mb-1">Administratif</h2>
      <p className="text-sm text-muted-foreground mb-5">Devis, factures et contrats du projet.</p>
      <div className="grid sm:grid-cols-2 gap-3">
        {documents.map((doc) => {
          const Icon = ICONS[doc.category] || FileText;
          return (
            <a
              key={doc.id}
              href={doc.file_url}
              target="_blank"
              rel="noreferrer"
              className="group flex items-center gap-4 p-4 rounded-xl border border-border bg-card hover:bg-muted/40 hover:border-foreground/20 transition-all"
            >
              <div className="shrink-0 w-11 h-11 rounded-lg bg-accent flex items-center justify-center text-accent-foreground">
                <Icon className="w-5 h-5" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] uppercase tracking-wider text-muted-foreground">
                    {LABEL[doc.category]}
                  </span>
                  <span className={`text-[10px] px-1.5 py-0.5 rounded ${STATUS_COLOR[doc.status]}`}>
                    {STATUS_LABEL[doc.status]}
                  </span>
                </div>
                <div className="font-medium text-foreground truncate">{doc.title}</div>
                {doc.amount && (
                  <div className="text-xs text-muted-foreground">
                    {new Intl.NumberFormat('fr-FR', { style: 'currency', currency: doc.currency || 'EUR' }).format(doc.amount)}
                  </div>
                )}
              </div>
              <ExternalLink className="w-4 h-4 text-muted-foreground group-hover:text-foreground transition" />
            </a>
          );
        })}
      </div>
    </div>
  );
}