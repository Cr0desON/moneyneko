<?php
namespace MoneyNeko\Track;

defined( 'ABSPATH' ) || exit;

const SCHEMA_VERSION = 2;

function schema_ready() {
    return SCHEMA_VERSION === (int) get_option( 'mn_track_schema_version' );
}

function install_schema() {
    global $wpdb;
    require_once ABSPATH . 'wp-admin/includes/upgrade.php';

    $prefix = $wpdb->prefix . 'mn_track_';
    $charset = $wpdb->get_charset_collate();
    // Все суммы в копейках. Дата операции и начало недели — календарные даты сайта.
    $tables = array(
        'transactions' => "id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
            user_id bigint(20) unsigned NOT NULL,
            course_id bigint(20) unsigned NOT NULL,
            occurred_on date NOT NULL,
            kind varchar(10) NOT NULL,
            title varchar(150) NOT NULL,
            amount bigint(20) unsigned NOT NULL,
            category varchar(24) DEFAULT NULL,
            PRIMARY KEY  (id),
            KEY owner_date (user_id,course_id,occurred_on,id)",
        'goals' => "id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
            user_id bigint(20) unsigned NOT NULL,
            course_id bigint(20) unsigned NOT NULL,
            title varchar(150) NOT NULL,
            target bigint(20) unsigned NOT NULL,
            saved bigint(20) unsigned NOT NULL DEFAULT 0,
            deadline date NOT NULL,
            initial_saved bigint(20) unsigned DEFAULT NULL,
            monthly_income bigint(20) unsigned DEFAULT NULL,
            monthly_expenses bigint(20) unsigned DEFAULT NULL,
            PRIMARY KEY  (id),
            UNIQUE KEY owner_goal (user_id,course_id)",
        'weeks' => "id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
            user_id bigint(20) unsigned NOT NULL,
            course_id bigint(20) unsigned NOT NULL,
            week_start date NOT NULL,
            plan_snapshot longtext,
            result_snapshot longtext,
            PRIMARY KEY  (id),
            UNIQUE KEY owner_week (user_id,course_id,week_start)",
        'balances' => "id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
            user_id bigint(20) unsigned NOT NULL,
            course_id bigint(20) unsigned NOT NULL,
            opening bigint(20) unsigned DEFAULT NULL,
            revision bigint(20) unsigned NOT NULL DEFAULT 0,
            PRIMARY KEY  (id),
            UNIQUE KEY owner_balance (user_id,course_id)",
        'transfers' => "id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
            user_id bigint(20) unsigned NOT NULL,
            course_id bigint(20) unsigned NOT NULL,
            goal_id bigint(20) unsigned NOT NULL,
            goal_title varchar(150) NOT NULL,
            occurred_on date NOT NULL,
            kind varchar(12) NOT NULL,
            amount bigint(20) unsigned NOT NULL,
            request_id char(36) NOT NULL,
            source_week date DEFAULT NULL,
            goal_snapshot longtext,
            PRIMARY KEY  (id),
            KEY owner_history (user_id,course_id,occurred_on,id),
            UNIQUE KEY transfer_request (user_id,course_id,request_id),
            UNIQUE KEY weekly_offer (user_id,course_id,source_week)",
    );

    foreach ( $tables as $suffix => $fields ) {
        $table = $prefix . $suffix;
        dbDelta( "CREATE TABLE $table (\n$fields\n) ENGINE=InnoDB $charset;" );
        // dbDelta возвращает перечень действий даже при ошибке запроса.
        preg_match_all( '/^\s*([a-z_]+) /m', $fields, $columns );
        $actual = $wpdb->get_col( "SHOW COLUMNS FROM $table" );
        if ( array_diff( $columns[1], $actual ) ) {
            return false;
        }
        // Не включаем переводы при неполной миграции или без транзакций.
        $engine = $wpdb->get_var( $wpdb->prepare(
            'SELECT ENGINE FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = %s', $table
        ) );
        if ( 'InnoDB' !== $engine ) {
            return false;
        }
        $indexes = array();
        foreach ( $wpdb->get_results( "SHOW INDEX FROM $table" ) as $index ) {
            $indexes[ $index->Key_name ][] = $index->Column_name;
            if ( $index->Non_unique && in_array( $index->Key_name, array( 'owner_balance', 'owner_goal', 'owner_week', 'weekly_offer', 'transfer_request' ), true ) ) {
                return false;
            }
        }
        preg_match_all( '/KEY (\w+) \(([^)]+)\)/', $fields, $keys, PREG_SET_ORDER );
        foreach ( $keys as $key ) {
            if ( ( $indexes[ $key[1] ] ?? null ) !== explode( ',', $key[2] ) ) {
                return false;
            }
        }
        if ( ! isset( $indexes['PRIMARY'] ) ) {
            return false;
        }
    }
    update_option( 'mn_track_schema_version', SCHEMA_VERSION );
    return schema_ready();
}

function maybe_upgrade() {
    if ( (int) get_option( 'mn_track_schema_version' ) < SCHEMA_VERSION && ! install_schema() ) {
        add_action( 'admin_notices', function () {
            if ( current_user_can( 'manage_options' ) ) {
                echo '<div class="notice notice-error"><p>Личный трек. Проверьте права на обновление таблиц, их индексы и поддержку InnoDB.</p></div>';
            }
        } );
    }
}

function activate() {
    if ( ! schema_ready() && ! install_schema() ) {
        wp_die( 'Не удалось подготовить таблицы личного трека.' );
    }
    if ( page_id() ) {
        return;
    }
    // Не перезаписываем существующую страницу с тем же адресом.
    $page = get_page_by_path( 'personal-track' );
    if ( $page && 'publish' === $page->post_status && has_shortcode( $page->post_content, 'mn_personal_track' ) ) {
        $id = $page->ID;
    } else {
        $id = wp_insert_post( array(
            'post_type'      => 'page',
            'post_status'    => 'publish',
            'post_name'      => 'personal-track',
            'post_title'     => 'Личный трек',
            'post_content'   => '[mn_personal_track]',
            'comment_status' => 'closed',
            'ping_status'    => 'closed',
        ), true );
    }
    if ( is_wp_error( $id ) || ! $id ) {
        wp_die( 'Не удалось создать страницу личного трека.' );
    }
    update_option( 'mn_track_page_id', $id );
}
