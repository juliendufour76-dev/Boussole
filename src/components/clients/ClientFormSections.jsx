import React from 'react';
import FormField from './FormField';
import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

// Helpers
const updateNested = (form, key, subkey, value) => ({
  ...form,
  [key]: { ...(form[key] || {}), [subkey]: value },
});

/** Section Identité & Contact */
export function IdentitySection({ form, setForm }) {
  return (
    <div className="grid grid-cols-2 gap-3">
      <FormField
        label="Nom du client *"
        value={form.name}
        onChange={(v) => setForm({ ...form, name: v })}
        placeholder="Ex: Abot SAS"
        className="col-span-2"
      />
      <FormField
        label="Date du Kick-Off"
        type="date"
        value={form.kickoff_date}
        onChange={(v) => setForm({ ...form, kickoff_date: v })}
      />
      <div />
      <FormField
        label="Consultant SEO"
        value={form.consultant_seo}
        onChange={(v) => setForm({ ...form, consultant_seo: v })}
        placeholder="Céline Viel-Amorim"
      />
      <FormField
        label="Consultant SEA"
        value={form.consultant_sea}
        onChange={(v) => setForm({ ...form, consultant_sea: v })}
        placeholder="Florie Avignon"
      />

      <div className="col-span-2 pt-2 border-t border-border/40">
        <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground mb-2">
          Interlocuteur principal
        </div>
      </div>
      <FormField
        label="Nom"
        value={form.contact_name}
        onChange={(v) => setForm({ ...form, contact_name: v })}
      />
      <FormField
        label="Fonction"
        value={form.contact_role}
        onChange={(v) => setForm({ ...form, contact_role: v })}
      />
      <FormField
        label="E-mail"
        type="email"
        value={form.contact_email}
        onChange={(v) => setForm({ ...form, contact_email: v })}
        className="col-span-2"
      />

      <div className="col-span-2 pt-2 border-t border-border/40">
        <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground mb-2">
          Interlocuteur secondaire
        </div>
      </div>
      <FormField
        label="Nom"
        value={form.contact_2_name}
        onChange={(v) => setForm({ ...form, contact_2_name: v })}
      />
      <FormField
        label="Fonction"
        value={form.contact_2_role}
        onChange={(v) => setForm({ ...form, contact_2_role: v })}
      />
      <FormField
        label="E-mail"
        type="email"
        value={form.contact_2_email}
        onChange={(v) => setForm({ ...form, contact_2_email: v })}
        className="col-span-2"
      />
    </div>
  );
}

