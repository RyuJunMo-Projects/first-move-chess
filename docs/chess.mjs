export const files = 'abcdefgh';
export const ranks = '12345678';
export const boardSquares = [...ranks].reverse().flatMap(rank => [...files].map(file => file + rank));

export const pieces = {
  n: { name: '나이트', en: 'Knight', glyph: '♞', shape: '앞으로 구부린 말의 머리와 목으로 알아볼 수 있어요. 옆으로 돌려 보면 귀와 갈기, 길게 나온 주둥이가 잘 보여요.' },
  p: { name: '폰', en: 'Pawn', glyph: '♟', shape: '기물 중 가장 작고 윗부분이 둥글어요. 시작할 때 각 진영에 여덟 개씩 있어요.' },
  r: { name: '룩', en: 'Rook', glyph: '♜', shape: '성탑처럼 생겼어요. 위에서 내려다보면 벽처럼 솟아오른 돌기와 돌기 사이의 빈틈이 보여요.' },
  b: { name: '비숍', en: 'Bishop', glyph: '♝', shape: '위로 갈수록 좁아지는 모자와 꼭대기의 작은 구슬이 특징이에요. 옆에서 보면 모자를 비스듬히 가르는 홈이 보여요.' },
  q: { name: '퀸', en: 'Queen', glyph: '♛', shape: '위로 뻗은 왕관과 꼭대기의 둥근 장식으로 구분해요. 회전시켜 보면 왕관 장식이 둘레를 따라 나 있어요.' },
  k: { name: '킹', en: 'King', glyph: '♚', shape: '꼭대기의 십자가를 찾아보세요. 퀸과 몸통이 비슷하지만 십자가는 킹에서만 볼 수 있어요.' },
};

export const lessons = {
  n: { piece: 'n', start: 'd4', target: 'e6', board: {d4: 'wn', e6: 'bp', c4: 'wp'}, description: '한쪽으로 두 칸, 그 방향과 직각으로 한 칸 가요. L자 모양으로 움직이고, 중간에 다른 기물이 있어도 뛰어넘을 수 있어요.', goal: 'd4의 나이트를 e6으로 옮겨 검은 폰을 잡아 보세요.' },
  p: { piece: 'p', start: 'e2', target: 'd5', board: {e2: 'wp', d5: 'bp'}, description: '바로 앞 빈칸으로 한 칸 가요. 시작 줄에서는 앞의 두 칸이 모두 비어 있으면 두 칸 갈 수 있어요. 상대 기물은 앞쪽 대각선 한 칸에 있을 때 잡아요.', goal: 'e2의 폰을 e4로 두 칸 전진시킨 뒤, d5의 검은 폰을 잡아 보세요.' },
  r: { piece: 'r', start: 'd4', target: 'd7', board: {d4: 'wr', d7: 'bp', b4: 'wp'}, description: '가로 또는 세로로 원하는 만큼 갈 수 있어요. 같은 편 기물 앞에서 멈추고, 상대 기물은 그 칸에 도착해 잡을 수 있어요.', goal: 'd4의 룩을 d7으로 옮겨 검은 폰을 잡아 보세요.' },
  b: { piece: 'b', start: 'd4', target: 'g7', board: {d4: 'wb', g7: 'bp', b6: 'wp'}, description: '대각선으로 원하는 만큼 가요. 시작 칸과 같은 색에만 머물고, 중간에 있는 기물을 뛰어넘을 수 없어요.', goal: 'd4의 비숍을 g7로 옮겨 검은 폰을 잡아 보세요.' },
  q: { piece: 'q', start: 'd4', target: 'g1', board: {d4: 'wq', g1: 'bp', d6: 'wp'}, description: '가로, 세로, 대각선으로 원하는 만큼 갈 수 있어요. 한 수에는 한 방향으로만 움직이고, 다른 기물을 뛰어넘을 수 없어요.', goal: 'd4의 퀸을 g1로 옮겨 검은 폰을 잡아 보세요.' },
  k: { piece: 'k', start: 'e4', target: 'f4', board: {e4: 'wk', f6: 'bp', h8: 'bk'}, description: '어느 방향으로든 한 칸 갈 수 있어요. 상대 기물이 공격하는 칸은 피해야 해요. 검은 폰이 e5와 g5를 공격하고 있어요.', goal: 'e4의 킹을 안전한 f4로 옮겨 보세요.' },
  castle: { piece: 'k', name: '캐슬링', en: 'Castling', start: 'e1', target: 'g1', board: {e1: 'wk', a1: 'wr', h1: 'wr', e8: 'bk'}, rights: 'KQ', description: '아직 움직이지 않은 킹과 룩 사이가 비어 있으면 캐슬링을 할 수 있어요. 킹이 공격받고 있거나, 지나는 칸이나 도착할 칸이 공격받으면 할 수 없어요.', goal: 'e1의 킹을 g1로 옮겨 보세요. h1의 룩도 함께 움직여요.' },
  enpassant: { piece: 'p', name: '앙파상', en: 'En passant', start: 'e5', target: 'd6', board: {e5: 'wp', d5: 'bp'}, enPassant: 'd6', description: '흑 폰이 방금 d7에서 d5로 두 칸 왔어요. 바로 다음 수에 백 폰이 d6으로 가면, 옆에 선 흑 폰을 잡을 수 있어요.', goal: 'e5의 폰을 d6으로 옮겨 d5의 검은 폰을 잡아 보세요.' },
  promotion: { piece: 'p', name: '프로모션', en: 'Promotion', start: 'c7', target: 'c8', board: {c7: 'wp'}, description: '폰이 반대편 끝줄에 닿는 순간 퀸, 룩, 비숍, 나이트 중 하나로 바뀌어요. 전에 잡힌 기물이 없어도 고를 수 있어요.', goal: 'c7의 폰을 c8로 옮긴 뒤 바꿀 기물을 고르세요.' },
};

