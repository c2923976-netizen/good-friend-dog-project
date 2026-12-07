// Photoshop: split each scene still into two layers for the After Effects "living photo" clips.
//   subj_<name>.png  the dog (and people) cut out with Select Subject, transparent PNG
//   bg_<name>.png    the background with the subject filled in (Content-Aware Fill)
// Run from PowerShell:  (New-Object -ComObject Photoshop.Application).DoJavaScriptFile("<this file>")
#target photoshop
(function () {
  var ROOT = File($.fileName).parent.parent; // GoodFriendDog_Ad
  var SRC = Folder(ROOT + "/assets/real");
  var OUT = Folder(ROOT + "/assets/ae");
  if (!OUT.exists) OUT.create();
  var NAMES = ["shiba_tag", "bench_phone", "lost_street", "stranger_tap", "reunion"];
  var log = [];
  var c = function (s) { return charIDToTypeID(s); };
  var s = function (s) { return stringIDToTypeID(s); };
  app.displayDialogs = DialogModes.NO;
  app.preferences.rulerUnits = Units.PIXELS;

  function selectSubject() {
    var d = new ActionDescriptor();
    d.putBoolean(s("sampleAllLayers"), false);
    executeAction(s("autoCutout"), d, DialogModes.NO);
  }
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
  function contentAwareFill() {
    var d = new ActionDescriptor();
    d.putEnumerated(c("Usng"), c("FlCn"), s("contentAware"));
    d.putUnitDouble(c("Opct"), c("#Prc"), 100);
    d.putEnumerated(c("Md  "), c("BlnM"), c("Nrml"));
    executeAction(c("Fl  "), d, DialogModes.NO);
  }
  function savePng(doc, file) {
    var o = new PNGSaveOptions();
    o.compression = 6;
    doc.saveAs(file, o, true, Extension.LOWERCASE);
  }

  for (var i = 0; i < NAMES.length; i++) {
    var n = NAMES[i];
    try {
      var doc = app.open(File(SRC + "/" + n + ".png"));
      if (doc.mode != DocumentMode.RGB) doc.changeMode(ChangeMode.RGB);
      if (doc.bitsPerChannel != BitsPerChannelType.EIGHT) doc.bitsPerChannel = BitsPerChannelType.EIGHT;
      doc.flatten();
      var bgLayer = doc.activeLayer;

      // 1. cut out the subject
      selectSubject();
      executeAction(c("CpTL"), undefined, DialogModes.NO); // layer via copy
      var subj = doc.activeLayer;
      bgLayer.visible = false;
      savePng(doc, File(OUT + "/subj_" + n + ".png"));
      bgLayer.visible = true;

      // 2. background plate: fill where the subject was (a little wider, so no halo is left)
      selectLayerAlpha(); // the cut-out layer's shape becomes the selection
      doc.activeLayer = bgLayer;
      subj.remove();
      doc.selection.expand(16);
      contentAwareFill();
      doc.selection.deselect();
      savePng(doc, File(OUT + "/bg_" + n + ".png"));

      doc.close(SaveOptions.DONOTSAVECHANGES);
      log.push(n + " ok");
    } catch (e) {
      log.push(n + " FAILED line " + e.line + ": " + e.message);
      try { app.activeDocument.close(SaveOptions.DONOTSAVECHANGES); } catch (e2) {}
    }
  }
  return log.join("\n");
})();
