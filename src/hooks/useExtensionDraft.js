import { useEffect, useState } from 'react';

// Récupère le mail Gmail transmis par l'extension Chrome UpSite (via window.postMessage).
// status : waiting | ready | expired | no_draft | no_extension
export default function useExtensionDraft() {
  const hasDraft = !!new URLSearchParams(window.location.search).get('draft');
  const [state, setState] = useState({ status: hasDraft ? 'waiting' : 'no_draft', email: null });

  useEffect(() => {
    if (!hasDraft) return;
    let received = false;
    const onMessage = (e) => {
      if (e.source !== window || e.data?.source !== 'upsite-extension' || e.data.type !== 'DRAFT') return;
      received = true;
      clearInterval(interval);
      setState(e.data.email ? { status: 'ready', email: e.data.email } : { status: 'expired', email: null });
    };
    window.addEventListener('message', onMessage);
    const ping = () => window.postMessage({ source: 'upsite-page', type: 'READY' }, window.location.origin);
    ping();
    const interval = setInterval(ping, 700);
    const timeout = setTimeout(() => {
      clearInterval(interval);
      if (!received) setState({ status: 'no_extension', email: null });
    }, 6000);
    return () => {
      window.removeEventListener('message', onMessage);
      clearInterval(interval);
      clearTimeout(timeout);
    };
  }, [hasDraft]);

  return state;
}