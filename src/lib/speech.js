let active = null;

export function cleanForSpeech(t) {
  return t
    .replace(/```[\s\S]*?```/g, " code block. ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/`([^`]*)`/g, "$1")
    .replace(/[#*_>~|-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function getVoices() {
  return new Promise((resolve) => {
    const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
    if (!synth) return resolve([]);
    const v = synth.getVoices();
    if (v.length) return resolve(v);
    synth.onvoiceschanged = () => resolve(synth.getVoices());
    setTimeout(() => resolve(synth.getVoices()), 1200);
  });
}

export function stopSpeaking() {
  const a = active;
  active = null;
  if (typeof window !== "undefined") window.speechSynthesis?.cancel();
  a?.onCancel?.();
}

export function speak(text, { voiceName, rate = 1, onEnd, onCancel } = {}) {
  const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
  if (!synth) {
    onEnd?.();
    return;
  }

  stopSpeaking();

  const clean = cleanForSpeech(text);
  if (!clean) {
    onEnd?.();
    return;
  }

  const me = { onCancel };
  active = me;

  // split into chunks so long replies don't get cut off by the browser
  const parts = clean.match(/[^.!?\n]+[.!?]*\s*/g) || [clean];
  const chunks = [];
  let cur = "";
  for (const p of parts) {
    if ((cur + p).length > 200 && cur) {
      chunks.push(cur);
      cur = p;
    } else cur += p;
  }
  if (cur) chunks.push(cur);

  const voice = synth.getVoices().find((v) => v.name === voiceName);

  chunks.forEach((c, i) => {
    const u = new SpeechSynthesisUtterance(c);
    if (voice) {
      u.voice = voice;
      u.lang = voice.lang;
    }
    u.rate = rate;
    if (i === chunks.length - 1) {
      const done = () => {
        if (active === me) {
          active = null;
          onEnd?.();
        }
      };
      u.onend = done;
      u.onerror = done;
    }
    synth.speak(u);
  });
}