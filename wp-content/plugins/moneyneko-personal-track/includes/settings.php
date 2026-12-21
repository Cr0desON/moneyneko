<?php
namespace MoneyNeko\Track;

defined( 'ABSPATH' ) || exit;

add_action( 'admin_menu', function () {
    add_options_page( 'Личный трек', 'Личный трек', 'manage_options', 'mn-track', __NAMESPACE__ . '\settings_page' );
} );

function settings_page() {
    if ( ! current_user_can( 'manage_options' ) ) {
        return;
    }
    $course = course_id();
    $items = course_items( $course );
    $option = 'mn_track_steps_' . $course;
    $bindings = get_option( $option, array() );
    $labels = array(
        'basic'       => 'Тренажёр второй темы',
        'planning'    => 'Тренажёр третьей темы',
        'application' => 'Тест модуля',
    );
    echo '<div class="wrap"><h1>Личный трек</h1>';
    if ( ! $items ) {
        echo '<p>Не удалось загрузить содержимое основного курса Tutor LMS.</p></div>';
        return;
    }
    if ( isset( $_POST['mn_track_save'] ) ) {
        check_admin_referer( 'mn_track_settings_' . $course );
        $selected = array();
        foreach ( $labels as $key => $label ) {
            $selected[ $key ] = absint( $_POST[ $key ] ?? 0 );
        }
        $resolved = resolve_steps( $items, $selected );
        $manual = array_filter( $selected );
        if ( array_diff_key( $manual, $resolved ) ) {
            echo '<div class="notice notice-error"><p>Выберите два разных тренажёра и тест из одного модуля. Изменения не сохранены.</p></div>';
        } else {
            update_option( $option, $selected, false );
            $bindings = $selected;
            echo '<div class="notice notice-success"><p>Настройки сохранены.</p></div>';
        }
    }
    $steps = resolve_steps( $items, $bindings );
    ?>
    <p>Курс «<?php echo esc_html( get_the_title( $course ) ); ?>». Оставьте автоматический выбор, если все три элемента определены верно.</p>
    <form method="post">
        <?php wp_nonce_field( 'mn_track_settings_' . $course ); ?>
        <table class="form-table">
            <?php foreach ( $labels as $key => $label ) : ?>
                <tr>
                    <th><label for="track-<?php echo esc_attr( $key ); ?>"><?php echo esc_html( $label ); ?></label></th>
                    <td>
                        <select id="track-<?php echo esc_attr( $key ); ?>" name="<?php echo esc_attr( $key ); ?>">
                            <option value="0">Определить автоматически</option>
                            <?php foreach ( $items as $item ) :
                                if ( ( 'tutor_quiz' === $item->post_type ) !== ( 'application' === $key ) ) {
                                    continue;
                                }
                                ?>
                                <option value="<?php echo (int) $item->ID; ?>" <?php selected( $bindings[ $key ] ?? 0, $item->ID ); ?>>
                                    <?php echo esc_html( get_the_title( $item->post_parent ) . ' / ' . $item->post_title . ' (#' . $item->ID . ')' ); ?>
                                </option>
                            <?php endforeach; ?>
                        </select>
                        <p class="description"><?php echo isset( $steps[ $key ] ) ? esc_html( $steps[ $key ]->post_title . ' (#' . $steps[ $key ]->ID . ')' ) : 'Не определено. Доступ к этому этапу закрыт.'; ?></p>
                    </td>
                </tr>
            <?php endforeach; ?>
        </table>
        <?php submit_button( 'Сохранить', 'primary', 'mn_track_save' ); ?>
    </form></div>
    <?php
}
