(() => {
  if (window.__djPitchFader) return;
  window.__djPitchFader = true;

  const LS_KEY = 'dj-pitch-fader';

  const state = {
    on: true,
    pct: 0,        // fader position in percent, e.g. +3.2
    range: 8,      // ±8 / ±16 / ±50
    keylock: false, // false = vinyl mode (pitch follows speed), true = master tempo
    collapsed: false,
    bpm: null,
    pos: null,
  };

  try {
    const saved = JSON.parse(localStorage.getItem(LS_KEY) || '{}');
    for (const k of ['range', 'keylock', 'collapsed', 'bpm', 'pos']) {
      if (saved[k] !== undefined) state[k] = saved[k];
    }
  } catch {}

  const save = () => {
    try {
      localStorage.setItem(LS_KEY, JSON.stringify({
        range: state.range,
        keylock: state.keylock,
        collapsed: state.collapsed,
        bpm: state.bpm,
        pos: state.pos,
      }));
    } catch {}
  };

  const getVideo = () =>
    document.querySelector('video.html5-main-video') || document.querySelector('video');

  const targetRate = () => 1 + state.pct / 100;

  function apply() {
    if (!state.on) return;
    const v = getVideo();
    if (!v) return;
    // Let ads play at normal speed; resume our rate when content returns.
    const player = document.querySelector('.html5-video-player');
    const adShowing = !!(player && player.classList.contains('ad-showing'));
    const rate = adShowing ? 1 : targetRate();
    try {
      if (v.preservesPitch !== state.keylock) v.preservesPitch = state.keylock;
      if ('mozPreservesPitch' in v && v.mozPreservesPitch !== state.keylock) {
        v.mozPreservesPitch = state.keylock;
      }
    } catch {}
    if (Math.abs(v.playbackRate - rate) > 0.0005) {
      try { v.playbackRate = rate; } catch {}
    }
  }

  function release() {
    const v = getVideo();
    if (!v) return;
    try {
      v.preservesPitch = true;
      if ('mozPreservesPitch' in v) v.mozPreservesPitch = true;
      v.playbackRate = 1;
    } catch {}
  }

  // ---------- UI ----------

  const el = (tag, cls, text) => {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text !== undefined) n.textContent = text;
    return n;
  };

  const panel = el('div', 'djpf-panel');

  const header = el('div', 'djpf-header');
  const title = el('span', 'djpf-title', 'PITCH');
  const powerBtn = el('button', 'djpf-btn djpf-power', 'ON');
  powerBtn.title = 'Enable / bypass';
  const collapseBtn = el('button', 'djpf-btn', '–');
  collapseBtn.title = 'Collapse';
  header.append(title, powerBtn, collapseBtn);

  const pctOut = el('div', 'djpf-pct', '+0.00%');
  const stOut = el('div', 'djpf-st', '+0.00 st');

  const bpmRow = el('div', 'djpf-bpm-row');
  const bpmIn = el('input', 'djpf-bpm-in');
  bpmIn.type = 'number';
  bpmIn.placeholder = 'BPM';
  bpmIn.min = '1';
  if (state.bpm) bpmIn.value = state.bpm;
  const bpmOut = el('span', 'djpf-bpm-out', '');
  bpmRow.append(bpmIn, bpmOut);

  const faderWrap = el('div', 'djpf-fader-wrap');
  const ticks = el('div', 'djpf-ticks');
  for (let i = 0; i <= 16; i++) {
    ticks.append(el('div', 'djpf-tick' + (i === 8 ? ' djpf-tick-zero' : '')));
  }
  const fader = el('input', 'djpf-fader');
  fader.type = 'range';
  fader.title = 'Pitch fader — down is faster, like a deck. Double-click to zero.';
  faderWrap.append(ticks, fader);

  const rangeRow = el('div', 'djpf-range-row');
  const rangeBtns = [8, 16, 50].map((r) => {
    const b = el('button', 'djpf-btn djpf-range', '±' + r);
    b.addEventListener('click', () => setRange(r));
    rangeRow.append(b);
    return [r, b];
  });

  const bottomRow = el('div', 'djpf-bottom-row');
  const keyBtn = el('button', 'djpf-btn djpf-key', 'KEYLOCK');
  keyBtn.title = 'Master tempo: keep original key while changing speed (the YouTube-style sound)';
  const resetBtn = el('button', 'djpf-btn', 'RESET');
  bottomRow.append(keyBtn, resetBtn);

  panel.append(header, pctOut, stOut, bpmRow, faderWrap, rangeRow, bottomRow);

  const mini = el('button', 'djpf-mini', '+0.0%');
  mini.title = 'DJ Pitch Fader';

  document.documentElement.append(panel, mini);

  function applyPos() {
    if (state.pos) {
      panel.style.left = state.pos.x + 'px';
      panel.style.top = state.pos.y + 'px';
      panel.style.right = 'auto';
    }
  }

  let drag = null;
  header.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    const r = panel.getBoundingClientRect();
    drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    header.setPointerCapture(e.pointerId);
  });
  header.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const x = Math.min(Math.max(0, e.clientX - drag.dx), innerWidth - panel.offsetWidth);
    const y = Math.min(Math.max(0, e.clientY - drag.dy), innerHeight - panel.offsetHeight);
    state.pos = { x, y };
    applyPos();
  });
  header.addEventListener('pointerup', () => {
    drag = null;
    save();
  });

  function setRange(r) {
    state.range = r;
    state.pct = Math.min(Math.max(-r, state.pct), r);
    fader.min = String(-r);
    fader.max = String(r);
    fader.step = String(r <= 8 ? 0.05 : r <= 16 ? 0.1 : 0.25);
    fader.value = String(state.pct);
    for (const [val, b] of rangeBtns) b.classList.toggle('djpf-active', val === r);
    save();
    apply();
    render();
  }

  fader.addEventListener('input', () => {
    let v = parseFloat(fader.value);
    // Center detent: snap to 0 near the middle, like the click on a real fader.
    if (Math.abs(v) <= state.range * 0.02) {
      v = 0;
      fader.value = '0';
    }
    state.pct = v;
    apply();
    render();
  });
  fader.addEventListener('dblclick', () => {
    state.pct = 0;
    fader.value = '0';
    apply();
    render();
  });

  resetBtn.addEventListener('click', () => {
    state.pct = 0;
    fader.value = '0';
    apply();
    render();
  });

  keyBtn.addEventListener('click', () => {
    state.keylock = !state.keylock;
    save();
    apply();
    render();
  });

  powerBtn.addEventListener('click', () => {
    state.on = !state.on;
    if (state.on) apply();
    else release();
    render();
  });

  collapseBtn.addEventListener('click', () => {
    state.collapsed = true;
    save();
    render();
  });
  mini.addEventListener('click', () => {
    state.collapsed = false;
    save();
    render();
  });

  bpmIn.addEventListener('input', () => {
    const v = parseFloat(bpmIn.value);
    state.bpm = Number.isFinite(v) && v > 0 ? v : null;
    save();
    render();
  });

  function render() {
    pctOut.textContent = (state.pct >= 0 ? '+' : '') + state.pct.toFixed(2) + '%';
    const st = 12 * Math.log2(targetRate());
    stOut.textContent = (st >= 0 ? '+' : '') + st.toFixed(2) + ' st';
    bpmOut.textContent = state.bpm
      ? '→ ' + (state.bpm * targetRate()).toFixed(1)
      : '';
    keyBtn.classList.toggle('djpf-active', state.keylock);
    powerBtn.classList.toggle('djpf-off', !state.on);
    powerBtn.textContent = state.on ? 'ON' : 'OFF';
    panel.classList.toggle('djpf-disabled', !state.on);
    panel.style.display = state.collapsed ? 'none' : '';
    mini.style.display = state.collapsed ? 'block' : 'none';
    mini.textContent = (state.pct >= 0 ? '+' : '') + state.pct.toFixed(1) + '%';
  }

  // ---------- init & keep-alive ----------

  setRange(state.range);
  applyPos();
  render();

  // YouTube resets playbackRate on navigation / quality changes / its own speed
  // menu — capture-phase ratechange catches all of it and re-asserts the fader.
  document.addEventListener('ratechange', () => apply(), true);
  window.addEventListener('yt-navigate-finish', () => setTimeout(apply, 200));
  setInterval(apply, 800);
})();
