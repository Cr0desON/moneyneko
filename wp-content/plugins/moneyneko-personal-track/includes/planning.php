<?php
namespace MoneyNeko\Track;

defined( 'ABSPATH' ) || exit;

function plan_error( $message, $status = 400 ) {
    return new \WP_Error( 'mn_track_plan', $message, array( 'status' => $status ) );
}

// Строка хранится по понедельнику исходной недели. Следующая неделя может
// одновременно быть неделей применения этого плана и основой нового плана.
function week_record( $start ) {
    global $wpdb;
    $row = $wpdb->get_row( $wpdb->prepare(
        "SELECT id, plan_snapshot, result_snapshot FROM {$wpdb->prefix}mn_track_weeks
         WHERE user_id = %d AND course_id = %d AND week_start = %s",
        get_current_user_id(), access()['course'], $start->format( 'Y-m-d' )
    ), ARRAY_A );
    if ( $wpdb->last_error ) {
        return storage_error();
    }
    if ( ! $row ) {
        return null;
    }
    $row['plan'] = json_decode( $row['plan_snapshot'], true );
    if ( ! is_array( $row['plan'] ) ) {
        return storage_error();
    }
    $row['result'] = $row['result_snapshot'] ? json_decode( $row['result_snapshot'], true ) : null;
    if ( $row['result_snapshot'] && ! is_array( $row['result'] ) ) {
        return storage_error();
    }
    return $row;
}

function schedule_for( $start, $week ) {
    $record = week_record( $start );
    if ( is_wp_error( $record ) ) {
        return $record;
    }
    $schedule = array( 'plan' => $record['plan'] ?? null );
    if ( access()['level'] < APPLICATION ) {
        return $schedule;
    }

    $previous = week_record( $start->modify( '-7 days' ) );
    if ( is_wp_error( $previous ) ) {
        return $previous;
    }
    if ( ! empty( $previous['plan']['started'] ) ) {
        $schedule['application'] = array(
            'plan'       => $previous['plan'],
            'comparison' => compare_week( $previous['plan'], $week ),
            'result'     => $previous['result'],
            'changed'    => $previous['result'] && ( ! $week['entries']
                || $previous['result']['expenses'] !== $week['expenses']
                || ( ! expense_plan( $previous['plan'] ) && $previous['result']['income'] !== $week['income'] ) ),
        );
    }
    return $schedule;
}

function expense_plan( $plan ) {
    return 'expenses' === ( $plan['basis'] ?? 'balance' );
}

function compare_week( $plan, $week ) {
    // Положительное отклонение всегда означает улучшение.
    if ( expense_plan( $plan ) ) {
        return array(
            'basis'    => 'expenses',
            'actual'   => $week['expenses'],
            'vs_plan'  => $plan['target'] - $week['expenses'],
            'vs_prior' => $plan['baseline'] - $week['expenses'],
        );
    }
    return array(
        'actual'   => $week['balance'],
        'vs_plan'  => $week['balance'] - $plan['target'],
        'vs_prior' => $week['balance'] - $plan['baseline'],
    );
}

function plan_source( $body ) {
    $start = parse_day( $body['start'] ?? null );
    if ( ! $start || '1' !== $start->format( 'N' ) ) {
        return plan_error( 'Выбери неделю с понедельника.' );
    }
    if ( $start > current_monday() ) {
        return plan_error( 'План можно составить максимум на следующую неделю.' );
    }
    return $start;
}

