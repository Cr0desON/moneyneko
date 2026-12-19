<?php
/**
 * Plugin Name: MoneyNeko — Личный трек
 * Description: Личный финансовый трек студента с доступом по прогрессу Tutor LMS.
 * Version: 1.0.0
 * Requires PHP: 7.4
 */

namespace MoneyNeko\Track;

defined( 'ABSPATH' ) || exit;

require_once __DIR__ . '/includes/install.php';
require_once __DIR__ . '/includes/access.php';
require_once __DIR__ . '/includes/rest.php';
if ( is_admin() ) {
    require_once __DIR__ . '/includes/settings.php';
}

register_activation_hook( __FILE__, __NAMESPACE__ . '\activate' );
add_action( 'plugins_loaded', __NAMESPACE__ . '\maybe_upgrade' );

function page_id() {
    $id = (int) get_option( 'mn_track_page_id' );
    $page = $id ? get_post( $id ) : null;
    if ( ! $page || 'page' !== $page->post_type || 'publish' !== $page->post_status
        || ! has_shortcode( $page->post_content, 'mn_personal_track' ) ) {
        return 0;
    }
    return $id;
}

function is_track_page() {
    $id = page_id();
    return $id && is_page( $id );
}

add_action( 'template_redirect', function () {
    if ( ! is_track_page() ) {
        return;
    }
    nocache_headers();
    if ( ! is_user_logged_in() ) {
        wp_safe_redirect( wp_login_url( get_permalink( page_id() ) ) );
        exit;
    }
}, 0 );

add_shortcode( 'mn_personal_track', function () {
    if ( ! is_user_logged_in() || ! is_track_page() || ! in_the_loop() || ! is_main_query() ) {
        return '';
    }
    return '<p>Личный трек</p>';
} );
