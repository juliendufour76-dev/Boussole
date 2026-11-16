import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Mail, CheckCircle2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import MaintenanceShell from '@/components/maintenance/MaintenanceShell';
import EmailTicketForm from '@/components/email-ticket/EmailTicketForm';
import useExtensionDraft from '@/hooks/useExtensionDraft';

const MESSAGES = {
  no_draft: "Ouvrez un e-mail dans Gmail puis cliquez sur « Créer un ticket UpSite » avec l'extension Chrome.",
  no_extension: "Le mail n'a pas pu être récupéré : vérifiez que l'extension Chrome UpSite est installée et activée.",
  expired: 'Ce brouillon a expiré. Relancez la création depuis Gmail.',
};

export default function MaintenanceTicketFromEmail() {
  const draft = useExtensionDraft();
  const [sites, setSites] = useState(null);
  const [created, setCreated] = useState(null);

  useEffect(() => {
    base44.entities.Site.list('name', 500).then(setSites);
  }, []);

  let content;
  if (created) {
    content = (
      <div className="rounded-2xl border border-border bg-card p-8 text-center space-y-4">
        <CheckCircle2 className="w-10 h-10 text-success mx-auto" />
        <p className="text-lg font-semibold">Ticket #{created.ticket_number} créé pour {created.site_name}</p>
        <Button asChild><Link to="/maintenance">Voir les tickets</Link></Button>
      </div>
    );
  } else if (MESSAGES[draft.status]) {
    content = <div className="rounded-2xl border border-dashed border-border p-8 text-center text-muted-foreground">{MESSAGES[draft.status]}</div>;
  } else if (draft.status === 'waiting' || !sites) {
    content = <div className="flex items-center justify-center gap-2 py-16 text-muted-foreground"><Loader2 className="w-5 h-5 animate-spin" /> Récupération du mail…</div>;
  } else {
    content = <EmailTicketForm email={draft.email} sites={sites} onCreated={setCreated} />;
  }

  return (
    <MaintenanceShell>
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center"><Mail className="w-5 h-5 text-primary" /></div>
          <div>
            <h1 className="text-2xl font-semibold">Nouveau ticket depuis un e-mail</h1>
            <p className="text-sm text-muted-foreground">Vérifiez le site proposé et les informations avant de créer le ticket.</p>
          </div>
        </div>
        {content}
      </div>
    </MaintenanceShell>
  );
}