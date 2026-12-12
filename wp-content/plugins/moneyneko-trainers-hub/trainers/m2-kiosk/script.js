(function () {
    'use strict';

    const root = document.getElementById('mn-trainer-m2');
    if (!root) return;

    const context = window.mnM2Data || {};
    const userId = Number(context.userId) || 0;
    const courseId = Number(context.courseId) || 0;
    const sourceKey = 'mn-m1-completed-v1:' + userId + ':' + courseId;
    const money = value => new Intl.NumberFormat('ru-RU').format(Math.round(Number(value) || 0)) + ' ₽';
    const escapeHtml = value => String(value == null ? '' : value).replace(/[&<>"']/g, char => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
    }[char]));
    const categories = {
        food: 'Еда', transport: 'Транспорт', joy: 'Радость', necessary: 'Нужное'
    };
    const screens = Array.from(root.querySelectorAll('.mn-m2-screen'));
    const $ = id => document.getElementById(id);

    let source = null;
    let state = null;
    let stateKey = '';
    let activeDetective = 0;
    let uiFeedback = { income: '', largest: '', remaining: '', quiz: '' };

    function dayWord(count) {
        const lastTwo = count % 100;
        const last = count % 10;
        if (lastTwo >= 11 && lastTwo <= 14) return 'дней';
        if (last === 1) return 'день';
        if (last >= 2 && last <= 4) return 'дня';
        return 'дней';
    }
    function renderHeader(sourceData) {
        const streak = Math.max(0, Math.floor(Number(context.streak) || 0));
        $('mn-m2-streak').hidden = streak < 1;
        if (streak > 0) {
            $('mn-m2-streak-value').textContent = streak + ' ' + dayWord(streak);
            $('mn-m2-streak-caption').textContent = 'входы в аккаунт подряд';
        }
        $('mn-m2-goal-value').textContent = sourceData ? money(sourceData.goalRemaining) : '—';
        $('mn-m2-goal-caption').textContent = sourceData ? 'отложено на этой неделе' : 'появится после недели';
    }

    const sample = {
        version: 1,
        attemptId: 'demo-week-v1',
        scenarioName: 'Учебный пример',
        completed: true,
        successful: true,
        goal: 1500,
        goalRemaining: 1500,
        totalIncome: 8500,
        totalExpenses: 6900,
        endingBalance: 1600,
        freeBalance: 100,
        transactions: [
            { id: 'demo-income-1', cardId: 'demo-income-1', type: 'income', name: 'Стипендия', emoji: '🎓', amount: 5000, day: 1, weekday: 'Понедельник', time: '09:00', statementLabel: 'Зачисление стипендии', category: 'income' },
            { id: 'demo-income-2', cardId: 'demo-income-2', type: 'income', name: 'Подарок на день рождения', emoji: '🎁', amount: 3000, day: 2, weekday: 'Вторник', time: '11:20', statementLabel: 'Перевод', category: 'income' },
            { id: 'demo-income-3', cardId: 'demo-income-3', type: 'income', name: 'Кешбэк', emoji: '💳', amount: 500, day: 4, weekday: 'Четверг', time: '10:00', statementLabel: 'Кешбэк', category: 'income' },
            { id: 'demo-expense-1', cardId: 'demo-expense-1', type: 'expense', name: 'Еда в столовой', emoji: '🍱', amount: 4000, day: 1, weekday: 'Понедельник', time: '12:45', statementLabel: 'Столовая', category: 'food', mysteryPriority: 20, detectiveHint: 'Это был обед в учебный день.' },
            { id: 'demo-expense-2', cardId: 'demo-expense-2', type: 'expense', name: 'Проезд', emoji: '🚌', amount: 1000, day: 1, weekday: 'Понедельник', time: '08:15', statementLabel: 'Проезд', category: 'transport', mysteryPriority: 10, detectiveHint: 'Оплата прошла до начала занятий.' },
            { id: 'demo-expense-3', cardId: 'demo-expense-3', type: 'expense', name: 'Интернет', emoji: '🌐', amount: 500, day: 2, weekday: 'Вторник', time: '09:10', statementLabel: 'Платёж за услуги', category: 'necessary', mysteryPriority: 30, detectiveHint: 'Эта услуга нужна, чтобы отправлять учебные работы.' },
            { id: 'demo-expense-4', cardId: 'demo-expense-4', type: 'expense', name: 'Кофе', emoji: '☕', amount: 500, day: 3, weekday: 'Среда', time: '14:30', statementLabel: 'Оплата картой', category: 'food', mysteryPriority: 95, detectiveHint: 'В среду после обеда ты купил горячий напиток.', nextWeekSuggestion: 'Взять кофе из дома', flexible: true },
            { id: 'demo-expense-5', cardId: 'demo-expense-5', type: 'expense', name: 'Кино', emoji: '🍿', amount: 500, day: 5, weekday: 'Пятница', time: '19:40', statementLabel: 'Оплата картой', category: 'joy', mysteryPriority: 90, detectiveHint: 'Покупка была вечером перед выходными.', nextWeekSuggestion: 'Выбрать прогулку вместо кино', flexible: true },
            { id: 'demo-expense-6', cardId: 'demo-expense-6', type: 'expense', name: 'Кабель для зарядки', emoji: '🔌', amount: 400, day: 6, weekday: 'Суббота', time: '16:20', statementLabel: 'Магазин электроники', category: 'necessary', mysteryPriority: 75, detectiveHint: 'Покупка помогла зарядить телефон для отправки проекта.' }
        ]
    };

    function normalizeSnapshot(snapshot) {
        if (!snapshot || snapshot.version !== 1 || snapshot.completed !== true || snapshot.successful !== true || !snapshot.attemptId || !Array.isArray(snapshot.transactions)) return null;
        const transactions = snapshot.transactions.map((transaction, index) => {
            if (!transaction || !['income', 'expense'].includes(transaction.type)) return null;
            const amount = Math.max(0, Math.round(Number(transaction.amount) || 0));
            if (!amount) return null;
            return {
                id: String(transaction.id || transaction.cardId || 'operation-' + index),
                cardId: String(transaction.cardId || transaction.id || 'operation-' + index),
                type: transaction.type,
                name: String(transaction.name || (transaction.type === 'income' ? 'Поступление' : 'Покупка')),
                emoji: String(transaction.emoji || (transaction.type === 'income' ? '💰' : '🧾')),
                amount,
                day: Math.min(7, Math.max(1, Number(transaction.day) || 1)),
                weekday: String(transaction.weekday || ''),
                time: String(transaction.time || '12:00'),
                statementLabel: String(transaction.statementLabel || transaction.name || 'Операция'),
                category: categories[transaction.category] ? transaction.category : (transaction.type === 'income' ? 'income' : 'necessary'),
                detectiveHint: String(transaction.detectiveHint || 'Вспомни, какое решение недели связано с этой покупкой.'),
                mysteryPriority: Number(transaction.mysteryPriority) || 0,
                nextWeekSuggestion: String(transaction.nextWeekSuggestion || ''),
                flexible: Boolean(transaction.flexible),
                source: String(transaction.source || '')
            };
        }).filter(Boolean);
        const income = transactions.filter(item => item.type === 'income');
        const expenses = transactions.filter(item => item.type === 'expense');
        if (!income.length || !expenses.length) return null;
        const totalIncome = income.reduce((total, item) => total + item.amount, 0);
        const totalExpenses = expenses.reduce((total, item) => total + item.amount, 0);
        const goalRemaining = Math.max(0, Math.round(Number(snapshot.goalRemaining) || 0));
        const endingBalance = Math.round(Number(snapshot.endingBalance) || 0);
        return {
            attemptId: String(snapshot.attemptId),
            scenarioName: String(snapshot.scenarioName || 'Учебная неделя'),
            isSample: false,
            goal: Math.max(0, Math.round(Number(snapshot.goal) || goalRemaining)),
            goalRemaining,
            totalIncome,
            totalExpenses,
            endingBalance,
            freeBalance: Math.max(0, Number.isFinite(Number(snapshot.freeBalance)) ? Math.round(Number(snapshot.freeBalance)) : endingBalance - goalRemaining),
            transactions
        };
    }

    function getExpenses() { return source.transactions.filter(item => item.type === 'expense'); }
    function getIncome() { return source.transactions.filter(item => item.type === 'income'); }
    function getMysteries() {
        return getExpenses().slice().sort((a, b) => (b.mysteryPriority - a.mysteryPriority) || a.day - b.day || a.time.localeCompare(b.time)).slice(0, Math.min(3, getExpenses().length));
    }
    function estimateMaximum() {
        return Math.max(1000, Math.ceil(source.totalIncome / 100) * 100);
    }
    function initialState() {
        return {
            version: 1,
            attemptId: source.attemptId,
            stage: 'intro',
            estimate: null,
            estimateConfirmed: false,
            estimateRevealed: false,
            detectiveAnswers: {},
            hintsShown: {},
            categoryAssignments: {},
            selectedExpenseId: '',
            quizAnswers: { income: '', largest: '', remaining: '' },
            quizPassed: false,
            nextWeekChoice: ''
        };
    }
    function persist() {
        if (!state || !stateKey) return;
        try { window.localStorage.setItem(stateKey, JSON.stringify(state)); }
        catch (error) { console.warn('[MoneyNeko M2]', error); }
    }
    function restoreState() {
        const fallback = initialState();
        try {
            const saved = JSON.parse(window.localStorage.getItem(stateKey));
            if (!saved || saved.version !== 1 || saved.attemptId !== source.attemptId) return fallback;
            const stages = ['intro', 'guess', 'detective', 'categories', 'quiz', 'result'];
            fallback.stage = stages.includes(saved.stage) ? saved.stage : 'intro';
            const passedEstimateStage = ['detective', 'categories', 'quiz', 'result'].includes(fallback.stage);
            fallback.estimateConfirmed = (typeof saved.estimateConfirmed === 'boolean' ? saved.estimateConfirmed : passedEstimateStage)
                && saved.estimate !== null
                && Number.isFinite(Number(saved.estimate));
            fallback.estimateRevealed = Boolean(saved.estimateRevealed) || passedEstimateStage;
            fallback.estimate = fallback.estimateConfirmed
                ? Math.max(0, Math.min(estimateMaximum(), Math.round(Number(saved.estimate) || 0)))
                : null;
            fallback.detectiveAnswers = saved.detectiveAnswers && typeof saved.detectiveAnswers === 'object' ? saved.detectiveAnswers : {};
            fallback.hintsShown = saved.hintsShown && typeof saved.hintsShown === 'object' ? saved.hintsShown : {};
            fallback.categoryAssignments = saved.categoryAssignments && typeof saved.categoryAssignments === 'object' ? saved.categoryAssignments : {};
            fallback.selectedExpenseId = String(saved.selectedExpenseId || '');
            fallback.quizAnswers = Object.assign(fallback.quizAnswers, saved.quizAnswers && typeof saved.quizAnswers === 'object' ? saved.quizAnswers : {});
            fallback.quizPassed = Boolean(saved.quizPassed);
            fallback.nextWeekChoice = String(saved.nextWeekChoice || '');
            if (fallback.stage === 'result' && !fallback.quizPassed) fallback.stage = 'quiz';
            return fallback;
        } catch (error) { return fallback; }
    }
    function saveAndRender() { persist(); render(); }
    function showScreen(name) {
        screens.forEach(screen => screen.classList.toggle('mn-m2-screen--active', screen.id === 'mn-m2-' + name));
    }
    function setSource(snapshot) {
        source = snapshot;
        stateKey = 'mn-m2-review-v1:' + userId + ':' + courseId + ':' + source.attemptId;
        state = restoreState();
        document.body.classList.add('mn-hide-sidebar');
        activeDetective = getMysteries().findIndex(item => !state.detectiveAnswers[item.id]);
        if (activeDetective < 0) activeDetective = Math.max(0, getMysteries().length - 1);
        renderHeader(source);
        $('mn-m2-map-link').href = String(context.gameUrl || $('mn-m2-map-link').href);
        $('mn-m2-intro-map-link').href = String(context.gameUrl || $('mn-m2-intro-map-link').href);
        render();
    }
    function render() {
        if (!source || !state) return;
        showScreen(state.stage);
        if (state.stage === 'intro') renderIntro();
        if (state.stage === 'guess') renderGuess();
        if (state.stage === 'detective') renderDetective();
        if (state.stage === 'categories') renderCategories();
        if (state.stage === 'quiz') renderQuiz();
        if (state.stage === 'result') renderResult();
    }
    function renderIntro() {
        const income = getIncome();
        const expenses = getExpenses();
        $('mn-m2-intro-badge').textContent = source.isSample ? 'УЧЕБНЫЙ ПРИМЕР' : 'НА ОСНОВЕ ТРЕНАЖЁРА «ПОЙМАЙ СВОЮ НЕДЕЛЮ»';
        $('mn-m2-intro-title').textContent = source.isSample ? 'Попробуем разобрать пример?' : 'Готов посмотреть, куда ушли деньги?';
        $('mn-m2-intro-week').textContent = source.isSample ? 'Учебный пример · суммы вымышлены для знакомства с тренажёром' : 'Сценарий «' + source.scenarioName + '» · завершённая попытка тренажёра «Поймай свою неделю»';
        $('mn-m2-intro-income').textContent = money(source.totalIncome);
        $('mn-m2-intro-expenses').textContent = String(expenses.length);
        $('mn-m2-intro-goal').textContent = money(source.goalRemaining);
        $('mn-m2-intro-income-count').textContent = income.length + (income.length === 1 ? ' источник' : income.length < 5 ? ' источника' : ' источников');
        $('mn-m2-intro-expense-count').textContent = expenses.length === 1 ? 'оплаченная операция' : expenses.length < 5 ? 'оплаченные операции' : 'оплаченных операций';
        $('mn-m2-intro-note').textContent = source.isSample
            ? 'Это отдельный учебный пример. Его операции не связаны с твоими личными данными из тренажёра «Поймай свою неделю».'
            : 'В разбор попадут только поступления и расходы из завершённой попытки тренажёра «Поймай свою неделю». Ошибка в оценке не штрафуется, реальные операции не изменяются.';
    }
    function renderGuess() {
        const range = $('mn-m2-estimate-range');
        const max = estimateMaximum();
        const confirmed = state.estimateConfirmed && state.estimate !== null && Number.isFinite(Number(state.estimate));
        range.max = String(max);
        range.value = String(confirmed ? Math.min(max, Math.max(0, state.estimate)) : Math.round(max / 200) * 100);
        range.disabled = Boolean(state.estimateRevealed);
        $('mn-m2-estimate-output').textContent = confirmed ? money(state.estimate) : 'Выбери сумму';
        $('mn-m2-income-total').textContent = money(source.totalIncome);
        $('mn-m2-range-max').textContent = money(max);
        const reveal = $('mn-m2-estimate-reveal');
        reveal.hidden = !state.estimateRevealed;
        const continueButton = $('mn-m2-open-statement');
        continueButton.disabled = !confirmed;
        continueButton.textContent = state.estimateRevealed ? 'Перейти к сводке банка →' : 'Сверить с фактом →';
        root.querySelectorAll('[data-estimate-step]').forEach(button => { button.disabled = Boolean(state.estimateRevealed); });
        if (state.estimateRevealed && confirmed) {
            const difference = source.totalExpenses - state.estimate;
            $('mn-m2-confirmed-estimate').textContent = money(state.estimate);
            $('mn-m2-actual-expenses').textContent = money(source.totalExpenses);
            $('mn-m2-estimate-difference').textContent = difference === 0
                ? 'Твоя оценка совпала с фактом.'
                : 'По факту потрачено на ' + money(Math.abs(difference)) + (difference > 0 ? ' больше, чем ты оценил.' : ' меньше, чем ты оценил.');
        }
        $('mn-m2-guess-note').textContent = source.isSample
            ? 'Это учебный пример. Сначала оцени расходы, затем сравнишь ответ с учебными данными.'
            : 'Штрафа за промах нет. Сначала оцени расходы по памяти — затем сравнишь ответ с операциями своей недели.';
    }
    function transactionRow(transaction, hidden) {
        const label = hidden ? 'Оплата картой · покупка не распознана' : transaction.statementLabel;
        return '<div class="mn-m2-statement-row' + (hidden ? ' is-mystery' : '') + '">' +
            '<span class="mn-m2-statement-icon" aria-hidden="true">' + (hidden ? '❔' : escapeHtml(transaction.emoji)) + '</span>' +
            '<span class="mn-m2-statement-detail"><strong>' + escapeHtml(label) + '</strong><small>' + escapeHtml(transaction.weekday || ('День ' + transaction.day)) + ' · ' + escapeHtml(transaction.time) + '</small></span>' +
            '<b>− ' + money(transaction.amount) + '</b></div>';
    }
    function renderDetective() {
        const mysteries = getMysteries();
        const target = mysteries[activeDetective] || mysteries.find(item => !state.detectiveAnswers[item.id]);
        const found = mysteries.filter(item => state.detectiveAnswers[item.id]).length;
        $('mn-m2-detective-step').textContent = '1 ИЗ 3 · ДЕТЕКТИВ-КОТ · ' + Math.min(found + (target && !state.detectiveAnswers[target.id] ? 1 : 0), mysteries.length) + ' / ' + mysteries.length;
        $('mn-m2-statement-income').textContent = money(source.totalIncome);
        $('mn-m2-statement-list').innerHTML = getIncome().map(item => '<div class="mn-m2-statement-row is-income"><span class="mn-m2-statement-icon" aria-hidden="true">' + escapeHtml(item.emoji) + '</span><span class="mn-m2-statement-detail"><strong>' + escapeHtml(item.statementLabel) + '</strong><small>' + escapeHtml(item.weekday || ('День ' + item.day)) + ' · ' + escapeHtml(item.time) + '</small></span><b>+ ' + money(item.amount) + '</b></div>').join('') + mysteries.map(item => transactionRow(item, true)).join('') + getExpenses().filter(item => !mysteries.some(mystery => mystery.id === item.id)).map(item => transactionRow(item, false)).join('');
        $('mn-m2-found-count').textContent = 'Найдено ' + found + ' из ' + mysteries.length;
        const complete = found === mysteries.length;
        $('mn-m2-detective-next').disabled = !complete;
        $('mn-m2-detective-next').textContent = complete ? 'Перейти к категориям' : 'Далее';
        const answers = $('mn-m2-detective-answers');
        const questionTitle = $('mn-m2-detective-question-title');
        const feedback = $('mn-m2-detective-feedback');
        const hintButton = $('mn-m2-hint-button');
        const hintText = $('mn-m2-hint-text');
        if (complete) {
            questionTitle.textContent = 'Все три операции найдены. Теперь разложи расходы по категориям.';
            answers.innerHTML = '';
            feedback.textContent = 'Ошибочные ответы не штрафуются — можно спокойно разобраться.';
            hintButton.hidden = true;
            hintText.hidden = true;
            return;
        }
        activeDetective = Math.max(0, mysteries.findIndex(item => !state.detectiveAnswers[item.id]));
        const current = mysteries[activeDetective];
        questionTitle.textContent = 'Что было оплачено ' + (current.weekday || ('в день ' + current.day)).toLowerCase() + ' в ' + current.time + ' на ' + money(current.amount) + '?';
        answers.innerHTML = getExpenses().map(item => '<button class="mn-m2-answer' + (state.detectiveAnswers[current.id] ? ' is-selected' : '') + '" type="button" data-detective-choice="' + escapeHtml(item.id) + '"><span>' + escapeHtml(item.emoji) + ' ' + escapeHtml(item.name) + '</span><b>' + money(item.amount) + '</b></button>').join('');
        feedback.textContent = uiFeedback.detective || '';
        hintButton.hidden = Boolean(state.hintsShown[current.id]);
        hintText.hidden = !state.hintsShown[current.id];
        hintText.textContent = state.hintsShown[current.id] ? current.detectiveHint : '';
    }
    function renderCategories() {
        const expenses = getExpenses();
        if (!state.selectedExpenseId || !expenses.some(item => item.id === state.selectedExpenseId)) {
            state.selectedExpenseId = (expenses.find(item => !state.categoryAssignments[item.id]) || expenses[0] || {}).id || '';
        }
        const assigned = expenses.filter(item => categories[state.categoryAssignments[item.id]]).length;
        $('mn-m2-category-count').textContent = 'Разложено ' + assigned + ' из ' + expenses.length;
        $('mn-m2-build-table').disabled = assigned !== expenses.length;
        $('mn-m2-category-list').innerHTML = expenses.map(item => {
            const selected = state.selectedExpenseId === item.id;
            const category = categories[state.categoryAssignments[item.id]];
            return '<button class="mn-m2-transaction' + (selected ? ' is-active' : '') + (category ? ' is-categorized' : '') + '" type="button" data-expense-select="' + escapeHtml(item.id) + '" aria-pressed="' + selected + '"><span class="mn-m2-transaction-icon" aria-hidden="true">' + escapeHtml(item.emoji) + '</span><span class="mn-m2-transaction-detail"><strong>' + escapeHtml(item.name) + '</strong><small>' + escapeHtml(item.weekday || ('День ' + item.day)) + ' · ' + escapeHtml(item.time) + (category ? ' · ' + escapeHtml(category) : '') + '</small></span><b>' + money(item.amount) + '</b></button>';
        }).join('');
        const selected = expenses.find(item => item.id === state.selectedExpenseId);
        $('mn-m2-category-question').textContent = selected ? 'Куда отнести «' + selected.name + '»?' : 'Выбери расход из списка.';
        root.querySelectorAll('[data-category]').forEach(button => {
            button.classList.toggle('is-selected', Boolean(selected && state.categoryAssignments[selected.id] === button.dataset.category));
            button.setAttribute('aria-pressed', String(Boolean(selected && state.categoryAssignments[selected.id] === button.dataset.category)));
        });
    }
    function getCategoryTotals() {
        return getExpenses().reduce((totals, transaction) => {
            const category = state.categoryAssignments[transaction.id];
            if (categories[category]) totals[category] += transaction.amount;
            return totals;
        }, { food: 0, transport: 0, joy: 0, necessary: 0 });
    }
    function renderQuiz() {
        const totals = getCategoryTotals();
        const total = Object.values(totals).reduce((sum, value) => sum + value, 0);
        $('mn-m2-category-totals').innerHTML = Object.keys(categories).map(key => {
            const percent = total ? Math.round(totals[key] / total * 100) : 0;
            return '<div class="mn-m2-category-total"><div><span>' + escapeHtml(categories[key]) + '</span><strong>' + money(totals[key]) + '</strong></div><i><em style="width:' + percent + '%"></em></i><small>' + percent + '% расходов</small></div>';
        }).join('');
        $('mn-m2-expense-total').textContent = money(total);
        const incomes = getIncome();
        $('mn-m2-income-answers').innerHTML = incomes.map(item => '<button class="mn-m2-answer' + (state.quizAnswers.income === item.id ? ' is-selected' : '') + '" type="button" data-income-choice="' + escapeHtml(item.id) + '" aria-pressed="' + String(state.quizAnswers.income === item.id) + '"><span>' + escapeHtml(item.emoji) + ' ' + escapeHtml(item.name) + '</span><b>' + money(item.amount) + '</b></button>').join('');
        $('mn-m2-largest-answers').innerHTML = Object.keys(categories).map(key => '<button class="mn-m2-choice' + (state.quizAnswers.largest === key ? ' is-selected' : '') + '" type="button" data-largest-choice="' + key + '" aria-pressed="' + String(state.quizAnswers.largest === key) + '">' + escapeHtml(categories[key]) + '</button>').join('');
        const remaining = $('mn-m2-remaining-answer');
        if (document.activeElement !== remaining) remaining.value = state.quizAnswers.remaining;
        $('mn-m2-income-feedback').textContent = uiFeedback.income;
        $('mn-m2-largest-feedback').textContent = uiFeedback.largest;
        $('mn-m2-remaining-feedback').textContent = uiFeedback.remaining;
        $('mn-m2-quiz-feedback').textContent = uiFeedback.quiz;
        if (state.quizPassed) {
            state.stage = 'result';
            persist();
            render();
        }
    }
    function getLargestCategories() {
        const totals = getCategoryTotals();
        const max = Math.max.apply(null, Object.values(totals));
        return Object.keys(totals).filter(key => totals[key] === max);
    }
    function getLargestIncomes() {
        const incomes = getIncome();
        const max = Math.max.apply(null, incomes.map(item => item.amount));
        return incomes.filter(item => item.amount === max).map(item => item.id);
    }
    function renderResult() {
        const estimate = Number(state.estimate) || 0;
        const difference = Math.abs(estimate - source.totalExpenses);
        const percent = source.totalExpenses ? difference / source.totalExpenses * 100 : 0;
        const largest = getLargestCategories().map(key => categories[key]).join(' и ');
        $('mn-m2-result-lead').textContent = 'По твоей оценке — ' + money(estimate) + ', по операциям — ' + money(source.totalExpenses) + '. Разница: ' + money(difference) + (percent <= 10 ? ' — точность в пределах 10%.' : '. Это наблюдение, а не оценка или штраф.');
        $('mn-m2-result-insight').textContent = 'Больше всего ушло на «' + largest + '». На цель осталось ' + money(source.goalRemaining) + ', свободный остаток после цели — ' + money(source.freeBalance) + '.';
        const choices = [{ id: 'same', label: 'Оставить план без изменений на следующую неделю' }];
        getExpenses().filter(item => item.flexible && item.nextWeekSuggestion).slice(0, 3).forEach(item => {
            choices.push({ id: 'reduce:' + item.id, label: item.nextWeekSuggestion + ' (сейчас ' + item.name.toLowerCase() + ')' });
        });
        choices.push({ id: 'goal-plus-500', label: 'Попробовать отложить на цель ещё 500 ₽' });
        $('mn-m2-next-options').innerHTML = choices.map(choice => '<button class="mn-m2-next-option' + (state.nextWeekChoice === choice.id ? ' is-selected' : '') + '" type="button" data-next-choice="' + escapeHtml(choice.id) + '" aria-pressed="' + String(state.nextWeekChoice === choice.id) + '">' + escapeHtml(choice.label) + '</button>').join('');
        $('mn-m2-next-feedback').textContent = state.nextWeekChoice ? 'Идея сохранена только в этом браузере. Она не меняет расходы прошлой недели.' : 'Выбери идею на следующую неделю — решение остаётся за тобой.';
        const badges = [];
        badges.push('<span class="mn-m2-badge">🔎 Детектив недели</span>');
        if (percent <= 10) badges.push('<span class="mn-m2-badge">🎯 Чутьё: близко к факту</span>');
        if (source.isSample) badges.push('<span class="mn-m2-badge is-demo">📘 Учебный пример</span>');
        $('mn-m2-badges').innerHTML = badges.join('');
    }
    function startWithSnapshot(snapshot) {
        const normalized = normalizeSnapshot(snapshot);
        if (!normalized) return false;
        setSource(normalized);
        return true;
    }
    function showSourceScreen(message) {
        $('mn-m2-source-message').textContent = message;
        renderHeader(null);
        $('mn-m2-map-link').href = String(context.gameUrl || $('mn-m2-map-link').href);
        $('mn-m2-intro-map-link').href = String(context.gameUrl || $('mn-m2-intro-map-link').href);
        showScreen('source');
    }
    function beginDetective() {
        state.stage = 'detective';
        uiFeedback.detective = '';
        saveAndRender();
    }
    function checkQuiz() {
        const correctIncome = getLargestIncomes().includes(state.quizAnswers.income);
        const correctLargest = getLargestCategories().includes(state.quizAnswers.largest);
        const correctRemaining = state.quizAnswers.remaining !== '' && Math.abs(Number(state.quizAnswers.remaining) - source.freeBalance) <= 1;
        uiFeedback.income = correctIncome ? 'Верно: это самый крупный источник поступлений.' : (state.quizAnswers.income ? 'Сверь суммы поступлений в таблице и попробуй ещё раз.' : 'Выбери источник поступления.');
        uiFeedback.largest = correctLargest ? 'Верно: это самая большая категория расходов.' : (state.quizAnswers.largest ? 'Сравни суммы в категориях и попробуй ещё раз.' : 'Выбери категорию.');
        uiFeedback.remaining = correctRemaining ? 'Верно: цель уже отложена, это свободный остаток.' : (state.quizAnswers.remaining === '' ? 'Введи сумму из остатка после вычета цели.' : 'Проверь итог поступлений, расходов и цели в таблице.');
        const allCorrect = correctIncome && correctLargest && correctRemaining;
        uiFeedback.quiz = allCorrect ? 'Отлично! Таблица собрана и проверена.' : 'Можно исправить ответы здесь — начинать заново не нужно.';
        if (allCorrect) {
            state.quizPassed = true;
            state.stage = 'result';
        }
        saveAndRender();
    }

    root.addEventListener('input', event => {
        if (event.target.id === 'mn-m2-estimate-range') {
            state.estimate = Math.round(Number(event.target.value) || 0);
            state.estimateConfirmed = true;
            $('mn-m2-estimate-output').textContent = money(state.estimate);
            $('mn-m2-open-statement').disabled = false;
            persist();
        }
        if (event.target.id === 'mn-m2-remaining-answer') {
            state.quizAnswers.remaining = event.target.value;
            persist();
        }
    });
    root.addEventListener('click', event => {
        const target = event.target.closest('button');
        if (!target || !root.contains(target)) return;
        if (target.id === 'mn-m2-sample-button') {
            const normalized = normalizeSnapshot(Object.assign({}, sample, { isSample: true }));
            normalized.isSample = true;
            setSource(normalized);
        } else if (target.id === 'mn-m2-start-review') {
            state.stage = 'guess';
            saveAndRender();
        } else if (target.hasAttribute('data-estimate-step')) {
            const max = estimateMaximum();
            const current = state.estimateConfirmed ? state.estimate : Math.round(max / 200) * 100;
            state.estimate = Math.min(max, Math.max(0, current + Number(target.dataset.estimateStep)));
            state.estimateConfirmed = true;
            saveAndRender();
        } else if (target.id === 'mn-m2-open-statement') {
            if (!state.estimateConfirmed || !Number.isFinite(Number(state.estimate))) return;
            if (!state.estimateRevealed) {
                state.estimateRevealed = true;
                saveAndRender();
            } else {
                beginDetective();
            }
        } else if (target.hasAttribute('data-detective-choice')) {
            const mysteries = getMysteries();
            const current = mysteries.find(item => !state.detectiveAnswers[item.id]);
            if (!current) return;
            if (target.dataset.detectiveChoice === current.id) {
                state.detectiveAnswers[current.id] = true;
                activeDetective = mysteries.findIndex(item => !state.detectiveAnswers[item.id]);
                uiFeedback.detective = 'Верно! Операция найдена.';
            } else {
                uiFeedback.detective = 'Пока не совпало. Штрафа нет — попробуй ещё раз или открой подсказку.';
            }
            saveAndRender();
        } else if (target.id === 'mn-m2-hint-button') {
            const current = getMysteries().find(item => !state.detectiveAnswers[item.id]);
            if (current) state.hintsShown[current.id] = true;
            saveAndRender();
        } else if (target.id === 'mn-m2-detective-next') {
            if (getMysteries().every(item => state.detectiveAnswers[item.id])) {
                state.stage = 'categories';
                saveAndRender();
            }
        } else if (target.hasAttribute('data-expense-select')) {
            state.selectedExpenseId = target.dataset.expenseSelect;
            saveAndRender();
        } else if (target.hasAttribute('data-category')) {
            if (state.selectedExpenseId) {
                state.categoryAssignments[state.selectedExpenseId] = target.dataset.category;
                const next = getExpenses().find(item => !state.categoryAssignments[item.id]);
                if (next) state.selectedExpenseId = next.id;
            }
            saveAndRender();
        } else if (target.id === 'mn-m2-build-table') {
            if (getExpenses().every(item => categories[state.categoryAssignments[item.id]])) {
                state.stage = 'quiz';
                saveAndRender();
            }
        } else if (target.hasAttribute('data-income-choice')) {
            state.quizAnswers.income = target.dataset.incomeChoice;
            uiFeedback.income = '';
            saveAndRender();
        } else if (target.hasAttribute('data-largest-choice')) {
            state.quizAnswers.largest = target.dataset.largestChoice;
            uiFeedback.largest = '';
            saveAndRender();
        } else if (target.id === 'mn-m2-check-quiz') {
            checkQuiz();
        } else if (target.hasAttribute('data-next-choice')) {
            state.nextWeekChoice = target.dataset.nextChoice;
            saveAndRender();
        } else if (target.id === 'mn-m2-replay') {
            state = initialState();
            state.stage = 'guess';
            uiFeedback = { income: '', largest: '', remaining: '', quiz: '' };
            activeDetective = 0;
            saveAndRender();
        } else if (target.id === 'mn-m2-continue') {
            if (window.MNFinish && typeof window.MNFinish.go === 'function') window.MNFinish.go();
            else window.location.href = String(context.gameUrl || '/главная/game/');
        }
    });

    let savedSnapshot = null;
    try { savedSnapshot = JSON.parse(window.localStorage.getItem(sourceKey)); } catch (error) { savedSnapshot = null; }
    if (!startWithSnapshot(savedSnapshot)) {
        showSourceScreen('Завершённая попытка тренажёра «Поймай свою неделю» пока не найдена. Пройди его, чтобы продолжить со своими операциями, или открой отдельный учебный пример.');
    }
}());
