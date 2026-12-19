<?php
namespace MoneyNeko\Track;

defined( 'ABSPATH' ) || exit;

$image  = '/image/emotions/задумчивый.png';
if ( ! is_file( ABSPATH . ltrim( $image, '/' ) ) ) {
    $image = '/image/funcat.png';
}
$features = array(
    array( 'Записывай доходы и расходы', 'M4 5h14a2 2 0 0 0-2-2L4 5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16V7H4m16 4h-5a2 2 0 0 0 0 5h5' ),
    array( 'Копи на свои цели', 'M20 10a9 9 0 1 1-6-6m1 6a4 4 0 1 0 1 3m-5 0 9-9m-4 4V4l3-3v4h4l-3 3z' ),
    array( 'Анализируй свои траты', 'M3 20h18M5 16v-5h3v5zm6 0V7h3v9zm6 0V3h3v13z' ),
    array( 'Планируй бюджет на неделю', 'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18m-14 5 3 3 6-5' ),
);

?>
<section class="mn-track" data-level="0" aria-labelledby="mn-track-title">
    <div class="mn-track__hero">
        <img src="<?php echo esc_url( home_url( $image ) ); ?>" width="144" height="144" alt="Грош">
        <svg viewBox="0 0 46 36" aria-hidden="true">
            <path d="M11 30 7 19M21 25l5-17m3 22 11-7"/>
        </svg>
    </div>
    <h1 id="mn-track-title">Личный трек пока закрыт</h1>
    <p class="mn-track__intro">Здесь ты сможешь применять знания из курса на практике.</p>
    <ul class="mn-track__features">
        <?php foreach ( $features as $feature ) : ?>
            <li>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="<?php echo esc_attr( $feature[1] ); ?>"/></svg>
                <?php echo esc_html( $feature[0] ); ?>
            </li>
        <?php endforeach; ?>
    </ul>
    <div class="mn-track__hint">
        <?php if ( 'unavailable' === $state['reason'] ) : ?>
            <strong>Не удалось проверить прогресс</strong>
            Попробуй вернуться сюда чуть позже. Если проблема останется, сообщи команде курса.
        <?php elseif ( 'enrollment' === $state['reason'] ) : ?>
            <strong>Как открыть личный трек?</strong>
            Запишись на курс и пройди тренажёр «Куда ушла неделя?» во второй теме первого модуля.
        <?php else : ?>
            <strong>Как открыть личный трек?</strong>
            Пройди тренажёр «Куда ушла неделя?» во второй теме первого модуля.
        <?php endif; ?>
    </div>
    <a class="mn-track__return" href="<?php echo esc_url( home_url( '/главная/game/' ) ); ?>">
        Вернуться к обучению
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7"/></svg>
    </a>
</section>
