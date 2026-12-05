// Papan Pusaran Kata: petak 4x4 berisi huruf, lengkap dengan aturan bersebelahan,
// jatuhnya huruf setelah kata dibentuk, dan huruf emas bernilai ganda.
import { LETTER_VALUES, randomLetter } from './words.js';

export const GRID_SIZE = 4;
export const MIN_WORD = 3;

/** Satu petak papan: huruf, nilai, dan apakah petak ini huruf emas. */
export function makeTile(letter, golden) {
  return { letter, golden: Boolean(golden), value: LETTER_VALUES[letter] ?? 1 };
}

/** Ganti huruf sebuah petak dan sesuaikan nilainya (dipakai saat acak/tanam kata). */
export function setTileLetter(tile, letter) {
  tile.letter = letter;
  tile.value = LETTER_VALUES[letter] ?? 1;
}

export function createGrid(random) {
  const cells = [];
  for (let row = 0; row < GRID_SIZE; row += 1) {
    for (let col = 0; col < GRID_SIZE; col += 1) {
      cells.push(makeTile(randomLetter(random), random() < 0.08));
    }
  }
  return cells;
}

export function indexOf(row, col) {
  return row * GRID_SIZE + col;
}

export function rowOf(index) {
  return Math.floor(index / GRID_SIZE);
}

export function colOf(index) {
  return index % GRID_SIZE;
}

/** Dua petak bersebelahan, termasuk diagonal, tapi bukan petak yang sama. */
export function areAdjacent(a, b) {
  if (a === b) return false;
  const dr = Math.abs(rowOf(a) - rowOf(b));
  const dc = Math.abs(colOf(a) - colOf(b));
  return dr <= 1 && dc <= 1;
}

/** Huruf-huruf yang sedang dipilih pemain, dirangkai jadi satu kata. */
export function pathWord(cells, path) {
  return path.map((i) => cells[i].letter).join('');
}

/** Jatuhkan huruf di atas petak yang kosong, lalu isi baris atas dengan huruf baru. */
export function refillGrid(cells, cleared, random) {
  const next = cells.slice();
  for (const i of cleared) next[i] = null;
  for (let col = 0; col < GRID_SIZE; col += 1) {
    const stack = [];
    for (let row = GRID_SIZE - 1; row >= 0; row -= 1) {
      const tile = next[indexOf(row, col)];
      if (tile !== null) stack.push(tile);
    }
    for (let row = GRID_SIZE - 1; row >= 0; row -= 1) {
      const tile = stack.shift();
      next[indexOf(row, col)] =
        tile !== undefined ? tile : makeTile(randomLetter(random), random() < 0.08);
    }
  }
  return next;
}

/**
 * Cari satu kata yang bisa dibentuk dari papan (untuk autopilot screenshot dan
 * untuk memastikan papan selalu punya jawaban): telusuri jalur bersebelahan
 * dan cocokkan dengan kamus. Kata di `exclude` (sudah dipakai ronde ini)
 * dilewati.
 */
export function findWordOnGrid(cells, wordSet, random, exclude) {
  const byFirst = new Map();
  for (const word of wordSet) {
    if (exclude !== undefined && exclude.has(word)) continue;
    const first = word[0];
    if (!byFirst.has(first)) byFirst.set(first, []);
    byFirst.get(first).push(word);
  }
  const starts = [];
  for (let i = 0; i < cells.length; i += 1) starts.push(i);
  // Acak urutan awal supaya autopilot tidak selalu memainkan kata yang sama.
  for (let i = starts.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [starts[i], starts[j]] = [starts[j], starts[i]];
  }
  for (const start of starts) {
    const words = byFirst.get(cells[start].letter) ?? [];
    for (const word of words) {
      const path = traceWord(cells, word, start);
      if (path !== null) return { word, path };
    }
  }
  return null;
}

function traceWord(cells, word, start) {
  const path = [start];
  const used = new Set([start]);
  function walk(pos, depth) {
    if (depth === word.length) return true;
    for (let i = 0; i < cells.length; i += 1) {
      if (used.has(i) || cells[i].letter !== word[depth]) continue;
      if (!areAdjacent(path[path.length - 1], i)) continue;
      used.add(i);
      path.push(i);
      if (walk(i, depth + 1)) return true;
      path.pop();
      used.delete(i);
    }
    return false;
  }
  return walk(start, 1) ? path : null;
}

/**
 * Jamin papan selalu punya jawaban: bila tak ada kata yang bisa dibentuk,
 * acak ulang hurufnya (petak emas dipertahankan); bila masih buntu juga,
 * tanam satu kata kamus di sepanjang jalur bersebelahan. Dipakai setiap
 * papan dibuat, diacak, dan sesudah huruf jatuh — jadi pemain tak pernah
 * terjebak di papan mati.
 */
export function ensurePlayable(cells, wordSet, random, exclude) {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    if (findWordOnGrid(cells, wordSet, random, exclude) !== null) return cells;
    const letters = cells.map((t) => t.letter);
    for (let i = letters.length - 1; i > 0; i -= 1) {
      const j = Math.floor(random() * (i + 1));
      [letters[i], letters[j]] = [letters[j], letters[i]];
    }
    for (let i = 0; i < cells.length; i += 1) setTileLetter(cells[i], letters[i]);
  }
  const pool = [...wordSet].filter(
    (w) => w.length >= 3 && w.length <= 5 && (exclude === undefined || !exclude.has(w)),
  );
  const word = pool[Math.floor(random() * pool.length)];
  for (let attempt = 0; attempt < 60; attempt += 1) {
    const path = [Math.floor(random() * cells.length)];
    while (path.length < word.length) {
      const last = path[path.length - 1];
      const neighbours = [];
      for (let i = 0; i < cells.length; i += 1) {
        if (!path.includes(i) && areAdjacent(last, i)) neighbours.push(i);
      }
      if (neighbours.length === 0) break;
      path.push(neighbours[Math.floor(random() * neighbours.length)]);
    }
    if (path.length === word.length) {
      for (let k = 0; k < word.length; k += 1) setTileLetter(cells[path[k]], word[k]);
      return cells;
    }
  }
  return cells;
}
