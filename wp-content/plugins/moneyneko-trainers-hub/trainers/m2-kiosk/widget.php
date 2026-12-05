<?php if ( ! defined( 'ABSPATH' ) ) { exit; } ?>

<div class="mn-m2-app" id="mn-trainer-m2">
    <header class="mn-m2-topline" aria-label="Прогресс недели">
        <div class="mn-m2-pill" id="mn-m2-streak">🐱 Серия: —</div>
        <div class="mn-m2-pill mn-m2-goal-pill" id="mn-m2-goal">🎯 Цель: —</div>
    </header>

    <section class="mn-m2-screen mn-m2-screen--active" id="mn-m2-source" aria-labelledby="mn-m2-source-title">
        <div class="mn-m2-hero-icon" aria-hidden="true">🕵️</div>
        <p class="mn-m2-eyebrow">ПРОДОЛЖЕНИЕ «УЧЕБНОЙ НЕДЕЛИ»</p>
        <h1 class="mn-m2-title" id="mn-m2-source-title">Куда ушла неделя?</h1>
        <p class="mn-m2-lead">Разберись по операциям из первого тренажёра: оцени расходы, найди незнакомые списания и посмотри, что осталось.</p>
        <div class="mn-m2-source-message" id="mn-m2-source-message" role="status"></div>
        <div class="mn-m2-source-actions">
            <a class="mn-m2-button mn-m2-button--secondary" id="mn-m2-map-link" href="/главная/game/">К карте</a>
            <button class="mn-m2-button" id="mn-m2-sample-button" type="button">Открыть учебный пример</button>
        </div>
        <p class="mn-m2-footnote">Учебный пример будет подписан и не выдаётся за твои личные данные.</p>
    </section>

    <section class="mn-m2-screen" id="mn-m2-guess" aria-labelledby="mn-m2-guess-title">
        <p class="mn-m2-eyebrow">ШАГ 0 · УГАДАЙ</p>
        <h1 class="mn-m2-title" id="mn-m2-guess-title">Куда ушла неделя?</h1>
        <p class="mn-m2-lead">Ты только что прожил неделю. Сначала проверь чутьё: сколько, по-твоему, потратил?</p>
        <div class="mn-m2-card mn-m2-guess-card">
            <div class="mn-m2-stat-line"><span>Пришло за неделю</span><strong id="mn-m2-income-total">—</strong></div>
            <label class="mn-m2-question" for="mn-m2-estimate-range">Как думаешь, сколько ты потратил?</label>
            <output class="mn-m2-estimate" id="mn-m2-estimate-output" for="mn-m2-estimate-range">0 ₽</output>
            <input id="mn-m2-estimate-range" class="mn-m2-range" type="range" min="0" max="10000" step="100" value="0">
            <div class="mn-m2-range-labels"><span>0 ₽</span><span id="mn-m2-range-max">—</span></div>
            <div class="mn-m2-stepper" aria-label="Изменить оценку">
                <button class="mn-m2-step-button" type="button" data-estimate-step="-100" aria-label="Уменьшить оценку на 100 рублей">− 100 ₽</button>
                <button class="mn-m2-step-button" type="button" data-estimate-step="100" aria-label="Увеличить оценку на 100 рублей">+ 100 ₽</button>
            </div>
        </div>
        <div class="mn-m2-tip"><span aria-hidden="true">🐱</span><p id="mn-m2-guess-note">Штрафа за промах нет. После оценки увидишь реальные операции.</p></div>
        <div class="mn-m2-actions"><button class="mn-m2-button" id="mn-m2-open-statement" type="button">Открыть сводку банка 💳</button><p class="mn-m2-footnote">Вводить каждую покупку заново не нужно.</p></div>
    </section>

    <section class="mn-m2-screen" id="mn-m2-detective" aria-labelledby="mn-m2-detective-title">
        <p class="mn-m2-eyebrow" id="mn-m2-detective-step">1 ИЗ 3 · ДЕТЕКТИВ-КОТ</p>
        <h1 class="mn-m2-title" id="mn-m2-detective-title">Кто такие эти списания?</h1>
        <p class="mn-m2-lead">В сводке часть покупок скрыта. Вспомни день и время, чтобы понять, что это было.</p>
        <div class="mn-m2-card mn-m2-statement-card">
            <div class="mn-m2-stat-line"><span>Пришло за неделю</span><strong id="mn-m2-statement-income">—</strong></div>
            <div class="mn-m2-statement-list" id="mn-m2-statement-list"></div>
        </div>
        <div class="mn-m2-card mn-m2-question-card" id="mn-m2-detective-question">
            <p class="mn-m2-question" id="mn-m2-detective-question-title"></p>
            <div class="mn-m2-answer-list" id="mn-m2-detective-answers"></div>
            <p class="mn-m2-feedback" id="mn-m2-detective-feedback" aria-live="polite"></p>
            <button class="mn-m2-link-button" id="mn-m2-hint-button" type="button">🔎 Показать подсказку</button>
            <p class="mn-m2-hint" id="mn-m2-hint-text" hidden></p>
        </div>
        <div class="mn-m2-actions mn-m2-actions--split">
            <span class="mn-m2-muted" id="mn-m2-found-count">Найдено 0 из 3</span>
            <button class="mn-m2-button" id="mn-m2-detective-next" type="button" disabled>Далее</button>
        </div>
    </section>

    <section class="mn-m2-screen" id="mn-m2-categories" aria-labelledby="mn-m2-categories-title">
        <p class="mn-m2-eyebrow">2 ИЗ 3 · РАЗЛОЖИ</p>
        <h1 class="mn-m2-title" id="mn-m2-categories-title">Куда это относится?</h1>
        <p class="mn-m2-lead">Выбери категории для операций. Здесь нет единственно правильной классификации: личный учёт может отличаться.</p>
        <div class="mn-m2-card mn-m2-category-card">
            <div class="mn-m2-transaction-list" id="mn-m2-category-list"></div>
            <div class="mn-m2-category-picker" id="mn-m2-category-picker">
                <p class="mn-m2-question" id="mn-m2-category-question">Выбери операцию выше.</p>
                <div class="mn-m2-category-options" id="mn-m2-category-options">
                    <button class="mn-m2-choice" type="button" data-category="food">Еда</button>
                    <button class="mn-m2-choice" type="button" data-category="transport">Транспорт</button>
                    <button class="mn-m2-choice" type="button" data-category="joy">Радость</button>
                    <button class="mn-m2-choice" type="button" data-category="necessary">Нужное</button>
                </div>
                <p class="mn-m2-muted">Кофе можно отнести к еде или радости — выбор повлияет на таблицу.</p>
            </div>
        </div>
        <div class="mn-m2-actions mn-m2-actions--split">
            <span class="mn-m2-muted" id="mn-m2-category-count">Разложено 0 из 0</span>
            <button class="mn-m2-button" id="mn-m2-build-table" type="button" disabled>Собрать таблицу 📊</button>
        </div>
    </section>

    <section class="mn-m2-screen" id="mn-m2-quiz" aria-labelledby="mn-m2-quiz-title">
        <p class="mn-m2-eyebrow">ШАГ 3 ИЗ 3 · ТАБЛИЦА</p>
        <h1 class="mn-m2-title" id="mn-m2-quiz-title">Таблица собралась сама</h1>
        <p class="mn-m2-lead">Посмотри, как распределились расходы, и ответь на три вопроса учёта.</p>
        <div class="mn-m2-card">
            <div class="mn-m2-category-totals" id="mn-m2-category-totals"></div>
            <div class="mn-m2-total-line"><span>Всего расходов</span><strong id="mn-m2-expense-total">—</strong></div>
        </div>
        <div class="mn-m2-card mn-m2-quiz-card">
            <fieldset class="mn-m2-question-block">
                <legend>1. Какой источник принёс больше всего?</legend>
                <div class="mn-m2-answer-list" id="mn-m2-income-answers"></div>
                <p class="mn-m2-inline-feedback" id="mn-m2-income-feedback" aria-live="polite"></p>
            </fieldset>
            <fieldset class="mn-m2-question-block">
                <legend>2. Куда ушло больше всего?</legend>
                <div class="mn-m2-category-options" id="mn-m2-largest-answers"></div>
                <p class="mn-m2-inline-feedback" id="mn-m2-largest-feedback" aria-live="polite"></p>
            </fieldset>
            <div class="mn-m2-question-block">
                <label for="mn-m2-remaining-answer">3. Что осталось (кроме цели)?</label>
                <div class="mn-m2-number-wrap"><input id="mn-m2-remaining-answer" type="number" min="0" step="1" inputmode="numeric" placeholder="Сумма в рублях"><span>₽</span></div>
                <p class="mn-m2-inline-feedback" id="mn-m2-remaining-feedback" aria-live="polite"></p>
            </div>
            <div class="mn-m2-quiz-feedback" id="mn-m2-quiz-feedback" aria-live="polite"></div>
        </div>
        <div class="mn-m2-actions"><button class="mn-m2-button" id="mn-m2-check-quiz" type="button">Проверить 📊</button><p class="mn-m2-footnote">Ошибся? Подскажем, где посмотреть. Попыток сколько угодно.</p></div>
    </section>

    <section class="mn-m2-screen" id="mn-m2-result" aria-labelledby="mn-m2-result-title">
        <div class="mn-m2-result-cat" aria-hidden="true">😸</div>
        <h1 class="mn-m2-title" id="mn-m2-result-title">Теперь всё видно!</h1>
        <p class="mn-m2-result-lead" id="mn-m2-result-lead"></p>
        <div class="mn-m2-tip mn-m2-result-insight"><span aria-hidden="true">📊</span><p id="mn-m2-result-insight"></p></div>
        <div class="mn-m2-next-week">
            <p class="mn-m2-eyebrow">РЕШИ САМ · СЛЕДУЮЩАЯ НЕДЕЛЯ</p>
            <h2>Что поменяешь?</h2>
            <div class="mn-m2-next-options" id="mn-m2-next-options"></div>
        </div>
        <div class="mn-m2-badges" id="mn-m2-badges"></div>
        <p class="mn-m2-feedback" id="mn-m2-next-feedback" aria-live="polite"></p>
        <div class="mn-m2-result-actions">
            <button class="mn-m2-button mn-m2-button--secondary" id="mn-m2-replay" type="button">Разобрать эту неделю ещё раз</button>
            <button class="mn-m2-button" id="mn-m2-continue" type="button">Продолжить курс →</button>
        </div>
    </section>
</div>
