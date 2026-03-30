/**
 * CyberSnake - Main Game Logic
 */

// --- Audio System (Web Audio API) ---
class CyberAudio {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }

    playTone(freq, type, duration, vol=0.1) {
        if(this.ctx.state === 'suspended') this.ctx.resume();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        
        gain.gain.setValueAtTime(vol, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);

        osc.connect(gain);
        gain.connect(this.ctx.destination);
        
        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    }

    playEat() {
        this.playTone(880, 'square', 0.1, 0.1);
        setTimeout(() => this.playTone(1760, 'square', 0.15, 0.1), 50);
    }

    playCrash() {
        this.playTone(150, 'sawtooth', 0.5, 0.2);
        setTimeout(() => this.playTone(100, 'square', 0.8, 0.2), 100);
    }

    playStart() {
        this.playTone(440, 'sine', 0.2);
        setTimeout(() => this.playTone(660, 'sine', 0.2), 150);
        setTimeout(() => this.playTone(880, 'square', 0.4), 300);
    }
}

// --- Game Engine ---
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreDisplay = document.getElementById('current-score');

// Screens
const splashScreen = document.getElementById('splash-screen');
const gameOverScreen = document.getElementById('game-over-screen');
const uiLayer = document.getElementById('ui-layer');

// Buttons
const startBtn = document.getElementById('start-btn');
const restartBtn = document.getElementById('restart-btn');
const submitScoreBtn = document.getElementById('submit-score-btn');
const btnPause = document.getElementById('btn-pause');

// Virtual D-Pad
const btnUp = document.getElementById('btn-up');
const btnDown = document.getElementById('btn-down');
const btnLeft = document.getElementById('btn-left');
const btnRight = document.getElementById('btn-right');

// Highscore UI
const highscoreEntry = document.getElementById('highscore-entry');
const playerNameInput = document.getElementById('player-name');
const finalScoreDisplay = document.getElementById('final-score');
const highscoreList = document.getElementById('highscore-list');

// Internal resolution vs Display resolution
// Keep internal logical grid small, scale up rendering.
const GRID_SIZE = 20; 
const TILE_COUNT = 25; // 25x20 = 500x500 canvas
canvas.width = 500;
canvas.height = 500;

let audio;
let snake = [];
let food = {};
let dx = 0;
let dy = 0;
let nextDx = 0; // prevent 180 rapid turn
let nextDy = 0;
let score = 0;
let gameLoopId;
let isPaused = false;
let isGameOver = false;

// Speed calculation
const BASE_SPEED = 350; // slow start
let lastTime = 0;
let scoreSubmitted = false;
let splashViewMode = 0;

function initGame() {
    if(!audio) audio = new CyberAudio();
    audio.playStart();

    snake = [
        { x: 12, y: 12 },
        { x: 12, y: 13 },
        { x: 12, y: 14 }
    ];
    dx = 0;
    dy = -1; // Moving UP
    nextDx = 0;
    nextDy = -1;
    score = 0;
    scoreDisplay.innerText = score;
    isPaused = false;
    isGameOver = false;
    scoreSubmitted = false;

    placeFood();

    splashScreen.classList.add('hidden');
    gameOverScreen.classList.add('hidden');
    uiLayer.classList.remove('hidden');

    // Show touch controls on mobile (controlled mostly by CSS media queries)
    document.getElementById('touch-controls').classList.remove('hidden');

    lastTime = performance.now();
    requestAnimationFrame(gameLoop);
}

function placeFood() {
    let valid = false;
    while (!valid) {
        food = {
            x: Math.floor(Math.random() * TILE_COUNT),
            y: Math.floor(Math.random() * TILE_COUNT)
        };
        // Check if food on snake
        valid = true;
        for (let segment of snake) {
            if (segment.x === food.x && segment.y === food.y) {
                valid = false;
                break;
            }
        }
    }
}

