<?php
defined( 'ABSPATH' ) || exit;
?>
<dialog class="journal-dialog" id="journal-transfer" aria-labelledby="journal-transfer-heading">
    <h2 id="journal-transfer-heading"></h2>
    <p id="journal-limit"></p>
    <form class="journal-form" id="journal-transfer-form" method="post" autocomplete="off">
        <label id="journal-amount-label">Сумма перевода, ₽
            <input name="amount" required maxlength="22" inputmode="decimal" placeholder="0,00" autofocus>
        </label>
        <div id="journal-quick"></div>
        <div class="journal-preview" aria-live="polite">
            <span>На балансе останется <b id="journal-after-wallet"></b></span>
            <span>В копилке будет <b id="journal-after-goal"></b></span>
        </div>
        <small id="journal-transfer-note"></small>
        <div class="journal-actions">
            <button type="submit" id="journal-confirm"></button>
            <button type="button" class="journal-back" id="journal-cancel">Отмена</button>
        </div>
    </form>
</dialog>
