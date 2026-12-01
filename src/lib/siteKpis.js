// Calculs et formats d'affichage de l'annuaire des sites (vue Liste).

export function nextRenewal(sites) {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return sites
    .filter((s) => s.contract_end_date && new Date(s.contract_end_date) >= now)
    .sort((a, b) => new Date(a.contract_end_date) - new Date(b.contract_end_date))[0] || null;
}

export const formatDateFr = (d) =>
  new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

const compact = new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 });
const decimal = new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 });

export const formatCompact = (n) => (n == null ? '—' : compact.format(n));
export const formatDecimal = (n) => (n == null ? '—' : decimal.format(n));
export const formatPercent = (n) => (n == null ? '—' : `${decimal.format(n)} %`);

export const initials = (name = '') =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');