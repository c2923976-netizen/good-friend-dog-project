// data/mock.js — Good Friend Dog (第3组)(第3组)(第3组
// 稍后使用相同字段名称 Node-RED (CTTP) (中转立法)。

// 业主自己的狗(以 " )My Dog")
export const myDog = {
  id: 1,
  name: "Lucky",
  breed: "Shiba Inu",
  ownerName: "Wang Ziang",
  ownerPhone: "+39 333 000 0001",
  vaccineValidUntil: "2027-03-15",
  mode: "identity", // 朋友 身份 失物招领 支票 来 来 来
  lost: false,
  lastSeen: "Piazza Leonardo da Vinci, 09:30",
};

// 朋友列表“朋友”上的平面列表“朋友”,详细内容用 ID 打开
export const FRIENDS = [
  { id: 2, name: "Mochi", breed: "Corgi", ownerName: "Ma Wenjun", ownerPhone: "+39 333 000 0002" },
  { id: 3, name: "Bobo", breed: "Poodle", ownerName: "Yu Haoyang", ownerPhone: "+39 333 000 0003" },
  { id: 4, name: "Coco", breed: "Golden Retriever", ownerName: "Peng Yanqiao", ownerPhone: "+39 333 000 0004" },
];

// 检查日志“ 检查内” 上的“ 检查内”, 使用 id 打开的细节
export const CHECKINS = [
  { id: 1, type: "walk", place: "Parco Sempione", time: "2026-11-28 09:41", friendId: 2 },
  { id: 2, type: "hospital", place: "Clinica Veterinaria Città Studi", time: "2026-11-20 15:00", friendId: 0 },
  { id: 3, type: "walk", place: "Parco Lambro", time: "2026-11-15 18:10", friendId: 3 },
];
