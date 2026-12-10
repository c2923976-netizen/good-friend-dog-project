// screens/LiveMapScreen.js — My Dog , 实况地图(), 地图iPhone / Android 应用版本)
//
// 团队反馈(Dec 2026) 团队反馈(Dec 2026) : “ 地图没有出现在移动应用程序中。 ” 直到现在为止, 手机只有
// 文本列表 GPS 数字。现在它显示一个带有反应原图的真实地图(Apple Maps on the图) iPhone,
// 谷歌地图的谷谷地图 Android))))))它的一部分,它是, Expo 去吧,所以它的工作电话 直直。
//
// 为什么有两个文件LiveMapScreen.js 和和 LiveMapScreen.web.js)?
// 两者均在 App.js 使用相同名称 : “./ 屏幕/ 实况映射Screen”。 当应用程序建立时, : “./ 屏幕/ liveMap
// Expo包装商会挑"。web.js"浏览器的文件和电话的普通 ".js" 文件。
// 网络版本使用“叶子”(OpenStreetMap),该网页仅使用该网页;反应-原创地图仅使用该网页
// 电话应用程序中。相同的屏幕名称、相同的特征、两个地图库。
//
// 你怎么在这里: My Dog ,“活地图”行(亦来自“丢失屏”和“标记演示”)。
// DATT:读:::: tag.location, tag.trail, tag.mode, tag.lostTaps, tag.meets 以及来自虚拟的活狗
// 狗牌; 玉米饼 玉米饼 玉米卷 和 FRIEND_SPOTS 朋友的朋友, MAP_FILTERS 变化::::::::: moveDog (你们在)那件《古兰经》中,和薄荷, 和 脚步, 和 脚步, ., 和 和 脚步, 和. 和 脚步, 和 和 步步, checkIn (vet). 结 论 结 论 结 论,注1,注1,注
//
// 入门要点
// 地图查看 = 地图。 里面有: 标记 = 针( 这里有一张圆形照片) 圆 = 丢失的区域
//   多边线 = 行走线(行踪)。它们的方位使用 { 纬度, 经度}。
// - useEffect 带计时器( 与计时器一起) (), 和, 和,setInterval:狗走一条 GPS 每秒一分一秒,而“生命”在上;
//   清理 ()clearInterval离开屏幕时停止 来
// - useRef:地图的控点,所以“后续”可以移动相机 animateToRegion.
import { useEffect, useRef, useState } from "react"; // 钩钩:效果、地图控点、状态
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from "react-native"; // React Native 构建构件
import MapView, { Circle, Marker, Polyline } from "react-native-maps"; // 地图和所画的图象,画的图象,
import { Ionicons } from "@expo/vector-icons"; // 预制图标
import { theme } from "../theme"; // 共享颜色和大小
import { FRIENDS } from "../data/mock"; // 朋友狗的数据
import { getTag, onTagChange, moveDog, checkIn, FRIEND_SPOTS, activeDog } from "../data/tagSimulator"; // 虚拟狗牌及其行进/报到功能
import { MAP_FILTERS, PLACES } from "../data/explore"; // 过滤按钮和位置( 公园、 兽医...)
import BackButton from "../components/BackButton"; // the "< My Dog" " 链接
import { buzz } from "../components/Haptics"; // 短电话振动 电话

// 每种地方的颜色和图标( 绿色公园、 蓝色兽医、 失警红色)
const PLACE_LOOK = {
  park: { color: "#34C759", icon: "leaf" }, // 公园:绿绿绿,有叶子
  vet: { color: "#007AFF", icon: "medkit" }, // 兽医:蓝色,带麦特基
  alert: { color: "#FF3B30", icon: "alert" }, // 狗失灵警示:红色加一个!!!
};
// 地图可见(度)多:横跨约400米=街道水平
const ZOOM = { latitudeDelta: 0.004, longitudeDelta: 0.004 };

