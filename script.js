// ============================================================
//  贪吃蛇游戏 - 核心逻辑
// ============================================================

// ---- DOM 引用 ----
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreEl = document.getElementById('score');
const finalScoreEl = document.getElementById('finalScore');
const overlay = document.getElementById('gameOverlay');
const startOverlay = document.getElementById('startOverlay');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');

// ---- 控制面板 DOM 引用 ----
const speedSlider = document.getElementById('speedSlider');
const speedValueEl = document.getElementById('speedValue');
const themeBtns = document.querySelectorAll('.theme-btn');

// ---- 虚拟按键 DOM 引用 ----
const dpadBtns = document.querySelectorAll('.dpad-btn');

// ---- 排行榜 DOM 引用 ----
const rankingsBody = document.getElementById('rankingsBody');
const clearRankingsBtn = document.getElementById('clearRankingsBtn');

// ---- 游戏配置 ----
const GRID_SIZE = 20;       // 20x20 网格
const CELL_SIZE = canvas.width / GRID_SIZE;

// 速度等级 → 间隔毫秒映射（值越小越快）
const SPEED_MAP = {
    1: 300,   // 慢
    2: 220,
    3: 150,   // 中（默认）
    4: 100,
    5: 65     // 快
};

const SPEED_LABELS = {
    1: '慢',
    2: '较慢',
    3: '中',
    4: '较快',
    5: '快'
};

// ---- 配色方案 ----
const THEMES = {
    green: {
        name: '经典',
        snake: '#00ff88',
        snakeHead: '#00ff88',
        snakeBody: '#00cc6a',
        snakeGlow: 'rgba(0, 255, 136, 0.3)',
        food: '#ff4757',
        foodGlow: 'rgba(255, 71, 87, 0.6)',
        foodShadow: '#ff4757',
        scoreColor: '#00ff88',
        borderGlow: 'rgba(0, 255, 136, 0.1)'
    },
    ocean: {
        name: '海洋',
        snake: '#00d4ff',
        snakeHead: '#00d4ff',
        snakeBody: '#0099cc',
        snakeGlow: 'rgba(0, 212, 255, 0.3)',
        food: '#ff9f43',
        foodGlow: 'rgba(255, 159, 67, 0.6)',
        foodShadow: '#ff9f43',
        scoreColor: '#00d4ff',
        borderGlow: 'rgba(0, 212, 255, 0.1)'
    },
    neon: {
        name: '霓虹',
        snake: '#ff6bff',
        snakeHead: '#ff6bff',
        snakeBody: '#cc33cc',
        snakeGlow: 'rgba(255, 107, 255, 0.3)',
        food: '#ffd93d',
        foodGlow: 'rgba(255, 217, 61, 0.6)',
        foodShadow: '#ffd93d',
        scoreColor: '#ff6bff',
        borderGlow: 'rgba(255, 107, 255, 0.1)'
    },
    fire: {
        name: '烈焰',
        snake: '#ff6b35',
        snakeHead: '#ff6b35',
        snakeBody: '#cc4422',
        snakeGlow: 'rgba(255, 107, 53, 0.3)',
        food: '#00ff88',
        foodGlow: 'rgba(0, 255, 136, 0.6)',
        foodShadow: '#00ff88',
        scoreColor: '#ff6b35',
        borderGlow: 'rgba(255, 107, 53, 0.1)'
    },
    ice: {
        name: '冰霜',
        snake: '#a8e6cf',
        snakeHead: '#a8e6cf',
        snakeBody: '#7ec8a8',
        snakeGlow: 'rgba(168, 230, 207, 0.3)',
        food: '#ff8b94',
        foodGlow: 'rgba(255, 139, 148, 0.6)',
        foodShadow: '#ff8b94',
        scoreColor: '#a8e6cf',
        borderGlow: 'rgba(168, 230, 207, 0.1)'
    }
};

// ---- 游戏状态 ----
let snake = [];
let food = {};
let direction = 'RIGHT';
let nextDirection = 'RIGHT';
let score = 0;
let isGameOver = false;
let isPaused = false;
let isPlaying = false;   // 是否正在游戏中
let gameLoop = null;

// ---- 当前设置 ----
let currentSpeed = 3;          // 默认速度等级
let currentTheme = 'green';    // 默认配色

// ---- 当前局开始时间 ----
let gameStartTime = null;

// ============================================================
//  排行榜管理
// ============================================================

const STORAGE_KEY = 'snakeGameRankings';

