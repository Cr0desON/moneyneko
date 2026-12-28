<?php if (!defined('ABSPATH')) exit; ?>

<section id="mn-trainer-m3" class="mn3-wrapper" aria-label="В поисках потерянного чека">
    <template data-room="study">
        <img src="<?php echo esc_url( MN_HUB_URL . 'trainers/m3-hidden-object/room-bg.jpg' ); ?>"
             width="1197" height="880" alt="Комната Вани с письменным столом, шкафом и спящим котом">
    </template>
    <template data-room="kitchen">
        <img src="<?php echo esc_url( MN_HUB_URL . 'trainers/m3-hidden-object/room-kitchen.webp' ); ?>"
             width="1448" height="1086" alt="Кухня Вани с обеденным столом, плитой и котом на коврике">
    </template>
    <template data-room="lounge">
        <img src="<?php echo esc_url( MN_HUB_URL . 'trainers/m3-hidden-object/room-lounge.webp' ); ?>"
             width="1448" height="1086" alt="Гостиная Вани с диваном, книжными полками и гитарой у окна">
    </template>
    <div id="mn3-screen"></div>
    <div id="mn3-warning" role="status"></div>
    <noscript>Для поиска чеков включи JavaScript в браузере.</noscript>
</section>
