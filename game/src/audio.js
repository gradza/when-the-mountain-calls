// Sound, synthesised: a slow mountain drone, a pentatonic pluck melody and
// a breath of wind noise — all WebAudio, no files. Music starts on the
// first user gesture (browsers require it) and follows the run's mood.
const NOTES = [220.0, 261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33];
// A wandering mountain melody, in scale degrees, with rests (null).
const MELODY = [
  0, null, 2, null, 4, 3, 2, null,
  5, null, 4, 2, 1, null, 0, null,
  2, null, 4, 5, 4, 2, 1, null,
  0, null, null, null, 2, null, 1, null,
];

export function createAudio() {
  let context = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let step = 0;
  let timer = null;
  let wind = null;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
      musicGain = context.createGain();
      musicGain.gain.value = 0.16;
      musicGain.connect(master);
      startWind();
      return true;
    } catch {
      return false;
    }
  }

  function startWind() {
    const length = context.sampleRate * 2;
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.0;
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 320;
    wind = context.createGain();
    wind.gain.value = 0.05;
    source.connect(filter);
    filter.connect(wind);
    wind.connect(master);
    source.start();
  }

  function pluck(freq, when, duration, volume) {
    const osc = context.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = freq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(volume, when + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, when + duration);
    osc.connect(gain);
    gain.connect(musicGain);
    osc.start(when);
    osc.stop(when + duration + 0.05);
  }

  function drone(freq, when, duration, volume) {
    const osc = context.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = freq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(volume, when + 0.4);
    gain.gain.linearRampToValueAtTime(0.0001, when + duration);
    osc.connect(gain);
    gain.connect(musicGain);
    osc.start(when);
    osc.stop(when + duration + 0.05);
  }

  function tick() {
    if (!context || muted) return;
    const now = context.currentTime;
    const degree = MELODY[step % MELODY.length];
    if (degree !== null) pluck(NOTES[degree], now, 0.9, 0.5);
    if (step % 16 === 0) drone(110, now, 3.8, 0.5);
    if (step % 16 === 8) drone(164.81, now, 3.8, 0.3);
    step += 1;
  }

  function startMusic() {
    if (!ensure()) return;
    if (context.state === 'suspended') context.resume();
    if (timer !== null) return;
    timer = window.setInterval(tick, 300);
  }

  function blip(freq, duration, type, volume) {
    if (!ensure() || muted) return;
    const now = context.currentTime;
    const osc = context.createOscillator();
    osc.type = type;
    osc.frequency.value = freq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    startMusic,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() {
      return muted;
    },
    hit() {
      blip(90, 0.18, 'sawtooth', 0.35);
      blip(55, 0.25, 'square', 0.2);
    },
    pickup() {
      blip(660, 0.12, 'sine', 0.3);
      window.setTimeout(() => blip(880, 0.18, 'sine', 0.3), 90);
    },
    foeDown() {
      blip(392, 0.15, 'triangle', 0.3);
      window.setTimeout(() => blip(262, 0.25, 'triangle', 0.3), 110);
    },
    quest() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        window.setTimeout(() => blip(f, 0.5, 'sine', 0.3), i * 140);
      });
    },
    death() {
      blip(110, 1.2, 'sine', 0.4);
      window.setTimeout(() => blip(82.4, 1.6, 'sine', 0.35), 200);
    },
    win() {
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        window.setTimeout(() => blip(f, 0.6, 'triangle', 0.3), i * 160);
      });
    },
    step() {
      blip(180, 0.05, 'sine', 0.08);
    },
  };
}