/** 从 localStorage 读取排行数据 */
function loadRankings() {
    try {
        const data = localStorage.getItem(STORAGE_KEY);
        return data ? JSON.parse(data) : [];
    } catch {
        return [];
    }
}

/** 保存排行数据到 localStorage */
function saveRankings(rankings) {
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(rankings));
    } catch {
        // 存储失败时静默处理
    }
}

/** 添加一条新记录 */
function addRanking(scoreValue, speedLevel, themeId) {
    const rankings = loadRankings();
    const now = new Date();
    const themeName = THEMES[themeId] ? THEMES[themeId].name : themeId;

    rankings.push({
        score: scoreValue,
        speed: speedLevel,
        speedLabel: SPEED_LABELS[speedLevel] || '中',
        theme: themeName,
        date: now.toLocaleDateString('zh-CN'),
        time: now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }),
        timestamp: now.getTime()
    });

    // 按分数降序排列，分数相同按时间先后
    rankings.sort((a, b) => b.score - a.score || a.timestamp - b.timestamp);

    // 最多保留 50 条
    if (rankings.length > 50) {
        rankings.length = 50;
    }

    saveRankings(rankings);
    renderRankings();
}

/** 清空所有记录 */
function clearRankings() {
    saveRankings([]);
    renderRankings();
}

/** 渲染排行榜 */
function renderRankings() {
    const rankings = loadRankings();

    if (rankings.length === 0) {
        rankingsBody.innerHTML = '<div class="rankings-empty">暂无记录，开始一局游戏吧！</div>';
        return;
    }

    let html = '';
    rankings.forEach((record, index) => {
        const rank = index + 1;
        let rankClass = 'normal';
        if (rank === 1) rankClass = 'gold';
        else if (rank === 2) rankClass = 'silver';
        else if (rank === 3) rankClass = 'bronze';

        let rankSymbol = rank;
        if (rank === 1) rankSymbol = '🥇';
        else if (rank === 2) rankSymbol = '🥈';
        else if (rank === 3) rankSymbol = '🥉';

        html += `
            <div class="rank-item">
                <div class="rank-number ${rankClass}">${rankSymbol}</div>
                <div class="rank-info">
                    <div class="rank-score">${record.score} 分</div>
                    <div class="rank-meta">
                        <span>📅 ${record.date} ${record.time}</span>
                        <span>⚡ ${record.speedLabel}</span>
                        <span>🎨 ${record.theme}</span>
                    </div>
                </div>
                <div class="rank-badge">#${rank}</div>
            </div>
        `;
    });

    rankingsBody.innerHTML = html;
}

// ============================================================
//  游戏核心逻辑
// ============================================================

/** 显示开始界面 */
function showStartScreen() {
    isPlaying = false;
    isGameOver = false;
    if (gameLoop) {
        clearInterval(gameLoop);
        gameLoop = null;
    }

    // 绘制初始空画布
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // 绘制网格线
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID_SIZE; i++) {
        const pos = i * CELL_SIZE;
        ctx.beginPath();
        ctx.moveTo(pos, 0);
        ctx.lineTo(pos, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, pos);
        ctx.lineTo(canvas.width, pos);
        ctx.stroke();
    }

    // 显示开始遮罩，隐藏游戏结束遮罩
    startOverlay.classList.remove('hidden');
    startOverlay.classList.add('visible');
    overlay.classList.add('hidden');
    overlay.classList.remove('visible');
}

// ---- 初始化游戏 ----
function initGame() {
    const startX = Math.floor(GRID_SIZE / 2);
    const startY = Math.floor(GRID_SIZE / 2);
    snake = [
        { x: startX, y: startY },
        { x: startX - 1, y: startY },
        { x: startX - 2, y: startY }
    ];

    direction = 'RIGHT';
    nextDirection = 'RIGHT';
    score = 0;
    isGameOver = false;
    isPaused = false;
    isPlaying = true;
    gameStartTime = Date.now();

    scoreEl.textContent = '0';

    // 隐藏所有遮罩
    startOverlay.classList.add('hidden');
    startOverlay.classList.remove('visible');
    overlay.classList.add('hidden');
    overlay.classList.remove('visible');

    generateFood();
    draw();
}

