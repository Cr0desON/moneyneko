<?php
defined( 'ABSPATH' ) || exit;
?>
<section class="mn-track" data-level="<?php echo (int) $state['level']; ?>">
    <h1><?php echo $state['level'] ? 'Личный трек' : 'Личный трек пока закрыт'; ?></h1>
    <a href="<?php echo esc_url( home_url( '/главная/game/' ) ); ?>">Вернуться к обучению</a>
</section>
