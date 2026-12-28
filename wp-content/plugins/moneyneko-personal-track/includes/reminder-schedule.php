<?php
namespace MoneyNeko\Track;

defined( 'ABSPATH' ) || exit;

const DAILY_HOOK = 'mn_track_daily_reminders';
const BATCH_HOOK = 'mn_track_reminder_batch';
const BATCH_SIZE = 20;

add_action( 'init', __NAMESPACE__ . '\schedule_reminders' );
add_action( DAILY_HOOK, __NAMESPACE__ . '\daily_reminders' );
add_action( BATCH_HOOK, __NAMESPACE__ . '\reminder_batch', 10, 3 );
add_action( 'gamipress_deduct_points_to_user', __NAMESPACE__ . '\remember_mood_drop', 11, 3 );
add_action( 'gamipress_revoke_points_to_user', __NAMESPACE__ . '\remember_mood_drop', 11, 3 );

function remember_mood_drop( $user_id, $points, $type ) {
    if ( 'mood-points' !== $type || ! $user_id || ! push_ready() ) {
        return;
    }
    $now = current_datetime();
    if ( $now >= $now->setTime( 18, 30 ) && $now < $now->setTime( 19, 30 ) ) {
        set_transient( 'mn_track_mood_' . (int) $user_id, 1, 30 * MINUTE_IN_SECONDS );
    }
}

function clear_reminders() {
    wp_unschedule_hook( DAILY_HOOK );
    wp_unschedule_hook( BATCH_HOOK );
}

// При обновлении активного плагина повторная активация не нужна.
// Разовый запуск на местные 19:00 сохраняет время при переводе часов.
function schedule_reminders( $tomorrow = false ) {
    if ( ! push_ready() || wp_next_scheduled( DAILY_HOOK ) ) {
        return;
    }
    $now = current_datetime();
    $at = $now->setTime( 19, 0 );
    if ( $tomorrow || $now >= $now->setTime( 19, 30 ) ) {
        $at = $at->modify( '+1 day' );
    }
    wp_schedule_single_event( max( $now->getTimestamp(), $at->getTimestamp() ), DAILY_HOOK );
}

function daily_reminders() {
    $now = current_datetime();
    // Вчерашняя задача могла впервые запуститься сегодня утром.
    schedule_reminders( $now >= $now->setTime( 19, 0 ) );
    reminder_batch( $now->format( 'Y-m-d' ), 0, false );
}

function reminder_candidates( int $course, \DateTimeImmutable $now, int $cursor ) {
    global $wpdb;
    return $wpdb->get_results( $wpdb->prepare(
        "SELECT w.id, w.user_id, w.week_start, w.plan_snapshot, w.result_snapshot,
            EXISTS (SELECT 1 FROM {$wpdb->prefix}mn_track_transactions t
                    WHERE t.user_id=w.user_id AND t.course_id=w.course_id AND t.occurred_on=%s) AS has_entry
         FROM {$wpdb->prefix}mn_track_weeks w
         WHERE w.course_id=%d AND w.week_start=%s AND w.id>%d
            AND w.plan_snapshot IS NOT NULL AND w.result_snapshot IS NULL
         ORDER BY w.id LIMIT %d",
        $now->format( 'Y-m-d' ), $course,
        $now->modify( 'monday this week' )->modify( '-7 days' )->format( 'Y-m-d' ),
        $cursor, BATCH_SIZE + 1
    ) );
}

function queue_reminders( string $day, int $cursor, bool $retry ) {
    $now = current_datetime();
    $at = $now->getTimestamp() + ( $retry ? 120 : 15 );
    if ( $day === $now->format( 'Y-m-d' ) && $at < $now->setTime( 19, 30 )->getTimestamp() ) {
        wp_schedule_single_event( $at, BATCH_HOOK, array( $day, $cursor, $retry ) );
    }
}

function reminder_batch( string $day, int $cursor, bool $retry ) {
    $now = current_datetime();
    if ( $day !== $now->format( 'Y-m-d' ) || ! reminder_window( $now ) || ! push_ready() || ! schema_ready() ) {
        return;
    }

    // Не задерживаем остальные задачи WP-Cron большой очередью или сбоем API.
    $until = microtime( true ) + 10;
    try {
        $course = course_id();
        if ( ! $course ) {
            return;
        }
        foreach ( reminder_candidates( $course, $now, $cursor ) as $index => $row ) {
            $now = current_datetime();
            if ( ! reminder_window( $now ) ) {
                return;
            }
            if ( $index >= BATCH_SIZE || microtime( true ) >= $until ) {
                queue_reminders( $day, $cursor, false );
                return;
            }
            $message = reminder_message( $row, $now );
            if ( $message && can_remind( (int) $row->user_id, $course, $now ) ) {
                $status = send_reminder( $row, $message, current_datetime() );
                if ( 'stop' === $status ) {
                    return;
                }
                if ( 'retry' === $status ) {
                    // Один повтор с того же места с новой проверкой записей и доступа.
                    if ( ! $retry ) {
                        queue_reminders( $day, $cursor, true );
                    }
                    return;
                }
            }
            $cursor = (int) $row->id;
            $retry = false;
        }
    } catch ( \Throwable $error ) {
        error_log( 'MoneyNeko Track: reminder batch interrupted (' . get_class( $error ) . ')' );
    }
}
