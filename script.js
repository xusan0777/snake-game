// ===== Sozlamalar =====
const CONFIG = {
    GRID_SIZE: 20,          // 20x20 katak
    BASE_SPEED: 150,        // Boshlang'ich tezlik (ms)
    MIN_SPEED: 60,          // Maksimal tezlik
    SPEED_STEP: 8,          // Har daraja uchun tezlashuv
    POINTS_PER_FOOD: 10,
    LEVEL_UP_EVERY: 5,      // Har 5 ta ovqatdan keyin daraja
    STORAGE_KEY: 'snake_high_scores_v1'
};

// ===== Canvas =====
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const CELL = canvas.width / CONFIG.GRID_SIZE;

// ===== DOM =====
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlayText = document.getElementById('overlayText');
const startBtn = document.getElementById('startBtn');
const pauseBtn = document.getElementById('pauseBtn');
const resetBtn = document.getElementById('resetBtn');
const currentScoreEl = document.getElementById('currentScore');
const highScoreEl = document.getElementById('highScore');
const levelDisplay = document.getElementById('levelDisplay');
const recordsList = document.getElementById('recordsList');
const clearRecordsBtn = document.getElementById('clearRecordsBtn');

// ===== O'yin holati =====
let snake = [];
let direction = { x: 1, y: 0 };
let nextDirection = { x: 1, y: 0 };
let food = { x: 0, y: 0 };
let score = 0;
let level = 1;
let foodEaten = 0;
let speed = CONFIG.BASE_SPEED;
let gameState = 'idle'; // idle | running | paused | gameover
let gameLoop = null;
let lastRenderTime = 0;

// ===== localStorage =====
function loadScores() {
    try {
        const data = localStorage.getItem(CONFIG.STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    } catch (e) {
        return [];
    }
}

function saveScores(scores) {
    try {
        localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(scores));
    } catch (e) {
        console.warn('Saqlashda xatolik:', e);
    }
}

function addScore(newScore) {
    if (newScore <= 0) return;
    const scores = loadScores();
    scores.push({
        score: newScore,
        date: new Date().toLocaleString('uz-UZ', {
            day: '2-digit', month: '2-digit', year: 'numeric',
            hour: '2-digit', minute: '2-digit'
        })
    });
    // Eng yuqori 10 ta
    scores.sort((a, b) => b.score - a.score);
    const top = scores.slice(0, 10);
    saveScores(top);
    renderRecords();
}

function renderRecords() {
    const scores = loadScores();
    recordsList.innerHTML = '';
    if (scores.length === 0) {
        recordsList.innerHTML = '<li class="empty">Hali natijalar yo\'q</li>';
        highScoreEl.textContent = '0';
        return;
    }
    scores.forEach((item, idx) => {
        const li = document.createElement('li');
        li.innerHTML = `
            <span>${idx + 1}. <span class="record-score">${item.score}</span></span>
            <span class="record-date">${item.date}</span>
        `;
        recordsList.appendChild(li);
    });
    highScoreEl.textContent = scores[0].score;
}

function getHighScore() {
    const scores = loadScores();
    return scores.length ? scores[0].score : 0;
}

// ===== O'yinni boshlash =====
function initGame() {
    snake = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 }
    ];
    direction = { x: 1, y: 0 };
    nextDirection = { x: 1, y: 0 };
    score = 0;
    level = 1;
    foodEaten = 0;
    speed = CONFIG.BASE_SPEED;
    updateScoreUI();
    placeFood();
    draw();
}

function startGame() {
    if (gameState === 'running') return;
    initGame();
    gameState = 'running';
    overlay.classList.add('hidden');
    pauseBtn.textContent = 'Pauza';
    lastRenderTime = performance.now();
    gameLoop = requestAnimationFrame(loop);
}

function loop(timestamp) {
    if (gameState !== 'running') return;
    const delta = timestamp - lastRenderTime;
    if (delta >= speed) {
        lastRenderTime = timestamp;
        update();
        draw();
    }
    if (gameState === 'running') {
        gameLoop = requestAnimationFrame(loop);
    }
}

