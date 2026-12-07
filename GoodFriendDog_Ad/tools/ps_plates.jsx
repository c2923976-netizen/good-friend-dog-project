// Photoshop: split each scene still into two layers for the After Effects "living photo" clips.
//   subj_<name>.png  the dog (and people) cut out with Select Subject, transparent PNG
//   bg_<name>.png    the background with the subject filled in (Content-Aware Fill)
// Run from PowerShell:  (New-Object -ComObject Photoshop.Application).DoJavaScriptFile("<this file>")
//
// ---------- Beginner's guide ----------
// Which program runs it: Adobe Photoshop. ".jsx" = ExtendScript, Adobe's
//   older JavaScript that can control Photoshop like a robot user.
// How to run: the PowerShell line above asks Photoshop to run this file,
//   or in Photoshop use File > Scripts > Browse... and pick this file.
//   Run it BEFORE tools/ae_living.jsx, which uses the PNGs it makes.
// Why: to make a flat photo look 3D in After Effects, the subject and the
//   background must move separately. So each photo is split into two:
//   the subject alone, and the background with a hole-free gap where the
//   subject was (otherwise a "ghost" copy would show when the subject moves).
// Input:  assets/real/<name>.png  (5 scene stills)
// Output: assets/ae/subj_<name>.png and assets/ae/bg_<name>.png
//
// Key idea - "Action Manager" code: some Photoshop features (Select
// Subject, Content-Aware Fill) have no simple script command. Instead we
// send the same low-level message Photoshop's own menus send:
// an ActionDescriptor (a bag of settings) plus executeAction("command").
// The short 4-letter codes like "Chnl" (channel) or "Fl  " (fill) are
// Photoshop's internal IDs for those commands and settings.
//
// "#target photoshop" (next line) tells Adobe's tools which app this
// script is for. The (function () { ... })(); wrapper runs the script at
// once and keeps its variables private.
#target photoshop
(function () {
  // ROOT = project folder (this script's folder, one level up).
  // SRC = where the original stills are; OUT = where the plates go
  // (created if missing). NAMES = the 5 scenes to process.
  var ROOT = File($.fileName).parent.parent; // GoodFriendDog_Ad
  var SRC = Folder(ROOT + "/assets/real");
  var OUT = Folder(ROOT + "/assets/ae");
  if (!OUT.exists) OUT.create();
  var NAMES = ["shiba_tag", "bench_phone", "lost_street", "stranger_tap", "reunion"];
  // log = a list of "ok" / "FAILED" lines, returned at the end as a report.
  var log = [];
  // c() and s() are shortcuts that turn a 4-letter code (c) or a word ID (s)
  // into the number Photoshop actually uses for that command/setting.
  var c = function (s) { return charIDToTypeID(s); };
  var s = function (s) { return stringIDToTypeID(s); };
  // No pop-up dialogs (the script must run unattended); measure in pixels.
  app.displayDialogs = DialogModes.NO;
  app.preferences.rulerUnits = Units.PIXELS;

  // selectSubject(): Photoshop's AI "Select > Subject" - selects the
  // dog/people in the picture automatically.
  function selectSubject() {
    var d = new ActionDescriptor();
    d.putBoolean(s("sampleAllLayers"), false);
    executeAction(s("autoCutout"), d, DialogModes.NO);
  }
  // selectLayerAlpha(): select exactly the non-transparent pixels of the
  // current layer (same as Ctrl+clicking a layer thumbnail).
  // Here: turns the cut-out subject's outline back into a selection.
  function selectLayerAlpha() {
    var d = new ActionDescriptor();
    var r = new ActionReference();
    r.putProperty(c("Chnl"), c("fsel"));
    d.putReference(c("null"), r);
    var r2 = new ActionReference();
    r2.putEnumerated(c("Chnl"), c("Chnl"), c("Trsp"));
    d.putReference(c("T   "), r2);
    executeAction(c("setd"), d, DialogModes.NO);
  }
  // contentAwareFill(): Edit > Fill > Content-Aware, at 100% opacity.
  // Photoshop invents believable background to fill the selected area.
  function contentAwareFill() {
    var d = new ActionDescriptor();
    d.putEnumerated(c("Usng"), c("FlCn"), s("contentAware"));
    d.putUnitDouble(c("Opct"), c("#Prc"), 100);
    d.putEnumerated(c("Md  "), c("BlnM"), c("Nrml"));
    executeAction(c("Fl  "), d, DialogModes.NO);
  }
  // savePng(doc, file): save the visible layers as a PNG copy
  // (the "true" = save as a copy, so the open document is not changed).
  // PNG keeps transparency, which the subject cut-out needs.
  function savePng(doc, file) {
    var o = new PNGSaveOptions();
    o.compression = 6;
    doc.saveAs(file, o, true, Extension.LOWERCASE);
  }

  // Main loop: process each scene still in turn. try/catch means one bad
  // picture is logged as FAILED and the others still get done.
  for (var i = 0; i < NAMES.length; i++) {
    var n = NAMES[i];
    try {
      // Open the still and normalise it: RGB colour, 8 bits per channel,
      // one single layer (flatten) - the commands below expect that.
      var doc = app.open(File(SRC + "/" + n + ".png"));
      if (doc.mode != DocumentMode.RGB) doc.changeMode(ChangeMode.RGB);
      if (doc.bitsPerChannel != BitsPerChannelType.EIGHT) doc.bitsPerChannel = BitsPerChannelType.EIGHT;
      doc.flatten();
      var bgLayer = doc.activeLayer;

      // 1. cut out the subject
      // Select the subject, copy it to its own new layer, hide the
      // background, and save -> a PNG with only the subject on transparency.
      selectSubject();
      executeAction(c("CpTL"), undefined, DialogModes.NO); // layer via copy
      var subj = doc.activeLayer;
      bgLayer.visible = false;
      savePng(doc, File(OUT + "/subj_" + n + ".png"));
      bgLayer.visible = true;

      // 2. background plate: fill where the subject was (a little wider, so no halo is left)
      // Steps: select the subject's shape, switch to the background, delete
      // the subject layer, grow the selection by 16 px, fill it, save.
      selectLayerAlpha(); // the cut-out layer's shape becomes the selection
      doc.activeLayer = bgLayer;
      subj.remove();
      doc.selection.expand(16);
      contentAwareFill();
      doc.selection.deselect();
      savePng(doc, File(OUT + "/bg_" + n + ".png"));

      // Close without saving, so the original still is never changed.
      doc.close(SaveOptions.DONOTSAVECHANGES);
      log.push(n + " ok");
    } catch (e) {
      log.push(n + " FAILED line " + e.line + ": " + e.message);
      try { app.activeDocument.close(SaveOptions.DONOTSAVECHANGES); } catch (e2) {}
    }
  }
  // The report (one line per scene) is returned to whoever ran the script,
  // e.g. printed in PowerShell.
  return log.join("\n");
})();
