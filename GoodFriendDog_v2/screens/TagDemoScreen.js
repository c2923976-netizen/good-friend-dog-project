// screens/TagDemoScreen.js — My Dog ,虚拟标记:假硬件+导制演示
// 显示真实狗牌会做什么( 屏幕文字, ) LED音响、电池和运行, 声音, 电池)和运行,
// 应用的功能 一步一步的, 这样团队就可以演示 没有设备。
//
// 这闪闪闪的
//   后链接和“塔格演示”标题,然后:狗牌的图纸(ID、电池、屏幕、图纸、图
//   显示显示卡(8+Run的 n 级),一个地图按钮,一个
//   自由测试按钮( Appections) 和狗牌事件 LOG。
//
// 使用者怎么到这里的
//   My Dog 选项卡,“Tag demo”按钮在底部()navigation.navigate(“TagDemo”)))) (第1款(“TagDemo”))),第1款(“TagDemo”)
//   后回连接呼叫 navigation.goBack(b) 返回至 My Dog.
//
// 数据变化/变化和变化
//   阅读虚拟狗牌中的所有信息( ) (V) ) 、 data/tagSimulator.js故意修改,
//   标记的函数()syncProfile, scanNearbyTag, checkIn, setMode,
//   someoneTapsLostTag, markFound, setBattery其他屏幕也看到这些变化。
//
// 主要选举(用方字)
//   - 屏幕组件:返回布局( JSX)的函数。
//   - 国家()useState:狗牌副本,下一个是哪个演示步骤,然后是结果信息。
//   - 订阅狗牌: onTagChange(setTag)保持狗牌的最新绘制。
//   - 一份步骤清单,每个步骤都有 `run` 功能:将数据和行为结合在一起。
//   - 样式示: 外观在 `styles` 底部。
//
// iOS STYLE (Dec 2026, 团队请求): 灰色分组页面, 白色以上小灰色 UPPERCASE 信头: 灰色分组
// 组(弧度12,无阴影)、44pt高44pt和有理发线分隔器的行以及品牌橙
// (theme.tint以一个口音:狗牌绘制、运行按钮和有色动作胶囊。

import { useEffect, useState } from "react"; // 反应钩: 绘制后运行代码, 记住状态
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native"; // 屏幕内嵌的构件
import { theme } from "../theme"; // 应用程序的共享颜色
import { FRIENDS } from "../data/mock"; // 朋友狗(通过 id 查找名字)
// 演示使用的虚拟狗牌的每个函数( 每行一行, 容易读取)
import {
  getTag, // 读取狗牌
  onTagChange, // 监听更改
  syncProfile, // 将配置文件发送到标记
  scanNearbyTag, // 假装读取附近狗牌
  checkIn, // 添加报到
  setMode, // 更改标记模式
  someoneTapsLostTag, // 陌生人敲打丢失标记
  markFound, // 丢失后返回正常
  setBattery, // 设置电池电池级别
  getMyDog, // 第一(种子)狗
  activeDog, // 应用程序中显示的狗
} from "../data/tagSimulator";
import BackButton from "../components/BackButton"; // 蓝色后向链接
import TagScreen from "../components/TagScreen"; // 狗牌的彩色屏幕
import PillButton from "../components/PillButton"; // 较大 iOS 按钮
// 嗡嗡声=手机上的小振动(网络上什么也没有做)。
import { buzz } from "../components/Haptics";