export const basicLessons = Object.keys(pieces);
export const specialLessons = ['castle', 'enpassant', 'promotion'];
export const initialPosition = Object.fromEntries([...files].flatMap((file, index) => {
  const type = 'rnbqkbnr'[index];
  return [[file + '8', 'b' + type], [file + '7', 'bp'], [file + '2', 'wp'], [file + '1', 'w' + type]];
}));

export function startLesson(id) {
  const lesson = lessons[id];
  const board = { ...lesson.board };
  if (!Object.values(board).includes('wk')) board.a1 = 'wk';
  if (!Object.values(board).includes('bk')) board.h8 = 'bk';
  return { board, rights: lesson.rights ?? '', enPassant: lesson.enPassant ?? null };
}

const straight = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const diagonal = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const adjacent = [...straight, ...diagonal];
const knight = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const directions = { n: knight, r: straight, b: diagonal, q: adjacent, k: adjacent };

export function offset(square, dx, dy) {
  if (!square) return null;
  const file = files[files.indexOf(square[0]) + dx];
  const rank = ranks[ranks.indexOf(square[1]) + dy];
  return file && rank ? file + rank : null;
}

function paths(board, from, type) {
  const limit = type === 'k' || type === 'n' ? 1 : 7;
  return directions[type].flatMap(([dx, dy]) => {
    const destinations = [];
    for (let distance = 1; distance <= limit; distance++) {
      const to = offset(from, dx * distance, dy * distance);
      if (!to) break;
      destinations.push(to);
      if (board[to]) break;
    }
    return destinations;
  });
}

export function attacked(board, square, by) {
  if (!square) return false;
  return Object.entries(board).some(([from, piece]) => {
    if (piece[0] !== by) return false;
    if (piece[1] !== 'p') return paths(board, from, piece[1]).includes(square);
    const advance = by === 'w' ? 1 : -1;
    return offset(from, -1, advance) === square || offset(from, 1, advance) === square;
  });
}

function pawnMoves(state, from, color, opponent) {
  const { board, enPassant } = state;
  const dy = color === 'w' ? 1 : -1;
  const startRank = color === 'w' ? '2' : '7';
  const lastRank = color === 'w' ? '8' : '1';
  const one = offset(from, 0, dy);
  const two = offset(from, 0, dy * 2);
  const moves = [];
  if (one && !board[one]) {
    moves.push({ to: one });
    if (from[1] === startRank && !board[two]) moves.push({ to: two, double: one });
  }
  for (const dx of [-1, 1]) {
    const to = offset(from, dx, dy);
    if (!to) continue;
    const neighbor = offset(from, dx, 0);
    if (board[to]?.[0] === opponent && board[to]?.[1] !== 'k') moves.push({ to, capture: to });
    if (to === enPassant && !board[to] && board[neighbor] === opponent + 'p') moves.push({ to, capture: neighbor, special: 'enpassant' });
  }
  return moves.map(move => ({ ...move, promotion: move.to[1] === lastRank }));
}

function castleMoves(state, from, color, opponent) {
  const { board, rights } = state;
  const home = color === 'w' ? '1' : '8';
  if (from !== 'e' + home || attacked(board, from, opponent)) return [];
  const options = [
    { right: 'K', rookFile: 'h', through: 'f', end: 'g', empty: 'fg' },
    { right: 'Q', rookFile: 'a', through: 'd', end: 'c', empty: 'dcb' },
  ];
  return options.flatMap(({right, rookFile, through, end, empty}) => {
    const rookFrom = rookFile + home;
    const rookTo = through + home;
    if (!rights.includes(color === 'w' ? right : right.toLowerCase()) || board[rookFrom] !== color + 'r') return [];
    if ([...empty].some(file => board[file + home])) return [];
    const transit = { ...board, [rookTo]: color + 'k' };
    delete transit[from];
    if (attacked(transit, rookTo, opponent)) return [];
    return [{ to: end + home, rookFrom, rookTo, special: 'castle' }];
  });
}

export function applyMove(state, from, move, promotion = 'q') {
  const board = { ...state.board };
  const piece = board[from];
  delete board[from];
  if (move.capture) delete board[move.capture];
  board[move.to] = move.promotion ? piece[0] + promotion : piece;
  if (move.rookFrom) {
    board[move.rookTo] = board[move.rookFrom];
    delete board[move.rookFrom];
  }
  const homes = { a1: 'Q', h1: 'K', a8: 'q', h8: 'k' };
  let { rights } = state;
  if (piece === 'wk') rights = rights.replace(/[KQ]/g, '');
  if (piece === 'bk') rights = rights.replace(/[kq]/g, '');
  if (homes[from]) rights = rights.replace(homes[from], '');
  if (homes[move.capture]) rights = rights.replace(homes[move.capture], '');
  return { board, rights, enPassant: move.double ?? null };
}

export function legalMoves(state, from) {
  const piece = state.board[from];
  if (!piece) return [];
  const [color, type] = piece;
  const opponent = color === 'w' ? 'b' : 'w';
  const moves = type === 'p' ? pawnMoves(state, from, color, opponent) : paths(state.board, from, type)
    .filter(to => state.board[to]?.[0] !== color && state.board[to]?.[1] !== 'k')
    .map(to => ({ to, capture: state.board[to] ? to : null }));
  if (type === 'k') moves.push(...castleMoves(state, from, color, opponent));
  return moves.filter(move => {
    const { board } = applyMove(state, from, move);
    const king = Object.keys(board).find(square => board[square] === color + 'k');
    return !attacked(board, king, opponent);
  });
}
