import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Compass, CheckCircle2, Wrench, Globe2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import TicketSubmitForm from '@/components/maintenance/TicketSubmitForm';

export default function MaintenancePublicForm() {
  const [success, setSuccess] = useState(null);
  const [site, setSite] = useState(null);
  const [loadingSite, setLoadingSite] = useState(true);

  // Récupère le site via ?site=<access_token> pour personnaliser le header.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('site');
    if (!token) {
      setLoadingSite(false);
      return;
    }
    base44.entities.Site.filter({ access_token: token })
      .then((list) => {
        if (list[0]) setSite(list[0]);
      })
      .finally(() => setLoadingSite(false));
  }, []);

  if (loadingSite) {
    return (
      <div
        className="min-h-screen flex items-center justify-center"
        style={{ background: '#efe8e0' }}
      >
        <div
          className="w-8 h-8 border-2 rounded-full animate-spin"
          style={{ borderColor: 'rgba(10, 33, 38, 0.15)', borderTopColor: '#f85126' }}
        />
      </div>
    );
  }

  if (success) {
    return (
      <div
        className="min-h-screen flex items-center justify-center px-6 py-10"
        style={{ background: '#efe8e0' }}
      >
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl p-10 max-w-md w-full text-center shadow-sm"
        >
          <div
            className="w-14 h-14 rounded-full mx-auto mb-4 flex items-center justify-center"
            style={{ background: '#22c55e22' }}
          >
            <CheckCircle2 className="w-7 h-7 text-green-600" />
          </div>
          <h1 className="text-2xl font-semibold mb-2" style={{ color: '#0a2126' }}>
            Demande envoyée !
          </h1>
          <p className="text-sm text-muted-foreground mb-1">
            Votre ticket{' '}
            {success.ticket_number ? <strong>#{success.ticket_number}</strong> : null} a été
            transmis à l'équipe.
          </p>
          <p className="text-xs text-muted-foreground">
            Site : <strong>{success.site_name}</strong>
          </p>
          <p className="text-xs text-muted-foreground mt-4">
            Vous recevrez un e-mail dès qu'un développeur répondra.
          </p>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen px-6 py-10" style={{ background: '#efe8e0' }}>
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-2xl mx-auto"
      >
        <div className="flex flex-col items-center mb-8">
          {site ? (
            // Header personnalisé : logo (ou globe) + nom du site
            <>
              <div
                className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4 shadow-sm overflow-hidden bg-white border"
                style={{ borderColor: 'rgba(10, 33, 38, 0.1)' }}
              >
                {site.logo_url ? (
                  <img
                    src={site.logo_url}
                    alt={site.name}
                    className="w-full h-full object-contain p-1.5"
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                ) : (
                  <Globe2 className="w-7 h-7" style={{ color: '#f85126' }} />
                )}
              </div>
              <h1 className="text-3xl font-semibold tracking-tight text-center" style={{ color: '#0a2126' }}>
                {site.name}
              </h1>
              <p
                className="text-sm mt-1 flex items-center gap-1.5"
                style={{ color: '#0a2126', opacity: 0.65 }}
              >
                <Wrench className="w-3.5 h-3.5" /> Demande de maintenance
              </p>
            </>
          ) : (
            // Header générique (fallback sans token)
            <>
              <div
                className="w-14 h-14 rounded-2xl flex items-center justify-center mb-4 shadow-sm"
                style={{ background: '#0a2126' }}
              >
                <Compass className="w-7 h-7" style={{ color: '#f85126' }} />
              </div>
              <h1 className="text-3xl font-semibold tracking-tight" style={{ color: '#0a2126' }}>
                Demande de maintenance
              </h1>
              <p
                className="text-sm mt-1 flex items-center gap-1.5"
                style={{ color: '#0a2126', opacity: 0.65 }}
              >
                <Wrench className="w-3.5 h-3.5" /> Boussole · Service maintenance
              </p>
            </>
          )}
        </div>

        <div
          className="rounded-2xl p-5 mb-5 text-sm leading-relaxed border"
          style={{
            background: '#0a212608',
            borderColor: 'rgba(10, 33, 38, 0.12)',
            color: '#0a2126',
          }}
        >
          Soumettez votre demande à notre équipe technique via ce formulaire.
          <br />
          Prise en charge sous <strong>48 heures ouvrées</strong>.
          <br />
          Si un délai supplémentaire est nécessaire pour résoudre le problème, nous vous contacterons par e-mail ou par téléphone.
        </div>

        <div className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-border/40">
          <TicketSubmitForm
            siteId={site?.id || null}
            forceRequesterFields={!!site}
            onSubmitted={setSuccess}
          />
        </div>

        <p className="text-center text-[11px] mt-6" style={{ color: '#0a2126', opacity: 0.5 }}>
          {site
            ? 'Votre demande sera transmise directement à l\'équipe technique.'
            : 'Votre demande sera reliée automatiquement à votre site via votre adresse e-mail.'}
        </p>
      </motion.div>
    </div>
  );
}