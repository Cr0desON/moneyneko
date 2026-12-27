<?php
namespace MoneyNeko\Track;

defined( 'ABSPATH' ) || exit;

const MAX_CENTS = 9007199254740991;

function owner() {
    return array( 'user_id' => get_current_user_id(), 'course_id' => access()['course'] );
}

function wallet_state() {
    global $wpdb;
    $owner = owner();
    $row = $wpdb->get_row( $wpdb->prepare(
        "SELECT opening, revision FROM {$wpdb->prefix}mn_track_balances WHERE user_id = %d AND course_id = %d",
        $owner['user_id'], $owner['course_id']
    ), ARRAY_A );
    if ( $wpdb->last_error ) {
        return storage_error();
    }
    return array(
        'opening'  => isset( $row['opening'] ) ? (int) $row['opening'] : null,
        'revision' => (int) ( $row['revision'] ?? 0 ),
    );
}

// Все записи, влияющие на доступные средства, синхронизируются по владельцу и курсу.
function wallet_write( $callback, $request ) {
    global $wpdb;
    $owner = owner();
    $table = $wpdb->prefix . 'mn_track_balances';
    if ( false === $wpdb->query( 'START TRANSACTION' ) ) {
        return storage_error();
    }
    $committed = false;
    try {
        // INSERT ... ON DUPLICATE KEY UPDATE удерживает блокировку строки до COMMIT.
        if ( false === $wpdb->query( $wpdb->prepare(
            "INSERT INTO $table (user_id, course_id) VALUES (%d,%d) ON DUPLICATE KEY UPDATE revision = revision",
            $owner['user_id'], $owner['course_id']
        ) ) ) {
            return storage_error();
        }
        $state = wallet_state();
        if ( is_wp_error( $state ) ) {
            return $state;
        }
        $response = $callback( $request, $state );
        // Повтор запроса с тем же ключом не меняет ни баланс, ни ревизию.
        if ( null === $response ) {
            return new \WP_REST_Response( null, 204 );
        }
        if ( is_wp_error( $response ) ) {
            return $response;
        }
        // Не позволяем переполнению сделать журнал недоступным при следующем чтении.
        $updated = wallet_state();
        if ( is_wp_error( $updated ) || is_wp_error( available_on( current_monday()->modify( '+13 days' )->format( 'Y-m-d' ), $updated['opening'] ) )
            || is_wp_error( available_on( current_time( 'Y-m-d' ), $updated['opening'] ) ) ) {
            return storage_error();
        }
        if ( ! $wpdb->update( $table, array( 'revision' => $state['revision'] + 1 ), $owner + array( 'revision' => $state['revision'] ) )
            || false === $wpdb->query( 'COMMIT' ) ) {
            return storage_error();
        }
        $committed = true;
        return $response;
    } catch ( \Throwable $exception ) {
        return storage_error();
    } finally {
        if ( ! $committed ) {
            $wpdb->query( 'ROLLBACK' );
        }
    }
}

function stale_wallet() {
    return new \WP_Error( 'mn_track_conflict', 'Данные изменились. Обнови страницу и проверь суммы.', array( 'status' => 409 ) );
}

function save_opening( $request, $state ) {
    global $wpdb;
    $data = $request->get_json_params();
    $amount = $data['amount'] ?? null;
    if ( ! is_int( $amount ) || $amount < 0 || $amount > MAX_CENTS ) {
        return new \WP_Error( 'mn_track_opening', 'Проверь сумму начального баланса.', array( 'status' => 400 ) );
    }
    if ( $state['revision'] !== ( $data['revision'] ?? null ) ) {
        return stale_wallet();
    }
    $ok = $wpdb->update( $wpdb->prefix . 'mn_track_balances', array( 'opening' => $amount ), owner() );
    return false === $ok ? storage_error() : new \WP_REST_Response( null, 204 );
}

// Расчёт на дату, без цепочки сохранённых остатков. Правки прошлых дней
// сразу отражаются на следующих неделях. Покупка из копилки не списывается повторно.
function available_on( $day, $opening ) {
    global $wpdb;
    $owner = owner();
    $args = array( $owner['user_id'], $owner['course_id'], $day );
    $sum = $wpdb->get_var( $wpdb->prepare(
        "SELECT
            COALESCE((SELECT SUM(CASE kind WHEN 'income' THEN amount ELSE -CAST(amount AS SIGNED) END)
                FROM {$wpdb->prefix}mn_track_transactions
                WHERE user_id = %d AND course_id = %d AND occurred_on <= %s), 0)
          + COALESCE((SELECT SUM(CASE kind WHEN 'deposit' THEN -CAST(amount AS SIGNED)
                    WHEN 'withdraw' THEN amount WHEN 'close' THEN amount ELSE 0 END)
                FROM {$wpdb->prefix}mn_track_transfers
                WHERE user_id = %d AND course_id = %d AND occurred_on <= %s), 0)",
        array_merge( $args, $args )
    ) );
    if ( null === $sum || $wpdb->last_error || abs( (int) $sum + (int) $opening ) > MAX_CENTS ) {
        return storage_error();
    }
    return (int) $sum + (int) $opening;
}

function week_wallet( $week, $state ) {
    global $wpdb;
    $owner = owner();
    $today = current_time( 'Y-m-d' );
    $before = parse_day( $week['start'] )->modify( '-1 day' )->format( 'Y-m-d' );
    $state['request_id'] = wp_generate_uuid4();
    $state['before'] = available_on( $before, $state['opening'] );
    $state['today'] = available_on( $today, $state['opening'] );
    if ( is_wp_error( $state['before'] ) || is_wp_error( $state['today'] ) ) {
        return storage_error();
    }
    $state['history'] = $wpdb->get_results( $wpdb->prepare(
        "SELECT goal_title, kind, occurred_on, amount FROM {$wpdb->prefix}mn_track_transfers
         WHERE user_id = %d AND course_id = %d AND occurred_on BETWEEN %s AND %s
         ORDER BY occurred_on DESC, id DESC",
        $owner['user_id'], $owner['course_id'], $week['start'], $week['end']
    ), ARRAY_A );
    if ( $wpdb->last_error ) {
        return storage_error();
    }
    $state['deposits'] = 0;
    $state['refunds'] = 0;
    foreach ( $state['history'] as $transfer ) {
        if ( 'deposit' === $transfer['kind'] ) {
            $state['deposits'] += (int) $transfer['amount'];
        } elseif ( in_array( $transfer['kind'], array( 'withdraw', 'close' ), true ) ) {
            $state['refunds'] += (int) $transfer['amount'];
        }
    }
    $state['end'] = $state['before'] + $week['balance'] - $state['deposits'] + $state['refunds'];
    return $state;
}
