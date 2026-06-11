# pitch

A browser extension that adds a real DJ-deck pitch fader to YouTube and YouTube Music.

YouTube's speed menu **time-stretches** — tempo changes but pitch stays locked, which is
why sped-up songs feel rushed. A DJ deck **resamples** — speed and pitch move together,
like spinning a record faster. This extension flips YouTube's own player into resampling
mode (`preservesPitch = false`) and drives `playbackRate` with fine resolution, so it
sounds exactly like a deck. Nothing is downloaded — it just controls the player.

## Install

1. Open `chrome://extensions`
2. Enable **Developer mode** (top right)
3. Click **Load unpacked** and select this folder
4. Open any YouTube video — the fader panel appears on the right

Works in Chrome, Edge, Brave, and Arc. Firefox: `about:debugging` → This Firefox →
Load Temporary Add-on → pick `manifest.json`.

## Usage

- **Fader** — down = faster, up = slower (deck convention). Snaps to 0 near the
  middle; double-click to zero.
- **±8 / ±16 / ±50** — pitch range, like a CDJ. ±8 gives the finest steps (0.05%).
- **KEYLOCK** — keep the original key while changing speed (the YouTube-style sound).
  Off by default = vinyl mode.
- **BPM** — type the track's BPM to see the effective BPM at the current pitch.
- **ON/OFF** — bypass back to stock YouTube. **–** collapses the panel into a pill.
- Drag the panel by its header; position and settings are remembered.

## Notes

- While ON, the extension holds its rate and overrides YouTube's native speed menu.
- Ads play at normal speed; your pitch resumes when the track returns.
- The panel is hidden in fullscreen — use theater mode.
