import { Chess } from './vendor/chess.js';
import { pieceSVG, GRADIENT_DEFS } from './pieces.js?v=10';
import { PIECE_INFO, RULE_DEMOS, PUZZLES, LESSONS } from './data.js?v=10';

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const PIECE_NAMES = { p: '폰', n: '나이트', b: '비숍', r: '룩', q: '퀸', k: '킹' };
const STORE_KEY = 'chess-first-steps.v1';

/* ────────────────────────── 저장 ────────────────────────── */
function loadProgress() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return { puzzles: {}, lessons: {} };
    const p = JSON.parse(raw);
    return { puzzles: p.puzzles || {}, lessons: p.lessons || {} };
  } catch (e) {
    return { puzzles: {}, lessons: {} };
  }
}
const progress = loadProgress();
function saveProgress() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(progress)); } catch (e) { /* 저장 불가 */ }
}

/* ────────────────────────── 체스판 ────────────────────────── */
const delay = (ms) => new Promise((r) => setTimeout(r, ms));

/* 체크/메이트 표시(+ #)를 제거해 수를 비교합니다. */
function normSan(san) {
  return String(san || '').replace(/[+#!?]+$/, '');
}

function findKing(chess, color) {
  for (const f of FILES) {
    for (let r = 1; r <= 8; r++) {
      const p = chess.get(f + r);
      if (p && p.type === 'k' && p.color === color) return f + r;
    }
  }
  return null;
}

function pickPromotion(color) {
  return new Promise((resolve) => {
    const wrap = document.createElement('div');
    wrap.className = 'promo-backdrop';
    wrap.innerHTML = `<div class="promo" role="dialog" aria-label="승진 기물 선택">
      <p>어떤 기물로 승진할까요?</p>
      <div class="promo-options"></div>
      <p style="margin:10px 0 0;font-size:.74rem;font-weight:400;color:var(--ink-soft)">보통은 퀸을 고릅니다.</p>
    </div>`;
    const opts = wrap.querySelector('.promo-options');
    for (const t of ['q', 'r', 'b', 'n']) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'promo-opt';
      b.innerHTML = pieceSVG(t, color);
      b.setAttribute('aria-label', PIECE_NAMES[t]);
      b.addEventListener('click', () => { wrap.remove(); resolve(t); });
      opts.appendChild(b);
    }
    document.body.appendChild(wrap);
  });
}

class BoardView {
  constructor(el, { onMove, onSelect } = {}) {
    this.el = el;
    this.onMove = onMove || (() => {});
    this.onSelect = onSelect || null;
    this.chess = new Chess();
    this.selected = null;
    this.targets = new Map();
    this.lastMove = null;
    this.interactive = true;
    this.turnLock = null; // 'w' | 'b' | null
    this._build();
  }

  _build() {
    this.el.classList.add('board', 'interactive');
    this.el.innerHTML = '';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const d = document.createElement('button');
        d.type = 'button';
        d.className = 'sq ' + ((r + c) % 2 === 0 ? 'light' : 'dark');
        d.dataset.sq = FILES[c] + (8 - r);
        this.el.appendChild(d);
      }
    }
    this.el.addEventListener('click', (e) => {
      const sqEl = e.target.closest('.sq');
      if (!sqEl || !this.interactive) return;
      this.click(sqEl.dataset.sq);
    });
  }

  setFen(fen) {
    this.chess = new Chess(fen);
    this.selected = null;
    this.targets.clear();
    this.lastMove = null;
    this.render();
  }

  setInteractive(v) {
    this.interactive = v;
    this.el.classList.toggle('interactive', v);
  }

  render() {
    const turn = this.chess.turn();
    const inCheck = this.chess.inCheck ? this.chess.inCheck() : this.chess.isCheck();
    const checkSq = inCheck ? findKing(this.chess, turn) : null;
    for (const sqEl of this.el.children) {
      const sq = sqEl.dataset.sq;
      const piece = this.chess.get(sq);
      const tgt = this.targets.get(sq);
      let html = '';
      if (this.lastMove && (this.lastMove.from === sq || this.lastMove.to === sq)) {
        html += '<span class="ov ov-move"></span>';
      }
      if (checkSq === sq) html += '<span class="ov ov-check"></span>';
      if (piece) html += pieceSVG(piece.type, piece.color);
      if (tgt) html += tgt.captured ? '<span class="ov ov-ring"></span>' : '<span class="ov ov-dot"></span>';
      if (this.selected === sq) html += '<span class="ov ov-sel"></span>';
      if (sq[0] === 'a') html += `<span class="coord rank">${sq[1]}</span>`;
      if (sq[1] === '1') html += `<span class="coord file">${sq[0]}</span>`;
      sqEl.innerHTML = html;
      const name = piece ? PIECE_NAMES[piece.type] : '빈 칸';
      sqEl.setAttribute('aria-label', `${sq} ${name}`);
    }
  }

  async click(sq) {
    const piece = this.chess.get(sq);
    const turn = this.chess.turn();

    if (this.selected && this.targets.has(sq)) {
      const mv = this.targets.get(sq);
      if (mv.promotion) {
        const choice = await pickPromotion(turn);
        this.onMove({ from: mv.from, to: mv.to, promotion: choice, piece: mv.piece, flags: mv.flags });
      } else {
        this.onMove({ from: mv.from, to: mv.to, piece: mv.piece, flags: mv.flags });
      }
      return;
    }

    if (piece && piece.color === turn) {
      this.select(sq);
      if (this.onSelect) this.onSelect(piece, sq);
      return;
    }

    this.selected = null;
    this.targets.clear();
    this.render();
  }

  apply({ from, to, promotion }) {
    const mv = this.chess.move({ from, to, promotion: promotion || undefined });
    if (!mv) return null;
    this.selected = null;
    this.targets.clear();
    this.lastMove = { from: mv.from, to: mv.to };
    this.render();
    return mv;
  }

  select(sq) {
    if (!this.chess.get(sq)) return;
    this.selected = sq;
    this.targets.clear();
    for (const m of this.chess.moves({ square: sq, verbose: true })) {
      if (!this.targets.has(m.to)) this.targets.set(m.to, m);
    }
    this.render();
  }

  clearSelection() {
    this.selected = null;
    this.targets.clear();
    this.render();
  }
}

