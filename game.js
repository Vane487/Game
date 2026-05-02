/**
 * ЧИСТІ ФУНКЦІЇ
 */
const shuffle = (array) => {
    const arr = [...array];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
};

const createDeck = (rows, cols) => {
    const icons = ['🍎', '🍌', '🍇', '🍒', '🥝', '🍉', '🍍', '🥑', '🍋', '🍓'];
    const count = rows * cols;
    const pairs = icons.slice(0, count / 2);
    return shuffle([...pairs, ...pairs]);
};

/**
 * СТАН ГРИ
 */
let state = {
    config: { rows: 0, cols: 0, timeLimit: 0, totalRounds: 1 },
    currentRound: 1,
    timer: 0,
    interval: null,
    flipped: [],
    matched: 0,
    moves: 0,
    players: [],
    currentPlayerIdx: 0,
    scores: [0, 0],
    history: []
};

// Використовуємо об'єкт для доступу до UI елементів після завантаження сторінки
let UI = {};

document.addEventListener('DOMContentLoaded', () => {
    UI = {
        setup: document.getElementById('setup-screen'),
        game: document.getElementById('game-screen'),
        board: document.getElementById('board'),
        timer: document.getElementById('timer-val'),
        moves: document.getElementById('moves-val'),
        activePlayer: document.getElementById('active-player'),
        mode: document.getElementById('mode-select'),
        p2Name: document.getElementById('p2-name')
    };

    // Обробка показу імені другого гравця
    if (UI.mode) {
        UI.mode.onchange = () => {
            UI.p2Name.style.display = UI.mode.value === "2" ? "inline-block" : "none";
        };
    }

    // Керування кнопками
    document.getElementById('start-btn').onclick = startGame;
    document.getElementById('reset-config-btn').onclick = () => location.reload();
    document.getElementById('restart-btn').onclick = () => {
        if (confirm("Почати раунд спочатку?")) startNewRound();
    };
});

function startGame() {
    const sizeInput = document.getElementById('grid-size').value;
    const [r, c] = sizeInput.split('x').map(Number);
    const difficulty = document.getElementById('difficulty').value;

    // ВИПРАВЛЕНО: Використовуємо rounds-input як у вашому HTML
    const roundsInput = document.getElementById('rounds-input');

    const timeMap = { easy: 180, normal: 120, hard: 60 };

    state.config = {
        rows: r,
        cols: c,
        timeLimit: timeMap[difficulty],
        totalRounds: parseInt(roundsInput.value) || 1
    };

    state.players = [document.getElementById('p1-name').value || "Ванесса"];
    if (UI.mode.value === "2") {
        state.players.push(UI.p2Name.value || "Гравець 2");
    }

    state.currentRound = 1;
    state.history = [];

    UI.setup.style.display = 'none';
    UI.game.style.display = 'block';

    startNewRound();
}

function startNewRound() {
    clearInterval(state.interval);
    state.timer = state.config.timeLimit;
    state.moves = 0;
    state.matched = 0;
    state.flipped = [];
    state.currentPlayerIdx = 0;
    state.scores = [0, 0];

    UI.moves.innerText = "0";
    UI.activePlayer.innerText = state.players[0];

    const deck = createDeck(state.config.rows, state.config.cols);
    renderBoard(deck);
    startTimer();
}

function renderBoard(deck) {
    UI.board.innerHTML = '';
    UI.board.style.gridTemplateColumns = `repeat(${state.config.cols}, 80px)`;

    deck.forEach(val => {
        const card = document.createElement('div');
        card.className = 'card';
        card.innerHTML = `
            <div class="card-inner">
                <div class="card-front"></div>
                <div class="card-back">${val}</div>
            </div>`;

        card.onclick = () => handleFlip(card, val, deck.length / 2);
        UI.board.appendChild(card);
    });
}

function handleFlip(card, val, totalPairs) {
    if (state.flipped.length === 2 || card.classList.contains('flipped') || card.classList.contains('matched')) return;

    card.classList.add('flipped');
    state.flipped.push({ card, val });

    if (state.flipped.length === 2) {
        state.moves++;
        UI.moves.innerText = state.moves;

        const [c1, c2] = state.flipped;
        if (c1.val === c2.val) {
            c1.card.classList.add('matched');
            c2.card.classList.add('matched');
            state.matched++;
            state.scores[state.currentPlayerIdx]++;
            state.flipped = [];

            if (state.matched === totalPairs) {
                setTimeout(endRound, 500);
            }
        } else {
            setTimeout(() => {
                c1.card.classList.remove('flipped');
                c2.card.classList.remove('flipped');
                state.flipped = [];
                if (state.players.length > 1) {
                    state.currentPlayerIdx = state.currentPlayerIdx === 0 ? 1 : 0;
                    UI.activePlayer.innerText = state.players[state.currentPlayerIdx];
                }
            }, 800);
        }
    }
}

function endRound() {
    clearInterval(state.interval);
    state.history.push({
        round: state.currentRound,
        moves: state.moves,
        time: state.config.timeLimit - state.timer,
        scores: [...state.scores]
    });

    if (state.currentRound < state.config.totalRounds) {
        alert(`Раунд ${state.currentRound} завершено!`);
        state.currentRound++;
        startNewRound();
    } else {
        showFinalStats();
    }
}

function showFinalStats() {
    let msg = "🏁 ГРА ЗАВЕРШЕНА!\n\nСтатистика:\n";
    let p1Total = 0, p2Total = 0;

    state.history.forEach(h => {
        msg += `Раунд ${h.round}: ${h.moves} ходів, ${h.time}с.\n`;
        p1Total += h.scores[0];
        if (state.players.length > 1) p2Total += h.scores[1];
    });

    if (state.players.length > 1) {
        msg += `\nРахунок: ${state.players[0]} (${p1Total}) - ${state.players[1]} (${p2Total})\n`;
        const winner = p1Total > p2Total ? state.players[0] : (p2Total > p1Total ? state.players[1] : "Нічия");
        msg += `🏆 Переміг: ${winner}`;
    }

    alert(msg);
    location.reload();
}

function startTimer() {
    state.interval = setInterval(() => {
        state.timer--;
        const m = Math.floor(state.timer / 60);
        const s = state.timer % 60;
        UI.timer.innerText = `${m}:${s < 10 ? '0' + s : s}`;
        if (state.timer <= 0) {
            clearInterval(state.interval);
            alert("Час вийшов!");
            endRound();
        }
    }, 1000);
}