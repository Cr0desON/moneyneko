<?php
namespace MoneyNeko\Track;

defined( 'ABSPATH' ) || exit;

const REASONS = array(
    'unexpected' => 'Появились непредвиденные расходы',
    'income'     => 'Доход оказался меньше',
    'strict'     => 'План оказался слишком строгим',
    'forgot'     => 'Не всегда получалось записывать траты',
    'other'      => 'Другая причина',
);

function next_task( $comparison, $answers ) {
    if ( $answers['followed'] && $comparison['vs_prior'] > 0 && $comparison['vs_plan'] >= 0 ) {
        if ( 'expenses' === ( $comparison['basis'] ?? '' ) ) {
            return 'Расходы уложились в план. Попробуй применить удачное решение в бюджете на месяц.';
        }
        return 'Остаток вырос, и план выполнен. Перенеси удачное решение в бюджет на месяц.';
    }

    $tips = array(
        'unexpected' => 'Оставь небольшой запас на непредвиденные расходы.',
        'income'     => 'Ориентируйся только на те доходы, в которых уверен.',
        'strict'     => 'Выбери одну желательную трату и попробуй уменьшить её совсем немного.',
        'forgot'     => 'Попробуй записывать расходы в одно и то же время, например после ужина.',
        'other'      => 'Учти указанную причину и выбери одну трату, которую будет проще сократить.',
    );
    $tip = $tips[ $answers['reason'] ] ?? 'Сравни поступления и траты за две недели и выбери одну небольшую экономию.';
    return 'Повтори неделю с одним небольшим изменением. ' . $tip;
}

function save_review( $request ) {
    global $wpdb;
    if ( access()['level'] < APPLICATION ) {
        return plan_error( 'Сначала сдай тест первого модуля.', 403 );
    }
    $body = $request->get_json_params();
    $start = plan_source( $body );
    if ( is_wp_error( $start ) ) {
        return $start;
    }
    $record = week_record( $start );
    if ( is_wp_error( $record ) ) {
        return $record;
    }
    if ( empty( $record['plan']['started'] ) ) {
        return plan_error( 'Сначала перейди к неделе применения.', 409 );
    }
    $removed = $body['removed'] ?? null;
    $saved = $body['saved'] ?? null;
    $followed = $body['followed'] ?? null;
    $reason = $followed ? '' : ( $body['reason'] ?? '' );
    $note = 'other' === $reason && is_string( $body['note'] ?? null ) ? sanitize_text_field( $body['note'] ) : '';
    if ( ! is_int( $removed ) || $removed < 0 || $removed > 9007199254740991
        || ! is_int( $saved ) || $saved < 0 || $saved > 9007199254740991
        || ! is_bool( $followed ) || ( ! $followed && ( ! is_string( $reason ) || ! isset( REASONS[ $reason ] ) ) )
        || ( 'other' === $reason && ( '' === $note || mb_strlen( $note, 'UTF-8' ) > 300 ) )
        || array_diff( array_keys( $body ), array( 'start', 'revision', 'income', 'expenses', 'removed', 'saved', 'followed', 'reason', 'note' ) ) ) {
        return plan_error( 'Проверь ответы, количество трат и сумму экономии.' );
    }
    $week = weekly_totals( $start->modify( '+7 days' ) );
    if ( is_wp_error( $week ) ) {
        return $week;
    }
    if ( ! $week['entries'] ) {
        return plan_error( 'Сначала добавь фактические доходы и расходы.', 409 );
    }
    $revision = $record['result']['revision'] ?? $record['plan']['revision'];
    if ( $revision !== ( $body['revision'] ?? null ) || $week['income'] !== ( $body['income'] ?? null )
        || $week['expenses'] !== ( $body['expenses'] ?? null ) ) {
        return plan_error( 'Записи или ответы изменились. Обнови страницу и проверь итоги.', 409 );
    }

    // Самооценка не участвует в расчёте остатка и не меняет накопления по цели.
    $answers = compact( 'removed', 'saved', 'followed', 'reason', 'note' );
    $comparison = compare_week( $record['plan'], $week );
    $result = array(
        'revision'   => wp_generate_uuid4(),
        'answers'    => $answers,
        'income'     => $week['income'],
        'expenses'   => $week['expenses'],
        'comparison' => $comparison,
        'task'       => next_task( $comparison, $answers ),
    );
    $ok = $wpdb->update(
        $wpdb->prefix . 'mn_track_weeks',
        array( 'result_snapshot' => wp_json_encode( $result ) ),
        array(
            'id'              => $record['id'],
            'user_id'         => get_current_user_id(),
            'course_id'       => access()['course'],
            'result_snapshot' => $record['result_snapshot'],
        )
    );
    if ( false === $ok ) {
        return storage_error();
    }
    return $ok ? new \WP_REST_Response( null, 204 ) : plan_error( 'Итоги уже изменились. Обнови страницу.', 409 );
}
