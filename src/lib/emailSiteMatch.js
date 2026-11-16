// Rapproche l'expéditeur d'un e-mail des sites de l'annuaire.
// 1) e-mail client exact  2) domaine de l'expéditeur = domaine du site ou de l'e-mail client.
// Les messageries grand public (gmail, orange…) ne sont jamais rapprochées par domaine.
const FREE_DOMAINS = [
  'gmail.com', 'googlemail.com', 'hotmail.com', 'hotmail.fr', 'outlook.com', 'outlook.fr',
  'live.com', 'live.fr', 'yahoo.com', 'yahoo.fr', 'orange.fr', 'wanadoo.fr', 'free.fr',
  'sfr.fr', 'laposte.net', 'icloud.com', 'me.com', 'gmx.fr', 'gmx.com', 'bbox.fr', 'neuf.fr',
];

export function emailDomain(email) {
  const s = String(email || '').trim().toLowerCase();
  const at = s.lastIndexOf('@');
  return at === -1 ? '' : s.slice(at + 1).replace(/^www\./, '');
}

function hostOf(url) {
  let s = String(url || '').trim().toLowerCase();
  if (!s) return '';
  if (!/^https?:\/\//.test(s)) s = 'https://' + s;
  try {
    return new URL(s).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

const sameDomain = (a, b) => a && b && (a === b || a.endsWith('.' + b) || b.endsWith('.' + a));

export function matchSites(sites, fromEmail) {
  const email = String(fromEmail || '').trim().toLowerCase();
  const domain = emailDomain(email);
  const domainAllowed = domain && !FREE_DOMAINS.includes(domain);
  const matches = [];
  for (const site of sites) {
    const clientEmail = String(site.client_email || '').trim().toLowerCase();
    if (clientEmail && clientEmail === email) {
      matches.push({ site, level: 'exact', reason: `${email} est l'e-mail client de ce site` });
    } else if (domainAllowed && sameDomain(domain, hostOf(site.url))) {
      matches.push({ site, level: 'domain', reason: `Le domaine ${domain} correspond à l'URL du site` });
    } else if (domainAllowed && sameDomain(domain, emailDomain(clientEmail))) {
      matches.push({ site, level: 'domain', reason: `Le domaine ${domain} correspond à l'e-mail client du site` });
    }
  }
  return matches.sort((a, b) => (a.level === 'exact' ? -1 : 0) - (b.level === 'exact' ? -1 : 0));
}