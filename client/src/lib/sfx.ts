// Âm thanh nhỏ tạo bằng WebAudio (không cần file âm thanh)
const KEY = 'nao-ca-vang:muted';
let ctx: AudioContext | null = null;
let muted = (() => {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
})();

export const isMuted = () => muted;
export function setMuted(v: boolean) {
  muted = v;
  try {
    localStorage.setItem(KEY, v ? '1' : '0');
  } catch {
    /* bỏ qua */
  }
}

/** Mở khóa âm thanh trên điện thoại (gọi trong sự kiện chạm) */
export function unlockAudio() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    /* trình duyệt không hỗ trợ */
  }
}

function tone(freq: number, dur: number, type: OscillatorType = 'sine', delay = 0, vol = 0.08) {
  if (muted) return;
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    const t = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  } catch {
    /* trình duyệt không hỗ trợ */
  }
}

export const sfx = {
  question: () => { tone(440, 0.08, 'triangle'); tone(660, 0.12, 'triangle', 0.09); },
  lock: () => tone(520, 0.08, 'square', 0, 0.04),
  correct: () => [523, 659, 784].forEach((f, i) => tone(f, 0.14, 'triangle', i * 0.08)),
  wrong: () => { tone(300, 0.15, 'sawtooth', 0, 0.05); tone(200, 0.3, 'sawtooth', 0.15, 0.05); },
  tick: () => tone(1000, 0.04, 'square', 0, 0.025),
  pop: () => tone(900, 0.05, 'sine', 0, 0.04),
  count: () => tone(600, 0.1, 'triangle'),
  win: () => [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, 0.18, 'triangle', i * 0.11)),
};
