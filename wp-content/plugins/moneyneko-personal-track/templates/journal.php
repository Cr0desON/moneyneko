<?php
namespace MoneyNeko\Track;

defined( 'ABSPATH' ) || exit;
?>
<section class="mn-track mn-journal" data-level="<?php echo (int) $state['level']; ?>" aria-labelledby="mn-track-title">
    <header class="journal-head">
        <h1 id="mn-track-title">Личный трек</h1>
        <svg viewBox="0 0 56 56" aria-hidden="true">
            <g transform="rotate(-17 28 28)" stroke="#655d4d" stroke-width="1.5">
                <rect x="11" y="9" width="35" height="41" rx="3" fill="#e1cba5"/>
                <rect x="10" y="6" width="35" height="41" rx="3" fill="#fffaf0"/>
                <path d="M11 7h8v39h-8z" fill="#b9dbe1"/>
                <path d="M7 13h7M7 20h7M7 27h7M7 34h7M7 41h7"/>
                <rect x="23" y="14" width="17" height="10" rx="1" fill="#f3ede1"/>
                <path d="M26 17h11m-11 4h7"/>
            </g>
        </svg>
    </header>
    <div id="journal-status" role="status">Загружаем записи…</div>
    <div id="journal-error" role="alert" hidden></div>
    <button type="button" id="journal-retry" hidden>Попробовать ещё раз</button>
    <?php include __DIR__ . '/goal.php'; ?>
    <div id="journal-week" data-screen hidden>
        <div class="journal-balance">
            <label for="journal-period">Остаток за неделю</label>
            <select id="journal-period" aria-label="Выбери неделю"></select>
            <strong id="journal-total"></strong>
            <div class="journal-totals">
                <span>Доходы <b id="journal-income"></b></span>
                <span>Расходы <b id="journal-expenses"></b></span>
            </div>
        </div>
        <div class="journal-goal">
            <div class="journal-progress">
                <strong id="journal-goal-title">Моя цель</strong>
                <div id="journal-progress" hidden>
                    <progress id="journal-percent" max="100" aria-label="Прогресс накоплений"></progress>
                    <span id="journal-deadline"></span>
                </div>
            </div>
            <button type="button" id="journal-choose">Добавить цель</button>
            <p id="journal-forecast" hidden></p>
        </div>
        <div class="journal-heading">
            <h2>Записи за неделю</h2>
            <button type="button" id="journal-add">＋ Добавить</button>
        </div>
        <table class="journal-table" aria-label="Доходы и расходы за неделю">
            <thead><tr><th scope="col">Операция</th><th scope="col">Категория</th><th scope="col">Сумма</th></tr></thead>
            <tbody id="journal-rows"></tbody>
        </table>
        <p id="journal-tip" hidden>Нажми на запись, чтобы изменить или удалить её.</p>
        <details class="journal-plan">
            <summary>План и итоги</summary>
            <?php if ( 'unavailable' === $state['reason'] ) : ?>
                <p>Не удалось проверить прогресс. Попробуй позже.</p>
            <?php else : ?>
                <p><strong>Категории и план недели.</strong> <?php echo $state['level'] >= PLANNING ? 'Условие выполнено.' : 'Пройди тренажёр третьей темы первого модуля.'; ?></p>
                <p><strong>Неделя применения и итоги.</strong> <?php echo $state['level'] >= APPLICATION ? 'Условие выполнено.' : 'Сдай тест первого модуля.'; ?></p>
            <?php endif; ?>
        </details>
    </div>
    <div id="journal-entry" data-screen hidden>
        <button type="button" class="journal-back" data-back>← В личный трек</button>
        <h2 id="journal-entry-heading" tabindex="-1">Новая операция</h2>
        <form id="journal-operation" class="journal-form" method="post" autocomplete="off">
            <label>Вид операции
                <select name="kind">
                    <option value="expense">Расход</option>
                    <option value="income">Доход</option>
                </select>
            </label>
            <label><span id="journal-title-label">Название расхода</span>
                <input name="title" type="text" required maxlength="150" pattern=".*\S.*">
            </label>
            <label>Сумма, ₽
                <input name="amount" inputmode="decimal" placeholder="0,00" required maxlength="22">
            </label>
            <label>Дата
                <input name="occurred_on" type="date" min="1000-01-01" max="9999-12-31" required>
            </label>
            <div class="journal-actions">
                <button type="submit">Сохранить</button>
                <button type="button" id="journal-delete" hidden>Удалить запись</button>
            </div>
        </form>
    </div>
</section>
