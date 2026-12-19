(function () {
    'use strict';
    const root = document.querySelector('.mn-journal');
    if (!root) return;

    const get = name => root.querySelector('#journal-' + name);
    const status = get('status');
    const errorBox = get('error');
    const period = get('period');
    const dates = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short', timeZone: 'UTC' });
    let week;
    let pending = false;
    let requestedDate;
    const operation = get('operation');
    let editing;

    function show(screen) {
        errorBox.hidden = true;
        root.querySelectorAll('[data-screen]').forEach(node => { node.hidden = node !== get(screen); });
        const panel = root.closest('.mn-app-page-content');
        if (panel) panel.scrollTop = 0;
        const title = get(screen).querySelector('h2[tabindex]');
        if (title) title.focus({ preventScroll: true });
    }

    root.querySelectorAll('[data-back]').forEach(button => {
        button.addEventListener('click', () => { if (!pending) show('week'); });
    });

    function readMoney(input, allowZero = false) {
        const raw = input.value.trim().replace(/\s/g, '').replace(',', '.');
        const [whole, fraction = ''] = raw.split('.');
        const amount = Number(whole + fraction.padEnd(2, '0'));
        const valid = /^\d+(?:\.\d{1,2})?$/.test(raw) && Number.isSafeInteger(amount) && (amount > 0 || allowZero);
        input.setCustomValidity(valid ? '' : (allowZero ? 'Укажи сумму от нуля, например 250,50.' : 'Укажи сумму больше нуля, например 250,50.'));
        if (!valid) input.reportValidity();
        return valid ? amount : null;
    }

    function rubles(amount) {
        return money(amount).replace(/\s|₽/g, '');
    }

    root.addEventListener('input', event => event.target.setCustomValidity(''));

    function describeOperation() {
        const income = operation.elements.kind.value === 'income';
        get('title-label').textContent = income ? 'Источник дохода' : 'Название расхода';
        operation.elements.title.placeholder = income ? 'Например, стипендия' : 'Например, продукты';
    }

    function edit(entry) {
        editing = entry;
        const fields = operation.elements;
        const thisWeek = week.today >= week.start && week.today <= week.end;
        fields.kind.value = entry ? entry.kind : 'expense';
        fields.title.value = entry ? entry.title : '';
        fields.amount.setCustomValidity('');
        fields.amount.value = entry ? rubles(entry.amount) : '';
        fields.occurred_on.value = entry ? entry.occurred_on : (thisWeek ? week.today : week.start);
        get('entry-heading').textContent = entry ? 'Изменить операцию' : 'Новая операция';
        get('delete').hidden = !entry;
        describeOperation();
        show('entry');
    }

    async function save(url, method, data, day) {
        if (pending) return;
        pending = true;
        errorBox.hidden = true;
        root.inert = true;
        status.textContent = 'Сохраняем…';
        try {
            await request(url, method, data);
            await loadWeek(day);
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
        const from = first.getUTCDate() + (same ? '' : ' ' + months[first.getUTCMonth()]);
        const to = last.getUTCDate() + ' ' + months[last.getUTCMonth()];
        return from + (same ? '–' : ' – ') + to + (last.getUTCFullYear() === year ? '' : ' ' + last.getUTCFullYear());
    }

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

    function renderWeek() {
        const year = date(week.today).getUTCFullYear();
        period.replaceChildren();
        if (week.today < week.start || week.today > week.end) {
            period.add(new Option('Текущая неделя', week.today));
        }
        for (let i = 12; i >= -12; i--) {
            const start = date(week.start, 7 * i).toISOString().slice(0, 10);
            period.add(new Option(range(start, year), start));
        }
        period.value = week.start;
        get('total').textContent = money(week.balance);
        get('income').textContent = money(week.income);
        get('expenses').textContent = money(week.expenses);
        const rows = get('rows');
        rows.replaceChildren();
        get('tip').hidden = !week.entries.length;
        if (!week.entries.length) {
            const empty = rows.insertRow().insertCell();
            empty.colSpan = 3;
            empty.className = 'journal-empty';
            empty.textContent = 'За эту неделю пока нет записей. Нажми «＋ Добавить», чтобы внести доход или расход.';
        }
        for (const entry of week.entries) {
            const row = rows.insertRow();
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
            row.insertCell().textContent = income ? 'Доход' : 'Расход';
            const amount = row.insertCell();
            amount.textContent = (income ? '+ ' : '− ') + money(entry.amount);
            if (income) amount.className = 'journal-positive';
        }
    }

    async function loadWeek(day) {
        requestedDate = day;
        pending = true;
        errorBox.hidden = true;
        get('retry').hidden = true;
        root.querySelectorAll('[data-screen]').forEach(node => { node.hidden = true; });
        status.textContent = 'Загружаем записи…';
        try {
            const url = new URL(mnJournal.entries);
            if (day) url.searchParams.set('date', day);
            week = await request(url);
            renderWeek();
            show('week');
        } catch (error) {
            errorBox.textContent = 'Не удалось загрузить записи. Проверь подключение или обнови страницу.';
            errorBox.hidden = false;
            get('retry').hidden = false;
        } finally {
            pending = false;
            status.textContent = '';
        }
    }

    period.addEventListener('change', () => loadWeek(period.value));
    get('retry').addEventListener('click', () => loadWeek(requestedDate));
    loadWeek();
})();
