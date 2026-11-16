// Content script UpSite : transmet le brouillon (mail Gmail) à la page
// /maintenance/depuis-email lorsqu'elle le demande.
const draftId = new URLSearchParams(location.search).get('draft');

window.addEventListener('message', (e) => {
  if (e.source !== window || e.data?.source !== 'upsite-page' || e.data.type !== 'READY' || !draftId) return;
  chrome.runtime.sendMessage({ type: 'GET_DRAFT', id: draftId }, (email) => {
    window.postMessage({ source: 'upsite-extension', type: 'DRAFT', email: email || null }, location.origin);
  });
});