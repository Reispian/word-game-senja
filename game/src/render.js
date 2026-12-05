// Tampilan Pusaran Kata: menggambar papan, skor, timer, kata bonus dan layar
// judul/akhir ke DOM, dan memberi umpan balik yang bisa dibaca sekilas.
import { GRID_SIZE, areAdjacent, rowOf, colOf } from './grid.js';
import { SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER, TARGET_SCORE, formatTime } from './game.js';

const $ = (id) => document.getElementById(id);

export function buildBoard(game, onTileClick) {
  const board = $('board');
  board.innerHTML = '';
  for (let i = 0; i < GRID_SIZE * GRID_SIZE; i += 1) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'tile';
    button.dataset.index = String(i);
    button.setAttribute('aria-label', `Petak baris ${rowOf(i) + 1} kolom ${colOf(i) + 1}`);
    button.addEventListener('click', () => onTileClick(i));
    board.appendChild(button);
  }
}

export function render(game) {
  $('score').textContent = String(game.score);
  $('target').textContent = String(TARGET_SCORE);
  $('timer').textContent = formatTime(game.secondsLeft);
  $('timer').classList.toggle('low', game.secondsLeft <= 15 && game.screen === SCREEN_PLAY);
  $('combo').textContent = game.combo > 1 ? `Kombo x${game.combo}` : '';
  $('shuffles').textContent = `Acak: ${game.shufflesLeft}`;
  $('wordPreview').textContent = game.path.length > 0 ? gameWord(game) : '—';
  $('message').textContent = game.message;
  $('message').className = `message ${game.messageKind}`;
  $('wordsFound').textContent =
    game.wordsFound.length > 0 ? game.wordsFound.slice(-8).join(' · ') : 'Belum ada kata.';
  $('foundCount').textContent = String(game.wordsFound.length);
  renderBonus(game);
  renderTiles(game);
  $('titleScreen').classList.toggle('hidden', game.screen !== SCREEN_TITLE);
  $('overScreen').classList.toggle('hidden', game.screen !== SCREEN_OVER);
  $('playArea').classList.toggle('dimmed', game.screen !== SCREEN_PLAY);
  if (game.screen === SCREEN_OVER) renderOver(game);
  $('best').textContent = String(game.best);
}

function gameWord(game) {
  return game.path.map((i) => game.cells[i].letter).join('');
}

function renderBonus(game) {
  const list = $('bonusList');
  list.innerHTML = '';
  for (const word of game.bonusWords) {
    const done = game.bonusDone.includes(word);
    const chip = document.createElement('span');
    chip.className = `bonus-chip${done ? ' done' : ''}`;
    chip.textContent = done ? `✓ ${word}` : word;
    list.appendChild(chip);
  }
}

function renderTiles(game) {
  const tiles = document.querySelectorAll('#board .tile');
  tiles.forEach((button, i) => {
    const tile = game.cells[i];
    button.textContent = tile.letter;
    button.classList.toggle('golden', tile.golden);
    const order = game.path.indexOf(i);
    button.classList.toggle('selected', order !== -1);
    button.style.setProperty('--order', order === -1 ? "''" : `'${order + 1}'`);
    const last = game.path[game.path.length - 1];
    const canPick =
      game.screen === SCREEN_PLAY &&
      (order !== -1 ||
        game.path.length === 0 ||
        (last !== undefined && areAdjacent(last, i)));
    button.disabled = !canPick;
    button.title = tile.golden
      ? `${tile.letter} — huruf emas, nilai ${tile.value * 2}`
      : `${tile.letter} — nilai ${tile.value}`;
  });
}

function renderOver(game) {
  $('overTitle').textContent = game.won ? 'Kamu Menang!' : 'Waktu Habis!';
  $('overStars').textContent = '★'.repeat(game.stars) + '☆'.repeat(3 - game.stars);
  $('overScore').textContent = `${game.score} poin`;
  $('overDetail').textContent =
    `${game.wordsFound.length} kata ditemukan · kombo terbaik x${game.bestCombo} · ` +
    `kata bonus ${game.bonusDone.length}/3`;
  $('overMessage').textContent = game.message;
}
