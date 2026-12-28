(function () {
    'use strict';
    const root = document.querySelector('.mn-journal');
    if (!root) return;

    const get = name => root.querySelector('#journal-' + name);
    const status = get('status');
    const errorBox = get('error');
    const periods = window.mnTrackPeriods({ get, date, range, loadWeek });
    const dates = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', timeZone: 'UTC' });
    let week;
    let pending = false;
    let requestedDate;
    const operation = get('operation');
    let editing;
    let introShown = false;
    const goalForm = get('goal');
    const savings = window.mnTrackSavings({ get, money, rubles, readMoney, save });
    const planning = window.mnTrackPlanning?.({ get, money, rubles, range, date, readMoney, save, loadWeek });

    function show(screen) {
        errorBox.hidden = true;
        root.querySelectorAll('[data-screen]').forEach(node => { node.hidden = node !== get(screen); });
        const panel = root.closest('.mn-app-page-content');
        if (panel) panel.scrollTop = 0;
        const title = get(screen).querySelector('h2[tabindex]');
        if (title) title.focus({ preventScroll: true });
        root.dispatchEvent(new Event('mn-track-screen'));
    }

    root.querySelectorAll('[data-back]').forEach(button => {
        button.addEventListener('click', () => {
            if (pending) return;
            if (introShown && week.wallet.opening === null) editOpening();
            else show('week');
        });
    });

    function readMoney(input, allowZero = false) {
        const raw = input.value.trim().replace(/\s/g, '').replace(',', '.');
        const [whole, fraction = ''] = raw.split('.');
        const amount = Number(whole + fraction.padEnd(2, '0'));
        let error = '';
        if (!/^-?\d+(?:\.\d+)?$/.test(raw)) {
            error = 'Введи сумму цифрами, например 250,50.';
        } else if (fraction.length > 2) {
            error = 'После запятой можно указать не больше двух цифр.';
        } else if (raw.startsWith('-') || (!allowZero && amount === 0)) {
            error = allowZero ? 'Сумма не может быть отрицательной.' : 'Укажи сумму больше нуля.';
        } else if (!Number.isSafeInteger(amount)) {
            error = 'Максимальная сумма — ' + money(Number.MAX_SAFE_INTEGER) + '.';
        }
        input.setCustomValidity(error);
        if (error) input.reportValidity();
        return error ? null : amount;
    }

    function rubles(amount) {
        return money(amount).replace(/\s|₽/g, '');
    }

    root.addEventListener('input', event => {
        event.target.setCustomValidity('');
        if (event.target === goalForm.elements.saved) goalForm.elements.target.setCustomValidity('');
    });

    function describeOperation() {
        const income = operation.elements.kind.value === 'income';
        if (operation.elements.category) {
            get('category').hidden = income;
            operation.elements.category.disabled = income;
        }
        get('title-label').textContent = income ? 'Источник дохода' : 'Название расхода';
        operation.elements.title.placeholder = income ? 'Например, стипендия' : 'Например, продукты';
    }

    function edit(entry) {
        editing = entry;
        const fields = operation.elements;
        const thisWeek = week.today >= week.start && week.today <= week.end;
        fields.kind.value = entry ? entry.kind : 'expense';
        if (fields.category) fields.category.value = entry?.category || '';
        fields.title.value = entry ? entry.title : '';
        fields.amount.setCustomValidity('');
        fields.amount.value = entry ? rubles(entry.amount) : '';
        fields.occurred_on.value = entry ? entry.occurred_on : (thisWeek ? week.today : week.start);
        get('entry-heading').textContent = entry ? 'Изменить операцию' : 'Новая операция';
        get('delete').hidden = !entry;
        describeOperation();
        show('entry');
    }

    async function save(url, method, data, day, destination) {
        if (pending) return;
        pending = true;
        errorBox.hidden = true;
        root.inert = true;
        status.textContent = 'Сохраняем…';
        try {
            await request(url, method, data);
            await loadWeek(day, destination);
        } catch (error) {
            errorBox.textContent = error instanceof TypeError || error instanceof SyntaxError
                ? 'Не удалось подтвердить сохранение. Проверь подключение и обнови страницу.' : error.message;
            errorBox.hidden = false;
            errorBox.scrollIntoView({ block: 'nearest' });
        } finally {
            status.textContent = '';
            root.inert = false;
            pending = false;
        }
    }

    get('add').addEventListener('click', () => edit(null));
    operation.elements.kind.addEventListener('change', describeOperation);
    operation.addEventListener('submit', event => {
        event.preventDefault();
        const amount = readMoney(operation.elements.amount);
        if (amount === null) return;
        const data = Object.fromEntries(new FormData(operation));
        data.amount = amount;
        const url = editing ? mnJournal.entries + '/' + editing.id : mnJournal.entries;
        save(url, editing ? 'PUT' : 'POST', data, data.occurred_on);
    });
    get('delete').addEventListener('click', () => {
        if (editing && window.confirm('Удалить запись «' + editing.title + '»?')) {
            save(mnJournal.entries + '/' + editing.id, 'DELETE', undefined, week.start);
        }
    });

    function money(value) {
        const cents = String(Math.abs(value) % 100).padStart(2, '0');
        const whole = Math.floor(Math.abs(value) / 100).toLocaleString('ru-RU');
        return (value < 0 ? '−' : '') + whole + (cents === '00' ? '' : ',' + cents) + '\u00a0₽';
    }

    // Календарная дата сайта без смещения в часовой пояс устройства.
    function date(value, offset = 0) {
        const day = new Date(value + 'T00:00:00Z');
        day.setUTCDate(day.getUTCDate() + offset);
        return day;
    }

    function range(start, year) {
        const first = date(start);
        const last = date(start, 6);
        const months = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня',
            'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
        const same = first.getUTCMonth() === last.getUTCMonth();
        const from = first.getUTCDate() + (same ? '' : ' ' + months[first.getUTCMonth()])
            + (first.getUTCFullYear() !== last.getUTCFullYear() ? ' ' + first.getUTCFullYear() : '');
        const to = last.getUTCDate() + ' ' + months[last.getUTCMonth()];
        const showYear = last.getUTCFullYear() !== year || first.getUTCFullYear() !== year;
        return from + (same ? '–' : ' – ') + to + (showYear ? ' ' + last.getUTCFullYear() : '');
    }

    function weeksLabel(n) {
        const ending = new Intl.PluralRules('ru').select(n);
        const word = ending === 'one' ? 'неделя' : ending === 'few' ? 'недели' : 'недель';
        return n + ' ' + word;
    }

    function describeDeadline(goal) {
        const deadline = date(goal.deadline);
        const label = deadline.toLocaleDateString('ru-RU', { timeZone: 'UTC' });
        if (goal.forecast.status === 'reached') return 'Цель на ' + label;

        // Считаем календарные дни от сегодняшней даты сайта, в том числе в архиве.
        const days = (deadline - date(week.today)) / 86400000;
        if (days < 0) return 'Срок истёк ' + label;
        if (days === 0) return 'Срок цели — сегодня, ' + label;

        const parts = [];
        if (days >= 7) parts.push(weeksLabel(Math.floor(days / 7)));
        const rest = days % 7;
        if (rest) parts.push(rest + (rest === 1 ? ' день' : rest < 5 ? ' дня' : ' дней'));
        return 'До ' + label + ' — ' + parts.join(' ');
    }

    function describeForecast(goal) {
        const forecast = goal.forecast;
        if (forecast.status === 'reached') return '';
        if (forecast.status === 'empty') return 'Для прогноза нужны записи хотя бы за два дня этого месяца или за каждую из четырёх прошлых недель.';
        const source = forecast.source === 'weeks' ? 'за последние четыре полные недели' : 'за текущий месяц';
        if (forecast.status === 'shortfall') {
            const reason = 'Доходы ' + source + ' не превышают расходы, поэтому срок накопления пока нельзя оценить.';
            return week.wallet.today > 0 ? reason + ' Ты можешь отложить деньги из доступного баланса.' : reason;
        }
        let text = 'Если откладывать свободные деньги, для накопления ещё ' + money(goal.target - goal.saved) + ' понадобится примерно '
            + weeksLabel(forecast.weeks) + '. Расчёт по доходам и расходам ' + source + '.';
        if (forecast.change) {
            const direction = forecast.change < 0 ? 'короче' : 'дольше';
            text += ' По сравнению с прогнозом за месяц срок стал ' + direction + ' на ' + Math.abs(forecast.change) + ' нед.';
        }
        return text;
    }

    function renderGoal() {
        savings.render(week);
        const goal = week.goal;
        get('choose').textContent = goal ? 'Изменить цель' : 'Добавить цель';
        get('goal-title').textContent = goal ? goal.title + ' — ' + money(goal.saved) + ' из ' + money(goal.target) : 'Моя цель';
        get('progress').hidden = !goal;
        get('forecast').hidden = !goal || goal.saved >= goal.target;
        if (!goal) return;
        get('percent').value = goal.percent;
        get('deadline').textContent = goal.percent + '% · ' + describeDeadline(goal);
        get('forecast').textContent = describeForecast(goal);
    }

    function editGoal(title) {
        const goal = week.goal;
        const fields = goalForm.elements;
        fields.title.value = goal ? goal.title : title;
        fields.target.value = goal ? rubles(goal.target) : '';
        fields.deadline.value = goal ? goal.deadline : '';
        fields.saved.closest('label').hidden = !week.can_seed;
        fields.saved.value = '0';
        get('close-goal').hidden = !goal;
        get('goal-note').textContent = !week.can_seed ? 'Сумму накоплений можно менять через пополнение и возврат.'
            : 'Укажи только накопления, которые не входят в начальный баланс.';
        fields.target.setCustomValidity('');
        fields.saved.setCustomValidity('');
        get('cancel-goal').textContent = goal ? '← В личный трек' : '← К выбору цели';
        show('parameters');
    }

    get('continue').addEventListener('click', () => {
        editGoal();
        goalForm.elements.target.focus();
        goalForm.elements.target.select();
    });
    get('start').addEventListener('click', () => show('presets'));
    get('choose').addEventListener('click', () => week.goal ? editGoal() : show('presets'));
    get('cancel-goal').addEventListener('click', () => show(week.goal ? 'week' : 'presets'));
    root.querySelectorAll('[data-preset]').forEach(button => {
        button.addEventListener('click', () => editGoal(button.dataset.preset));
    });
    goalForm.addEventListener('submit', event => {
        event.preventDefault();
        const fields = goalForm.elements;
        const target = readMoney(fields.target);
        if (target === null) return;
        const saved = fields.saved.value.trim() ? readMoney(fields.saved, true) : 0;
        if (saved === null) return;
        if (target < (week.goal?.saved ?? saved)) {
            fields.target.setCustomValidity('Сумма цели не может быть меньше уже отложенной.');
            fields.target.reportValidity();
            return;
        }
        save(mnJournal.goal, 'PUT', {
            title: fields.title.value.trim(), target, deadline: fields.deadline.value,
            revision: week.wallet.revision, ...(week.goal ? { id: week.goal.id } : { saved })
        }, week.start, introShown && week.wallet.opening === null ? 'opening' : null);
    });

    async function request(url, method = 'GET', data) {
        const headers = { 'X-WP-Nonce': mnJournal.nonce };
        if (data) headers['Content-Type'] = 'application/json';
        const response = await fetch(url, {
            method, headers, credentials: 'same-origin', cache: 'no-store',
            body: data ? JSON.stringify(data) : undefined
        });
        if (response.status === 204) return null;
        const result = await response.json();
        if (!response.ok) {
            throw new Error([401, 403].includes(response.status)
                ? 'Не удалось подтвердить доступ. Обнови страницу и войди снова.' : result.message);
        }
        return result;
    }

    function renderBreakdown() {
        if (!get('groups') || !week.categories) return;
        const groups = get('groups');
        groups.replaceChildren();
        get('unassigned').hidden = !week.categories.other.amount;
        if (!week.expenses) {
            groups.textContent = 'За эту неделю расходов нет.';
            return;
        }
        for (const [key, group] of Object.entries(week.categories)) {
            if (key === 'other' && !group.amount) continue;
            const line = document.createElement('div');
            const amount = document.createElement('strong');
            amount.textContent = money(group.amount) + ' · ' + group.share.toLocaleString('ru-RU') + '%';
            const bar = document.createElement('progress');
            bar.max = 100;
            bar.value = group.share;
            bar.setAttribute('aria-label', group.label);
            line.append(group.label, amount, bar);
            groups.append(line);
        }
    }

    let refreshTimer;
    let refreshAt;
    function renderWindow() {
        periods.render(week);
        operation.elements.occurred_on.max = week.window.last;
        clearTimeout(refreshTimer);
        const delay = week.window.refresh * 1000;
        refreshAt = Date.now() + delay;
        refreshTimer = setTimeout(refreshWindow, delay);
    }

    // В полночь обновляем срок цели и границы недель, не сбрасывая незавершённые формы.
    async function refreshWindow() {
        if (document.hidden || !week) return;
        const previous = week;
        refreshAt = Infinity;
        try {
            const latest = await request(mnJournal.entries);
            if (week !== previous) return;
            if (week.start < latest.window.first) {
                // У нового пользователя пустая прошлая неделя выпадает из списка.
                week = latest;
                renderWeek();
                return;
            }
            week.today = latest.today;
            week.window = latest.window;
            week.goal = latest.goal;
            // Не подменяем ревизию в открытой форме при изменениях в другой вкладке.
            if (week.wallet.revision !== latest.wallet.revision) {
                errorBox.textContent = 'Данные изменились в другой вкладке. Обнови страницу перед сохранением.';
                errorBox.hidden = false;
                return;
            }
            week.wallet.today = latest.wallet.today;
            renderWallet();
            renderWindow();
            renderGoal();
            planning?.updateWindow();
        } catch {
            if (week !== previous) return;
            refreshAt = Date.now() + 60000;
            refreshTimer = setTimeout(refreshWindow, 60000);
        }
    }
    document.addEventListener('visibilitychange', () => {
        if (!document.hidden && Date.now() >= refreshAt) refreshWindow();
    });

    const initial = get('initial');
    function editOpening() {
        introShown = false;
        const field = initial.elements.amount;
        field.value = week.wallet.opening === null ? '' : rubles(week.wallet.opening);
        field.setCustomValidity('');
        get('opening-cancel').textContent = week.wallet.opening === null ? 'Пропустить' : 'Отмена';
        show('opening');
    }

    get('opening-edit').addEventListener('click', editOpening);
    get('opening-cancel').addEventListener('click', () => show('week'));
    initial.addEventListener('submit', event => {
        event.preventDefault();
        const amount = readMoney(initial.elements.amount, true);
        if (amount !== null) save(mnJournal.opening, 'PUT', { amount, revision: week.wallet.revision }, week.start);
    });

    function renderWallet() {
        const { before, today, end, deposits, refunds, opening } = week.wallet;
        const future = week.start > week.today;
        const past = week.end < week.today;
        get('balance-label').textContent = future ? 'Прогноз на конец недели'
            : past ? 'Баланс на конец недели' : 'Доступно сегодня';
        get('total').textContent = money(future || past ? end : today);
        get('before').textContent = money(before);
        for (const [key, value] of Object.entries({ deposits, refunds })) {
            get(key).textContent = money(value);
            get(key).parentElement.hidden = !value;
        }
        get('opening-edit').textContent = opening === null ? 'Указать начальный баланс' : 'Начальный баланс · ' + money(opening);
        get('projection').textContent = future || past ? 'Доступно сегодня ' + money(today)
            : end !== today ? 'С учётом будущих записей к концу недели ' + money(end) : '';
    }

    function renderTransfer(row, entry) {
        const labels = { deposit: 'На цель', withdraw: 'Возврат с цели', close: 'Цель закрыта', spend: 'Покупка из копилки' };
        const name = row.insertCell();
        name.textContent = labels[entry.kind] + ' «' + entry.goal_title + '»';
        const when = document.createElement('time');
        when.dateTime = entry.occurred_on;
        when.textContent = dates.format(date(entry.occurred_on));
        name.append(when);
        row.insertCell().textContent = entry.kind === 'spend' ? 'Из копилки' : 'Накопления';
        const amount = row.insertCell();
        const positive = ['withdraw', 'close'].includes(entry.kind);
        amount.textContent = (Number(entry.amount) ? (positive ? '+ ' : '− ') : '') + money(entry.amount);
        if (positive) amount.className = 'journal-positive';
        row.className = 'journal-transfer-row';
    }

    function renderWeek() {
        renderWindow();
        renderWallet();
        get('income').textContent = money(week.income);
        get('expenses').textContent = money(week.expenses);
        renderGoal();
        renderBreakdown();
        if (planning && week.categories) planning.render(week);
        const rows = get('rows');
        rows.replaceChildren();
        get('tip').hidden = !week.entries.length;
        const operations = [...week.entries, ...week.wallet.history].sort((a, b) => b.occurred_on.localeCompare(a.occurred_on));
        if (!operations.length) {
            const empty = rows.insertRow().insertCell();
            empty.colSpan = 3;
            empty.className = 'journal-empty';
            empty.textContent = 'За эту неделю пока нет записей. Нажми «＋ Добавить», чтобы внести доход или расход.';
        }
        for (const entry of operations) {
            const row = rows.insertRow();
            if (entry.goal_title !== undefined) {
                renderTransfer(row, entry);
                continue;
            }
            const income = entry.kind === 'income';
            const name = row.insertCell();
            const button = document.createElement('button');
            button.type = 'button';
            button.textContent = entry.title;
            button.setAttribute('aria-label', 'Изменить запись «' + entry.title + '»');
            name.append(button);
            row.addEventListener('click', () => edit(entry));
            const when = document.createElement('time');
            when.dateTime = entry.occurred_on;
            when.textContent = dates.format(date(entry.occurred_on));
            name.append(when);
            const group = week.categories?.[entry.category || 'other'];
            // На узком экране разрешаем перенос внутри длинных названий категорий.
            const category = income ? 'Доход' : (group?.label || 'Расход');
            row.insertCell().textContent = category.replace(/тельные$/, '\u00adтельные');
            const amount = row.insertCell();
            amount.textContent = (income ? '+ ' : '− ') + money(entry.amount);
            if (income) amount.className = 'journal-positive';
        }
    }

    async function loadWeek(day, destination) {
        requestedDate = day;
        pending = true;
        errorBox.hidden = true;
        get('retry').hidden = true;
        root.querySelectorAll('[data-screen]').forEach(node => { node.hidden = true; });
        status.textContent = 'Загружаем записи…';
        root.dispatchEvent(new Event('mn-track-screen'));
        try {
            const url = new URL(mnJournal.entries);
            if (day) url.searchParams.set('date', day);
            week = await request(url);
            renderWeek();
            if (week.intro && !introShown && !day) {
                introShown = true;
                show('intro');
                request(mnJournal.intro, 'POST').catch(() => { /* При следующем входе предложим снова. */ });
            } else if (destination === 'opening') {
                editOpening();
            } else {
                introShown = false;
                show('week');
                if (planning && destination) planning.focus(destination);
            }
        } catch (error) {
            errorBox.textContent = 'Не удалось загрузить записи. Проверь подключение или обнови страницу.';
            errorBox.hidden = false;
            get('retry').hidden = false;
            root.dispatchEvent(new Event('mn-track-screen'));
        } finally {
            pending = false;
            status.textContent = '';
        }
    }

    get('retry').addEventListener('click', () => loadWeek(requestedDate));
    loadWeek();
})();
