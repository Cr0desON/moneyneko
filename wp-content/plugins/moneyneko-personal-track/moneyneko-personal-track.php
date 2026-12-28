<?php
/**
 * Plugin Name: MoneyNeko — Личный трек
 * Description: Личный финансовый трек студента с доступом по прогрессу Tutor LMS.
 * Version: 2.0.0
 * Requires PHP: 7.4
 */

namespace MoneyNeko\Track;

defined( 'ABSPATH' ) || exit;

require_once __DIR__ . '/includes/install.php';
require_once __DIR__ . '/includes/access.php';
require_once __DIR__ . '/includes/rest.php';
require_once __DIR__ . '/includes/balance.php';
require_once __DIR__ . '/includes/transfers.php';
require_once __DIR__ . '/includes/goals.php';
require_once __DIR__ . '/includes/planning.php';
require_once __DIR__ . '/includes/review.php';
require_once __DIR__ . '/includes/notifications.php';
require_once __DIR__ . '/includes/onesignal.php';
require_once __DIR__ . '/includes/reminder-schedule.php';
if ( is_admin() ) {
    require_once __DIR__ . '/includes/settings.php';
}

register_activation_hook( __FILE__, __NAMESPACE__ . '\activate' );
register_deactivation_hook( __FILE__, __NAMESPACE__ . '\clear_reminders' );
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

function navigation() {
    $id = page_id();
    if ( ! $id || ! is_user_logged_in() ) {
        return null;
    }
    $state = access();
    return array(
        'url'    => get_permalink( $id ),
        'locked' => LOCKED === $state['level'],
        'new'    => $state['level'] >= BASIC && ! get_user_meta( get_current_user_id(), '_mn_track_seen_' . $state['course'], true ),
    );
}

add_action( 'wp_enqueue_scripts', function () {
    if ( ! is_track_page() || ! is_user_logged_in() ) {
        return;
    }
    wp_enqueue_style( 'mn-personal-track', plugins_url( 'assets/track.css', __FILE__ ), array(), filemtime( __DIR__ . '/assets/track.css' ) );
    $link = navigation();
    if ( $link && ! $link['locked'] ) {
        wp_enqueue_style( 'mn-journal', plugins_url( 'assets/journal.css', __FILE__ ), array( 'mn-personal-track' ), filemtime( __DIR__ . '/assets/journal.css' ) );
        wp_enqueue_script( 'mn-periods', plugins_url( 'assets/periods.js', __FILE__ ), array(), filemtime( __DIR__ . '/assets/periods.js' ), true );
        wp_enqueue_script( 'mn-savings', plugins_url( 'assets/savings.js', __FILE__ ), array(), filemtime( __DIR__ . '/assets/savings.js' ), true );
        $deps = array( 'mn-periods', 'mn-savings' );
        if ( access()['level'] >= PLANNING ) {
            wp_enqueue_script( 'mn-planning', plugins_url( 'assets/planning.js', __FILE__ ), array(), filemtime( __DIR__ . '/assets/planning.js' ), true );
            wp_enqueue_style( 'mn-planning', plugins_url( 'assets/planning.css', __FILE__ ), array( 'mn-journal' ), filemtime( __DIR__ . '/assets/planning.css' ) );
            $deps[] = 'mn-planning';
        }
        wp_enqueue_script( 'mn-journal', plugins_url( 'assets/journal.js', __FILE__ ), $deps, filemtime( __DIR__ . '/assets/journal.js' ), true );
        wp_localize_script( 'mn-journal', 'mnJournal', array(
            'entries' => rest_url( API . '/transactions' ),
            'transfer' => rest_url( API . '/transfer' ),
            'opening' => rest_url( API . '/opening' ),
            'goal'    => rest_url( API . '/goal' ),
            'plan'    => rest_url( API . '/plan' ),
            'review'  => rest_url( API . '/review' ),
            'intro'   => rest_url( API . '/intro' ),
            'nonce'   => wp_create_nonce( 'wp_rest' ),
        ) );
    }
    if ( ! empty( $link['new'] ) ) {
        wp_enqueue_script( 'mn-track-visit', plugins_url( 'assets/visit.js', __FILE__ ), array(), filemtime( __DIR__ . '/assets/visit.js' ), true );
        wp_localize_script( 'mn-track-visit', 'mnTrackVisit', array(
            'url'   => rest_url( API . '/visit' ),
            'nonce' => wp_create_nonce( 'wp_rest' ),
        ) );
    }
} );

add_shortcode( 'mn_personal_track', function () {
    if ( ! is_user_logged_in() || ! is_track_page() || ! in_the_loop() || ! is_main_query() ) {
        return '';
    }
    if ( ! function_exists( 'moneyneko_render_app_page' ) ) {
        return '<p>Личный трек временно недоступен.</p>';
    }
    return moneyneko_render_app_page( 'track', 'personal-track.php' );
} );

add_action( 'mn_render_personal_track', function () {
    if ( is_track_page() && is_user_logged_in() ) {
        $state = access();
        if ( LOCKED === $state['level'] ) {
            include __DIR__ . '/templates/track.php';
        } else {
            include __DIR__ . '/templates/journal.php';
        }
    }
} );