/* ────────────────────────── 화면 전환 ────────────────────────── */
const views = {
  rules: document.getElementById('view-rules'),
  puzzles: document.getElementById('view-puzzles'),
  tips: document.getElementById('view-tips')
};
const tabs = Array.from(document.querySelectorAll('.tab'));

function showView(name) {
  for (const [key, el] of Object.entries(views)) el.hidden = key !== name;
  for (const t of tabs) {
    const on = t.dataset.view === name;
    t.classList.toggle('active', on);
    t.setAttribute('aria-selected', String(on));
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
tabs.forEach((t) => t.addEventListener('click', () => showView(t.dataset.view)));

/* ────────────────────────── 헤더 ────────────────────────── */
function updateCounts() {
  const solved = PUZZLES.filter((p) => progress.puzzles[p.id]).length;
  const read = LESSONS.filter((l) => progress.lessons[l.id]).length;
  document.getElementById('puzzleCount').textContent = `${solved}/${PUZZLES.length}`;
  document.getElementById('lessonCount').textContent = `${read}/${LESSONS.length}`;
}

/* ────────────────────────── 규칙: 기물 ────────────────────────── */
const pieceTabs = document.getElementById('pieceTabs');
const rulesBoardEl = document.getElementById('rulesBoard');
const rulesStatus = document.getElementById('rulesStatus');
const pieceInfoEl = document.getElementById('pieceInfo');
let currentPiece = 'p';

const rulesBoard = new BoardView(rulesBoardEl, {
  onMove: (mv) => {
    const moved = rulesBoard.apply(mv);
    if (!moved) return;
    const cap = mv.flags && (mv.flags.includes('c') || mv.flags.includes('e'));
    let msg = `${PIECE_NAMES[moved.piece]} ${mv.from} → ${mv.to}${cap ? ' (기물 잡기!)' : ''}`;
    // 백이 계속 둘 수 있도록 차례를 되돌립니다.
    const parts = rulesBoard.chess.fen().split(' ');
    parts[1] = 'w'; parts[2] = '-'; parts[3] = '-'; parts[4] = '0'; parts[5] = '1';
    try {
      rulesBoard.chess = new Chess(parts.join(' '));
      rulesBoard.lastMove = { from: mv.from, to: mv.to };
      rulesBoard.render();
    } catch (e) {
      msg += ' — 체크! 초기화 버튼으로 다시 시작하세요.';
    }
    rulesStatus.textContent = msg + ' · 계속 움직여 볼 수 있어요.';
  }
});

function renderPieceTabs() {
  pieceTabs.innerHTML = PIECE_INFO.map((p) => `
    <button class="piece-tab${p.key === currentPiece ? ' active' : ''}" type="button" data-piece="${p.key}">
      <span class="pico">${pieceSVG(p.key, 'w')}</span>
      <span>${p.name}</span>
    </button>`).join('');
  pieceTabs.querySelectorAll('.piece-tab').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentPiece = btn.dataset.piece;
      renderPieceTabs();
      loadPiece(currentPiece);
    });
  });
}

