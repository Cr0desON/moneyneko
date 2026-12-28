'use strict';

window.mnTrackPeriods = function ({ get, date, range, loadWeek }) {
    const calendar = get('calendar');
    const month = get('month');
    const year = get('year');
    const weeks = get('weeks');
    const months = ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь',
        'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'];
    const offset = (start, days) => date(start, days).toISOString().slice(0, 10);
    const monthId = day => date(day).getUTCFullYear() * 12 + date(day).getUTCMonth();
    let selected, first, current, next, page, thisYear;
    let shortHistory;

    function relative(day) {
        if (day === current) return 'Текущая';
        if (day === next) return 'Следующая';
        return '';
    }

    async function choose(day) {
        if (calendar.open) calendar.close();
        if (day !== selected) await loadWeek(day);
        get('period').focus({ preventScroll: true });
    }

    function showMonth(id) {
        const min = monthId(first);
        const max = monthId(next);
        page = Math.max(min, Math.min(max, id));
        if (!shortHistory) {
            year.value = Math.floor(page / 12);
            const base = Number(year.value) * 12;
            month.replaceChildren();
            months.forEach((name, i) => {
                if (base + i >= min && base + i <= max) month.add(new Option(name, base + i));
            });
            month.value = page;
            get('prev-month').disabled = page === min;
            get('next-month').disabled = page === max;
        }

        // Для длинной истории показываем только недели, пересекающие выбранный месяц.
        const begin = new Date(Date.UTC(Math.floor(page / 12), page % 12, 1));
        const monday = offset(begin.toISOString().slice(0, 10), -(begin.getUTCDay() + 6) % 7);
        let day = shortHistory || monday < first ? first : monday;
        weeks.replaceChildren();
        while (day <= next && (shortHistory || monthId(day) <= page)) {
            const row = document.createElement('button');
            row.type = 'button';
            row.value = day;
            row.setAttribute('aria-pressed', String(day === selected));
            row.textContent = range(day, thisYear);
            if (relative(day)) {
                const badge = document.createElement('small');
                badge.textContent = relative(day);
                row.append(badge);
            }
            weeks.append(row);
            day = offset(day, 7);
        }
        get('current').hidden = selected === current && !!weeks.querySelector('[aria-pressed="true"]');
    }

    function render(week) {
        selected = week.start;
        ({ first, current, next } = week.window);
        thisYear = date(week.today).getUTCFullYear();
        const label = relative(selected);
        get('relative').textContent = label ? label + ' неделя' : '';
        get('dates').textContent = range(selected, thisYear);
        get('earlier').disabled = selected <= first;
        get('later').disabled = selected >= next;
        shortHistory = offset(first, 35) >= next;
        get('months').hidden = shortHistory;
        year.replaceChildren();
        if (!shortHistory) {
            for (let y = date(next).getUTCFullYear(); y >= date(first).getUTCFullYear(); y--) {
                year.add(new Option(y, y));
            }
        }
        if (calendar.open) showMonth(page);
    }

    get('earlier').addEventListener('click', () => choose(offset(selected, -7)));
    get('later').addEventListener('click', () => choose(offset(selected, 7)));
    get('period').addEventListener('click', () => {
        showMonth(monthId(selected));
        calendar.showModal();
        weeks.querySelector('[aria-pressed="true"]')?.focus();
    });
    get('close').addEventListener('click', () => calendar.close());
    calendar.addEventListener('click', event => {
        if (event.target !== calendar) return;
        const rect = calendar.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right ||
            event.clientY < rect.top || event.clientY > rect.bottom) calendar.close();
    });
    weeks.addEventListener('click', event => {
        const row = event.target.closest('button');
        if (row) choose(row.value);
    });
    get('current').addEventListener('click', () => choose(current));
    get('prev-month').addEventListener('click', () => showMonth(page - 1));
    get('next-month').addEventListener('click', () => showMonth(page + 1));
    month.addEventListener('change', () => showMonth(Number(month.value)));
    year.addEventListener('change', () => showMonth(Number(year.value) * 12 + page % 12));

    return { render };
};