function gameLoop(time) {
    if (isGameOver) return;

    requestAnimationFrame(gameLoop);

    const deltaTime = time - lastTime;
    
    // Gradual speed up: 10 score = 1 food. Accelerate by reducing delay.
    // Base 350ms minus (score * 2.5) => -25ms per food. Cap at 60ms.
    const currentSpeed = Math.max(60, BASE_SPEED - (score * 2.5));

    if (deltaTime > currentSpeed && !isPaused) {
        lastTime = time;
        update();
        draw();
    } else if (isPaused) {
        // Just draw the pause overlay once per frame
        draw();
        ctx.fillStyle = "rgba(0, 0, 0, 0.5)";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "#ff00ff";
        ctx.font = "bold 40px Orbitron";
        ctx.textAlign = "center";
        ctx.fillText("PAUSED", canvas.width / 2, canvas.height / 2);
    }
}

function update() {
    // Apply queued direction
    dx = nextDx;
    dy = nextDy;

    const head = { x: snake[0].x + dx, y: snake[0].y + dy };

    // Wall Collision
    if (head.x < 0 || head.x >= TILE_COUNT || head.y < 0 || head.y >= TILE_COUNT) {
        triggerGameOver();
        return;
    }

    // Self Collision
    for (let segment of snake) {
        if (head.x === segment.x && head.y === segment.y) {
            triggerGameOver();
            return;
        }
    }

    snake.unshift(head);

    // Food consumption
    if (head.x === food.x && head.y === food.y) {
        score += 10;
        scoreDisplay.innerText = score;
        if(audio) audio.playEat();
        placeFood();
    } else {
        snake.pop(); // remove tail
    }
}

function draw() {
    // Clear canvas
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Grid (optional cyber effect)
    ctx.strokeStyle = "rgba(0, 255, 255, 0.1)";
    ctx.lineWidth = 1;
    for(let i=0; i<=TILE_COUNT; i++) {
        ctx.beginPath();
        ctx.moveTo(i * GRID_SIZE, 0);
        ctx.lineTo(i * GRID_SIZE, canvas.height);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(0, i * GRID_SIZE);
        ctx.lineTo(canvas.width, i * GRID_SIZE);
        ctx.stroke();
    }

    // Draw Food
    ctx.shadowBlur = 15;
    ctx.shadowColor = "#ff00ff";
    ctx.fillStyle = "#ff00ff";
    ctx.fillRect(food.x * GRID_SIZE, food.y * GRID_SIZE, GRID_SIZE - 2, GRID_SIZE - 2);

    // Draw Snake
    ctx.shadowColor = "#00ffff";
    ctx.fillStyle = "#00ffff";
    for (let i = 0; i < snake.length; i++) {
        const seg = snake[i];
        if (i === 0) {
            // Head is slightly brighter
            ctx.fillStyle = "#e0ffff";
        } else {
            ctx.fillStyle = "#00ffff";
        }
        ctx.fillRect(seg.x * GRID_SIZE, seg.y * GRID_SIZE, GRID_SIZE - 2, GRID_SIZE - 2);
    }
    ctx.shadowBlur = 0; // reset
}

async function triggerGameOver() {
    isGameOver = true;
    scoreSubmitted = false;
    if(audio) audio.playCrash();

    uiLayer.classList.add('hidden');
    document.getElementById('touch-controls').classList.add('hidden');
    gameOverScreen.classList.remove('hidden');
    
    finalScoreDisplay.innerText = score;
    await updateHighscoreList();

    // Check if score is eligible for highscore
    const isHigh = await isHighscoreEligible(score);
    if(isHigh && score > 0) {
        highscoreEntry.classList.remove('hidden');
    } else {
        highscoreEntry.classList.add('hidden');
    }
}

function togglePause() {
    if(isGameOver) return;
    isPaused = !isPaused;
}

// Controls Logic
function handleInput(type) {
    if(isPaused && type !== 'PAUSE') return;

    if (type === 'UP' && dy !== 1) { nextDx = 0; nextDy = -1; }
    if (type === 'DOWN' && dy !== -1) { nextDx = 0; nextDy = 1; }
    if (type === 'LEFT' && dx !== 1) { nextDx = -1; nextDy = 0; }
    if (type === 'RIGHT' && dx !== -1) { nextDx = 1; nextDy = 0; }
    if (type === 'PAUSE') { togglePause(); }
}

