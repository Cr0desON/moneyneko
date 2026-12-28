(() => {
    'use strict';

    const root = document.getElementById('mn-trainer-m3');
    if (!root) return;
    document.body.classList.add('mn3-hide-sidebar');

    const { categories, receipts, mixed, accepts, weeks, sum, total, saving, start, storage } = window.MNReceipts;
    const store = storage(window.mnTrainerm3Data);
    const screen = root.querySelector('#mn3-screen');
    const pictures = root.querySelectorAll('template[data-room]');
    const steps = ['Ситуация', 'Поиск чеков', 'Категории', 'Разбор трат', 'Новый план', 'Итоги'];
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
    let previousIds = [];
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
            <div class="mn3-preview">${picture()}
                <p class="mn3-note">Все покупки уже оплачены. Поиск поможет их учесть.</p>
                <small>В следующем прохождении изменятся комната и набор чеков.</small>
            </div></div>`;
    }

    // Области для телефона заданы в процентах. Для каждой цели указаны
    // подпись, центр в пикселях исходного рисунка, номер области и ширина.
    const rooms = [
        {
            name: 'Комната', width: 1197, height: 880,
            areas: [
                ['Стол', 0, 9, 44, 50], ['У кресла', 29, 46, 41, 54],
                ['Шкаф', 60, 0, 40, 54], ['Корзина', 0, 60, 36, 40]
            ],
            places: [
                ['Стол у ноутбука', 263, 376, 0, 116],
                ['Смятая бумага возле корзины', 169, 693, 3, 54],
                ['Корзина', 164, 618, 3, 84, 'above'],
                ['Карман джинсов на кресле', 619, 579, 1, 62],
                ['Пол рядом с котом', 761, 572, 1, 72],
                ['Книга возле корзины', 130, 765, 3, 104, 'below'],
                ['Куртка в шкафу', 951, 199, 2, 65],
                ['Карман джинсов на полу', 488, 717, 1, 66]
            ]
        },
        {
            name: 'Кухня', width: 1448, height: 1086,
            areas: [
                ['Мойка', 0, 8, 41, 46], ['Плита', 41, 0, 59, 54],
                ['Стол', 0, 54, 45, 46], ['Пол', 45, 54, 55, 46]
            ],
            places: [
                ['Подоконник у цветов', 195, 314, 0, 90],
                ['Край мойки', 439, 459, 0, 88],
                ['Столешница у чайника', 766, 366, 1, 92],
                ['Магнит на холодильнике', 1360, 179, 1, 88],
                ['Корзинка с выпечкой', 162, 794, 2, 98],
                ['Стол возле кружки', 493, 805, 2, 118],
                ['Пол у духовки', 917, 744, 3, 96],
                ['Сиденье табурета', 1323, 806, 3, 108]
            ]
        },
        {
            name: 'Гостиная', width: 1448, height: 1086,
            areas: [
                ['Диван', 0, 19, 34, 48], ['Полки', 34, 0, 32, 54],
                ['Стол', 3, 64, 56, 36], ['Гитара', 63, 20, 37, 80]
            ],
            places: [
                ['Спинка дивана', 129, 368, 0, 86],
                ['Левый подлокотник', 77, 602, 0, 102],
                ['Карман куртки', 637, 452, 1, 72],
                ['Книги на полке', 805, 165, 1, 58],
                ['Журнальный столик', 699, 862, 2, 126],
                ['Ковёр возле стола', 216, 991, 2, 106],
                ['Тумба у проигрывателя', 1223, 432, 3, 100],
                ['Карман спортивной сумки', 1329, 858, 3, 60]
            ]
        }
    ];
    // Старые попытки открываются с исходной иллюстрацией.
    let roomIndex = Number.isInteger(state?.roomIndex) && rooms[state.roomIndex] ? state.roomIndex : 0;
    const picture = () => pictures[roomIndex].innerHTML;
    const place = id => rooms[roomIndex].places[state.positions.indexOf(id)];

    function targetTop(scene, y, offset) {
        const top = y * 100 / scene.height + '%';
        if (!offset) return top;
        // На узких экранах оставляем место для смятого чека между корзиной и книгой.
        const paperY = scene.places[1][2] * 100 / scene.height + '%';
        return offset === 'above' ? `min(${top}, ${paperY} - var(--spot-size))` :
            `max(${top}, ${paperY} + var(--spot-size))`;
    }

    function room() {
        const scene = rooms[roomIndex];
        const { places, areas } = scene;
        const zone = areas[state.zone] ? state.zone : 0;
        const [, x, y, w, h] = areas[zone];
        const tabs = areas.map(([name], i) => `<button type="button" data-action="zone" data-value="${i}"
            aria-pressed="${zone === i}">${name}</button>`).join('');
        const targets = state.positions.map((id, i) => {
            const [label, left, top, area, width, offset] = places[i];
            const found = state.found.includes(id);
            return `<button type="button" class="mn3-spot ${area === zone ? 'in-zone' : ''} ${id === hint ? 'hint' : ''}"
                style="left:${left * 100 / scene.width}%;top:${targetTop(scene, top, offset)};width:${width * 100 / scene.width}%" data-value="${id}" data-action="find"
                aria-label="${label}. ${found ? 'Найдено: ' + receipts[id].name : 'Посмотреть чек'}"
                ${state.assisted && !found ? 'disabled' : ''}>${found ? '<span aria-hidden="true">✓</span>' : ''}</button>`;
        }).join('');
        return `<div class="mn3-tabs">${tabs}</div>
            <div class="mn3-room" style="--full-ratio:${scene.width}/${scene.height};--ratio:${scene.width*w}/${scene.height*h}">
                <div class="mn3-scene" style="--w:${10000/w}%;--x:${-100*x/w}%;--y:${-100*y/h}%">
                    ${picture()}${targets}
                </div>
            </div>`;
    }

    function card(id, caption, draggable = false) {
        const item = receipts[id];
        return `<article class="mn3-panel mn3-receipt" draggable="${draggable}">
            <div class="mn3-eyebrow">${caption}</div><h3>${item.name}</h3>
            <strong>${money(item.amount)}</strong><p>${state.mixedId === id ? mixed[id].context : item.context}</p>
            <footer>${item.day}<span>Покупка оплачена</span></footer></article>`;
    }

    function search() {
        const { found, selected, assisted, positions } = state;
        const all = found.length === positions.length;
        const chips = found.map(id => button('view', '✓ ' + receipts[id].name + ' · ' + money(receipts[id].amount), id, 'chip')).join('');
        const help = assisted ? button('assist', 'Показать следующий чек') + button('manual', 'Искать самому', '', 'link') :
            button('hint', 'Подсказка', '', 'secondary') + button('assist', 'Помочь найти остальные', '', 'link');
        return header('Найди потерянные чеки', rooms[roomIndex].name + '. Нажимай на чеки. Каждая покупка попадёт в список только один раз.') +
            `<div class="mn3-status"><b>Найдено <em>${found.length} из ${positions.length}</em></b><span>На сумму <b>${money(total(found))}</b></span></div>
            <div class="mn3-search">
                <div>${room()}</div>
                <div aria-live="polite">${selected ? card(selected, 'Найденный чек') :
                    '<p class="mn3-note">Нажми на бумажный чек, чтобы узнать сумму и обстоятельства покупки.</p>'}</div>
            </div>
            <div class="mn3-actions">${all ? button('sort', 'Разобрать покупки') : help}</div>
            <p class="mn3-note" role="status">${all ? 'Все чеки найдены. Теперь разберём, зачем Ваня совершил покупки.' :
                hint ? 'Посмотри внимательнее. ' + place(hint)[0] + ' — там есть чек.' :
                'Пока найдены не все чеки, итоговая сумма расходов неизвестна.'}</p>
            <div class="mn3-chips">${chips}</div>`;
    }

    function find(id) {
        if (!state.found.includes(id)) state.found.push(id);
        state.selected = id;
        state.zone = place(id)[3];
        hint = null;
        if (state.found.length === state.positions.length) state.assisted = false;
    }

    const correct = id => accepts(state, id, state.answers[id]);
    const firstTry = () => state.found.filter(id => accepts(state, id, state.first[id])).length;

    function sort() {
        const { selected, found, answers } = state;
        const index = found.indexOf(selected);
        const item = receipts[selected];
        const done = correct(selected);
        const answered = answers[selected] !== undefined;
        const count = found.filter(correct).length;
        const columns = categories.map(([title, description], i) => {
            const list = found.filter(id => correct(id) && answers[id] === i);
            const items = list.map(id => `<span class="${selected === id ? 'recent' : ''}">
                ${selected === id ? '✓ ' : ''}${receipts[id].name} · ${money(receipts[id].amount)}</span>`).join('');
            return `<button type="button" class="mn3-choice" data-action="choose" data-value="${i}"
                aria-pressed="${answers[selected] === i}" ${done ? 'disabled' : ''}>
                <b>${title}</b><span>${description}</span>
                <span class="mn3-items">${items || 'Пока пусто'}</span>
            </button>`;
        }).join('');
        const next = index < found.length - 1 ? button('next', 'Следующий чек') : button('review', 'Сравнить с планом');
        let reason = item.reason;
        if (state.mixedId === selected) {
            const { comfort, leisure } = mixed[selected];
            reason = done ? (answers[selected] === 1 ? comfort : leisure) +
                ' Здесь подходят и «Комфорт», и «Досуг и желания». В разборе учтём твой выбор.' :
                'У Вани была доступная альтернатива. Подумай, что он получил за деньги — удобство или удовольствие.';
        }
        const feedback = answered ? `<p class="mn3-note ${done ? 'positive' : 'attention'}" role="status">
            <b>${done ? 'Верно!' : 'Попробуй ещё раз.'}</b> ${reason}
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

    const difference = value => (value > 0 ? '+' : '') + money(value);

    // Прошлые платежи не зависят от того, какие альтернативы выбраны в прогнозе.
    function finances() {
        const { week, found, changes } = state;
        const logged = sum(week.logged);
        const limit = sum(week.plan);
        const actual = logged + total(found);
        const before = week.opening + week.income - logged;
        const balance = before - total(found);
        const saved = sum(changes.map(saving));
        const forecast = actual - saved;
        return { logged, limit, actual, before, balance, saved, forecast, fits: forecast <= limit };
    }

    function compare(amount, limit) {
        if (amount === limit) return 'Точно по плану';
        return money(Math.abs(amount - limit)) + (amount > limit ? ' сверх плана' : ' ниже плана');
    }

    function review() {
        const { week, found } = state;
        const { logged, actual, limit, before, balance } = finances();
        const facts = week.logged.map((base, i) => base + total(found.filter(id => state.answers[id] === i)));
        const deltas = facts.map((fact, i) => fact - week.plan[i]);
        const largest = Math.max(...deltas);
        const label = categories[deltas.indexOf(largest)][0];
        const explanation = largest <= 0 ? 'План соблюдён по всем категориям.' :
            `Больше всего план превышен в категории «${label}» — на ${money(largest)}. ` +
            (actual <= limit ? 'По другим категориям удалось сэкономить, поэтому общий лимит соблюдён.' :
                largest === deltas[0] ? 'Базовые расходы стоит планировать точнее. Не обязательно отказываться от всего отдыха.' :
                'Сравни доступные замены и реши, какие покупки хочется оставить.');
        const line = (name, plan, fact) => `<tr><th scope="row">${name}</th>
            <td>${money(plan)}</td><td>${money(fact)}</td>
            <td class="${fact > plan ? 'over' : ''}">${difference(fact - plan)}</td></tr>`;
        const detail = (title, amount, rows) => `<details><summary>${title}<b>${amount}</b></summary>${rows}</details>`;
        return header('Восстанови все расходы', 'Каждая покупка учтена один раз. Распределение по категориям помогает понять, куда ушли деньги.') +
            `<div class="mn3-metrics">
                ${detail('Было записано', money(logged), categories.map(([title], i) => row(title, money(week.logged[i]))).join(''))}
                ${detail('Нашлось в чеках', '+' + money(total(found)), found.map(id => row(receipts[id].name, money(receipts[id].amount))).join(''))}
                <div class="mn3-tint">Всего потрачено<b>${money(actual)}</b></div></div>
            <table><thead><tr><th>Категория</th><th>План</th><th>Факт</th><th>Разница</th></tr></thead>
                <tbody>${categories.map(([name], i) => line(name, week.plan[i], facts[i])).join('')}</tbody>
                <tfoot>${line('Всего', limit, actual)}</tfoot></table>
            <p class="mn3-note ${actual > limit ? 'attention' : 'positive'}">
                <b>${compare(actual, limit)}.</b> ${explanation}</p>
            <div class="mn3-pair"><div><h3>Сколько денег осталось?</h3>
                <p>В начале недели было ${money(week.opening)}. Поступлений за неделю не было.</p>
                ${row('По неполному учёту', money(before))}${row('Фактически осталось', money(balance))}
            </div><div><h3>Что попробовать в следующий раз?</h3>
                <p>Сохрани необходимые покупки и выбери, что готов изменить в похожей ситуации.</p>
                <div class="mn3-actions">${button('plan', 'Составить новый план')}${button('sort', 'К категориям', '', 'link')}</div>
            </div></div>`;
    }

    function kept() {
        const items = state.week.ids.filter(id => !state.changes.includes(id)).map(id => receipts[id].name.toLowerCase());
        return 'В плане остаются ' + items.join(', ') + '.';
    }

    function plan() {
        const { actual, limit, balance, forecast, saved, fits } = finances();
        const choices = state.week.ids.filter(id => receipts[id].change).map(id => {
            const { amount, change } = receipts[id];
            const selected = state.changes.includes(id);
            return `<button type="button" class="mn3-option" data-action="toggle" data-value="${id}" aria-pressed="${selected}">
                <span aria-hidden="true">${selected ? '✓' : ''}</span>
                <span><b>${change.title}</b><small>${money(amount)} → ${money(change.price)} · ${change.condition}</small></span>
                <b>−${money(saving(id))}</b></button>`;
        }).join('');
        return header('Похожая неделя в пределах ' + money(limit),
            'Потребности Вани остаются прежними. Выбери изменения для будущих покупок. Нажми ещё раз, чтобы отменить выбор.') +
            `<div class="mn3-pair"><div>${choices}
                <p>${actual <= limit ? 'Неделя уже укладывается в лимит. Можно оставить все покупки и записывать их в день оплаты.' :
                    'Базовые потребности учтены в любом варианте. Стоимость замен уже включена в расчёт.'}</p></div>
            <div class="mn3-panel mn3-tint">
                <div aria-live="polite">
                    Расходы по новому плану<strong>${money(forecast)}</strong>
                    ${row('Исходный расчёт', money(actual))}
                    ${row('Выбранные изменения', (saved ? '−' : '') + money(saved))}
                    ${row(fits ? 'Запас до лимита' : 'Сверх лимита', money(Math.abs(limit - forecast)))}
                    <p class="mn3-note ${fits ? 'positive' : 'attention'}">${fits ? 'План укладывается в лимит.' :
                        'До лимита нужно сократить ещё ' + money(forecast - limit) + '. Попробуй другую комбинацию.'}</p>
                    <p>${kept()}</p>
                </div>
                <p><b>Мой вывод.</b> ${conclusion()}</p>
                ${button('save', 'Сохранить мой вывод')}
                ${fits ? '' : '<small>Разбор будет зачтён. План можно пересмотреть на экране итогов.</small>'}
                <small>Это прогноз. Остаток за прошлую неделю не изменится и составит ${money(balance)}.</small>
                ${button('review', 'К разбору трат', '', 'link')}
            </div></div>`;
    }

    function conclusion() {
        if (!finances().fits) return 'Учту все покупки в день оплаты и пересмотрю план, пока расходы превышают лимит.';
        if (!state.changes.length) return 'Буду записывать покупки в день оплаты, чтобы сразу видеть реальный остаток.';
        return 'Сначала оставлю деньги на необходимое, а для остальных покупок сравню доступные варианты.';
    }

    function results() {
        const { actual, limit, balance, forecast, saved, fits } = finances();
        const { found, changes } = state;
        const changesList = changes.map(id => row('✓ ' + receipts[id].change.title, '−' + money(saving(id)))).join('');
        return header('Теперь расходы учтены', 'Ты восстановил расходы Вани за неделю и составил план для похожей ситуации.') +
            `<div class="mn3-pair"><div class="mn3-panel">
                <h3>Прошедшая неделя</h3>
                ${row('Найдено чеков', found.length + ' из ' + state.positions.length)}
                ${row('Всего потрачено', money(actual))}
                ${row('Сравнение с планом', compare(actual, limit))}
                ${row('Осталось денег', money(balance))}
                <p>Категории с первой попытки — ${firstTry()} из ${found.length}.
                Исправлено после объяснения — ${found.length - firstTry()}. Все покупки разобраны.</p>
            </div><div class="mn3-panel mn3-tint">
                <h3>План на похожую неделю</h3>
                ${changesList || '<p>Все покупки сохранены без изменений.</p>'}
                ${row('Экономия', money(saved))}${row('Прогноз расходов', money(forecast))}
                <p>${compare(forecast, limit)}. ${kept()}</p>
            </div></div>
            <p class="mn3-note"><b>Мой вывод.</b> ${conclusion()}</p>
            <div class="mn3-actions">
                ${button('finish', 'Продолжить курс')}
                ${!fits ? button('revise', 'Пересмотреть план', '', 'secondary') : ''}
                ${button('another', 'Другой набор чеков', '', 'secondary')}
            </div>`;
    }

    const screens = [intro, search, sort, review, plan, results];
    const actions = {
        save() {
            if (state.completed || !state.found.every(correct)) return;
            state.step = 5;
            state.completed = true;
            state.result = { ...finances(), firstTry: firstTry(), conclusion: conclusion() };
        },
        revise() {
            state.completed = false;
            state.result = null;
            state.step = 4;
        },
        another() {
            const other = Object.keys(weeks).filter(id => id !== scenario);
            scenario = other[Math.floor(Math.random() * other.length)];
            previousIds = state.week.ids;
            roomIndex = (roomIndex + 1) % rooms.length;
            state = null;
        },
        review() { if (state.found.every(correct)) state.step = 3; },
        plan() { state.step = 4; },
        toggle(id) {
            if (!receipts[id].change) return;
            if (state.changes.includes(id)) state.changes = state.changes.filter(item => item !== id);
            else state.changes.push(id);
        },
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
        start() {
            state = start(scenario, previousIds);
            state.roomIndex = roomIndex;
        },
        zone(value) { state.zone = Number(value); hint = null; },
        view(id) { find(id); },
        find(id) { find(id); },
        hint() {
            hint = state.positions.find(id => !state.found.includes(id));
            state.zone = place(hint)[3];
        },
        assist() {
            state.assisted = true;
            find(state.positions.find(id => !state.found.includes(id)));
        },
        manual() { state.assisted = false; }
    };

    function render() {
        screen.classList.toggle('mn3-results', state?.step === 5);
        screen.innerHTML = screens[state?.step || 0]();
    }

    function act(action, value) {
        if (action === 'finish') {
            if (state.completed) window.MNFinish.go();
            return;
        }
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
            if (action === 'hint') {
                screen.querySelector('.hint')?.focus();
                return;
            }
            if (target?.disabled) screen.querySelector('.mn3-primary')?.focus();
            else target?.focus({ preventScroll: true });
            if (action === 'choose' || action === 'assist' || action === 'view') {
                const feedback = action === 'choose' ? '.mn3-note' : '.mn3-receipt';
                screen.querySelector(feedback)?.scrollIntoView({ block: 'nearest' });
            }
        }
    }

    screen.addEventListener('click', event => {
        const control = event.target.closest('button[data-action]');
        if (control && !control.disabled) act(control.dataset.action, control.dataset.value);
    });
    render();
})();
