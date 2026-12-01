import React from 'react';

// Informations de la fiche site (données déjà présentes dans UpSite).
export default function SiteFacts({ site, openTickets }) {
  const facts = [
    ['Client', site.client_name],
    ['Contrat', site.under_contract ? site.contract_description || 'Sous contrat' : 'Sans contrat'],
    ['Référent', site.agency_owner_name],
    ['CMS', [site.cms, site.builder].filter(Boolean).join(' · ')],
    ['Hébergeur', site.host],
    ['Tickets ouverts', String(openTickets)],
  ];
  return (
    <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5">
      {facts.map(([label, value]) => (
        <div key={label} className="min-w-0">
          <dt className="text-[10px] uppercase tracking-[0.14em] text-muted-foreground">{label}</dt>
          <dd className="text-sm text-foreground truncate">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  );
}