// ===== Yangilash logikasi =====
function update() {
    // Yo'nalishni yangilash
    direction = { ...nextDirection };

    const head = {
        x: snake[0].x + direction.x,
        y: snake[0].y + direction.y
    };

    // Devor bilan to'qnashuv
    if (head.x < 0 || head.x >= CONFIG.GRID_SIZE ||
        head.y < 0 || head.y >= CONFIG.GRID_SIZE) {
        return endGame();
    }

    // O'z tanasiga to'qnashuv
    for (let i = 0; i < snake.length; i++) {
        if (snake[i].x === head.x && snake[i].y === head.y) {
            return endGame();
        }
    }

    snake.unshift(head);

    // Ovqat yeyish
    if (head.x === food.x && head.y === food.y) {
        score += CONFIG.POINTS_PER_FOOD;
        foodEaten++;
        updateScoreUI();

        // Daraja oshishi
        if (foodEaten % CONFIG.LEVEL_UP_EVERY === 0) {
            level++;
            speed = Math.max(CONFIG.MIN_SPEED, CONFIG.BASE_SPEED - (level - 1) * CONFIG.SPEED_STEP);
            levelDisplay.textContent = level;
        }
        placeFood();
    } else {
        snake.pop();
    }
}

function placeFood() {
    let attempts = 0;
    do {
        food.x = Math.floor(Math.random() * CONFIG.GRID_SIZE);
        food.y = Math.floor(Math.random() * CONFIG.GRID_SIZE);
        attempts++;
    } while (snake.some(seg => seg.x === food.x && seg.y === food.y) && attempts < 500);
}

function updateScoreUI() {
    currentScoreEl.textContent = score;
}

// ===== Chizish =====
function draw() {
    // Fon
    ctx.fillStyle = '#0a0e1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Katak chiziqlari
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
    ctx.lineWidth = 1;
    for (let i = 1; i < CONFIG.GRID_SIZE; i++) {
        ctx.beginPath();
        ctx.moveTo(i * CELL, 0);
        ctx.lineTo(i * CELL, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * CELL);
        ctx.lineTo(canvas.width, i * CELL);
        ctx.stroke();
    }

    // Ovqat
    const cx = food.x * CELL + CELL / 2;
    const cy = food.y * CELL + CELL / 2;
    const r = CELL * 0.35;
    const grad = ctx.createRadialGradient(cx - r/3, cy - r/3, r/4, cx, cy, r);
    grad.addColorStop(0, '#ff9a9a');
    grad.addColorStop(1, '#ff4757');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowColor = '#ff4757';
    ctx.shadowBlur = 15;
    ctx.fill();
    ctx.shadowBlur = 0;

    // Iloncha
    snake.forEach((seg, i) => {
        const x = seg.x * CELL;
        const y = seg.y * CELL;
        const padding = 1;

        if (i === 0) {
            // Bosh
            ctx.fillStyle = '#00ff88';
            ctx.shadowColor = '#00ff88';
            ctx.shadowBlur = 12;
        } else {
            // Tana — gradient yashil
            const ratio = i / snake.length;
            const g = Math.floor(255 - ratio * 100);
            ctx.fillStyle = `rgb(0, ${g}, ${Math.floor(150 - ratio * 60)})`;
            ctx.shadowBlur = 0;
        }

        roundRect(ctx, x + padding, y + padding, CELL - padding * 2, CELL - padding * 2, 6);
        ctx.fill();

        // Ko'zlar (bosh uchun)
        if (i === 0) {
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#0a0e1a';
            const eyeSize = CELL * 0.12;
            const eyeOffset = CELL * 0.28;
            let e1x, e1y, e2x, e2y;
            if (direction.x === 1) {
                e1x = x + CELL - eyeOffset; e1y = y + eyeOffset;
                e2x = x + CELL - eyeOffset; e2y = y + CELL - eyeOffset;
            } else if (direction.x === -1) {
                e1x = x + eyeOffset; e1y = y + eyeOffset;
                e2x = x + eyeOffset; e2y = y + CELL - eyeOffset;
            } else if (direction.y === 1) {
                e1x = x + eyeOffset; e1y = y + CELL - eyeOffset;
                e2x = x + CELL - eyeOffset; e2y = y + CELL - eyeOffset;
            } else {
                e1x = x + eyeOffset; e1y = y + eyeOffset;
                e2x = x + CELL - eyeOffset; e2y = y + eyeOffset;
            }
            ctx.beginPath();
            ctx.arc(e1x, e1y, eyeSize, 0, Math.PI * 2);
            ctx.arc(e2x, e2y, eyeSize, 0, Math.PI * 2);
            ctx.fill();
        }
    });
    ctx.shadowBlur = 0;
}

