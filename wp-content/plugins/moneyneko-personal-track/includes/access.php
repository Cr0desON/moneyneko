<?php
namespace MoneyNeko\Track;

use Tutor\Models\EnrollmentModel;

defined( 'ABSPATH' ) || exit;

const LOCKED      = 0;
const BASIC       = 1;
const PLANNING    = 2;
const APPLICATION = 3;

function course_id() {
    return function_exists( 'mn_get_main_course_id' ) ? (int) mn_get_main_course_id() : 0;
}

// В курсе может быть отдельное «Введение» перед первым модулем.
// Ищем сам тренажёр, а не тему по порядковому номеру или названию.
function course_items( $course ) {
    if ( ! $course || ! function_exists( 'tutor_utils' ) ) {
        return array();
    }
    $topics = tutor_utils()->get_topics( $course, array( 'post_status' => 'publish', 'fields' => 'ids' ) );
    if ( empty( $topics->posts ) ) {
        return array();
    }
    return get_posts( array(
        'post_parent__in'        => $topics->posts,
        'post_type'              => array( 'lesson', 'mn_trainer', 'tutor_quiz' ),
        'post_status'            => 'publish',
        'posts_per_page'         => -1,
        'orderby'                => 'menu_order',
        'order'                  => 'ASC',
        'update_post_meta_cache' => false,
        'update_post_term_cache' => false,
    ) );
}

function resolve_steps( $items, $bindings ) {
    $steps = array();
    foreach ( array( 'basic' => 'mn_trainer_m2', 'planning' => 'mn_trainer_m3', 'application' => '' ) as $key => $tag ) {
        $matches = array();
        foreach ( $items as $item ) {
            if ( ( 'tutor_quiz' === $item->post_type ) !== ( 'application' === $key ) ) {
                continue;
            }
            if ( $steps && ( $item->post_parent !== $steps['basic']->post_parent || in_array( $item, $steps, true ) ) ) {
                continue;
            }
            $manual = (int) ( $bindings[ $key ] ?? 0 );
            if ( $manual ? $manual === $item->ID : ( ! $tag || has_shortcode( $item->post_content, $tag ) ) ) {
                $matches[] = $item;
            }
        }
        // При неоднозначной привязке оставляем доступ только к предыдущим этапам.
        if ( 1 !== count( $matches ) ) {
            break;
        }
        $steps[ $key ] = $matches[0];
    }
    return $steps;
}

function access() {
    return access_for_user( get_current_user_id() );
}

// В WP-Cron нет авторизованного студента. Проверяем его прогресс без смены сессии.
function access_for_user( int $user ) {
    static $cache = array();
    $course = course_id();
    $key = get_current_blog_id() . ':' . $course . ':' . $user;
    if ( isset( $cache[ $key ] ) ) {
        return $cache[ $key ];
    }

    $state = array( 'course' => $course, 'level' => LOCKED, 'reason' => 'unavailable' );
    if ( ! $user || ! $course || ! schema_ready() || ! function_exists( 'mn_is_node_completed' )
        || ! function_exists( 'tutor_utils' ) || ! is_callable( array( EnrollmentModel::class, 'is_enrolled' ) ) ) {
        return $state;
    }
    if ( ! EnrollmentModel::is_enrolled( $course, $user ) ) {
        $state['reason'] = 'enrollment';
        return $state;
    }

    $steps = resolve_steps( course_items( $course ), get_option( 'mn_track_steps_' . $course, array() ) );
    foreach ( array( 'basic' => BASIC, 'planning' => PLANNING, 'application' => APPLICATION ) as $name => $level ) {
        if ( ! isset( $steps[ $name ] ) ) {
            $state['reason'] = 'unavailable';
            break;
        }
        if ( ! mn_is_node_completed( $steps[ $name ], $user ) ) {
            $state['reason'] = $name;
            break;
        }
        $state['level'] = $level;
        $state['reason'] = '';
    }
    $cache[ $key ] = $state;
    return $state;
}