// ---- 生成食物 ----
function generateFood() {
    const maxAttempts = 1000;
    for (let i = 0; i < maxAttempts; i++) {
        const x = Math.floor(Math.random() * GRID_SIZE);
        const y = Math.floor(Math.random() * GRID_SIZE);
        if (!snake.some(segment => segment.x === x && segment.y === y)) {
            food = { x, y };
            return;
        }
    }
    for (let y = 0; y < GRID_SIZE; y++) {
        for (let x = 0; x < GRID_SIZE; x++) {
            if (!snake.some(segment => segment.x === x && segment.y === y)) {
                food = { x, y };
                return;
            }
        }
    }
    isGameOver = true;
}

// ---- 游戏主循环 ----
function gameTick() {
    if (isGameOver || isPaused) return;

    direction = nextDirection;

    const head = snake[0];
    let newHead = { ...head };

    switch (direction) {
        case 'UP':    newHead.y -= 1; break;
        case 'DOWN':  newHead.y += 1; break;
        case 'LEFT':  newHead.x -= 1; break;
        case 'RIGHT': newHead.x += 1; break;
    }

    // 撞墙检测
    if (newHead.x < 0 || newHead.x >= GRID_SIZE ||
        newHead.y < 0 || newHead.y >= GRID_SIZE) {
        gameOver();
        return;
    }

    // 撞自身检测
    const willEat = (newHead.x === food.x && newHead.y === food.y);
    const bodyToCheck = willEat ? snake : snake.slice(0, -1);
    if (bodyToCheck.some(seg => seg.x === newHead.x && seg.y === newHead.y)) {
        gameOver();
        return;
    }

    // 移动蛇
    snake.unshift(newHead);

    if (willEat) {
        score += 10;
        scoreEl.textContent = score;
        generateFood();
    } else {
        snake.pop();
    }

    draw();
}

// ---- 游戏结束 ----
function gameOver() {
    if (isGameOver) return;
    isGameOver = true;
    isPlaying = false;
    clearInterval(gameLoop);
    gameLoop = null;

    // 计算游戏时长（秒）
    const duration = gameStartTime ? Math.floor((Date.now() - gameStartTime) / 1000) : 0;

    finalScoreEl.textContent = score;
    overlay.classList.remove('hidden');
    requestAnimationFrame(() => {
        overlay.classList.add('visible');
    });

    // 记录排行榜（分数 > 0 才记录）
    if (score > 0) {
        addRanking(score, currentSpeed, currentTheme);
    }
}

