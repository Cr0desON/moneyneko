<?php
namespace MoneyNeko\Track;

defined( 'ABSPATH' ) || exit;

const API = 'moneyneko-track/v1';
const CATEGORIES = array(
    'required' => 'Обязательные',
    'desired'  => 'Желательные',
    'optional' => 'Необязательные',
);

function can_access( $request ) {
    if ( ! is_user_logged_in() || ! wp_verify_nonce( $request->get_header( 'X-WP-Nonce' ) ?? '', 'wp_rest' ) ) {
        return new \WP_Error( 'mn_track_auth', 'Войдите на сайт и обновите страницу.', array( 'status' => 401 ) );
    }
    if ( access()['level'] < BASIC ) {
        return new \WP_Error( 'mn_track_locked', 'Личный трек пока закрыт.', array( 'status' => 403 ) );
    }
    return true;
}

add_action( 'rest_api_init', function () {
    foreach ( array(
        array( '/visit', 'POST', 'record_visit' ),
        array( '/transfer', 'POST', 'save_transfer' ),
        array( '/opening', 'PUT', 'save_opening' ),
        array( '/goal', 'PUT', 'save_goal' ),
        array( '/plan', 'PUT', 'save_plan' ),
        array( '/review', 'PUT', 'save_review' ),
        array( '/intro', 'POST', 'dismiss_intro' ),
        array( '/transactions', 'GET', 'read_week' ),
        array( '/transactions', 'POST', 'write_transaction' ),
        array( '/transactions/(?P<id>[1-9]\d*)', 'PUT,DELETE', 'write_transaction' ),
    ) as $endpoint ) {
        register_rest_route( API, $endpoint[0], array(
            'methods'             => $endpoint[1],
            'callback'            => static function ( $request ) use ( $endpoint ) {
                $callback = __NAMESPACE__ . '\\' . $endpoint[2];
                if ( in_array( $endpoint[2], array( 'write_transaction', 'save_opening', 'save_transfer', 'save_goal', 'save_plan', 'save_review' ), true ) ) {
                    return wallet_write( $callback, $request );
                }
                return $callback( $request );
            },
            'permission_callback' => __NAMESPACE__ . '\can_access',
        ) );
    }
} );

add_filter( 'rest_post_dispatch', function ( $response, $server, $request ) {
    if ( 0 === strpos( $request->get_route(), '/' . API . '/' ) ) {
        $response->header( 'Cache-Control', 'private, no-store, max-age=0' );
    }
    return $response;
}, 10, 3 );

function record_visit() {
    update_user_meta( get_current_user_id(), '_mn_track_seen_' . access()['course'], '1' );
    return new \WP_REST_Response( null, 204 );
}

function parse_day( $value ) {
    if ( ! is_string( $value ) || ! preg_match( '/^[1-9]\d{3}-\d{2}-\d{2}$/D', $value ) ) {
        return false;
    }
    $day = \DateTimeImmutable::createFromFormat( '!Y-m-d', $value, wp_timezone() );
    return $day && $day->format( 'Y-m-d' ) === $value ? $day : false;
}

function storage_error() {
    return new \WP_Error( 'mn_track_storage', 'Не удалось обработать записи. Попробуйте позже.', array( 'status' => 500 ) );
}

function current_monday() {
    return current_datetime()->setTime( 0, 0 )->modify( 'monday this week' );
}

// Достаточно двух индексированных минимумов, даже если история занимает несколько лет.
function week_window() {
    global $wpdb;
    $user = get_current_user_id();
    $course = access()['course'];
    $first = $wpdb->get_row( $wpdb->prepare(
        "SELECT
            (SELECT MIN(occurred_on) FROM {$wpdb->prefix}mn_track_transactions WHERE user_id = %d AND course_id = %d) AS operation_date,
            (SELECT MIN(week_start) FROM {$wpdb->prefix}mn_track_weeks WHERE user_id = %d AND course_id = %d) AS plan_date,
            (SELECT MIN(occurred_on) FROM {$wpdb->prefix}mn_track_transfers WHERE user_id = %d AND course_id = %d) AS transfer_date",
        $user, $course, $user, $course, $user, $course
    ), ARRAY_A );
    if ( ! $first ) {
        return storage_error();
    }

    $current = current_monday();
    $next = $current->modify( '+7 days' );
    $earliest = min( array_filter( array( $first['operation_date'], $first['plan_date'], $first['transfer_date'], $current->format( 'Y-m-d' ) ) ) );
    return array(
        'first'   => parse_day( $earliest )->modify( 'monday this week' )->format( 'Y-m-d' ),
        'current' => $current->format( 'Y-m-d' ),
        'next'    => $next->format( 'Y-m-d' ),
        'last'    => $next->modify( '+6 days' )->format( 'Y-m-d' ),
        'refresh' => max( 1, current_datetime()->modify( 'tomorrow' )->getTimestamp() - time() ),
    );
}

