export type TetrisPieceKey = 'I' | 'O' | 'T' | 'S' | 'Z' | 'J' | 'L';
export type TetrisBoardCell = { color: string; eyeColor: string } | null;
export type TetrisBoard = TetrisBoardCell[][];

const PIECE_SHAPES: Record<TetrisPieceKey, number[][]> = {
  I: [[0, 0, 0, 0], [1, 1, 1, 1], [0, 0, 0, 0], [0, 0, 0, 0]],
  O: [[1, 1], [1, 1]],
  T: [[0, 1, 0], [1, 1, 1], [0, 0, 0]],
  S: [[0, 1, 1], [1, 1, 0], [0, 0, 0]],
  Z: [[1, 1, 0], [0, 1, 1], [0, 0, 0]],
  J: [[1, 0, 0], [1, 1, 1], [0, 0, 0]],
  L: [[0, 0, 1], [1, 1, 1], [0, 0, 0]],
};

export interface TetrisBotMove {
  x: number;
  matrix: number[][];
  rotations: number;
}

function rotate(matrix: number[][]): number[][] {
  const size = matrix.length;
  return Array.from({ length: size }, (_, row) =>
    Array.from({ length: size }, (_, col) => matrix[size - 1 - col][row])
  );
}

function collides(board: TetrisBoard, matrix: number[][], x: number, y: number, cols: number, rows: number): boolean {
  for (let row = 0; row < matrix.length; row++) {
    for (let col = 0; col < matrix[row].length; col++) {
      if (!matrix[row][col]) continue;
      const gx = x + col;
      const gy = y + row;
      if (gx < 0 || gx >= cols || gy >= rows) return true;
      if (gy >= 0 && board[gy][gx]) return true;
    }
  }
  return false;
}

export function chooseTetrisBotMove(board: TetrisBoard, key: TetrisPieceKey, cols = 10, rows = 20): TetrisBotMove | null {
  let matrix = PIECE_SHAPES[key].map((row) => [...row]);
  let best: { move: TetrisBotMove; cost: number } | null = null;
  const seen = new Set<string>();

  for (let rotations = 0; rotations < 4; rotations++) {
    const signature = matrix.map((row) => row.join('')).join('/');
    if (seen.has(signature)) break;
    seen.add(signature);
    const matrixWidth = matrix[0].length;

    for (let x = -matrixWidth + 1; x < cols; x++) {
      let y = -2;
      if (collides(board, matrix, x, y, cols, rows)) continue;
      while (!collides(board, matrix, x, y + 1, cols, rows)) y++;
      if (y < 0) continue;

      const simulated = board.map((line) => line.slice());
      for (let row = 0; row < matrix.length; row++) {
        for (let col = 0; col < matrix[row].length; col++) {
          if (matrix[row][col]) simulated[y + row][x + col] = { color: '#a78bfa', eyeColor: '#1e1b4b' };
        }
      }
      let cleared = 0;
      for (let row = rows - 1; row >= 0; row--) {
        if (simulated[row].every(Boolean)) {
          simulated.splice(row, 1);
          simulated.unshift(Array(cols).fill(null));
          cleared++;
          row++;
        }
      }

      const heights = Array(cols).fill(0) as number[];
      let holes = 0;
      let aggregateHeight = 0;
      for (let col = 0; col < cols; col++) {
        let found = false;
        for (let row = 0; row < rows; row++) {
          if (simulated[row][col]) {
            if (!found) {
              heights[col] = rows - row;
              aggregateHeight += heights[col];
              found = true;
            }
          } else if (found) {
            holes++;
          }
        }
      }
      let bumpiness = 0;
      for (let col = 0; col < cols - 1; col++) bumpiness += Math.abs(heights[col] - heights[col + 1]);
      const maxHeight = Math.max(...heights);
      const cost = aggregateHeight * 0.48 + holes * 0.82 + bumpiness * 0.24 + maxHeight * 0.18 - cleared * 1.15;
      if (!best || cost < best.cost) {
        best = { move: { x, matrix: matrix.map((row) => [...row]), rotations }, cost };
      }
    }
    matrix = rotate(matrix);
  }

  return best?.move ?? null;
}
