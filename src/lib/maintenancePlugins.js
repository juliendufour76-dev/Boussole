// Catalogue des plugins suivis sur le parc de sites maintenance.
export const PLUGINS = [
  { key: 'elementor_pro', label: 'Elementor Pro' },
  { key: 'clean_talk', label: 'Clean Talk' },
  { key: 'acf_pro', label: 'ACF Pro' },
  { key: 'wp_all_import_pro', label: 'WP All Import Pro' },
  { key: 'wp_all_export_pro', label: 'WP All Export Pro' },
  { key: 'crocoblocks_suite', label: 'Crocoblocks Suite' },
  { key: 'mailgun', label: 'Mailgun' },
  { key: 'wp_umbrella', label: 'WP Umbrella' },
];

// Retourne le libellé d'un plugin depuis sa clé.
export const pluginLabel = (key) => PLUGINS.find((p) => p.key === key)?.label || key;

// Liste des plugins présents sur un site (à partir de site.plugins).
export const presentPlugins = (site) => {
  const arr = Array.isArray(site?.plugins) ? site.plugins : [];
  return PLUGINS.filter((p) => !!arr.find((x) => x?.key === p.key)?.present);
};