// 引导演示: 应用程序每功能一步 提示
// 每一步都有标题, 发生什么, 以及它的作用。
// `run` 是箭头函数 (() = >...): 只有在按下 run 键时才调用它。它确实可以
// 动作和回转一个简短的文字,然后屏幕将显示该文字。
// (The `explain` 文本为显示者保留;卡片仅显示标题
const STEPS = [ // 8 演示步骤的数组
  {
    title: "1 · Save & Sync the profile",
    explain: "The app sends Lucky's profile; the tag shows his vaccine status with a slow blue light.",
    run: () => "Result: " + syncProfile({ name: getMyDog().name, tagId: getMyDog().tagId, status: "normal" }), // 同步第一只狗的详情, 显示结果
  },
  {
    title: "2 · Two dogs meet",
    explain: "The phone reads a nearby tag. The server records the interaction; both tags light up green.",
    run: () => { // 数行,所以一个 {} 体
      // scanNearbyTag 返回 {ID = 返回 {id = = = 返回 {ID = = = = = = = = = interactionId };我们查查朋友的身分 来取名字
      const result = scanNearbyTag(); // 假装电话读了附近贴狗牌
      const friend = FRIENDS.find((f) => f.id === result.id); // 查找列表中 ID 中的朋友
      return "Met " + friend.name + " · interaction " + result.interactionId; // 运行中显示的文本
    },
  },
  {
    title: "3 · Check in at the park",
    explain: "Tapping the tag at a walk adds a check-in. Open the Check-ins tab: it is at the top.",
    run: () => { // 运行被按住时 :
      checkIn("Parco Sempione", "walk"); // 公园里散步,可以省去
      return "New check-in saved"; // 结果文本
    },
  },
  {
    title: "4 · Lucky gets lost",
    explain: "The owner switches to Lost. The tag shows the lost message, flashes red and chirps.",
    run: () => { // 运行被按住时 :
      setMode("lost"); // 切换标记到丢失
      return "Lost mode on · friends Mochi, Bobo, Coco alerted"; // 结果文本
    },
  },
  {
    title: "5 · A stranger taps the lost tag",
    explain: "Someone finds Lucky and taps the tag with their phone. The owner sees where.",
    run: () => { // 运行被按住时 :
      someoneTapsLostTag(); // 假装陌生人敲它
      return "Tap received: see the event log"; // 结果文本
    },
  },
  {
    title: "6 · Lucky is found",
    explain: "The owner marks Lucky as found. The tag goes back to normal.",
    run: () => { // 运行被按住时 :
      markFound(); // 标记找到的狗
      return "Back to normal"; // 结果文本
    },
  },
  {
    title: "7 · Battery low: sync fails",
    explain: "With 5% battery the tag does not answer. The app must show the error (W6S1, error state).",
    run: () => { // 运行被按住时 :
      setBattery(5); // 将电池放入 □ 5
      return "Result: " + syncProfile({ name: getMyDog().name, tagId: getMyDog().tagId, status: "normal" }); // 尝试同步: 它失败
    },
  },
  {
    title: "8 · Charge the tag",
    explain: "Battery full again: the next sync works.",
    run: () => { // 运行被按住时 :
      setBattery(100); // 重新全电池
      return "Result: " + syncProfile({ name: getMyDog().name, tagId: getMyDog().tagId, status: "normal" }); // 重新同步: 现在它起作用了
    },
  },
];

