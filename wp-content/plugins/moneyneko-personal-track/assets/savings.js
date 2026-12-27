'use strict';

window.mnTrackSavings = function ({ get, money, rubles, readMoney, save }) {
    const dialog = get('transfer');
    const form = get('transfer-form');
    const field = form.elements.amount;
    let week, kind, limit, fromReview;

    function preview() {
        if (kind === 'close' || kind === 'spend') return;
        const raw = field.value.trim().replace(/\s/g, '').replace(',', '.');
        const [whole, fraction = ''] = raw.split('.');
        const amount = Number(whole + fraction.padEnd(2, '0'));
        const ok = /^\d+(?:\.\d{1,2})?$/.test(raw) && amount > 0 && amount <= limit;
        const change = kind === 'deposit' ? amount : -amount;
        get('after-wallet').textContent = ok ? money(week.wallet.today - change) : '—';
        get('after-goal').textContent = ok ? money(week.goal.saved + change) : '—';
        get('transfer-note').textContent = amount > limit ? 'Можно перевести не больше ' + money(limit) + '.'
            : 'Перевод пройдёт сегодняшней датой и не повлияет на доходы или расходы.';
    }

    function choose(amount) {
        field.value = rubles(amount);
        field.setCustomValidity('');
        preview();
    }

    function open(action, offer = false, fill = false) {
        fromReview = offer;
        const { goal, wallet } = week;
        kind = action;
        const archive = kind === 'close' || kind === 'spend';
        get('amount-label').hidden = field.disabled = archive;
        get('quick').hidden = archive;
        if (archive) {
            const spend = kind === 'spend';
            get('transfer-heading').textContent = (spend ? 'Использовать накопления' : 'Закрыть цель') + ' «' + goal.title + '»?';
            get('limit').textContent = spend
                ? 'Записать покупку на ' + money(goal.saved) + ' за счёт копилки? Доступный баланс не изменится.'
                : 'Цель закроется. На баланс вернётся ' + money(goal.saved) + '.';
            get('confirm').textContent = spend ? 'Подтвердить покупку' : 'Закрыть цель';
            get('after-wallet').textContent = money(wallet.today + (spend ? 0 : goal.saved));
            get('after-goal').textContent = money(0);
            get('transfer-note').textContent = 'Операция сохранится в истории за сегодня. Отменить закрытие цели нельзя.';
            dialog.showModal();
            return;
        }
        const deposit = kind === 'deposit';
        limit = deposit ? Math.min(wallet.today, goal.target - goal.saved) : goal.saved;
        if (offer) limit = Math.min(limit, week.application.offer);
        if (limit <= 0) return;
        get('transfer-heading').textContent = (deposit ? 'Отложить на цель' : 'Вернуть с цели') + ' «' + goal.title + '»';
        get('limit').textContent = 'Доступно сегодня ' + money(wallet.today) + ' · В копилке ' + money(goal.saved)
            + (deposit ? ' · До цели ' + money(goal.target - goal.saved) : '');
        get('confirm').textContent = deposit ? 'Отложить' : 'Вернуть';
        field.value = '';
        field.setCustomValidity('');
        const quick = get('quick');
        quick.replaceChildren();
        for (const amount of [10000, 30000, 50000].filter(n => n < limit).concat(limit)) {
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = amount === limit ? 'Всё · ' + money(amount) : money(amount);
            button.addEventListener('click', () => choose(amount));
            quick.append(button);
        }
        if (fill) choose(limit);
        else preview();
        dialog.showModal();
    }

    get('spend').addEventListener('click', () => open('spend'));
    get('close-goal').addEventListener('click', () => open('close'));
    field.addEventListener('input', preview);
    get('cancel').addEventListener('click', () => dialog.close());
    get('deposit').addEventListener('click', () => open('deposit'));
    get('withdraw').addEventListener('click', () => open('withdraw'));
    form.addEventListener('submit', event => {
        event.preventDefault();
        if (!dialog.open) return;
        const amount = field.disabled ? week.goal.saved : readMoney(field);
        if (amount === null) return;
        if (!field.disabled && amount > limit) {
            field.setCustomValidity('Максимум ' + money(limit) + '. Нажми «Всё» или введи меньшую сумму.');
            field.reportValidity();
            return;
        }
        dialog.close();
        save(mnJournal.transfer, 'POST', {
            amount, kind, goal_id: week.goal.id,
            ...(fromReview ? { source_week: week.start } : {}),
            request_id: week.wallet.request_id, revision: week.wallet.revision
        }, week.today);
    });

    get('offer-all')?.addEventListener('click', () => open('deposit', true, true));
    get('offer-other')?.addEventListener('click', () => open('deposit', true));
    get('offer-later')?.addEventListener('click', () => { get('offer').hidden = true; });

    function render(data) {
        week = data;
        const { goal, wallet } = week;
        const offer = week.application?.offer;
        if (get('offer')) {
            get('offer').hidden = !offer;
            if (offer) {
                get('offer-title').textContent = 'Расходы снизились на ' + money(week.application.comparison.vs_prior) + '!';
                get('offer-description').textContent = 'Направить часть экономии на цель «' + goal.title
                    + '»? С учётом доступных денег и остатка до цели можно отложить до ' + money(offer) + '.';
                get('offer-all').textContent = 'Отложить ' + money(offer);
            }
        }
        get('savings').hidden = !goal;
        get('complete').hidden = !goal || goal.saved < goal.target;
        if (!goal) return;
        get('deposit').hidden = goal.saved >= goal.target;
        get('deposit').disabled = wallet.today <= 0;
        get('withdraw').disabled = !goal.saved;
        const note = wallet.today <= 0 && goal.saved < goal.target ? ' Для пополнения нужен положительный баланс.' : '';
        get('remaining').textContent = goal.saved < goal.target
            ? 'Осталось накопить ' + money(goal.target - goal.saved) + '.' + note
            : 'Вся сумма в копилке.';
        if (week.start > week.today || week.end < week.today) {
            get('remaining').textContent += ' Накопления показаны на сегодня.';
        }
    }

    return { render };
};
