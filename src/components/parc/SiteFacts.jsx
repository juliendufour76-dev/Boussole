import React from 'react';

// Informations de la fiche site (données déjà présentes dans UpSite).
export default function SiteFacts({ site }) {
  const facts = [
    ['Client', site.client_name],
    ['Contrat', site.under_contract ? site.contract_description || 'Sous contrat' : 'Sans contrat'],
    ['Référent', site.agency_owner_name],
    ['CMS', [site.cms, site.builder].filter(Boolean).join(' · ')],
    ['Hébergeur', site.host],
  ];
  return (
    <dl className="grid grid-cols-2 gap-x-5">
      {facts.map(([label, value]) => (
        <div key={label} className="min-w-0 border-t border-border/60 py-3">
          <dt className="text-xs text-muted-foreground/70">{label}</dt>
          <dd className="mt-0.5 text-sm font-medium text-foreground truncate">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}