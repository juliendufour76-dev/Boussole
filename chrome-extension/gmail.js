// Content script Gmail : affiche un bouton « Créer un ticket UpSite » quand un mail
// est ouvert, lit le mail (expéditeur, objet, corps, pièces jointes) et l'envoie
// au service worker qui ouvre le formulaire UpSite prérempli.

function openMessage() {
  const msgs = Array.from(document.querySelectorAll('.adn')).filter((m) => m.querySelector('.a3s'));
  return msgs[msgs.length - 1] || null; // dernier message déplié du fil
}

function readAttachments(message) {
  const seen = new Set();
  return Array.from(message.querySelectorAll('[download_url]'))
    .map((el) => {
      const v = el.getAttribute('download_url') || '';
      const i = v.indexOf(':');
      const j = v.indexOf(':', i + 1);
      return { mime: v.slice(0, i), name: v.slice(i + 1, j), url: v.slice(j + 1) };
    })
    .filter((a) => a.url.startsWith('http') && !seen.has(a.url) && seen.add(a.url));
}

function readEmail() {
  const m = openMessage();
  if (!m) return null;
  const from = m.querySelector('.gD[email]') || m.querySelector('[email]');
  return {
    from_email: from?.getAttribute('email') || '',
    from_name: from?.getAttribute('name') || from?.textContent?.trim() || '',
    subject: document.querySelector('h2.hP')?.textContent?.trim() || '',
    body_text: m.querySelector('.a3s')?.innerText?.trim() || '',
    date: m.querySelector('.g3')?.getAttribute('title') || '',
    attachments: readAttachments(m),
  };
}

(() => {
// Retire un éventuel bouton laissé par une version précédente de l'extension.
document.getElementById('upsite-ticket-btn')?.remove();
const btn = document.createElement('button');
btn.id = 'upsite-ticket-btn';
btn.textContent = '🎫 Créer un ticket UpSite';
btn.style.cssText =
  'position:fixed;right:24px;bottom:24px;z-index:9999;display:none;padding:10px 16px;' +
  'border:none;border-radius:999px;background:#f85a25;color:#fff;font:600 13px Arial,sans-serif;' +
  'box-shadow:0 4px 14px rgba(0,0,0,.2);cursor:pointer;';
document.body.appendChild(btn);

async function start() {
  const email = readEmail();
  if (!email?.from_email) return alert("UpSite : ouvrez d'abord un e-mail.");
  btn.disabled = true;
  btn.textContent = email.attachments.length ? '⏳ Récupération des pièces jointes…' : '⏳ Ouverture…';
  try {
    const res = await chrome.runtime.sendMessage({ type: 'CREATE_DRAFT', email });
    if (!res?.ok) alert('UpSite : ' + (res?.error || 'erreur inconnue'));
  } catch {
    alert("UpSite : l'extension a été mise à jour, rechargez la page Gmail (F5) puis réessayez.");
  }
  btn.disabled = false;
  btn.textContent = '🎫 Créer un ticket UpSite';
}

btn.addEventListener('click', start);
chrome.runtime.onMessage.addListener((msg) => msg?.type === 'START' && start());
const timer = setInterval(() => {
  if (!chrome.runtime?.id) { btn.remove(); return clearInterval(timer); } // contexte invalidé
  btn.style.display = openMessage() ? 'block' : 'none';
}, 800);
})();