function loadPiece(key) {
  const info = PIECE_INFO.find((p) => p.key === key);
  rulesBoard.setFen(info.fen);
  rulesBoard.select(info.focus);
  rulesStatus.textContent = `${info.name}의 움직임이 표시되었습니다. 표시된 칸을 눌러 직접 옮겨 보세요.`;
  pieceInfoEl.innerHTML = `
    <div class="info-head">
      <span class="pico">${pieceSVG(key, 'w')}</span>
      <div>
        <h3 class="info-title">${info.name} <span style="font-weight:400;color:var(--ink-soft);font-size:.8rem">${info.en}</span></h3>
        <p class="info-sub">${info.short}</p>
      </div>
      <span class="info-value">${info.value}</span>
    </div>
    <ul>${info.moves.map((m) => `<li>${m}</li>`).join('')}</ul>
    <div class="info-tip">${info.tips.map((t) => `<p>💡 ${t}</p>`).join('')}</div>
    <div class="info-actions">
      <button class="btn ghost" type="button" id="resetPiece">↺ 처음 배치로</button>
    </div>`;
  document.getElementById('resetPiece').addEventListener('click', () => loadPiece(key));
}

renderPieceTabs();
loadPiece(currentPiece);

/* ────────────────────────── 규칙: 특수 규칙 ────────────────────────── */
const ruleList = document.getElementById('ruleList');

