(function () {
    'use strict';

    const SCENARIOS = [
        {
            id: 'study-week', name: 'Учебная неделя', defaultGoal: 1500,
            income: [
                { id: 'K07', name: 'Стипендия', amount: 5000, emoji: '🎓', type: 'income', note: 'Уже получено' },
                { id: 'K08', name: 'Подарок на ДР', amount: 3000, emoji: '🎁', type: 'income', note: 'Уже получено' },
                { id: 'K04', name: 'Кешбэк', amount: 500, emoji: '💳', type: 'income', note: 'Уже получено' }
            ],
            required: [
                { id: 'K02', name: 'Еда в столовой', amount: 4000, emoji: '🍱', type: 'expense' },
                { id: 'K01', name: 'Проезд', amount: 1000, emoji: '🚌', type: 'expense' },
                { id: 'K05', name: 'Интернет', amount: 500, emoji: '🌐', type: 'expense' }
            ],
            optional: [
                { id: 'K03', name: 'Кино', amount: 500, emoji: '🍿', type: 'expense', decision: true, alternative: 'Предложить прогулку', alternativeText: 'Встреча состоится без расходов' },
                { id: 'K10', name: 'Кофе', amount: 500, emoji: '☕', type: 'expense' },
                { id: 'K29', name: 'Видеоигра', amount: 900, emoji: '🎮', type: 'expense' }
            ],
            event: { id: 'K35', name: 'Кабель для зарядки', amount: 400, emoji: '🔌', type: 'expense', title: 'Зарядка перестала работать', text: 'В воскресенье нужно отправить учебный проект. Телефон разрядился, другого кабеля под рукой нет.', consequence: 'Проект не получится отправить вовремя', task: 'Учебный проект' }
        },
        {
            id: 'before-project', name: 'Перед сдачей проекта', defaultGoal: 2000,
            income: [
                { id: 'K11', name: 'Зарплата за неделю', amount: 6000, emoji: '💼', type: 'income', note: 'Уже получено' },
                { id: 'K15', name: 'Продажа учебников', amount: 900, emoji: '📚', type: 'income', note: 'Уже получено' },
                { id: 'K04', name: 'Кешбэк', amount: 500, emoji: '💳', type: 'income', note: 'Уже получено' }
            ],
            required: [
                { id: 'K19', name: 'Продукты на неделю', amount: 2000, emoji: '🥕', type: 'expense' },
                { id: 'K01', name: 'Проезд', amount: 1000, emoji: '🚌', type: 'expense' },
                { id: 'K20', name: 'Мобильная связь', amount: 350, emoji: '📱', type: 'expense' }
            ],
            optional: [
                { id: 'K27', name: 'Пицца с доставкой', amount: 700, emoji: '🍕', type: 'expense', decision: true, alternative: 'Приготовить дома', alternativeText: 'Ужин получится из уже купленных продуктов' },
                { id: 'K28', name: 'Билет на концерт', amount: 1200, emoji: '🎵', type: 'expense' },
                { id: 'K09', name: 'Одежда', amount: 2000, emoji: '👕', type: 'expense' }
            ],
            event: { id: 'K37', name: 'Срочная печать проекта', amount: 400, emoji: '🖨️', type: 'expense', title: 'Нужно распечатать проект', text: 'Для сдачи нужен бумажный экземпляр. Печать стоит столько же, сколько на пойманной карточке.', consequence: 'Проект не получится сдать в срок', task: 'Сдача проекта' }
        },
        {
            id: 'practice-week', name: 'Неделя с практикой', defaultGoal: 2500,
            income: [
                { id: 'K07', name: 'Стипендия', amount: 5000, emoji: '🎓', type: 'income', note: 'Уже получено' },
                { id: 'K12', name: 'Перевод от родителей', amount: 2500, emoji: '👪', type: 'income', note: 'Уже получено' },
                { id: 'K04', name: 'Кешбэк', amount: 500, emoji: '💳', type: 'income', note: 'Уже получено' }
            ],
            required: [
                { id: 'K19', name: 'Продукты на неделю', amount: 2000, emoji: '🥕', type: 'expense' },
                { id: 'K01', name: 'Проезд', amount: 1000, emoji: '🚌', type: 'expense' },
                { id: 'K05', name: 'Интернет', amount: 500, emoji: '🌐', type: 'expense' }
            ],
            optional: [
                { id: 'K33', name: 'Разовая тренировка', amount: 500, emoji: '🏃', type: 'expense', decision: true, alternative: 'Позаниматься на площадке', alternativeText: 'Тренировка состоится без расходов' },
                { id: 'K30', name: 'Книга', amount: 600, emoji: '📖', type: 'expense' },
                { id: 'K09', name: 'Одежда', amount: 2000, emoji: '👕', type: 'expense' }
            ],
            event: { id: 'K36', name: 'Ремонт обуви', amount: 700, emoji: '👟', type: 'expense', title: 'Подошва отклеилась', text: 'Перед практикой обувь нужно привести в порядок. Временной замены в этом сценарии нет.', consequence: 'На практику не получится прийти подготовленным', task: 'Практика' }
        }
    ];
    const WEEKDAYS = ['Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота', 'Воскресенье'];
    const TRANSACTION_META = {
        K01: { category: 'transport', statementLabel: 'Проезд', time: '08:15', mysteryPriority: 35, detectiveHint: 'В начале учебного дня ты добирался до занятий на транспорте.' },
        K02: { category: 'food', statementLabel: 'Столовая', time: '12:45', mysteryPriority: 55, detectiveHint: 'В понедельник в обед ты оплатил еду в столовой.' },
        K03: { category: 'joy', statementLabel: 'Оплата картой', time: '19:40', mysteryPriority: 90, detectiveHint: 'В пятницу вечером ты пошёл смотреть фильм.' , nextWeekSuggestion: 'В следующий раз выбрать прогулку вместо кино', flexible: true },
        K05: { category: 'necessary', statementLabel: 'Платёж за услуги', time: '09:10', mysteryPriority: 100, detectiveHint: 'Эта услуга нужна, чтобы оставаться на связи и отправлять учебные работы.' },
        K10: { category: 'food', statementLabel: 'Оплата картой', time: '14:30', mysteryPriority: 95, detectiveHint: 'В среду после обеда ты купил горячий напиток.', nextWeekSuggestion: 'Кофе дома', flexible: true },
        K29: { category: 'joy', statementLabel: 'Магазин приложений', time: '20:10', mysteryPriority: 80, detectiveHint: 'Покупка была в цифровом магазине и не относилась к обязательным платежам.', nextWeekSuggestion: 'Отложить покупку игры', flexible: true },
        K19: { category: 'food', statementLabel: 'Продуктовый магазин', time: '18:05', mysteryPriority: 75, detectiveHint: 'В начале недели ты купил продукты для домашних приёмов пищи.' },
        K20: { category: 'necessary', statementLabel: 'Платёж за услуги', time: '09:20', mysteryPriority: 85, detectiveHint: 'Без этой услуги телефон не сможет подключаться к мобильной сети.' },
        K27: { category: 'food', statementLabel: 'Кафе', time: '19:30', mysteryPriority: 90, detectiveHint: 'В пятницу вечером готовый ужин приехал к тебе домой.', nextWeekSuggestion: 'Приготовить ужин дома', flexible: true },
        K28: { category: 'joy', statementLabel: 'Касса концертного зала', time: '18:00', mysteryPriority: 85, detectiveHint: 'Эта покупка связана с музыкальным выступлением.', nextWeekSuggestion: 'Выбрать бесплатное мероприятие', flexible: true },
        K09: { category: 'joy', statementLabel: 'Магазин одежды', time: '12:10', mysteryPriority: 70, detectiveHint: 'Покупка была в магазине одежды и не относилась к оплате обязательных счетов.', nextWeekSuggestion: 'Отложить покупку одежды', flexible: true },
        K37: { category: 'necessary', statementLabel: 'Копицентр', time: '15:10', mysteryPriority: 80, detectiveHint: 'Эта услуга понадобилась для сдачи учебного проекта.' },
        K33: { category: 'joy', statementLabel: 'Спортивный центр', time: '18:20', mysteryPriority: 85, detectiveHint: 'В эту неделю ты оплатил занятие спортом.', nextWeekSuggestion: 'Позаниматься на площадке', flexible: true },
        K30: { category: 'joy', statementLabel: 'Книжный магазин', time: '16:30', mysteryPriority: 70, detectiveHint: 'Ты купил печатную книгу для чтения.', nextWeekSuggestion: 'Взять книгу в библиотеке', flexible: true },
        K35: { category: 'necessary', statementLabel: 'Магазин электроники', time: '16:20', mysteryPriority: 75, detectiveHint: 'В субботу ты купил вещь, которая помогла зарядить телефон.' },
        K36: { category: 'necessary', statementLabel: 'Ремонт обуви', time: '10:15', mysteryPriority: 80, detectiveHint: 'Эта услуга помогла подготовиться к практике.' }
    };
    const PHASES = {
        catch: ['Собираем карточки', 1], sort: ['Распределяем доходы и расходы', 2],
        plan: ['Планируем неделю', 3], purchase: ['Проживаем неделю', 4],
        event: ['Решаем ситуацию недели', 5], summary: ['Подводим итоги', 6]
    };
    const STORAGE_KEY = 'mn-m1-budget-v2:' + window.location.pathname;
    const BRIDGE_CONTEXT = window.mnM1Data || {};
    const BRIDGE_KEY = 'mn-m1-completed-v1:' + (Number(BRIDGE_CONTEXT.userId) || 0) + ':' + (Number(BRIDGE_CONTEXT.courseId) || 0);
    const $ = id => document.getElementById(id);
    const root = $('mn-trainer-m1');
    if (!root) return;

    const screens = ['intro', 'catch', 'sort', 'plan', 'purchase', 'event', 'summary'].reduce((out, name) => {
        out[name] = $('mn-m1-' + name); return out;
    }, {});
    const money = amount => new Intl.NumberFormat('ru-RU').format(amount) + ' ₽';
    const sum = cards => cards.reduce((total, card) => total + card.amount, 0);
    let fallingTimer = null;
    let activeFall = null;
    let selectedSortCard = null;
    const restoredState = loadState();
    let state = restoredState || freshState(SCENARIOS[0].id);
    let resumePhase = state.phase;

    function scenario() { return SCENARIOS.find(item => item.id === state.scenarioId) || SCENARIOS[0]; }
    function allCards() { const current = scenario(); return [...current.income, ...current.required, ...current.optional, current.event]; }
    function findCard(id) { return allCards().find(card => card.id === id); }
    function freshState(scenarioId) {
        const current = SCENARIOS.find(item => item.id === scenarioId) || SCENARIOS[0];
        const cards = [...current.income, ...current.required, ...current.optional, current.event];
        const fresh = {
            version: 2, scenarioId: current.id, phase: 'intro', caught: [], sorted: {}, catLane: 0,
            cardOrder: cards.map(card => card.id).sort(() => Math.random() - 0.5), queue: [], goal: current.defaultGoal,
            attemptId: createAttemptId(), selectedOptional: current.optional.filter(card => card.decision || card.id === current.optional[1].id).map(card => card.id),
            money: 0, goalLeft: current.defaultGoal, operations: [], decision: null, eventDecision: null, weekStarted: false
        };
        fresh.queue = [...fresh.cardOrder];
        return fresh;
    }
    function loadState() {
        try {
            const saved = JSON.parse(window.localStorage.getItem(STORAGE_KEY));
            if (!saved || saved.version !== 2 || !SCENARIOS.some(item => item.id === saved.scenarioId)) return null;
            if (!Array.isArray(saved.cardOrder)) saved.cardOrder = allCardsForScenario(saved.scenarioId).map(card => card.id);
            if (!Array.isArray(saved.queue)) saved.queue = [...saved.cardOrder];
            if (!saved.attemptId) saved.attemptId = createAttemptId();
            return saved;
        } catch (error) { return null; }
    }
    function allCardsForScenario(scenarioId) { const current = SCENARIOS.find(item => item.id === scenarioId) || SCENARIOS[0]; return [...current.income, ...current.required, ...current.optional, current.event]; }
    function createAttemptId() {
        if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
        return 'm1-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
    }
    function persist() {
        try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch (error) { console.warn('[MoneyNeko M1]', error); }
    }
    function clearSharedAttempt() {
        if (!Number(BRIDGE_CONTEXT.userId)) return;
        try { window.localStorage.removeItem(BRIDGE_KEY); } catch (error) { console.warn('[MoneyNeko M1 bridge]', error); }
    }
    function publishCompletedAttempt(isSuccessful) {
        if (!isSuccessful || !Number(BRIDGE_CONTEXT.userId)) return false;
        const transactions = state.operations.map(operation => {
            const card = findCard(operation.cardId);
            if (!card || !['income', 'expense'].includes(operation.type)) return null;
            const meta = TRANSACTION_META[operation.cardId] || {};
            const day = Math.max(1, Math.min(7, Number(operation.day) || 1));
            return {
                id: String(operation.id),
                cardId: String(operation.cardId),
                type: operation.type,
                name: card.name,
                emoji: card.emoji,
                amount: Math.max(0, Number(operation.amount) || 0),
                day,
                weekday: WEEKDAYS[day - 1],
                time: meta.time || '12:00',
                statementLabel: meta.statementLabel || card.name,
                category: meta.category || (operation.type === 'income' ? 'income' : 'necessary'),
                detectiveHint: meta.detectiveHint || 'Вспомни, какое решение недели связано с этой покупкой.',
                mysteryPriority: Number(meta.mysteryPriority) || 0,
                nextWeekSuggestion: meta.nextWeekSuggestion || '',
                flexible: Boolean(meta.flexible),
                source: String(operation.source || '')
            };
        }).filter(Boolean);
        const income = transactions.filter(item => item.type === 'income').reduce((total, item) => total + item.amount, 0);
        const expenses = transactions.filter(item => item.type === 'expense').reduce((total, item) => total + item.amount, 0);
        const snapshot = {
            version: 1,
            attemptId: String(state.attemptId || createAttemptId()),
            sourceContentId: Number(BRIDGE_CONTEXT.contentId) || 0,
            scenarioId: String(state.scenarioId),
            scenarioName: scenario().name,
            completed: true,
            successful: true,
            completedAt: new Date().toISOString(),
            goal: Math.max(0, Number(state.goal) || 0),
            goalRemaining: Math.max(0, Number(state.goalLeft) || 0),
            totalIncome: income,
            totalExpenses: expenses,
            endingBalance: Number(state.money) || 0,
            freeBalance: Math.max(0, (Number(state.money) || 0) - (Number(state.goalLeft) || 0)),
            transactions
        };
        try {
            window.localStorage.setItem(BRIDGE_KEY, JSON.stringify(snapshot));
            return true;
        } catch (error) {
            console.warn('[MoneyNeko M1 bridge]', error);
            return false;
        }
    }
    function hasResumableAttempt(candidate = state) {
        if (!candidate || !['catch', 'sort', 'plan', 'purchase', 'event'].includes(candidate.phase)) return false;
        return candidate.caught.length > 0 || Object.keys(candidate.sorted).length > 0 || candidate.weekStarted;
    }
    function syncResumeButton() {
        $('mn-m1-resume-btn').hidden = !hasResumableAttempt();
    }
    function closeModal() {
        $('mn-m1-modal').hidden = true;
        $('mn-m1-modal-confirm').onclick = null;
        $('mn-m1-modal-cancel').onclick = null;
    }
    function openModal({ title, text, confirmLabel = 'Окей', cancelLabel = '', onConfirm = null }) {
        $('mn-m1-modal-title').textContent = title;
        $('mn-m1-modal-text').textContent = text;
        const confirm = $('mn-m1-modal-confirm');
        const cancel = $('mn-m1-modal-cancel');
        confirm.textContent = confirmLabel;
        cancel.hidden = !cancelLabel;
        if (cancelLabel) cancel.textContent = cancelLabel;
        confirm.onclick = () => { closeModal(); if (onConfirm) onConfirm(); };
        cancel.onclick = closeModal;
        $('mn-m1-modal').hidden = false;
        confirm.focus();
    }
    function showError(title, text) { openModal({ title, text }); }
    function clearFall() {
        if (fallingTimer) window.clearInterval(fallingTimer);
        fallingTimer = null;
        if (activeFall) activeFall.remove();
        activeFall = null;
    }
    function setProgress(phase) {
        const meta = PHASES[phase];
        const label = $('mn-m1-phase-label');
        if (!meta) { label.textContent = 'Тренажёр личного бюджета'; return; }
        label.textContent = meta[0];
        root.querySelectorAll('.mn-m1-progress__steps i').forEach((step, index) => step.classList.toggle('is-active', index < meta[1]));
    }
    function setCourseNextVisibility(isAvailable) {
        document.querySelectorAll('#mn-tutor-next-btn, .tutor-single-course-content-next').forEach(element => {
            element.classList.toggle('mn-m1-force-hidden', !isAvailable);
        });
    }
    function show(phase) {
        clearFall();
        Object.entries(screens).forEach(([name, screen]) => screen.classList.toggle('mn-m1-screen--active', name === phase));
        state.phase = phase;
        if (phase !== 'intro') resumePhase = phase;
        setProgress(phase);
        document.body.classList.add('mn-hide-sidebar');
        if (phase !== 'summary') setCourseNextVisibility(false);
        persist();
        if (phase === 'catch') renderCatch();
        if (phase === 'sort') renderSort();
        if (phase === 'plan') renderPlan();
        if (phase === 'purchase') renderPurchase();
        if (phase === 'event') renderEvent();
        if (phase === 'summary') renderSummary();
    }
    function formatCard(card, extra) {
        return `<span class="mn-m1-list__item"><span>${card.emoji} ${card.name}${extra ? `<small>${extra}</small>` : ''}</span><b>${money(card.amount)}</b></span>`;
    }
    function available() { return Math.max(0, state.money - state.goalLeft); }
    function operationExists(id) { return state.operations.some(operation => operation.id === id); }
    function addOperation(operation) {
        if (operationExists(operation.id)) return false;
        const meta = TRANSACTION_META[operation.cardId] || {};
        const day = Math.max(1, Math.min(7, Number(operation.day) || 1));
        state.operations.push(Object.assign({}, operation, {
            day,
            time: meta.time || '12:00',
            statementLabel: meta.statementLabel || findCard(operation.cardId).name,
            category: meta.category || (operation.type === 'income' ? 'income' : 'necessary')
        }));
        if (operation.type === 'income') state.money += operation.amount;
        if (operation.type === 'expense') state.money -= operation.amount;
        return true;
    }
    function startRound() {
        state.phase = 'catch';
        state.queue = state.queue.filter(id => !state.caught.includes(id));
        $('mn-caught-count').textContent = state.caught.length;
        show('catch');
    }
    function startNewGame() {
        const scenarioId = state.scenarioId;
        clearSharedAttempt();
        state = freshState(scenarioId);
        resumePhase = 'intro';
        selectedSortCard = null;
        syncResumeButton();
        persist();
        startRound();
    }
    function renderCatch() {
        $('mn-caught-count').textContent = state.caught.length;
        $('mn-cat').style.left = state.catLane === 0 ? '25%' : '75%';
        if (state.caught.length === 10) { window.setTimeout(() => show('sort'), 250); return; }
        spawnCard();
    }
    function moveCat(lane) {
        if (state.phase !== 'catch') return;
        state.catLane = lane;
        $('mn-cat').style.left = lane === 0 ? '25%' : '75%';
        persist();
    }
    function spawnCard() {
        clearFall();
        const remaining = allCards().map(card => card.id).filter(id => !state.caught.includes(id));
        if (!state.queue.length) state.queue = [...remaining].sort(() => Math.random() - 0.5);
        const id = state.queue.shift();
        const card = findCard(id);
        if (!card) return;
        const node = document.createElement('div');
        const lane = Math.random() > 0.5 ? 1 : 0;
        node.className = 'mn-falling-card';
        node.dataset.lane = String(lane);
        node.style.left = lane === 0 ? '25%' : '75%';
        node.innerHTML = `<span class="emoji">${card.emoji}</span><span class="mn-falling-card__name">${card.name}</span><span class="mn-falling-card__amount">${money(card.amount)}</span>`;
        $('mn-catch-area').appendChild(node);
        activeFall = node;
        let top = -105;
        const limit = $('mn-catch-area').offsetHeight - 94;
        fallingTimer = window.setInterval(() => {
            top += 4;
            node.style.top = top + 'px';
            if (top < limit) return;
            clearFall();
            if (state.catLane === Number(node.dataset.lane)) {
                state.caught.push(id);
                $('mn-caught-count').textContent = state.caught.length;
                $('mn-cat').classList.add('is-catching');
                window.setTimeout(() => $('mn-cat').classList.remove('is-catching'), 150);
            } else { state.queue.push(id); }
            persist();
            window.setTimeout(() => state.caught.length === 10 ? show('sort') : spawnCard(), 220);
        }, 20);
    }
    function renderSort() {
        const source = $('mn-sort-source');
        const sortedIds = Object.keys(state.sorted);
        source.innerHTML = '';
        root.querySelectorAll('.mn-zone-items').forEach(zone => zone.innerHTML = '');
        state.caught.forEach((id, index) => {
            const card = findCard(id);
            if (!card) return;
            const node = document.createElement('button');
            node.type = 'button'; node.className = 'mn-draggable-card'; node.draggable = !state.sorted[id]; node.dataset.id = id;
            node.innerHTML = `<span class="mn-card-emoji">${card.emoji}</span><span class="mn-card-details"><span class="mn-card-name">${card.name}</span><span class="mn-card-amount">${money(card.amount)}</span></span>`;
            node.addEventListener('click', () => selectSortCard(node));
            node.addEventListener('dragstart', event => { selectedSortCard = node; event.dataTransfer.setData('text/plain', id); node.classList.add('dragging'); });
            node.addEventListener('dragend', () => node.classList.remove('dragging'));
            const target = state.sorted[id] ? $(`mn-zone-${state.sorted[id]}`).querySelector('.mn-zone-items') : source;
            target.appendChild(node);
        });
        $('mn-m1-sort-left').textContent = 10 - sortedIds.length;
        $('mn-m1-sorted-count').textContent = sortedIds.length;
        $('mn-m1-plan-btn').classList.toggle('mn-btn-locked', sortedIds.length !== 10);
    }
    function selectSortCard(node) {
        if (state.sorted[node.dataset.id]) return;
        root.querySelectorAll('.mn-draggable-card.is-selected').forEach(card => card.classList.remove('is-selected'));
        selectedSortCard = node; node.classList.add('is-selected');
    }
    function placeSortCard(type) {
        if (!selectedSortCard || state.sorted[selectedSortCard.dataset.id]) return;
        const card = findCard(selectedSortCard.dataset.id);
        if (card.type !== type) {
            showError('Неверная категория', `${card.name}: ${card.type === 'income' ? 'деньги поступают, поэтому это доход.' : 'за это нужно заплатить, поэтому это расход.'}`);
            selectedSortCard.classList.add('is-error');
            window.setTimeout(() => selectedSortCard && selectedSortCard.classList.remove('is-error'), 350);
            return;
        }
        state.sorted[card.id] = type;
        selectedSortCard = null;
        persist(); renderSort();
    }
    function renderPlan() {
        const current = scenario();
        const incomeTotal = sum(current.income), requiredTotal = sum(current.required);
        $('mn-m1-plan-title').textContent = `Собери план: ${current.name}`;
        $('mn-m1-plan-stats').innerHTML = stat('Доходы', money(incomeTotal)) + stat('На цель', money(state.goal)) + stat('Обязательное', money(requiredTotal));
        $('mn-m1-income-list').innerHTML = current.income.map(card => formatCard(card, card.note)).join('');
        $('mn-m1-required-list').innerHTML = current.required.map(card => formatCard(card)).join('');
        $('mn-m1-goal-options').innerHTML = [1000, 1500, 2000, 2500].map(goal => `<button class="mn-m1-choice ${state.goal === goal ? 'is-selected' : ''}" type="button" data-goal="${goal}">${money(goal)}</button>`).join('');
        $('mn-m1-optional-options').innerHTML = current.optional.map(card => `<label class="mn-m1-purchase ${state.selectedOptional.includes(card.id) ? 'is-selected' : ''}"><input type="checkbox" value="${card.id}" ${state.selectedOptional.includes(card.id) ? 'checked' : ''}><span>${card.emoji} ${card.name}<b>${money(card.amount)}</b></span></label>`).join('');
        $('mn-m1-goal-options').querySelectorAll('[data-goal]').forEach(button => button.addEventListener('click', () => { state.goal = Number(button.dataset.goal); state.goalLeft = state.goal; persist(); renderPlan(); }));
        $('mn-m1-optional-options').querySelectorAll('input').forEach(input => input.addEventListener('change', () => {
            state.selectedOptional = [...$('mn-m1-optional-options').querySelectorAll('input:checked')].map(item => item.value); persist(); renderPlan();
        }));
        const forecast = incomeTotal - state.goal - requiredTotal - sum(current.optional.filter(card => state.selectedOptional.includes(card.id))) - current.event.amount;
        const forecastEl = $('mn-m1-forecast');
        const weekButton = $('mn-m1-week-btn');
        if (forecast < 0) {
            forecastEl.className = 'mn-m1-forecast is-danger'; forecastEl.textContent = `План превышает бюджет на ${money(Math.abs(forecast))}. Уменьши цель или откажись от одной из покупок.`; weekButton.classList.add('mn-btn-locked');
        } else {
            forecastEl.className = 'mn-m1-forecast'; forecastEl.textContent = `Прогноз после обязательных расходов, выбранных покупок и события недели: останется ${money(forecast)}. Карточка «${current.event.name}» может пригодиться в конце недели.`; weekButton.classList.remove('mn-btn-locked');
        }
    }
    function stat(label, value) { return `<div class="mn-m1-stat"><span>${label}</span><strong>${value}</strong></div>`; }
    function beginWeek() {
        const current = scenario();
        const forecast = sum(current.income) - state.goal - sum(current.required) - sum(current.optional.filter(card => state.selectedOptional.includes(card.id))) - current.event.amount;
        if (forecast < 0) return;
        if (!state.weekStarted) {
            current.income.forEach(card => addOperation({ id: 'income:' + card.id, type: 'income', cardId: card.id, amount: card.amount, day: 1, source: 'income' }));
            current.required.forEach(card => addOperation({ id: 'required:' + card.id, type: 'expense', cardId: card.id, amount: card.amount, day: 1, source: 'available' }));
            state.goalLeft = state.goal;
            current.optional.filter(card => !card.decision && state.selectedOptional.includes(card.id)).forEach(card => addOperation({ id: 'auto:' + card.id, type: 'expense', cardId: card.id, amount: card.amount, day: 3, source: 'available' }));
            state.weekStarted = true;
        }
        persist(); show('purchase');
    }
    function payment(card, id, day, onComplete) {
        if (operationExists(id)) { onComplete(); return; }
        if (state.money < card.amount) {
            showError('Недостаточно денег', `На «${card.name}» не хватает денег даже вместе с накоплениями. Выбери другой вариант.`);
            return;
        }
        const fromGoal = Math.max(0, card.amount - available());
        const completePayment = () => {
            if (fromGoal > 0) state.goalLeft -= fromGoal;
            addOperation({ id, type: 'expense', cardId: card.id, amount: card.amount, day, source: fromGoal > 0 ? 'goal' : 'available' });
            persist(); onComplete();
        };
        if (fromGoal > 0) {
            openModal({
                title: 'Использовать накопления?',
                text: `Для «${card.name}» нужно перенести ${money(fromGoal)} с цели. После оплаты на цели останется ${money(state.goalLeft - fromGoal)}.`,
                confirmLabel: 'Использовать накопления', cancelLabel: 'Отмена', onConfirm: completePayment
            });
            return;
        }
        completePayment();
    }
    function renderPurchase() {
        const current = scenario(), card = current.optional.find(item => item.decision);
        $('mn-m1-purchase-day').textContent = 'День 5 из 7 · Пятница';
        $('mn-m1-purchase-title').textContent = card.name === 'Кино' ? 'Друзья зовут в кино' : `Решение: ${card.name}`;
        $('mn-m1-purchase-stats').innerHTML = stat('Можно потратить', money(available())) + stat('На цель', money(state.goalLeft)) + stat('До конца', '2 дня');
        $('mn-m1-purchase-card').innerHTML = `<div class="mn-m1-decision-card__icon">${card.emoji}</div><div><small>Из твоего набора карточек</small><h3>${card.name} · ${money(card.amount)}</h3><p>${state.selectedOptional.includes(card.id) ? 'Эта покупка есть в твоём плане, но решение можно изменить.' : 'Ты не добавил эту покупку в план, но ещё можешь принять решение.'}</p></div>`;
        const actions = $('mn-m1-purchase-actions');
        if (state.decision) {
            actions.innerHTML = `<div class="mn-m1-resolved">Решение принято: ${state.decision === 'paid' ? `оплачено ${money(card.amount)}` : card.alternativeText}</div><button class="mn-btn-start" type="button" id="mn-m1-next-event">Перейти к событию недели</button>`;
            $('mn-m1-next-event').addEventListener('click', () => show('event'));
            return;
        }
        actions.innerHTML = `<button class="mn-m1-action-btn is-primary" type="button" data-action="pay"><strong>Выбрать ${card.name.toLowerCase()} · ${money(card.amount)}</strong><span>Из доступного остатка</span></button><button class="mn-m1-action-btn" type="button" data-action="skip"><strong>${card.alternative}</strong><span>${card.alternativeText}</span></button>`;
        actions.querySelector('[data-action="pay"]').addEventListener('click', () => {
            payment(card, 'decision:' + card.id, 5, () => { state.decision = 'paid'; persist(); renderPurchase(); });
        });
        actions.querySelector('[data-action="skip"]').addEventListener('click', () => { state.decision = 'free'; persist(); renderPurchase(); });
    }
    function renderEvent() {
        const card = scenario().event;
        $('mn-m1-event-day').textContent = 'День 6 из 7 · Суббота';
        $('mn-m1-event-title').textContent = card.title;
        $('mn-m1-event-stats').innerHTML = stat('Можно потратить', money(available())) + stat('На цель', money(state.goalLeft)) + stat('До конца', '1 день');
        $('mn-m1-event-card').innerHTML = `<div class="mn-m1-decision-card__icon">${card.emoji}</div><div><small>Из твоего набора карточек</small><h3>${card.name} · ${money(card.amount)}</h3><p>${card.text}</p></div>`;
        const actions = $('mn-m1-event-actions');
        if (state.eventDecision) {
            actions.innerHTML = `<div class="mn-m1-resolved">${state.eventDecision === 'paid' ? `Расход оплачен. Задача «${card.task}» будет выполнена.` : `Расход отложен. ${card.consequence}.`}</div><button class="mn-btn-start" type="button" id="mn-m1-show-summary">Посмотреть итоги</button>`;
            $('mn-m1-show-summary').addEventListener('click', () => show('summary'));
            return;
        }
        actions.innerHTML = `<button class="mn-m1-action-btn is-primary" type="button" data-action="pay"><strong>Оплатить · ${money(card.amount)}</strong><span>Выполнить задачу недели</span></button><button class="mn-m1-action-btn" type="button" data-action="postpone"><strong>Отложить расход</strong><span>${card.consequence}</span></button>`;
        actions.querySelector('[data-action="pay"]').addEventListener('click', () => {
            payment(card, 'event:' + card.id, 6, () => { state.eventDecision = 'paid'; persist(); renderEvent(); });
        });
        actions.querySelector('[data-action="postpone"]').addEventListener('click', () => { state.eventDecision = 'postponed'; persist(); renderEvent(); });
    }
    function renderSummary() {
        const current = scenario();
        const taskCompleted = state.eventDecision === 'paid';
        const success = taskCompleted && state.goalLeft >= state.goal && state.money >= 0;
        $('mn-m1-summary-icon').textContent = success ? '🎉' : '🤔';
        $('mn-m1-summary-title').textContent = success ? 'Неделя пройдена. Цель сохранена!' : 'Неделю можно спланировать лучше';
        $('mn-m1-summary-lead').textContent = success ? 'Ты оплатил обязательное и выбрал, что важно тебе.' : 'Посмотри на результат и попробуй изменить план этого же набора.';
        const percent = state.goal ? Math.min(100, Math.round(state.goalLeft / state.goal * 100)) : 0;
        $('mn-m1-goal-progress').innerHTML = `<div><span>На цель</span><b>${money(state.goalLeft)} из ${money(state.goal)}</b></div><i><em style="width:${percent}%"></em></i>`;
        const expenses = state.operations.filter(operation => operation.type === 'expense');
        $('mn-m1-paid-list').innerHTML = expenses.length ? expenses.map(operation => {
            const card = findCard(operation.cardId); return formatCard(card, `День ${operation.day}${operation.source === 'goal' ? ' · с цели' : ''}`);
        }).join('') : '<p>Пока нет оплаченных операций.</p>';
        const resultItems = [
            `<span class="mn-m1-list__item"><span>Обязательные платежи</span><b>✓ Оплачены</b></span>`,
            `<span class="mn-m1-list__item"><span>Задача недели</span><b class="${taskCompleted ? 'is-ok' : 'is-bad'}">${taskCompleted ? '✓ Выполнена' : '✗ Не выполнена'}</b></span>`,
            `<span class="mn-m1-list__item"><span>Свободный остаток</span><b>${money(available())}</b></span>`
        ];
        $('mn-m1-result-list').innerHTML = resultItems.join('');
        const message = success ? `Твои решения сработали: ${state.decision === 'paid' ? 'выбранная покупка вписалась в бюджет. ' : 'ты выбрал бесплатную альтернативу. '}Цель сохранена, а обязательная задача выполнена.` : `${state.eventDecision !== 'paid' ? `${current.event.consequence}. ` : ''}${state.goalLeft < state.goal ? 'Для оплаты пришлось взять часть денег с цели. ' : ''}Переиграй этот набор и собери другой план.`;
        $('mn-m1-summary-message').textContent = message;
        const canAdvance = taskCompleted && success;
        $('mn-m1-finish-btn').hidden = !canAdvance;
        setCourseNextVisibility(canAdvance);
        if (canAdvance) publishCompletedAttempt(true);
    }
    function replaySame() {
        const previousOrder = [...state.cardOrder];
        clearSharedAttempt();
        state = freshState(state.scenarioId);
        state.cardOrder = previousOrder;
        state.queue = [...previousOrder];
        state.caught = [...previousOrder];
        state.sorted = Object.fromEntries(allCards().map(card => [card.id, card.type]));
        state.phase = 'plan';
        resumePhase = 'plan';
        persist(); syncResumeButton(); show('plan');
    }
    function newWeek() {
        const options = SCENARIOS.filter(item => item.id !== state.scenarioId);
        clearSharedAttempt();
        state = freshState(options[Math.floor(Math.random() * options.length)].id);
        persist(); startRound();
    }
    function bindStaticEvents() {
        $('mn-m1-start-btn').addEventListener('click', startNewGame);
        $('mn-m1-modal').addEventListener('click', event => { if (event.target === event.currentTarget) closeModal(); });
        $('mn-m1-resume-btn').addEventListener('click', () => {
            if (!hasResumableAttempt()) { syncResumeButton(); return; }
            show(resumePhase);
        });
        $('mn-btn-left').addEventListener('click', () => moveCat(0));
        $('mn-btn-right').addEventListener('click', () => moveCat(1));
        document.addEventListener('keydown', event => {
            if (['ArrowLeft', 'a', 'A', 'ф', 'Ф'].includes(event.key)) moveCat(0);
            if (['ArrowRight', 'd', 'D', 'в', 'В'].includes(event.key)) moveCat(1);
        });
        root.querySelectorAll('.mn-sort-zone').forEach(zone => {
            zone.addEventListener('click', () => placeSortCard(zone.dataset.type));
            zone.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); placeSortCard(zone.dataset.type); } });
            zone.addEventListener('dragover', event => { event.preventDefault(); zone.classList.add('drag-over'); });
            zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
            zone.addEventListener('drop', event => { event.preventDefault(); zone.classList.remove('drag-over'); placeSortCard(zone.dataset.type); });
        });
        $('mn-m1-plan-btn').addEventListener('click', () => { if (Object.keys(state.sorted).length === 10) show('plan'); });
        $('mn-m1-week-btn').addEventListener('click', beginWeek);
        $('mn-m1-replay-btn').addEventListener('click', replaySame);
        $('mn-m1-new-week-btn').addEventListener('click', newWeek);
        $('mn-m1-finish-btn').addEventListener('click', () => {
            if (window.MNFinish && typeof window.MNFinish.go === 'function') window.MNFinish.go();
            else showError('Не удалось перейти дальше', 'Обновите страницу и попробуйте ещё раз.');
        });
    }
    bindStaticEvents();
    syncResumeButton();
    setProgress('intro');
})();
