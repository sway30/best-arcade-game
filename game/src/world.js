'use strict';

const TAU = Math.PI * 2;
const RAIL = 119;
const CORE = 24;
const CHARGE_MAX = 4;
const PHASES = [
  { color: '#80ffd4', light: '#d8ffef', name: 'MINT' },
  { color: '#ff8875', light: '#ffdbbd', name: 'CORAL' },
];

function angleDelta(target, origin) {
  return Math.atan2(Math.sin(target - origin), Math.cos(target - origin));
}

class Relay {
  constructor() {
    this.time = 0;
    this.wave = 0;
    this.score = 0;
    this.lives = 3;
    this.caught = 0;
    this.chain = 0;
    this.longest = 0;
    this.charge = 0;
    this.angle = -Math.PI / 2;
    this.phase = 0;
    this.signals = [];
    this.bursts = [];
    this.pulse = 0;
    this.impact = 0;
    this.notice = '';
    this.noticeUntil = 0;
    this.waveAt = .62;
    this.randomSeed = 1365987;
  }

  random() {
    this.randomSeed = (Math.imul(this.randomSeed, 1664525) + 1013904223) >>> 0;
    return this.randomSeed / 4294967296;
  }

  inform(message, duration = 1.6) {
    this.notice = message;
    this.noticeUntil = this.time + duration;
  }

  nextWave() {
    this.wave++;
    this.total = Math.min(9 + (this.wave - 1) * 2, 25);
    this.sent = 0;
    this.nextSignal = this.time + .27;
    this.waveAt = Infinity;
    this.speed = Math.min(84 + (this.wave - 1) * 13, 203);
    this.interval = Math.max(.43, 1.19 - (this.wave - 1) * .105);
    if (this.wave > 1 && this.wave % 3 === 0 && this.lives < 3) {
      this.lives++;
      this.inform('INTEGRITY RESTORED · WAVE ' + this.wave, 2);
    } else {
      this.inform('WAVE ' + String(this.wave).padStart(2, '0'), 1.35);
    }
    sound.wave();
  }

  spawn() {
    const index = this.sent++;
    const phase = this.wave === 1 && index < 3 ? 0 : (this.random() > .48 ? 1 : 0);
    const pattern = Math.floor(index / 3);
    const turn = this.wave >= 3 && index % 3 === 1 ? (pattern % 2 ? -.004 : .004) : 0;
    const angle = this.wave === 1 && index === 0
      ? -Math.PI / 2
      : -Math.PI / 2 + pattern * 2.38 + (index % 3) * (this.wave > 2 ? 1.05 : .65)
        + (this.random() - .5) * .62 + (this.wave - 1) * .77;
    this.signals.push({ angle, phase, radius: 267, speed: this.speed, turn, tested: false });
    // Later waves alternate short salvos with a gap to reposition.
    const beat = index % 6;
    const salvo = this.wave >= 3 && (beat === 2 || beat === 3);
    const spacing = salvo ? .42 : index % 3 === 1 ? 1.18 : 1;
    this.nextSignal = this.time + this.interval * spacing;
  }

  flip() {
    this.phase = 1 - this.phase;
    sound.flip(this.phase);
  }

  burst(signal, points, style = 'catch') {
    const size = style === 'hit' ? 32 : 21;
    this.bursts.push({
      x: Math.cos(signal.angle) * signal.radius,
      y: Math.sin(signal.angle) * signal.radius,
      phase: signal.phase,
      start: this.time,
      points,
      style,
      rays: Array.from({ length: size }, (_, index) => ({
        angle: signal.angle + index * 2.39996,
        speed: 25 + (index * 43 % 107),
        size: 1 + (index * 11 % 7) * .4,
      })),
    });
  }

  catch(signal, offset) {
    this.caught++;
    this.chain++;
    this.longest = Math.max(this.longest, this.chain);
    this.charge = Math.min(CHARGE_MAX, this.charge + 1);
    const multiplier = Math.min(5, 1 + Math.floor(this.chain / 3));
    const centered = offset < .065;
    const points = (centered ? 160 : 100) * multiplier;
    this.score += points;
    this.burst(signal, '+' + points, centered ? 'center' : 'catch');
    sound.catch(this.chain);
  }

  discharge() {
    if (this.charge < CHARGE_MAX || !this.signals.length) return;
    this.charge = 0;
    this.pulse = .65;
    const count = this.signals.length;
    for (const signal of this.signals) this.burst(signal, '+50', 'pulse');
    this.score += 50 * count;
    this.signals = [];
    this.inform('DISCHARGE · ' + count + (count === 1 ? ' SIGNAL CLEARED' : ' SIGNALS CLEARED'));
    sound.discharge();
  }

  step(dt, steering, target) {
    this.time += dt;
    this.pulse = Math.max(0, this.pulse - dt);
    this.impact = Math.max(0, this.impact - dt);
    this.bursts = this.bursts.filter(burst => this.time - burst.start < .88);
    if (steering) {
      this.angle += steering * 5.65 * dt;
    } else if (target !== null) {
      this.angle += angleDelta(target, this.angle);
    }

    if (this.time >= this.waveAt) this.nextWave();
    if (this.wave && this.sent < this.total && this.time >= this.nextSignal) this.spawn();

    this.signals = this.signals.filter(signal => {
      signal.radius -= signal.speed * dt;
      signal.angle += signal.turn * signal.speed * dt;
      if (!signal.tested && signal.radius <= RAIL + 6) {
        const offset = Math.abs(angleDelta(signal.angle, this.angle));
        if (offset <= .32 && signal.phase === this.phase) {
          this.catch(signal, offset);
          return false;
        }
        if (signal.radius < RAIL - 6) {
          signal.tested = true;
          signal.reason = offset <= .32 ? 'PHASE MISMATCH' : 'SHIELD OUT OF POSITION';
        }
      }
      if (signal.radius > CORE) return true;
      this.lives = Math.max(0, this.lives - 1);
      this.chain = 0;
      this.impact = .55;
      this.burst(signal, '', 'hit');
      this.inform(signal.reason + ' · BEACON HIT', 1.8);
      sound.hit();
      return false;
    });

    if (this.wave && this.sent === this.total && !this.signals.length && this.waveAt === Infinity) {
      this.waveAt = this.time + 1.4;
      if (this.lives > 0) this.inform('WAVE CLEAR', 1.4);
    }
  }
}
