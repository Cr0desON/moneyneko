<?php
use Tutor\Models\QuizModel;

if ( ! defined( 'ABSPATH' ) ) { exit; }

function moneyneko_tutor_map_url() {
    return home_url( '/главная/game/' );
}

// Tutor выводит историю только вне активной попытки. Новый незачёт не отменяет прошлый зачёт.
add_action( 'tutor_quiz/previous_attempts/after', function ( $attempts, $quiz_id ) {
    $user_id = get_current_user_id();
    if ( ! $user_id || ! is_singular( 'tutor_quiz' ) || (int) $quiz_id !== get_queried_object_id() ) {
        return;
    }

    // WordPress do_action() разворачивает массив из одного объекта в сам объект.
    if ( is_object( $attempts ) ) {
        $attempts = array( $attempts );
    }

    $course_id = mn_get_main_course_id();
    foreach ( $attempts as $attempt ) {
        if ( ! is_object( $attempt ) || (int) $attempt->user_id !== $user_id || (int) $attempt->quiz_id !== (int) $quiz_id
            || (int) $attempt->course_id !== $course_id || QuizModel::ATTEMPT_ENDED !== $attempt->attempt_status ) {
            continue;
        }

        $result = ! empty( $attempt->result ) ? $attempt->result : QuizModel::get_attempt_result( $attempt->attempt_id );
        if ( QuizModel::RESULT_PASS !== $result ) {
            continue;
        }
        ?>
        <a class="mn-quiz-next tutor-btn tutor-btn-secondary tutor-btn-sm tutor-mt-32"
           href="<?php echo esc_url( moneyneko_tutor_map_url() ); ?>" aria-label="Далее — на карту">
            <span class="tutor-mr-8">Далее</span>
            <span class="tutor-icon-next" aria-hidden="true"></span>
        </a>
        <?php
        break;
    }
}, 10, 2 );

/**
 * Подключение скрипта для умного редиректа Tutor LMS при нажатии "Дальше"
 */
add_action( 'wp_enqueue_scripts', 'moneyneko_tutor_custom_scripts' );
function moneyneko_tutor_custom_scripts() {
    // Подключаем скрипт только на страницах курсов/уроков Tutor LMS, чтобы не грузить его везде
    if ( function_exists('tutor_utils') && ( is_singular( tutor()->course_post_type ) || is_singular( 'lesson' ) || is_singular( 'mn_trainer' ) ) ) {
        wp_enqueue_script( 
            'moneyneko-tutor-redirect', 
            get_stylesheet_directory_uri() . '/js/tutor-redirect.js', 
            array(), // без зависимостей от jQuery
            file_exists( get_stylesheet_directory() . '/js/tutor-redirect.js' ) ? (string) filemtime( get_stylesheet_directory() . '/js/tutor-redirect.js' ) : '1.0.1',
            true // true означает, что скрипт загрузится в футере
        );
    }
}

function mn_get_protected_pages() {
    return array(
        63, // Доска лидеров
        // сюда можно добавлять другие защищённые страницы
    );
}

add_action( 'wp_enqueue_scripts', function () {
    if ( ! is_singular( array( 'lesson', 'tutor_quiz', 'mn_trainer' ) ) ) return;

    $post       = get_post( get_queried_object_id() );
    $is_trainer = $post && 'mn_trainer' === $post->post_type;
    if ( $post && 'lesson' === $post->post_type ) {
        $is_trainer = has_shortcode( $post->post_content, 'mn_trainer' ) || false !== strpos( $post->post_content, '[mn_trainer' );
    }

    wp_enqueue_script(
        'mn-tutor-topbar-buttons',
        get_stylesheet_directory_uri() . '/js/tutor-topbar-buttons.js',
        array(),
        file_exists( get_stylesheet_directory() . '/js/tutor-topbar-buttons.js' ) ? (string) filemtime( get_stylesheet_directory() . '/js/tutor-topbar-buttons.js' ) : '1.0.1',
        true
    );

    wp_localize_script( 'mn-tutor-topbar-buttons', 'mnTutorTopbar', array(
        'gameUrl' => moneyneko_tutor_map_url(),
        'isQuiz'  => is_singular( 'tutor_quiz' ),
        'isTrainer' => $is_trainer,
    ) );
} );