function read_week( $request ) {
    $day = parse_day( $request->get_param( 'date' ) ?? current_time( 'Y-m-d' ) );
    if ( ! $day ) {
        return new \WP_Error( 'mn_track_date', 'Проверьте дату.', array( 'status' => 400 ) );
    }
    $wallet = wallet_state();
    if ( is_wp_error( $wallet ) ) {
        return $wallet;
    }
    $window = week_window();
    if ( is_wp_error( $window ) ) {
        return $window;
    }
    if ( $day->format( 'Y-m-d' ) > $window['last'] ) {
        return new \WP_Error( 'mn_track_future', 'Можно перейти только до конца следующей недели.', array( 'status' => 400 ) );
    }
    // После удаления самой ранней записи выбранная неделя может исчезнуть из истории.
    $start = $day->format( 'Y-m-d' ) < $window['first'] ? parse_day( $window['first'] ) : $day->modify( 'monday this week' );
    $week = weekly_totals( $start );
    if ( is_wp_error( $week ) ) {
        return $week;
    }
    $goal = current_goal();
    if ( is_wp_error( $goal ) ) {
        return $goal;
    }
    $week['wallet'] = week_wallet( $week, $wallet );
    if ( is_wp_error( $week['wallet'] ) ) {
        return $week['wallet'];
    }
    $week['goal'] = $goal;
    $week['can_seed'] = ! $goal && can_seed_goal();
    $week['intro'] = ! $goal && ! get_user_meta( get_current_user_id(), '_mn_track_intro_' . access()['course'], true );
    $week['today'] = current_time( 'Y-m-d' );
    $week['window'] = $window;
    if ( access()['level'] >= PLANNING ) {
        $week['categories'] = expense_breakdown( $week );
        $schedule = schedule_for( $start, $week );
        if ( is_wp_error( $schedule ) ) {
            return $schedule;
        }
        $week += $schedule;
        if ( isset( $week['application'] ) ) {
            $week['application']['offer'] = weekly_offer( $week['start'], $week['application'], $goal, $week['wallet']['today'] );
        }
    } else {
        foreach ( $week['entries'] as &$entry ) {
            unset( $entry['category'] );
        }
        unset( $entry );
    }
    $latest = wallet_state();
    if ( is_wp_error( $latest ) || $latest['revision'] !== $wallet['revision'] ) {
        return stale_wallet();
    }
    return $week;
}

function expense_breakdown( $week ) {
    $groups = CATEGORIES + array( 'other' => 'Без категории' );
    $totals = array_fill_keys( array_keys( $groups ), 0 );
    foreach ( $week['entries'] as $entry ) {
        if ( 'expense' === $entry['kind'] ) {
            $totals[ $entry['category'] ?: 'other' ] += (int) $entry['amount'];
        }
    }
    $summary = array();
    foreach ( $groups as $key => $label ) {
        $summary[ $key ] = array(
            'label'  => $label,
            'amount' => $totals[ $key ],
            'share'  => $week['expenses'] ? round( 100 * $totals[ $key ] / $week['expenses'], 1 ) : 0,
        );
    }
    return $summary;
}