RULE_DEMOS.forEach((demo, i) => {
  const item = document.createElement('div');
  item.className = 'rule-item';
  item.innerHTML = `
    <button class="rule-toggle" type="button" aria-expanded="false">
      <span class="rule-no">${i + 1}</span>
      <span class="rule-name">${demo.title}</span>
      <span class="rule-tag">${demo.tag}</span>
      <span class="caret" aria-hidden="true">▾</span>
    </button>
    <div class="rule-body">
      <p class="prompt">${demo.prompt}</p>
      <div class="board-wrap"><div class="board rule-board"></div></div>
      <p class="rule-status"></p>
      <p style="font-weight:700;color:var(--accent)">${demo.summary}</p>
      ${demo.body.map((b) => `<p>${b}</p>`).join('')}
      <button class="btn ghost" type="button" style="margin-top:6px">↺ 다시 해 보기</button>
    </div>`;

  const toggle = item.querySelector('.rule-toggle');
  const statusEl = item.querySelector('.rule-status');
  const resetBtn = item.querySelector('.rule-body .btn');
  let board = null;

  const setup = () => {
    if (!board) {
      board = new BoardView(item.querySelector('.rule-board'), {
        onMove: (mv) => {
          const played = board.apply(mv);
          if (!played) return;
          const ok = demo.accept.some((a) => normSan(a) === normSan(played.san));
          if (ok) {
            statusEl.className = 'rule-status ok';
            statusEl.textContent = demo.success;
            board.setInteractive(false);
          } else {
            statusEl.className = 'rule-status bad';
            statusEl.textContent = `이 예시에서는 ${demo.accept[0]} 을(를) 해 보세요. 다른 수는 되돌렸습니다.`;
            board.chess.undo();
            board.lastMove = null;
            board.clearSelection();
          }
        }
      });
    }
    board.chess = new Chess(demo.fen);
    board.setInteractive(true);
    board.lastMove = null;
    board.clearSelection();
    statusEl.className = 'rule-status';
    statusEl.textContent = '';
  };

  toggle.addEventListener('click', () => {
    const open = item.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
    if (open) setup();
  });
  resetBtn.addEventListener('click', setup);

  ruleList.appendChild(item);
});

/* ────────────────────────── 전술 퍼즐 ────────────────────────── */
const puzzleBoardEl = document.getElementById('puzzleBoard');
const feedbackElEl = document.getElementById('puzzleFeedback');
const explainEl = document.getElementById('puzzleExplain');
const gridEl = document.getElementById('puzzleGrid');

let pIdx = 0;
let pState = null;

const puzzleBoard = new BoardView(puzzleBoardEl, { onMove: (mv) => handlePuzzleMove(mv) });

function setFeedback(kind, text) {
  feedbackElEl.className = 'feedback' + (kind ? ' ' + kind : '');
  feedbackElEl.textContent = text;
}

function expectedLine(puzzle) {
  const sim = new Chess(puzzle.fen);
  const line = [];
  for (const san of puzzle.solution) {
    const m = sim.move(san);
    if (!m) break;
    line.push({ from: m.from, to: m.to, promotion: m.promotion, san: m.san, color: m.color });
  }
  return line;
}

function loadPuzzle(i) {
  pIdx = (i + PUZZLES.length) % PUZZLES.length;
  const p = PUZZLES[pIdx];
  const line = expectedLine(p);
  pState = {
    puzzle: p,
    line,
    step: 0,
    solved: false,
    alreadySolved: !!progress.puzzles[p.id],
    revealed: false,
    mistakes: 0,
    hintIdx: 0,
    busy: false
  };

  document.getElementById('puzzleTheme').textContent = p.theme;
  document.getElementById('puzzleIndex').textContent = `${pIdx + 1} / ${PUZZLES.length}`;
  document.getElementById('puzzleTitle').textContent = p.title;
  document.getElementById('puzzleGoal').textContent = `목표 · ${p.goal}`;

  puzzleBoard.setFen(p.fen);
  puzzleBoard.setInteractive(true);
  explainEl.hidden = true;
  explainEl.innerHTML = '';

  if (pState.alreadySolved) {
    setFeedback('good', '이미 맞힌 퍼즐입니다. 다시 풀어 보거나 다음 퍼즐로 넘어가세요.');
    showExplain(p, false);
  } else {
    setFeedback('', '백 차례입니다. 정답 수를 찾아 두세요.');
  }
  renderGrid();
}

function showExplain(p, solvedNow) {
  explainEl.innerHTML = `
    <h3>${solvedNow ? '✓ 정답입니다' : '해설'} — ${p.theme}</h3>
    <p>${p.explain}</p>
    <p class="tip-line">💡 ${p.tip}</p>
    <p style="margin:10px 0 0;font-size:.78rem;color:var(--ink-soft)">정답 수순: ${p.solution.join(' → ')}</p>`;
  explainEl.hidden = false;
}

