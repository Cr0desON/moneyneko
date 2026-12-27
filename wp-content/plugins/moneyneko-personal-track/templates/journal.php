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
    <?php include __DIR__ . '/savings.php'; ?>
    <div id="journal-opening" data-screen hidden>
        <h2 tabindex="-1">Сколько денег было до первой записи?</h2>
        <p>Укажи свободные деньги на момент начала учёта. Не включай накопления на цель и доходы, которые уже есть в таблице.</p>
        <form class="journal-form" id="journal-initial" autocomplete="off" method="post">
            <label>Начальный баланс, ₽
                <input name="amount" required inputmode="decimal" maxlength="22" placeholder="0,00">
            </label>
            <div class="journal-actions">
                <button type="submit">Сохранить баланс</button>
                <button type="button" class="journal-back" id="journal-opening-cancel">Пропустить</button>
            </div>
        </form>
        <p>Если изменить эту сумму, баланс пересчитается за все недели. На доходы и план это не повлияет.</p>
    </div>
    <div id="journal-week" data-screen hidden>
        <div class="journal-balance">
            <span class="journal-balance-title" id="journal-balance-label">Доступный баланс</span>
            <div class="journal-periods" role="group" aria-label="Выбор недели">
                <button type="button" id="journal-earlier" aria-label="Предыдущая неделя">‹</button>
                <button type="button" id="journal-period" aria-haspopup="dialog" aria-controls="journal-calendar">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <rect x="3" y="5" width="18" height="16" rx="3"/>
                        <path d="M7 3v4m10-4v4M3 10h18M8 15h3"/>
                    </svg>
                    <span><small id="journal-relative"></small><span id="journal-dates"></span></span>
                </button>
                <button type="button" id="journal-later" aria-label="Неделей позже">›</button>
            </div>
            <strong id="journal-total"></strong>
            <div class="journal-totals">
                <span>На начало недели <b id="journal-before"></b></span>
                <span>Доходы <b id="journal-income"></b></span>
                <span>Расходы <b id="journal-expenses"></b></span>
                <span hidden>В копилку <b id="journal-deposits"></b></span>
                <span hidden>Из копилки <b id="journal-refunds"></b></span>
            </div>
            <div class="journal-wallet-note">
                <small id="journal-projection"></small>
                <button type="button" class="journal-back" id="journal-opening-edit">Начальный баланс</button>
            </div>
        </div>
        <dialog id="journal-calendar" aria-labelledby="journal-calendar-title">
            <div class="journal-picker-head">
                <h2 id="journal-calendar-title">Выбери неделю</h2>
                <button type="button" id="journal-close" aria-label="Закрыть">×</button>
            </div>
            <div class="journal-months" id="journal-months">
                <button type="button" id="journal-prev-month" aria-label="Предыдущий месяц">‹</button>
                <select id="journal-month" aria-label="Месяц"></select>
                <select id="journal-year" aria-label="Год"></select>
                <button type="button" id="journal-next-month" aria-label="Следующий месяц">›</button>
            </div>
            <div id="journal-weeks" aria-live="polite"></div>
            <button type="button" id="journal-current">К текущей неделе</button>
        </dialog>
        <div class="journal-goal">
            <div class="journal-progress">
                <strong id="journal-goal-title">Моя цель</strong>
                <div id="journal-progress" hidden>
                    <progress id="journal-percent" max="100" aria-label="Прогресс накоплений"></progress>
                    <span id="journal-deadline"></span>
                    <small class="journal-savings-hint" id="journal-remaining"></small>
                </div>
            </div>
            <button type="button" id="journal-choose">Добавить цель</button>
            <div class="journal-actions" id="journal-savings" hidden>
                <button type="button" id="journal-deposit">＋ Отложить деньги</button>
                <button type="button" id="journal-withdraw" class="journal-back">Вернуть на баланс</button>
            </div>
            <div class="journal-celebration" id="journal-complete" hidden>
                <?php $cat = is_file( ABSPATH . 'image/emotions/радость.png' ) ? '/image/emotions/радость.png' : '/image/funcat.png'; ?>
                <img alt="Грош" src="<?php echo esc_url( home_url( $cat ) ); ?>" width="76" height="76">
                <div>
                    <h2>Ты достиг цели!</h2>
                    <p>Пора осуществить задуманное. Если хочешь накопить больше, увеличь сумму цели.</p>
                </div>
                <div class="journal-actions">
                    <button type="button" id="journal-spend">Использовать накопления</button>
                    <button type="button" class="journal-back" id="journal-continue">Продолжить копить</button>
                </div>
            </div>
            <p id="journal-forecast" hidden></p>
        </div>
        <?php if ( $state['level'] >= APPLICATION ) : ?>
            <div class="journal-application" id="journal-application" hidden>
                <strong>Неделя применения</strong>
                <span id="journal-reminder"></span>
                <button type="button" class="journal-back" id="journal-to-review">К итогам ↓</button>
            </div>
        <?php endif; ?>
        <div class="journal-heading">
            <h2>Записи за неделю</h2>
            <button type="button" id="journal-add">＋ Добавить</button>
        </div>
        <table class="journal-table" aria-label="Операции за неделю">
            <thead><tr><th scope="col">Операция</th><th scope="col">Категория</th><th scope="col">Сумма</th></tr></thead>
            <tbody id="journal-rows"></tbody>
        </table>
        <p id="journal-tip" hidden>Нажми на доход или расход, чтобы изменить или удалить запись.</p>
        <details class="journal-plan">
            <summary>План и итоги</summary>
            <?php if ( $state['level'] < PLANNING ) : ?>
                <p><?php echo 'unavailable' === $state['reason'] ? 'Не удалось проверить прогресс. Попробуй позже.' : 'Чтобы распределять расходы и составлять план, пройди тренажёр третьей темы первого модуля.'; ?></p>
            <?php else : ?>
                <?php include __DIR__ . '/planning.php'; ?>
                <section id="journal-breakdown">
                    <h3>Разбивка по категориям</h3>
                    <div id="journal-groups"></div>
                    <p id="journal-unassigned" hidden>Чтобы распределить старые расходы, нажми на запись в таблице и выбери категорию.</p>
                </section>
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
                <input name="occurred_on" type="date" min="1000-01-06" required>
            </label>
            <?php if ( $state['level'] >= PLANNING ) : ?>
                <label id="journal-category">Категория расхода
                    <select name="category">
                        <option value="">Без категории</option>
                        <?php foreach ( CATEGORIES as $key => $label ) : ?>
                            <option value="<?php echo esc_attr( $key ); ?>"><?php echo esc_html( $label ); ?></option>
                        <?php endforeach; ?>
                    </select>
                </label>
            <?php endif; ?>
            <div class="journal-actions">
                <button type="submit">Сохранить</button>
                <button type="button" id="journal-delete" hidden>Удалить запись</button>
            </div>
        </form>
    </div>
</section>
