// Service worker : télécharge les pièces jointes Gmail (avec la session Gmail de
// l'utilisateur), stocke le brouillon localement puis ouvre le formulaire UpSite.
const APP_URL = 'https://pump-dev.base44.app';
const MAX_FILE = 10 * 1024 * 1024; // 10 Mo par fichier
const MAX_TOTAL = 25 * 1024 * 1024; // 25 Mo par mail
const DRAFT_TTL = 60 * 60 * 1000; // 1 h

async function toBase64(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) {
    s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  }
  return btoa(s);
}

async function fetchAttachments(list) {
  let total = 0;
  const out = [];
  for (const a of list) {
    try {
      const res = await fetch(a.url, { credentials: 'include' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const blob = await res.blob();
      if (blob.size > MAX_FILE || total + blob.size > MAX_TOTAL) {
        out.push({ name: a.name, error: 'Fichier trop volumineux (max 10 Mo)' });
        continue;
      }
      total += blob.size;
      out.push({ name: a.name, type: a.mime || blob.type, data: await toBase64(blob) });
    } catch (e) {
      out.push({ name: a.name, error: 'Téléchargement depuis Gmail impossible' });
    }
  }
  return out;
}

async function cleanupDrafts() {
  const all = await chrome.storage.local.get(null);
  const old = Object.keys(all).filter(
    (k) => k.startsWith('draft_') && Date.now() - (all[k]?.created || 0) > DRAFT_TTL
  );
  if (old.length) await chrome.storage.local.remove(old);
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === 'CREATE_DRAFT') {
    (async () => {
      await cleanupDrafts();
      const id = crypto.randomUUID();
      const attachments = await fetchAttachments(msg.email.attachments || []);
      await chrome.storage.local.set({
        ['draft_' + id]: { created: Date.now(), email: { ...msg.email, attachments } },
      });
      await chrome.tabs.create({ url: APP_URL + '/maintenance/depuis-email?draft=' + id });
      sendResponse({ ok: true });
    })().catch((e) => sendResponse({ ok: false, error: e.message }));
    return true;
  }
  if (msg?.type === 'GET_DRAFT') {
    chrome.storage.local.get('draft_' + msg.id).then((d) => sendResponse(d['draft_' + msg.id]?.email || null));
    return true;
  }
});

// Clic sur l'icône de l'extension : même action que le bouton injecté dans Gmail.
// Si l'onglet Gmail était ouvert avant l'installation, le script n'y est pas encore :
// on l'injecte puis on relance l'action.
async function startInGmail(tabId) {
  try {
    await chrome.tabs.sendMessage(tabId, { type: 'START' });
  } catch {
    await chrome.scripting.executeScript({ target: { tabId }, files: ['gmail.js'] });
    await chrome.tabs.sendMessage(tabId, { type: 'START' }).catch(() => {});
  }
}

chrome.action.onClicked.addListener((tab) => {
  if (tab.url?.startsWith('https://mail.google.com')) {
    startInGmail(tab.id);
  } else {
    chrome.tabs.create({ url: APP_URL + '/maintenance' });
  }
});