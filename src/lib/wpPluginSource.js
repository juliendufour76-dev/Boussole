// Source du plugin WordPress « UpSite Monitor ». Les marqueurs __UPSITE_ENDPOINT__ et __UPSITE_KEY__
// sont remplacés au téléchargement pour livrer un plugin préconfiguré.
export const INGEST_ENDPOINT = 'https://pump-dev.base44.app/functions/ingestMonitoringReport';

const PHP = `<?php
/**
 * Plugin Name: UpSite Monitor
 * Description: Remonte l'état de santé du site (versions, mises à jour, sécurité, sauvegardes, performances) vers UpSite — Pump up.
 * Version: 1.0.0
 * Author: Pump up
 * Requires PHP: 7.2
 */
if (!defined('ABSPATH')) exit;

define('UPSITE_MONITOR_VERSION', '1.0.0');
define('UPSITE_MONITOR_ENDPOINT', '__UPSITE_ENDPOINT__');
define('UPSITE_MONITOR_DEFAULT_KEY', '__UPSITE_KEY__');

register_activation_hook(__FILE__, 'upsite_monitor_activate');
register_deactivation_hook(__FILE__, 'upsite_monitor_deactivate');
add_action('upsite_monitor_report', 'upsite_monitor_send');
add_action('admin_menu', 'upsite_monitor_menu');

function upsite_monitor_activate() {
	if (!get_option('upsite_monitor_key') && UPSITE_MONITOR_DEFAULT_KEY !== '') {
		update_option('upsite_monitor_key', UPSITE_MONITOR_DEFAULT_KEY);
	}
	if (!wp_next_scheduled('upsite_monitor_report')) {
		wp_schedule_event(time() + 300, 'hourly', 'upsite_monitor_report');
	}
	wp_schedule_single_event(time() + 5, 'upsite_monitor_report');
}

function upsite_monitor_deactivate() {
	wp_clear_scheduled_hook('upsite_monitor_report');
}

function upsite_monitor_last_backup() {
	$updraft = get_option('updraft_last_backup');
	if (is_array($updraft) && !empty($updraft['backup_time'])) {
		return array('at' => gmdate('c', (int) $updraft['backup_time']), 'plugin' => 'UpdraftPlus');
	}
	// Autres outils : add_filter('upsite_monitor_last_backup', fn() => array('at' => ISO8601, 'plugin' => 'Nom'));
	return apply_filters('upsite_monitor_last_backup', array('at' => null, 'plugin' => null));
}

function upsite_monitor_collect() {
	global $wpdb, $wp_version;
	require_once ABSPATH . 'wp-admin/includes/update.php';
	require_once ABSPATH . 'wp-admin/includes/plugin.php';
	wp_version_check();
	wp_update_plugins();
	wp_update_themes();

	$core_update = false;
	$core_latest = $wp_version;
	$core = get_core_updates();
	if (is_array($core)) {
		foreach ($core as $u) {
			if (isset($u->response) && $u->response === 'upgrade') {
				$core_update = true;
				$core_latest = $u->current;
				break;
			}
		}
	}

	$all = get_plugins();
	$plugin_updates = array();
	$pu = get_site_transient('update_plugins');
	if ($pu && !empty($pu->response)) {
		foreach ($pu->response as $file => $data) {
			$plugin_updates[] = array(
				'name' => isset($all[$file]) ? $all[$file]['Name'] : $file,
				'current' => isset($all[$file]) ? $all[$file]['Version'] : '',
				'latest' => isset($data->new_version) ? $data->new_version : '',
			);
		}
	}
	$tu = get_site_transient('update_themes');
	$theme = wp_get_theme();

	$db_size = $wpdb->get_var($wpdb->prepare('SELECT SUM(data_length + index_length) FROM information_schema.TABLES WHERE table_schema = %s', DB_NAME));
	$disk_free = function_exists('disk_free_space') ? @disk_free_space(ABSPATH) : false;
	$admins = get_users(array('role' => 'administrator', 'fields' => 'ID'));
	$backup = upsite_monitor_last_backup();

	$start = microtime(true);
	$resp = wp_remote_get(home_url('/'), array('timeout' => 15));
	$page_load = is_wp_error($resp) ? null : (int) round((microtime(true) - $start) * 1000);

	return array(
		'plugin_version' => UPSITE_MONITOR_VERSION,
		'site_url' => home_url('/'),
		'wp_version' => $wp_version,
		'php_version' => PHP_VERSION,
		'mysql_version' => $wpdb->db_version(),
		'theme_name' => $theme->get('Name'),
		'theme_version' => $theme->get('Version'),
		'https' => strpos(home_url('/'), 'https://') === 0,
		'core_update_available' => $core_update,
		'core_latest_version' => $core_latest,
		'plugin_updates' => $plugin_updates,
		'theme_updates_count' => ($tu && !empty($tu->response)) ? count($tu->response) : 0,
		'active_plugins_count' => count((array) get_option('active_plugins', array())),
		'debug_mode' => defined('WP_DEBUG') && WP_DEBUG,
		'file_edit_disabled' => defined('DISALLOW_FILE_EDIT') && DISALLOW_FILE_EDIT,
		'admin_username_exists' => (bool) get_user_by('login', 'admin'),
		'admin_users_count' => count($admins),
		'last_backup_at' => $backup['at'],
		'backup_plugin' => $backup['plugin'],
		'page_load_ms' => $page_load,
		'db_size_mb' => $db_size ? round($db_size / 1048576, 1) : null,
		'disk_free_mb' => $disk_free ? round($disk_free / 1048576) : null,
		'memory_limit' => defined('WP_MEMORY_LIMIT') ? WP_MEMORY_LIMIT : null,
	);
}

function upsite_monitor_send() {
	$key = get_option('upsite_monitor_key');
	if (!$key) return false;
	$res = wp_remote_post(UPSITE_MONITOR_ENDPOINT, array(
		'timeout' => 20,
		'headers' => array('Content-Type' => 'application/json'),
		'body' => wp_json_encode(array('key' => $key, 'report' => upsite_monitor_collect())),
	));
	$ok = !is_wp_error($res) && wp_remote_retrieve_response_code($res) === 200;
	update_option('upsite_monitor_last', array(
		'time' => time(),
		'ok' => $ok,
		'message' => is_wp_error($res) ? $res->get_error_message() : wp_remote_retrieve_body($res),
	), false);
	return $ok;
}

function upsite_monitor_menu() {
	add_options_page('UpSite Monitor', 'UpSite Monitor', 'manage_options', 'upsite-monitor', 'upsite_monitor_page');
}

function upsite_monitor_page() {
	if (!current_user_can('manage_options')) return;
	$notice = '';
	if (isset($_POST['upsite_monitor_nonce']) && wp_verify_nonce(sanitize_text_field(wp_unslash($_POST['upsite_monitor_nonce'])), 'upsite_monitor_save')) {
		if (isset($_POST['upsite_key'])) {
			update_option('upsite_monitor_key', sanitize_text_field(wp_unslash($_POST['upsite_key'])));
		}
		$notice = upsite_monitor_send() ? 'Remontée envoyée à UpSite.' : 'Échec de la remontée : vérifiez la clé de connexion.';
	}
	$last = get_option('upsite_monitor_last');
	echo '<div class="wrap"><h1>UpSite Monitor</h1>';
	if ($notice) echo '<div class="notice notice-info"><p>' . esc_html($notice) . '</p></div>';
	echo '<p>Ce plugin envoie toutes les heures l’état de santé du site à UpSite (Pump up).</p>';
	echo '<form method="post">';
	wp_nonce_field('upsite_monitor_save', 'upsite_monitor_nonce');
	echo '<table class="form-table"><tr><th><label for="upsite_key">Clé de connexion</label></th><td>';
	echo '<input type="password" id="upsite_key" name="upsite_key" class="regular-text" autocomplete="off" value="' . esc_attr(get_option('upsite_monitor_key', '')) . '" />';
	echo '</td></tr></table>';
	if (is_array($last)) {
		echo '<p>Dernière remontée : ' . esc_html(wp_date('d/m/Y H:i', $last['time'])) . ' (' . ($last['ok'] ? 'succès' : 'échec') . ')</p>';
	}
	submit_button('Enregistrer et envoyer maintenant');
	echo '</form></div>';
}
`;

export function buildPluginPhp(key = '') {
  return PHP.replace('__UPSITE_ENDPOINT__', INGEST_ENDPOINT).replace('__UPSITE_KEY__', key);
}