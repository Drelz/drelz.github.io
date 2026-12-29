# MusicBuddy TODOs

- [x] **Lock down settings once started**: all settings must be chosen before "Start" and cannot be changed while the app is running (camera front/back, grace duration, grace mode, language, etc.).
- [x] **Configurable grace timer before start**:
  - Default: 30 seconds (make the duration configurable in setup).
  - **Beginning mode**: new songs can be queued only after the first 30 seconds of the current song.
  - **End mode**: new songs can be queued only during the last 30 seconds of the current song.
- [x] **Queue behavior**:
  - Only 1 song queued at a time.
  - If another card is scanned while the queue is full, replace the queued song with the new one (currently scans are ignored when the queue is full — change to replace).
  - Never overtake the currently playing song; the queued song plays after the current one ends.
- [x] **No Play now / Stop buttons after a card is scanned**: detected card starts a 5-second countdown (when nothing is currently playing), then plays automatically. Scanning a different card within those 5 seconds switches to that card and restarts the 5-second countdown. (Buttons are already removed — verified across all states.)
- [x] **Clear scan feedback**:
  - Briefly glows the screen (1 second) when a song/card is scanned.
  - Clearly shows when a song has been added or replaced in the queue.
- [x] **Camera block during grace timer**: when no songs can currently be scanned/queued (grace window closed, or queue replacement rules disallow it), disables scanning and shows a stop/block sign so it is obvious scanning is not active.