async function handlePuzzleMove(mv) {
  if (!pState || pState.busy) return;
  const p = pState.puzzle;
  if (pState.solved || pState.revealed) {
    puzzleBoard.clearSelection();
    return;
  }
  const exp = pState.line[pState.step];
  const same = exp && mv.from === exp.from && mv.to === exp.to &&
    (mv.promotion || '').toLowerCase() === (exp.promotion || '').toLowerCase();

  if (!same) {
    pState.mistakes += 1;
    puzzleBoard.clearSelection();
    const hint = p.hints[Math.min(pState.hintIdx, p.hints.length - 1)];
    if (pState.mistakes >= 2) {
      setFeedback('bad', `아쉬워요, 정답 수가 아닙니다. 힌트: ${hint}`);
      pState.hintIdx = Math.min(pState.hintIdx + 1, p.hints.length - 1);
    } else {
      setFeedback('bad', '아쉬워요, 그 수는 이 퍼즐의 정답이 아닙니다. 다시 시도해 보세요.');
    }
    return;
  }

  pState.busy = true;
  const played = puzzleBoard.apply(mv);
  pState.step += 1;

  if (pState.step >= pState.line.length) {
    pState.busy = false;
    onSolved();
    return;
  }

  setFeedback('', '좋아요! 흑의 응수를 기다리는 중…');
  await delay(520);
  const reply = pState.line[pState.step];
  puzzleBoard.apply({ from: reply.from, to: reply.to, promotion: reply.promotion });
  pState.step += 1;
  pState.busy = false;

  if (pState.step >= pState.line.length) {
    onSolved();
  } else {
    setFeedback('', '좋습니다. 마지막 수를 찾아보세요.');
  }
}

function onSolved() {
  const p = pState.puzzle;
  const first = !progress.puzzles[p.id];
  progress.puzzles[p.id] = true;
  saveProgress();
  updateCounts();
  pState.solved = true;
  puzzleBoard.setInteractive(false);
  setFeedback('good', first ? '정답입니다! 훌륭해요 🎉 — 해설을 확인해 보세요.' : '정답입니다!');
  showExplain(p, true);
  renderGrid();
}

function renderGrid() {
  gridEl.innerHTML = PUZZLES.map((p, i) => `
    <button class="puzzle-cell${progress.puzzles[p.id] ? ' solved' : ''}${i === pIdx ? ' current' : ''}" type="button" data-i="${i}">
      <b>${progress.puzzles[p.id] ? '✓' : i + 1}</b>
      <span>${p.theme}</span>
    </button>`).join('');
  gridEl.querySelectorAll('.puzzle-cell').forEach((b) => {
    b.addEventListener('click', () => loadPuzzle(Number(b.dataset.i)));
  });
}

document.getElementById('hintBtn').addEventListener('click', () => {
  if (!pState) return;
  const h = pState.puzzle.hints[pState.hintIdx];
  setFeedback('tip', `힌트 ${pState.hintIdx + 1}/${pState.puzzle.hints.length} — ${h}`);
  pState.hintIdx = Math.min(pState.hintIdx + 1, pState.puzzle.hints.length - 1);
});

document.getElementById('revealBtn').addEventListener('click', async () => {
  if (!pState || pState.solved || pState.revealed) return;
  pState.revealed = true;
  puzzleBoard.setInteractive(false);
  while (pState.step < pState.line.length) {
    const m = pState.line[pState.step];
    puzzleBoard.apply({ from: m.from, to: m.to, promotion: m.promotion });
    pState.step += 1;
    setFeedback('tip', `정답 수순 ${pState.step}/${pState.line.length}: ${m.san}`);
    await delay(650);
  }
  setFeedback('tip', '정답 수순을 모두 보여 드렸습니다. 해설을 읽고 다시 풀어 보세요.');
  showExplain(pState.puzzle, false);
});