/** Section Entreprise */
export function CompanySection({ form, setForm }) {
  const otherSites = Array.isArray(form.other_websites) ? form.other_websites : [];

  const addSite = () => setForm({ ...form, other_websites: [...otherSites, ''] });
  const updateSite = (i, v) =>
    setForm({ ...form, other_websites: otherSites.map((s, idx) => (idx === i ? v : s)) });
  const removeSite = (i) =>
    setForm({ ...form, other_websites: otherSites.filter((_, idx) => idx !== i) });

  return (
    <div className="space-y-3">
      <FormField
        label="Site web principal"
        type="url"
        value={form.main_website}
        onChange={(v) => setForm({ ...form, main_website: v })}
        placeholder="https://…"
      />

      <div>
        <label className="text-xs font-medium text-muted-foreground">Autres sites web</label>
        <div className="space-y-1.5 mt-1">
          {otherSites.map((s, i) => (
            <div key={i} className="flex items-center gap-2">
              <Input
                value={s}
                onChange={(e) => updateSite(i, e.target.value)}
                placeholder="https://…"
                className="h-9 text-sm"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => removeSite(i)}
                className="h-8 w-8 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </Button>
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addSite}
            className="gap-1 text-xs"
          >
            <Plus className="w-3.5 h-3.5" /> Ajouter un site
          </Button>
        </div>
      </div>

      <FormField
        label="Type d'activité"
        type="select"
        value={form.business_type}
        onChange={(v) => setForm({ ...form, business_type: v })}
        options={[
          { value: 'lead_gen', label: 'Génération de contacts' },
          { value: 'e_commerce', label: 'Vente en ligne (e-commerce)' },
          { value: 'mixed', label: 'Mixte' },
          { value: 'other', label: 'Autre' },
        ]}
      />

      <FormField
        label="Historique de l'entreprise"
        type="textarea"
        value={form.company_history}
        onChange={(v) => setForm({ ...form, company_history: v })}
      />
    </div>
  );
}

/** Section Marketing & Positionnement */
export function MarketingSection({ form, setForm }) {
  return (
    <div className="space-y-3">
      <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        Objectifs
      </div>
      <FormField
        label="Objectif global"
        type="textarea"
        value={form.objective_global}
        onChange={(v) => setForm({ ...form, objective_global: v })}
      />
      <FormField
        label="Objectif digital"
        type="textarea"
        value={form.objective_digital}
        onChange={(v) => setForm({ ...form, objective_digital: v })}
      />
      <FormField
        label="Lancement"
        type="textarea"
        value={form.objective_launch}
        onChange={(v) => setForm({ ...form, objective_launch: v })}
      />
      <FormField
        label="Diversification"
        type="textarea"
        value={form.objective_diversification}
        onChange={(v) => setForm({ ...form, objective_diversification: v })}
      />

      <div className="pt-2 border-t border-border/40 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        Positionnement
      </div>
      <FormField
        label="Positionnement"
        type="textarea"
        value={form.positioning}
        onChange={(v) => setForm({ ...form, positioning: v })}
      />
      <FormField
        label="Cible / persona"
        type="textarea"
        value={form.target_audience}
        onChange={(v) => setForm({ ...form, target_audience: v })}
      />
      <FormField
        label="Ciblage géographique"
        value={form.geographic_targeting}
        onChange={(v) => setForm({ ...form, geographic_targeting: v })}
      />
      <FormField
        label="Concurrents"
        type="textarea"
        value={form.competitors}
        onChange={(v) => setForm({ ...form, competitors: v })}
      />
      <FormField
        label="Valeurs ajoutées"
        type="textarea"
        value={form.value_propositions}
        onChange={(v) => setForm({ ...form, value_propositions: v })}
      />
    </div>
  );
}

/** Section SEA */
export function SEASection({ form, setForm }) {
  const sea = form.sea || {};
  const upd = (k, v) => setForm(updateNested(form, 'sea', k, v));
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Géré par / comment" value={sea.managed_by} onChange={(v) => upd('managed_by', v)} />
        <FormField label="Budget" value={sea.budget} onChange={(v) => upd('budget', v)} />
      </div>
      <FormField label="Retours des actions passées" type="textarea" value={sea.previous_results} onChange={(v) => upd('previous_results', v)} />
      <FormField label="Mots-clés stratégiques" type="textarea" value={sea.strategic_keywords} onChange={(v) => upd('strategic_keywords', v)} />
      <FormField label="Budgets sur les mois de lancement" value={sea.launch_budgets} onChange={(v) => upd('launch_budgets', v)} />
      <FormField label="Types de campagnes à lancer" type="textarea" value={sea.campaign_types} onChange={(v) => upd('campaign_types', v)} />
      <FormField label="Pages d'atterrissage" type="textarea" value={sea.landing_pages} onChange={(v) => upd('landing_pages', v)} />
      <FormField label="Zone géographique à cibler" value={sea.geo_zone} onChange={(v) => upd('geo_zone', v)} />
      <FormField label="Audiences à cibler" type="textarea" value={sea.target_audiences} onChange={(v) => upd('target_audiences', v)} />
      <FormField label="Audiences à exclure" type="textarea" value={sea.excluded_audiences} onChange={(v) => upd('excluded_audiences', v)} />
      <FormField label="Messages clés des annonces" type="textarea" value={sea.key_messages} onChange={(v) => upd('key_messages', v)} />
    </div>
  );
}

/** Section SEO */
export function SEOSection({ form, setForm }) {
  const seo = form.seo || {};
  const upd = (k, v) => setForm(updateNested(form, 'seo', k, v));
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <FormField label="Géré par / comment" value={seo.managed_by} onChange={(v) => upd('managed_by', v)} />
        <FormField label="Budget" value={seo.budget} onChange={(v) => upd('budget', v)} />
      </div>
      <FormField label="Retours des actions passées" type="textarea" value={seo.previous_results} onChange={(v) => upd('previous_results', v)} />
      <FormField label="Requêtes à travailler" type="textarea" value={seo.target_queries} onChange={(v) => upd('target_queries', v)} />
      <FormField label="Pages stratégiques à faire remonter" type="textarea" value={seo.strategic_pages} onChange={(v) => upd('strategic_pages', v)} />
      <FormField label="Stratégie de contenu" type="textarea" value={seo.content_strategy} onChange={(v) => upd('content_strategy', v)} />
      <FormField label="Budget Netlinking" value={seo.netlinking_budget} onChange={(v) => upd('netlinking_budget', v)} />
      <FormField label="Contact pour améliorations techniques" value={seo.tech_contact} onChange={(v) => upd('tech_contact', v)} />
    </div>
  );
}

/** Section Autres canaux */
export function OtherChannelsSection({ form, setForm }) {
  const oc = form.other_channels || {};
  const upd = (k, v) => setForm(updateNested(form, 'other_channels', k, v));
  return (
    <div className="space-y-3">
      <p className="text-[11px] text-muted-foreground">Salon, presse, TV, radio, emailing, comparateurs…</p>
      <FormField label="Géré par / comment" value={oc.managed_by} onChange={(v) => upd('managed_by', v)} />
      <FormField label="Budget" value={oc.budget} onChange={(v) => upd('budget', v)} />
      <FormField label="Retours des actions" type="textarea" value={oc.previous_results} onChange={(v) => upd('previous_results', v)} />
      <FormField label="Remarques générales" type="textarea" value={oc.notes} onChange={(v) => upd('notes', v)} />
    </div>
  );
}

