// Popup principale : lit le mail ouvert dans Gmail, appelle previewTicketFromEmail,
// affiche le formulaire prérempli, gère l'upload de PJ, et crée le ticket final.

const $ = (id) => document.getElementById(id);
const state = { config: null, emailData: null, preview: null, attachments: [] };

document.getElementById('open-options').addEventListener('click', (e) => {
  e.preventDefault();
  chrome.runtime.openOptionsPage();
});

async function getConfig() {
  return new Promise((resolve) =>
    chrome.storage.local.get(['app_url', 'api_key'], resolve)
  );
}

async function getEmailFromActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.url?.includes('mail.google.com')) {
    throw new Error("Ouvrez d'abord un e-mail dans Gmail.");
  }
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(tab.id, { type: 'GET_OPEN_EMAIL' }, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else if (!response?.success) {
        reject(new Error(response?.error || 'Aucun mail détecté.'));
      } else if (!response.email?.from_email) {
        reject(new Error("Impossible de lire l'expéditeur du mail."));
      } else {
        resolve(response.email);
      }
    });
  });
}

function showStatus(message, kind = 'info') {
  const el = $('status');
  el.className = 'status status-' + kind;
  el.textContent = message;
  el.style.display = 'block';
}

function clearStatus() {
  $('status').style.display = 'none';
}

function renderForm() {
  $('loading').style.display = 'none';
  $('form').style.display = 'block';
  $('footer').style.display = 'block';

  const { site_matches, suggested_ticket, sender_domain } = state.preview;
  const siteSelect = $('site_id');
  siteSelect.innerHTML = '';

  if (site_matches.length) {
    site_matches.forEach((s) => {
      const opt = document.createElement('option');
      opt.value = s.id;
      opt.textContent = s.name + (s.url ? ' — ' + s.url : '');
      siteSelect.appendChild(opt);
    });
    $('match-hint').textContent =
      site_matches.length === 1
        ? `Site détecté automatiquement via le domaine "${sender_domain}".`
        : `${site_matches.length} sites trouvés pour le domaine "${sender_domain}". Sélectionnez le bon.`;
  } else {
    const opt = document.createElement('option');
    opt.value = '';
    opt.textContent = '— Aucun site détecté — choisissez manuellement —';
    siteSelect.appendChild(opt);
    // Liste tous les sites si aucun match
    state.allSites?.forEach((s) => {
      const o = document.createElement('option');
      o.value = s.id;
      o.textContent = s.name + (s.url ? ' — ' + s.url : '');
      siteSelect.appendChild(o);
    });
    $('match-hint').textContent = `Aucun site ne correspond au domaine "${sender_domain}".`;
  }

  $('title').value = suggested_ticket.title || '';
  $('type').value = suggested_ticket.type || 'bug';
  $('priority').value = suggested_ticket.priority || 'medium';
  $('page_url').value = suggested_ticket.page_url || '';
  $('requester_name').value = suggested_ticket.requester_name || '';
  $('requester_email').value = suggested_ticket.requester_email || '';
  $('description').value = suggested_ticket.description || '';

  if (state.emailData.attachments?.length) {
    $('detected_attachments').textContent =
      'PJ détectées dans le mail : ' + state.emailData.attachments.join(', ') +
      '. Téléchargez-les depuis Gmail puis ajoutez-les ci-dessus.';
  }
}

async function loadAllSites() {
  // Récupère la liste complète des sites pour le fallback (aucun match domaine).
  const res = await fetch(state.config.app_url + '/api/apps/' + getAppIdFromUrl() + '/entities/Site', {
    headers: { 'x-api-key': state.config.api_key },
  }).catch(() => null);
  if (res?.ok) {
    const data = await res.json().catch(() => null);
    state.allSites = Array.isArray(data) ? data : data?.data || [];
  }
}

function getAppIdFromUrl() {
  // L'URL du SDK Base44 n'est pas publique côté extension — on s'en passe.
  // Le fallback liste-sites est géré via la même réponse previewTicketFromEmail
  // (cf. amélioration future). Pour l'instant on laisse vide si aucun match.
  return '';
}

