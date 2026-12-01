import { applyMove, basicLessons, boardSquares, initialPosition, legalMoves, lessons, offset, pieces, specialLessons, startLesson } from './chess.mjs';
import { createModelViewer } from './models.mjs';

const byId = id => document.getElementById(id);
const board = byId('board');
const lessonPicker = byId('lesson-picker');
const galleryPicker = byId('gallery-picker');
const dialog = byId('promotion-dialog');
const storageKey = 'first-move-chess.completed';

function readProgress() {
  try {
    const stored = JSON.parse(localStorage.getItem(storageKey) || '[]');
    return new Set(Array.isArray(stored) ? stored.filter(id => Object.hasOwn(lessons, id)) : []);
  } catch {
    return new Set();
  }
}

const completed = readProgress();
let currentLesson = 'n';
let modelType = 'n';
let state;
let practiceSquare;
let selected;
let lastMove;
let pendingPromotion;
let exerciseComplete;
let pawnAdvanced;
let showHints = true;
let tabSquare = 'd4';
let highlightedMoves = [];
let drag;
let dragGhost;
let dropEndedAt = -Infinity;

function pieceBadge(piece) {
  const span = document.createElement('span');
  span.className = `board-piece${piece[0] === 'w' ? ' our-piece' : ''}`;
  span.setAttribute('aria-hidden', 'true');
  span.textContent = pieces[piece[1]].glyph;
  return span;
}

function createSquare(square, index, interactive) {
  const element = document.createElement(interactive ? 'button' : 'span');
  const dark = (Math.floor(index / 8) + index % 8) % 2 !== 0;
  element.className = dark ? 'square is-dark' : 'square';
  if (!interactive) return element;
  element.type = 'button';
  element.dataset.square = square;
  for (const [enabled, label, coordClass] of [[square[0] === 'a', square[1], 'rank'], [square[1] === '1', square[0], 'file']]) {
    if (!enabled) continue;
    const coordinate = document.createElement('span');
    coordinate.className = `coord ${coordClass}`;
    coordinate.textContent = label;
    coordinate.setAttribute('aria-hidden', 'true');
    element.append(coordinate);
  }
  return element;
}

const squares = new Map(boardSquares.map((square, index) => [square, createSquare(square, index, true)]));
board.append(...squares.values());
const setupBoard = byId('setup-board');
setupBoard.append(...boardSquares.map((square, index) => {
  const element = createSquare(square, index, false);
  if (initialPosition[square]) element.append(pieceBadge(initialPosition[square]));
  element.setAttribute('aria-hidden', 'true');
  return element;
}));

function renderBoard() {
  highlightedMoves = selected ? legalMoves(state, selected) : [];
  const targets = new Map(showHints ? highlightedMoves.map(move => [move.to, move]) : []);
  for (const [square, button] of squares) {
    const piece = state.board[square];
    const currentBadge = button.querySelector('.board-piece');
    if (button.dataset.piece !== (piece ?? '')) {
      currentBadge?.remove();
      if (piece) button.append(pieceBadge(piece));
      button.dataset.piece = piece ?? '';
    }
    const target = targets.get(square);
    const isSelected = selected === square;
    button.classList.toggle('is-practice', square === practiceSquare);
    button.classList.toggle('is-selected', isSelected);
    button.classList.toggle('is-last', lastMove?.includes(square) ?? false);
    button.classList.toggle('is-target', !!target && !target.capture);
    button.classList.toggle('is-capture', !!target?.capture);
    button.tabIndex = square === tabSquare ? 0 : -1;
    const name = piece ? `${piece[0] === 'w' ? '백' : '흑'} ${pieces[piece[1]].name}` : '빈칸';
    const hint = target ? target.capture ? ', 잡을 수 있음' : ', 이동 가능' : '';
    button.setAttribute('aria-label', `${square}, ${name}${isSelected ? ', 선택됨' : ''}${hint}`);
  }
}

function setStatus(message, tone = '') {
  const status = byId('board-status');
  status.className = `board-status ${tone}`;
  status.textContent = message;
}

function optionButton(id, label, glyph, group) {
  const button = document.createElement('button');
  const symbol = document.createElement('span');
  symbol.className = 'glyph';
  symbol.setAttribute('aria-hidden', 'true');
  symbol.textContent = glyph;
  button.type = 'button';
  button.className = 'piece-option';
  button.dataset[group] = id;
  button.append(symbol, label);
  return button;
}

function markOptions(container, key, active) {
  for (const button of container.children) {
    const id = button.dataset[key];
    const done = key === 'lesson' && completed.has(id);
    button.setAttribute('aria-pressed', String(id === active));
    button.classList.toggle('done', done);
    button.setAttribute('aria-label', `${button.textContent.slice(pieces[lessons[id].piece].glyph.length)}${done ? ', 연습 완료' : ''}`);
  }
}

