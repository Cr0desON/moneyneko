<?php
namespace MoneyNeko\Track;

defined( 'ABSPATH' ) || exit;

function dismiss_intro() {
    update_user_meta( get_current_user_id(), '_mn_track_intro_' . access()['course'], '1' );
    return new \WP_REST_Response( null, 204 );
}

function save_goal( $request ) {
    global $wpdb;
    $data = $request->get_json_params();
    $title = is_string( $data['title'] ?? null ) ? sanitize_text_field( $data['title'] ) : '';
    $target = $data['target'] ?? null;
    $saved = $data['saved'] ?? 0;
    $deadline = parse_day( $data['deadline'] ?? null );
    if ( ! $deadline || '' === $title || mb_strlen( $title, 'UTF-8' ) > 150
        || ! is_int( $target ) || $target <= 0 || $target > 9007199254740991
        || ! is_int( $saved ) || $saved < 0 || $saved > 9007199254740991
        || array_diff( array_keys( $data ), array( 'title', 'target', 'saved', 'deadline' ) ) ) {
        return new \WP_Error( 'mn_track_goal', 'Проверь название, дату и суммы цели.', array( 'status' => 400 ) );
    }
    // Уникальная пара пользователь + курс. Обновление накоплений не создаёт расход.
    $result = $wpdb->query( $wpdb->prepare(
        "INSERT INTO {$wpdb->prefix}mn_track_goals (user_id, course_id, title, target, saved, deadline)
         VALUES (%d, %d, %s, %d, %d, %s)
         ON DUPLICATE KEY UPDATE title = VALUES(title), target = VALUES(target),
                                 saved = VALUES(saved), deadline = VALUES(deadline)",
        get_current_user_id(), access()['course'], $title, $target, $saved, $deadline->format( 'Y-m-d' )
    ) );
    return false === $result ? storage_error() : new \WP_REST_Response( null, 204 );
}

function current_goal() {
    global $wpdb;
    $owner  = get_current_user_id();
    $course = access()['course'];
    $goal = $wpdb->get_row( $wpdb->prepare(
        "SELECT title, target, saved, deadline FROM {$wpdb->prefix}mn_track_goals
         WHERE user_id = %d AND course_id = %d",
        $owner, $course
    ), ARRAY_A );
    if ( $wpdb->last_error ) {
        return storage_error();
    }
    if ( ! $goal ) {
        return null;
    }
    $goal['target'] = (int) $goal['target'];
    $goal['saved'] = (int) $goal['saved'];
    $remaining = max( 0, $goal['target'] - $goal['saved'] );
    $goal['percent'] = intdiv( 100 * min( $goal['saved'], $goal['target'] ), $goal['target'] );
    if ( ! $remaining ) {
        $goal['forecast'] = array( 'status' => 'reached' );
        return $goal;
    }

    // Прогноз относится к сегодняшней цели, даже при просмотре архивной недели.
    $today = current_datetime();
    $month = $today->format( 'Y-m-01' );
    $monday = $today->modify( 'monday this week' );
    $start = $monday->modify( '-4 weeks' )->format( 'Y-m-d' );
    $days = $wpdb->get_results( $wpdb->prepare(
        "SELECT occurred_on, SUM(CASE WHEN kind = 'income' THEN amount ELSE -CAST(amount AS SIGNED) END) AS balance
         FROM {$wpdb->prefix}mn_track_transactions
         WHERE user_id = %d AND course_id = %d AND occurred_on BETWEEN %s AND %s
         GROUP BY occurred_on",
        $owner, $course, min( $start, $month ), $today->format( 'Y-m-d' )
    ) );
    if ( $wpdb->last_error ) {
        return storage_error();
    }

    $monthly = null;
    $weeks = array();
    foreach ( $days as $day ) {
        if ( $day->occurred_on >= $month ) {
            $monthly = ( $monthly ?? 0 ) + (int) $day->balance;
        }
        if ( $day->occurred_on >= $start && $day->occurred_on < $monday->format( 'Y-m-d' ) ) {
            $key = parse_day( $day->occurred_on )->modify( 'monday this week' )->format( 'Y-m-d' );
            $weeks[ $key ] = ( $weeks[ $key ] ?? 0 ) + (int) $day->balance;
        }
    }
    $goal['forecast'] = forecast( $remaining, $monthly, $weeks );
    return $goal;
}

// Пропущенную неделю не считаем неделей с нулевым остатком.
function forecast( $remaining, $monthly, $weeks ) {
    $use_weeks = count( $weeks ) === 4;
    $balance = $use_weeks ? array_sum( $weeks ) / 4 : $monthly;
    $estimate = array( 'source' => $use_weeks ? 'weeks' : 'month' );
    if ( null === $balance || $balance <= 0 ) {
        $estimate['status'] = null === $balance ? 'empty' : 'shortfall';
        return $estimate;
    }
    $monthly_weeks = $monthly > 0 ? (int) ceil( $remaining / $monthly * 365.25 / 12 / 7 ) : null;
    $estimate['status'] = 'estimated';
    $estimate['weeks'] = $use_weeks ? (int) ceil( $remaining / $balance ) : $monthly_weeks;
    if ( $use_weeks && $monthly_weeks ) {
        $estimate['change'] = $estimate['weeks'] - $monthly_weeks;
    }
    return $estimate;
}