// ---- 绘制画面 ----
function draw() {
    const theme = THEMES[currentTheme];

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // 绘制网格线
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= GRID_SIZE; i++) {
        const pos = i * CELL_SIZE;
        ctx.beginPath();
        ctx.moveTo(pos, 0);
        ctx.lineTo(pos, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, pos);
        ctx.lineTo(canvas.width, pos);
        ctx.stroke();
    }

    // 如果蛇或食物尚未初始化，只绘制网格
    if (!snake || snake.length === 0 || food.x === undefined) {
        return;
    }

    // 绘制食物
    const fx = food.x * CELL_SIZE + CELL_SIZE / 2;
    const fy = food.y * CELL_SIZE + CELL_SIZE / 2;
    const foodRadius = CELL_SIZE * 0.4;

    // 外发光
    const glow = ctx.createRadialGradient(fx, fy, 0, fx, fy, CELL_SIZE);
    glow.addColorStop(0, theme.foodGlow);
    glow.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(fx, fy, CELL_SIZE, 0, Math.PI * 2);
    ctx.fill();

    // 食物本体
    ctx.fillStyle = theme.food;
    ctx.shadowColor = theme.foodShadow;
    ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.arc(fx, fy, foodRadius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // 食物高光
    ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
    ctx.beginPath();
    ctx.arc(fx - 3, fy - 3, foodRadius * 0.3, 0, Math.PI * 2);
    ctx.fill();

    // 绘制蛇
    snake.forEach((segment, index) => {
        const x = segment.x * CELL_SIZE;
        const y = segment.y * CELL_SIZE;
        const padding = 1;
        const radius = 4;

        const isHead = index === 0;
        const color = isHead ? theme.snakeHead : theme.snakeBody;

        ctx.fillStyle = color;
        ctx.shadowColor = theme.snakeGlow;
        ctx.shadowBlur = isHead ? 10 : 4;

        // 圆角矩形
        const rectX = x + padding;
        const rectY = y + padding;
        const rectW = CELL_SIZE - padding * 2;
        const rectH = CELL_SIZE - padding * 2;

        ctx.beginPath();
        ctx.moveTo(rectX + radius, rectY);
        ctx.lineTo(rectX + rectW - radius, rectY);
        ctx.quadraticCurveTo(rectX + rectW, rectY, rectX + rectW, rectY + radius);
        ctx.lineTo(rectX + rectW, rectY + rectH - radius);
        ctx.quadraticCurveTo(rectX + rectW, rectY + rectH, rectX + rectW - radius, rectY + rectH);
        ctx.lineTo(rectX + radius, rectY + rectH);
        ctx.quadraticCurveTo(rectX, rectY + rectH, rectX, rectY + rectH - radius);
        ctx.lineTo(rectX, rectY + radius);
        ctx.quadraticCurveTo(rectX, rectY, rectX + radius, rectY);
        ctx.closePath();
        ctx.fill();

        ctx.shadowBlur = 0;

        // 蛇头眼睛
        if (isHead) {
            ctx.fillStyle = '#ffffff';
            const eyeSize = 3;
            const eyeOffset = 5;

            let eye1X, eye1Y, eye2X, eye2Y;
            const cx = x + CELL_SIZE / 2;
            const cy = y + CELL_SIZE / 2;

            switch (direction) {
                case 'UP':
                    eye1X = cx - eyeOffset; eye1Y = cy - eyeOffset;
                    eye2X = cx + eyeOffset; eye2Y = cy - eyeOffset;
                    break;
                case 'DOWN':
                    eye1X = cx - eyeOffset; eye1Y = cy + eyeOffset;
                    eye2X = cx + eyeOffset; eye2Y = cy + eyeOffset;
                    break;
                case 'LEFT':
                    eye1X = cx - eyeOffset; eye1Y = cy - eyeOffset;
                    eye2X = cx - eyeOffset; eye2Y = cy + eyeOffset;
                    break;
                case 'RIGHT':
                    eye1X = cx + eyeOffset; eye1Y = cy - eyeOffset;
                    eye2X = cx + eyeOffset; eye2Y = cy + eyeOffset;
                    break;
            }

            ctx.beginPath();
            ctx.arc(eye1X, eye1Y, eyeSize, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(eye2X, eye2Y, eyeSize, 0, Math.PI * 2);
            ctx.fill();

            // 瞳孔
            ctx.fillStyle = '#0d0d1a';
            const pupilSize = 1.5;
            ctx.beginPath();
            ctx.arc(eye1X, eye1Y, pupilSize, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.arc(eye2X, eye2Y, pupilSize, 0, Math.PI * 2);
            ctx.fill();
        }
    });
}

// ---- 速度控制 ----
function setSpeed(level) {
    currentSpeed = level;
    speedSlider.value = level;
    speedValueEl.textContent = SPEED_LABELS[level];

    // 如果游戏正在运行，重启循环以应用新速度
    if (gameLoop) {
        clearInterval(gameLoop);
        gameLoop = setInterval(gameTick, SPEED_MAP[level]);
    }
}

// ---- 配色控制 ----
function setTheme(themeId) {
    currentTheme = themeId;

    // 更新按钮激活状态
    themeBtns.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.theme === themeId);
    });

    // 更新得分颜色
    const theme = THEMES[themeId];
    scoreEl.style.color = theme.scoreColor;

    // 更新画布边框发光颜色
    const wrapper = document.querySelector('.canvas-wrapper');
    wrapper.style.boxShadow = `
        0 0 30px ${theme.borderGlow},
        inset 0 0 30px rgba(0, 0, 0, 0.3)
    `;

    // 重新绘制
    draw();
}

// ---- 键盘控制 ----
function handleKeyDown(e) {
    const key = e.key;

    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(key)) {
        e.preventDefault();
    }

    // 空格 / Enter 重新开始（游戏结束后）
    if ((key === ' ' || key === 'Enter') && isGameOver) {
        restartGame();
        return;
    }

    // 空格 / Enter 开始游戏（开始界面）
    if ((key === ' ' || key === 'Enter') && !isPlaying && !isGameOver) {
        startGame();
        return;
    }

    if (isGameOver || isPaused || !isPlaying) return;

    const keyMap = {
        'ArrowUp': 'UP',
        'ArrowDown': 'DOWN',
        'ArrowLeft': 'LEFT',
        'ArrowRight': 'RIGHT',
        'w': 'UP', 'W': 'UP',
        's': 'DOWN', 'S': 'DOWN',
        'a': 'LEFT', 'A': 'LEFT',
        'd': 'RIGHT', 'D': 'RIGHT'
    };

    const newDir = keyMap[key];
    if (!newDir) return;

    const opposites = {
        'UP': 'DOWN',
        'DOWN': 'UP',
        'LEFT': 'RIGHT',
        'RIGHT': 'LEFT'
    };

    if (opposites[newDir] !== direction) {
        nextDirection = newDir;
    }
}