// Один процент применяется только к отмеченным желательным расходам.
// Суммы в копейках, округление для каждой операции отдельно.
function calculate_plan( $week, $ids, $percent, $legacy = false ) {
    $items = array();
    $reduction = 0;
    $potential = 0;
    foreach ( $week['entries'] as $entry ) {
        $category = $entry['category'];
        if ( 'expense' !== $entry['kind'] || ! in_array( $category, array( 'optional', 'desired' ), true ) ) {
            continue;
        }
        $amount = (int) $entry['amount'];
        $cut = 'optional' === $category ? $amount : intdiv( $amount * $percent + 50, 100 );
        $potential += $cut;
        $id = (int) $entry['id'];
        if ( in_array( $id, $ids, true ) ) {
            $items[] = array( 'id' => $id, 'title' => $entry['title'], 'amount' => $amount, 'cut' => $cut, 'category' => $category );
            $reduction += $cut;
        }
    }
    if ( count( $ids ) !== count( $items ) ) {
        return plan_error( 'Список расходов изменился. Обнови страницу и проверь выбранные записи.', 409 );
    }
    return array(
        'revision'  => wp_generate_uuid4(),
        'start'     => $week['start'],
        'percent'   => $percent,
        'items'     => $items,
        'potential' => $potential,
        'reduction' => $reduction,
        'basis'     => $legacy ? 'balance' : 'expenses',
        'baseline'  => $legacy ? $week['balance'] : $week['expenses'],
        'target'    => $legacy ? $week['balance'] + $reduction : $week['expenses'] - $reduction,
    );
}

function save_plan( $request ) {
    global $wpdb;
    if ( access()['level'] < PLANNING ) {
        return plan_error( 'Сначала пройди тренажёр третьей темы.', 403 );
    }
    $body = $request->get_json_params();
    $start = plan_source( $body );
    if ( is_wp_error( $start ) ) {
        return $start;
    }
    $ids = $body['ids'] ?? null;
    $percent = $body['percent'] ?? null;
    $launch = $body['launch'] ?? false;
    if ( $launch && access()['level'] < APPLICATION ) {
        return plan_error( 'Сначала сдай тест первого модуля.', 403 );
    }
    if ( ! is_bool( $launch ) || ! is_int( $percent ) || $percent < 0 || $percent > 50 || ! is_array( $ids )
        || array_diff( array_keys( $body ), array( 'start', 'ids', 'percent', 'revision', 'launch', 'target' ) ) ) {
        return plan_error( 'Выбери расходы и укажи сокращение от 0 до 50%.' );
    }
    $record = week_record( $start );
    if ( is_wp_error( $record ) ) {
        return $record;
    }
    if ( ! empty( $record['plan']['started'] ) ) {
        return plan_error( 'Неделя применения уже началась. Открой её на странице трека.', 409 );
    }
    if ( ( $record['plan']['revision'] ?? null ) !== ( $body['revision'] ?? null ) ) {
        return plan_error( 'План уже изменён. Обнови страницу.', 409 );
    }
    $week = weekly_totals( $start );
    if ( is_wp_error( $week ) ) {
        return $week;
    }
    // Старые черновики тоже сохраняют исходную единицу сравнения.
    $legacy = $record && ! expense_plan( $record['plan'] );
    $plan = calculate_plan( $week, $ids, $percent, $legacy );
    if ( is_wp_error( $plan ) ) {
        return $plan;
    }
    // При старте сохраняем исходную и плановую суммы независимо от будущих правок.
    if ( $launch && ! $plan['reduction'] ) {
        return plan_error( 'Выбери хотя бы одно изменение бюджета.' );
    }
    if ( $launch && ( $body['target'] ?? null ) !== $plan['target'] ) {
        return plan_error( 'Плановая сумма изменилась. Обнови страницу и проверь план.', 409 );
    }
    $plan['started'] = $launch;
    $table = $wpdb->prefix . 'mn_track_weeks';
    $owner = array( 'user_id' => get_current_user_id(), 'course_id' => access()['course'], 'week_start' => $plan['start'] );
    $data = array( 'plan_snapshot' => wp_json_encode( $plan ) );
    if ( $record ) {
        $where = $owner + array( 'id' => $record['id'], 'plan_snapshot' => $record['plan_snapshot'] );
        $ok = $wpdb->update( $table, $data, $where );
    } else {
        $ok = $wpdb->insert( $table, $owner + $data );
    }
    if ( false === $ok ) {
        return storage_error();
    }
    return $ok ? new \WP_REST_Response( null, 204 ) : plan_error( 'План уже изменён. Обнови страницу.', 409 );
}
