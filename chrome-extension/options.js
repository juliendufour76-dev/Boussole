const appUrlEl = document.getElementById('app_url');
const apiKeyEl = document.getElementById('api_key');
const saveBtn = document.getElementById('save');
const ok = document.getElementById('ok');

chrome.storage.local.get(['app_url', 'api_key'], (data) => {
  appUrlEl.value = data.app_url || '';
  apiKeyEl.value = data.api_key || '';
});

saveBtn.addEventListener('click', () => {
  const app_url = appUrlEl.value.trim().replace(/\/$/, '');
  const api_key = apiKeyEl.value.trim();
  chrome.storage.local.set({ app_url, api_key }, () => {
    ok.style.display = 'block';
    setTimeout(() => (ok.style.display = 'none'), 2000);
  });
});