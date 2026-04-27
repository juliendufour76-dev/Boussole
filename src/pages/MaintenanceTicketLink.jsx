// Magic link entry: /maintenance/ticket?id=...
// Resolves the ticket → site → access_token, stores client identity, redirects to client portal.
import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Compass } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { setMaintenanceClientIdentity } from '@/lib/maintenance';

export default function MaintenanceTicketLink() {
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ticketId = params.get('id');
    if (!ticketId) return navigate('/maintenance/acces');

    const go = async () => {
      const ticket = await base44.entities.Ticket.get(ticketId).catch(() => null);
      if (!ticket) return navigate('/maintenance/acces');
      const site = await base44.entities.Site.get(ticket.site_id).catch(() => null);
      if (!site?.access_token) return navigate('/maintenance/acces');

      // Pre-fill identity so messages are signed correctly.
      if (ticket.requester_email) {
        setMaintenanceClientIdentity({
          email: ticket.requester_email,
          name: ticket.requester_name || ticket.requester_email,
        });
      }
      navigate(
        `/maintenance/client?token=${encodeURIComponent(site.access_token)}&ticket=${ticketId}`,
        { replace: true }
      );
    };
    go();
  }, [navigate]);

  return (
    <div
      className="min-h-screen flex items-center justify-center"
      style={{ background: '#efe8e0' }}
    >
      <div className="flex flex-col items-center gap-3">
        <Compass className="w-7 h-7 animate-pulse" style={{ color: '#f85126' }} />
        <div className="text-sm" style={{ color: '#0a2126', opacity: 0.6 }}>
          Ouverture du ticket…
        </div>
      </div>
    </div>
  );
}