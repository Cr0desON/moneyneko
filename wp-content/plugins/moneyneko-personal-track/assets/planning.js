'use strict';
// Состояние плана относится только к выбранной неделе.
window.mnTrackPlanning = function ({ get, money, rubles, range, date, readMoney, save, loadWeek }) {
    let week;
    let choices;
    let target;
    let next;
    const legacyDraft = () => !!week.plan && week.plan.basis !== 'expenses';
    const rate = get('percent-cut');
    const chosen = () => choices.filter(item => item.input.checked);
    const formatPeriod = start => range(start, date(week.today).getUTCFullYear());

    function renderChoices() {
        choices = [];
        const selected = week.plan?.items || [];
        for (const key of ['optional', 'desired']) {
            const group = get(key);
            group.replaceChildren();
            const expenses = week.entries.filter(item => item.category === key && item.kind === 'expense');
            group.hidden = expenses.length === 0;
            if (group.hidden) continue;
            const title = document.createElement('strong');
            title.textContent = key === 'optional' ? 'Убрать полностью' : 'Сократить частично';
            group.append(title);
            for (const item of expenses) {
                const label = document.createElement('label');
                const input = document.createElement('input');
                input.type = 'checkbox';
                input.checked = selected.some(old => old.id === Number(item.id) && old.category === key);
                input.addEventListener('change', update);
                const name = document.createElement('span');
                name.textContent = item.title + ' · ' + item.occurred_on.slice(5).split('-').reverse().join('.');
                const amount = document.createElement('b');
                amount.textContent = money(item.amount);
                label.append(input, name, amount);
                group.append(label);
                choices.push({ input, item });
            }
        }
        rate.value = week.plan?.percent ?? 0;
        get('rate').hidden = get('desired').hidden;
        get('plan-empty').hidden = !!choices.length;
        get('estimate').hidden = !choices.length;
        update();
    }

    function showShortfall(budget) {
        const warning = get('warning');
        const available = week.wallet.today;
        warning.hidden = legacyDraft() || week.start !== week.window.current || budget <= available;
        warning.textContent = warning.hidden ? '' : 'Сейчас доступно ' + money(available)
            + '. Для такого бюджета понадобится ещё ' + money(budget - available)
            + '. План можно сохранить, если ожидаешь поступления.';
    }

    function update() {
        const percent = Number(rate.value);
        get('rate-label').value = percent + '%';
        let reduction = 0;
        let potential = 0;
        for (const { input, item } of choices) {
            const cut = item.category === 'optional' ? Number(item.amount) : Math.round(item.amount * percent / 100);
            potential += cut;
            if (input.checked) reduction += cut;
        }
        get('potential').textContent = money(potential);
        get('reduction').textContent = money(reduction);
        const legacy = legacyDraft();
        get('base-label').textContent = legacy ? 'Остаток недели' : 'Расходы недели';
        get('base').textContent = money(legacy ? week.balance : week.expenses);
        get('target-label').textContent = legacy ? 'Ожидаемый остаток' : 'План расходов';
        target = legacy ? week.balance + reduction : week.expenses - reduction;
        showShortfall(target);
        get('target').textContent = money(target);
        if (get('launch')) get('launch').disabled = !reduction;
        const plan = week.plan;
        const saved = plan && plan.baseline === (legacy ? week.balance : week.expenses) && plan.percent === percent
            && plan.reduction === reduction && plan.items.length === chosen().length
            && chosen().every(({ item }) => plan.items.some(old => old.id === Number(item.id)
                && old.category === item.category && old.title === item.title && old.amount === Number(item.amount)));
        get('draft-status').textContent = saved ? 'План сохранён' : (plan ? 'План изменился. Сохрани его ещё раз.' : '');
        if (get('launch') && !reduction) get('draft-status').textContent = 'Для перехода выбери хотя бы одно сокращение.';
    }

    function savePlan(launch) {
        const data = {
            start: week.start,
            percent: Number(rate.value),
            ids: chosen().map(({ item }) => Number(item.id)),
            revision: week.plan?.revision,
            launch, target
        };
        save(mnJournal.plan, 'PUT', data, launch ? next : week.start, launch ? null : 'plan');
    }

    rate.addEventListener('input', update);
    get('save-plan').addEventListener('click', () => savePlan(false));
    get('launch')?.addEventListener('click', () => savePlan(true));
    get('resume').addEventListener('click', () => loadWeek(next));
    get('previous')?.addEventListener('click', () => loadWeek(date(week.start, -7).toISOString().slice(0, 10), 'plan'));
    get('to-review')?.addEventListener('click', () => focus('review'));

    function changes(node, plan) {
        node.replaceChildren();
        for (const item of plan.items) {
            if (!item.cut) continue;
            const line = document.createElement('p');
            line.textContent = item.category === 'optional'
                ? 'Убрать «' + item.title + '» · ' + money(item.amount)
                : 'Сократить «' + item.title + '» на ' + plan.percent + '% · ' + money(item.cut);
            node.append(line);
        }
    }

    function compare(amount, reference) {
        if (!amount) return 'На уровне ' + reference;
        return 'На ' + money(Math.abs(amount)) + (amount > 0 ? ' выше ' : ' ниже ') + reference;
    }

    const form = get('questionnaire');
    function reasonFields() {
        const fields = form.elements;
        const no = fields.followed.value === 'no';
        const custom = no && fields.reason.value === 'other';
        get('reason').hidden = fields.reason.disabled = !no;
        get('note').hidden = fields.note.disabled = !custom;
    }

    function renderReview(editing = false) {
        const { result, changed } = week.application;
        const answers = result?.answers;
        const done = !!result && !changed && !editing;
        const fields = form.elements;
        get('outdated').hidden = !changed;
        get('result').hidden = !done;
        form.hidden = done || !week.entries.length;
        get('cancel-review').hidden = !editing;
        fields.removed.value = answers?.removed ?? '';
        fields.saved.value = answers ? rubles(answers.saved) : '';
        fields.saved.setCustomValidity('');
        fields.followed.value = answers ? (answers.followed ? 'yes' : 'no') : '';
        fields.reason.value = answers?.reason || '';
        fields.note.value = answers?.note || '';
        reasonFields();
        if (done) {
            const reason = answers.note || fields.reason.selectedOptions[0].textContent;
            const verdict = answers.followed ? 'План удалось соблюдать.'
                : 'Соблюдать план не получилось. ' + (answers.note ? '«' + reason + '»' : reason) + '.';
            get('answers').textContent = 'Убрано необязательных трат — ' + answers.removed +
                '. Экономия по твоей оценке — ' + money(answers.saved) + '. ' + verdict;
            get('task').textContent = result.task;
            get('repeat').textContent = week.plan?.started ? 'К следующей неделе' : 'Составить новый план';
        }
    }

    form?.addEventListener('change', reasonFields);
    form?.addEventListener('submit', event => {
        event.preventDefault();
        const fields = form.elements;
        const saved = readMoney(fields.saved, true);
        if (saved === null) return;
        const { result, plan } = week.application;
        const answers = {
            start: plan.start,
            revision: result?.revision || plan.revision,
            income: week.income,
            expenses: week.expenses,
            removed: fields.removed.valueAsNumber,
            saved,
            followed: fields.followed.value === 'yes',
            reason: fields.reason.disabled ? '' : fields.reason.value,
            note: fields.note.disabled ? '' : fields.note.value
        };
        save(mnJournal.review, 'PUT', answers, week.start, 'review');
    });
    get('edit-review')?.addEventListener('click', () => {
        renderReview(true);
        form.elements.removed.focus();
    });
    get('cancel-review')?.addEventListener('click', () => renderReview());
    get('repeat')?.addEventListener('click', () => week.plan?.started ? loadWeek(next) : focus('plan'));

    function expenseSummary({ vs_plan: margin, vs_prior: saving }) {
        if (margin > 0) return 'План выполнен! Потрачено на ' + money(margin) + ' меньше плана и на '
            + money(saving) + ' меньше, чем на прошлой неделе.';
        if (margin === 0) return 'Точно по плану! Расходы снизились на ' + money(saving) + '.';
        const excess = 'План превышен на ' + money(-margin) + '. ';
        if (saving > 0) return excess + 'При этом расходы сократились на ' + money(saving) + '.';
        if (saving === 0) return excess + 'Расходы остались на уровне прошлой недели.';
        return excess + 'Потрачено на ' + money(-saving) + ' больше, чем на прошлой неделе. Проверь, какие траты выросли.';
    }

    function renderApplication() {
        if (!get('application')) return;
        const application = week.application;
        get('no-plan').hidden = !!application;
        get('comparison').hidden = !application;
        get('application').hidden = !application;
        if (!application) return;
        const { plan, comparison } = application;
        const expenses = plan.basis === 'expenses';
        const done = application.result && !application.changed;
        get('reminder').textContent = done ? 'Итоги подведены. Посмотри следующее задание.'
            : (expenses ? 'Бюджет расходов — ' : 'Плановый остаток — ') + money(plan.target) + '. Записывай все операции, даже незапланированные.';
        get('review-period').textContent = (expenses ? 'Сравниваем расходы за ' : 'Сравниваем остаток по прежним правилам за ') + formatPeriod(week.start) + ' с планом по записям за ' + formatPeriod(plan.start) + '.';
        changes(get('changes'), plan);
        get('prior').textContent = money(plan.baseline);
        get('expected').textContent = money(plan.target);
        get('actual').textContent = week.entries.length ? money(comparison.actual) : 'Нет записей';
        get('difference').textContent = week.entries.length
            ? (expenses ? expenseSummary(comparison)
                : compare(comparison.vs_plan, 'плана') + '. ' + compare(comparison.vs_prior, 'остатка прошлой недели') + '.')
            : 'Добавь фактические доходы и расходы через «＋ Добавить».';
        renderReview();
    }

    function updateWindow() {
        const canPlan = next <= week.window.next;
        get('plan').hidden = !canPlan;
        get('plan-later').hidden = canPlan;
        if (!week.plan?.started && target !== undefined) showShortfall(target);
        if (get('previous')) {
            const first = week.start === week.window.first;
            get('previous').hidden = first;
            get('no-plan').querySelector('p').textContent = first
                ? 'Начни с плана на следующую неделю. Итоги появятся после перехода к ней.'
                : 'На эту неделю нет плана. Его можно составить по записям предыдущей недели.';
            get('repeat').hidden = !canPlan;
        }
    }

    function render(data) {
        week = data;
        next = date(week.start, 7).toISOString().slice(0, 10);
        const started = !!week.plan?.started;
        updateWindow();
        get('draft').hidden = started;
        get('started').hidden = !started;
        if (started) {
            get('plan-when').textContent = (legacyDraft() ? 'Прежний план по остатку на ' : 'План расходов на ') + formatPeriod(next) + ' зафиксирован.';
            get('fixed-plan').textContent = (legacyDraft() ? 'Ожидаемый остаток — ' : 'План расходов — ') + money(week.plan.target) + '.';
            changes(get('fixed-items'), week.plan);
            get('resume').hidden = !get('application');
        } else {
            get('plan-when').textContent = (legacyDraft() ? 'Ранее созданный план по остатку. ' : '') + 'По записям за ' + formatPeriod(week.start) + ' составь план на ' + formatPeriod(next) + '.';
            renderChoices();
        }
        renderApplication();
        const review = get('review');
        const plan = get('plan');
        if (week.application) plan.before(review);
        else plan.after(review);
    }

    function focus(section) {
        const node = get(section);
        node.closest('details').open = true;
        node.scrollIntoView({ block: 'start' });
        node.focus({ preventScroll: true });
    }

    return { render, focus, updateWindow };
};
