// Synthesized sound with WebAudio: no audio files, every effect is an
// oscillator blip shaped by pitch and length. Created lazily on the first
// user gesture, as browsers require; M toggles mute.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx === null) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function blip(freq, seconds, type = 'square', volume = 0.05, slideTo = null) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t + seconds);
    gain.gain.setValueAtTime(volume, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + seconds + 0.02);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    paddle() { blip(220, 0.06, 'square', 0.04); },
    wall() { blip(180, 0.05, 'square', 0.03); },
    brick(hard) { blip(hard ? 340 : 520, 0.07, 'square', 0.05, hard ? 240 : 760); },
    power() { blip(523, 0.09, 'triangle', 0.06); setTimeout(() => blip(784, 0.12, 'triangle', 0.06), 60); },
    lose() { blip(320, 0.35, 'sawtooth', 0.05, 70); },
    wave() { blip(392, 0.1, 'triangle', 0.06); setTimeout(() => blip(587, 0.14, 'triangle', 0.06), 90); },
    over() { blip(262, 0.22, 'triangle', 0.06); setTimeout(() => blip(196, 0.4, 'triangle', 0.06), 200); },
  };
}
