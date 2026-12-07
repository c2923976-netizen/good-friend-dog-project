// Good Friend Dog — background music for the Apple-style film, composed in code.
// Web Audio renders it offline into one AudioBuffer (no samples, no downloads, nothing to license).
// 120 BPM in C major: a beat is 0.5 s and a bar is 2 s, and the film's cuts sit on that grid.
//   bars 0–3   0–8 s   intro    felt piano, pad, a two-note "hello" chime, marimba from the dogs' meeting
//   bars 4–6   8–14 s  build    tag reveal: bass, shaker, snaps, clap roll and a riser into the drop
//   bars 7–21  14–44 s main     modes … puzzle: kick, claps, bass, piano stabs, marimba, the bell hook
//   bars 22–28 44–58 s tender   lost dog: drums out, piano and pad; hope at the stranger, a heartbeat at Lost Mode
//   bars 29–33 58–68 s lift     reunion and everyday: the full groove, biggest
//   bars 34–36 68–74 s end      one big C chord on the end card, the chime again, fade out
// window.composeBGM() → Promise<AudioBuffer>; window.bgmToWav(buffer) → Blob (16-bit WAV)
(function () {
  const SR = 48000, LEN = 74, BAR = 2;
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const n = (s) => { const m = /^([A-G])(#|b)?(\d)$/.exec(s); return 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0); };
  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

  const CHORDS = {
    C: { bass: "C2", piano: ["C4", "E4", "G4"], pad: ["C3", "G3", "E4"], arp: ["C4", "G4", "C5", "E5"], hook: ["E5", "G5", "C6", "G5"] },
    G: { bass: "G2", piano: ["B3", "D4", "G4"], pad: ["G2", "D3", "B3"], arp: ["G3", "D4", "G4", "B4"], hook: ["D5", "G5", "B5", "A5"] },
    Am: { bass: "A2", piano: ["C4", "E4", "A4"], pad: ["A2", "E3", "C4"], arp: ["A3", "E4", "A4", "C5"], hook: ["C5", "E5", "A5", "G5"] },
    F: { bass: "F2", piano: ["C4", "F4", "A4"], pad: ["F2", "C3", "A3"], arp: ["F3", "C4", "F4", "A4"], hook: ["C5", "F5", "A5", "G5"] },
  };
  // one chord per bar (37 bars = 74 s)
  const PROG = [
    "C", "G", "Am", "F",                                   // intro
    "C", "G", "F",                                         // build
    "C", "G", "Am", "F", "C", "G", "Am", "F",              // main 1
    "C", "G", "Am", "F", "C", "G", "F",                    // main 2 (last bar empties out)
    "Am", "F", "C", "G", "Am", "F", "G",                   // tender
    "C", "G", "Am", "F", "G",                              // lift
    "C", "C", "C",                                         // end
  ];
  const section = (b) => b <= 3 ? "intro" : b <= 6 ? "build" : b <= 14 ? "main1" : b <= 21 ? "main2" : b <= 28 ? "tender" : b <= 33 ? "lift" : "end";
  const HOOK_SLOTS = [0, 2, 5, 7];               // 8th-note slots of the bell hook (a syncopated "da . da . . da . da")
  const ARP = [0, 1, 2, 3, 2, 1, 2, 3];          // marimba pattern over the chord's arp notes
  const TENDER_TOP = ["E5", "C5", "G5", "D5", "E5", "A5", "B4"];

  window.composeBGM = async function () {
    const ctx = new OfflineAudioContext(2, SR * LEN, SR);

    // ---- mix: channels → bus → compressor → master; a reverb send on most channels ----
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.15;
    const master = ctx.createGain();
    comp.connect(master); master.connect(ctx.destination);
    master.gain.setValueAtTime(1, 0); master.gain.setValueAtTime(1, 71.5); master.gain.linearRampToValueAtTime(0, LEN);
    const bus = ctx.createGain(); bus.connect(comp);
    const verb = ctx.createConvolver(); verb.buffer = impulse(ctx, 2.8);
    const verbIn = ctx.createGain(); const verbOut = ctx.createGain(); verbOut.gain.value = 0.9;
    verbIn.connect(verb); verb.connect(verbOut); verbOut.connect(comp);
    function chan(gain, pan, send) {
      const g = ctx.createGain(); g.gain.value = gain;
      const p = ctx.createStereoPanner(); p.pan.value = pan;
      g.connect(p); p.connect(bus);
      if (send) { const s = ctx.createGain(); s.gain.value = send; p.connect(s); s.connect(verbIn); }
      return g;
    }
    const PIANO = chan(0.55, -0.05, 0.28), PAD = chan(0.1, 0, 0.45), MARIMBA = chan(0.22, -0.3, 0.25), BELL = chan(0.2, 0.3, 0.45);
    const BASS = chan(0.42, 0, 0), KICK = chan(0.85, 0, 0.03), CLAP = chan(0.32, 0.05, 0.3), SNAP = chan(0.25, -0.15, 0.35);
    const SHAKER = chan(0.1, 0.35, 0.05), HAT = chan(0.07, -0.25, 0.05), FX = chan(0.16, 0, 0.3);

    const NOISE = ctx.createBuffer(1, SR * 2, SR);
    { const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

    // ---- building blocks ----
    function tone(type, freq, t, attack, peak, tau, len, dest, detune) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; if (detune) o.detune.value = detune;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.setTargetAtTime(0, t + attack, tau);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + len);
    }
    function noise(t, len, filters, shape, dest) {
      const s = ctx.createBufferSource(); s.buffer = NOISE;
      let node = s; const made = [];
      filters.forEach(([type, f, q]) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; node.connect(b); node = b; made.push(b); });
      const g = ctx.createGain(); shape(g.gain, t); node.connect(g); g.connect(dest);
      s.start(t, Math.random() * 0.8); s.stop(t + len);
      return made;
    }
    // felt piano: a few sine partials (the high ones fade first) through a darkening low-pass
    function piano(t, note, vel, len = 3) {
      const m = n(note), f = hz(m);
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 0.3;
      lp.frequency.setValueAtTime(900 + 3200 * vel, t); lp.frequency.setTargetAtTime(Math.max(400, f * 2), t + 0.01, 0.5);
      lp.connect(PIANO);
      const decay = Math.max(0.6, 2.3 - (m - 48) * 0.035);
      [[1, 1, 1], [2, 0.4, 0.55], [3, 0.15, 0.35], [4, 0.07, 0.25]].forEach(([h, a, d], i) =>
        tone("sine", f * h, t, 0.004, vel * a, (decay * d) / 3, len, lp, i ? 3 : 0));
      tone("triangle", f, t, 0.003, vel * 0.22, decay / 5, len, lp, -4);
    }
    function pad(t, notes, len, vel, attack = 0.35) {
      notes.forEach((note) => {
        const f = hz(n(note));
        const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 1100; lp.Q.value = 0.4;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + attack);
        g.gain.setValueAtTime(vel, t + len); g.gain.linearRampToValueAtTime(0, t + len + 0.8);
        lp.connect(g); g.connect(PAD);
        [["sawtooth", -7, 0.33], ["sawtooth", 7, 0.33], ["sine", 0, 0.5]].forEach(([type, det, a]) => {
          const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = det;
          const og = ctx.createGain(); og.gain.value = a; o.connect(og); og.connect(lp);
          o.start(t); o.stop(t + len + 1);
        });
      });
    }
    function marimba(t, note, vel) {
      const f = hz(n(note));
      tone("sine", f, t, 0.002, vel, 0.16, 0.9, MARIMBA);
      tone("sine", f * 4, t, 0.001, vel * 0.18, 0.03, 0.2, MARIMBA);
      tone("triangle", f * 2, t, 0.002, vel * 0.12, 0.05, 0.3, MARIMBA);
    }
    function bell(t, note, vel) {
      const f = hz(n(note));
      [[1, 1, 0.5], [2.76, 0.4, 0.18], [5.4, 0.2, 0.08], [8.93, 0.08, 0.04]].forEach(([h, a, tau]) => tone("sine", f * h, t, 0.001, vel * a, tau, 2.5, BELL));
    }
    function bass(t, note, vel, len = 0.22) {
      const f = hz(n(note));
      const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 520; lp.connect(BASS);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vel, t + 0.006);
      g.gain.setTargetAtTime(vel * 0.55, t + 0.006, 0.08); g.gain.setTargetAtTime(0, t + len, 0.03);
      g.connect(lp);
      const o1 = ctx.createOscillator(); o1.type = "sine"; o1.frequency.value = f;
      const o2 = ctx.createOscillator(); o2.type = "triangle"; o2.frequency.value = f;
      const g2 = ctx.createGain(); g2.gain.value = 0.4;
      o1.connect(g); o2.connect(g2); g2.connect(g);
      o1.start(t); o2.start(t); o1.stop(t + len + 0.3); o2.stop(t + len + 0.3);
    }
    function kick(t, vel) {
      const o = ctx.createOscillator(); o.type = "sine";
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.11);
      const g = ctx.createGain(); g.gain.setValueAtTime(vel, t); g.gain.setTargetAtTime(0, t + 0.02, 0.1);
      o.connect(g); g.connect(KICK); o.start(t); o.stop(t + 0.6);
      noise(t, 0.02, [["highpass", 1500]], (p, t0) => { p.setValueAtTime(vel * 0.25, t0); p.setTargetAtTime(0, t0, 0.003); }, KICK);
    }
    function clap(t, vel) {
      noise(t, 0.45, [["highpass", 600], ["bandpass", 1300, 0.8]], (p, t0) => {
        p.setValueAtTime(0, t0);
        [0, 0.011, 0.022].forEach((d) => { p.setValueAtTime(vel, t0 + d); p.setTargetAtTime(0, t0 + d + 0.001, 0.004); });
        p.setValueAtTime(vel * 0.7, t0 + 0.032); p.setTargetAtTime(0, t0 + 0.033, 0.06);
      }, CLAP);
    }
    function snap(t, vel) {
      noise(t, 0.12, [["bandpass", 2600, 4]], (p, t0) => { p.setValueAtTime(vel, t0); p.setTargetAtTime(0, t0, 0.018); }, SNAP);
      tone("sine", 1800, t, 0.001, vel * 0.3, 0.01, 0.05, SNAP);
    }
    function shaker(t, vel) {
      noise(t, 0.12, [["highpass", 6500]], (p, t0) => { p.setValueAtTime(0, t0); p.linearRampToValueAtTime(vel, t0 + 0.012); p.setTargetAtTime(0, t0 + 0.012, 0.022); }, SHAKER);
    }
    function hat(t, vel) {
      noise(t, 0.3, [["highpass", 7500], ["peaking", 10000, 0.7]], (p, t0) => { p.setValueAtTime(vel, t0); p.setTargetAtTime(0, t0, 0.07); }, HAT);
    }
    function crash(t, vel, tau = 0.7) {
      noise(t, tau * 5, [["highpass", 3500]], (p, t0) => { p.setValueAtTime(vel, t0); p.setTargetAtTime(0, t0, tau); }, FX);
      noise(t, tau * 6, [["bandpass", 6000, 0.6]], (p, t0) => { p.setValueAtTime(vel * 0.5, t0); p.setTargetAtTime(0, t0, tau * 1.5); }, FX);
    }
    function swell(t0, t1, vel) { // reversed cymbal into a downbeat
      noise(t0, t1 - t0, [["highpass", 1500]], (p) => { p.setValueAtTime(0, t0); p.linearRampToValueAtTime(vel, t1 - 0.01); p.setValueAtTime(0, t1); }, FX);
    }
    function riser(t0, t1, vel) {
      const [bp] = noise(t0, t1 - t0, [["bandpass", 250, 1.5]], (p) => { p.setValueAtTime(0, t0); p.linearRampToValueAtTime(vel, t1 - 0.02); p.setValueAtTime(0, t1); }, FX);
      bp.frequency.setValueAtTime(250, t0); bp.frequency.exponentialRampToValueAtTime(6000, t1);
    }
    function downlifter(t0, t1, vel) {
      const [bp] = noise(t0, t1 - t0, [["bandpass", 5000, 1.2]], (p) => { p.setValueAtTime(vel, t0); p.linearRampToValueAtTime(0, t1); }, FX);
      bp.frequency.setValueAtTime(5000, t0); bp.frequency.exponentialRampToValueAtTime(200, t1);
    }
    function boom(t, vel) {
      const o = ctx.createOscillator(); o.type = "sine";
      o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(42, t + 1.2);
      const g = ctx.createGain(); g.gain.setValueAtTime(vel, t); g.gain.setTargetAtTime(0, t + 0.05, 0.7);
      o.connect(g); g.connect(KICK); o.start(t); o.stop(t + 4);
    }

    // ---- the score ----
    bell(0.25, "G5", 0.35); bell(0.5, "C6", 0.42); // "hel-lo"
    for (let b = 0; b < PROG.length; b++) {
      const T = b * BAR, c = CHORDS[PROG[b]], sec = section(b);
      const e8 = (i) => T + i * 0.25, e16 = (i) => T + i * 0.125;
      const phraseEnd = (b - 7) % 4 === 3;

      // pad under everything but the end (which has its own chord)
      if (sec !== "end") pad(T, c.pad, BAR + 0.05, { intro: 0.8, build: 0.9, main1: 0.7, main2: 0.7, tender: 1.2, lift: 0.8 }[sec], b === 0 ? 1.5 : 0.35);

      // piano
      if (sec === "intro") {
        c.piano.forEach((p) => piano(e8(0), p, 0.42)); piano(e8(0), c.bass.replace(/\d/, (d) => +d + 1), 0.3);
        c.piano.forEach((p) => piano(e8(4), p, 0.28));
      } else if (sec === "tender") {
        if (b === 28) { [0, 4].forEach((s) => c.piano.forEach((p) => piano(e8(s), p, 0.4))); }
        else {
          piano(e8(0), c.bass.replace(/\d/, (d) => +d + 1), 0.38);
          c.piano.forEach((p, i) => piano(e8(2 + i * 2), p, 0.32));
          piano(e8(0), TENDER_TOP[b - 22], 0.3);
        }
      } else if (b === 21) {
        c.piano.forEach((p) => piano(e8(0), p, 0.5)); piano(e8(0), c.bass.replace(/\d/, (d) => +d + 1), 0.4);
      } else if (sec !== "end") {
        [[0, 0.5], [3, 0.4], [6, 0.42]].forEach(([s, v]) => { if (b === 6 && s > 3) return; c.piano.forEach((p) => piano(e8(s), p, sec === "lift" ? v + 0.08 : v)); });
      }

      // marimba arpeggios
      const arpVel = { intro: 0.4, build: 0.5, main1: 0.5, main2: 0.5, tender: 0.3, lift: 0.55 }[sec];
      for (let s = 0; s < 8; s++) {
        const t = e8(s);
        if (sec === "end" || b === 21) continue;
        if (sec === "intro" && t < 3.0) continue;           // starts when the dogs meet
        if (b === 6 && s >= 6) continue;                     // the gap before the drop
        if (sec === "tender" && (t < 48.5 || b === 27)) continue; // hope comes in with the stranger
        marimba(t, c.arp[ARP[s]], b === 28 ? 0.4 : arpVel);
      }

      // bass
      if (sec === "build" || sec === "main1" || sec === "main2" || sec === "lift" || b === 28) {
        if (b === 21) bass(e8(0), c.bass, 0.6, 1.0);
        else for (let s = 0; s < 8; s++) {
          if (b === 6 && s >= 6) continue;
          const v = [1, 0.6, 0.8, 0.6, 0.95, 0.6, 0.8, 0.7][s] * (sec === "build" ? 0.6 : b === 28 ? 0.5 : sec === "lift" ? 0.8 : 0.75);
          bass(e8(s), s === 7 ? c.bass.replace(/\d/, (d) => +d + 1) : c.bass, v);
        }
      }
      if (b === 26) bass(53.0, c.bass, 0.5, 0.9);  // Lost Mode: a low, held root
      if (b === 27) bass(T, c.bass, 0.5, 1.8);

      // drums
      if (sec === "main1" || sec === "main2") {
        if (b === 21) { kick(e16(0), 1); clap(e16(4), 0.7); shaker(e16(0), 0.3); shaker(e16(2), 0.6); }
        else {
          kick(e16(0), 1); kick(e16(6), 0.55); kick(e16(8), 0.9); if (phraseEnd) kick(e16(14), 0.5);
          clap(e16(4), 0.8); clap(e16(12), 0.8);
          for (let s = 0; s < 16; s++) shaker(e16(s), [0.35, 0.15, 0.7, 0.2][s % 4]);
          if (sec === "main2") [2, 6, 10, 14].forEach((s) => hat(e16(s), 0.5));
        }
      }
      if (sec === "lift") {
        [0, 4, 8, 12].forEach((s) => kick(e16(s), 0.95)); if (phraseEnd || b === 33) kick(e16(14), 0.4);
        clap(e16(4), 0.9); clap(e16(12), 0.9); if (b === 33) [13, 14, 15].forEach((s, i) => clap(e16(s), 0.35 + i * 0.15));
        for (let s = 0; s < 16; s++) shaker(e16(s), [0.35, 0.15, 0.7, 0.2][s % 4]);
        [2, 6, 10, 14].forEach((s) => hat(e16(s), 0.55));
      }
      if (sec === "build") {
        for (let s = 0; s < 16; s++) if (!(b === 6 && s >= 12)) shaker(e16(s), [0.35, 0.15, 0.7, 0.2][s % 4] * (0.5 + (b - 4) * 0.2));
        if (b < 6) { snap(e16(4), 0.6); snap(e16(12), 0.6); }
        else [8, 10, 12, 13, 14, 15].forEach((s, i) => clap(e16(s), 0.2 + i * 0.08)); // roll into the drop
      }
      if (sec === "intro" && b >= 2) { snap(e16(4), 0.6); snap(e16(12), 0.6); }
      if (b === 26) [53.0, 54.0, 55.0].forEach((t) => { kick(t, 0.5); kick(t + 0.25, 0.32); }); // heartbeat
      if (b === 27) [54.0, 55.0].forEach(() => {});
      if (b === 28) {
        [0, 4, 8, 12].forEach((s, i) => kick(e16(s), 0.5 + i * 0.12));
        [0, 2, 4, 6, 8, 10, 12, 13, 14, 15].forEach((s, i) => clap(e16(s), 0.1 + i * 0.055));
      }

      // the bell hook
      if ((sec === "main1" || sec === "main2" || sec === "lift") && b !== 21) {
        HOOK_SLOTS.forEach((s, i) => {
          const note = c.hook[i];
          bell(e8(s), note, sec === "lift" ? 0.65 : 0.55);
          if (sec === "main2") marimba(e8(s), note.replace(/\d/, (d) => +d - 1), 0.35);
          if (sec === "lift") piano(e8(s), note.replace(/\d/, (d) => +d - 1), 0.25);
        });
      }
    }
    bell(48.5, "C6", 0.18); // a glint of hope as the stranger kneels

    // transitions
    riser(12, 13.95, 0.9); swell(13, 14, 0.5); crash(14, 0.9);
    downlifter(42.5, 44.5, 0.5);
    riser(56, 57.95, 0.9); swell(57, 58, 0.5); crash(58, 0.9);
    swell(67, 68, 0.5);

    // the end card: one big chord, the chime once more, then fade
    crash(68, 1, 1.0); boom(68, 0.9); kick(68, 1);
    ["C2", "C3", "G3", "C4", "E4", "G4", "D5"].forEach((p) => piano(68, p, 0.75, 6));
    pad(68, ["C3", "G3", "E4", "D5"], 5.2, 1.1, 0.05);
    bass(68, "C2", 0.9, 3.5);
    bell(68, "C6", 0.5); bell(68, "G5", 0.35);
    bell(69.5, "G5", 0.35); bell(69.75, "C6", 0.42);

    const out = await ctx.startRendering();
    // normalise to -1 dBFS
    let peak = 0;
    for (let ch = 0; ch < out.numberOfChannels; ch++) { const d = out.getChannelData(ch); for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i])); }
    const k = peak > 0 ? 0.89 / peak : 1;
    for (let ch = 0; ch < out.numberOfChannels; ch++) { const d = out.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] *= k; }
    return out;
  };

  // a soft room: stereo noise with an exponential tail that darkens as it fades
  function impulse(ctx, seconds) {
    const len = Math.floor(SR * seconds), b = ctx.createBuffer(2, len, SR);
    for (let ch = 0; ch < 2; ch++) {
      const d = b.getChannelData(ch); let y = 0;
      for (let i = 0; i < len; i++) {
        const p = i / len, a = 0.6 - 0.45 * p;
        y += a * ((Math.random() * 2 - 1) - y);
        d[i] = y * Math.pow(1 - p, 2.2) * (i < SR * 0.01 ? i / (SR * 0.01) : 1);
      }
    }
    return b;
  }

  window.bgmToWav = function (buf) {
    const ch = buf.numberOfChannels, len = buf.length, data = new DataView(new ArrayBuffer(44 + len * ch * 2));
    const str = (o, s) => { for (let i = 0; i < s.length; i++) data.setUint8(o + i, s.charCodeAt(i)); };
    str(0, "RIFF"); data.setUint32(4, 36 + len * ch * 2, true); str(8, "WAVE"); str(12, "fmt ");
    data.setUint32(16, 16, true); data.setUint16(20, 1, true); data.setUint16(22, ch, true); data.setUint32(24, buf.sampleRate, true);
    data.setUint32(28, buf.sampleRate * ch * 2, true); data.setUint16(32, ch * 2, true); data.setUint16(34, 16, true);
    str(36, "data"); data.setUint32(40, len * ch * 2, true);
    const chans = []; for (let c = 0; c < ch; c++) chans.push(buf.getChannelData(c));
    let o = 44;
    for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) { const v = Math.max(-1, Math.min(1, chans[c][i])); data.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7fff, true); o += 2; }
    return new Blob([data.buffer], { type: "audio/wav" });
  };
})();
