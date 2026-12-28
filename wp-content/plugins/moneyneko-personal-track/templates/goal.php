<?php
defined( 'ABSPATH' ) || exit;
?>
<div id="journal-intro" data-screen hidden>
    <h2 tabindex="-1">На что ты хочешь накопить?</h2>
    <p>Выбери финансовую цель. Это может быть подарок близким, поездка или что-то своё.</p>
    <button type="button" id="journal-start">Выбрать цель</button>
    <button type="button" class="journal-back" data-back>Пропустить и перейти к записям →</button>
</div>
<div id="journal-presets" data-screen hidden>
    <button type="button" class="journal-back" data-back>← В личный трек</button>
    <h2 tabindex="-1">На что хочешь накопить?</h2>
    <div class="journal-presets">
        <?php foreach ( array( 'Подарки близким', 'Поездка', 'Финансовая подушка', '' ) as $preset ) : ?>
            <button type="button" data-preset="<?php echo esc_attr( $preset ); ?>"><?php echo esc_html( $preset ?: 'Своя цель' ); ?></button>
        <?php endforeach; ?>
    </div>
</div>
<div id="journal-parameters" data-screen hidden>
    <button type="button" class="journal-back" id="journal-cancel-goal"></button>
    <h2 tabindex="-1">Параметры цели</h2>
    <form class="journal-form" id="journal-goal" method="post" autocomplete="off">
        <label>Название цели
            <input type="text" name="title" maxlength="150" required pattern=".*\S.*">
        </label>
        <label>Нужно собрать, ₽
            <input inputmode="decimal" name="target" placeholder="0,00" required maxlength="22">
        </label>
        <label>К какому сроку
            <input type="date" name="deadline" min="1000-01-01" max="9999-12-31" required>
        </label>
        <label>Уже отложено, ₽
            <input inputmode="decimal" name="saved" value="0" maxlength="22">
        </label>
        <div class="journal-actions">
            <button type="submit">Сохранить цель</button>
            <small id="journal-goal-note">Укажи только накопления, которые не входят в начальный баланс.</small>
            <button type="button" class="journal-back" id="journal-close-goal" hidden>Закрыть цель</button>
        </div>
    </form>
</div>
