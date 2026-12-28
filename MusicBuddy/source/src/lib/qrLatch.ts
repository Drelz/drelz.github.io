export const QR_ABSENCE_CLEAR_MS = 700;

export interface QrPresence {
  text: string;
  lastSeenAt: number;
}

export interface QrPresenceUpdate {
  presence: QrPresence | null;
  detected: string | null;
}

/** Edge-triggered QR latch: one detection per continuous appearance of a code. */
export function updateQrPresence(
  current: QrPresence | null,
  text: string | null,
  now: number,
): QrPresenceUpdate {
  if (text !== null) {
    if (current && current.text === text) {
      return { presence: { text, lastSeenAt: now }, detected: null };
    }
    return { presence: { text, lastSeenAt: now }, detected: text };
  }
  if (current && now - current.lastSeenAt >= QR_ABSENCE_CLEAR_MS) {
    return { presence: null, detected: null };
  }
  return { presence: current, detected: null };
}
