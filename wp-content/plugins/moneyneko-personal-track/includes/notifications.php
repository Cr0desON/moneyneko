<?php
namespace MoneyNeko\Track;

defined( 'ABSPATH' ) || exit;

// Стрик проверяется в течение 17-го, 20-го и 23-го часа по времени сайта.
// Запоздавшие напоминания за пределами окна не догоняют ученика вечером.
function reminder_window( \DateTimeImmutable $now ) {
    return 19 === (int) $now->format( 'G' ) && (int) $now->format( 'i' ) < 30;
}

function reminder_message( $row, \DateTimeImmutable $now ) {
    if ( ! reminder_window( $now ) || null !== $row->result_snapshot ) {
        return '';
    }
    // План хранится по понедельнику исходной недели, применяется через неделю.
    $source = $now->modify( 'monday this week' )->modify( '-7 days' )->format( 'Y-m-d' );
    $plan = json_decode( (string) $row->plan_snapshot, true );
    if ( $row->week_start !== $source || ( $plan['started'] ?? false ) !== true
        || ( $plan['start'] ?? '' ) !== $source ) {
        return '';
    }

    // В воскресенье итоги важны и тем, кто уже заполнил таблицу за сегодня.
    if ( '7' === $now->format( 'N' ) ) {
        return 'Неделя подходит к концу. Проверь записи и подведи итоги в личном треке.';
    }
    return $row->has_entry ? '' : 'Как прошёл день? Добавь сегодняшние доходы и расходы в личный трек.';
}

function can_remind( int $user_id, int $course, \DateTimeImmutable $now ) {
    $user = get_userdata( $user_id );
    if ( ! $user || user_can( $user, 'manage_options' )
        || get_user_meta( $user_id, '_mn_track_push_day', true ) === $now->format( 'Y-m-d' )
        || get_transient( 'mn_track_mood_' . $user_id ) ) {
        return false;
    }
    $state = access_for_user( $user_id );
    return $state['course'] === $course && $state['level'] >= APPLICATION;
}