// ---- 触摸方向辅助函数 ----
function setDirectionFromTouch(newDir) {
    if (isGameOver || isPaused || !isPlaying) return;

    const opposites = {
        'UP': 'DOWN',
        'DOWN': 'UP',
        'LEFT': 'RIGHT',
        'RIGHT': 'LEFT'
    };

    if (opposites[newDir] !== direction) {
        nextDirection = newDir;
    }
}

// ---- 触摸滑动检测 ----
let touchStartX = 0;
let touchStartY = 0;
let isSwiping = false;

function handleTouchStart(e) {
    // 只在画布区域内检测滑动
    const rect = canvas.getBoundingClientRect();
    const touch = e.touches[0];
    if (
        touch.clientX >= rect.left && touch.clientX <= rect.right &&
        touch.clientY >= rect.top && touch.clientY <= rect.bottom
    ) {
        touchStartX = touch.clientX;
        touchStartY = touch.clientY;
        isSwiping = true;
    }
}

function handleTouchEnd(e) {
    if (!isSwiping) return;
    isSwiping = false;

    const touch = e.changedTouches[0];
    const dx = touch.clientX - touchStartX;
    const dy = touch.clientY - touchStartY;

    // 最小滑动距离 20px 才触发
    const minSwipe = 20;
    if (Math.abs(dx) < minSwipe && Math.abs(dy) < minSwipe) return;

    if (Math.abs(dx) > Math.abs(dy)) {
        // 水平滑动
        setDirectionFromTouch(dx > 0 ? 'RIGHT' : 'LEFT');
    } else {
        // 垂直滑动
        setDirectionFromTouch(dy > 0 ? 'DOWN' : 'UP');
    }
}

// ---- 开始游戏（从开始界面） ----
function startGame() {
    // 应用默认配色
    setTheme(currentTheme);
    // 应用默认速度
    setSpeed(currentSpeed);

    initGame();
    gameLoop = setInterval(gameTick, SPEED_MAP[currentSpeed]);
}

// ---- 重新开始（从游戏结束界面） ----
function restartGame() {
    if (gameLoop) {
        clearInterval(gameLoop);
        gameLoop = null;
    }
    initGame();
    gameLoop = setInterval(gameTick, SPEED_MAP[currentSpeed]);
}

// ---- 事件绑定 ----
document.addEventListener('keydown', handleKeyDown);
startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', restartGame);

// 速度滑块
speedSlider.addEventListener('input', (e) => {
    const level = parseInt(e.target.value);
    setSpeed(level);
});

// 配色按钮
themeBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        setTheme(btn.dataset.theme);
    });
});

// 清空排行榜
clearRankingsBtn.addEventListener('click', () => {
    if (confirm('确定要清空所有历史记录吗？')) {
        clearRankings();
    }
});

// ---- 触摸事件（滑动控制方向） ----
canvas.addEventListener('touchstart', handleTouchStart, { passive: true });
document.addEventListener('touchend', handleTouchEnd, { passive: true });

// ---- 虚拟方向按键 ----
dpadBtns.forEach(btn => {
    const dir = btn.dataset.dir;

    // 点击/触摸按下
    const pressHandler = (e) => {
        e.preventDefault();
        btn.classList.add('pressed');
        setDirectionFromTouch(dir);

        // 如果在开始界面，点击方向键也启动游戏
        if (!isPlaying && !isGameOver) {
            startGame();
        }
    };

    // 释放
    const releaseHandler = (e) => {
        btn.classList.remove('pressed');
    };

    btn.addEventListener('touchstart', pressHandler, { passive: false });
    btn.addEventListener('touchend', releaseHandler, { passive: true });
    btn.addEventListener('touchcancel', releaseHandler, { passive: true });
    btn.addEventListener('mousedown', pressHandler);
    btn.addEventListener('mouseup', releaseHandler);
    btn.addEventListener('mouseleave', releaseHandler);
});

// ---- 启动 ----
// 应用默认配色和速度
setTheme(currentTheme);
setSpeed(currentSpeed);
// 显示开始界面
showStartScreen();
// 渲染排行榜
renderRankings();
