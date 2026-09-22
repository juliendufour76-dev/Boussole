import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, ClipboardCheck, Globe2 } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import RecettePointForm from '@/components/recettage/RecettePointForm';
import UpSiteLogo from '@/components/UpSiteLogo';

// Formulaire PUBLIC de point de recettage — lien partageable sans compte.
// Le lien partagé contient ?site=<access_token du site> pour identifier le site en recettage.
export default function MaintenanceRecettePublicForm() {
  const [success, setSuccess] = useState(null);
  const [site, setSite] = useState(null);
  const [accessToken, setAccessToken] = useState(null);
  const [loadingSite, setLoadingSite] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('site');
    if (!token) {
      setLoadingSite(false);
      return;
    }
    setAccessToken(token);
    // Lecture via fonction serveur : un visiteur sans compte ne peut pas lire les sites.
    base44.functions
      .invoke('getSiteByPublicToken', { access_token: token })
      .then((res) => {
        const data = res.data || {};
        if (data.found && data.site) setSite(data.site);
      })
      .catch(() => {})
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
            Point envoyé !
          </h1>
          <p className="text-sm text-muted-foreground mb-1">
            Votre point de recettage{' '}
            {success.point_number ? <strong>#{success.point_number}</strong> : null} a été
            transmis à l'équipe.
          </p>
          <p className="text-xs text-muted-foreground">
            Site : <strong>{success.site_name}</strong>
          </p>
          <p className="text-xs text-muted-foreground mt-4">
            Vous pouvez signaler un autre point en rechargeant la page, ou attendre le retour de
            l'équipe.
          </p>
        </motion.div>
      </div>
    );
  }

  // Lien incomplet : le formulaire public fonctionne via le lien partagé (?site=…).
  if (!site) {
    return (
      <div
        className="min-h-screen flex items-center justify-center px-6 py-10"
        style={{ background: '#efe8e0' }}
      >
        <div className="bg-white rounded-2xl p-10 max-w-md w-full text-center shadow-sm">
          <ClipboardCheck className="w-8 h-8 mx-auto mb-3" style={{ color: '#f85126' }} />
          <h1 className="text-xl font-semibold mb-2" style={{ color: '#0a2126' }}>
            Lien incomplet
          </h1>
          <p className="text-sm text-muted-foreground">
            Ce formulaire s'ouvre via le lien qui vous a été partagé par l'équipe. Demandez-lui de
            vous renvoyer le lien de recettage.
          </p>
        </div>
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
            <ClipboardCheck className="w-3.5 h-3.5" /> Recettage du site
          </p>
        </div>

        <div
          className="rounded-2xl p-5 mb-5 text-sm leading-relaxed border"
          style={{
            background: '#0a212608',
            borderColor: 'rgba(10, 33, 38, 0.12)',
            color: '#0a2126',
          }}
        >
          Signalez tout ce que vous remarquez pendant la reprise de votre site : anomalies, remarques
          ergonomiques ou manques fonctionnels. Ajoutez une capture d'écran quand c'est possible —
          votre navigateur et votre appareil sont <strong>détectés automatiquement</strong>, vous
          n'avez rien à remplir.
        </div>

        <div className="bg-white rounded-2xl p-6 md:p-8 shadow-sm border border-border/40">
          <RecettePointForm
            siteId={site.id}
            accessToken={accessToken}
            onSubmitted={setSuccess}
          />
        </div>

        <p className="text-center text-[11px] mt-6" style={{ color: '#0a2126', opacity: 0.5 }}>
          Votre point sera transmis directement à l'équipe technique.
        </p>
      </motion.div>
    </div>
  );
}