// Список типов записей и условий, доступ к которым требует авторизации
add_filter( 'mn_protected_content_types', function ( $types ) {
    $types[] = 'lesson';
    $types[] = 'tutor_quiz';
    $types[] = 'tutor_assignments';
    $types[] = 'mn_trainer';
    return $types;
} );

add_filter( 'mn_is_protected_request', function ( $is_protected ) {
    if ( function_exists( 'tutor_utils' ) && method_exists( tutor_utils(), 'is_tutor_dashboard' ) ) {
        $is_protected = $is_protected || tutor_utils()->is_tutor_dashboard();
    }
    return $is_protected;
} );

// Кнопка возврата на главную под формой регистрации Tutor LMS.
add_action( 'tutor_after_registration_form_wrap', function () {
    ?>
    <div class="tutor-flex tutor-justify-center tutor-mt-4">
        <a href="<?php echo esc_url( home_url( '/' ) ); ?>" class="tutor-btn tutor-btn-link">
            ← На главную
        </a>
    </div>
    <?php
} );

// Переносит существующие блоки после полной сборки формы Tutor LMS.
add_action( 'wp_footer', function () {
    if ( ! is_page( 537 ) ) {
        return;
    }
    ?>
    <script>
        (function () {
            'use strict';

            function normalizedText(element) {
                return element.textContent.replace(/\s+/g, ' ').trim();
            }

            function moveRegistrationBlocks() {
                const registration = document.getElementById('tutor-registration-wrap');
                const form = document.getElementById('tutor-registration-form');

                if (!registration || !form) {
                    return false;
                }

                const googleBlock = form.querySelector('#nsl-custom-login-form-1');

                const accountBlock = form.querySelector(
                    '.tutor-flex.tutor-items-center.tutor-justify-center.tutor-gap-2.tutor-mt-6'
                );

                const homeLink = Array.from(registration.querySelectorAll('a.tutor-btn-link')).find(function (link) {
                    return normalizedText(link).replace(/^←\s*/, '') === 'На главную';
                });

                const homeBlock = homeLink
                    ? homeLink.closest('.tutor-flex.tutor-justify-center.tutor-mt-4')
                    : null;

                if (!googleBlock || !accountBlock || !homeBlock) {
                    return false;
                }

                // Исходная ссылка «Уже есть учётная запись?» — после Google.
                googleBlock.insertAdjacentElement('afterend', accountBlock);
                accountBlock.classList.add('mn-registration-account-link');

                // Переносим весь контейнер ссылки «На главную», не только тег <a>.
                accountBlock.insertAdjacentElement('afterend', homeBlock);
                homeBlock.classList.add('mn-registration-home-link');

                // Убираем пустой ряд, содержащий лишь служебные style/script Nextend.
                const emptyMiddleRow = Array.from(form.children).find(function (row) {
                    const column = row.firstElementChild;

                    return (
                        row.classList.contains('tutor-form-row') &&
                        column &&
                        column.classList.contains('tutor-form-col-12') &&
                        column.querySelector('style, script') &&
                        !column.querySelector('input, select, textarea, button, .tutor-form-group')
                    );
                });

                if (emptyMiddleRow) {
                    emptyMiddleRow.style.display = 'none';
                }

                return true;
            }

            function init() {
                if (moveRegistrationBlocks()) {
                    return;
                }

                const registration = document.getElementById('tutor-registration-wrap');
                if (!registration) {
                    return;
                }

                // На случай, если Nextend добавит Google-блок чуть позднее.
                const observer = new MutationObserver(function () {
                    if (moveRegistrationBlocks()) {
                        observer.disconnect();
                    }
                });

                observer.observe(registration, {
                    childList: true,
                    subtree: true
                });

                window.setTimeout(function () {
                    observer.disconnect();
                }, 4000);
            }

            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', init, { once: true });
            } else {
                init();
            }
        }());
    </script>
    <?php
}, 100 );
