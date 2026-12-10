// 照片店:将每一场景分成两层,"活照片"片段。
//   suj_ <name>. png 狗( 和人) 使用“ 选择对象” 透明 PNG 切除
//   bg_ <name>.png 背景, 包含填充主题( 内容- 软件填充)
// 从 PowerShell 运行 : (新对象 - 对象 - 对象 Photoshop.Application).DoJavaScriptFile("<this file>")
//
// - - - - - 初学者指南 - - - - - - - - - - - - - -
// 其程序运行于 Adobe 照片商店
//   年龄 JavaScript 能够像机器人用户一样控制光电站,你这人,你这人
// 如何运行 : PowerShell 上方的 Powershell 线要求 Photoshop 运行此文件 :
//   或用文件 " 文件 " 脚本 " 浏览... 并选择此文件。
//   跑之前跑过跑过之前 tools/ae_living.jsx使用它制造的PNGs 使用它制造的PNGs
// 为何: 将平平的照片 拍成3D 效果后、主题和
//   背景必须分开移动。 所以每张照片将分为两张 :
//   和背景的无洞空白,
//   主题是( 否则, 当主题移动时会显示“ 鬼” 副本 )。
// 输入:资产/不动产/ <name>.png(5个现场静态)
// 输出: 资产/ae/subj_ <name>.png 和资产/ae/bg_ <name>.p
//
// 关键概念 - “ 行动经理” 代码: 一些光商店特征( 选择
// 主题, 内容- 软件软件填充) 没有简单的脚本命令。 相反, 我们
// 发送相同的低级别信息 照片店自己的菜单发送:
// a 行动描述符( 设置包) + executeAction(指挥) 草 草 草 草 草 草 草 草 草 草 草 草 草 草
// 短4字母代码,如“Chnl”(通道)或“Fl”(填充),为
// 照片店内部的 用于这些指令和设置的证件。
//
// 」(下行),水工具告诉Adobe的工具,这个工具
// 脚本是用于。 (函数 (%%%%%%%%%%%%%%%%%%%%%%%%%%%%
// 并且保持变量的隐私。
#target photoshop
(function () {
  // ROOT = 项目文件夹( 此脚本文件夹, 向上一级 )。
  // SRC = 原静态位置;OF = 板块去的地方
  // NAMES = 5 场景处理。 : :
  var ROOT = File($.fileName).parent.parent; // GoodFriendDog_Ad
  var SRC = Folder(ROOT + "/assets/real");
  var OUT = Folder(ROOT + "/assets/ae");
  if (!OUT.exists) OUT.create();
  var NAMES = ["shiba_tag", "bench_phone", "lost_street", "stranger_tap", "reunion"];
  // log = "ok" / "FAILED" 线条的列表,以报告方式在结尾处返回。
  var log = [];
  // (c)和 s() 是转换4字母代码(c)或单词代号(s)的快捷键
  // 用于该命令/设置的实际用途的光电站数量。
  var c = function (s) { return charIDToTypeID(s); };
  var s = function (s) { return stringIDToTypeID(s); };
  // 没有弹出对话框( 脚本必须运行而不注意); 测量为像素。
  app.displayDialogs = DialogModes.NO;
  app.preferences.rulerUnits = Units.PIXELS;

  // selectSubject(:) 摄影店的AI “选择对象”——选择,
  // 照片中自动出现狗/狗/人。
  function selectSubject() {
    var d = new ActionDescriptor();
    d.putBoolean(s("sampleAllLayers"), false);
    executeAction(s("autoCutout"), d, DialogModes.NO);
  }
  // selectLayerAlpha(): 精确选择不透明的像素: : 精确选择
  // 当前层( 与单击图层缩略图的 Ctrl+ 相同)。
  // 这里: 将切除主题的大纲 转换为选择。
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
  // contentAwareFill(:) 编辑 " 填充 " 内容-软件,以 / 透明。
  // 光电店发明了可信赖的背景,以填充选定区域。
  function contentAwareFill() {
    var d = new ActionDescriptor();
    d.putEnumerated(c("Usng"), c("FlCn"), s("contentAware"));
    d.putUnitDouble(c("Opct"), c("#Prc"), 100);
    d.putEnumerated(c("Md  "), c("BlnM"), c("Nrml"));
    executeAction(c("Fl  "), d, DialogModes.NO);
  }
  // savePng(文件, 博士): 将可见层另存为 PNG 副本
  // (“ true” = = 另存为副本,这样打开的文档就不会更改)。
  // 巴布亚新几内亚保持透明度,这是问题截断时的需要。
  function savePng(doc, file) {
    var o = new PNGSaveOptions();
    o.compression = 6;
    doc.saveAs(file, o, true, Extension.LOWERCASE);
  }

  // 主环环: 处理每个场景仍然依次进行
  // 图片被登录为 FAILED, 其他的仍然可以完成。
  for (var i = 0; i < NAMES.length; i++) {
    var n = NAMES[i];
    try {
      // 张开静静的,并使它正常化:, 开开开静静的, 并使它正常化:, 开 RGB 颜色, 每个频道 8 比特, 颜色, 每个频道 8 比特, 颜色, 每个频道 8 比特,
      // 单层( 平面) - 下面的命令会预计到。
      var doc = app.open(File(SRC + "/" + n + ".png"));
      if (doc.mode != DocumentMode.RGB) doc.changeMode(ChangeMode.RGB);
      if (doc.bitsPerChannel != BitsPerChannelType.EIGHT) doc.bitsPerChannel = BitsPerChannelType.EIGHT;
      doc.flatten();
      var bgLayer = doc.activeLayer;

      // 1. 删去主题
      // 选择主题,复制到新层,隐藏
      // 保存 - > 仅以透明为主题的巴布亚新几内亚。
      selectSubject();
      executeAction(c("CpTL"), undefined, DialogModes.NO); // 通过副本通过树层
      var subj = doc.activeLayer;
      bgLayer.visible = false;
      savePng(doc, File(OUT + "/subj_" + n + ".png"));
      bgLayer.visible = true;

      // 2. 背景板:填上主题所在的位置(再宽一点,所以没有光环)
      // 步骤:选择对象的形状,切换到背景,删除,请选择,请选择
      // 主题层,将选择增加16 px,填充,保存。
      selectLayerAlpha(); // 剪切层的形状成为选择
      doc.activeLayer = bgLayer;
      subj.remove();
      doc.selection.expand(16);
      contentAwareFill();
      doc.selection.deselect();
      savePng(doc, File(OUT + "/bg_" + n + ".png"));

      // 几乎没有保存, 所以原版还是没有改变。
      doc.close(SaveOptions.DONOTSAVECHANGES);
      log.push(n + " ok");
    } catch (e) {
      log.push(n + " FAILED line " + e.line + ": " + e.message);
      try { app.activeDocument.close(SaveOptions.DONOTSAVECHANGES); } catch (e2) {}
    }
  }
  // 报告(每场一行)将归还给执行剧本的任何人,
  // e.g印刷在Powershell上。
  return log.join("\n");
})();
