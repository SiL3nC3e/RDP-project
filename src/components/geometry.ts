export const PLACE_R = 20;
export const TRANS_HW = 8;
export const TRANS_HH = 18;

export type Pt = { x: number; y: number };
export type NodeKind = 'place' | 'trans';

/** Border point from center toward direction (dx,dy). */
export function borderPoint(
  cx: number,
  cy: number,
  kind: NodeKind,
  dx: number,
  dy: number,
): Pt {
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  if (kind === 'place') {
    return { x: cx + ux * PLACE_R, y: cy + uy * PLACE_R };
  }
  // transition rect: expand along ray until hit edge
  const tx = ux === 0 ? Infinity : TRANS_HW / Math.abs(ux);
  const ty = uy === 0 ? Infinity : TRANS_HH / Math.abs(uy);
  const t = Math.min(tx, ty);
  return { x: cx + ux * t, y: cy + uy * t };
}

export type QuadGeom = {
  x1: number;
  y1: number;
  cx: number;
  cy: number;
  x2: number;
  y2: number;
  mx: number;
  my: number;
  midX: number;
  midY: number;
  perpX: number;
  perpY: number;
};

/** Quadratic arc geometry between two nodes. */
export function arcGeom(
  fx: number,
  fy: number,
  fromKind: NodeKind,
  tx: number,
  ty: number,
  toKind: NodeKind,
  curve: number,
): QuadGeom {
  const dx = tx - fx;
  const dy = ty - fy;
  const len = Math.hypot(dx, dy) || 1;
  const perpX = -dy / len;
  const perpY = dx / len;
  const midX = (fx + tx) / 2;
  const midY = (fy + ty) / 2;
  const cx = midX + perpX * curve;
  const cy = midY + perpY * curve;

  const start = borderPoint(fx, fy, fromKind, cx - fx, cy - fy);
  const end = borderPoint(tx, ty, toKind, cx - tx, cy - ty);

  // B(0.5) for quadratic
  const mx = 0.25 * start.x + 0.5 * cx + 0.25 * end.x;
  const my = 0.25 * start.y + 0.5 * cy + 0.25 * end.y;

  return {
    x1: start.x,
    y1: start.y,
    cx,
    cy,
    x2: end.x,
    y2: end.y,
    mx,
    my,
    midX,
    midY,
    perpX,
    perpY,
  };
}
