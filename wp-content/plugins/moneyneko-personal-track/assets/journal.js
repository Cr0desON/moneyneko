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
        if (!week.entries.length) {
            const empty = rows.insertRow().insertCell();
            empty.colSpan = 3;
            empty.className = 'journal-empty';
            empty.textContent = 'За эту неделю пока нет записей.';
        }
        for (const entry of week.entries) {
            const row = rows.insertRow();
            const income = entry.kind === 'income';
            const name = row.insertCell();
            name.textContent = entry.title;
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
        get('week').hidden = true;
        status.textContent = 'Загружаем записи…';
        try {
            const url = new URL(mnJournal.entries);
            if (day) url.searchParams.set('date', day);
            week = await request(url);
            renderWeek();
            get('week').hidden = false;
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
