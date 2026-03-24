const config = {
    type: Phaser.AUTO,
    width: 600,
    height: 600,
    parent: 'game-container',
    backgroundColor: '#050a10',
    scale: {
        mode: Phaser.Scale.FIT,
        autoCenter: Phaser.Scale.CENTER_BOTH
    },
    scene: {
        preload: preload,
        create: create,
        update: update
    }
};

const game = new Phaser.Game(config);

let board = Array(9).fill(null);
let turnSymbol = 'X'; // Current player's turn symbol
let playerSymbol = 'X'; // The symbol assigned to Player 1
let gameMode = '1p'; // '1p' vs bot, '2p' local PvP
let gameOver = false;

// Persistence: Load from localStorage
const savedStats = JSON.parse(localStorage.getItem('cyber-stats')) || { credits: 0, wins: 0 };
let stats = savedStats;

const ui = {
    currency: document.getElementById('currency-count'),
    wins: document.getElementById('win-count'),
    notify: document.getElementById('notification-overlay'),
    notiTitle: document.getElementById('noti-title'),
    notiMsg: document.getElementById('noti-msg'),
    rewardDetails: document.getElementById('reward-details'),
    rewardRarity: document.getElementById('reward-rarity'),
    rewardAmount: document.getElementById('reward-amount'),
    lootBox: document.getElementById('loot-box'),
    nextBtn: document.getElementById('next-btn'),
    resetStatsBtn: document.getElementById('reset-stats-btn'),
    modeBtns: document.querySelectorAll('.mode-btn'),
    symbolBtns: document.querySelectorAll('.symbol-btn')
};

// Initial UI Update
updateStatsUI();

function preload() {

}

function create() {
    const scene = this;
    drawGrid(scene);

    scene.input.on('pointerdown', (pointer) => {
        if (gameOver) return;

        const cellSize = 200;
        const col = Math.floor(pointer.x / cellSize);
        const row = Math.floor(pointer.y / cellSize);
        const index = row * 3 + col;

        if (board[index] === null) {
            makeMove(scene, index, col, row, turnSymbol);
            
            const result = checkWinner();
            if (result) {
                handleGameOver(scene, result.player, result.line);
            } else if (board.every(cell => cell !== null)) {
                handleGameOver(scene, 'Draw');
            } else {
                // Switch turn
                turnSymbol = (turnSymbol === 'X') ? 'O' : 'X';
                
                // If 1P mode and it's bot's turn, move bot
                if (gameMode === '1p' && turnSymbol !== playerSymbol) {
                    setTimeout(() => aiMove(scene), 300);
                }
            }
        }
    });

    // Reset board for next round
    ui.nextBtn.onclick = () => {
        resetGame(scene);
        ui.notify.classList.add('hidden');
    };

    // Reset all stats/history
    ui.resetStatsBtn.onclick = () => {
        if (confirm("Reset all progress and credits?")) {
            localStorage.removeItem('cyber-stats');
            stats = { credits: 0, wins: 0 };
            updateStatsUI();
            resetGame(scene);
        }
    };

    // Mode selection (1P / 2P)
    ui.modeBtns.forEach(btn => {
        btn.onclick = () => {
            ui.modeBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            gameMode = btn.dataset.mode;
            resetGame(scene);
            closeMobileMenu();
        }
    });

    // Symbol selection (X / O)
    ui.symbolBtns.forEach(btn => {
        btn.onclick = () => {
            ui.symbolBtns.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            playerSymbol = btn.dataset.symbol;
            resetGame(scene);
            closeMobileMenu();
        }
    });

    // Mobile burger menu open/close
    const burger = document.querySelector('.burger-btn');
    const mobileMenu = document.getElementById('mobile-menu');

    if (burger && mobileMenu) {
        burger.onclick = () => {
            mobileMenu.classList.toggle('open');
        };
    }

    function closeMobileMenu() {
        if (mobileMenu) mobileMenu.classList.remove('open');
    }
}

function update() {

}

function drawGrid(scene) {
    const graphics = scene.add.graphics();
    graphics.lineStyle(2, 0x00f2ff, 0.2);
    
    graphics.moveTo(200, 20);
    graphics.lineTo(200, 580);
    graphics.strokePath();
    graphics.moveTo(400, 20);
    graphics.lineTo(400, 580);
    graphics.strokePath();

    graphics.moveTo(20, 200);
    graphics.lineTo(580, 200);
    graphics.strokePath();
    graphics.moveTo(20, 400);
    graphics.lineTo(580, 400);
    graphics.strokePath();
}

function makeMove(scene, index, col, row, player = 'X') {
    board[index] = player;
    
    const x = col * 200 + 100;
    const y = row * 200 + 100;

    const graphics = scene.add.graphics();
    
    if (player === 'X') {
        graphics.lineStyle(8, 0x00f2ff, 1);
        graphics.beginPath();
        graphics.moveTo(x - 50, y - 50);
        graphics.lineTo(x + 50, y + 50);
        graphics.moveTo(x + 50, y - 50);
        graphics.lineTo(x - 50, y + 50);
        graphics.strokePath();
        
        const glow = scene.add.graphics();
        glow.lineStyle(15, 0x00f2ff, 0.3);
        glow.beginPath();
        glow.moveTo(x - 50, y - 50);
        glow.lineTo(x + 50, y + 50);
        glow.moveTo(x + 50, y - 50);
        glow.lineTo(x - 50, y + 50);
        glow.strokePath();
    } else {
        graphics.lineStyle(8, 0xff00ff, 1);
        graphics.strokeCircle(x, y, 60);
        
        const glow = scene.add.graphics();
        glow.lineStyle(15, 0xff00ff, 0.3);
        glow.strokeCircle(x, y, 60);
    }
}

