export interface QrPoint {
  x: number;
  y: number;
}

export interface QrPosition {
  topLeft: QrPoint;
  topRight: QrPoint;
  bottomRight: QrPoint;
  bottomLeft: QrPoint;
}

export interface QrCandidate {
  text: string;
  position: QrPosition;
}

/** A clearly dominant card must beat the runner-up by this factor to be chosen. */
export const CARD_DOMINANCE_RATIO = 1.35;

function polygonArea(points: QrPoint[]): number {
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) / 2;
}

function cardScore(candidate: QrCandidate, width: number, height: number): number {
  const { topLeft, topRight, bottomRight, bottomLeft } = candidate.position;
  const corners = [topLeft, topRight, bottomRight, bottomLeft];
  const area = polygonArea(corners);
  const cx = corners.reduce((total, point) => total + point.x, 0) / corners.length;
  const cy = corners.reduce((total, point) => total + point.y, 0) / corners.length;
  const maxDistance = Math.hypot(width, height) / 2;
  const distance = Math.hypot(cx - width / 2, cy - height / 2);
  const centered = maxDistance > 0 ? Math.max(0, 1 - distance / maxDistance) : 1;
  const areaFraction = width > 0 && height > 0 ? area / (width * height) : 0;
  return areaFraction * (0.4 + 0.6 * centered);
}

/**
 * Chooses the largest, most centered card in frame.
 * Returns null when several cards are too close to call, so a stray card
 * cannot accidentally replace the one the user is pointing at.
 */
export function selectQrCard(
  candidates: QrCandidate[],
  width: number,
  height: number,
): string | null {
  if (candidates.length === 0 || width <= 0 || height <= 0) return null;

  const bestByText = new Map<string, number>();
  for (const candidate of candidates) {
    if (!candidate.text) continue;
    const score = cardScore(candidate, width, height);
    if (score > (bestByText.get(candidate.text) ?? -1)) {
      bestByText.set(candidate.text, score);
    }
  }

  const ranked = [...bestByText.entries()].sort((a, b) => b[1] - a[1]);
  if (ranked.length === 0) return null;
  if (ranked.length === 1) return ranked[0][0];
  return ranked[0][1] >= ranked[1][1] * CARD_DOMINANCE_RATIO ? ranked[0][0] : null;
}
