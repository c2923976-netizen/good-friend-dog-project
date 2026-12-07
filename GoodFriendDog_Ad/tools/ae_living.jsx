// After Effects: "living photo" clips for the Apple-style film (one 6 s comp per scene).
// Uses the plates from tools/ps_plates.jsx (bg_<name>.png + subj_<name>.png in assets/ae).
// Each comp: 2.5D push-in (the subject moves more than the background = parallax), the subject
// breathing, the tag LED glowing in its mode colour, plus light that moves (dust, leaves, lamps, sun).
// Saves ae/living_photos.aep with the render queue set to assets/clips/<name>.mp4; render with aerender.
// Run:  AfterFX.exe -noui -r tools\ae_living.jsx
(function () {
  // GoodFriendDog_Ad (AE drops command-line paths with spaces, so a launcher may set GFD_ROOT)
  var ROOT = $.global.GFD_ROOT ? Folder($.global.GFD_ROOT) : File($.fileName).parent.parent;
  var PLATES = ROOT.fsName + "\\assets\\ae\\";
  var CLIPS = ROOT.fsName + "\\assets\\clips\\";
  var PROJECT = ROOT.fsName + "\\ae\\living_photos.aep";
  var W = 1920, H = 1080, FPS = 30, DUR = 6, S = 125; // stills are 1536×864, shown at 125%

  var GREEN = [0.204, 0.78, 0.349], RED = [1, 0.231, 0.188], WARM = [1, 0.78, 0.5], WHITE = [1, 1, 1];

  // footage pixel → comp pixel (at the starting 125% scale)
  function toComp(p) { return [W / 2 + (p[0] - 768) * S / 100, H / 2 + (p[1] - 432) * S / 100]; }

  var SCENES = [
    { name: "shiba_tag", led: [1127, 703], color: GREEN, pulse: "pulse", anchor: [1090, 864],
      breathe: { amp: 0.35, hz: 1.7 }, bg: { s: 3.0, d: [-10, 0] }, fg: { s: 6.0, d: [-26, 0] },
      extras: ["motes", "leakTopLeft"] },
    { name: "bench_phone", led: [1223, 697], color: GREEN, pulse: "pulse", anchor: [1000, 864],
      breathe: { amp: 0.3, hz: 0.45 }, bg: { s: 2.6, d: [12, 0] }, fg: { s: 5.0, d: [-14, 0] },
      extras: ["motes", "leaves", "leakTopLeft"] },
    { name: "lost_street", led: [1033, 375], color: RED, pulse: "blink", anchor: [1150, 864],
      breathe: { amp: 0.45, hz: 0.5 }, bg: { s: 3.4, d: [8, 0] }, fg: { s: 6.5, d: [-20, 0] },
      lamps: [[716, 33], [139, 200], [213, 291], [621, 272], [521, 364], [396, 392], [457, 396], [261, 349], [277, 365], [288, 383], [612, 387]],
      extras: ["lamps", "fog"] },
    { name: "stranger_tap", led: [876, 596], color: RED, pulse: "blink", anchor: [700, 864],
      breathe: { amp: 0.3, hz: 0.5 }, bg: { s: 3.0, d: [-14, 0] }, fg: { s: 4.5, d: [-6, 0] },
      bokeh: [[1280, 200], [1500, 253], [1353, 296], [1397, 367], [1475, 383], [1227, 327], [987, 113], [933, 67], [1287, 260], [1373, 320], [1493, 353], [1491, 417]],
      extras: ["bokeh", "tapRings"] },
    { name: "reunion", led: [648, 567], color: GREEN, pulse: "pulse", anchor: [800, 864],
      breathe: { amp: 0.4, hz: 0.8 }, bg: { s: 3.0, d: [-12, 0] }, fg: { s: 5.5, d: [-22, 0] },
      sun: [1387, 187], extras: ["sun", "motes"] }
  ];

  function importPng(path) {
    var it = app.project.importFile(new ImportOptions(new File(path)));
    try { it.mainSource.alphaMode = AlphaMode.STRAIGHT; } catch (e) {}
    return it;
  }

  // a soft round light: filled ellipse + Gaussian blur, added on top
  function glow(comp, name, diameter, color, blur, opacity, parent, pos) {
    var l = comp.layers.addShape();
    l.name = name;
    var grp = l.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
    var ell = grp.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Ellipse");
    ell.property("ADBE Vector Ellipse Size").setValue(diameter instanceof Array ? diameter : [diameter, diameter]);
    var fill = grp.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Fill");
    fill.property("ADBE Vector Fill Color").setValue([color[0], color[1], color[2], 1]);
    if (blur > 0) {
      var b = l.property("ADBE Effect Parade").addProperty("ADBE Gaussian Blur 2");
      b.property(1).setValue(blur);
    }
    l.blendingMode = BlendingMode.ADD;
    if (parent) l.parent = parent; // set before the position, so it is in the parent's (footage) pixels
    l.property("ADBE Transform Group").property("ADBE Position").setValue(pos);
    l.property("ADBE Transform Group").property("ADBE Scale").setValue([100, 100]);
    l.property("ADBE Transform Group").property("ADBE Opacity").setValue(opacity);
    return l;
  }
  function ring(comp, name, diameter, color, width, parent, pos) {
    var l = comp.layers.addShape();
    l.name = name;
    var grp = l.property("ADBE Root Vectors Group").addProperty("ADBE Vector Group");
    grp.property("ADBE Vectors Group").addProperty("ADBE Vector Shape - Ellipse").property("ADBE Vector Ellipse Size").setValue([diameter, diameter]);
    var st = grp.property("ADBE Vectors Group").addProperty("ADBE Vector Graphic - Stroke");
    st.property("ADBE Vector Stroke Color").setValue([color[0], color[1], color[2], 1]);
    st.property("ADBE Vector Stroke Width").setValue(width);
    var b = l.property("ADBE Effect Parade").addProperty("ADBE Gaussian Blur 2");
    b.property(1).setValue(2);
    l.blendingMode = BlendingMode.ADD;
    if (parent) l.parent = parent;
    l.property("ADBE Transform Group").property("ADBE Position").setValue(pos);
    l.property("ADBE Transform Group").property("ADBE Scale").setValue([100, 100]);
    return l;
  }
  function opacityExpr(l, expr) { l.property("ADBE Transform Group").property("ADBE Opacity").expression = expr; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  function buildScene(sc) {
    var comp = app.project.items.addComp(sc.name, W, H, 1, DUR, FPS);
    comp.bgColor = [0, 0, 0];
    var bgItem = importPng(PLATES + "bg_" + sc.name + ".png");
    var fgItem = importPng(PLATES + "subj_" + sc.name + ".png");

    // background plate: slow push + drift
    var bg = comp.layers.add(bgItem);
    bg.name = "background";
    var bt = bg.property("ADBE Transform Group");
    bt.property("ADBE Scale").expression = "var p = ease(time, 0, thisComp.duration, 0, 1); var s = " + S + " + " + sc.bg.s + " * p; [s, s];";
    bt.property("ADBE Position").expression = "var p = ease(time, 0, thisComp.duration, 0, 1); value + [" + sc.bg.d[0] + " * p, " + sc.bg.d[1] + " * p];";

    // light that belongs to the background (moves with it)
    if (sc.lamps) {
      for (var i = 0; i < sc.lamps.length; i++) {
        var lp = glow(comp, "lamp " + (i + 1), i === 0 ? 70 : 34, WARM, i === 0 ? 22 : 12, 70, bg, sc.lamps[i]);
        opacityExpr(lp, "seedRandom(" + (i + 3) + ", true); 55 + 30 * noise(time * 6 + " + i * 7 + ") + (random() < 0.5 ? 10 : 0) * Math.sin(time * 23 + " + i + ");");
      }
    }
    if (sc.bokeh) {
      for (var j = 0; j < sc.bokeh.length; j++) {
        var bk = glow(comp, "bokeh " + (j + 1), rnd(26, 44), j % 4 === 3 ? [1, 0.45, 0.4] : WARM, 10, 50, bg, sc.bokeh[j]);
        opacityExpr(bk, "30 + 30 * Math.sin(time * " + rnd(1.2, 2.6).toFixed(2) + " + " + (j * 1.7).toFixed(2) + ");");
      }
    }
    if (sc.extras.join(",").indexOf("fog") >= 0) {
      for (var f = 0; f < 4; f++) {
        var fg1 = glow(comp, "fog " + (f + 1), [rnd(900, 1300), rnd(160, 240)], [0.55, 0.62, 0.78], 120, 14, null, [rnd(200, 1700), rnd(640, 980)]);
        fg1.property("ADBE Transform Group").property("ADBE Position").expression = "value + [time * " + rnd(14, 30).toFixed(1) + " * " + (f % 2 ? 1 : -1) + ", 0];";
      }
    }
    if (sc.extras.join(",").indexOf("leaves") >= 0) {
      for (var k = 0; k < 7; k++) {
        var lf = glow(comp, "leaf " + (k + 1), [rnd(14, 22), rnd(7, 10)], [0.78, 0.5, 0.2], 1.2, 85, null, [rnd(150, 1100), rnd(-200, 300)]);
        lf.blendingMode = BlendingMode.NORMAL;
        lf.property("ADBE Transform Group").property("ADBE Position").expression =
          "value + [Math.sin(time * " + rnd(1.2, 2.2).toFixed(2) + " + " + k + ") * " + rnd(25, 45).toFixed(0) + " + time * " + rnd(10, 30).toFixed(0) + ", time * " + rnd(70, 120).toFixed(0) + "];";
        lf.property("ADBE Transform Group").property("ADBE Rotate Z").expression = "Math.sin(time * " + rnd(1.5, 3).toFixed(2) + " + " + k + ") * 60 + time * " + rnd(-60, 60).toFixed(0) + ";";
      }
    }

    // the subject: grows a bit faster than the background, anchored at its feet, and breathes
    var fg = comp.layers.add(fgItem);
    fg.name = "subject";
    var ft = fg.property("ADBE Transform Group");
    ft.property("ADBE Anchor Point").setValue(sc.anchor);
    ft.property("ADBE Position").setValue(toComp(sc.anchor));
    ft.property("ADBE Scale").expression =
      "var p = ease(time, 0, thisComp.duration, 0, 1); var s = " + S + " + " + sc.fg.s + " * p;" +
      " var b = (1 - Math.cos(time * 2 * Math.PI * " + sc.breathe.hz + ")) * 0.5 * " + sc.breathe.amp + ";" +
      " [s + b * 0.4, s + b];";
    ft.property("ADBE Position").expression = "var p = ease(time, 0, thisComp.duration, 0, 1); value + [" + sc.fg.d[0] + " * p, " + sc.fg.d[1] + " * p];";

    // tag LED: a small bright core and a wide halo, in the mode colour, riding on the subject
    var core = glow(comp, "LED core", 22, sc.color, 3, 100, fg, sc.led);
    var halo = glow(comp, "LED halo", 150, sc.color, 34, 70, fg, sc.led);
    var spill = glow(comp, "LED spill", 380, sc.color, 110, 30, fg, sc.led);
    var wave = sc.pulse === "blink"
      ? "var p = (time * 1.4) % 1; var on = p < 0.5 ? Math.sin(p / 0.5 * Math.PI) : 0;"   // red: clear on/off blinks
      : "var on = 0.5 + 0.5 * Math.sin(time * 2 * Math.PI * 0.6);";                        // green: slow breathing pulse
    opacityExpr(core, wave + " 35 + 65 * on;");
    opacityExpr(halo, wave + " 10 + 80 * on;");
    opacityExpr(spill, wave + " 5 + 40 * on;");

    if (sc.extras.join(",").indexOf("tapRings") >= 0) {
      for (var r = 0; r < 2; r++) {
        var rg = ring(comp, "tap ring " + (r + 1), 40, [1, 0.85, 0.85], 3, fg, sc.led);
        rg.property("ADBE Transform Group").property("ADBE Scale").expression =
          "var p = ((time + " + (r * 0.8) + ") % 1.6) / 1.6; var s = 100 + 520 * p; [s, s];";
        opacityExpr(rg, "var p = ((time + " + (r * 0.8) + ") % 1.6) / 1.6; 70 * (1 - p) * Math.min(1, p * 8);");
      }
    }

    // light in front of everything
    var ex = sc.extras.join(",");
    if (ex.indexOf("leakTopLeft") >= 0) {
      var lk = glow(comp, "light leak", [1300, 900], [1, 0.62, 0.25], 260, 30, null, [180, 60]);
      lk.property("ADBE Transform Group").property("ADBE Position").expression = "value + [Math.sin(time * 0.6) * 90, Math.cos(time * 0.45) * 40];";
      opacityExpr(lk, "26 + 10 * Math.sin(time * 0.9);");
    }
    if (sc.sun) {
      var sp = toComp(sc.sun);
      var sunL = glow(comp, "sun glow", 420, [1, 0.75, 0.42], 120, 45, null, sp);
      opacityExpr(sunL, "40 + 12 * Math.sin(time * 1.1);");
      var streak = glow(comp, "sun streak", [1700, 10], [1, 0.8, 0.55], 8, 22, null, sp);
      streak.property("ADBE Transform Group").property("ADBE Position").expression = "value + [Math.sin(time * 0.5) * 40, 0];";
      opacityExpr(streak, "18 + 8 * Math.sin(time * 0.8);");
    }
    if (ex.indexOf("motes") >= 0) {
      for (var m = 0; m < 34; m++) {
        var big = m % 5 === 0;
        var mo = glow(comp, "mote " + (m + 1), big ? rnd(14, 24) : rnd(3, 7), [1, 0.92, 0.75], big ? 6 : 1.2, 60, null, [rnd(0, W), rnd(80, H + 120)]);
        mo.property("ADBE Transform Group").property("ADBE Position").expression =
          "value + [Math.sin(time * " + rnd(0.3, 0.9).toFixed(2) + " + " + m + ") * " + rnd(20, 60).toFixed(0) + ", -time * " + rnd(8, 26).toFixed(0) + "];";
        opacityExpr(mo, (big ? 18 : 35) + " + " + (big ? 12 : 30) + " * Math.sin(time * " + rnd(0.6, 1.8).toFixed(2) + " + " + m + ");");
      }
    }
    return comp;
  }

  function queue(comp) {
    var item = app.project.renderQueue.items.add(comp);
    var om = item.outputModule(1);
    var t = om.templates, pick = null;
    for (var i = 0; i < t.length; i++) if (/H\.264/i.test(t[i]) && /15/.test(t[i])) { pick = t[i]; break; }
    if (!pick) for (var i2 = 0; i2 < t.length; i2++) if (/H\.264/i.test(t[i2])) { pick = t[i2]; break; }
    if (!pick) throw new Error("no H.264 output template: " + t.join(" | "));
    om.applyTemplate(pick);
    om.file = new File(CLIPS + comp.name + ".mp4");
  }

  app.beginSuppressDialogs();
  try {
    app.newProject();
    for (var i = 0; i < SCENES.length; i++) queue(buildScene(SCENES[i]));
    app.project.save(new File(PROJECT));
  } catch (e) {
    var msg = encodeURIComponent("line " + e.line + " " + e.message).replace(/[\/\\:*?"<>|]/g, "_").slice(0, 180);
    try { app.project.save(new File(ROOT.fsName + "\\ae\\ERROR " + msg + ".aep")); } catch (e2) {}
  }
  app.endSuppressDialogs(false);
  app.project.close(CloseOptions.DO_NOT_SAVE_CHANGES);
  app.quit();
})();
