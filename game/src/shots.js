// Adegan screenshot ?shot=start|play|end: memainkan aturan asli dari papan
// segar dengan seed tetap, jadi tiap frame adalah permainan sungguhan yang
// bisa diulang — bukan gambar tempelan.
import { WORD_SET } from './words.js';
import { findWordOnGrid } from './grid.js';
import { startRound, submitWord, tick, SCREEN_TITLE, SCREEN_PLAY, SCREEN_OVER } from './game.js';

// Autopilot: cari kata yang bisa dibentuk di papan, pilih jalurnya, kirim.
function playOneWord(game) {
  const found = findWordOnGrid(game.cells, WORD_SET, game.random, new Set(game.wordsFound));
  if (found === null) return false;
  game.path = found.path.slice();
  return submitWord(game);
}

export function stageShot(name, game) {
  if (name === 'play') {
    startRound(game);
    // Main beberapa kata sungguhan supaya papan, skor, dan kombo terlihat hidup.
    let played = 0;
    let guard = 0;
    while (played < 4 && guard < 40) {
      guard += 1;
      if (playOneWord(game)) played += 1;
      else break;
    }
    // Pilih satu kata lagi tapi jangan dikirim: pratinjau kata terlihat di layar.
    const found = findWordOnGrid(game.cells, WORD_SET, game.random, new Set(game.wordsFound));
    if (found !== null) game.path = found.path.slice();
    // Waktu berjalan separuh ronde.
    for (let i = 0; i < 42; i += 1) tick(game);
    game.screen = SCREEN_PLAY;
    return;
  }
  if (name === 'end') {
    startRound(game);
    // Main sungguhan sampai skor melewati target, lalu habiskan waktu.
    let guard = 0;
    while (game.score < 165 && guard < 200) {
      guard += 1;
      if (!playOneWord(game)) break;
    }
    game.secondsLeft = 0;
    game.elapsed = 90;
    game.screen = SCREEN_OVER;
    game.won = game.score >= 150;
    game.stars = game.score >= 300 ? 3 : game.score >= 220 ? 2 : 1;
    if (game.score > game.best) game.best = game.score;
    game.message = game.won
      ? `Menang! ${game.score} poin — ${game.stars} bintang.`
      : `Waktu habis — ${game.score} poin, target 150. Coba lagi!`;
    game.messageKind = game.won ? 'good' : 'bad';
    return;
  }
  // start (atau nama lain): layar judul dengan papan segar di belakangnya.
  game.screen = SCREEN_TITLE;
}