function checkWinner() {
    const lines = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8], 
        [0, 3, 6], [1, 4, 7], [2, 5, 8], 
        [0, 4, 8], [2, 4, 6]              
    ];

    for (let line of lines) {
        const [a, b, c] = line;
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            return { player: board[a], line: line };
        }
    }
    return null;
}

function aiMove(scene) {
    if (gameOver) return;
    
    const emptyIndices = board.map((v, i) => v === null ? i : null).filter(v => v !== null);
    if (emptyIndices.length === 0) return;

    let choice;
    if (board[4] === null) choice = 4;
    else {
        choice = emptyIndices[Math.floor(Math.random() * emptyIndices.length)];
    }

    const col = choice % 3;
    const row = Math.floor(choice / 3);
    const botSymbol = (playerSymbol === 'X') ? 'O' : 'X';
    makeMove(scene, choice, col, row, botSymbol);
    
    const result = checkWinner();
    if (result) {
        handleGameOver(scene, result.player, result.line);
    } else if (board.every(cell => cell !== null)) {
        handleGameOver(scene, 'Draw');
    } else {
        // Switch back to player
        turnSymbol = (turnSymbol === 'X') ? 'O' : 'X';
    }
}

function handleGameOver(scene, winner, winningLine) {
    gameOver = true;
    
    if (winningLine) {
        drawWinLine(scene, winningLine, 0xffd700);
    }

    setTimeout(() => {
        ui.notify.classList.remove('hidden');
        if (winner === 'X') {
            ui.notiTitle.innerText = "MISSION SUCCESS";
            ui.notiMsg.innerText = "Enemy neutralized. You've earned a loot crate!";
            ui.lootBox.innerText = "📦";
            
            const reward = generateReward();
            applyReward(reward);
            
            stats.wins++;
            updateStatsUI();
            saveToStorage();
        } else if (winner === 'O') {
            ui.notiTitle.innerText = "MISSION FAILED";
            ui.notiMsg.innerText = "The AI outsmarted you. Try again.";
            ui.lootBox.innerText = "💀";
            ui.rewardDetails.classList.add('hidden');
        } else {
            ui.notiTitle.innerText = "STALEMATE";
            ui.notiMsg.innerText = "Data flow interrupted. It's a draw.";
            ui.lootBox.innerText = "⏸️";
            ui.rewardDetails.classList.add('hidden');
        }
    }, 500);
}

function drawWinLine(scene, line, color) {
    const startCell = line[0];
    const endCell = line[2];
    
    let startX = (startCell % 3) * 200 + 100;
    let startY = Math.floor(startCell / 3) * 200 + 100;
    let endX = (endCell % 3) * 200 + 100;
    let endY = Math.floor(endCell / 3) * 200 + 100;

    // Extend line beyond centers
    const margin = 80;
    const dx = endX - startX;
    const dy = endY - startY;
    const length = Math.sqrt(dx * dx + dy * dy);
    
    // Normalize and extend
    const ux = dx / length;
    const uy = dy / length;
    
    startX -= ux * margin;
    startY -= uy * margin;
    endX += ux * margin;
    endY += uy * margin;

    const graphics = scene.add.graphics();
    graphics.lineStyle(12, color, 1);
    graphics.beginPath();
    graphics.moveTo(startX, startY);
    graphics.lineTo(endX, endY);
    graphics.strokePath();

    const glow = scene.add.graphics();
    glow.lineStyle(22, color, 0.4);
    glow.beginPath();
    glow.moveTo(startX, startY);
    glow.lineTo(endX, endY);
    glow.strokePath();
}

function generateReward() {
    const rand = Math.random() * 100;
    if (rand > 95) return { rarity: 'LEGENDARY', amount: 250, class: 'legendary' };
    if (rand > 75) return { rarity: 'RARE', amount: 75, class: 'rare' };
    return { rarity: 'COMMON', amount: 15, class: 'common' };
}

function applyReward(reward) {
    ui.rewardDetails.classList.remove('hidden');
    ui.rewardRarity.innerText = reward.rarity;
    ui.rewardRarity.className = `rarity-tag ${reward.class}`;
    ui.rewardAmount.innerText = `+${reward.amount} Credits`;
    
    stats.credits += reward.amount;
    updateStatsUI();
    saveToStorage();
}

function saveToStorage() {
    localStorage.setItem('cyber-stats', JSON.stringify(stats));
}

function updateStatsUI() {
    ui.currency.innerText = stats.credits;
    ui.wins.innerText = stats.wins;
}

function resetGame(scene) {
    board = Array(9).fill(null);
    turnSymbol = 'X'; // X always starts first in Tic-Tac-Toe
    gameOver = false;
    scene.children.removeAll();
    drawGrid(scene);
    
    // If 1P mode and Player is O, bot starts as X
    if (gameMode === '1p' && playerSymbol === 'O' && !gameOver) {
        setTimeout(() => aiMove(scene), 300);
    }
}