// Keyboard Listeners
window.addEventListener('keydown', (e) => {
    switch(e.key) {
        case 'ArrowUp': handleInput('UP'); e.preventDefault(); break;
        case 'ArrowDown': handleInput('DOWN'); e.preventDefault(); break;
        case 'ArrowLeft': handleInput('LEFT'); e.preventDefault(); break;
        case 'ArrowRight': handleInput('RIGHT'); e.preventDefault(); break;
        case ' ': handleInput('PAUSE'); e.preventDefault(); break;
    }
});

// Touch / Mouse Listeners
btnUp.addEventListener('mousedown', (e) => { e.preventDefault(); handleInput('UP'); });
btnDown.addEventListener('mousedown', (e) => { e.preventDefault(); handleInput('DOWN'); });
btnLeft.addEventListener('mousedown', (e) => { e.preventDefault(); handleInput('LEFT'); });
btnRight.addEventListener('mousedown', (e) => { e.preventDefault(); handleInput('RIGHT'); });
btnPause.addEventListener('mousedown', (e) => { e.preventDefault(); handleInput('PAUSE'); });

btnUp.addEventListener('touchstart', (e) => { e.preventDefault(); handleInput('UP'); });
btnDown.addEventListener('touchstart', (e) => { e.preventDefault(); handleInput('DOWN'); });
btnLeft.addEventListener('touchstart', (e) => { e.preventDefault(); handleInput('LEFT'); });
btnRight.addEventListener('touchstart', (e) => { e.preventDefault(); handleInput('RIGHT'); });
btnPause.addEventListener('touchstart', (e) => { e.preventDefault(); handleInput('PAUSE'); });

// UI Event Listeners
startBtn.addEventListener('click', initGame);

restartBtn.addEventListener('click', () => {
    gameOverScreen.classList.add('hidden');
    splashScreen.classList.remove('hidden');
});

submitScoreBtn.addEventListener('click', async () => {
    if(scoreSubmitted) return;
    const name = playerNameInput.value.trim();
    if(name.length > 0) {
        submitScoreBtn.disabled = true;
        submitScoreBtn.innerText = "SAVING...";
        await saveHighscore(name, score);
        scoreSubmitted = true;
        highscoreEntry.classList.add('hidden');
        submitScoreBtn.disabled = false;
        submitScoreBtn.innerText = "SUBMIT";
        await updateHighscoreList();
    }
});

// --- API Highscore Integration ---
async function isHighscoreEligible(sc) {
    const scores = await fetchHighscores();
    if(scores.length < 10) return true;
    const lowest = Math.min(...scores.map(s => s.score));
    return sc > lowest;
}

async function updateHighscoreList() {
    const scores = await fetchHighscores();
    highscoreList.innerHTML = '';
    scores.forEach((s) => {
        const li = document.createElement('li');
        
        const rankSpan = document.createElement('span');
        rankSpan.innerText = `${s.rank}. ${s.name}`;
        
        const scoreSpan = document.createElement('span');
        scoreSpan.innerText = s.score;

        li.appendChild(rankSpan);
        li.appendChild(scoreSpan);
        highscoreList.appendChild(li);
    });
}

// --- Splash Screen Loop ---
async function updateSplashHighscores() {
    const scores = await fetchHighscores();
    const splashList = document.getElementById('splash-highscore-list');
    splashList.innerHTML = '';
    scores.forEach((s) => {
        const li = document.createElement('li');
        li.innerHTML = `<span>${s.rank}. ${s.name}</span><span>${s.score}</span>`;
        splashList.appendChild(li);
    });
}

function startSplashLoop() {
    const viewLogo = document.getElementById('splash-logo-view');
    const viewScores = document.getElementById('splash-highscore-view');
    
    setInterval(() => {
        if(splashScreen.classList.contains('hidden')) return; // paused if not on splash
        splashViewMode = 1 - splashViewMode;
        if(splashViewMode === 0) {
            viewLogo.classList.remove('hidden');
            viewScores.classList.add('hidden');
        } else {
            viewLogo.classList.add('hidden');
            viewScores.classList.remove('hidden');
            updateSplashHighscores(); // Keep it fresh
        }
    }, 4000);
}

// Init Splash
(async function init() {
    await updateSplashHighscores();
    startSplashLoop();
})();
