// =====================================================================================
// bgm.js — Good Friend Dog background music, written entirely in code.
// =====================================================================================
// WHAT THIS FILE IS FOR
//   It creates the 74-second soundtrack for the film. There are no audio files: every
//   note, drum and swoosh is synthesised (built from simple waves and noise) right here.
//   That means nothing to download and nothing to license.
//
// HOW IT FITS WITH THE OTHER FILES
//   - ad_apple.html loads this file with <script src="bgm.js">. Loading it does not make
//     any sound; it only adds two functions to the page: window.composeBGM and window.bgmToWav.
//   - ad_apple.html calls composeBGM() once when the page loads, keeps the finished music,
//     and plays it in step with the pictures.
//   - tools/record.js (run with --bgm) asks the page for bgmToWav(...) to save the music
//     on its own as a .wav file.
//   You never run this file by itself. Open ad_apple.html in Chrome and it is used for you.
//
// KEY IDEAS (in plain English)
//   - Web Audio API: a set of building blocks built into the browser for making sound.
//     You create "nodes" (an oscillator that makes a tone, a gain that changes volume,
//     a filter that changes brightness, ...) and connect them like guitar pedals with cables.
//     The last node in the chain is ctx.destination (the speakers, or here, the recording).
//   - OfflineAudioContext: a Web Audio "studio" that does not play live. It calculates the
//     whole piece as fast as the computer can and hands back the finished audio. This is
//     faster than real time and gives exactly the same result every time it is played.
//   - AudioBuffer: the finished audio held in memory: a long list of numbers per channel.
//   - Sample rate (SR): how many numbers describe one second of sound. 48000 per second
//     is the standard for video. 74 seconds × 48000 = 3,552,000 numbers per channel.
//   - BPM (beats per minute): the speed of the music. 120 BPM = 2 beats per second,
//     so one beat lasts 0.5 s. Four beats make one "bar", so a bar lasts 2 s.
//   - MIDI note number: a standard way to number piano keys. Middle C (C4) = 60, and each
//     step up of 1 is the next key (one semitone). A4 = 69 is the note 440 Hz.
//   - Frequency (Hz): how many times per second a sound wave vibrates. Higher = higher pitch.
//     Going up 12 semitones (one octave) doubles the frequency.
//   - Envelope: how a note's volume changes over time: how fast it starts (attack),
//     and how it fades away (decay/release). A piano note hits fast and fades slowly;
//     a pad swells in gently. Envelopes are what make the same wave sound like different instruments.
//   - async / await / Promise: rendering takes a moment. A Promise is an "I.O.U." for a
//     result that will arrive later. An "async" function always returns a Promise, and
//     inside it "await" means "pause here until that result arrives, then carry on".
//
// THE MUSIC PLAN
// 120 BPM in C major: a beat is 0.5 s and a bar is 2 s, and the film's cuts sit on that grid.
//   bars 0–3   0–8 s   intro    felt piano, pad, a two-note "hello" chime, marimba from the dogs' meeting
//   bars 4–6   8–14 s  build    tag reveal: bass, shaker, snaps, clap roll and a riser into the drop
//   bars 7–21  14–44 s main     modes … puzzle: kick, claps, bass, piano stabs, marimba, the bell hook
//   bars 22–28 44–58 s tender   lost dog: drums out, piano and pad; hope at the stranger, a heartbeat at Lost Mode
//   bars 29–33 58–68 s lift     reunion and everyday: the full groove, biggest
//   bars 34–36 68–74 s end      one big C chord on the end card, the chime again, fade out
// window.composeBGM() → Promise<AudioBuffer>; window.bgmToWav(buffer) → Blob (16-bit WAV)
//
// The whole file is wrapped in "(function () { ... })();". This runs the code once straight
// away and keeps all the helper names (SR, n, hz, ...) private, so they cannot clash with
// names used in the page. Only the two window.* functions are shared on purpose.
(function () {
  // SR = sample rate (numbers per second), LEN = length of the piece in seconds,
  // BAR = length of one bar in seconds (4 beats × 0.5 s at 120 BPM).
  const SR = 48000, LEN = 74, BAR = 2;
  // How many semitones (piano keys) each note letter sits above C inside one octave.
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  // n("E4") turns a note name into a MIDI note number, so the score can be written as readable names.
  //   The pattern reads: a letter A–G, an optional "#" (sharp, +1) or "b" (flat, −1), then the octave digit.
  //   Number = 12 × (octave + 1) + the letter's offset (+1 / −1 for sharp / flat).
  //   Example: "C4" → 12 × 5 + 0 = 60 (middle C). "A4" → 12 × 5 + 9 = 69.
  const n = (s) => { const m = /^([A-G])(#|b)?(\d)$/.exec(s); return 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0); };
  // hz(midi) turns a MIDI note number into a frequency in Hz (vibrations per second).
  //   A4 (69) is 440 Hz. Each semitone multiplies the frequency by the 12th root of 2,
  //   so 12 semitones (one octave) exactly doubles it. Example: hz(81) = 880 Hz (A5).
  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

  // The four chords the song uses (C major, G major, A minor, F major: the classic "pop" chords).
  // For each chord, the notes each instrument plays are picked by hand so they sound good together:
  //   bass  — the single low root note (the chord's "foundation")
  //   piano — three notes in the middle of the keyboard
  //   pad   — a wide, low voicing for the soft background wash
  //   arp   — four notes the marimba steps through (an "arpeggio" = a chord played one note at a time)
  //   hook  — four high notes for the bell melody, the catchy tune people remember
  const CHORDS = {
    C: { bass: "C2", piano: ["C4", "E4", "G4"], pad: ["C3", "G3", "E4"], arp: ["C4", "G4", "C5", "E5"], hook: ["E5", "G5", "C6", "G5"] },
    G: { bass: "G2", piano: ["B3", "D4", "G4"], pad: ["G2", "D3", "B3"], arp: ["G3", "D4", "G4", "B4"], hook: ["D5", "G5", "B5", "A5"] },
    Am: { bass: "A2", piano: ["C4", "E4", "A4"], pad: ["A2", "E3", "C4"], arp: ["A3", "E4", "A4", "C5"], hook: ["C5", "E5", "A5", "G5"] },
    F: { bass: "F2", piano: ["C4", "F4", "A4"], pad: ["F2", "C3", "A3"], arp: ["F3", "C4", "F4", "A4"], hook: ["C5", "F5", "A5", "G5"] },
  };
  // PROG = the chord progression: which chord plays in each bar, in order.
  // one chord per bar (37 bars = 74 s). Bar number b starts at b × 2 seconds.
  const PROG = [
    "C", "G", "Am", "F",                                   // intro
    "C", "G", "F",                                         // build
    "C", "G", "Am", "F", "C", "G", "Am", "F",              // main 1
    "C", "G", "Am", "F", "C", "G", "F",                    // main 2 (last bar empties out)
    "Am", "F", "C", "G", "Am", "F", "G",                   // tender
    "C", "G", "Am", "F", "G",                              // lift
    "C", "C", "C",                                         // end
  ];
  // section(b) says which part of the song bar b belongs to, so each instrument can decide
  // whether to play and how loudly. The bar numbers match the plan at the top of the file.
  const section = (b) => b <= 3 ? "intro" : b <= 6 ? "build" : b <= 14 ? "main1" : b <= 21 ? "main2" : b <= 28 ? "tender" : b <= 33 ? "lift" : "end";
  const HOOK_SLOTS = [0, 2, 5, 7];               // 8th-note slots of the bell hook (a syncopated "da . da . . da . da")
  const ARP = [0, 1, 2, 3, 2, 1, 2, 3];          // marimba pattern over the chord's arp notes
  // A one-note piano melody for the 7 "tender" bars (bars 22–28): one top note per bar.
  const TENDER_TOP = ["E5", "C5", "G5", "D5", "E5", "A5", "B4"];

  // ===================================================================================
  // composeBGM — builds and renders the whole song.
  //   Input: none.  Output: a Promise that gives back an AudioBuffer (the finished stereo music).
  //   Steps: 1) set up a mixing desk, 2) define instruments, 3) schedule every note of the
  //   score at its exact time, 4) render it all offline, 5) make the loudness consistent.
  // ===================================================================================
  window.composeBGM = async function () {
    // The offline "studio": 2 channels (stereo), SR × LEN samples long, at SR samples per second.
    const ctx = new OfflineAudioContext(2, SR * LEN, SR);

    // ---- mix: channels → bus → compressor → master; a reverb send on most channels ----
    // This is a small virtual mixing desk, like in a recording studio:
    //   each instrument has its own "channel" (volume + left/right position) → all channels
    //   meet on one "bus" → a compressor evens out the loudness → the master fader → output.
    // The compressor turns down the loudest moments a little (above -16 dB, at a 3:1 ratio),
    // so drums and big chords do not jump out and the mix feels glued together.
    //   attack 0.005 s = how fast it reacts; release 0.15 s = how fast it lets go.
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.15;
    const master = ctx.createGain();
    comp.connect(master); master.connect(ctx.destination);
    // Master volume: full (1) until 71.5 s, then a straight fade down to silence (0) at the very end.
    master.gain.setValueAtTime(1, 0); master.gain.setValueAtTime(1, 71.5); master.gain.linearRampToValueAtTime(0, LEN);
    const bus = ctx.createGain(); bus.connect(comp);
    // Reverb (the echo of a room). A "convolver" makes any sound feel as if it was played in the
    // room described by an "impulse" recording; here that impulse is made by impulse() at the
    // bottom of this file (a 2.8-second soft room). Channels send some of their sound into
    // verbIn; the echo comes out of verbOut and joins the mix at the compressor.
    const verb = ctx.createConvolver(); verb.buffer = impulse(ctx, 2.8);
    const verbIn = ctx.createGain(); const verbOut = ctx.createGain(); verbOut.gain.value = 0.9;
    verbIn.connect(verb); verb.connect(verbOut); verbOut.connect(comp);
    // chan(gain, pan, send) makes one mixer channel and returns its input.
    //   gain = volume (0..1), pan = left/right position (-1 left, 0 centre, +1 right),
    //   send = how much goes to the reverb (0 = dry, no echo).
    // Instruments then connect their sound to the returned node.
    function chan(gain, pan, send) {
      const g = ctx.createGain(); g.gain.value = gain;
      const p = ctx.createStereoPanner(); p.pan.value = pan;
      g.connect(p); p.connect(bus);
      if (send) { const s = ctx.createGain(); s.gain.value = send; p.connect(s); s.connect(verbIn); }
      return g;
    }
    // One channel per instrument. The numbers are the balance of the mix, set by ear:
    // e.g. the bass has no reverb (keeps the low end tight), the bell and pad have lots (dreamy),
    // the marimba sits a little left and the bell a little right, so they don't clash.
    const PIANO = chan(0.55, -0.05, 0.28), PAD = chan(0.1, 0, 0.45), MARIMBA = chan(0.22, -0.3, 0.25), BELL = chan(0.2, 0.3, 0.45);
    const BASS = chan(0.42, 0, 0), KICK = chan(0.85, 0, 0.03), CLAP = chan(0.32, 0.05, 0.3), SNAP = chan(0.25, -0.15, 0.35);
    const SHAKER = chan(0.1, 0.35, 0.05), HAT = chan(0.07, -0.25, 0.05), FX = chan(0.16, 0, 0.3);

    // Two seconds of "white noise" (random numbers between -1 and 1, a hiss like a detuned radio).
    // Filtered in different ways it becomes every drum and effect that isn't a pitched note:
    // claps, shakers, hi-hats, cymbals and whooshes.
    const NOISE = ctx.createBuffer(1, SR * 2, SR);
    { const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

    // ---- building blocks ----
    // tone(...) plays one simple wave with a "hit then fade" envelope. Most instruments are made of these.
    //   type   — wave shape: "sine" (pure, soft), "triangle" (a bit brighter), "sawtooth" (buzzy)
    //   freq   — pitch in Hz;  t — start time in seconds
    //   attack — seconds to rise from silence to full;  peak — loudest volume
    //   tau    — how fast it fades afterwards (a "time constant": after tau seconds about 63% of
    //            the volume is gone, so a bigger tau = a longer ring)
    //   len    — when to switch the oscillator off;  dest — where to send it (a channel)
    //   detune — optional tiny pitch shift in cents (1/100 of a semitone), for a richer sound
    function tone(type, freq, t, attack, peak, tau, len, dest, detune) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; if (detune) o.detune.value = detune;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.setTargetAtTime(0, t + attack, tau);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + len);
    }
    // noise(...) plays a burst of the white noise through a chain of filters. Used for drums and effects.
    //   t, len  — start time and length in seconds
    //   filters — a list of [type, frequency, Q] filters applied one after another. A "highpass"
    //             keeps only the high (hissy) part, a "bandpass" keeps a narrow band around the
    //             frequency, Q sets how narrow. This is what turns hiss into a clap or a shaker.
    //   shape   — a small function that draws the volume envelope (e.g. hit, then fade fast)
    //   dest    — the channel to send it to
    // Returns the filters it made, so callers can sweep their frequency (see riser below).
    // It starts at a random point in the noise so repeated hits don't sound identical.
    function noise(t, len, filters, shape, dest) {
      const s = ctx.createBufferSource(); s.buffer = NOISE;
      let node = s; const made = [];
      filters.forEach(([type, f, q]) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; node.connect(b); node = b; made.push(b); });
      const g = ctx.createGain(); shape(g.gain, t); node.connect(g); g.connect(dest);
      s.start(t, Math.random() * 0.8); s.stop(t + len);
      return made;
    }
    // felt piano: a few sine partials (the high ones fade first) through a darkening low-pass
    //   A real piano string vibrates at its note (f) and also at 2×f, 3×f, 4×f ("partials" or
    //   overtones). Here each partial is a quiet sine wave: [multiple, loudness, how long it rings].
    //   The low-pass filter starts bright (more so when played harder) and quickly gets darker,
    //   like a soft "felt" piano. Low notes ring longer than high notes (the "decay" line).
    //   Inputs: t = time, note = name like "C4", vel = how hard it is played (0..1), len = max length.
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
    // pad: the soft, warm background chord that holds everything together (like strings or a synth wash).
    //   Each note is two sawtooth waves tuned slightly apart (-7 and +7 cents) plus a sine. The tiny
    //   mistuning makes a slow shimmering "chorus". A low-pass at 1100 Hz takes off the buzz.
    //   Envelope: fade in over "attack" seconds, hold for len seconds, then fade out over 0.8 s.
    //   Inputs: t = start, notes = list of note names, len = how long to hold, vel = volume.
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
    // marimba: a wooden "plonk" (the bouncy, playful part). A sine at the note that fades in about
    //   0.16 s, plus a very short high "click" at 4× the frequency (the mallet hitting wood).
    function marimba(t, note, vel) {
      const f = hz(n(note));
      tone("sine", f, t, 0.002, vel, 0.16, 0.9, MARIMBA);
      tone("sine", f * 4, t, 0.001, vel * 0.18, 0.03, 0.2, MARIMBA);
      tone("triangle", f * 2, t, 0.002, vel * 0.12, 0.05, 0.3, MARIMBA);
    }
    // bell: a glassy chime (plays the "hello" and the hook melody). Unlike a piano, a bell's
    //   overtones are NOT whole-number multiples (2.76×, 5.4×, 8.93×). Those "out of tune"
    //   overtones are exactly what makes our ears hear "bell". The high ones fade fastest.
    function bell(t, note, vel) {
      const f = hz(n(note));
      [[1, 1, 0.5], [2.76, 0.4, 0.18], [5.4, 0.2, 0.08], [8.93, 0.08, 0.04]].forEach(([h, a, tau]) => tone("sine", f * h, t, 0.001, vel * a, tau, 2.5, BELL));
    }
    // bass: the low notes that give the groove its weight. A sine plus a quieter triangle, through
    //   a low-pass at 520 Hz so it stays round and deep. Envelope: a very fast hit (6 ms), it settles
    //   to about half volume, then stops quickly after len seconds (short "plucked" notes by default).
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
    // kick (bass drum): a sine whose pitch drops fast from 150 Hz to 48 Hz in 0.11 s. That falling
    //   pitch is the "boom" of a drum. A tiny burst of high noise on top adds the "click" of the beater.
    function kick(t, vel) {
      const o = ctx.createOscillator(); o.type = "sine";
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.11);
      const g = ctx.createGain(); g.gain.setValueAtTime(vel, t); g.gain.setTargetAtTime(0, t + 0.02, 0.1);
      o.connect(g); g.connect(KICK); o.start(t); o.stop(t + 0.6);
      noise(t, 0.02, [["highpass", 1500]], (p, t0) => { p.setValueAtTime(vel * 0.25, t0); p.setTargetAtTime(0, t0, 0.003); }, KICK);
    }
    // clap: filtered noise hit three times 11 ms apart, then a short tail. Real hand claps are a few
    //   people (or hands) not quite in sync; the three quick hits imitate that.
    function clap(t, vel) {
      noise(t, 0.45, [["highpass", 600], ["bandpass", 1300, 0.8]], (p, t0) => {
        p.setValueAtTime(0, t0);
        [0, 0.011, 0.022].forEach((d) => { p.setValueAtTime(vel, t0 + d); p.setTargetAtTime(0, t0 + d + 0.001, 0.004); });
        p.setValueAtTime(vel * 0.7, t0 + 0.032); p.setTargetAtTime(0, t0 + 0.033, 0.06);
      }, CLAP);
    }
    // snap (finger snap): a short, narrow band of noise around 2600 Hz plus a tiny 1800 Hz "tick".
    function snap(t, vel) {
      noise(t, 0.12, [["bandpass", 2600, 4]], (p, t0) => { p.setValueAtTime(vel, t0); p.setTargetAtTime(0, t0, 0.018); }, SNAP);
      tone("sine", 1800, t, 0.001, vel * 0.3, 0.01, 0.05, SNAP);
    }
    // shaker: very high noise with a quick swell and fade, played on every 16th note to keep time.
    function shaker(t, vel) {
      noise(t, 0.12, [["highpass", 6500]], (p, t0) => { p.setValueAtTime(0, t0); p.linearRampToValueAtTime(vel, t0 + 0.012); p.setTargetAtTime(0, t0 + 0.012, 0.022); }, SHAKER);
    }
    // hat (open hi-hat cymbal): the highest noise, ringing a little longer than the shaker.
    function hat(t, vel) {
      noise(t, 0.3, [["highpass", 7500], ["peaking", 10000, 0.7]], (p, t0) => { p.setValueAtTime(vel, t0); p.setTargetAtTime(0, t0, 0.07); }, HAT);
    }
    // crash cymbal: a big splash of high noise that rings out. Marks the start of a new section.
    function crash(t, vel, tau = 0.7) {
      noise(t, tau * 5, [["highpass", 3500]], (p, t0) => { p.setValueAtTime(vel, t0); p.setTargetAtTime(0, t0, tau); }, FX);
      noise(t, tau * 6, [["bandpass", 6000, 0.6]], (p, t0) => { p.setValueAtTime(vel * 0.5, t0); p.setTargetAtTime(0, t0, tau * 1.5); }, FX);
    }
    function swell(t0, t1, vel) { // reversed cymbal into a downbeat
      noise(t0, t1 - t0, [["highpass", 1500]], (p) => { p.setValueAtTime(0, t0); p.linearRampToValueAtTime(vel, t1 - 0.01); p.setValueAtTime(0, t1); }, FX);
    }
    // riser: a "whoosh" that climbs in pitch and volume from t0 to t1, building tension before a
    //   big moment. It sweeps its band-pass filter from 250 Hz up to 6000 Hz.
    function riser(t0, t1, vel) {
      const [bp] = noise(t0, t1 - t0, [["bandpass", 250, 1.5]], (p) => { p.setValueAtTime(0, t0); p.linearRampToValueAtTime(vel, t1 - 0.02); p.setValueAtTime(0, t1); }, FX);
      bp.frequency.setValueAtTime(250, t0); bp.frequency.exponentialRampToValueAtTime(6000, t1);
    }
    // downlifter: the opposite of a riser: a whoosh that falls and fades, to calm things down.
    function downlifter(t0, t1, vel) {
      const [bp] = noise(t0, t1 - t0, [["bandpass", 5000, 1.2]], (p) => { p.setValueAtTime(vel, t0); p.linearRampToValueAtTime(0, t1); }, FX);
      bp.frequency.setValueAtTime(5000, t0); bp.frequency.exponentialRampToValueAtTime(200, t1);
    }
    // boom: a deep, slow, long sub-bass hit (70 Hz falling to 42 Hz over 1.2 s) for the end card.
    function boom(t, vel) {
      const o = ctx.createOscillator(); o.type = "sine";
      o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(42, t + 1.2);
      const g = ctx.createGain(); g.gain.setValueAtTime(vel, t); g.gain.setTargetAtTime(0, t + 0.05, 0.7);
      o.connect(g); g.connect(KICK); o.start(t); o.stop(t + 4);
    }

    // ---- the score ----
    // Nothing above made a sound yet; the functions only describe instruments. Here we "write the
    // sheet music": every call below books a note at an exact time. Web Audio remembers all of
    // them, and startRendering() at the end plays the whole booking list into the buffer.
    bell(0.25, "G5", 0.35); bell(0.5, "C6", 0.42); // "hel-lo"
    // Go through the song one bar at a time (b = bar number 0..36).
    for (let b = 0; b < PROG.length; b++) {
      // T = when this bar starts (seconds), c = this bar's chord notes, sec = which section we are in.
      const T = b * BAR, c = CHORDS[PROG[b]], sec = section(b);
      // Handy timing helpers inside the bar. A bar has 8 eighth-notes (0.25 s each) and
      // 16 sixteenth-notes (0.125 s each). e8(4) = halfway through the bar, e16(4) = beat 2.
      const e8 = (i) => T + i * 0.25, e16 = (i) => T + i * 0.125;
      // Music is phrased in groups of 4 bars from bar 7 (the drop). phraseEnd is true on the
      // 4th bar of each group, where an extra kick adds a little "fill" into the next phrase.
      const phraseEnd = (b - 7) % 4 === 3;

      // pad under everything but the end (which has its own chord)
      // The {...}[sec] list picks the pad volume for the current section (loudest in "tender",
      // where the drums drop out). The very first bar fades in slowly (1.5 s) to open the film.
      if (sec !== "end") pad(T, c.pad, BAR + 0.05, { intro: 0.8, build: 0.9, main1: 0.7, main2: 0.7, tender: 1.2, lift: 0.8 }[sec], b === 0 ? 1.5 : 0.35);

      // piano
      //   intro:  a soft chord on beat 1 and again, quieter, halfway through the bar. The bass note
      //           is also played one octave up (the replace(...) adds 1 to the octave digit: "C2" → "C3").
      //   tender: a gentle broken chord: the low note, then the three chord notes one after another,
      //           plus the TENDER_TOP melody note; the last tender bar (28) plays two full chords.
      //   bar 21: one held chord, where the music empties out before the lost-dog part.
      //   main / build / lift: rhythmic "stabs" on eighth-notes 0, 3 and 6 (a syncopated
      //           "ONE . . AND . . AND ." feel), a little harder in "lift"; bar 6 skips the last one
      //           to leave a gap before the drop.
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
      // Eight notes per bar, stepping up and down through the chord (the ARP pattern). It brings
      // the playful, bouncing energy. "continue" means "skip this note"; the rules below keep the
      // marimba out where the film needs quiet.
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
      // Eight short notes per bar on the chord's root. The list of numbers is the accent pattern
      // (strong on 1 and 3, softer in between), so it grooves instead of sounding like a machine.
      // The 8th note jumps up an octave, a classic pop "bounce" back into the next bar.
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
      // Times are in sixteenth-notes (0..15 per bar). The usual pop beat: kick on the beat, claps
      // on beats 2 and 4 (e16(4) and e16(12)), shaker on every 16th with a loud/soft pattern,
      // and, in main2 and lift, hi-hats on the "and"s to lift the energy.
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
      if (b === 27) [54.0, 55.0].forEach(() => {}); // does nothing (an empty leftover; the heartbeat above already covers 54 s and 55 s)
      // bar 28: kicks and claps that get louder and louder, building into the reunion.
      if (b === 28) {
        [0, 4, 8, 12].forEach((s, i) => kick(e16(s), 0.5 + i * 0.12));
        [0, 2, 4, 6, 8, 10, 12, 13, 14, 15].forEach((s, i) => clap(e16(s), 0.1 + i * 0.055));
      }

      // the bell hook
      // The catchy four-note bell tune, on the HOOK_SLOTS eighth-notes. In main2 the marimba
      // doubles it an octave lower, and in lift the piano does, so the tune sounds fuller each time.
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
    // Whooshes and cymbals that glue the sections together, timed to the film's big cuts:
    // into the drop at 14 s, down into the lost-dog part at 44 s, up into the reunion at 58 s,
    // and into the end card at 68 s.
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

    // Now actually make the sound. startRendering() returns a Promise; "await" waits (without
    // freezing the page) until all 74 seconds have been calculated, then gives us the AudioBuffer.
    const out = await ctx.startRendering();
    // normalise to -1 dBFS
    // Find the loudest single sample, then scale everything so that peak sits at 0.89 (about
    // 1 dB below the maximum of 1.0). This makes the music as loud as possible without
    // distorting, and the same loudness every time even though the noise is random.
    let peak = 0;
    for (let ch = 0; ch < out.numberOfChannels; ch++) { const d = out.getChannelData(ch); for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i])); }
    const k = peak > 0 ? 0.89 / peak : 1;
    for (let ch = 0; ch < out.numberOfChannels; ch++) { const d = out.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] *= k; }
    return out;
  };

  // a soft room: stereo noise with an exponential tail that darkens as it fades
  // impulse(ctx, seconds) builds the "sound of the room" used by the reverb above.
  //   Input: the audio context and the reverb length.  Output: a 2-channel AudioBuffer.
  //   For each sample: take random noise, smooth it a little more as time goes on (so the echo
  //   gets darker, like a real room where high sounds die first), and fade it out on a curve.
  //   The first 10 ms fade in, so the echo doesn't start with a click.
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

  // bgmToWav(buf) packs the finished music into a .wav file, so it can be saved and used elsewhere.
  //   Input: an AudioBuffer (from composeBGM).  Output: a Blob (a file held in memory) of type audio/wav.
  //   A WAV file = a 44-byte "header" describing the audio (format, channels, sample rate, sizes),
  //   followed by the samples. The header fields must be at these exact byte positions.
  //   Each sample is stored as a 16-bit whole number (-32768..32767), so the -1..1 values are
  //   clamped and multiplied up. Channels are interleaved: left, right, left, right, ...
  //   The "true" arguments mean "little-endian", the byte order the WAV format requires.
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
