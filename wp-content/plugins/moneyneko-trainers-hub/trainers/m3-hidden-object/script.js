(() => {
    'use strict';

    const root = document.getElementById('mn-trainer-m3');
    if (!root) return;
    document.body.classList.add('mn3-hide-sidebar');

    const { categories, receipts, weeks, start, storage } = window.MNReceipts;
    const store = storage(window.mnTrainerm3Data);
    const screen = root.querySelector('#mn3-screen');
    const picture = root.querySelector('template').innerHTML;
    const steps = ['Ситуация', 'Поиск чеков', 'Категории', 'Разбор трат', 'Новый план', 'Итоги'];
    const sum = numbers => numbers.reduce((a, b) => a + b, 0);
    const total = ids => sum(ids.map(id => receipts[id].amount));
    const currency = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
    const money = amount => currency.format(amount / 100).replace(/(\d)(?=\d{3}(?:,|$))/g, '$1\u00a0') + '\u00a0₽';
    const row = (label, value) => `<div class="mn3-row"><span>${label}</span><b>${value}</b></div>`;
    const button = (action, label, value = '', type = 'primary') =>
        `<button type="button" class="mn3-${type}" data-action="${action}" data-value="${value}">${label}</button>`;

    function warn() {
        root.querySelector('#mn3-warning').textContent =
            'Не удалось сохранить попытку в браузере. Можно продолжать, но при обновлении страницы прогресс может потеряться.';
    }
    let state = null;
    try { state = store.load(); } catch { warn(); }
    let scenario = state?.scenario || 'cat';
    let hint = null;

    function header(title, description) {
        const step = state?.step || 0;
        return `<header>
            <div class="mn3-eyebrow">В поисках потерянного чека <span>${step + 1} из 6</span></div>
            <h2 tabindex="-1">${title}</h2><p>${description}</p>
            <div class="mn3-progress" aria-label="Этап ${step + 1} из 6. ${steps[step]}">
                ${steps.map((label, i) => `<div class="${i <= step ? 'reached' : ''}" ${i === step ? 'aria-current="step"' : ''}>
                    <span>${i + 1}. ${label}</span></div>`).join('')}
            </div></header>`;
    }

    function intro() {
        const week = weeks[scenario];
        return header('Куда ушли деньги за неделю?',
            'Ваня записал только часть расходов за семь дней. Помоги найти чеки, восстановить сумму трат и составить более точный план.') +
            `<div class="mn3-pair"><div>
                <div class="mn3-panel mn3-tint"><h3>${week.title}</h3>
                    ${row('Деньги в начале недели', money(week.opening))}
                    ${row('План расходов', money(sum(week.plan)))}
                    ${row('Уже записано', money(sum(week.logged)))}
                    ${row('Потеряно чеков', week.ids.length)}
                </div>
                <p>${week.context}</p>
                <h3>Что нужно сделать</h3>
                <ol><li>Найти чеки в комнате.</li><li>Разобраться, зачем Ваня совершил покупки.</li>
                    <li>Сравнить план с фактом и спланировать похожую неделю.</li></ol>
                ${button('start', 'Начать поиск')}
                <small>Спешить не нужно. Подсказки не снижают результат.</small>
            </div>
            <div class="mn3-preview">${picture}
                <p class="mn3-note">Все покупки уже оплачены. Поиск поможет их учесть.</p>
                <small>В новом прохождении изменятся чеки и их места.</small>
            </div></div>`;
    }

    // Координаты в процентах исходной иллюстрации и границы увеличенных областей.
    const areas = [
        ['Стол', 0, 18, 55, 62],
        ['Одежда и пол', 32, 45, 54, 55],
        ['Шкаф', 54, 6, 46, 70]
    ];
    const places = [
        ['Стол', 22, 42, 0], ['Ящик', 46, 43, 0], ['Корзина', 13, 69, 0],
        ['Карман джинсов', 51, 66, 1], ['Пол у кресла', 64, 64, 1], ['Книга', 76, 81, 1],
        ['Куртка в шкафу', 79, 21, 2], ['Сумка', 93, 60, 2]
    ];

    function room() {
        const zone = areas[state.zone] ? state.zone : 0;
        const [, x, y, w, h] = areas[zone];
        const tabs = areas.map(([name], i) => `<button type="button" data-action="zone" data-value="${i}"
            aria-pressed="${zone === i}">${name}</button>`).join('');
        const targets = state.positions.map((id, i) => {
            const [label, left, top, area] = places[i];
            const found = state.found.includes(id);
            return `<button type="button" class="mn3-spot ${area === zone ? 'in-zone' : ''} ${id === hint ? 'hint' : ''}"
                style="left:${left}%;top:${top}%" data-value="${id}" data-action="find"
                aria-label="${label}. ${found ? 'Найдено: ' + receipts[id].name : 'Посмотреть чек'}"
                ${state.assisted && !found ? 'disabled' : ''}><span>${found ? '✓' : ''}</span></button>`;
        }).join('');
        return `<div class="mn3-tabs">${tabs}</div>
            <div class="mn3-room" style="--ratio:${1197*w}/${880*h}">
                <div class="mn3-scene" style="--w:${10000/w}%;--x:${-100*x/w}%;--y:${-100*y/h}%">
                    ${picture}${targets}
                </div>
            </div>`;
    }

    function card(id, caption, draggable = false) {
        const item = receipts[id];
        return `<article class="mn3-panel mn3-receipt" draggable="${draggable}">
            <div class="mn3-eyebrow">${caption}</div><h3>${item.name}</h3>
            <strong>${money(item.amount)}</strong><p>${item.context}</p>
            <footer>${item.day}<span>Покупка оплачена</span></footer></article>`;
    }

    function search() {
        const { found, selected, assisted, positions } = state;
        const all = found.length === positions.length;
        const chips = found.map(id => button('view', '✓ ' + receipts[id].name + ' · ' + money(receipts[id].amount), id, 'chip')).join('');
        const help = assisted ? button('assist', 'Показать следующий чек') + button('manual', 'Искать самому', '', 'link') :
            button('hint', 'Подсказка', '', 'secondary') + button('assist', 'Помочь найти остальные', '', 'link');
        return header('Найди потерянные чеки', 'Нажимай на чеки в комнате. Каждая покупка попадёт в список только один раз.') +
            `<div class="mn3-status"><b>Найдено <em>${found.length} из ${positions.length}</em></b><span>На сумму <b>${money(total(found))}</b></span></div>
            <div class="mn3-search">
                <div>${room()}</div>
                <div aria-live="polite">${selected ? card(selected, 'Найденный чек') :
                    '<p class="mn3-note">Здесь появятся сумма и обстоятельства покупки. Начни с чека на столе.</p>'}</div>
            </div>
            <div class="mn3-actions">${all ? button('sort', 'Разобрать покупки') : help}</div>
            <p class="mn3-note" role="status">${all ? 'Все чеки найдены. Теперь разберём, зачем Ваня совершил покупки.' :
                hint ? 'Посмотри внимательнее. ' + places[positions.indexOf(hint)][0] + ' — там есть чек.' :
                'Пока найдены не все чеки, итоговая сумма расходов неизвестна.'}</p>
            <div class="mn3-chips">${chips}</div>`;
    }

    function find(id) {
        if (!state.found.includes(id)) state.found.push(id);
        state.selected = id;
        state.zone = places[state.positions.indexOf(id)][3];
        hint = null;
        if (state.found.length === state.positions.length) state.assisted = false;
    }

    const category = id => 'НКД'.indexOf(id[0]);
    const correct = id => state.answers[id] === category(id);
    const firstTry = () => state.found.filter(id => state.first[id] === category(id)).length;

    function sort() {
        const { selected, found, answers } = state;
        const index = found.indexOf(selected);
        const item = receipts[selected];
        const done = correct(selected);
        const answered = answers[selected] !== undefined;
        const count = found.filter(correct).length;
        const columns = categories.map(([title, description], i) => {
            const list = found.filter(id => correct(id) && category(id) === i);
            const items = list.map(id => `<span class="${selected === id ? 'recent' : ''}">
                ${selected === id ? '✓ ' : ''}${receipts[id].name} · ${money(receipts[id].amount)}</span>`).join('');
            return `<button type="button" class="mn3-choice" data-action="choose" data-value="${i}"
                aria-pressed="${answers[selected] === i}" ${done ? 'disabled' : ''}>
                <b>${title}</b><span>${description}</span>
                <span class="mn3-items">${items || 'Пока пусто'}</span>
            </button>`;
        }).join('');
        const next = index < found.length - 1 ? button('next', 'Следующий чек') : button('review', 'Сравнить с планом');
        const feedback = answered ? `<p class="mn3-note ${done ? 'positive' : 'attention'}" role="status">
            <b>${done ? 'Верно!' : 'Попробуй ещё раз.'}</b> ${item.reason}
            ${done ? '' : 'Выбери другую категорию.'}</p>` : '';
        return header('Зачем была эта покупка?', 'Выбери категорию с учётом обстоятельств. Ошибку можно исправить сразу, без нового поиска.') +
            `<div class="mn3-status"><b>Разобрано <em>${count} из ${found.length}</em></b>
                <span>Чек ${index + 1} из ${found.length}</span></div>
            <div class="mn3-sort">
                ${card(selected, 'Чек ' + (index + 1) + ' из ' + found.length, !done)}
                <div><div class="mn3-choices">${columns}</div>${feedback}
                    <div class="mn3-actions">${done ? next : ''}
                    ${count === found.length && index < found.length - 1 ? button('review', 'К расходам', '', 'secondary') : ''}</div>
                </div>
            </div>`;
    }

    screen.addEventListener('dragstart', event => {
        if (event.target.matches('.mn3-receipt[draggable="true"]')) {
            event.dataTransfer.setData('text/plain', state.selected);
        }
    });
    screen.addEventListener('dragover', event => {
        if (event.target.closest('.mn3-choice:enabled')) event.preventDefault();
    });
    screen.addEventListener('drop', event => {
        const choice = event.target.closest('.mn3-choice:enabled');
        if (!choice) return;
        event.preventDefault();
        if (event.dataTransfer.getData('text/plain') === state.selected) act('choose', choice.dataset.value);
    });

    const screens = [intro, search, sort];
    const actions = {
        sort() {
            if (state.found.length !== state.positions.length) return;
            state.selected = state.found[0];
            state.step = 2;
        },
        choose(value) {
            const id = state.selected;
            if (correct(id)) return;
            state.first[id] ??= Number(value);
            state.answers[id] = Number(value);
        },
        next() {
            if (correct(state.selected)) state.selected = state.found[state.found.indexOf(state.selected) + 1];
        },
        start() { state = start(scenario); },
        zone(value) { state.zone = Number(value); hint = null; },
        view(id) { find(id); },
        find(id) { find(id); },
        hint() {
            hint = state.positions.find(id => !state.found.includes(id));
            state.zone = places[state.positions.indexOf(hint)][3];
        },
        assist() {
            state.assisted = true;
            find(state.positions.find(id => !state.found.includes(id)));
        },
        manual() { state.assisted = false; }
    };

    function render() {
        screen.innerHTML = screens[state?.step || 0]();
    }

    function act(action, value) {
        const previous = state?.step;
        actions[action](value);
        if (state) {
            try { store.save(state); } catch { warn(); }
        }
        render();
        if (previous !== state?.step || action === 'next') {
            const heading = screen.querySelector('h2');
            heading.focus({ preventScroll: true });
            root.scrollIntoView({ block: 'start' });
        } else {
            const target = screen.querySelector(`[data-action="${action}"][data-value="${value}"]`) ||
                screen.querySelector('.mn3-primary');
            if (target?.disabled) screen.querySelector('.mn3-primary')?.focus();
            else target?.focus({ preventScroll: true });
        }
    }

    screen.addEventListener('click', event => {
        const control = event.target.closest('button[data-action]');
        if (control && !control.disabled) act(control.dataset.action, control.dataset.value);
    });
    render();
})();