async function init() {
  state.config = await getConfig();
  if (!state.config.app_url || !state.config.api_key) {
    $('loading').innerHTML =
      '<div class="empty">Configurez d\'abord l\'URL et la clé API dans <a href="#" id="cfg">les réglages</a>.</div>';
    document.getElementById('cfg').addEventListener('click', (e) => {
      e.preventDefault();
      chrome.runtime.openOptionsPage();
    });
    return;
  }

  try {
    state.emailData = await getEmailFromActiveTab();
  } catch (e) {
    $('loading').innerHTML = '<div class="empty">' + e.message + '</div>';
    return;
  }

  try {
    const res = await fetch(state.config.app_url + '/functions/previewTicketFromEmail', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': state.config.api_key },
      body: JSON.stringify(state.emailData),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data?.error || 'Erreur de chargement');
    state.preview = data;
    renderForm();
  } catch (e) {
    $('loading').innerHTML = '<div class="empty">Erreur : ' + e.message + '</div>';
  }
}

$('file_input').addEventListener('change', async (e) => {
  const files = Array.from(e.target.files);
  for (const file of files) {
    const placeholder = { name: file.name, uploading: true };
    state.attachments.push(placeholder);
    renderFileList();
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await fetch(state.config.app_url + '/functions/uploadFromExtension', {
        method: 'POST',
        headers: { 'x-api-key': state.config.api_key },
        body: fd,
      });
      const data = await res.json();
      if (!res.ok || !data?.file_url) throw new Error(data?.error || 'Upload échoué');
      placeholder.uploading = false;
      placeholder.url = data.file_url;
    } catch (err) {
      placeholder.uploading = false;
      placeholder.error = err.message;
    }
    renderFileList();
  }
  e.target.value = '';
});

function renderFileList() {
  const list = $('file_list');
  list.innerHTML = '';
  state.attachments.forEach((att, idx) => {
    const row = document.createElement('div');
    row.className = 'file-row';
    let label = att.name;
    if (att.uploading) label += ' (upload…)';
    else if (att.error) label += ' (erreur)';
    row.innerHTML = '<span>📎 ' + label + '</span>';
    const btn = document.createElement('button');
    btn.textContent = '×';
    btn.onclick = () => {
      state.attachments.splice(idx, 1);
      renderFileList();
    };
    row.appendChild(btn);
    list.appendChild(row);
  });
}

$('submit').addEventListener('click', async () => {
  clearStatus();
  const site_id = $('site_id').value;
  const title = $('title').value.trim();
  const requester_email = $('requester_email').value.trim();
  if (!site_id) return showStatus('Sélectionnez un site.', 'error');
  if (!title) return showStatus('Le titre est requis.', 'error');
  if (!requester_email) return showStatus('L\'e-mail du demandeur est requis.', 'error');
  if (state.attachments.some((a) => a.uploading)) {
    return showStatus('Patientez : upload de pièce jointe en cours.', 'info');
  }

  $('submit').disabled = true;
  $('submit').innerHTML = '<span class="spinner"></span>Création…';
  try {
    const res = await fetch(state.config.app_url + '/functions/createTicketFromExtension', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': state.config.api_key },
      body: JSON.stringify({
        site_id,
        title,
        description: $('description').value,
        type: $('type').value,
        priority: $('priority').value,
        page_url: $('page_url').value,
        requester_name: $('requester_name').value,
        requester_email,
        attachments: state.attachments
          .filter((a) => a.url)
          .map((a) => ({ name: a.name, url: a.url })),
      }),
    });
    const data = await res.json();
    if (!res.ok || !data?.success) throw new Error(data?.error || 'Erreur');
    showStatus(`✅ Ticket #${data.ticket_number} créé pour ${data.site_name}.`, 'ok');
    $('submit').textContent = 'Ticket créé ✓';
  } catch (e) {
    $('submit').disabled = false;
    $('submit').textContent = 'Créer le ticket';
    showStatus('Erreur : ' + e.message, 'error');
  }
});

init();