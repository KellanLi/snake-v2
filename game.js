// 游戏配置
const CONFIG = {
    gridSize: 20,
    canvasSize: 400,
    difficulties: {
        easy: 300,
        medium: 200,
        hard: 120,
        expert: 80
    },
    difficultyNames: {
        easy: '简单',
        medium: '中等',
        hard: '困难',
        expert: '专家'
    }
};

// 从localStorage获取设置
const savedDifficulty = localStorage.getItem('snakeDifficulty') || 'medium';
const savedSoundEnabled = localStorage.getItem('snakeSoundEnabled') !== 'false';

// 游戏状态
let gameState = {
    snake: [],
    direction: { x: 1, y: 0 },
    nextDirection: { x: 1, y: 0 },
    food: { x: 0, y: 0 },
    score: 0,
    highScore: 0,
    isRunning: false,
    isPaused: false,
    gameSpeed: CONFIG.difficulties[savedDifficulty],
    soundEnabled: savedSoundEnabled,
    difficulty: savedDifficulty
};

// Canvas 和 Context
const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');

// UI 元素
const elements = {
    currentScore: document.getElementById('current-score'),
    highScore: document.getElementById('high-score'),
    finalScore: document.getElementById('final-score'),
    gameOverScreen: document.getElementById('game-over-screen'),
    pauseBtn: document.getElementById('pause-btn'),
    restartBtn: document.getElementById('restart-btn'),
    backBtn: document.getElementById('back-btn'),
    backToHomeBtn: document.getElementById('back-to-home-btn'),
    soundToggle: document.getElementById('sound-toggle'),
    difficultyDisplay: document.getElementById('difficulty-display')
};

// 音效系统
class SoundSystem {
    constructor() {
        this.audioContext = null;
        this.initAudioContext();
    }

    initAudioContext() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.log('Web Audio API not supported');
        }
    }

    playEatSound() {
        if (!gameState.soundEnabled || !this.audioContext) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        oscillator.frequency.setValueAtTime(800, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(1200, this.audioContext.currentTime + 0.1);
        
        gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.1);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.1);
    }

    playGameOverSound() {
        if (!gameState.soundEnabled || !this.audioContext) return;
        
        const oscillator = this.audioContext.createOscillator();
        const gainNode = this.audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(this.audioContext.destination);
        
        oscillator.frequency.setValueAtTime(400, this.audioContext.currentTime);
        oscillator.frequency.exponentialRampToValueAtTime(100, this.audioContext.currentTime + 0.3);
        
        gainNode.gain.setValueAtTime(0.3, this.audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.3);
        
        oscillator.start(this.audioContext.currentTime);
        oscillator.stop(this.audioContext.currentTime + 0.3);
    }

    playBackgroundMusic() {
        if (!gameState.soundEnabled || !this.audioContext) return;
        
        const notes = [523.25, 587.33, 659.25, 698.46, 783.99];
        let noteIndex = 0;
        
        const playNote = () => {
            if (!gameState.isRunning || gameState.isPaused) return;
            
            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);
            
            oscillator.frequency.setValueAtTime(notes[noteIndex], this.audioContext.currentTime);
            gainNode.gain.setValueAtTime(0.05, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.audioContext.currentTime + 0.3);
            
            oscillator.start(this.audioContext.currentTime);
            oscillator.stop(this.audioContext.currentTime + 0.3);
            
            noteIndex = (noteIndex + 1) % notes.length;
            
            if (gameState.isRunning && !gameState.isPaused) {
                setTimeout(playNote, 500);
            }
        };
        
        playNote();
    }
}

const soundSystem = new SoundSystem();

// 初始化游戏
function initGame() {
    gameState.snake = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 }
    ];
    
    gameState.direction = { x: 1, y: 0 };
    gameState.nextDirection = { x: 1, y: 0 };
    gameState.score = 0;
    
    const savedHighScore = localStorage.getItem('snakeHighScore');
    if (savedHighScore) {
        gameState.highScore = parseInt(savedHighScore);
        elements.highScore.textContent = gameState.highScore;
    }
    
    // 显示难度
    elements.difficultyDisplay.textContent = CONFIG.difficultyNames[gameState.difficulty];
    
    generateFood();
    updateScore();
}

// 生成食物
function generateFood() {
    const gridCount = CONFIG.canvasSize / CONFIG.gridSize;
    
    do {
        gameState.food = {
            x: Math.floor(Math.random() * gridCount),
            y: Math.floor(Math.random() * gridCount)
        };
    } while (isSnakeOnPosition(gameState.food.x, gameState.food.y));
}

// 检查蛇是否在某个位置
function isSnakeOnPosition(x, y) {
    return gameState.snake.some(segment => segment.x === x && segment.y === y);
}

// 更新分数
function updateScore() {
    elements.currentScore.textContent = gameState.score;
    
    if (gameState.score > gameState.highScore) {
        gameState.highScore = gameState.score;
        elements.highScore.textContent = gameState.highScore;
        localStorage.setItem('snakeHighScore', gameState.highScore);
    }
}

