// Aturan main Pusaran Kata: skor, kombo, kata bonus, pengacak, dan timer.
// Satu ronde: 90 detik, target 150 poin. Menang bila skor mencapai target
// sebelum waktu habis; bintang dihitung dari seberapa jauh target dilewati.
import { WORD_SET, pickBonusWords } from './words.js';
import { createGrid, refillGrid, pathWord, ensurePlayable, setTileLetter, MIN_WORD } from './grid.js';

export const ROUND_SECONDS = 90;
export const TARGET_SCORE = 150;
export const SHUFFLES_PER_ROUND = 3;
export const BONUS_POINTS = 25;

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export function createGame(random) {
  const game = {
    random,
    screen: SCREEN_TITLE,
    cells: ensurePlayable(createGrid(random), WORD_SET, random, new Set()),
    path: [],
    score: 0,
    combo: 0,
    bestCombo: 0,
    wordsFound: [],
    bonusWords: pickBonusWords(random),
    bonusDone: [],
    shufflesLeft: SHUFFLES_PER_ROUND,
    secondsLeft: ROUND_SECONDS,
    message: '',
    messageKind: '',
    lastGain: 0,
    lastWord: '',
    won: false,
    stars: 0,
    best: 0,
    elapsed: 0,
  };
  return game;
}

export function startRound(game) {
  game.cells = ensurePlayable(createGrid(game.random), WORD_SET, game.random, new Set());
  game.path = [];
  game.score = 0;
  game.combo = 0;
  game.bestCombo = 0;
  game.wordsFound = [];
  game.bonusWords = pickBonusWords(game.random);
  game.bonusDone = [];
  game.shufflesLeft = SHUFFLES_PER_ROUND;
  game.secondsLeft = ROUND_SECONDS;
  game.message = 'Rangkai kata dari huruf yang bersebelahan!';
  game.messageKind = 'info';
  game.lastGain = 0;
  game.lastWord = '';
  game.won = false;
  game.stars = 0;
  game.elapsed = 0;
  game.screen = SCREEN_PLAY;
}

export function selectedWord(game) {
  return pathWord(game.cells, game.path);
}

/** Nilai kata: jumlah nilai huruf, dikali panjang, dikali kombo. Huruf emas ganda. */
export function scoreWord(game, word) {
  let base = 0;
  for (const i of game.path) {
    const tile = game.cells[i];
    base += tile.value * (tile.golden ? 2 : 1);
  }
  const lengthBonus = 1 + 0.5 * Math.max(0, word.length - MIN_WORD);
  const comboMultiplier = 1 + 0.25 * game.combo;
  return Math.round(base * lengthBonus * comboMultiplier);
}

export function submitWord(game) {
  const word = selectedWord(game);
  if (game.path.length < MIN_WORD) {
    game.message = `Kata minimal ${MIN_WORD} huruf — pilih huruf lagi.`;
    game.messageKind = 'bad';
    game.combo = 0;
    game.path = [];
    return false;
  }
  if (!WORD_SET.has(word)) {
    game.message = `"${word}" tidak ada di kamus — kombo putus!`;
    game.messageKind = 'bad';
    game.combo = 0;
    game.path = [];
    return false;
  }
  if (game.wordsFound.includes(word)) {
    game.message = `"${word}" sudah dipakai di ronde ini — cari kata lain.`;
    game.messageKind = 'bad';
    game.path = [];
    return false;
  }
  const gain = scoreWord(game, word);
  game.combo += 1;
  game.bestCombo = Math.max(game.bestCombo, game.combo);
  game.score += gain;
  game.lastGain = gain;
  game.lastWord = word;
  game.wordsFound.push(word);
  let bonusText = '';
  if (game.bonusWords.includes(word) && !game.bonusDone.includes(word)) {
    game.bonusDone.push(word);
    game.score += BONUS_POINTS;
    bonusText = ` +${BONUS_POINTS} Kata Bonus!`;
  }
  game.message = `"${word}" +${gain}${bonusText}${game.combo > 1 ? ` — kombo x${game.combo}!` : ''}`;
  game.messageKind = 'good';
  game.cells = ensurePlayable(
    refillGrid(game.cells, game.path, game.random),
    WORD_SET,
    game.random,
    new Set(game.wordsFound),
  );
  game.path = [];
  return true;
}

export function clearPath(game) {
  game.path = [];
}

export function shuffleGrid(game) {
  if (game.shufflesLeft <= 0) {
    game.message = 'Jatah acak sudah habis.';
    game.messageKind = 'bad';
    return false;
  }
  game.shufflesLeft -= 1;
  game.path = [];
  const letters = game.cells.map((t) => t.letter);
  for (let i = letters.length - 1; i > 0; i -= 1) {
    const j = Math.floor(game.random() * (i + 1));
    [letters[i], letters[j]] = [letters[j], letters[i]];
  }
  for (let i = 0; i < game.cells.length; i += 1) setTileLetter(game.cells[i], letters[i]);
  game.cells = ensurePlayable(game.cells, WORD_SET, game.random, new Set(game.wordsFound));
  game.message = `Papan diacak! Sisa acak: ${game.shufflesLeft}.`;
  game.messageKind = 'info';
  return true;
}

/** Majukan timer satu detik; habis waktu berarti ronde selesai. */
export function tick(game) {
  if (game.screen !== SCREEN_PLAY) return;
  game.elapsed += 1;
  game.secondsLeft = Math.max(0, ROUND_SECONDS - game.elapsed);
  if (game.secondsLeft <= 0) endRound(game);
}

export function endRound(game) {
  game.screen = SCREEN_OVER;
  game.won = game.score >= TARGET_SCORE;
  game.stars = game.score >= 300 ? 3 : game.score >= 220 ? 2 : game.won ? 1 : 0;
  if (game.score > game.best) game.best = game.score;
  game.message = game.won
    ? `Menang! ${game.score} poin — ${game.stars} bintang.`
    : `Waktu habis — ${game.score} poin, target ${TARGET_SCORE}. Coba lagi!`;
  game.messageKind = game.won ? 'good' : 'bad';
}

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