// 屏幕本身; { 导航} 源自反应导航 {} {
export default function TagDemoScreen({ navigation }) { // 屏幕,导出为,导出为 App.js 能够使用
  // 虚拟狗牌( 由 onTagChange 如下))
  const [tag, setTag] = useState(getTag()); // 狗牌副本, 保存在状态
  const [step, setStep] = useState(0); // 下一步运行
  // 运行按钮下的文本( 上次动作的结果)
  const [message, setMessage] = useState("Press Run step to start the demo."); // 输出文本,并带有起始提示

  // 当屏幕显示时: 要求狗牌在每次更改时给我们打电话 (W5S2, E2)
  // ([ ] 在结尾处 = 仅运行一次, 而不是在每次重划时)
  useEffect(() => { // 第一次抽取后运行
    onTagChange(setTag); // 在每个狗牌更改上重新拖过
  }, []); // [ ] = 仅运行一次

  // 运行按下: 执行当前步骤, 显示结果, 然后移动到下一步。
  // 最后一步之后,它又回到了第0步, 这样演示就可以重新开始。
  function runStep() { // 由运行按钮调用
    const result = STEPS[step].run(); // 运行此步骤并保留其文本
    setMessage(result); // 显示文本
    setStep(step + 1 === STEPS.length ? 0 : step + 1); // 下一步, 或回到 0 后
  }

  // 下一步将运行的步, 以及狗牌是否在丢失模式( 让设备红色)
  const current = STEPS[step]; // 下一个运行的步进对象
  const lost = tag.mode === "lost"; // 狗牌在丢失模式下为真实
  // 狗的名字现在被选中(定居,我的狗狗)。脚标题是“幸运”,第一个是“幸运”,第一个是“幸运”,第一个是“幸运”,第一个是“幸运”,
  // 演示狗; 替换( "Lucky" 名称) 标题绘制时以真名替换。
  const dogName = activeDog(tag).name; // 所选狗名

  // 动作: 自由测试按钮, 作为 { 标签, 运行} (数据和行为保持同步, 如STEPS) 列表。
  // 每一 `run` 调用一个狗牌函数并撰写短消息
  // 箭头函数 = 在一个开关中做两件事。电池按钮是切换 :
  // 如果电池用低,充电100,否则排水5。
  const ACTIONS = [ // 自由测试按钮的数项
    { label: "Meet a dog", run: () => setMessage("Met dog: " + scanNearbyTag().interactionId) }, // 假装会议,显示其ID
    { label: "Vet check-in", run: () => { checkIn("Clinica Veterinaria Città Studi", "vet"); setMessage("Vet check-in saved"); } }, // 兽医访问并说这样的话
    { label: "Lost mode", run: () => { setMode("lost"); setMessage("Lost mode on"); } }, // 切换到已丢失并说如此
    { label: "Stranger taps", run: () => { someoneTapsLostTag(); setMessage("Stranger tap received"); } }, // 模拟陌生人的轻触
    { label: "Found", run: () => { markFound(); setMessage("Found"); } }, // 找到标记并说这样
    { label: tag.battery < 10 ? "Charge" : "Drain battery", run: () => setBattery(tag.battery < 10 ? 100 : 5) }, // 和标签标签,并用电池级别来翻转
  ];

  return ( // 绘制整个屏幕
    <ScrollView style={styles.screen}>
      <View style={styles.content}>
        <BackButton label="My Dog" onPress={() => navigation.goBack()} />
        <Text style={styles.title}>Tag demo</Text>

        {/* 狗牌本身 */}
        {/* 平橙盒( 丢失时红色) : 狗牌 ID + 电池( 位于 下, 标记)
            屏幕 (TagScreen), 屏幕中圆点 LED颜色及其描述, 声音 */}
        <View style={lost ? styles.deviceLost : styles.device}>
          <View style={styles.deviceTop}>
            <Text style={styles.deviceId}>{tag.tagId}</Text>
            <Text style={tag.battery < 10 ? styles.batteryLow : styles.battery}>🔋 {tag.battery}%</Text>
          </View>
          <TagScreen mode={tag.mode} height={150} />
          <View style={styles.ledRow}>
            <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: tag.led }} />
            <Text style={styles.ledText}>{tag.ledText}</Text>
          </View>
          <Text style={styles.sound}>♪ {tag.sound}</Text>
        </View>

        {/* 向导演示 */}
        {/* 白组以上“STEP 2 / 8” (步骤+1, 因为计数开始于 0) 上方的“STEP 2 / 8” (由于开始于 0)
            步骤标题( 以所选狗名), 运行, 和结果 */}
        <Text style={styles.sectionHeader}>STEP {step + 1} / {STEPS.length}</Text>
        <View style={styles.card}>
          <Text style={styles.stepTitle}>{current.title.replace("Lucky", dogName)}</Text>
          <PillButton title="Run" onPress={runStep} />
          <Text style={styles.result}>{message}</Text>
        </View>

        {/* 打开现场地图,看步骤做了些什么(请),我看看,我看看e.g. 丢失标记被窃听的地方) */}
        <PillButton title="Map" onPress={() => navigation.navigate("LiveMap")} />

        {/* 免费测试:每个函数有一个有色胶囊按钮(上文ActionS清单)。
            绘制地图, 绘制每个动作都可按的; 键 = 列表项目的独特名称反应需要。
            当手指在胶囊上时,它会逐渐消失到60 23, iOS )的小按钮突出显示) */}
        <Text style={styles.sectionHeader}>ACTIONS</Text>
        <View style={[styles.card, styles.grid]}>
          {ACTIONS.map((action) => ( // 每个动作一个胶囊
            <Pressable
              key={action.label} // 标签是独一无二的,所以它作为钥匙有效
              style={({ pressed }) => [styles.chip, { opacity: pressed ? 0.6 : 1 }]} // 被按下时淡化时淡化
              onPress={() => { // 点击:
                buzz("light"); // 小振动
                action.run(); // 运行此动作的函数
              }}
              accessibilityLabel={action.label} // 屏幕阅读器的单词
            >
              <Text style={styles.chipText}>{action.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* 狗牌上报告的狗牌( 最新第一) 是否是 iOS 列表中:每事件一行,在之间之间: : 每一事件一行, */}
        <Text style={styles.sectionHeader}>LOG</Text>
        <View style={styles.listCard}>
          {/* 绘制列表(在滚动视图中列出简短列表,所以不要使用“平坦列表” )。
              = 行的位置;最后一行(指数=长度-1)下没有行。 */}
          {tag.log.map((item, index) => ( // 每个日志条目一行
            <View key={String(item.id)} style={styles.logRow}>
              <View style={[styles.logInner, index === tag.log.length - 1 ? null : styles.line]}>
                <Text style={styles.logTime}>{item.time}</Text>
                <Text style={styles.logText}>{item.text}</Text>
              </View>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
}

// 此屏幕的外观( 用作样式={)styles.name(见上文第}))
const styles = StyleSheet.create({ // 立即创建所有样式
  // 和大标题()paddingTop 50 = 与其他屏幕相同的顶部空间) = = 与其他屏幕相同的顶部空间) = = 与其他屏幕相同的
  screen: { flex: 1, backgroundColor: theme.background },
  content: { padding: theme.space, paddingTop: 50, paddingBottom: 30, gap: 12 },
  title: { fontSize: 34, fontWeight: "bold", color: theme.text },
  // 狗牌的绘图:平面橙色框()theme.tint或失落时红色。没有梯度,没有阴影。
  // 狗牌的字框: 暗灰色像真的装置, 所以里面的彩色屏幕突出显示
  // 失传:红色大纲。
  device: { backgroundColor: "#1C1C1E", borderRadius: 24, padding: 18, gap: 12 },
  deviceLost: { backgroundColor: "#1C1C1E", borderRadius: 24, padding: 18, gap: 12, borderWidth: 3, borderColor: theme.danger },
  deviceTop: { flexDirection: "row", justifyContent: "space-between" },
  deviceId: { color: "#FFFFFF", fontWeight: "600", fontSize: 15 },
  battery: { color: "#FFFFFF", fontSize: 15 },
  batteryLow: { color: "#FFFFFF", fontSize: 15, fontWeight: "600", backgroundColor: "#00000055", paddingHorizontal: 6, borderRadius: 6 },
  ledRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  ledText: { color: "#FFFFFF", fontSize: 15, fontWeight: "600" },
  sound: { color: "#FFFFFF", fontSize: 15 },
  // iOS 区域标题: 组上方的小灰色 UPPERCASE 文字, 与其中的文字排队( 16英寸)。
  sectionHeader: { fontSize: 13, color: theme.muted, marginTop: 10, marginBottom: -6, paddingLeft: 16 },
  // 白组: 引导演示和动作( 里面有划线)
  card: { backgroundColor: theme.card, borderRadius: theme.radius, padding: 16, gap: 12 },
  stepTitle: { fontSize: 17, fontWeight: "600", color: theme.text },
  result: { fontSize: 15, color: theme.success, textAlign: "center" },
  // 行动:将嵌入新行的有色胶囊(浅橙底底、橙色文字)胶囊
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { backgroundColor: theme.tintLight, borderRadius: 999, paddingHorizontal: 14, height: 36, justifyContent: "center" },
  chipText: { fontSize: 15, fontWeight: "600", color: theme.tint },
  // 日志列表: 白组, 内部没有草签; 每个行自带( ) ( ) 、 花iOS 单元格)
  listCard: { backgroundColor: theme.card, borderRadius: theme.radius, overflow: "hidden" },
  // 左侧行数 16; 内框线画, 以文字开始( 文字)iOS 内置)
  logRow: { paddingLeft: 16 },
  logInner: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 44, paddingVertical: 10, paddingRight: 16 },
  line: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.separator },
  logTime: { fontSize: 15, color: theme.muted, width: 48 },
  logText: { flex: 1, fontSize: 15, color: theme.text },
});