function renderProgress() {
  markOptions(lessonPicker, 'lesson', currentLesson);
  byId('progress').textContent = `${completed.size} / ${Object.keys(lessons).length} 연습 완료`;
}

function getMode() {
  return specialLessons.includes(currentLesson) ? 'special' : 'basic';
}

function loadLesson(id) {
  currentLesson = id;
  const lesson = lessons[id];
  const piece = pieces[lesson.piece];
  state = startLesson(id);
  practiceSquare = lesson.start;
  selected = practiceSquare;
  tabSquare = practiceSquare;
  lastMove = null;
  exerciseComplete = false;
  pawnAdvanced = false;
  pendingPromotion = null;
  renderBoard();
  const mode = getMode();
  for (const button of document.querySelectorAll('[data-mode]')) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
  if (lessonPicker.dataset.modeShown !== mode) {
    lessonPicker.dataset.modeShown = mode;
    lessonPicker.classList.toggle('special', mode === 'special');
    const options = mode === 'special' ? specialLessons : basicLessons;
    lessonPicker.replaceChildren(...options.map(key => {
      const entry = lessons[key];
      const entryPiece = pieces[entry.piece];
      return optionButton(key, entry.name ?? entryPiece.name, entryPiece.glyph, 'lesson');
    }));
  }
  byId('lesson-title').textContent = lesson.name ?? piece.name;
  byId('lesson-en').textContent = (lesson.en ?? piece.en).toUpperCase();
  byId('lesson-glyph').textContent = piece.glyph;
  byId('lesson-description').textContent = lesson.description;
  byId('lesson-goal').textContent = lesson.goal;
  setStatus(`선택된 기물 · ${piece.name} (${practiceSquare})`);
  renderProgress();
}

function selectPracticePiece() {
  selected = practiceSquare;
  renderBoard();
  setStatus(`선택된 기물 · ${pieces[state.board[selected][1]].name} (${selected})`);
}

function finishMove(from, move, promotion) {
  const captured = move.capture ? state.board[move.capture] : null;
  state = applyMove(state, from, move, promotion);
  lastMove = [from, move.to];
  [selected, practiceSquare, tabSquare] = [move.to, move.to, move.to];
  renderBoard();
  if (currentLesson === 'p' && from === 'e2' && move.to === 'e4') pawnAdvanced = true;
  const goalReached = move.to === lessons[currentLesson].target && (currentLesson !== 'p' || (pawnAdvanced && captured === 'bp'));
  if (goalReached && !exerciseComplete) {
    exerciseComplete = true;
    completed.add(currentLesson);
    try { localStorage.setItem(storageKey, JSON.stringify([...completed])); } catch { /* Keep session progress. */ }
    renderProgress();
    const result = captured ? '검은 기물을 잡았어요.' : move.special === 'castle' ? '킹과 룩이 함께 움직였어요.' : promotion ? `새 기물 · ${pieces[promotion].name}` : '킹이 안전한 칸으로 움직였어요.';
    setStatus(`목표 달성! ${result}`, 'success');
    return;
  }
  if (currentLesson === 'p' && from === 'e2' && move.to === 'e4') {
    setStatus('두 칸 전진했어요. 이제 d5의 검은 폰을 잡아 보세요.');
  } else if (captured && !exerciseComplete) {
    setStatus(`${move.to}의 기물을 잡았어요. 처음부터 버튼으로 목표에 다시 도전할 수 있어요.`);
  } else {
    setStatus(`${from}에서 ${move.to}까지 이동했어요.`);
  }
}

function trySquare(square) {
  if (square === practiceSquare) {
    selectPracticePiece();
    return;
  }
  const move = highlightedMoves.find(candidate => candidate.to === square);
  if (!move) {
    setStatus(`${square}에는 갈 수 없어요. 이동 표시나 기물 설명을 확인해 보세요.`, 'error');
    return;
  }
  if (move.promotion) {
    pendingPromotion = { from: selected, move };
    dialog.returnValue = '';
    dialog.showModal();
    return;
  }
  finishMove(selected, move);
}

byId('promotion-options').append(...['q', 'r', 'b', 'n'].map(id => {
  const button = optionButton(id, pieces[id].name, pieces[id].glyph, 'promotion');
  button.type = 'submit';
  button.value = id;
  return button;
}));
dialog.addEventListener('close', () => {
  if (pendingPromotion && ['q', 'r', 'b', 'n'].includes(dialog.returnValue)) {
    finishMove(pendingPromotion.from, pendingPromotion.move, dialog.returnValue);
  }
  pendingPromotion = null;
  squares.get(tabSquare).focus({ preventScroll: true });
});

