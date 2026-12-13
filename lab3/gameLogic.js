let canvas;
let ctx;
const GameState = Object.freeze({
    READY: "ready", //start screen
    PLAYING: "playing", //main screen
    GAME_OVER: "game_over", //izgubio
    WON: "won" //pobijedio
});
let gameState = GameState.READY;
//definicija raznih konstanti, imena su 'self explanitory'
const BRICK_ROWS = 5;
const BRICK_COLUMNS = 10;
const BRICK_COUNT = BRICK_ROWS * BRICK_COLUMNS;
const BRICK_WIDTH = 50;
const BRICK_HEIGHT = 20;
const X_OFFSET = 30;
const Y_OFFSET = 15;
const X_START = 15
const Y_START = 90;
const MARGIN = 15;
const COLORS = [
    "#993300",
    "#FF0000",
    "#FF99CC",
    "#00FF00",
    "#FFFF99"
];

const BAT_WIDTH = 100;
const BAT_HEIGHT = 15;
const bat = {
    x: 0,
    y: 0
};
const ball = {
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    prevX: 0,
    prevY: 0
}
const BALL_SPEED = 5;
const BAT_SPEED = 10;
//pocetni smjer loptice
let direction = 1;
const BALL_WIDTH = 10;
const BALL_HEIGHT = 10;
const bricks = [];

