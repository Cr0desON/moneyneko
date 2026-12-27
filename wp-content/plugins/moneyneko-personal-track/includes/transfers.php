<?php
namespace MoneyNeko\Track;

defined( 'ABSPATH' ) || exit;

function transfer_error( $message ) {
    return new \WP_Error( 'mn_track_transfer', $message, array( 'status' => 400 ) );
}

// Предложение относится к неделе применения. Повторный опрос не даёт второй перевод.
function weekly_offer( $start, $application, $goal, $available ) {
    global $wpdb;
    if ( ! $goal || ! $application || ! $application['result'] || $application['changed']
        || ! expense_plan( $application['plan'] ) || $application['comparison']['vs_plan'] < 0
        || $start > current_time( 'Y-m-d' ) ) {
        return 0;
    }
    $limit = min( $available, $goal['target'] - $goal['saved'], $application['comparison']['vs_prior'] );
    if ( $limit <= 0 ) {
        return 0;
    }
    $owner = owner();
    $used = $wpdb->get_var( $wpdb->prepare(
        "SELECT id FROM {$wpdb->prefix}mn_track_transfers WHERE user_id = %d AND course_id = %d AND source_week = %s",
        $owner['user_id'], $owner['course_id'], $start
    ) );
    return $used || $wpdb->last_error ? 0 : $limit;
}

function check_weekly_offer( $source, $goal, $available, $amount ) {
    $day = parse_day( $source );
    if ( ! $day || '1' !== $day->format( 'N' ) || access()['level'] < APPLICATION ) {
        return false;
    }
    $week = weekly_totals( $day );
    if ( is_wp_error( $week ) ) {
        return false;
    }
    $schedule = schedule_for( $day, $week );
    return ! is_wp_error( $schedule )
        && $amount <= weekly_offer( $source, $schedule['application'] ?? null, $goal, $available );
}

// Вызывается внутри wallet_write. Дата, принадлежность цели и лимиты определяются на сервере.
function save_transfer( $request, $state ) {
    global $wpdb;
    $data = $request->get_json_params();
    $kind = $data['kind'] ?? '';
    $amount = $data['amount'] ?? null;
    $key = $data['request_id'] ?? '';
    $id = $data['goal_id'] ?? null;
    $source = $data['source_week'] ?? null;
    if ( ( null !== $source && 'deposit' !== $kind ) || ! is_string( $key ) || ! wp_is_uuid( $key, 4 ) || ! is_int( $id )
        || ! in_array( $kind, array( 'deposit', 'withdraw', 'spend', 'close' ), true )
        || ! is_int( $amount ) || $amount < 0 || ( ! $amount && 'close' !== $kind ) || $amount > MAX_CENTS ) {
        return transfer_error( 'Проверь вид операции и сумму перевода.' );
    }
    $owner = owner();
    $table = $wpdb->prefix . 'mn_track_transfers';
    $previous = $wpdb->get_row( $wpdb->prepare(
        "SELECT goal_id, kind, amount, source_week FROM $table WHERE user_id = %d AND course_id = %d AND request_id = %s",
        $owner['user_id'], $owner['course_id'], $key
    ) );
    if ( $wpdb->last_error ) {
        return storage_error();
    }
    if ( $previous ) {
        return $previous->source_week === $source && (int) $previous->goal_id === $id && $previous->kind === $kind && (int) $previous->amount === $amount
            ? null : stale_wallet();
    }

    $goal = goal_row();
    if ( is_wp_error( $goal ) ) {
        return $goal;
    }
    if ( ! $goal || $goal['id'] !== $id || $state['revision'] !== ( $data['revision'] ?? null ) ) {
        return stale_wallet();
    }
    $day = current_time( 'Y-m-d' );
    $archive = in_array( $kind, array( 'close', 'spend' ), true );
    if ( $archive && ( $amount !== $goal['saved'] || ( 'spend' === $kind && $amount < $goal['target'] ) ) ) {
        return stale_wallet();
    }
    if ( 'deposit' === $kind ) {
        $available = available_on( $day, $state['opening'] );
        if ( is_wp_error( $available ) ) {
            return $available;
        }
        if ( $amount > $available || $amount > $goal['target'] - $goal['saved'] ) {
            return transfer_error( 'Сумма превышает доступный баланс или остаток до цели.' );
        }
        if ( null !== $source && ! check_weekly_offer( $source, $goal, $available, $amount ) ) {
            return stale_wallet();
        }
        $saved = $goal['saved'] + $amount;
    } else {
        if ( $amount > $goal['saved'] ) {
            return transfer_error( 'В копилке недостаточно денег.' );
        }
        $saved = $goal['saved'] - $amount;
    }
    $entry = $owner + array(
        'source_week' => $source,
        'request_id' => $key,
        'goal_id'    => $id,
        'goal_title' => $goal['title'],
        'occurred_on' => $day,
        'kind'       => $kind,
        'amount'     => $amount,
    );
    if ( $archive ) {
        $entry['goal_snapshot'] = wp_json_encode( $goal );
        if ( false === $entry['goal_snapshot'] ) {
            return storage_error();
        }
    }
    if ( ! $wpdb->insert( $table, $entry ) ) {
        return storage_error();
    }
    if ( $archive ) {
        $deleted = $wpdb->delete( $wpdb->prefix . 'mn_track_goals', $owner + array( 'id' => $id ) );
        return $deleted ? new \WP_REST_Response( null, 204 ) : storage_error();
    }
    $ok = $wpdb->update(
        $wpdb->prefix . 'mn_track_goals',
        array( 'saved' => $saved, 'initial_saved' => $goal['initial_saved'] ),
        $owner + array( 'id' => $id )
    );
    return $ok ? new \WP_REST_Response( null, 204 ) : storage_error();
}
