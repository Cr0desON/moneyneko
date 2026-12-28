<?php if ( ! defined( 'ABSPATH' ) ) { exit; } ?>
<div class="sketch-main-wrapper">
    <div class="sketch-hero-block">
        <div class="hero-image-wrap">
            <img src="/image/catlookmoney.gif" alt="Деньги и кот">
        </div>
        <div class="hero-text-wrap">
            <div class="hero-title">Добро пожаловать на сайт MoneyNeko!</div>
            <a href="/game/" class="sketch-btn-primary">Начать игру</a>
        </div>
    </div>

    <div class="sketch-about-block">
        <div class="about-text">
            Хотим представить вашему вниманию интерактивную игру, которая спешит помочь вам стать профи в сфере финансов
        </div>
        <div class="about-image-wrap">
            <img src="/image/cat.png" alt="Кот на улице">
        </div>
    </div>

    <div class="sketch-news-section">
        <div class="sketch-section-title">📰 Мяу-новости</div>
        <div class="sketch-news-container">
            <div class="sketch-news-card">
                <svg class="news-doodle" viewBox="0 0 40 40" aria-hidden="true">
                    <rect x="5" y="4" width="25" height="32" rx="3" fill="#fffdf5"/>
                    <path d="M11 4v32M3 12h4m-4 8h4m-4 8h4m8-16h10m-10 6h6"/>
                    <circle cx="28" cy="28" r="9" fill="#ffda69"/>
                    <path d="M26 33V23h3a3 3 0 0 1 0 6h-5m0 2h5" stroke-width="1.6"/>
                </svg>
                <div class="news-date">Сегодня</div>
                <div class="news-title">Личный трекер финансов</div>
                <div class="news-text">На что ты копишь? В «Личном треке» можно записывать доходы и расходы, планировать неделю и откладывать деньги на свою цель.</div>
            </div>
            <div class="sketch-news-card">
                <svg class="news-doodle" viewBox="0 0 40 40" aria-hidden="true">
                    <path d="M5 36V4l5 3 5-3 5 3 5-3v32l-5-3-5 3-5-3Z" fill="#fffdf5"/>
                    <path d="M10 13h10m-10 6h6m-6 6h4"/>
                    <path d="m31 29 6 7" stroke-width="4"/>
                    <circle cx="26" cy="23" r="8" fill="#a6e2fc"/>
                    <path d="M22 23q0-3 3-4" stroke="white"/>
                </svg>
                <div class="news-date">5 дней назад</div>
                <div class="news-title">Обновлённые тренажёры</div>
                <div class="news-text">Ваня снова растерял чеки! Теперь их можно найти и на кухне, и в гостиной. Подсчитай траты и помоги Ване составить бюджет на неделю.</div>
            </div>
            <button type="button" class="sketch-news-toggle" hidden>
                <span>Показать ещё 3 новости</span>
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                    <path d="m3 6 5 5 5-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
                </svg>
            </button>
            <div class="sketch-news-card">
                <svg class="news-doodle" viewBox="0 0 40 40" aria-hidden="true">
                    <path d="M5 19 6 5l9 6q5-2 10 0l9-6 1 14c5 21-35 21-30 0Z" fill="#ffbd72"/>
                    <path d="M17 11v4m6-4v4" stroke="#cf753e"/>
                    <path d="M12 20v2m16-2v2m-11 3q3 4 6 0M2 25l6 1m-5 5 6-2m29-4-6 1m5 5-6-2"/>
                </svg>
                <div class="news-date">2 недели назад</div>
                <div class="news-title">Комната кота</div>
                <div class="news-text">Грош зовёт в гости! Загляни к нему, чтобы узнать его настроение. Нажми на кота, и он ответит «мяу»!</div>
            </div>
            <div class="sketch-news-card">
                <svg class="news-doodle" viewBox="0 0 40 40" aria-hidden="true">
                    <path d="M3 11l11-5 12 5 11-5v24l-11 5-12-5-11 5Z" fill="#fff5c7"/>
                    <path d="M14 6v24m12 5V11" stroke="#cbab79"/>
                    <path d="M8 26q6-12 12-5t8-2" stroke-dasharray="2 4"/>
                    <path d="M29 20s-7-7-7-11a7 7 0 0 1 14 0c0 4-7 11-7 11Z" fill="#ff9384"/>
                    <circle cx="29" cy="9" r="2" fill="#fffdf5"/>
                </svg>
                <div class="news-date">3 недели назад</div>
                <div class="news-title">Интерактивная карта</div>
                <div class="news-text">Грош покажет, где ты остановился. Нажми на следующую точку маршрута, чтобы продолжить обучение.</div>
            </div>
            <div class="sketch-news-card">
                <svg class="news-doodle" viewBox="0 0 40 40" aria-hidden="true">
                    <rect x="4" y="7" width="32" height="28" rx="4" fill="#fffdf5"/>
                    <path d="M4 15h32M12 4v6m16-6v6"/>
                    <path d="M10 21h3m5 0h3m-11 7h3" stroke="#77bd94" stroke-width="4"/>
                    <path d="M26 21h3m-11 7h3m5 0h3" stroke="#25805c" stroke-width="4"/>
                </svg>
                <div class="news-date">Месяц назад</div>
                <div class="news-title">График активности</div>
                <div class="news-text">В профиле появился календарь занятий. Чем больше очков за день, тем зеленее клетка!</div>
            </div>
        </div>
        <script>
            (function (container) {
                const toggle = container.querySelector('.sketch-news-toggle');
                const label = toggle.querySelector('span');
                const showMore = label.textContent;
                toggle.setAttribute('aria-expanded', 'false');
                toggle.hidden = false;
                toggle.addEventListener('click', function () {
                    const expanded = toggle.getAttribute('aria-expanded') === 'true';
                    toggle.setAttribute('aria-expanded', String(!expanded));
                    label.textContent = expanded ? showMore : 'Свернуть новости';
                });
            })(document.currentScript.previousElementSibling);
        </script>
    </div>

    <div class="sketch-fact-section">
        <div class="sketch-section-title">💡 Факт дня</div>
        <div class="sketch-fact-card">
            <div class="fact-text">Если откладывать всего 10% от любой полученной суммы, через год у тебя сформируется надежная подушка безопасности!</div>
        </div>
    </div>

    <div class="sketch-quote-block">
        <div class="quote-text">
            «Мрррр, следите за обновлениями на мррроём сайте и сохраняйте монетки в своих кошшшельках»
        </div>
        <div class="quote-author">Кот MoneyNeko</div>
    </div>
    <a href="/privacy-policy/" class="privacy-policy">Политика конфиденциальности</a>
</div>