// 绘制游戏
function draw() {
    ctx.fillStyle = '#f0f4f8';
    ctx.fillRect(0, 0, CONFIG.canvasSize, CONFIG.canvasSize);
    
    ctx.strokeStyle = '#e0e6ed';
    ctx.lineWidth = 1;
    for (let i = 0; i <= CONFIG.canvasSize; i += CONFIG.gridSize) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, CONFIG.canvasSize);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(CONFIG.canvasSize, i);
        ctx.stroke();
    }
    
    const foodX = gameState.food.x * CONFIG.gridSize;
    const foodY = gameState.food.y * CONFIG.gridSize;
    
    ctx.fillStyle = 'rgba(245, 87, 108, 0.3)';
    ctx.beginPath();
    ctx.arc(foodX + CONFIG.gridSize / 2 + 2, foodY + CONFIG.gridSize / 2 + 2, CONFIG.gridSize / 2 - 2, 0, Math.PI * 2);
    ctx.fill();
    
    const gradient = ctx.createRadialGradient(
        foodX + CONFIG.gridSize / 2, foodY + CONFIG.gridSize / 2, 0,
        foodX + CONFIG.gridSize / 2, foodY + CONFIG.gridSize / 2, CONFIG.gridSize / 2
    );
    gradient.addColorStop(0, '#ff6b9d');
    gradient.addColorStop(1, '#f5576c');
    
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.arc(foodX + CONFIG.gridSize / 2, foodY + CONFIG.gridSize / 2, CONFIG.gridSize / 2 - 2, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.beginPath();
    ctx.arc(foodX + CONFIG.gridSize / 2 - 3, foodY + CONFIG.gridSize / 2 - 3, 3, 0, Math.PI * 2);
    ctx.fill();
    
    gameState.snake.forEach((segment, index) => {
        const x = segment.x * CONFIG.gridSize;
        const y = segment.y * CONFIG.gridSize;
        
        ctx.fillStyle = 'rgba(102, 126, 234, 0.3)';
        ctx.fillRect(x + 2, y + 2, CONFIG.gridSize - 4, CONFIG.gridSize - 4);
        
        const snakeGradient = ctx.createLinearGradient(x, y, x + CONFIG.gridSize, y + CONFIG.gridSize);
        if (index === 0) {
            snakeGradient.addColorStop(0, '#667eea');
            snakeGradient.addColorStop(1, '#764ba2');
        } else {
            snakeGradient.addColorStop(0, '#a8b8ff');
            snakeGradient.addColorStop(1, '#667eea');
        }
        
        ctx.fillStyle = snakeGradient;
        ctx.fillRect(x, y, CONFIG.gridSize - 2, CONFIG.gridSize - 2);
        
        if (index === 0) {
            ctx.fillStyle = 'white';
            const eyeSize = 3;
            const eyeOffset = 5;
            
            if (gameState.direction.x === 1) {
                ctx.fillRect(x + CONFIG.gridSize - eyeOffset, y + eyeOffset, eyeSize, eyeSize);
                ctx.fillRect(x + CONFIG.gridSize - eyeOffset, y + CONFIG.gridSize - eyeOffset - eyeSize, eyeSize, eyeSize);
            } else if (gameState.direction.x === -1) {
                ctx.fillRect(x + eyeOffset - eyeSize, y + eyeOffset, eyeSize, eyeSize);
                ctx.fillRect(x + eyeOffset - eyeSize, y + CONFIG.gridSize - eyeOffset - eyeSize, eyeSize, eyeSize);
            } else if (gameState.direction.y === 1) {
                ctx.fillRect(x + eyeOffset, y + CONFIG.gridSize - eyeOffset, eyeSize, eyeSize);
                ctx.fillRect(x + CONFIG.gridSize - eyeOffset - eyeSize, y + CONFIG.gridSize - eyeOffset, eyeSize, eyeSize);
            } else if (gameState.direction.y === -1) {
                ctx.fillRect(x + eyeOffset, y + eyeOffset - eyeSize, eyeSize, eyeSize);
                ctx.fillRect(x + CONFIG.gridSize - eyeOffset - eyeSize, y + eyeOffset - eyeSize, eyeSize, eyeSize);
            }
        }
    });
}

// 更新游戏状态
function update() {
    if (!gameState.isRunning || gameState.isPaused) return;
    
    gameState.direction = { ...gameState.nextDirection };
    
    const head = { ...gameState.snake[0] };
    head.x += gameState.direction.x;
    head.y += gameState.direction.y;
    
    const gridCount = CONFIG.canvasSize / CONFIG.gridSize;
    if (head.x < 0 || head.x >= gridCount || head.y < 0 || head.y >= gridCount) {
        gameOver();
        return;
    }
    
    if (isSnakeOnPosition(head.x, head.y)) {
        gameOver();
        return;
    }
    
    gameState.snake.unshift(head);
    
    if (head.x === gameState.food.x && head.y === gameState.food.y) {
        gameState.score += 10;
        updateScore();
        generateFood();
        soundSystem.playEatSound();
    } else {
        gameState.snake.pop();
    }
}

