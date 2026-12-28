// Только реальный просмотр открытого трека снимает метку «Новое».
(function () {
    function markVisited() {
        if (document.visibilityState !== 'visible' || !document.querySelector('.mn-track[data-level]:not([data-level="0"])')) return;
        document.removeEventListener('visibilitychange', markVisited);
        fetch(mnTrackVisit.url, {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'X-WP-Nonce': mnTrackVisit.nonce },
            keepalive: true
        }).catch(function () { /* При следующем посещении попробуем снова. */ });
    }
    document.addEventListener('visibilitychange', markVisited);
    markVisited();
})();
