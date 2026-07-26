// Shared authorization helpers for maintenance backend functions.
// Resolves the caller of a ticket action from either a verified Base44 session
// (agency) or a site access_token (client). Client-supplied author fields are
// never trusted.
const AGENCY_ROLES = ['admin', 'manager', 'developpeur'];

export function buildOrigin(req) {
  try {
    const origin = req.headers.get('origin') || req.headers.get('referer') || '';
    return origin ? new URL(origin).origin : '';
  } catch {
    return '';
  }
}

// Returns { kind, author_type, author_email, author_name, site } or throws.
export async function resolveTicketCaller(base44, { ticket, access_token }) {
  // Client path: the caller must prove possession of the site access_token.
  if (access_token) {
    if (!ticket) throw new Error('Ticket introuvable');
    const site = await base44.asServiceRole.entities.Site.get(ticket.site_id).catch(() => null);
    if (!site || !site.access_token || site.access_token !== String(access_token)) {
      throw new Error('Accès non autorisé à ce ticket');
    }
    return {
      kind: 'client',
      author_type: 'client',
      author_email: site.client_email || ticket.requester_email || null,
      author_name: site.client_contact_name || site.client_name || site.client_email || 'Client',
      site,
    };
  }

  // Agency path: require an authenticated session with a maintenance role.
  const me = await base44.auth.me();
  if (!me) throw new Error('Authentification requise');
  const role = String(me.role || '').toLowerCase();
  if (!AGENCY_ROLES.includes(role)) {
    throw new Error('Rôle insuffisant pour cette action');
  }
  return {
    kind: 'agency',
    author_type: 'agency',
    author_email: me.email || null,
    author_name: me.full_name || me.email || 'Équipe',
    site: null,
  };
}