let tractor;
let field;
let camera;
let gameState;

function setup() {
    createCanvas(1200, 800);
    
    gameState = {
        money: 1000,
        day: 1,
        season: 'Primavera',
        selectedTool: 'plow', // plow, plant, harvest, water
        speedMultiplier: 1
    };
    
    field = new Field(10, 10, 100);
    tractor = new Tractor(field);
    camera = new Camera();
}

function draw() {
    background(135, 206, 235); // Céu azul
    
    // Atualizar câmera
    camera.update(tractor);
    camera.apply();
    
    // Desenhar cenário
    drawGrass();
    
    // Atualizar e desenhar campo
    field.update();
    field.display();
    
    // Atualizar e desenhar trator
    tractor.update();
    tractor.display();
    
    // Resetar câmera para desenhar HUD
    camera.reset();
    
    // Desenhar HUD
    drawHUD();
    
    // Processar inputs
    handleInput();
}

function drawGrass() {
    fill(34, 139, 34);
    rect(-2000, -2000, 5000, 5000);
}

function drawHUD() {
    fill(0);
    rect(10, 10, 300, 200, 5);
    
    fill(255);
    textSize(20);
    textAlign(LEFT);
    text(`Dinheiro: $${gameState.money}`, 20, 35);
    text(`Dia: ${gameState.day}`, 20, 60);
    text(`Estação: ${gameState.season}`, 20, 85);
    text(`Ferramenta: ${gameState.selectedTool}`, 20, 110);
    
    textSize(14);
    text('Controles:', 20, 140);
    text('WASD - Mover', 20, 160);
    text('1-4 - Ferramentas', 20, 180);
    text('ESPAÇO - Usar ferramenta', 20, 200);
    
    // Desenhar minimap
    drawMinimap();
}

function drawMinimap() {
    let minimapX = width - 210;
    let minimapY = 10;
    
    fill(50);
    stroke(255);
    strokeWeight(2);
    rect(minimapX, minimapY, 200, 200);
    
    // Desenhar células
    let cellSize = 200 / field.cols;
    for (let i = 0; i < field.cols; i++) {
        for (let j = 0; j < field.rows; j++) {
            let cell = field.grid[i][j];
            let x = minimapX + i * cellSize;
            let y = minimapY + j * cellSize;
            
            if (cell.status === 'plowed') fill(139, 69, 19);
            else if (cell.status === 'planted') fill(144, 238, 144);
            else if (cell.status === 'ready') fill(34, 139, 34);
            else fill(100, 150, 100);
            
            noStroke();
            rect(x, y, cellSize, cellSize);
        }
    }
    
    // Desenhar posição do trator
    let tractorMinimapX = minimapX + (tractor.gridX / field.cols) * 200;
    let tractorMinimapY = minimapY + (tractor.gridY / field.rows) * 200;
    fill(255, 0, 0);
    ellipse(tractorMinimapX, tractorMinimapY, 8);
}

function handleInput() {
    if (keyIsPressed) {
        if (key === 'w' || key === 'W') tractor.move(0, -1);
        if (key === 's' || key === 'S') tractor.move(0, 1);
        if (key === 'a' || key === 'A') tractor.move(-1, 0);
        if (key === 'd' || key === 'D') tractor.move(1, 0);
    }
}

function keyPressed() {
    if (key === '1') gameState.selectedTool = 'plow';
    if (key === '2') gameState.selectedTool = 'plant';
    if (key === '3') gameState.selectedTool = 'harvest';
    if (key === '4') gameState.selectedTool = 'water';
    if (key === ' ') {
        tractor.useTool(gameState.selectedTool);
        return false;
    }
    if (key === '+' || key === '=') gameState.speedMultiplier = min(5, gameState.speedMultiplier + 0.5);
    if (key === '-') gameState.speedMultiplier = max(0.5, gameState.speedMultiplier - 0.5);
}

class Field {
    constructor(cols, rows, cellSize) {
        this.cols = cols;
        this.rows = rows;
        this.cellSize = cellSize;
        this.grid = [];
        this.dayCounter = 0;
        
        for (let i = 0; i < cols; i++) {
            this.grid[i] = [];
            for (let j = 0; j < rows; j++) {
                this.grid[i][j] = {
                    status: 'empty', // empty, plowed, planted, ready
                    growth: 0, // 0-100
                    water: 0, // 0-100
                    cropType: null
                };
            }
        }
    }
    
    update() {
        this.dayCounter++;
        if (this.dayCounter > 60) { // Um dia a cada 60 frames
            this.dayCounter = 0;
            gameState.day++;
            
            // Crescimento das plantas
            for (let i = 0; i < this.cols; i++) {
                for (let j = 0; j < this.rows; j++) {
                    let cell = this.grid[i][j];
                    if (cell.status === 'planted') {
                        cell.growth += 10;
                        cell.water -= 5;
                        
                        if (cell.growth >= 100) {
                            cell.status = 'ready';
                        }
                        if (cell.water <= 0) {
                            cell.growth -= 20; // Perde crescimento sem água
                        }
                    }
                }
            }
        }
    }
    
