// =====================================================================================
// bgm.js — Good Friend Dog 完全以代码写成的背景音乐,我...,我...,我...,我...............
// =====================================================================================
// 这份档案是用来
//   它为影片创建了74秒的音速音轨。 没有音频文件:
//   便条,鼓和呼呼声是合成的(用简单的波浪和噪音制成的),就在这里。
//   意思是下载不值 许可证不值 下水道不值 下水道
//
// 如何与其它文件
//   - ad_apple.html 以 < src=\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\\bgm.js“>。装入它不会产生
//     任何声音; 它只向页面添加两个函数 : 、 和 、 和 window.composeBGM 和和 window.bgmToWav.
//   - ad_apple.html 调 调 调 电话 composeBGM() 当页面加载时, 保存完成的音乐,
//     并按相片播放
//   - tools/record.js (与 -- bgm运行) 询问页面 bgmToWav保存音乐
//     以.wav文件的形式, 自动保存。
//   您从不自行运行此文件。 打开 ad_apple.html 内 Chrome 并且用它来供你们使用。
//
// 主要项目(用普通英语)
//   - 网络音频 API:在浏览器中安装一套构件,用于发出声音。
//     您创建“ 节点” (一个能产生音调的振动器, 以及能改变音量的增益),
//     过滤器可以改变亮度,... 和连接它们,就像吉他脚踏板和电缆。
//     链链中最后一个节点是 ctx.destination (发言者或这里的录音)。
//   - 离线AudioCtext: 网络音频“ 学习”, 不播放现场。 它计算
//     计算机能最快的全片并手拿回完成的音频。 这是
//     并且每次播放时结果完全相同。
//   - 音频缓冲:在存储中保存的已完成音频:每个频道的长长数字列表。
//   - 抽样率(SR):有多少数字表示音响的秒数:每秒48 000
//     视频的标准。
//   - BPM(每分钟播放一曲):音乐的速度
//     4节拍成一个"巴" 所以一节拍成2节 来 来
//   - MIDI注注号:钢琴键数标准方法。,每架,
//     上一级是下一个键(一个半通),A4=69是注440赫兹。,请
//   - 频率(赫兹):音波振动每秒多少次。 = 高音。
//     向上移动12 个半通( 1 八进制) 使频率翻倍。
//   - 信封:笔记的音量随时间变化: 开始的速度( 攻击), :
//     钢琴笔记迅速响起,慢慢消逝;花和木偶的音符也慢慢消逝(降色/释放)。,钢琴
//     一种垫子轻轻地在垫子上膨胀。信封是同一个波像不同的仪器一样发出声音的原因。
//   - 等待/承诺: 需要一点时间,承诺就是 """,我说:""""I.O.U"为
//     后会到达的结果。“ 自动” 函数总是返回一个承诺, 并且
//     里面的"等待"的意思是"在这里暂停 直到结果到达,然后继续",我...,我...,我...,我...
//
// 音乐计划
// C大调120 BPM: 节拍为0.5秒, 酒吧为2秒, 电影的剪裁就在这个网格上。
//   感应到钢琴、垫、双注"你好"的、狗会的马林巴,喂喂喂喂喂喂喂
//   4-6 8-14 s 构建狗牌显示:低音、摇晃、拍拍、拍拍、立体跳入
//   7 - 21 14 - 44 方形主要模式. 拼图:踢、拍、低拍、低音、钢琴刺、玛林巴、钟钩
//   22 -28 44 - 58 s 幼狗丢失:鼓鼓、钢琴和垫板;希望陌生人,迷失模式的心跳
//   29 - 33 条 29 - 33 58 - 68 升起重聚和每天: 整排的曲曲曲,最大
//   牌牌上一个大CCCC 牌, 又变, 消失
// window.composeBGM(a) “承诺”`AudioBuffer>; 和 ; ; ; ; ; ; ; ; ; window.bgmToWav(缓冲) 布(16位WAV) Name Name Name Name Name
//
// 整个文件被包裹在“ (( 函数 () { { } () ) ” 中。 此代码一直运行, 代码一直运行
// 并保持所有助手姓名(SR、n、hz、...)的私密,以便他们不能与
// 页面中使用的名称。只有两个窗口。
(function () {
  // SR=抽样率(每秒数字),LEN=每秒的碎片长度,
  // BAR = 1巴的长度,秒数(4节x0.5秒,120 BPM)。
  const SR = 48000, LEN = 74, BAR = 2;
  // 每张注解字母在八进制中,C上方有几分音(钢琴键),每张注解字母在八进制中。
  const NOTE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  // (“ E4 ”) 将注名转换为 MIDI 注解编号, 这样分数可以作为可读名称写入。
  //   写法为:字母A-G、可选的“#”(sharp,+1)或“b”(place,-1),然后是八位数。
  //   数字=12×(octave+1)+信函的折叠(+1/-1用于尖/平)。
  //   示例:C4 = 12 × 5 + 0 = 60 (中C)。
  const n = (s) => { const m = /^([A-G])(#|b)?(\d)$/.exec(s); return 12 * (+m[3] + 1) + NOTE[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0); };
  // hz( MIDI) 将 MIDI 注释编号转换为 Hz 频率( 每秒振动)。
  //   A4(69)为440赫兹。每个半通将频率乘以第12根2的频率乘以第12根2
  //   12 个半硝酸酯(一八) 完全加倍。 例如:hz(81) = 880 赫兹(A5)。
  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

  // 歌歌用量为四张(C大、G大、A小、F大:经典的“流行”Ch24)。
  // 每张曲目,每部乐器的音符都是用手摘的, 因而它们听起来很合得来:, 来,来,
  //   Bass - 单低根音符( 切德的“ 基金会 ” )
  //   钢琴 -- -- 键盘中间的三个音符
  //   软背景洗涤的宽度、低价发票
  //   === an chord 一次弹出一个音符)
  //   钩- 钟声旋律的四高音符 听着的调子人们记得
  const CHORDS = {
    C: { bass: "C2", piano: ["C4", "E4", "G4"], pad: ["C3", "G3", "E4"], arp: ["C4", "G4", "C5", "E5"], hook: ["E5", "G5", "C6", "G5"] },
    G: { bass: "G2", piano: ["B3", "D4", "G4"], pad: ["G2", "D3", "B3"], arp: ["G3", "D4", "G4", "B4"], hook: ["D5", "G5", "B5", "A5"] },
    Am: { bass: "A2", piano: ["C4", "E4", "A4"], pad: ["A2", "E3", "C4"], arp: ["A3", "E4", "A4", "C5"], hook: ["C5", "E5", "A5", "G5"] },
    F: { bass: "F2", piano: ["C4", "F4", "A4"], pad: ["F2", "C3", "A3"], arp: ["F3", "C4", "F4", "A4"], hook: ["C5", "F5", "A5", "G5"] },
  };
  // PROG = chword 进步: 每个酒吧中哪个 chword 播放按顺序顺序。
  // 每巴1ch24(37条=74秒)。b 开始于b × 2秒。
  const PROG = [
    "C", "G", "Am", "F",                                   // 内内演
    "C", "G", "F",                                         // 建筑建设
    "C", "G", "Am", "F", "C", "G", "Am", "F",              // 主主 1
    "C", "G", "Am", "F", "C", "G", "F",                    // 主 2 (最后一条排出)
    "Am", "F", "C", "G", "Am", "F", "G",                   // 投标
    "C", "G", "Am", "F", "G",                              // 升升
    "C", "C", "C",                                         // 结束
  ];
  // (b) 部分表示歌词b b 属于哪个部分, 以便每个乐器可以决定
  // 是否播放和播放的音量有多高。 条形数字符合文件顶部的计划。
  const section = (b) => b <= 3 ? "intro" : b <= 6 ? "build" : b <= 14 ? "main1" : b <= 21 ? "main2" : b <= 28 ? "tender" : b <= 33 ? "lift" : "end";
  const HOOK_SLOTS = [0, 2, 5, 7];               // 钟钩8个注位(一个对齐的“da da da da da da da da da da da da
  const ARP = [0, 1, 2, 3, 2, 1, 2, 3];          // 麻林巴图案 超过chord的笔记
  // 7个“投标”栏(22-28栏)的一注钢琴旋律:每栏一个顶级注。
  const TENDER_TOP = ["E5", "C5", "G5", "D5", "E5", "A5", "B4"];

  // ===================================================================================
  // composeBGM 造出并制作了整首歌,我...,我...,我...,
  //   输入: 无。 输出: 给予音频缓冲( 音响音乐完成) 的承诺。
  //   步骤:1) 设立混合服务台,2) 界定文书,3) 安排,包括:, 为, 为,为,
  //   4) 让它全部关闭 5) 使声音保持一致 10)\fn方正黑体简体\fs18\b1\bord
  // ===================================================================================
  window.composeBGM = async function () {
    // 离线“学习”:2个通道(立体声),SRxLEN长样本,每秒在SR样本处。
    const ctx = new OfflineAudioContext(2, SR * LEN, SR);

    // 混合:频道 巴士 压缩机 主人 ; 多数频道发送的回响器 ~ ~ ~ ~
    // 这是一个小型虚拟混合台, 就像录音室里一样:,
    //   每个仪器都有自己的“通道”(音量+左/右位置) ++所有频道
    //   在一个"巴士"上遇到一个压缩机 将大音调调出 输出。
    // 压缩机稍微调低最响亮的时刻(比16) dB,按3-1比率计算),
    // 所以鼓和大圆圆圆的鼓 都不要跳出来 混合的鼓和大圆圆圆的鼓 感觉粘在一起了
    //   0.05 s = 其反应速度;释放0.15 s = 其释放速度。
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.005; comp.release.value = 0.15;
    const master = ctx.createGain();
    comp.connect(master); master.connect(ctx.destination);
    // 母体: 完整(1)至71.5秒, 然后直向下淡到最后的静音 (0)。
    master.gain.setValueAtTime(1, 0); master.gain.setValueAtTime(1, 71.5); master.gain.linearRampToValueAtTime(0, LEN);
    const bus = ctx.createGain(); bus.connect(comp);
    // Reverb(一个房间的回声)。 “ 融合者” 使任何声音感觉它是否被玩在
    // 由“ impulse” 录音描述的 房间; 这里的脉冲是由 脉冲在
    // 此文件底部( 28- 秒软室)。 频道发送一些声音到
    // verbIn;回声来自 verbOut 并加入混合组合 在压缩机。
    const verb = ctx.createConvolver(); verb.buffer = impulse(ctx, 2.8);
    const verbIn = ctx.createGain(); const verbOut = ctx.createGain(); verbOut.gain.value = 0.9;
    verbIn.connect(verb); verb.connect(verbOut); verbOut.connect(comp);
    // CHAN( gain, pan, send) 制造一个混音器频道, 并返回输入。
    //   增益=音量(0.1),泛 = 左/右位置(左1, 中0, 右+1),
    //   发送 = 流动值( 0 = 干, 无回声)。
    // 然后仪器将其声音连接到返回的节点上。
    function chan(gain, pan, send) {
      const g = ctx.createGain(); g.gain.value = gain;
      const p = ctx.createStereoPanner(); p.pan.value = pan;
      g.connect(p); p.connect(bus);
      if (send) { const s = ctx.createGain(); s.gain.value = send; p.connect(s); s.connect(verbIn); }
      return g;
    }
    // 每个仪器一个频道。 数字是混合的平衡, 由耳朵决定 : : :
    // e.g贝斯没有反动(保持低端紧紧),铃和垫子有很多(梦),和子都有很多(梦),豆和子都有很多(梦
    // 玛林巴左坐一点 铃声右一点 以免他们发生冲突 来 来 来
    const PIANO = chan(0.55, -0.05, 0.28), PAD = chan(0.1, 0, 0.45), MARIMBA = chan(0.22, -0.3, 0.25), BELL = chan(0.2, 0.3, 0.45);
    const BASS = chan(0.42, 0, 0), KICK = chan(0.85, 0, 0.03), CLAP = chan(0.32, 0.05, 0.3), SNAP = chan(0.25, -0.15, 0.35);
    const SHAKER = chan(0.1, 0.35, 0.05), HAT = chan(0.07, -0.25, 0.05), FX = chan(0.16, 0, 0.3);

    // 两秒钟的"白色噪音"(在-1和1-1-音频音频变换的无线电)他的号码,
    // 过滤方式不同 变得形形色色 形形色色的鼓声和效果 都不是圆形音符 来点
    // 乳房 摇动器 高跟鞋 和 奶油 奶
    const NOISE = ctx.createBuffer(1, SR * 2, SR);
    { const d = NOISE.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }

    // - 构件 - -
    // 音调(...) 播放一个简单的波, 并用“ 击退” 信封。 大多数乐器都是用这些乐器制造的。
    //   类型 - 波形: "线性"(纯净、软)、 "三角" (亮一点)、 "锯牙" (巴兹)
    //   以 Hz 中的 freq- 投入; t - 开始时间以秒计
    //   超音速 - 最高音量
    //   拖- 它在之后消失的速度有多快( 一个“ 时间常数 ” : 在 拖秒之后大约 6 × 3 秒之后)
    //            音量消失了,所以大一个的塔乌 = 更长的环)
    //   len - 何时关闭显示器; dest - 发送到哪里( 频道)
    //   调发 - 选用小投球, 美分( 0. 100 半通), 以更富的音质
    function tone(type, freq, t, attack, peak, tau, len, dest, detune) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq; if (detune) o.detune.value = detune;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + attack); g.gain.setTargetAtTime(0, t + attack, tau);
      o.connect(g); g.connect(dest); o.start(t); o.stop(t + len);
    }
    // 噪音(...)通过过滤器链,在鼓声和效果上播放白噪音的爆裂。
    //   t, len - 开始时间和长度以秒计
    //   过滤器 - 一组“ 高通” 过滤器列表 [类型、频率、Q] 过滤器相继应用
    //             仅保留高(湿(湿)部分,“带宽”部分,在环绕着的环
    //             频率,Q 设置多么窄。这就是将他的频率变成拍手或握手的原因。
    //   形状 - 绘制音量信封的小函数( )e.g. 击中,然后迅速消失)
    //   发送到
    // 返回它所作的过滤器,以便打电话者可以扫描频率(见下文的起重器)。
    // 开始于噪音的随机点 所以重复点击的声音 听起来不完全一样 听起来很像
    function noise(t, len, filters, shape, dest) {
      const s = ctx.createBufferSource(); s.buffer = NOISE;
      let node = s; const made = [];
      filters.forEach(([type, f, q]) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; node.connect(b); node = b; made.push(b); });
      const g = ctx.createGain(); shape(g.gain, t); node.connect(g); g.connect(dest);
      s.start(t, Math.random() * 0.8); s.stop(t + len);
      return made;
    }
    // 钢琴感觉到:通过暗暗低通道,有几处正弦部分(高方部分先消退) 汤
    //   音符(f)和音符2xf、3xf、4xf(“部分”或)
    //   每一个部分都是一个静静的正弦波 [多声响起,响起多长],这里,每个部分,每个部分,都有一个静静的正弦波,这里
    //   低通路过滤器开始亮(更难播放时会亮),色很快变暗,色更亮, 更亮, 更亮,
    //   低音符响比高音符(“衰变”线)长。。, 低音符响得比
    //   输入: t = 时间,注 = 名称如 C4, vel = 玩得有多辛苦(0. 1), len = 最大长度。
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
    // :将所有事物(如字符串或合成洗)结合在一起的软、暖背景的CH24。
    //   每个注注注是两支锯齿波, 微微地调整了( 7 和+ 7 美分) 和 one resm。小的波
    //   调错会让一个慢速闪烁的合唱团。 1100赫兹的低空通道会让声音消失。
    //   信封: 淡出在“ 攻击” 秒数, 保持长秒数, 然后淡出在0. 8秒数。
    //   输入: t = 开始, 注 = 注释名称列表, len = 需要持有多长时间, vel = 音量。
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
    // marimba: 木木“ plonk ” ( 弹着, 玩玩的角色)。 笔记的正弦值随着
    //   0.16 s, 加上一个非常短的“点击”, 频率为 4x 4x (球棒撞木头)。
    function marimba(t, note, vel) {
      const f = hz(n(note));
      tone("sine", f, t, 0.002, vel, 0.16, 0.9, MARIMBA);
      tone("sine", f * 4, t, 0.001, vel * 0.18, 0.03, 0.2, MARIMBA);
      tone("triangle", f * 2, t, 0.002, vel * 0.12, 0.05, 0.3, MARIMBA);
    }
    // 铃声: 玻璃色的铃声(播放“哈罗”和钩钩旋律)。 与钢琴不同,铃声
    //   内容值不是整数倍数( 2. 76x, 5.4x, 8. 93x)。“ 调子不对”
    //   耳鸣响铃声的内分量 高音声的减速最快 高音声
    function bell(t, note, vel) {
      const f = hz(n(note));
      [[1, 1, 0.5], [2.76, 0.4, 0.18], [5.4, 0.2, 0.08], [8.93, 0.08, 0.04]].forEach(([h, a, tau]) => tone("sine", f * h, t, 0.001, vel * a, tau, 2.5, BELL));
    }
    // Bass: 给予曲曲曲曲曲曲曲曲曲曲曲
    //   信封:快速撞击(6米),它就解决了
    //   至大约半量,然后在 len 秒后快速停止(默认情况下是short “ 被浸泡” 注释)。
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
    // 弹簧速从150赫兹至48赫兹的弦弦,0.11秒。, 下
    //   圆柱是鼓的“ 振动 ”。 上面有一小串高音, 加上击球手的“ 点击 ”。
    function kick(t, vel) {
      const o = ctx.createOscillator(); o.type = "sine";
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.11);
      const g = ctx.createGain(); g.gain.setValueAtTime(vel, t); g.gain.setTargetAtTime(0, t + 0.02, 0.1);
      o.connect(g); g.connect(KICK); o.start(t); o.stop(t + 0.6);
      noise(t, 0.02, [["highpass", 1500]], (p, t0) => { p.setValueAtTime(vel * 0.25, t0); p.setTargetAtTime(0, t0, 0.003); }, KICK);
    }
    // 拍:过滤器噪音击出三乘11米,然后是短尾尾尾尾尾。真正的手拍拍是几下,我拍到,我拍
    //   人(或手)并不完全同步, 三个快速点击模仿了这个。
    function clap(t, vel) {
      noise(t, 0.45, [["highpass", 600], ["bandpass", 1300, 0.8]], (p, t0) => {
        p.setValueAtTime(0, t0);
        [0, 0.011, 0.022].forEach((d) => { p.setValueAtTime(vel, t0 + d); p.setTargetAtTime(0, t0 + d + 0.001, 0.004); });
        p.setValueAtTime(vel * 0.7, t0 + 0.032); p.setTargetAtTime(0, t0 + 0.033, 0.06);
      }, CLAP);
    }
    // 短短的、窄的噪音范围 大约在2600赫兹 加上一点1800赫兹"tick""""""""""""
    function snap(t, vel) {
      noise(t, 0.12, [["bandpass", 2600, 4]], (p, t0) => { p.setValueAtTime(vel, t0); p.setTargetAtTime(0, t0, 0.018); }, SNAP);
      tone("sine", 1800, t, 0.001, vel * 0.3, 0.01, 0.05, SNAP);
    }
    // 摇动器:非常高的噪音, 迅速膨胀和消退, 播放在16个音符上, 以保持时间。
    function shaker(t, vel) {
      noise(t, 0.12, [["highpass", 6500]], (p, t0) => { p.setValueAtTime(0, t0); p.linearRampToValueAtTime(vel, t0 + 0.012); p.setTargetAtTime(0, t0 + 0.012, 0.022); }, SHAKER);
    }
    // 最高的声音,比摇晃器响得更久一点。
    function hat(t, vel) {
      noise(t, 0.3, [["highpass", 7500], ["peaking", 10000, 0.7]], (p, t0) => { p.setValueAtTime(vel, t0); p.setTargetAtTime(0, t0, 0.07); }, HAT);
    }
    // 崩溃时的细胞细胞: 很大一阵高噪音的喷射, 响起。 标记新部分的开始。
    function crash(t, vel, tau = 0.7) {
      noise(t, tau * 5, [["highpass", 3500]], (p, t0) => { p.setValueAtTime(vel, t0); p.setTargetAtTime(0, t0, tau); }, FX);
      noise(t, tau * 6, [["bandpass", 6000, 0.6]], (p, t0) => { p.setValueAtTime(vel * 0.5, t0); p.setTargetAtTime(0, t0, tau * 1.5); }, FX);
    }
    function swell(t0, t1, vel) { // 将细胞细胞倒转成一个挫败的
      noise(t0, t1 - t0, [["highpass", 1500]], (p) => { p.setValueAtTime(0, t0); p.linearRampToValueAtTime(vel, t1 - 0.01); p.setValueAtTime(0, t1); }, FX);
    }
    // 高起 : 以音量和音量从 t0 攀升到 t1 的“ 高气压”
    //   将带子通道过滤器从250赫兹扫到6000赫兹,它从2500赫兹扫到6000赫
    function riser(t0, t1, vel) {
      const [bp] = noise(t0, t1 - t0, [["bandpass", 250, 1.5]], (p) => { p.setValueAtTime(0, t0); p.linearRampToValueAtTime(vel, t1 - 0.02); p.setValueAtTime(0, t1); }, FX);
      bp.frequency.setValueAtTime(250, t0); bp.frequency.exponentialRampToValueAtTime(6000, t1);
    }
    // 下坡者: 与起立者相反: 跌落和消亡的巨人, 来让事情平静下来。
    function downlifter(t0, t1, vel) {
      const [bp] = noise(t0, t1 - t0, [["bandpass", 5000, 1.2]], (p) => { p.setValueAtTime(vel, t0); p.linearRampToValueAtTime(0, t1); }, FX);
      bp.frequency.setValueAtTime(5000, t0); bp.frequency.exponentialRampToValueAtTime(200, t1);
    }
    // 自动: 底卡的深、慢、长子盘(70赫兹跌至42赫兹/1.2秒)被击中。
    function boom(t, vel) {
      const o = ctx.createOscillator(); o.type = "sine";
      o.frequency.setValueAtTime(70, t); o.frequency.exponentialRampToValueAtTime(42, t + 1.2);
      const g = ctx.createGain(); g.gain.setValueAtTime(vel, t); g.gain.setTargetAtTime(0, t + 0.05, 0.7);
      o.connect(g); g.connect(KICK); o.start(t); o.stop(t + 4);
    }

    // 得分 得
    // 上面没有发出任何声音; 函数只描述仪器。 我们在这里写下
    // 工作表音乐 ” : 下面的每个电话都按准确时间将注注在注注中。 Web 音频会记住所有
    // 和 startRendering结尾处将整个订位列表放入缓冲。
    bell(0.25, "G5", 0.35); bell(0.5, "C6", 0.42); // "黑罗"
    // 一次通过一栏(b=数为0..36)的歌曲。
    for (let b = 0; b < PROG.length; b++) {
      // T = 当此栏开始( 秒) 时, c = 此栏的 ch24 注释, se = 我们所在的哪一部分。
      const T = b * BAR, c = CHORDS[PROG[b]], sec = section(b);
      // 酒吧内有方便的计时助手。酒吧有8个八点(每个0.25秒)和
      // 16 16 16注(每张0.125 s.e8(4) = 中间横条,e16(4) = 拍2。
      const e8 = (i) => T + i * 0.25, e16 = (i) => T + i * 0.125;
      // 音乐用4条条的组合来表述,。 phraseEnd 事实在
      // 每一组的第四巴, 额外的踢子在下一句中加了一个小"填充"。
      const phraseEnd = (b - 7) % 4 === 3;

      // 除了结尾(有其自己的chord)之外,所有东西都用在下面下面
      // {...} [ses] 列表选择当前部分的版面页体积( 最优于“ 种子 ” )
      // 鼓声会从鼓声中消失。 第一块栏缓慢地(1.5秒)淡化,打开胶片。
      if (sec !== "end") pad(T, c.pad, BAR + 0.05, { intro: 0.8, build: 0.9, main1: 0.7, main2: 0.7, tender: 1.2, lift: 0.8 }[sec], b === 0 ? 1.5 : 0.35);

      // 钢琴
      //   内幕: 一次一次打一打一次的软Chord, 安静点, 穿过酒吧的中间。 贝斯音符, 贝斯音符
      //           也向上弹出一八(替换(...)) (八进制位数后增加一) : "C2" "C3"。
      //   轻轻的折损的Ch24:低音符,然后3Ch24又一对一,
      //           加 TENDER_TOP 旋律音符; 最后的试样条 (28) 播放两个整曲。
      //   21: 一张牌, 音乐在丢失狗部分之前放出。
      //   / 建设/ 升: 第八注3和6的节奏“ 节奏” (一个同步的),
      //           "单"和"感觉" "单"和"感觉" "起"再加点难度 6号栏跳过最后一号
      //           落地前留下空白。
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

      // 马里林巴阿尔贝基吉吉奥
      // 每条8便士, 上下跳过Cch24( ARP模式)。 它带来
      // 有趣的,弹弹能量
      // 电影需要安静的地方 玛林巴 来
      const arpVel = { intro: 0.4, build: 0.5, main1: 0.5, main2: 0.5, tender: 0.3, lift: 0.55 }[sec];
      for (let s = 0; s < 8; s++) {
        const t = e8(s);
        if (sec === "end" || b === 21) continue;
        if (sec === "intro" && t < 3.0) continue;           // 狗狗相遇时开始
        if (b === 6 && s >= 6) continue;                     // 下降前的空白
        if (sec === "tender" && (t < 48.5 || b === 27)) continue; // 与陌生人一起充满希望
        marimba(t, c.arp[ARP[s]], b === 28 ? 0.4 : arpVel);
      }

      // 低音
      // CH/ 24 根上的每条条八个短便条。 数字列表是口音模式
      // (在1和3之间, 力气更柔软) 所以它叫叫而不是像机器一样发出声音。
      // 第八音符跳出八度, 经典流行弹跳"弹跳"回到下一棒。
      if (sec === "build" || sec === "main1" || sec === "main2" || sec === "lift" || b === 28) {
        if (b === 21) bass(e8(0), c.bass, 0.6, 1.0);
        else for (let s = 0; s < 8; s++) {
          if (b === 6 && s >= 6) continue;
          const v = [1, 0.6, 0.8, 0.6, 0.95, 0.6, 0.8, 0.7][s] * (sec === "build" ? 0.6 : b === 28 ? 0.5 : sec === "lift" ? 0.8 : 0.75);
          bass(e8(s), s === 7 ? c.bass.replace(/\d/, (d) => +d + 1) : c.bass, v);
        }
      }
      if (b === 26) bass(53.0, c.bass, 0.5, 0.9);  // 丢失模式: 低端, 持有的根
      if (b === 27) bass(T, c.bass, 0.5, 1.8);

      // 鼓鼓
      // 时钟为十六点(每巴0.15),通常流行节拍:踢拍,拍,拍,拍,拍,拍,拍,拍,拍,拍,
      // 击打2和4(e16(4)和e16(12)),以响声/软模式,每16次摇晃,
      // 在主2和电梯里 高呼着"和"来提升能量 来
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
        else [8, 10, 12, 13, 14, 15].forEach((s, i) => clap(e16(s), 0.2 + i * 0.08)); // 滚滚到滴放中
      }
      if (sec === "intro" && b >= 2) { snap(e16(4), 0.6); snap(e16(12), 0.6); }
      if (b === 26) [53.0, 54.0, 55.0].forEach((t) => { kick(t, 0.5); kick(t + 0.25, 0.32); }); // 心心跳
      if (b === 27) [54.0, 55.0].forEach(() => {}); // 什么都没有( 空的剩余剩菜; 以上心跳已经覆盖54秒和55秒)
      // 28: 踢和拍手, 越响越响, 越联谊会越大。
      if (b === 28) {
        [0, 4, 8, 12].forEach((s, i) => kick(e16(s), 0.5 + i * 0.12));
        [0, 2, 4, 6, 8, 10, 12, 13, 14, 15].forEach((s, i) => clap(e16(s), 0.1 + i * 0.055));
      }

      // 钟头钩
      // 紧紧的四点四点钟声 HOOK_SLOTS 第八注:主要2
      // 将琴琴的音调再低一倍, 音调就会更完整。
      if ((sec === "main1" || sec === "main2" || sec === "lift") && b !== 21) {
        HOOK_SLOTS.forEach((s, i) => {
          const note = c.hook[i];
          bell(e8(s), note, sec === "lift" ? 0.65 : 0.55);
          if (sec === "main2") marimba(e8(s), note.replace(/\d/, (d) => +d - 1), 0.35);
          if (sec === "lift") piano(e8(s), note.replace(/\d/, (d) => +d - 1), 0.25);
        });
      }
    }
    bell(48.5, "C6", 0.18); // 陌生人跪下时的希望的光芒

    // 过渡
    // 将各段粘合在一起的 呼呼和 与电影的切口时间定在:,我...
    // 落到失狗部分44度 回到58度的团聚,我...,我...,我...,我...,我...,我...
    // 并在68秒后进入最后卡片。
    riser(12, 13.95, 0.9); swell(13, 14, 0.5); crash(14, 0.9);
    downlifter(42.5, 44.5, 0.5);
    riser(56, 57.95, 0.9); swell(57, 58, 0.5); crash(58, 0.9);
    swell(67, 68, 0.5);

    // 牌底牌: 一个大圆圆, 再次, 然后淡化, 下, 下
    crash(68, 1, 1.0); boom(68, 0.9); kick(68, 1);
    ["C2", "C3", "G3", "C4", "E4", "G4", "D5"].forEach((p) => piano(68, p, 0.75, 6));
    pad(68, ["C3", "G3", "E4", "D5"], 5.2, 1.1, 0.05);
    bass(68, "C2", 0.9, 3.5);
    bell(68, "C6", 0.5); bell(68, "G5", 0.35);
    bell(69.5, "G5", 0.35); bell(69.75, "C6", 0.42);

    // 现在,实际上发出声音。 startRendering返回一个承诺;等待(没有)(没有),等待(没有))(没有)
    // )直到所有74秒计算完毕,然后给我们音频缓冲。
    const out = await ctx.startRendering();
    // 正正整为 - 1 dBFS
    // 找到最响的单一样本 然后对每个样本进行测量 所以峰值在0.89
    // 1 dB 最大为1.0以下的以下最大值为 1.0。 这样音乐就尽可能响亮, 并且没有
    // 扭曲,每次同样的响声 即使噪音是随机的。
    let peak = 0;
    for (let ch = 0; ch < out.numberOfChannels; ch++) { const d = out.getChannelData(ch); for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i])); }
    const k = peak > 0 ? 0.89 / peak : 1;
    for (let ch = 0; ch < out.numberOfChannels; ch++) { const d = out.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] *= k; }
    return out;
  };

  // 一个软房间:音响声,有指数尾巴,随着变色变暗音音音音响,音响音
  // empult(ctx, 秒) 构建上面的回动使用的“ 房间声音 ”。
  //   输入: 音频背景和反动长度。 输出: 一个 2 频道的音频缓冲。
  //   每一个样本: 随机噪音, 随着时间的推移再顺滑一点( 因此回声)
  //   更暗,就像一个真正的房间 在那里高音先死, 并把它从曲线上抹去。
  //   头10米的反响会逐渐消失 所以回声不会以点击开始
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

  // bgmToWav(buf) 将完成的音乐包装成.wav 文件, 以便保存并用在其他地方。
  //   输入: 一个音频缓存器( 调自 composeBGM输出:音频/瓦的型号(存储存储文件)的布洛布(一个文件)。
  //   WAV文件 = 44字节的“标题”表示音频(格式、频道、采样率、大小), = 44 byte “heaper”,注:
  //   标头字段必须位于这些精确的字节位置。,我...,我...,我...,我...,我...
  //   每个样本以16位整数(-32768. 32767)存储,因此 - 1.1值为 - 1.1值
  //   隔开通道:左、右、左、右、右、...
  //   "真正的"论点的意思是"小天主" 字节顺序WAV格式要求的字节,这叫"小天主"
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
