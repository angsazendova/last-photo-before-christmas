const notes = [
  72, 76, 79, 76, 69, 72, 76, 72, 65, 69, 72, 76, 67, 71, 74, 79,
  76, 72, 79, 84, 76, 69, 72, null, 77, 72, 69, 72, 74, 71, 67, null,
];

export function createAudio() {
  let context, master, noise, musicTimer, beat = 0;
  let muted = false;
  const freq = note => 440 * 2 ** ((note - 69) / 12);

  function tone(hz, at, duration, volume, end = hz, type = 'sine') {
    const oscillator = context.createOscillator(), amp = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(hz, at);
    oscillator.frequency.exponentialRampToValueAtTime(end, at + duration);
    amp.gain.setValueAtTime(.0001, at);
    amp.gain.exponentialRampToValueAtTime(volume, at + .014);
    amp.gain.exponentialRampToValueAtTime(.0001, at + duration);
    oscillator.connect(amp).connect(master);
    oscillator.start(at);
    oscillator.stop(at + duration + .012);
  }

  function crunch(at, duration, volume, cutoff) {
    const source = context.createBufferSource(), amp = context.createGain(), filter = context.createBiquadFilter();
    source.buffer = noise;
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(cutoff, at);
    amp.gain.setValueAtTime(volume, at);
    amp.gain.exponentialRampToValueAtTime(.0001, at + duration);
    source.connect(filter).connect(amp).connect(master);
    source.start(at);
    source.stop(at + duration + .01);
  }

  function noteStep() {
    if (context.state !== 'running') return;
    const n = notes[beat % notes.length], time = context.currentTime + .022;
    if (n) {
      tone(freq(n), time, .86, .047);
      tone(freq(n + 12), time, .32, .012);
    }
    if (beat % 4 === 0) tone(freq([48,45,41,43][(beat / 4) % 4]), time, 1.28, .039);
    beat++;
  }

  function start() {
    if (!context) {
      if (!window.AudioContext) return;
      context = new AudioContext();
      master = context.createGain();
      master.gain.value = muted ? 0 : .52;
      master.connect(context.destination);
      noise = context.createBuffer(1, Math.ceil(context.sampleRate * .24), context.sampleRate);
      const samples = noise.getChannelData(0);
      for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
      musicTimer = window.setInterval(noteStep, 375);
    }
    if (context.state === 'suspended') context.resume().catch(() => {});
  }

  function sound(kind, value) {
    if (!context || context.state !== 'running') return;
    const t = context.currentTime + .009;
    if (kind === 'bell') {
      [76, 81, 88].forEach((n, i) => tone(freq(n), t + i * .075, .66, .12 / (i + 1)));
    } else if (kind === 'shutter') {
      crunch(t, .089, .39, 2800);
      crunch(t + .072, .041, .29, 3900);
      tone(270, t, .08, .19, 145, 'triangle');
      tone(2450, t + .025, .31, .065, 640);
    } else if (kind === 'footstep') {
      crunch(t, .125, .30, 770);
      crunch(t + .03, .10, .16, 1650);
      tone(103, t, .11, .11, 57);
    } else if (kind === 'timer') {
      tone(value <= 3 ? 1318 : 950, t, .10, .092);
    } else if (kind === 'swell') {
      [48,55,60,64,67,72,76,79,84].forEach((n, i) => {
        const start = t + i * .116;
        tone(freq(n), start, 1.75, i < 5 ? .092 : .052);
        if (i > 2) tone(freq(n + 12), start, .48, .022);
      });
    }
  }

  function setMuted(value) {
    muted = value;
    if (master) master.gain.setTargetAtTime(muted ? 0 : .52, context.currentTime, .05);
  }

  window.addEventListener('pagehide', () => {
    if (musicTimer) window.clearInterval(musicTimer);
    musicTimer = undefined;
    if (context?.state === 'running') context.suspend().catch(() => {});
  });
  window.addEventListener('pageshow', () => {
    if (context && !musicTimer) {
      musicTimer = window.setInterval(noteStep, 375);
      start();
    }
  });
  return {start, sound, setMuted};
}
