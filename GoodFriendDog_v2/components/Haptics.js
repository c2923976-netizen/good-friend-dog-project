// components/Haptics.js - 短振动 iPhone用于按键和大时刻的“塔皮发动机”,我...,我...,我...,我...,我...
// 使用外光振动术 iPhone / Android 应用Expo 去吧或已安装的建筑物); 或一个已安装的建筑物; 或一个已安装的建筑物; 或一个已安装的
// 网站浏览器上设置了屏蔽,所以它根本就什么都不做。
//
// 使用时使用的信息:不是屏幕元素。 其他文件调用 buzz (“ 亮” ) 等, 例如, 每一个
// PressScale 按钮, PillButton, 标记扫描, 完成的拼图, 以及塔格ModePicker 中的每个模式。
//
// 给初学者的要点
// - 此文件没有组件, 只有帮助者函数。 `export function` 允许其它文件导入 : 、 花生酱 、 花
//   {wzz } 从“./ haptics” 导入 {
// - 将所有振动都保留在这里 意味着其他应用 不需要知道 有关远征 - 动画学。
// 平台告诉我们应用程序运行的地点: "ios","and mid"或"web"。
import { Platform } from "react-native";
// `* as Haptics` = 输入包件提供的所有内容, 以Haptics 的名义分类。
import * as Haptics from "expo-haptics";

// 真实的手机上真实的, 在浏览器上假的。 当应用程序启动时, 程序就完成了一次。
const onPhone = Platform.OS === "ios" || Platform.OS === "android";

// 设置、APP、振动可以关掉所有振动。 `let` 因为它在应用程序运行时会改变。
let enabled = true;
// 输入: 真实 / 错误。 输出: 无。 被设置开关调用。
export function setVibrations(on) {
  enabled = on; // 记得每个后天播放的新设置
}
// 发出:有振动吗? (设置读取它来画开关),我听到的
export function vibrationsOn() {
  return enabled; // 发送当前设置回送
}

// 简短的振动。 输入: 类型( 单词, 见下文)。 输出: 无( 仅振动)。
// 类型 : “ 亮”( 任何按钮), “ 中” (主按钮), “ 重 ”,
//       “成功”(朋友发现、保存)、“警告”(Lost 模式)、“error”( save 失败)、“选择”( 拾取者)( 选中者) :
export function buzz(kind) { // 类型 = 播放的振动
  // 网络上或设置中震动被关掉: 停止这里, 什么都不做。
  if (!onPhone || !enabled) return;
  // 尝试/ 抓捕: 如果在“ try” 中出现问题, 应用程序不会崩溃; 我们降落在“ 抓获” 中。
  // 每一类型的地图,以图解-哈皮克三种风格之一:通知(成功/警告/感应), :
  // 选择( 小滴答) 或撞击( 选定强度的滴答)。 其它任何信息 都代表 轻滴答。
  try {
    if (kind === "success") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); // 动态动态模式: 朋友已找到, 已保存
    else if (kind === "warning") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); // 警告模式模式: 丢失模式: 丢失模式
    else if (kind === "error") Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error); // 错误模式: 某件错误失败
    else if (kind === "select") Haptics.selectionAsync(); // 很小的滴滴滴滴滴滴滴
    else if (kind === "heavy") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy); // 强冲
    else if (kind === "medium") Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); // 主按钮的中中开下
    else Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); // 其它任何东西:轻水龙头
  } catch (e) { // 出事了: 降落在这里,而不是坠机,我,我在这里,我在这里
    // 无振动发动机: 忽略
  }
}