export default function LiveMapScreen({ navigation }) { // 导航让我们打开其它屏幕
  const [tag, setTag] = useState(getTag()); // 虚拟狗牌的实时副本
  const [live, setLive] = useState(true); // 狗狗自己走来走去,狗狗狗的狗狗,狗的狗狗, GPS point per second)
  const [follow, setFollow] = useState(true); // 地图让狗狗在中间
  // 哪个点显示的点显示: 每一个过滤器一个真实/假( 开始时全部打开)
  const [filters, setFilters] = useState({ friend: true, park: true, vet: true, alert: true });
  const [selected, setSelected] = useState(null); // :{同类:"朋友","地点",id}或无
  const map = useRef(null); // 地图上的控点( 由 ref={map} 填充)

  useEffect(() => { // 当屏幕打开时订阅一次
    onTagChange(setTag); // 狗牌电话 setTag 变化
  }, []);

  // 实况跟踪:新 GPS 活活时间每秒点(清理=停止计时器)
  useEffect(() => {
    if (!live) return; // 已暂停: 没有计时器
    const timer = setInterval(() => moveDog(1), 1000); // 步行一秒一秒,每秒
    return () => clearInterval(timer); // 清理: 停止计时器
  }, [live]); // 每当有生命变化时再次运行

  // 之后:每次狗动起来, 都会把地图放进去, 让狗留在中间( 300 mms 动画)
  useEffect(() => {
    if (follow && map.current) { // 地图存在 地图就存在
      map.current.animateToRegion({ latitude: tag.location.lat, longitude: tag.location.lng, ...ZOOM }, 300); // 滑向狗狗的地盘地图
    }
  }, [tag.location.lat, tag.location.lng, follow]); // 当狗移动或跟随狗时再次运行

  const dog = activeDog(tag); // 在设置中选择的狗
  const lost = tag.mode === "lost"; // 狗在迷路时是真实的
  // 只有狗的朋友在表演(每只狗都有自己的),我只知道狗的狗
  const spots = FRIEND_SPOTS.filter((s) => (tag.meets[s.id] || 0) > 0);
  // 被窃针卡图下的卡片
  const friend = selected && selected.kind === "friend" ? FRIENDS.find((f) => f.id === selected.id) : null; // 被调用的朋友, 或无效
  const place = selected && selected.kind === "place" ? PLACES.find((p) => p.id === selected.id) : null; // 或无

  // 打开/关闭切换一个过滤器( 新建对象, 扩展) 并关闭任何打开的卡片
  function toggleFilter(id) {
    buzz("select"); // 光滴答振动
    setFilters({ ...filters, [id]: !filters[id] }); // 复制所有过滤器, 翻转仅此
    setSelected(null); // 关闭任何开卡
  }
  // 牌局按钮: 停车 发消息 (邀请朋友), 兽医 检查, 提醒 开消息
  function placeAction(p) {
    if (p.type === "vet") { // 兽医场所:
      checkIn(p.name, "vet"); // 记录兽医检查
      navigation.navigate("Check-ins"); // 显示“报到标签”
    } else navigation.navigate("Messages"); // 公园和公园警报:开放聊天
  }

  return ( // 绘制页面
    <ScrollView style={styles.page} contentContainerStyle={styles.content}>
      {/* 返回到 My Dog (goBack 关闭此屏幕) */}
      <BackButton label="My Dog" onPress={() => navigation.goBack()} />
      <View style={styles.header}>
        <Text style={styles.title}>Live map</Text>
        {/* 徽章: LOST( 红) 赢; 否则, 生活( 绿色) 或 被( 灰色) */}
        <Text style={[styles.badge, { color: lost ? theme.danger : live ? "#34C759" : theme.muted }]}>{lost ? "● LOST" : live ? "● LIVE" : "PAUSED"}</Text>
      </View>

      {/* 地图 草图 initialRegion 开始的地方(在狗身上) 地图的旋转点 关
          这样用户就可以在地图不跳回的情况下四处找找。 */}
      <View style={styles.mapBox}>
        <MapView // 真实的地图
          ref={map} // 后继到地图
          style={styles.map}
          initialRegion={{ latitude: tag.location.lat, longitude: tag.location.lng, ...ZOOM }} // 开始于狗狗
          onPanDrag={() => setFollow(false)} // 拖着地图站站
          onPress={() => setSelected(null)} // 点击地图, 就会关闭卡片
        >
          {/* 迄今的步行: 一条橙色的横穿最后一条 GPS 点数(铁 = [大、 成 对) */}
          <Polyline coordinates={tag.trail.map((p) => ({ latitude: p[0], longitude: p[1] }))} strokeColor={theme.tint} strokeWidth={4} />
          {/* 失落: 最后一次见到狗的地方 */}
          {lost ? <Circle center={{ latitude: tag.location.lat, longitude: tag.location.lng }} radius={120} strokeColor="#FF3B30" fillColor="rgba(255,59,48,0.12)" /> : null}
          {/* 朋友:圆圆光针;Top =地图下的卡 */}
          {filters.friend // 只有在“朋友”过滤器打开时才
            ? spots.map((spot) => { // 朋友点一针一针
                const f = FRIENDS.find((x) => x.id === spot.id); // 查找朋友的数据
                return ( // 朋友的针针针
                  <Marker key={"f" + spot.id} coordinate={{ latitude: spot.lat, longitude: spot.lng }} onPress={() => setSelected({ kind: "friend", id: f.id })}>
                    {/* 朋友的圆相照就是针头 */}
                    <Image source={f.photo} style={[styles.pin, { borderColor: "#FFFFFF" }]} />
                  </Marker>
                );
              })
            : null}
          {/* 地点:公园、兽医、丢失的狗警示(只打开的种类) */}
          {PLACES.filter((p) => filters[p.type]).map((p) => (
            <Marker key={"p" + p.id} coordinate={{ latitude: p.lat, longitude: p.lng }} onPress={() => setSelected({ kind: "place", id: p.id })}>
              {/* 以这种颜色显示的圆形 */}
              <View style={[styles.placePin, { backgroundColor: PLACE_LOOK[p.type].color }]}>
                <Ionicons name={PLACE_LOOK[p.type].icon} size={18} color="#FFFFFF" />
              </View>
            </Marker>
          ))}
          {/* 狗狗失落时, 窃听狗牌的陌生人:小红点 */}
          {tag.lostTaps.map((tap) => ( // 每龙头一红点一
            <Marker key={"t" + tap.id} coordinate={{ latitude: tap.lat, longitude: tap.lng }} title={"Tag tapped at " + tap.place} description={tap.time}>
              <View style={styles.tapDot} />
            </Marker>
          ))}
          {/* 狗自己,最后画在上方,最后画在上方; 红环丢失, 橙色否则 */}
          <Marker coordinate={{ latitude: tag.location.lat, longitude: tag.location.lng }} title={dog.name} description={lost ? "LOST" : "On a walk"}>
            <Image source={dog.photo} style={[styles.dogPin, { borderColor: lost ? "#FF3B30" : theme.tint }]} />
          </Marker>
        </MapView>
      </View>

      {/* 点击插针的卡片: 照片或图标、 名称、 细节、 单动作、 x 关闭 */}
      {friend || place ? ( // 插针被窃取: 显示其卡片
        <View style={styles.card}>
          {friend ? ( // a 朋友: 照片; 地点: 图标
            <Image source={friend.photo} style={styles.cardPhoto} />
          ) : (
            <View style={[styles.cardPhoto, styles.cardIcon, { backgroundColor: PLACE_LOOK[place.type].color }]}>
              <Ionicons name={PLACE_LOOK[place.type].icon} size={26} color="#FFFFFF" />
            </View>
          )}
          <View style={styles.flex}>
            <Text style={styles.cardTitle}>{friend ? friend.name + " · " + friend.breed : place.name}</Text>
            <Text style={styles.cardText} numberOfLines={3}>
              {friend ? "Met " + (tag.meets[friend.id] || 0) + " times · " + friend.ownerName + "'s dog" : place.text}
            </Text>
            <Pressable // 牌卡的动作按钮卡的动作按钮卡
              onPress={() => (friend ? navigation.navigate("Friends", { screen: "FriendDetail", params: { id: friend.id }, initial: false }) : placeAction(place))} // 朋友:打开他们的页面;地点:,我...,我 placeAction
              accessibilityLabel={friend ? "Open " + friend.name : place.action} // 由屏幕阅读者宣读
              style={({ pressed }) => [styles.cardButton, { opacity: pressed ? 0.6 : 1 }]} // 按下时淡化
            >
              <Text style={styles.cardButtonText}>{friend ? "Open profile" : place.action}</Text>
            </Pressable>
          </View>
          {/* x 关闭卡片 */}
          <Pressable onPress={() => setSelected(null)} accessibilityLabel="Close" hitSlop={8}>
            <Ionicons name="close-circle" size={24} color="#C7C7CC" />
          </Pressable>
        </View>
      ) : null}

      {/* 过滤器 : : : : : iOS 胶囊,橙色时用, 灰色时用 */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {MAP_FILTERS.map((f) => ( // 每个过滤器一个胶囊
          <Pressable key={f.id} onPress={() => toggleFilter(f.id)} accessibilityLabel={(filters[f.id] ? "Hide " : "Show ") + f.label} style={[styles.chip, filters[f.id] ? styles.chipOn : null]}>
            {/* 关闭时灰色图标白图标, */}
            <Ionicons name={f.icon} size={16} color={filters[f.id] ? "#FFFFFF" : theme.muted} />
            <Text style={[styles.chipText, filters[f.id] ? styles.chipTextOn : null]}>{f.label}</Text>
          </Pressable>
        ))}
      </ScrollView>

      {/* 化控: 现场直播/关闭, 后续/关闭, 跳5秒后 */}
      <View style={styles.group}>
        {/* 开/关闭时实时追踪的开关 */}
        <Pressable onPress={() => setLive(!live)} accessibilityLabel={live ? "Pause live" : "Go live"} style={({ pressed }) => [styles.row, pressed ? styles.rowPressed : null]}>
          <Text style={styles.rowText}>{live ? "Pause live tracking" : "Go live"}</Text>
          <Ionicons name={live ? "pause" : "play"} size={18} color={theme.tint} />
        </Pressable>
        {/* / 关闭后/关闭 */}
        <Pressable onPress={() => setFollow(!follow)} accessibilityLabel="Follow the dog" style={({ pressed }) => [styles.row, styles.line, pressed ? styles.rowPressed : null]}>
          <Text style={styles.rowText}>Follow {dog.name}</Text>
          {follow ? <Ionicons name="checkmark" size={20} color={theme.tint} /> : null}
        </Pressable>
        {/* 向前5秒跳跃行走 */}
        <Pressable onPress={() => moveDog(5)} accessibilityLabel="Next GPS point" style={({ pressed }) => [styles.row, styles.line, pressed ? styles.rowPressed : null]}>
          <Text style={styles.rowText}>Next GPS point</Text>
          <Text style={styles.rowValue}>{Math.round(tag.walkedMetres)} m today</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

// 性( 类型) (iOS 外观)
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: theme.background },
  content: { padding: theme.space, paddingTop: 50, gap: 12, paddingBottom: 30 },
  header: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  title: { fontSize: 34, fontWeight: "bold", color: theme.text },
  badge: { fontSize: 13, fontWeight: "700" },
  flex: { flex: 1 },
  // 地图框:圆角( 向外隐藏隐藏的剪贴图)
  mapBox: { borderRadius: theme.radius, overflow: "hidden", height: 380 },
  map: { flex: 1 },
  pin: { width: 38, height: 38, borderRadius: 19, borderWidth: 3 },
  dogPin: { width: 52, height: 52, borderRadius: 26, borderWidth: 4 },
  placePin: { width: 32, height: 32, borderRadius: 16, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#FFFFFF" },
  tapDot: { width: 16, height: 16, borderRadius: 8, backgroundColor: "#FF3B30", borderWidth: 3, borderColor: "#FFFFFF" },
  // 窃用针卡
  card: { flexDirection: "row", gap: 12, backgroundColor: theme.card, borderRadius: theme.radius, padding: 12, alignItems: "flex-start" },
  cardPhoto: { width: 60, height: 60, borderRadius: 30 },
  cardIcon: { alignItems: "center", justifyContent: "center" },
  cardTitle: { fontSize: 17, fontWeight: "600", color: theme.text },
  cardText: { fontSize: 15, color: theme.muted, marginTop: 2 },
  cardButton: { alignSelf: "flex-start", backgroundColor: theme.tint, borderRadius: 999, paddingHorizontal: 14, height: 32, justifyContent: "center", marginTop: 8 },
  cardButtonText: { color: "#FFFFFF", fontSize: 15, fontWeight: "600" },
  // 过滤器胶囊
  chips: { gap: 8 },
  chip: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: theme.fill, borderRadius: 999, paddingHorizontal: 12, height: 34 },
  chipOn: { backgroundColor: theme.tint },
  chipText: { fontSize: 15, color: theme.text },
  chipTextOn: { color: "#FFFFFF", fontWeight: "600" },
  // 演示控制控控的分组行
  group: { backgroundColor: theme.card, borderRadius: theme.radius, overflow: "hidden" },
  row: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 46, paddingHorizontal: 16 },
  line: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.separator },
  rowPressed: { backgroundColor: "#E5E5EA" },
  rowText: { fontSize: 17, color: theme.text },
  rowValue: { fontSize: 17, color: theme.muted },
});
