'use strict';

const sound = (() => {
  let context;
  let output;
  let muted = false;

  function unlock() {
    if (!window.AudioContext) return;
    if (!context) {
      context = new AudioContext();
      output = context.createGain();
      output.gain.value = muted ? 0 : .34;
      output.connect(context.destination);
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
  }

  function tone(from, to, duration, type, volume, delay = 0) {
    if (!context || muted || context.state !== 'running') return;
    const at = context.currentTime + delay;
    const voice = context.createOscillator();
    const envelope = context.createGain();
    voice.type = type;
    voice.frequency.setValueAtTime(from, at);
    voice.frequency.exponentialRampToValueAtTime(to, at + duration);
    envelope.gain.setValueAtTime(.001, at);
    envelope.gain.exponentialRampToValueAtTime(volume, at + .012);
    envelope.gain.exponentialRampToValueAtTime(.001, at + duration);
    voice.connect(envelope).connect(output);
    voice.start(at);
    voice.stop(at + duration);
  }

  return {
    unlock,
    mute() {
      muted = !muted;
      if (output) output.gain.setTargetAtTime(muted ? 0 : .34, context.currentTime, .015);
      return muted;
    },
    flip(phase) { tone(phase ? 340 : 510, phase ? 470 : 740, .07, 'triangle', .15); },
    catch(chain) {
      const scale = [0, 3, 7, 10, 12, 15, 19, 22];
      const root = 330 * 2 ** (scale[(chain - 1) % scale.length] / 12);
      tone(root, root * 1.01, .16, 'triangle', .35);
      tone(root * 2, root * 2.02, .11, 'sine', .22, .027);
    },
    discharge() {
      tone(165, 38, .5, 'sawtooth', .26);
      tone(190, 1300, .36, 'triangle', .35);
      tone(600, 100, .28, 'sine', .35, .1);
    },
    hit() {
      tone(130, 42, .32, 'triangle', .64);
      tone(86, 35, .21, 'sawtooth', .21);
    },
    wave() {
      [220, 330, 440].forEach((note, index) => tone(note, note, .24, 'triangle', .23, index * .07));
    },
    end() {
      [330, 262, 165].forEach((note, index) => tone(note, note * .92, .36, 'triangle', .27, index * .12));
    },
  };
})();
