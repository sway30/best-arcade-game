'use strict';

const byId = id => document.getElementById(id);
const canvas = byId('arena');
const render = makeRenderer(canvas);
const keys = new Set();
const scoreText = score => String(score).padStart(6, '0');
const waveText = wave => String(Math.max(1, wave)).padStart(2, '0');
const panels = ['title', 'playing', 'paused', 'over'];
const cells = Array.from(byId('cells').children);
const pauseShortcut = byId('pause').querySelector('kbd');
const muteShortcut = byId('mute').querySelector('kbd');
let mode = 'title';
let world = new Relay();
let pointer = null;
let best = 0;

try {
  best = Number(localStorage.getItem('phase-relay-best')) || 0;
} catch {
  // Some browsers disable storage for local files.
}
byId('title-best').textContent = best ? 'PERSONAL BEST  ' + scoreText(best) : '';

function setMode(next, focus) {
  mode = next;
  for (const panel of panels) byId(panel).hidden = panel !== mode;
  byId('pause').disabled = mode === 'title' || mode === 'over';
  byId('pause').firstChild.textContent = mode === 'paused' ? 'Resume ' : 'Pause ';
  if (focus) byId(focus).focus({ preventScroll: true });
}

function startRun() {
  sound.unlock();
  world = new Relay();
  pointer = null;
  keys.clear();
  document.activeElement.blur();
  setMode('playing');
  updateHud();
}

function pause() {
  if (mode === 'playing') {
    keys.clear();
    setMode('paused', 'resume');
  } else if (mode === 'paused') {
    document.activeElement.blur();
    setMode('playing');
  }
}

function endRun() {
  best = Math.max(best, world.score);
  try {
    localStorage.setItem('phase-relay-best', String(best));
  } catch {
    // The current session still keeps its record.
  }
  byId('final-score').textContent = scoreText(world.score);
  byId('final-wave').textContent = waveText(world.wave);
  byId('final-catches').textContent = world.caught;
  byId('final-chain').textContent = world.longest;
  byId('final-best').textContent = scoreText(best);
  sound.end();
  setMode('over', 'retry');
}

function mute() {
  sound.unlock();
  const muted = sound.mute();
  byId('mute').firstChild.textContent = muted ? 'Sound off ' : 'Sound on ';
  byId('mute').setAttribute('aria-pressed', String(muted));
}

function updateHud() {
  byId('score').textContent = scoreText(world.score);
  byId('wave').textContent = waveText(world.wave);
  byId('lives').textContent = '◆'.repeat(world.lives) + '◇'.repeat(3 - world.lives);
  byId('lives').setAttribute('aria-label', world.lives + ' lives');
  const multiplier = Math.min(5, 1 + Math.floor(world.chain / 3));
  byId('combo').textContent = world.chain ? world.chain + ' × ' + multiplier : '—';
  byId('chain-track').firstElementChild.style.width = Math.min(100, world.chain / 12 * 100) + '%';
  byId('chain-note').textContent = world.chain ? 'Centered catches pay a bonus.' : 'Catch signals in succession.';
  byId('charge').textContent = world.charge === CHARGE_MAX ? 'READY' : world.charge + ' / ' + CHARGE_MAX;
  for (const [index, cell] of cells.entries()) cell.classList.toggle('lit', index < world.charge);
  byId('charge-note').textContent = world.charge === CHARGE_MAX
    ? 'Space or right click to clear.'
    : 'Four catches charge a field clear.';
  const phase = PHASES[world.phase];
  byId('phase-label').textContent = 'SHIELD / ' + phase.name;
  byId('phase-label').style.color = phase.color;
  byId('status').textContent = world.time < world.noticeUntil ? world.notice : '';
  byId('wave-label').textContent = mode === 'title' ? 'STANDBY' : mode === 'over' ? 'OFFLINE'
    : world.wave ? world.sent + ' / ' + world.total + ' INBOUND' : 'LINKING';
}

function steer(event) {
  const rect = canvas.getBoundingClientRect();
  const dx = (event.clientX - rect.left) / rect.width * WIDTH - CX;
  const dy = (event.clientY - rect.top) / rect.height * HEIGHT - CY;
  if (Math.hypot(dx, dy) > 12) pointer = Math.atan2(dy, dx);
}

canvas.addEventListener('pointermove', event => {
  if (mode === 'playing') steer(event);
});
canvas.addEventListener('pointerdown', event => {
  if (mode !== 'playing') return;
  if (event.button === 0 || event.button === 2) {
    event.preventDefault();
    steer(event);
    if (event.button === 0) world.flip();
    else world.discharge();
  }
});
canvas.addEventListener('contextmenu', event => event.preventDefault());

byId('start').addEventListener('click', startRun);
byId('retry').addEventListener('click', startRun);
byId('pause-restart').addEventListener('click', startRun);
byId('resume').addEventListener('click', pause);
byId('pause').addEventListener('click', pause);
byId('mute').addEventListener('click', mute);
pauseShortcut.setAttribute('aria-hidden', 'true');
muteShortcut.setAttribute('aria-hidden', 'true');

const commands = new Set(['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD', 'KeyX', 'KeyP', 'Escape', 'KeyM', 'Space', 'KeyR']);

window.addEventListener('keydown', event => {
  const code = event.code;
  if (event.ctrlKey || event.altKey || event.metaKey) return;
  if ((code === 'Enter' || code === 'Space') && mode !== 'playing' && event.target instanceof HTMLButtonElement) return;
  if (commands.has(code) || code === 'Enter') event.preventDefault();
  keys.add(code);
  if (event.repeat) return;
  if (code === 'KeyM') mute();
  if (code === 'KeyP' || code === 'Escape') pause();
  if ((code === 'Enter' || code === 'Space') && (mode === 'title' || mode === 'over')) startRun();
  if (code === 'Enter' && mode === 'paused') pause();
  if (code === 'KeyR' && mode !== 'title') startRun();
  if (mode === 'playing' && code === 'KeyX') world.flip();
  if (mode === 'playing' && code === 'Space') world.discharge();
});
window.addEventListener('keyup', event => keys.delete(event.code));
window.addEventListener('blur', () => {
  keys.clear();
  if (mode === 'playing') pause();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && mode === 'playing') pause();
});

let previous = performance.now();
function frame(now) {
  const delta = Math.min(.05, Math.max(0, (now - previous) / 1000));
  previous = now;
  if (mode === 'playing') {
    const steering = Number(keys.has('ArrowRight') || keys.has('KeyD'))
      - Number(keys.has('ArrowLeft') || keys.has('KeyA'));
    if (steering) pointer = null;
    world.step(delta, steering, pointer);
    if (!world.lives) endRun();
    updateHud();
  }
  render(world, mode, now / 1000);
  requestAnimationFrame(frame);
}
updateHud();
requestAnimationFrame(frame);