function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
}

// ===== O'yin tugashi =====
function endGame() {
    gameState = 'gameover';
    if (gameLoop) cancelAnimationFrame(gameLoop);
    gameLoop = null;

    const isRecord = score > 0 && score >= getHighScore();
    addScore(score);

    overlayTitle.textContent = '💀 O\'yin tugadi!';
    overlayText.innerHTML = `Sizning balingiz: <strong>${score}</strong><br>` +
        (isRecord && score > 0 ? '🎉 Yangi rekord!' : `Rekord: ${getHighScore()}`);
    startBtn.textContent = 'Qayta o\'ynash';
    overlay.classList.remove('hidden');
    highScoreEl.textContent = getHighScore();
}

// ===== Pauza =====
function togglePause() {
    if (gameState === 'running') {
        gameState = 'paused';
        pauseBtn.textContent = 'Davom etish';
        if (gameLoop) cancelAnimationFrame(gameLoop);
        overlayTitle.textContent = '⏸ Pauza';
        overlayText.textContent = 'Davom etish uchun tugmani bosing yoki Bo\'shliqni bosing';
        startBtn.textContent = 'Davom etish';
        overlay.classList.remove('hidden');
    } else if (gameState === 'paused') {
        resumeGame();
    }
}

function resumeGame() {
    if (gameState !== 'paused') return;
    gameState = 'running';
    pauseBtn.textContent = 'Pauza';
    overlay.classList.add('hidden');
    lastRenderTime = performance.now();
    gameLoop = requestAnimationFrame(loop);
}

// ===== Reset =====
function resetGame() {
    if (gameLoop) cancelAnimationFrame(gameLoop);
    gameLoop = null;
    gameState = 'idle';
    initGame();
    pauseBtn.textContent = 'Pauza';
    overlayTitle.textContent = 'Iloncha O\'yini';
    overlayText.textContent = 'Boshlash uchun "Boshlash" tugmasini bosing';
    startBtn.textContent = 'Boshlash';
    overlay.classList.remove('hidden');
}

// ===== Klaviatura =====
function handleKey(e) {
    const key = e.key.toLowerCase();

    if (key === ' ' || e.code === 'Space') {
        e.preventDefault();
        if (gameState === 'running' || gameState === 'paused') togglePause();
        else if (gameState === 'idle' || gameState === 'gameover') startGame();
        return;
    }

    if (key === 'r') {
        e.preventDefault();
        resetGame();
        return;
    }

    if (gameState !== 'running') return;

    const dirs = {
        'arrowup':    { x: 0, y: -1 }, 'w': { x: 0, y: -1 },
        'arrowdown':  { x: 0, y: 1 },  's': { x: 0, y: 1 },
        'arrowleft':  { x: -1, y: 0 }, 'a': { x: -1, y: 0 },
        'arrowright': { x: 1, y: 0 },  'd': { x: 1, y: 0 }
    };

    const nd = dirs[key];
    if (!nd) return;

    e.preventDefault();

    // Teskari yo'nalishga burilishni taqiqlash
    if (nd.x === -direction.x && nd.y === -direction.y) return;
    // Bir xil yo'nalishni qayta yozmaslik
    if (nd.x === nextDirection.x && nd.y === nextDirection.y) return;

    nextDirection = nd;
}

// ===== Event listenerlar =====
window.addEventListener('keydown', handleKey);

startBtn.addEventListener('click', () => {
    if (gameState === 'paused') resumeGame();
    else startGame();
});

pauseBtn.addEventListener('click', () => {
    if (gameState === 'idle' || gameState === 'gameover') return;
    togglePause();
});

resetBtn.addEventListener('click', resetGame);

clearRecordsBtn.addEventListener('click', () => {
    if (confirm('Barcha rekordlarni o\'chirishni xohlaysizmi?')) {
        localStorage.removeItem(CONFIG.STORAGE_KEY);
        renderRecords();
        highScoreEl.textContent = '0';
    }
});

// ===== Boshlang'ich holat =====
renderRecords();
initGame();