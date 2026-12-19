<?php
namespace MoneyNeko\Track;

defined( 'ABSPATH' ) || exit;
?>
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
                <div><dt>Потенциал сокращения</dt><dd id="journal-potential"></dd></div>
                <div><dt>Экономия по плану</dt><dd id="journal-reduction"></dd></div>
                <div><dt>Ожидаемый остаток</dt><dd id="journal-target"></dd></div>
            </dl>
            <p>Потенциал учитывает все необязательные расходы и выбранный процент от всех желательных. План учитывает только отмеченные записи.</p>
            <div class="journal-actions">
                <button type="button" id="journal-save-plan">Сохранить план</button>
                <span id="journal-draft-status" role="status"></span>
            </div>
        </div>
    </div>
</section>
