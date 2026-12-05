// Boot Pusaran Kata: baca ?seed= dan ?shot=, pasang input, jalankan timer,
// dan siapkan mode screenshot (?shot=start|play|end) yang memainkan aturan
// aslinya lalu memberi tanda window.__shotReady saat frame siap difoto.
import { createGame, startRound, submitWord, clearPath, shuffleGrid, tick,
  SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './game.js';
import { areAdjacent } from './grid.js';
import { buildBoard, render } from './render.js';
import { stageShot } from './shots.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function random() {
    a |= 0;
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);
const random = mulberry32(seed);

const BEST_KEY = 'pusaran-kata-best';
const game = createGame(random);
try {
  game.best = Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
} catch {
  game.best = 0;
}

function saveBest() {
  try {
    window.localStorage.setItem(BEST_KEY, String(game.best));
  } catch {
    // Penyimpanan bisa mati (jendela privat): skor terbaik lalu hanya seumur kunjungan.
  }
}

function onTileClick(index) {
  if (game.screen !== SCREEN_PLAY) return;
  const at = game.path.indexOf(index);
  if (at !== -1) {
    // Klik huruf yang sudah dipilih: batalkan dari huruf itu sampai akhir.
    game.path = game.path.slice(0, at);
  } else {
    const last = game.path[game.path.length - 1];
    if (game.path.length === 0 || (last !== undefined && areAdjacent(last, index))) {
      game.path.push(index);
    }
  }
  render(game);
}

buildBoard(game, onTileClick);

document.getElementById('startBtn').addEventListener('click', () => {
  startRound(game);
  render(game);
});
document.getElementById('againBtn').addEventListener('click', () => {
  startRound(game);
  render(game);
});
document.getElementById('helpBtn').addEventListener('click', () => {
  game.screen = SCREEN_TITLE;
  render(game);
});
document.getElementById('submitBtn').addEventListener('click', () => {
  if (game.screen !== SCREEN_PLAY) return;
  submitWord(game);
  if (game.screen === SCREEN_OVER) saveBest();
  render(game);
});
document.getElementById('clearBtn').addEventListener('click', () => {
  clearPath(game);
  render(game);
});
document.getElementById('shuffleBtn').addEventListener('click', () => {
  if (game.screen !== SCREEN_PLAY) return;
  shuffleGrid(game);
  render(game);
});
document.addEventListener('keydown', (event) => {
  if (game.screen !== SCREEN_PLAY) return;
  if (event.key === 'Enter') {
    submitWord(game);
    if (game.screen === SCREEN_OVER) saveBest();
    render(game);
  } else if (event.key === 'Escape' || event.key === 'Backspace') {
    clearPath(game);
    render(game);
  }
});

let lastTick = Date.now();
function loop() {
  const now = Date.now();
  if (game.screen === SCREEN_PLAY && now - lastTick >= 1000) {
    const steps = Math.floor((now - lastTick) / 1000);
    for (let i = 0; i < steps; i += 1) tick(game);
    lastTick = now;
    if (game.screen === SCREEN_OVER) saveBest();
    render(game);
  }
  requestAnimationFrame(loop);
}

if (shot !== null) {
  // Mode screenshot: panggung adegan dari aturan asli, gambar dua kali,
  // lalu beri tanda siap supaya alat foto tahu frame sudah stabil.
  stageShot(shot, game);
  let painted = 0;
  (function paint() {
    render(game);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  })();
} else {
  render(game);
  requestAnimationFrame(loop);
}
