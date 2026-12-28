<?php if (!defined('ABSPATH')) exit; ?>

<div class="mn-trainer" id="mn-trainer-m1">
    <div class="mn-m1-progress" aria-label="Прогресс тренажёра">
        <span class="mn-m1-progress__label" id="mn-m1-phase-label">Часть 1 · Собираем карточки</span>
        <div class="mn-m1-progress__steps" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
    </div>

    <section id="mn-m1-intro" class="mn-m1-screen mn-m1-screen--active">
        <div class="mn-m1-intro-content">
            <div class="mn-m1-icon-wrap">💸</div>
            <h2 class="mn-trainer__title">Поймай свою неделю</h2>
            <p class="mn-trainer__subtitle">Собери карточки доходов и расходов. Затем они станут твоим настоящим планом на неделю.</p>
            <div class="mn-m1-instruction"><strong>Как играть:</strong><br>1. Двигай кота влево и вправо клавишами или кнопками на экране.<br>2. Поймай все 10 карточек — пропущенные выпадут снова.<br>3. Распредели их, собери план, проживи неделю и сохрани цель.</div>
            <button class="mn-btn-start" id="mn-m1-start-btn">Начать игру 🎮</button>
            <button class="mn-m1-text-btn" id="mn-m1-resume-btn" hidden>Вернуться к текущей попытке</button>
        </div>
    </section>

    <section id="mn-m1-catch" class="mn-m1-screen" aria-labelledby="mn-m1-catch-title">
        <div class="mn-catch-header"><div><h2 class="mn-trainer__title" id="mn-m1-catch-title">Собираем карточки</h2><p class="mn-trainer__subtitle">Лови все карточки: каждая пригодится в твоей игровой неделе.</p></div><span class="mn-catch-counter"><span id="mn-caught-count">0</span> / 10</span></div>
        <div class="mn-catch-area" id="mn-catch-area"><div class="mn-lane mn-lane-left"></div><div class="mn-lane mn-lane-right"></div><div class="mn-cat" id="mn-cat"><img src="<?php echo esc_url( MN_HUB_URL . 'trainers/m1-cashflow/cat_basket.png' ); ?>" alt="Кот с корзиной"></div></div>
        <div class="mn-controls" aria-label="Управление котом"><button id="mn-btn-left" class="mn-control-btn" type="button">⬅️ Влево</button><span>Управляй котом</span><button id="mn-btn-right" class="mn-control-btn" type="button">Вправо ➡️</button></div>
    </section>

    <section id="mn-m1-sort" class="mn-m1-screen" aria-labelledby="mn-m1-sort-title">
        <div class="mn-sort-header"><h2 class="mn-trainer__title" id="mn-m1-sort-title">Распредели карточки</h2><p class="mn-trainer__subtitle">Выбери карточку и нажми на колонку. На компьютере её также можно перетащить.</p></div>
        <div class="mn-sort-layout"><div class="mn-sort-source-wrap"><h3>Твои карточки · <span id="mn-m1-sort-left">10</span></h3><div class="mn-sort-source" id="mn-sort-source"></div></div><div class="mn-sort-zones"><div class="mn-sort-zone mn-zone-income" id="mn-zone-income" data-type="income" role="button" tabindex="0"><span class="mn-zone-title">📈 ДОХОДЫ (+)</span><span class="mn-zone-hint">Помести карточку сюда</span><span class="mn-zone-items"></span></div><div class="mn-sort-zone mn-zone-expense" id="mn-zone-expense" data-type="expense" role="button" tabindex="0"><span class="mn-zone-title">📉 РАСХОДЫ (−)</span><span class="mn-zone-hint">Помести карточку сюда</span><span class="mn-zone-items"></span></div></div></div>
        <div class="mn-sort-footer"><span>Распределено: <b id="mn-m1-sorted-count">0</b> из 10</span><button class="mn-btn-start mn-btn-locked" id="mn-m1-plan-btn" type="button">Дальше: мой план</button></div>
    </section>

    <section id="mn-m1-plan" class="mn-m1-screen" aria-labelledby="mn-m1-plan-title">
        <h2 class="mn-trainer__title" id="mn-m1-plan-title">Собери свой план</h2><p class="mn-trainer__subtitle">Все пойманные карточки здесь. Выбери цель и покупки на неделю.</p>
        <div class="mn-m1-stat-grid" id="mn-m1-plan-stats"></div>
        <div class="mn-m1-plan-columns"><div><h3>Деньги на эту неделю</h3><div class="mn-m1-list" id="mn-m1-income-list"></div></div><div><h3>Оплатим в начале недели</h3><div class="mn-m1-list" id="mn-m1-required-list"></div></div></div>
        <fieldset class="mn-m1-choice-group"><legend>Хочу сохранить на цель</legend><div class="mn-m1-choice-grid" id="mn-m1-goal-options"></div></fieldset>
        <fieldset class="mn-m1-choice-group"><legend>Что добавить в план?</legend><div class="mn-m1-purchase-list" id="mn-m1-optional-options"></div></fieldset>
        <div class="mn-m1-forecast" id="mn-m1-forecast" role="status"></div>
        <div class="mn-sort-footer"><span id="mn-m1-plan-period">Период: 7 дней</span><button class="mn-btn-start" id="mn-m1-week-btn" type="button">Начать неделю</button></div>
    </section>

    <section id="mn-m1-purchase" class="mn-m1-screen" aria-labelledby="mn-m1-purchase-title">
        <div class="mn-m1-day-label" id="mn-m1-purchase-day">День 5 из 7 · Пятница</div><h2 class="mn-trainer__title" id="mn-m1-purchase-title">Принимаем решение о покупке</h2><p class="mn-trainer__subtitle">Проверь, как это решение повлияет на твой план.</p>
        <div class="mn-m1-stat-grid mn-m1-stat-grid--week" id="mn-m1-purchase-stats"></div><div class="mn-m1-decision-card" id="mn-m1-purchase-card"></div><div class="mn-m1-action-grid" id="mn-m1-purchase-actions"></div>
    </section>

    <section id="mn-m1-event" class="mn-m1-screen" aria-labelledby="mn-m1-event-title">
        <div class="mn-m1-day-label" id="mn-m1-event-day">День 6 из 7 · Суббота</div><h2 class="mn-trainer__title" id="mn-m1-event-title">Решаем ситуацию недели</h2><p class="mn-trainer__subtitle">Смотри на последствия: важно и сохранить деньги, и выполнить обязательную задачу.</p>
        <div class="mn-m1-stat-grid mn-m1-stat-grid--week" id="mn-m1-event-stats"></div><div class="mn-m1-decision-card" id="mn-m1-event-card"></div><div class="mn-m1-action-grid" id="mn-m1-event-actions"></div>
    </section>

    <section id="mn-m1-summary" class="mn-m1-screen" aria-labelledby="mn-m1-summary-title">
        <div class="mn-m1-summary-icon" id="mn-m1-summary-icon">🎉</div><h2 class="mn-trainer__title" id="mn-m1-summary-title">Разбираем результат недели</h2><p class="mn-trainer__subtitle" id="mn-m1-summary-lead"></p>
        <div class="mn-m1-goal-progress" id="mn-m1-goal-progress"></div><div class="mn-m1-summary-grid"><div><h3>Оплачено за неделю</h3><div class="mn-m1-list" id="mn-m1-paid-list"></div></div><div><h3>Результат решений</h3><div class="mn-m1-list" id="mn-m1-result-list"></div></div></div><div class="mn-m1-forecast" id="mn-m1-summary-message"></div>
        <div class="mn-m1-summary-actions"><button class="mn-m1-secondary-btn" id="mn-m1-replay-btn" type="button">Переиграть этот набор</button><button class="mn-btn-start" id="mn-m1-new-week-btn" type="button">Новая неделя</button><button class="mn-btn-start" id="mn-m1-finish-btn" type="button" hidden>Далее ➔</button></div>
    </section>

    <div class="mn-m1-modal" id="mn-m1-modal" role="dialog" aria-modal="true" aria-labelledby="mn-m1-modal-title" hidden>
        <div class="mn-m1-modal__card">
            <h3 id="mn-m1-modal-title">Сообщение</h3>
            <p id="mn-m1-modal-text"></p>
            <div class="mn-m1-modal__actions">
                <button class="mn-m1-secondary-btn" id="mn-m1-modal-cancel" type="button" hidden>Отмена</button>
                <button class="mn-btn-start" id="mn-m1-modal-confirm" type="button">Окей</button>
            </div>
        </div>
    </div>
</div>
