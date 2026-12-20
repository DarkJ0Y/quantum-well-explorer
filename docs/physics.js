export const gridSize = 60;
const kineticEV = 0.03809982; // hbar² / (2mₑ), in eV nm²

// Cyclic Jacobi rotations diagonalize the real symmetric Hamiltonian.
function eigenpairs(diagonal, neighbor) {
  const n = diagonal.length;
  const matrix = diagonal.map((value, i) => {
    const row = new Float64Array(n);
    row[i] = value;
    if (i > 0) row[i - 1] = neighbor;
    if (i + 1 < n) row[i + 1] = neighbor;
    return row;
  });
  const vectors = diagonal.map((_, i) => {
    const row = new Float64Array(n);
    row[i] = 1;
    return row;
  });
  const tolerance = 1e-11 * Math.max(1, Math.abs(neighbor));
  for (let sweep = 0; sweep < 45; sweep++) {
    let largest = 0;
    for (let p = 0; p < n - 1; p++) {
      for (let q = p + 1; q < n; q++) {
        const off = matrix[p][q];
        largest = Math.max(largest, Math.abs(off));
        if (Math.abs(off) < tolerance) continue;
        const tau = (matrix[q][q] - matrix[p][p]) / (2 * off);
        const t = (tau < 0 ? -1 : 1) / (Math.abs(tau) + Math.hypot(1, tau));
        const c = 1 / Math.hypot(1, t);
        const s = t * c;
        matrix[p][p] -= t * off;
        matrix[q][q] += t * off;
        matrix[p][q] = matrix[q][p] = 0;
        for (let k = 0; k < n; k++) {
          if (k !== p && k !== q) {
            const kp = matrix[k][p];
            const kq = matrix[k][q];
            matrix[k][p] = matrix[p][k] = c * kp - s * kq;
            matrix[k][q] = matrix[q][k] = s * kp + c * kq;
          }
          const vp = vectors[k][p];
          const vq = vectors[k][q];
          vectors[k][p] = c * vp - s * vq;
          vectors[k][q] = s * vp + c * vq;
        }
      }
    }
    if (largest < tolerance) {
      return matrix.map((row, i) => ({ energy: row[i], i }))
        .sort((a, b) => a.energy - b.energy)
        .slice(0, 5)
        .map(({ energy, i }) => ({ energy, wave: vectors.map(row => row[i]) }));
    }
  }
  throw new Error('The Hamiltonian eigensolver did not converge.');
}

export function solveWell({ width, bias, barrier }) {
  const extent = width * (Number.isFinite(barrier) ? 1.8 : 1);
  const spacing = extent / (gridSize + 1);
  const x = Array.from({ length: gridSize }, (_, i) => (i + 1) * spacing - extent / 2);
  const base = x.map(position => Math.abs(position) <= width / 2 ? 0 : barrier);
  const tilted = base.map((value, i) =>
    value + bias * Math.max(-0.5, Math.min(0.5, x[i] / width)));
  const hopping = kineticEV / spacing ** 2;
  function solve(profile) {
    return eigenpairs(profile.map(value => value + 2 * hopping), -hopping)
      .map(({ energy, wave }) => ({ energy, wave: wave.map(value => value / Math.sqrt(spacing)) }));
  }
  const transverse = solve(base);
  return { x, extent, spacing, profiles: [tilted, base], axes: [bias === 0 ? transverse : solve(tilted), transverse] };
}