function squareFrom(target) {
  return target?.closest('[data-square]')?.dataset.square;
}

board.addEventListener('click', event => {
  if (event.detail && performance.now() - dropEndedAt < 100) return;
  const square = squareFrom(event.target);
  if (square) {
    trySquare(square);
    if (!dialog.open) squares.get(tabSquare).focus({ preventScroll: true });
  }
});

board.addEventListener('keydown', event => {
  const steps = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  const step = steps[event.key];
  if (!step) return;
  event.preventDefault();
  const next = offset(squareFrom(event.target), ...step);
  if (!next) return;
  squares.get(tabSquare).tabIndex = -1;
  tabSquare = next;
  const button = squares.get(next);
  button.tabIndex = 0;
  button.focus({ preventScroll: true });
});

board.addEventListener('pointerdown', event => {
  if (!event.isPrimary || event.button !== 0) return;
  dropEndedAt = -Infinity;
  const square = squareFrom(event.target);
  if (square === practiceSquare) drag = { id: event.pointerId, square, x: event.clientX, y: event.clientY };
});

board.addEventListener('pointermove', event => {
  if (drag?.id !== event.pointerId) return;
  if (!dragGhost) {
    if (Math.hypot(event.clientX - drag.x, event.clientY - drag.y) < 7) return;
    board.setPointerCapture(event.pointerId);
    dragGhost = document.createElement('div');
    dragGhost.className = 'drag-ghost';
    dragGhost.append(pieceBadge(state.board[drag.square]));
    document.body.append(dragGhost);
    squares.get(drag.square).classList.add('is-dragging');
    selectPracticePiece();
  }
  dragGhost.style.left = `${event.clientX}px`;
  dragGhost.style.top = `${event.clientY}px`;
});

function endDrag(event) {
  if (drag?.id !== event.pointerId) return;
  if (dragGhost) {
    dragGhost.remove();
    dragGhost = null;
    squares.get(drag.square).classList.remove('is-dragging');
    dropEndedAt = performance.now();
    if (event.type === 'pointerup') {
      const destination = squareFrom(document.elementFromPoint(event.clientX, event.clientY));
      if (destination) trySquare(destination);
    }
  }
  drag = null;
}

window.addEventListener('pointerup', endDrag);
window.addEventListener('pointercancel', endDrag);
board.addEventListener('lostpointercapture', endDrag);

for (const button of document.querySelectorAll('[data-mode]')) {
  button.addEventListener('click', () => {
    const mode = button.dataset.mode;
    if (mode === getMode()) return;
    loadLesson(mode === 'basic' ? basicLessons[0] : specialLessons[0]);
  });
}
lessonPicker.addEventListener('click', event => {
  const id = event.target.closest('[data-lesson]')?.dataset.lesson;
  if (id && id !== currentLesson) loadLesson(id);
});
byId('reset-board').addEventListener('click', () => loadLesson(currentLesson));
byId('toggle-hints').addEventListener('click', event => {
  showHints = !showHints;
  event.currentTarget.setAttribute('aria-pressed', String(showHints));
  event.currentTarget.textContent = showHints ? '표시 끄기' : '표시 켜기';
  renderBoard();
});
byId('next-lesson').addEventListener('click', () => {
  const ids = [...basicLessons, ...specialLessons];
  loadLesson(ids[(ids.indexOf(currentLesson) + 1) % ids.length]);
});
for (const link of document.querySelectorAll('[data-open-lesson]')) {
  link.addEventListener('click', () => loadLesson(link.dataset.openLesson));
}

const viewer = createModelViewer(byId('model'));
galleryPicker.append(...basicLessons.map(id => optionButton(id, pieces[id].name, pieces[id].glyph, 'model')));

function selectModel(type) {
  modelType = type;
  const piece = pieces[type];
  markOptions(galleryPicker, 'model', type);
  byId('model-title').textContent = piece.name;
  byId('model-en').textContent = piece.en.toUpperCase();
  byId('model-description').textContent = piece.shape;
  byId('model').setAttribute('aria-label', `${piece.name} 3D 모델`);
  viewer.setPiece(type);
}

galleryPicker.addEventListener('click', event => {
  const type = event.target.closest('[data-model]')?.dataset.model;
  if (type && type !== modelType) selectModel(type);
});
const colorButtons = document.querySelectorAll('[data-model-color]');
for (const button of colorButtons) {
  button.addEventListener('click', () => {
    for (const other of colorButtons) other.setAttribute('aria-pressed', String(button === other));
    viewer.setColor(button.dataset.modelColor);
  });
}
for (const button of document.querySelectorAll('[data-model-action]')) {
  button.addEventListener('click', () => viewer.action(button.dataset.modelAction));
}

loadLesson(currentLesson);
selectModel(modelType);