/** Section Plateforme */
export function PlatformSection({ form, setForm }) {
  const p = form.platform || {};
  const upd = (k, v) => setForm(updateNested(form, 'platform', k, v));
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-3">
        <FormField label="CMS / Développement propre" value={p.cms} onChange={(v) => upd('cms', v)} placeholder="WordPress, Shopify…" />
        <FormField label="Maintenance & mises à jour" value={p.maintenance} onChange={(v) => upd('maintenance', v)} />
        <FormField label="Sessions / mois" value={p.monthly_sessions} onChange={(v) => upd('monthly_sessions', v)} />
        <FormField label="Conversions / mois" value={p.monthly_conversions} onChange={(v) => upd('monthly_conversions', v)} hint="ventes / contacts / devis" />
        <FormField label="Taux de conversion" value={p.conversion_rate} onChange={(v) => upd('conversion_rate', v)} hint="digital / commercial" />
        <FormField label="CA global N-1" value={p.annual_revenue_n1} onChange={(v) => upd('annual_revenue_n1', v)} />
        <FormField label="Part du digital dans le CA" value={p.digital_revenue_share} onChange={(v) => upd('digital_revenue_share', v)} />
        <FormField label="Taux de récurrence" value={p.recurrence_rate} onChange={(v) => upd('recurrence_rate', v)} hint="nouveaux vs récurrents" />
      </div>
    </div>
  );
}

/** Section Analytics */
export function AnalyticsSection({ form, setForm }) {
  const tb = form.traffic_breakdown || {};
  const ac = form.analytics_config || {};
  const updTb = (k, v) => setForm(updateNested(form, 'traffic_breakdown', k, v));
  const updAc = (k, v) => setForm(updateNested(form, 'analytics_config', k, v));
  return (
    <div className="space-y-3">
      <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        Répartition du trafic (%)
      </div>
      <div className="grid grid-cols-2 gap-3">
        <FormField label="SEO" value={tb.seo_pct} onChange={(v) => updTb('seo_pct', v)} placeholder="ex: 45" />
        <FormField label="Emailing" value={tb.email_pct} onChange={(v) => updTb('email_pct', v)} />
        <FormField label="Social" value={tb.social_pct} onChange={(v) => updTb('social_pct', v)} />
        <FormField label="Google Ads" value={tb.ads_pct} onChange={(v) => updTb('ads_pct', v)} />
      </div>

      <div className="pt-2 border-t border-border/40 text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        Configuration Google Analytics
      </div>
      <FormField label="Google Tag Manager" value={ac.gtm} onChange={(v) => updAc('gtm', v)} />
      <FormField label="Script d'audience GA" value={ac.ga_audience_script} onChange={(v) => updAc('ga_audience_script', v)} />
      <FormField label="Tunnel de conversion paramétré" value={ac.conversion_funnel} onChange={(v) => updAc('conversion_funnel', v)} />
      <FormField label="Suivi e-commerce opérationnel" value={ac.ecommerce_tracking} onChange={(v) => updAc('ecommerce_tracking', v)} />
      <FormField label="Solution de gestion des cookies" value={ac.cookie_solution} onChange={(v) => updAc('cookie_solution', v)} />
    </div>
  );
}

/** Section Objectifs de la mission */
export function MissionSection({ form, setForm }) {
  return (
    <div className="space-y-3">
      <FormField
        label="Objectif quantitatif"
        type="textarea"
        value={form.mission_quantitative_goal}
        onChange={(v) => setForm({ ...form, mission_quantitative_goal: v })}
      />
      <FormField
        label="Objectif qualitatif"
        type="textarea"
        value={form.mission_qualitative_goal}
        onChange={(v) => setForm({ ...form, mission_qualitative_goal: v })}
        hint="nouveau levier, notoriété…"
      />
      <FormField
        label="Autres objectifs"
        type="textarea"
        value={form.mission_other_goals}
        onChange={(v) => setForm({ ...form, mission_other_goals: v })}
      />
      <FormField
        label="Attentes vis-à-vis de l'agence"
        type="textarea"
        value={form.agency_expectations}
        onChange={(v) => setForm({ ...form, agency_expectations: v })}
      />
      <FormField
        label="Lien lettre de mission"
        type="url"
        value={form.mission_letter_url}
        onChange={(v) => setForm({ ...form, mission_letter_url: v })}
        placeholder="https://…"
      />
    </div>
  );
}