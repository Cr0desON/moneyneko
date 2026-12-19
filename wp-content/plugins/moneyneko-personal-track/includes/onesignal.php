<?php
namespace MoneyNeko\Track;

defined( 'ABSPATH' ) || exit;

// В копиях сайта могут остаться боевые ключи. Не доверяем заголовку Host.
const PUSH_ORIGIN = 'https://moneyneko.ai-info.ru';

function push_ready() {
    return 'production' === wp_get_environment_type()
        && PUSH_ORIGIN === untrailingslashit( (string) get_option( 'home' ) )
        && defined( 'MONEYNEKO_ONESIGNAL_APP_ID' ) && wp_is_uuid( MONEYNEKO_ONESIGNAL_APP_ID )
        && defined( 'MONEYNEKO_ONESIGNAL_REST_KEY' ) && is_string( MONEYNEKO_ONESIGNAL_REST_KEY )
        && '' !== trim( MONEYNEKO_ONESIGNAL_REST_KEY );
}

// UUID v5. Случайная ревизия запущенного плана неизменна, в том числе при
// параллельных запусках и повторе после обрыва связи с OneSignal.
function reminder_key( string $revision, int $user_id, string $day ) {
    $namespace = hex2bin( str_replace( '-', '', $revision ) );
    $hash = sha1( $namespace . "mn-track:$user_id:$day" );
    $hash[12] = '5';
    $hash[16] = dechex( 8 | ( hexdec( $hash[16] ) & 3 ) );
    return vsprintf( '%s%s-%s-%s-%s-%s%s%s', str_split( substr( $hash, 0, 32 ), 4 ) );
}

function send_reminder( $row, string $message, \DateTimeImmutable $now ) {
    $user_id = (int) $row->user_id;
    $revision = json_decode( $row->plan_snapshot, true )['revision'] ?? '';
    if ( ! push_ready() || ! reminder_window( $now ) || ! $message || ! $user_id || ! wp_is_uuid( $revision ) ) {
        return 'skip';
    }
    $page = page_id();
    $url = $page ? get_permalink( $page ) : '';
    if ( 0 !== strpos( (string) $url, PUSH_ORIGIN . '/' ) ) {
        return 'stop';
    }

    $day = $now->format( 'Y-m-d' );
    $payload = array(
        'app_id'          => MONEYNEKO_ONESIGNAL_APP_ID,
        'target_channel'  => 'push',
        'include_aliases' => array( 'external_id' => array( (string) $user_id ) ),
        'headings'        => array( 'en' => 'MoneyNeko', 'ru' => 'MoneyNeko' ),
        'contents'        => array( 'en' => $message, 'ru' => $message ),
        'url'             => $url,
        'ttl'             => $now->setTime( 19, 30 )->getTimestamp() - $now->getTimestamp(),
        'idempotency_key' => reminder_key( $revision, $user_id, $day ),
    );
    $response = wp_remote_post( 'https://api.onesignal.com/notifications?c=push', array(
        'headers'     => array(
            'Authorization' => 'Key ' . trim( MONEYNEKO_ONESIGNAL_REST_KEY ),
            'Content-Type'  => 'application/json; charset=utf-8',
        ),
        'body'        => wp_json_encode( $payload ),
        'timeout'     => 4,
        'sslverify'   => true,
        'redirection' => 0,
    ) );

    if ( is_wp_error( $response ) ) {
        return 'retry';
    }
    $status = (int) wp_remote_retrieve_response_code( $response );
    if ( 200 !== $status ) {
        // Не продолжаем рассылку при ошибке ключей или ограничении запросов.
        error_log( 'MoneyNeko Track: OneSignal HTTP ' . $status );
        return $status >= 500 && ! wp_remote_retrieve_header( $response, 'retry-after' ) ? 'retry' : 'stop';
    }
    $data = json_decode( wp_remote_retrieve_body( $response ), true );
    // При отсутствии подписки API может вернуть 200 с пустым id.
    if ( ! wp_is_uuid( $data['id'] ?? '' ) ) {
        return 'skip';
    }
    update_user_meta( $user_id, '_mn_track_push_day', $day );
    return 'accepted';
}
