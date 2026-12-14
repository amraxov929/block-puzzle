export class Board {
  constructor(size) {
    this.size = size;
    this.grid = Array.from({ length: size }, () => Array(size).fill(null));
  }

  isInside(row, col) {
    return row >= 0 && row < this.size && col >= 0 && col < this.size;
  }

  canPlace(cells, row, col) {
    return cells.every(([dr, dc]) => {
      const r = row + dr;
      const c = col + dc;
      return this.isInside(r, c) && !this.grid[r][c];
    });
  }

  place(cells, row, col, color) {
    cells.forEach(([dr, dc]) => {
      this.grid[row + dr][col + dc] = color;
    });
  }

  findFullLines() {
    const rows = [];
    const cols = [];
    for (let r = 0; r < this.size; r++) {
      if (this.grid[r].every((cell) => cell)) rows.push(r);
    }
    for (let c = 0; c < this.size; c++) {
      if (this.grid.every((row) => row[c])) cols.push(c);
    }
    return { rows, cols };
  }

  clearLines(rows, cols) {
    rows.forEach((r) => this.grid[r].fill(null));
    cols.forEach((c) => {
      for (let r = 0; r < this.size; r++) this.grid[r][c] = null;
    });
  }

  canPlaceAnywhere(cells) {
    for (let r = 0; r < this.size; r++) {
      for (let c = 0; c < this.size; c++) {
        if (this.canPlace(cells, r, c)) return true;
      }
    }
    return false;
  }

  clone() {
    const copy = new Board(this.size);
    copy.grid = this.grid.map((row) => row.slice());
    return copy;
  }
}
