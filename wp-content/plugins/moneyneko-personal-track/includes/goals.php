<?php
namespace MoneyNeko\Track;

defined( 'ABSPATH' ) || exit;

function dismiss_intro() {
    update_user_meta( get_current_user_id(), '_mn_track_intro_' . access()['course'], '1' );
    return new \WP_REST_Response( null, 204 );
}

// Внешние накопления вводятся один раз. После закрытия новой цели
// повторное зачисление тех же средств через поле начальной суммы исключено.
function can_seed_goal() {
    global $wpdb;
    $owner = owner();
    $previous = $wpdb->get_var( $wpdb->prepare(
        "SELECT id FROM {$wpdb->prefix}mn_track_transfers WHERE user_id = %d AND course_id = %d LIMIT 1",
        $owner['user_id'], $owner['course_id']
    ) );
    return ! $previous && ! $wpdb->last_error;
}

function save_goal( $request, $state ) {
    global $wpdb;
    $data = $request->get_json_params();
    $title = is_string( $data['title'] ?? null ) ? sanitize_text_field( $data['title'] ) : '';
    $target = $data['target'] ?? null;
    $goal = goal_row();
    if ( is_wp_error( $goal ) ) {
        return $goal;
    }
    if ( $state['revision'] !== ( $data['revision'] ?? null ) || (int) ( $goal['id'] ?? 0 ) !== ( $data['id'] ?? 0 ) ) {
        return stale_wallet();
    }
    $saved = $goal ? (int) $goal['saved'] : ( $data['saved'] ?? 0 );
    if ( ! $goal && $saved && ! can_seed_goal() ) {
        return stale_wallet();
    }
    $deadline = parse_day( $data['deadline'] ?? null );
    if ( ! $deadline || '' === $title || mb_strlen( $title, 'UTF-8' ) > 150
        || ! is_int( $target ) || $target <= 0 || $target > 9007199254740991
        || ! is_int( $saved ) || $saved < 0 || $saved > 9007199254740991
        || $saved > $target || ( $goal && isset( $data['saved'] ) )
        || array_diff( array_keys( $data ), array( 'title', 'target', 'saved', 'deadline', 'revision', 'id' ) ) ) {
        return new \WP_Error( 'mn_track_goal', 'Проверь название, дату и суммы цели.', array( 'status' => 400 ) );
    }
    $fields = compact( 'title', 'target' ) + array( 'deadline' => $deadline->format( 'Y-m-d' ) );
    $table = $wpdb->prefix . 'mn_track_goals';
    if ( $goal ) {
        $result = $wpdb->update( $table, $fields, owner() + array( 'id' => $goal['id'] ) );
    } else {
        $result = $wpdb->insert( $table, owner() + $fields + array( 'saved' => $saved, 'initial_saved' => $saved ) );
    }
    return false === $result ? storage_error() : new \WP_REST_Response( null, 204 );
}

function goal_row() {
    global $wpdb;
    $owner  = get_current_user_id();
    $course = access()['course'];
    $goal = $wpdb->get_row( $wpdb->prepare(
        "SELECT id, title, target, saved, initial_saved, deadline FROM {$wpdb->prefix}mn_track_goals
         WHERE user_id = %d AND course_id = %d",
        $owner, $course
    ), ARRAY_A );
    if ( $wpdb->last_error ) {
        return storage_error();
    }
    if ( ! $goal ) {
        return null;
    }
    $goal['id'] = (int) $goal['id'];
    // До версии 2 сумма уже была отложена отдельно. Не списываем её повторно.
    $goal['initial_saved'] = (int) ( $goal['initial_saved'] ?? $goal['saved'] );
    $goal['target'] = (int) $goal['target'];
    $goal['saved'] = (int) $goal['saved'];
    return $goal;
}

function current_goal() {
    global $wpdb;
    $goal = goal_row();
    if ( ! $goal || is_wp_error( $goal ) ) {
        return $goal;
    }
    $owner = get_current_user_id();
    $course = access()['course'];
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

    // Только реальные доходы и расходы. Начальный баланс и переводы уже
    // учтены в доступных деньгах и накоплениях, в темп их не добавляем.
    $monthly = null;
    $month_days = 0;
    $weeks = array();
    foreach ( $days as $day ) {
        if ( $day->occurred_on >= $month ) {
            ++$month_days;
            $monthly = ( $monthly ?? 0 ) + (int) $day->balance;
        }
        if ( $day->occurred_on >= $start && $day->occurred_on < $monday->format( 'Y-m-d' ) ) {
            $key = parse_day( $day->occurred_on )->modify( 'monday this week' )->format( 'Y-m-d' );
            $weeks[ $key ] = ( $weeks[ $key ] ?? 0 ) + (int) $day->balance;
        }
    }
    // Один день поступлений ещё ничего не говорит о расходах за месяц.
    $goal['forecast'] = forecast( $remaining, $month_days >= 2 ? $monthly : null, $weeks );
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