function weekly_totals( $start ) {
    global $wpdb;
    $end = $start->modify( '+6 days' );
    $rows = $wpdb->get_results( $wpdb->prepare(
        "SELECT id, occurred_on, kind, title, amount, category FROM {$wpdb->prefix}mn_track_transactions
         WHERE user_id = %d AND course_id = %d AND occurred_on BETWEEN %s AND %s
         ORDER BY occurred_on DESC, id DESC",
        get_current_user_id(), access()['course'], $start->format( 'Y-m-d' ), $end->format( 'Y-m-d' )
    ), ARRAY_A );
    if ( $wpdb->last_error ) {
        return storage_error();
    }
    $income = 0;
    $expenses = 0;
    foreach ( $rows as $row ) {
        if ( 'income' === $row['kind'] ) {
            $income += (int) $row['amount'];
        } else {
            $expenses += (int) $row['amount'];
        }
    }
    return array(
        'start'    => $start->format( 'Y-m-d' ),
        'end'      => $end->format( 'Y-m-d' ),
        'entries'  => $rows,
        'income'   => $income,
        'expenses' => $expenses,
        'balance'  => $income - $expenses,
    );
}

function write_transaction( $request ) {
    global $wpdb;
    $table = $wpdb->prefix . 'mn_track_transactions';
    // Владелец и курс определяются сервером, ID записи — только из пути запроса.
    $owner = array( 'user_id' => get_current_user_id(), 'course_id' => access()['course'] );
    $method = $request->get_method();
    if ( 'POST' !== $method ) {
        $id = (int) $request->get_url_params()['id'];
        $where = $owner + array( 'id' => $id );
        $exists = $wpdb->get_var( $wpdb->prepare(
            "SELECT id FROM $table WHERE user_id = %d AND course_id = %d AND id = %d",
            $owner['user_id'], $owner['course_id'], $id
        ) );
        if ( ! $exists ) {
            return new \WP_Error( 'mn_track_missing', 'Запись не найдена.', array( 'status' => 404 ) );
        }
        if ( 'DELETE' === $method ) {
            return false === $wpdb->delete( $table, $where ) ? storage_error() : new \WP_REST_Response( null, 204 );
        }
    }

    $body = $request->get_json_params();
    $title = is_string( $body['title'] ?? null ) ? sanitize_text_field( $body['title'] ) : '';
    $amount = $body['amount'] ?? null;
    $kind = $body['kind'] ?? null;
    $day = parse_day( $body['occurred_on'] ?? null );
    if ( $day && $day > current_monday()->modify( '+13 days' ) ) {
        return new \WP_Error( 'mn_track_future', 'Выбери дату не позднее воскресенья следующей недели.', array( 'status' => 400 ) );
    }
    $category = $body['category'] ?? '';
    if ( '' !== $category && access()['level'] < PLANNING ) {
        return new \WP_Error( 'mn_track_category_locked', 'Сначала пройди тренажёр третьей темы.', array( 'status' => 403 ) );
    }
    if ( ! $day || $day->format( 'Y-m-d' ) < '1000-01-06' || '' === $title || mb_strlen( $title, 'UTF-8' ) > 150
        || ( '' !== $category && ( 'expense' !== $kind || ! is_string( $category ) || ! isset( CATEGORIES[ $category ] ) ) )
        || ! in_array( $kind, array( 'income', 'expense' ), true )
        || ! is_int( $amount ) || $amount <= 0 || $amount > 9007199254740991
        || array_diff( array_keys( $body ), array( 'title', 'amount', 'kind', 'occurred_on', 'category' ) ) ) {
        return new \WP_Error( 'mn_track_fields', 'Проверьте название, дату, вид операции и сумму в копейках.', array( 'status' => 400 ) );
    }
    $data = array(
        'title'       => $title,
        'amount'      => $amount,
        'kind'        => $kind,
        'occurred_on' => $day->format( 'Y-m-d' ),
    );
    if ( 'income' === $kind || ( isset( $body['category'] ) && access()['level'] >= PLANNING ) ) {
        $data['category'] = $category ?: null;
    }
    if ( 'POST' === $method ) {
        if ( ! $wpdb->insert( $table, $owner + $data ) ) {
            return storage_error();
        }
        return new \WP_REST_Response( array( 'id' => $wpdb->insert_id ), 201 );
    }
    return false === $wpdb->update( $table, $data, $where ) ? storage_error() : array( 'id' => $id );
}
