// Voz y alarma cuando se acaba el tiempo.
// iPhone solo deja sonar después de un toque: el primer toque en la
// app "despierta" el audio.
let ctx = null;

export function prepararAviso() {
  document.addEventListener('pointerdown', despertar, { passive: true });
}

function despertar() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') ctx.resume();
  } catch {
    ctx = null; // sin audio: queda la voz
  }
}

function pitido(cuando, frecuencia) {
  const osc = ctx.createOscillator();
  const vol = ctx.createGain();
  osc.frequency.value = frecuencia;
  vol.gain.setValueAtTime(0.0001, cuando);
  vol.gain.exponentialRampToValueAtTime(0.4, cuando + 0.02);
  vol.gain.exponentialRampToValueAtTime(0.0001, cuando + 0.35);
  osc.connect(vol).connect(ctx.destination);
  osc.start(cuando);
  osc.stop(cuando + 0.4);
}

export function alarma(nombre) {
  if (ctx && ctx.state === 'running') {
    const t = ctx.currentTime;
    [0, 0.45, 0.9].forEach((d) => pitido(t + d, 880));
  }
  if ('speechSynthesis' in window) {
    const voz = new SpeechSynthesisUtterance(`Se acabó el tiempo de ${nombre}`);
    voz.lang = 'es-MX';
    setTimeout(() => speechSynthesis.speak(voz), 1300);
  }
}
