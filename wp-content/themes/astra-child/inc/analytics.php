<?php
if ( ! defined( 'ABSPATH' ) ) { exit; }

add_action( 'wp_head', 'moneyneko_yandex_metrika', 20 );
function moneyneko_yandex_metrika() {
    // 1. Мета-тег для Вебмастера
    echo '<meta name="yandex-verification" content="7f91f2a128cfaace" />' . "\n";

    // В личном треке не подключаем счётчик и Вебвизор, в том числе для полей ввода.
    if ( current_user_can( 'manage_options' ) || ( function_exists( 'MoneyNeko\\Track\\is_track_page' ) && \MoneyNeko\Track\is_track_page() ) ) {
        return;
    }
    
    ?>
    <!-- Yandex.Metrika counter -->
<script type="text/javascript">
    (function(m,e,t,r,i,k,a){
        m[i]=m[i]||function(){(m[i].a=m[i].a||[]).push(arguments)};
        m[i].l=1*new Date();
        for (var j = 0; j < document.scripts.length; j++) {if (document.scripts[j].src === r) { return; }}
        k=e.createElement(t),a=e.getElementsByTagName(t)[0],k.async=1,k.src=r,a.parentNode.insertBefore(k,a)
    })(window, document,'script','https://mc.yandex.ru/metrika/tag.js?id=112394305', 'ym');

    ym(112394305, 'init', {ssr:true, webvisor:true, clickmap:true, ecommerce:"dataLayer", referrer: document.referrer, url: location.href, accurateTrackBounce:true, trackLinks:true});
</script>
<noscript><div><img src="https://mc.yandex.ru/watch/112394305" style="position:absolute; left:-9999px;" alt="" /></div></noscript>
<!-- /Yandex.Metrika counter -->
    <?php
}
