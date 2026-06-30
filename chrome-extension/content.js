// Content script injecté dans Gmail.
// Lit le mail actuellement ouvert et répond aux messages de la popup.

function getOpenEmail() {
  // Gmail rend les threads dans des conteneurs avec la classe "adn".
  // Le dernier visible correspond généralement au mail ouvert / focus.
  const containers = Array.from(document.querySelectorAll('.adn'));
  if (!containers.length) return null;

  // On prend le dernier ouvert (expand) sinon le premier.
  const open = containers.find((c) => c.querySelector('.ii .a3s')) || containers[0];

  // Expéditeur — span avec attribut "email"
  const fromEl = open.querySelector('[email]');
  const from_email = fromEl?.getAttribute('email') || '';
  const from_name = fromEl?.getAttribute('name') || fromEl?.textContent?.trim() || '';

  // Objet du fil — h2.hP (au-dessus du thread)
  const subjectEl = document.querySelector('h2.hP');
  const subject = subjectEl?.textContent?.trim() || '';

  // Corps du mail — div.a3s (contenu HTML)
  const bodyEl = open.querySelector('.a3s');
  const body_text = bodyEl?.innerText?.trim() || '';

  // Pièces jointes — éléments avec data-tooltip qui exposent le nom de fichier
  const attachmentEls = Array.from(open.querySelectorAll('.aZo, .aQH .aQy'));
  const attachments = attachmentEls
    .map((el) => {
      const name =
        el.querySelector('.aV3')?.textContent?.trim() ||
        el.getAttribute('download_url') ||
        el.getAttribute('aria-label') ||
        '';
      return name;
    })
    .filter(Boolean);

  return { from_email, from_name, subject, body_text, attachments };
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === 'GET_OPEN_EMAIL') {
    try {
      sendResponse({ success: true, email: getOpenEmail() });
    } catch (e) {
      sendResponse({ success: false, error: e?.message });
    }
    return true;
  }
});