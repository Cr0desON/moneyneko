<?php
namespace MoneyNeko\Track;

defined( 'ABSPATH' ) || exit;
?>
<p id="journal-plan-later" hidden>Составить новый план на неделю вперёд можно будет с понедельника.</p>
<section id="journal-plan" tabindex="-1">
    <h3>План недели</h3>
    <p id="journal-plan-when"></p>
    <div id="journal-draft">
        <p>Сначала выбери необязательные траты, от которых можно отказаться. Желательные можно уменьшить наполовину или меньше. Обязательные оставляем в бюджете.</p>
        <div id="journal-optional" class="journal-options"></div>
        <div id="journal-desired" class="journal-options"></div>
        <div id="journal-rate">
            <label for="journal-percent-cut">На сколько сократить выбранные желательные траты?</label>
            <div class="journal-slider">
                <input type="range" min="0" max="50" value="0" step="1" id="journal-percent-cut">
                <output for="journal-percent-cut" id="journal-rate-label">0%</output>
            </div>
        </div>
        <p id="journal-plan-empty" hidden>Добавь желательные или необязательные расходы либо укажи категории в существующих записях.</p>
        <div id="journal-estimate">
            <dl class="journal-figures">
                <div><dt id="journal-base-label">Расходы недели</dt><dd id="journal-base"></dd></div>
                <div><dt>Потенциал сокращения</dt><dd id="journal-potential"></dd></div>
                <div><dt>Экономия по плану</dt><dd id="journal-reduction"></dd></div>
                <div><dt id="journal-target-label">План расходов</dt><dd id="journal-target"></dd></div>
            </dl>
            <p id="journal-warning" role="status" hidden></p>
            <p>Потенциал учитывает все необязательные расходы и выбранный процент от всех желательных. План учитывает только отмеченные записи.</p>
            <div class="journal-actions">
                <button type="button" id="journal-save-plan">Сохранить план</button>
                <?php if ( $state['level'] >= APPLICATION ) : ?>
                    <button type="button" id="journal-launch">Перейти к неделе применения</button>
                <?php endif; ?>
                <span id="journal-draft-status" role="status"></span>
            </div>
            <?php if ( $state['level'] >= APPLICATION ) : ?>
                <p>При переходе зафиксируем план. Если позже изменить исходные записи, план останется прежним.</p>
            <?php endif; ?>
        </div>
    </div>
    <div id="journal-started" hidden>
        <p id="journal-fixed-plan"></p>
        <div id="journal-fixed-items" class="journal-changes"></div>
        <button type="button" id="journal-resume">Перейти к неделе применения</button>
    </div>
</section>
<section id="journal-review" tabindex="-1">
    <h3>Итоги недели</h3>
    <?php if ( $state['level'] < APPLICATION ) : ?>
        <p><?php echo 'unavailable' === $state['reason'] ? 'Не удалось проверить результат теста.' : 'Сдай тест первого модуля, чтобы перейти к неделе применения и сравнить план с фактом.'; ?></p>
    <?php else : ?>
        <div id="journal-no-plan">
            <p>На эту неделю нет плана. Его можно составить по записям предыдущей недели.</p>
            <button type="button" id="journal-previous">К предыдущей неделе</button>
        </div>
        <div id="journal-comparison" hidden>
            <p id="journal-review-period"></p>
            <div id="journal-changes" class="journal-changes"></div>
            <dl class="journal-figures">
                <div><dt>Прошлая неделя</dt><dd id="journal-prior"></dd></div>
                <div><dt>План</dt><dd id="journal-expected"></dd></div>
                <div><dt>Факт</dt><dd id="journal-actual"></dd></div>
            </dl>
            <p id="journal-difference"></p>
            <p id="journal-outdated" hidden>После подведения итогов суммы изменились. Проверь ответы и подведи итоги ещё раз.</p>
            <form class="journal-form" id="journal-questionnaire" method="post" autocomplete="off" hidden>
                <label>Сколько необязательных трат удалось убрать?
                    <input type="number" name="removed" min="0" step="1" inputmode="numeric" required placeholder="0">
                </label>
                <label>Экономия по твоей оценке, ₽
                    <input name="saved" inputmode="decimal" maxlength="22" required placeholder="0,00">
                </label>
                <label>Получилось жить по плану?
                    <select name="followed" required>
                        <option value="">Выбери ответ</option>
                        <option value="yes">Да</option>
                        <option value="no">Нет</option>
                    </select>
                </label>
                <label id="journal-reason" hidden>Что помешало?
                    <select name="reason" required disabled>
                        <option value="">Выбери причину</option>
                        <?php foreach ( REASONS as $key => $reason ) : ?>
                            <option value="<?php echo esc_attr( $key ); ?>"><?php echo esc_html( $reason ); ?></option>
                        <?php endforeach; ?>
                    </select>
                </label>
                <label id="journal-note" hidden>Что произошло?
                    <input type="text" name="note" pattern=".*\S.*" maxlength="300" required disabled>
                </label>
                <div class="journal-actions">
                    <button type="submit">Подвести итоги</button>
                    <button type="button" class="journal-back" id="journal-cancel-review" hidden>Отмена</button>
                </div>
            </form>
            <div id="journal-result" hidden>
                <p id="journal-answers"></p>
                <p>Твоя оценка экономии сохраняется отдельно. Для сравнения с планом используются записи в таблице.</p>
                <div class="journal-task">
                    <strong>Следующее задание</strong>
                    <p id="journal-task"></p>
                </div>
                <div id="journal-offer" hidden>
                    <strong id="journal-offer-title"></strong>
                    <p id="journal-offer-description"></p>
                    <div class="journal-actions">
                        <button type="button" id="journal-offer-all"></button>
                        <button type="button" class="journal-back" id="journal-offer-other">Выбрать сумму</button>
                        <button type="button" class="journal-back" id="journal-offer-later">Позже</button>
                    </div>
                </div>
                <div class="journal-actions">
                    <button type="button" id="journal-repeat">Составить новый план</button>
                    <button type="button" class="journal-back" id="journal-edit-review">Изменить ответы</button>
                </div>
            </div>
        </div>
    <?php endif; ?>
</section>