let score = 0;
let highScore = 0;
//koliko između 2 framea
const FRAME_INTERVAL = 20;
//id za timer
let gameInterval = null;
//umjesto da igra krene čim stisnemo razmak, dajemo korisniku 3s da se pripremi
const BALL_START_DELAY = 3000;
let ballActive = false;
//smjer kretanja palice
let left = false;
let right = false;
let SPEED_UP_FACTOR = 1.1;
function startup() {
    canvas = document.getElementById("mainCanvas");
    ctx = canvas.getContext("2d");
    startScreen()
    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("keyup", handleKeyUp);
    highScore = Number(localStorage.getItem("highScore") ?? 0);
}
//iscrtava pocetni ekran
function startScreen() {
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 36px Verdana"
    ctx.fillStyle = "white";
    ctx.fillText("BREAKOUT", canvas.width / 2, canvas.height / 2)

    //racunanje gdje tocno staviti drugi tekst kako bi razmak bio 10px
    const metrics = ctx.measureText("BREAKOUT");
    ctx.textBaseLine = "top";
    ctx.font = "italic bold 18px Verdana";
    ctx.fillText("Press SPACE to begin", canvas.width / 2, canvas.height / 2 + metrics.actualBoundingBoxAscent + 10);
}
//funkcija s kojom cemo hendlati sve pritiske tipki, ovisno o stanju igre
function handleKeyDown(event) {
    if (gameState == GameState.READY && event.code == "Space") {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        startGame()
    }
    if (gameState == GameState.PLAYING) {
        if (event.code === "ArrowLeft") {
            left = true;
            event.preventDefault();
        }
        if (event.code === "ArrowRight") {
            right = true;
            event.preventDefault();
        }
    }
}
//kako strelice nebi morali klikati nego da imamo mogucnost drzanja tipke, imamo funkciju za 'prestala se drzati tipka'
function handleKeyUp(event) {
    if (gameState == GameState.PLAYING) {
        if (event.code === "ArrowLeft") {
            left = false;
            event.preventDefault();
        }
        if (event.code === "ArrowRight") {
            right = false;
            event.preventDefault();
        }
    }
}
//pokrece igru i upravlja logikom
function startGame() {
    gameState = GameState.PLAYING;
    initBricks();
    drawBricks();
    //za prvo crtanje sami postavljamo vrijednosti
    bat.x = (canvas.width - BAT_WIDTH) / 2;
    bat.y = canvas.height - MARGIN - BAT_HEIGHT;
    ball.x = bat.x + (BAT_WIDTH - BALL_WIDTH) / 2;
    ball.y = bat.y - BALL_HEIGHT;
    drawBatAndBall();
    drawScore();
    //ide li loptica lijevo ili desno
    direction = Math.random() < 0.5 ? -1 : 1;
    ball.vx = direction * BALL_SPEED;
    ball.vy = BALL_SPEED * -1;
    //postavljamo timer za igru
    gameInterval = setInterval(gameLoop, FRAME_INTERVAL);
    setTimeout(delayTimer, BALL_START_DELAY);
}
//init za polje ciglica
function initBricks() {
    for (let i = 0; i < BRICK_ROWS; i++) {
        for (let j = 0; j < BRICK_COLUMNS; j++) {
            let brick = {
                x: X_START + j * (BRICK_WIDTH + X_OFFSET),
                y: Y_START + i * (BRICK_HEIGHT + Y_OFFSET),
                color: COLORS[i],
                active: true
            }
            bricks.push(brick);
        }
    }
}
//crtanje ciglica
function drawBricks() {
    for (const brick of bricks) {
        //je li ciglica aktivna ili ju je loptica vec udarila
        if (!brick.active) {
            continue;
        }
        //sjenčanje "3D efekt"
        ctx.fillStyle = brick.color;
        ctx.shadowColor = brick.color;
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = 2;
        ctx.shadowOffsetY = 2;
        ctx.fillRect(brick.x, brick.y, BRICK_WIDTH, BRICK_HEIGHT);
    }
}
//crtanje loptice i palice
function drawBatAndBall() {

    ctx.shadowBlur = 4;

    ctx.fillStyle = "white";
    ctx.shadowColor = "white";
    ctx.fillRect(bat.x, bat.y, BAT_WIDTH, BAT_HEIGHT);

    ctx.fillStyle = "#DDDDDD";
    ctx.shadowColor = "#DDDDDD";
    ctx.fillRect(ball.x, ball.y, BALL_WIDTH, BALL_HEIGHT);

}
//crtanje broja bodova
function drawScore() {

    ctx.shadowColor = "transparent";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.font = "18px Verdana";
    ctx.fillStyle = "white";
    ctx.fillText(`Score: ${score}`, 20, 20);

    ctx.textAlign = "right";
    ctx.fillText(`High score: ${highScore}`, canvas.width - 100, 20);
}
//glavni loop igre, pokrece ga timer te se prvo provjerava da li igra traje
//pa se radi update pozicije loptice, pa update pozicije palice, i zatim se crta cijela igra
//ako je state za game over, prebacuje u end game
function gameLoop() {
    if (ballActive && gameState == GameState.PLAYING) {
        updateBall();
        updateBat();
        drawGame();
    } else if (gameState == GameState.GAME_OVER || gameState == GameState.WON) {
        endGame();
    }
}
//cisti canvas, crta ciglice, palicu i lopticu, i onda bodove
function drawGame() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    drawBricks();
    drawBatAndBall();
    drawScore();
}
//funkcija za timer od 3s na pocetku igre
function delayTimer() {
    ballActive = true;
}
//update pozicije loptice
function updateBall() {
    //potrebno za kasnije da znamo iz kojeg smjera je pogodila ciglicu
    ball.prevX = ball.x;
    ball.prevY = ball.y;

    //cisti pomak
    ball.x += ball.vx;
    ball.y += ball.vy;
    //detekcija kolizije s zidovima
    if (ball.x <= 0 && ball.vx < 0) {
        ball.x = 0;
        ball.vx = -ball.vx;
    }
    if (ball.x >= canvas.width - BALL_WIDTH && ball.vx > 0) {
        ball.x = canvas.width - BALL_WIDTH;
        ball.vx = -ball.vx;
    }
    if (ball.y <= 15 && ball.vy < 0) {
        ball.y = 15;
        ball.vy = -ball.vy;
    }
    if (ball.y >= canvas.height) {
        gameState = GameState.GAME_OVER;
        return;
        
    }
    //detekcija kolizija s palicom ili ciglicom
    //pomocu "AABB (axis-aligned rectangles)"
    if (ball.x + BALL_WIDTH > bat.x
        && ball.x < bat.x + BAT_WIDTH
        && ball.y + BALL_HEIGHT >= bat.y
        && ball.y < bat.y + BAT_HEIGHT
        && ball.vy > 0) {
        ball.y = bat.y - BALL_HEIGHT;
        ball.vy = -ball.vy;
    }
    for (const brick of bricks) {
        if (!brick.active) {
            continue;
        }
        if (ball.x + BALL_WIDTH > brick.x
            && ball.x < brick.x + BRICK_WIDTH
            && ball.y + BALL_HEIGHT > brick.y
            && ball.y < brick.y + BRICK_HEIGHT

        ) {
            //racunanje iz kojeg smjera je pogodila ciglicu
            //ako je hitx i hity true, onda je pogodila kut, pa ju ubrzamo i vratimo
            //dijagonalno nazad
            let hitX = ball.prevX + BALL_WIDTH <= brick.x || ball.prevX >= brick.x + BRICK_WIDTH;
            let hitY = ball.prevY + BALL_HEIGHT <= brick.y || ball.prevY >= brick.y + BRICK_HEIGHT;
            if (hitX && hitY) {
                ball.vx = -ball.vx * SPEED_UP_FACTOR;
                ball.vy = -ball.vy * SPEED_UP_FACTOR;
            } else if (hitX) {
                ball.vx = -ball.vx;
            } else if (hitY) {
                ball.vy = -ball.vy;
            }

            if (hitX || hitY) {
                brick.active = false;
                score++;
                if (score == BRICK_COUNT) {
                    gameState = GameState.WON;
                }
                break;
            }
        }
    }
}
//update palice
function updateBat() {
    if (left) {
        bat.x = Math.max(0, bat.x - BAT_SPEED);
    } else if (right) {
        bat.x = Math.min(700, bat.x + BAT_SPEED);
    }
}
//promjena high scorea, provjera game statea te prikaz finalnog ekrana
function endGame() {
    clearInterval(gameInterval);
    let newHigh = false;
    if (score > highScore) {
        highScore = score;
        localStorage.setItem("highScore", highScore);
        newHigh = true;
    }
    ctx.shadowColor = "transparent";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 40px Verdana";
    ctx.fillStyle = "yellow";
    if (gameState == GameState.GAME_OVER) {
        ctx.fillText("GAME OVER", canvas.width / 2, canvas.height / 2);
        if (newHigh) {
            ctx.font = "bold 20px Verdana";
            ctx.fillText(`NEW HIGH SCORE: ${highScore}`, canvas.width / 2, canvas.height / 2 + 40);
        }
    } else if (gameState == GameState.WON) {
        ctx.fillText("VICTORY!", canvas.width / 2, canvas.height / 2);
        if (newHigh) {
            ctx.font = "bold 20px Verdana";
            ctx.fillText(`NEW HIGH SCORE: ${highScore}`, canvas.width / 2, canvas.height / 2 + 40);
        }
    }

}