    display() {
        for (let i = 0; i < this.cols; i++) {
            for (let j = 0; j < this.rows; j++) {
                this.displayCell(i, j);
            }
        }
    }
    
    displayCell(i, j) {
        let x = i * this.cellSize;
        let y = j * this.cellSize;
        
        let cell = this.grid[i][j];
        
        // Cor da célula baseada no status
        if (cell.status === 'empty') {
            fill(100, 150, 100);
        } else if (cell.status === 'plowed') {
            fill(139, 69, 19);
        } else if (cell.status === 'planted') {
            // Verde claro com altura baseada no crescimento
            fill(100 + cell.growth / 2, 200, 100);
        } else if (cell.status === 'ready') {
            fill(220, 180, 0); // Ouro/colheita pronta
        }
        
        stroke(100);
        strokeWeight(1);
        rect(x, y, this.cellSize, this.cellSize);
        
        // Desenhar plantas
        if (cell.status === 'planted' || cell.status === 'ready') {
            drawCrop(x + this.cellSize / 2, y + this.cellSize / 2, cell.growth, cell.status);
        }
        
        // Mostrar nível de água
        if (cell.water < 50 && (cell.status === 'planted' || cell.status === 'ready')) {
            fill(255, 0, 0);
            textSize(10);
            text('💧', x + 5, y + 20);
        }
    }
    
    getCell(gridX, gridY) {
        if (gridX >= 0 && gridX < this.cols && gridY >= 0 && gridY < this.rows) {
            return this.grid[gridX][gridY];
        }
        return null;
    }
}

function drawCrop(x, y, growth, status) {
    let size = 5 + (growth / 100) * 25;
    
    fill(34, 139, 34);
    
    // Folhas
    ellipse(x - size / 3, y - size / 2, size / 2, size);
    ellipse(x + size / 3, y - size / 2, size / 2, size);
    ellipse(x, y - size / 3, size / 2, size);
    
    if (status === 'ready') {
        fill(220, 180, 0);
        ellipse(x, y, size, size);
    }
}

class Tractor {
    constructor(field) {
        this.field = field;
        this.gridX = 0;
        this.gridY = 0;
        this.moveSpeed = 0.15;
        this.moveCounter = 0;
    }
    
    move(dx, dy) {
        this.moveCounter += gameState.speedMultiplier * this.moveSpeed;
        
        if (this.moveCounter >= 1) {
            this.moveCounter = 0;
            let newX = this.gridX + dx;
            let newY = this.gridY + dy;
            
            if (newX >= 0 && newX < this.field.cols && newY >= 0 && newY < this.field.rows) {
                this.gridX = newX;
                this.gridY = newY;
            }
        }
    }
    
    update() {
        // Atualização contínua, se necessário
    }
    
    display() {
        let x = this.gridX * this.field.cellSize + this.field.cellSize / 2;
        let y = this.gridY * this.field.cellSize + this.field.cellSize / 2;
        
        // Corpo do trator
        fill(220, 0, 0);
        rect(x - 25, y - 20, 50, 40, 5);
        
        // Cabine
        fill(100);
        rect(x - 15, y - 25, 20, 15, 2);
        
        // Rodas
        fill(0);
        ellipse(x - 15, y + 15, 20, 20);
        ellipse(x + 15, y + 15, 20, 20);
        
        // Ferramenta
        stroke(100);
        strokeWeight(3);
        if (gameState.selectedTool === 'plow') {
            line(x + 25, y, x + 45, y + 10);
        }
    }
    
    useTool(tool) {
        let cell = this.field.getCell(this.gridX, this.gridY);
        if (!cell) return;
        
        switch(tool) {
            case 'plow':
                if (cell.status === 'empty') {
                    cell.status = 'plowed';
                    gameState.money -= 10;
                }
                break;
            case 'plant':
                if (cell.status === 'plowed') {
                    cell.status = 'planted';
                    cell.growth = 0;
                    cell.water = 100;
                    cell.cropType = 'wheat';
                    gameState.money -= 20;
                }
                break;
            case 'harvest':
                if (cell.status === 'ready') {
                    cell.status = 'empty';
                    gameState.money += 100;
                    cell.growth = 0;
                    cell.cropType = null;
                }
                break;
            case 'water':
                if (cell.status === 'planted' || cell.status === 'ready') {
                    cell.water = 100;
                    gameState.money -= 5;
                }
                break;
        }
    }
}

class Camera {
    constructor() {
        this.x = 0;
        this.y = 0;
    }
    
    update(target) {
        this.x = target.gridX * target.field.cellSize + target.field.cellSize / 2 - width / 2;
        this.y = target.gridY * target.field.cellSize + target.field.cellSize / 2 - height / 2;
    }
    
    apply() {
        translate(-this.x, -this.y);
    }
    
    reset() {
        translate(this.x, this.y);
    }
}let