// 游戏循环
let gameLoop;
function startGameLoop() {
    gameLoop = setInterval(() => {
        update();
        draw();
    }, gameState.gameSpeed);
}

function stopGameLoop() {
    if (gameLoop) {
        clearInterval(gameLoop);
        gameLoop = null;
    }
}

// 开始游戏
function startGame() {
    initGame();
    gameState.isRunning = true;
    gameState.isPaused = false;
    
    elements.pauseBtn.disabled = false;
    elements.gameOverScreen.classList.add('hidden');
    
    startGameLoop();
    soundSystem.playBackgroundMusic();
    
    draw();
}

// 暂停游戏
function pauseGame() {
    if (!gameState.isRunning) return;
    
    gameState.isPaused = !gameState.isPaused;
    
    if (gameState.isPaused) {
        elements.pauseBtn.textContent = '继续游戏';
        stopGameLoop();
    } else {
        elements.pauseBtn.textContent = '暂停游戏';
        startGameLoop();
        soundSystem.playBackgroundMusic();
    }
}

// 游戏结束
function gameOver() {
    gameState.isRunning = false;
    gameState.isPaused = false;
    
    stopGameLoop();
    soundSystem.playGameOverSound();
    
    elements.finalScore.textContent = gameState.score;
    elements.gameOverScreen.classList.remove('hidden');
    elements.pauseBtn.disabled = true;
}

// 键盘控制
document.addEventListener('keydown', (e) => {
    if (!gameState.isRunning || gameState.isPaused) return;
    
    switch (e.key) {
        case 'ArrowUp':
            if (gameState.direction.y === 0) {
                gameState.nextDirection = { x: 0, y: -1 };
            }
            e.preventDefault();
            break;
        case 'ArrowDown':
            if (gameState.direction.y === 0) {
                gameState.nextDirection = { x: 0, y: 1 };
            }
            e.preventDefault();
            break;
        case 'ArrowLeft':
            if (gameState.direction.x === 0) {
                gameState.nextDirection = { x: -1, y: 0 };
            }
            e.preventDefault();
            break;
        case 'ArrowRight':
            if (gameState.direction.x === 0) {
                gameState.nextDirection = { x: 1, y: 0 };
            }
            e.preventDefault();
            break;
    }
});

// 触摸控制
let touchStartX = 0;
let touchStartY = 0;

canvas.addEventListener('touchstart', (e) => {
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
    e.preventDefault();
});

canvas.addEventListener('touchmove', (e) => {
    e.preventDefault();
});

canvas.addEventListener('touchend', (e) => {
    if (!gameState.isRunning || gameState.isPaused) return;
    
    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;
    
    const deltaX = touchEndX - touchStartX;
    const deltaY = touchEndY - touchStartY;
    
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
        if (deltaX > 0 && gameState.direction.x === 0) {
            gameState.nextDirection = { x: 1, y: 0 };
        } else if (deltaX < 0 && gameState.direction.x === 0) {
            gameState.nextDirection = { x: -1, y: 0 };
        }
    } else {
        if (deltaY > 0 && gameState.direction.y === 0) {
            gameState.nextDirection = { x: 0, y: 1 };
        } else if (deltaY < 0 && gameState.direction.y === 0) {
            gameState.nextDirection = { x: 0, y: -1 };
        }
    }
    
    e.preventDefault();
});

// 移动端控制按钮
document.querySelectorAll('.control-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        if (!gameState.isRunning || gameState.isPaused) return;
        
        const direction = btn.dataset.direction;
        
        switch (direction) {
            case 'up':
                if (gameState.direction.y === 0) {
                    gameState.nextDirection = { x: 0, y: -1 };
                }
                break;
            case 'down':
                if (gameState.direction.y === 0) {
                    gameState.nextDirection = { x: 0, y: 1 };
                }
                break;
            case 'left':
                if (gameState.direction.x === 0) {
                    gameState.nextDirection = { x: -1, y: 0 };
                }
                break;
            case 'right':
                if (gameState.direction.x === 0) {
                    gameState.nextDirection = { x: 1, y: 0 };
                }
                break;
        }
    });
});

// 按钮事件
elements.pauseBtn.addEventListener('click', pauseGame);
elements.restartBtn.addEventListener('click', startGame);

elements.backBtn.addEventListener('click', () => {
    window.location.href = 'index.html';
});

elements.backToHomeBtn.addEventListener('click', () => {
    window.location.href = 'index.html';
});

// 音效切换
function updateSoundButton() {
    elements.soundToggle.textContent = gameState.soundEnabled ? '🔊' : '🔇';
}

updateSoundButton();

elements.soundToggle.addEventListener('click', () => {
    gameState.soundEnabled = !gameState.soundEnabled;
    localStorage.setItem('snakeSoundEnabled', gameState.soundEnabled);
    updateSoundButton();
});

// 初始化并自动开始游戏
initGame();
draw();
startGame();

