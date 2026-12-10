// 效果后:苹果风格电影的“活照片”剪辑(每场景6秒)。
// 使用 tools/ps_plates.jsx (bg_ <name>.png+ subj_<name>.png在资产/ae中)。
// 每个计算器: 2.5D 推进( 对象移动大于背景 = parlax), 主题
// 呼吸,狗牌, LED 以其模式颜色发光, 加上移动的光(灰、叶、灯、太阳)。
// 保存 ae/living_photos.aep 与资产/ 剪贴/ < name>.mp4 的配置队列设置为 资产/ 剪贴/ < name>.mp4; 与 e
// 运行 : : : : :  AfterFX.exe -noui -r 工具\ 工具ae_living.jsx
//
// - - - - - 初学者指南 - - - - - - - - - - - - - -
// 程序运行程序: Adobe AFort 效果( AE), 视频效果应用。
//   . Jsx 是指 扩展Script - Adobe 的旧版本 JavaScript
//   能够控制 AE: 创建项目, 添加层次, 设置动画。
//   (这与雷契特的JSX无关),我认识他
// 如何运行 : “ 运行 : ” 上线开始 AE, 但没有窗口 (- nui)
//   运行此脚本 (-r)。 或者在 AE 中 : 文件 > 脚本 > 运行脚本文件。
//   运行运行运行运行 tools/ps_plates.jsx 照片店第一,豆需要小豆豆, 豆腐,
// 其产生的效果:5个短短(每短6个),每个场景一个,翻转
//   照片上还带着温柔的动作 画成"活的照片"
//
// 主要想法:
// - 组成(“comp”):AE的单词是视频时间/镜头。
// - 层: 在一个总线中堆叠的一个项目( 图片、 形状、 光... )。
//   列表中较高层的图层在前面绘制。
// - 一张为合成准备的照片 每场景有两张:,我看看
//   bg_”=删除主题的背景,以及
//   “subj_”= 主题(狗/人)在透明背景中被删除。
// - 帕拉克斯:当相机移动时, 接近事物的移动比远的东西更多。
//   将主题层移动比背景多, 平相, 照片
//   3D (“2.5D”) 感应到
// - 表达式:附于层属性的一小块代码(类似)
//   自动出纳仪用“时间”=秒重新运行每个框架。 、 或 、 或
//   所以"""" So, "So,""""Math.sin使一个价值在前后各居其间, 你把它变成一个圆形的, 你把它变成
//   没有键盘框。 此文件中的大多数动画都是这样完成的。 The Name
//   表达式作为文本字符串在此构建,并提交到 AE。
// - "亚银..."名字是AE的内部, 语言独立的名字
//   属性 (属性)e.g“ 亚行位置 ”, 因此, 剧本用任何 AE 语言工作。
// - 颜色[红色、绿色、蓝色]从0到1(不是0到255)不等。
//
// 整个脚本被包在( 函数 () {...} () 中); - 此运行它
// 并且保持变量的隐私, 以免与 AE 的相冲突。
(function () {
  // GoodFriendDog_Ad (AE 投下带有空格的指令行路径,这样发射器就可以设置 GFD_ROOT)
  // ROOT = 项目文件夹。 通常 : 此脚本的文件夹 (“ 工具 ” ),
  // 然后加一等,一等fileName = 此脚本文件的路径。
  // PLATES = 输入图片, CLIPS = 输出视频, PROJECT = 保存的 AE 文件。
  var ROOT = $.global.GFD_ROOT ? Folder($.global.GFD_ROOT) : File($.fileName).parent.parent;
  var PLATES = ROOT.fsName + "\\assets\\ae\\";
  var CLIPS = ROOT.fsName + "\\assets\\clips\\";
  var PROJECT = ROOT.fsName + "\\ae\\living_photos.aep";
  // 视频设置: 完全的HD大小, 每秒30个框架, 6秒长。
  // 1536 x 1 25 = 920 所以静态完全填满了框架
  var W = 1920, H = 1080, FPS = 30, DUR = 6, S = 125; // 1536×864,1/13时显示的死尸为1536×864

  // 命名颜色 LED 和灯光(红色、绿色、蓝色从0到1),我看
  // GREEN = 朋友/OK 模式,RED = 丢失模式,WARM = 灯光。
  var GREEN = [0.204, 0.78, 0.349], RED = [1, 0.231, 0.188], WARM = [1, 0.78, 0.5], WHITE = [1, 1, 1];

  // 等相像像素 comp 像素( 起始 1 ° 比例尺)
  // 输入: 以1536x864 平方( 1536x864) 测量的 [x, y]e.g照片交换所)。
  // 产出:1920x1080视频中同一地点
  // 静态中心;它被映射到视频的中心。
  function toComp(p) { return [W / 2 + (p[0] - 768) * S / 100, H / 2 + (p[1] - 432) * S / 100]; }

  // SCENES: 每个剪辑的设置。 所有 x/y 位置都是像素
  // 1536x864仍然在1536x864。每个场景:
  //   - 名称与板板的文档名和输出剪出名相符
  //   - 标记所在位置 LED 光亮就放在那里
  //   - 颜色 -, LED 颜色; 脉冲 = “脉冲”(低呼吸)或“blink”(开/关闭) = “脉冲
  //   - 锁定对象的“脚脚”: 它的点, 所以它从中长出来
  //             看上去不像是滑在地上
  //   - 立方体 - 呼吸 - 立方体=主题体膨胀多高,hz =呼吸每秒
  //   bg / fg - 背景/ 主题的推进点 : s = 额外缩放 = = = 额外的缩放 =
  //             6 s, d = 漂移 [x, y], 以像素表示
  //   灯具/bokeh/太阳 - 点点点点点点点
  //   额外 - 增加哪些大气效应(灰尘、叶子、叶
  //             雾、光线漏出、水龙头环...)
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

  // importPng(path):将巴布亚新几内亚的文件引入 AE 项目。
  // 输出: 导入的视频项目
  // 透明边缘被保存, 所以切除边缘没有暗边缘。
  // {{{{抓住(e){{}}=“尝试此选项;如果失败,忽略它”。
  function importPng(path) {
    var it = app.project.importFile(new ImportOptions(new File(path)));
    try { it.mainSource.alphaMode = AlphaMode.STRAIGHT; } catch (e) {}
    return it;
  }

  // 软圆光: 填充的椭圆+高斯模糊, 上加
  // 几乎每光(LED、灯、太阳、尘埃)都用于胶片中的每一个光(LED、灯、太阳、尘埃)。
  // 输入: comb、 层名称、直径( 数字, 或 [宽、 高度] 的直径
  //   oval)、颜色、模糊数量、不透明(%)、父层(或公体), :
  //   位置
  // 将下面的光线混合起来 就像真的光一样,我...,我...,我...,我...,
  // “亲”:“亲”:“光线附在另一层,然后依次于””“双光”“双光
  //   它移动 - e.g和 LED 狗呼吸的时候 狗在狗的狗牌上 狗在狗呼吸的时候 留在狗的狗牌上
  // 输出: 新形状层。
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
    if (parent) l.parent = parent; // 位置之前设置位置, 位置在父( 脚) 像素中
    l.property("ADBE Transform Group").property("ADBE Position").setValue(pos);
    l.property("ADBE Transform Group").property("ADBE Scale").setValue([100, 100]);
    l.property("ADBE Transform Group").property("ADBE Opacity").setValue(opacity);
    return l;
  }
  // 圆环: 喜欢发光, 但有一个概括的圆圈( 开始) 而不是一个填充的圆圈。
  // 用来做狗牌上分布的"图纸"环,我用它来做,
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
  // opacityExpr:将表达式附加到层不透明(shottcuter)上。
  // rnd(a,b):a和b之间的随机数字 -- 使用以粉尘、
  //   叶和布基叶都略有不同,看起来自然。
  function opacityExpr(l, expr) { l.property("ADBE Transform Group").property("ADBE Opacity").expression = expr; }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  // buildScene(c):从一个SCENES条目中建立一个完整的计算器。
  // 将图层从下加到上: 背景、 背景灯、 树枝、 树
  // 主题, LED,然后在前面亮灯。输出:完成的计算。
  function buildScene(sc) {
    var comp = app.project.items.addComp(sc.name, W, H, 1, DUR, FPS);
    comp.bgColor = [0, 0, 0];
    var bgItem = importPng(PLATES + "bg_" + sc.name + ".png");
    var fgItem = importPng(PLATES + "subj_" + sc.name + ".png");

    // 背景板: 慢推 + 漂: 慢推
    // 平整时间(时间,0, 持续时间, 0, 1) = p 平滑从 0 到 1 宽度
    // 剪剪剪剪剪。 缩放从 1 { 增加到 sc.bg.s; “值” = 开始
    // 位置,加上小漂移。
    var bg = comp.layers.add(bgItem);
    bg.name = "background";
    var bt = bg.property("ADBE Transform Group");
    bt.property("ADBE Scale").expression = "var p = ease(time, 0, thisComp.duration, 0, 1); var s = " + S + " + " + sc.bg.s + " * p; [s, s];";
    bt.property("ADBE Position").expression = "var p = ease(time, 0, thisComp.duration, 0, 1); value + [" + sc.bg.d[0] + " * p, " + sc.bg.d[1] + " * p];";

    // 属于背景的光线( 随其移动)
    // 街道灯:每闪烁灯;噪音()=平滑随机;
    // seedRandom 使"随机"在每一个变形上都是一样的,你觉得呢?,我感觉很怪,我感觉很
    if (sc.lamps) {
      for (var i = 0; i < sc.lamps.length; i++) {
        var lp = glow(comp, "lamp " + (i + 1), i === 0 ? 70 : 34, WARM, i === 0 ? 22 : 12, 70, bg, sc.lamps[i]);
        opacityExpr(lp, "seedRandom(" + (i + 3) + ", true); 55 + 30 * noise(time * 6 + " + i * 7 + ") + (random() < 0.5 ? 10 : 0) * Math.sin(time * 23 + " + i + ");");
      }
    }
    // Bokeh=无焦点的软光圈;它们慢慢闪烁。
    // 第四个人都是红酒,我...,我...
    if (sc.bokeh) {
      for (var j = 0; j < sc.bokeh.length; j++) {
        var bk = glow(comp, "bokeh " + (j + 1), rnd(26, 44), j % 4 === 3 ? [1, 0.45, 0.4] : WARM, 10, 50, bg, sc.bokeh[j]);
        opacityExpr(bk, "30 + 30 * Math.sin(time * " + rnd(1.2, 2.6).toFixed(2) + " + " + (j * 1.7).toFixed(2) + ");");
      }
    }
    // 雾:四大,非常模糊, 微蓝灰色的卵子漂在侧道, 水
    // 额外检查意味着
    // "如果雾这个词出现在现场的外表"里 说"""""
    if (sc.extras.join(",").indexOf("fog") >= 0) {
      for (var f = 0; f < 4; f++) {
        var fg1 = glow(comp, "fog " + (f + 1), [rnd(900, 1300), rnd(160, 240)], [0.55, 0.62, 0.78], 120, 14, null, [rnd(200, 1700), rnd(640, 980)]);
        fg1.property("ADBE Transform Group").property("ADBE Position").expression = "value + [time * " + rnd(14, 30).toFixed(1) + " * " + (f % 2 ? 1 : -1) + ", 0];";
      }
    }
    // 叶子:七只棕色的小卵巢 掉下来, 左右旋转, 转动
    // 正常混合(不是添加),因为叶子是固体的,不是光。
    if (sc.extras.join(",").indexOf("leaves") >= 0) {
      for (var k = 0; k < 7; k++) {
        var lf = glow(comp, "leaf " + (k + 1), [rnd(14, 22), rnd(7, 10)], [0.78, 0.5, 0.2], 1.2, 85, null, [rnd(150, 1100), rnd(-200, 300)]);
        lf.blendingMode = BlendingMode.NORMAL;
        lf.property("ADBE Transform Group").property("ADBE Position").expression =
          "value + [Math.sin(time * " + rnd(1.2, 2.2).toFixed(2) + " + " + k + ") * " + rnd(25, 45).toFixed(0) + " + time * " + rnd(10, 30).toFixed(0) + ", time * " + rnd(70, 120).toFixed(0) + "];";
        lf.property("ADBE Transform Group").property("ADBE Rotate Z").expression = "Math.sin(time * " + rnd(1.5, 3).toFixed(2) + " + " + k + ") * 60 + time * " + rnd(-60, 60).toFixed(0) + ";";
      }
    }

    // 主题:生长速度比背景快一点, 固定在脚上,呼吸
    // 锁定点是圆周围的层尺度; 设定为
    // 呼吸部分(连弦波)加一个 来
    // 很小的膨胀 - 身高比宽大,像胸部呼吸。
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

    // 狗牌 LED:一个小亮亮核心和一个宽光环,以模式颜色,围绕主题
    // 体积和软软度不断增大的三层(核心、光环、溢出层)
    // 可见光光
    // (0比1);每一层都变成自己的不透明。
    var core = glow(comp, "LED core", 22, sc.color, 3, 100, fg, sc.led);
    var halo = glow(comp, "LED halo", 150, sc.color, 34, 70, fg, sc.led);
    var spill = glow(comp, "LED spill", 380, sc.color, 110, 30, fg, sc.led);
    var wave = sc.pulse === "blink"
      ? "var p = (time * 1.4) % 1; var on = p < 0.5 ? Math.sin(p / 0.5 * Math.PI) : 0;"   // 红色: 亮开/ 关闭闪烁
      : "var on = 0.5 + 0.5 * Math.sin(time * 2 * Math.PI * 0.6);";                        // 绿色: 慢呼吸脉冲
    opacityExpr(core, wave + " 35 + 65 * on;");
    opacityExpr(halo, wave + " 10 + 80 * on;");
    opacityExpr(spill, wave + " 5 + 40 * on;");

    // 录音环:2个环从 LED 淡去,重复
    // 每1.6秒,第二秒,在1秒后面0.8秒。
    if (sc.extras.join(",").indexOf("tapRings") >= 0) {
      for (var r = 0; r < 2; r++) {
        var rg = ring(comp, "tap ring " + (r + 1), 40, [1, 0.85, 0.85], 3, fg, sc.led);
        rg.property("ADBE Transform Group").property("ADBE Scale").expression =
          "var p = ((time + " + (r * 0.8) + ") % 1.6) / 1.6; var s = 100 + 520 * p; [s, s];";
        opacityExpr(rg, "var p = ((time + " + (r * 0.8) + ") % 1.6) / 1.6; 70 * (1 - p) * Math.min(1, p * 8);");
      }
    }

    // 灯光在一切面前
    var ex = sc.extras.join(",");
    // 光泄漏: 左上角的 热橙色亮光
    // 慢慢的漫步,就像阳光照到镜头,我看到了,我看到了,我
    if (ex.indexOf("leakTopLeft") >= 0) {
      var lk = glow(comp, "light leak", [1300, 900], [1, 0.62, 0.25], 260, 30, null, [180, 60]);
      lk.property("ADBE Transform Group").property("ADBE Position").expression = "value + [Math.sin(time * 0.6) * 90, Math.cos(time * 0.45) * 40];";
      opacityExpr(lk, "26 + 10 * Math.sin(time * 0.9);");
    }
    // 太阳:太阳的光亮,阳光的光亮,加上薄的水平线
    // 都轻轻地脉冲
    if (sc.sun) {
      var sp = toComp(sc.sun);
      var sunL = glow(comp, "sun glow", 420, [1, 0.75, 0.42], 120, 45, null, sp);
      opacityExpr(sunL, "40 + 12 * Math.sin(time * 1.1);");
      var streak = glow(comp, "sun streak", [1700, 10], [1, 0.8, 0.55], 8, 22, null, sp);
      streak.property("ADBE Transform Group").property("ADBE Position").expression = "value + [Math.sin(time * 0.5) * 40, 0];";
      opacityExpr(streak, "18 + 8 * Math.sin(time * 0.8);");
    }
    // 时空:34个微小的斑点 向上飘浮,在光线下摇摆,我看到了
    // 第五个人更大,更模糊(更接近相机)。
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

  // 队列( comiten (comp): 添加到 AE 的 Render Quue (视频列表列表)
  // 并设定输出:资产/剪贴板中的 H. 264 MP4 文件。
  // 输出模板名称在 AE 版本中不同,因此它会搜索
  // 列表:首先,H. 264, 其名称为“15”(比特率预设),
  // 其它任何 H. 264 ; 如果没有 H. 264 ; 如果不存在, 则以错误停止。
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

  // ---------- 主要步骤 ----------
  // 关闭弹出对话框( 没有人在 - nui 模式下点击它们)。
  // 然后:新建空工程, 建立+队列, 保存工程。
  // 影片稍后由Aender(AE的指令线传输器)播放
  // 读取保存的项目。
  // 如果发生任何故障,错误文本会被放入文件 NAME
  // 那样就可以在没有AE窗口的情况下看到 来 来 来 来 来 来 来 来 来 来 来
  // 最终,AE结束项目并退出。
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