document.getElementById('resetBtn').addEventListener('click', () => {
  const id = pState && pState.puzzle.id;
  const wasSolved = id && progress.puzzles[id];
  loadPuzzle(pIdx);
  if (wasSolved) setFeedback('', '다시 풀어 보세요. 정답 수를 찾으면 됩니다.');
});

document.getElementById('prevPuzzle').addEventListener('click', () => loadPuzzle(pIdx - 1));
document.getElementById('nextPuzzle').addEventListener('click', () => loadPuzzle(pIdx + 1));
document.getElementById('nextPuzzleBtn').addEventListener('click', () => loadPuzzle(pIdx + 1));

/* ────────────────────────── 실전 노하우 ────────────────────────── */
const lessonListEl = document.getElementById('lessonList');
const filterEl = document.getElementById('lessonFilter');
const GROUPS = ['전체', '오프닝', '미들게임', '엔드게임'];
let currentGroup = '전체';

function renderFilter() {
  filterEl.innerHTML = GROUPS.map((g) => `
    <button class="filter-chip${g === currentGroup ? ' active' : ''}" type="button" data-g="${g}">${g}</button>`).join('');
  filterEl.querySelectorAll('.filter-chip').forEach((b) => {
    b.addEventListener('click', () => { currentGroup = b.dataset.g; renderFilter(); renderLessons(); });
  });
}

function blockHtml(block) {
  if (block.type === 'p') return `<p>${block.text}</p>`;
  if (block.type === 'list') return `<ul>${block.items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
  if (block.type === 'num') return `<ol>${block.items.map(([t, d]) => `<li><b>${t}</b> — ${d}</li>`).join('')}</ol>`;
  return '';
}

function renderLessons() {
  const list = LESSONS.filter((l) => currentGroup === '전체' || l.group === currentGroup);
  lessonListEl.innerHTML = list.map((l) => `
    <article class="lesson-card${progress.lessons[l.id] ? ' read' : ''}" data-id="${l.id}">
      <div class="lesson-top">
        <span class="lesson-group">${l.group}</span>
        <h3 class="lesson-title">${l.title}</h3>
      </div>
      <p class="lesson-lead">${l.lead}</p>
      <div class="lesson-body">
        ${l.table ? `<table><thead><tr><th>기물</th><th>가치</th></tr></thead><tbody>${l.table.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>` : ''}
        ${l.body.map(blockHtml).join('')}
      </div>
      ${l.fen ? `<div class="board-wrap"><div class="board lesson-diagram" data-fen="${l.fen}"></div></div>` : ''}
      <div class="lesson-actions">
        <button class="read-btn" type="button" data-read="${l.id}">
          ${progress.lessons[l.id] ? '✓ 읽음' : '읽음으로 표시'}
        </button>
      </div>
    </article>`).join('');

  lessonListEl.querySelectorAll('.lesson-diagram').forEach((el) => {
    const b = new BoardView(el, {});
    b.setInteractive(false);
    b.setFen(el.dataset.fen);
  });

  lessonListEl.querySelectorAll('[data-read]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.read;
      const card = btn.closest('.lesson-card');
      if (progress.lessons[id]) {
        delete progress.lessons[id];
        card.classList.remove('read');
        btn.textContent = '읽음으로 표시';
      } else {
        progress.lessons[id] = true;
        card.classList.add('read');
        btn.textContent = '✓ 읽음';
      }
      saveProgress();
      updateCounts();
    });
  });
}

/* ────────────────────────── 시작 ────────────────────────── */
document.body.insertAdjacentHTML('afterbegin', GRADIENT_DEFS);
document.getElementById('logo').innerHTML = pieceSVG('n', 'w');

renderFilter();
renderLessons();
loadPuzzle(0);
updateCounts();
showView('rules');
