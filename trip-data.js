// =============================================================================
// ☢️ VAULT-TEC 國內一日冒險手冊 — 獨立設定與行程資料檔 (trip-data.js)
// =============================================================================
// 💡 改行程、加人減人、換日期、換 Firebase 設定，都只需要編輯這個檔案！
// =============================================================================

window.TRIP_CONFIG = {
  // 1. 任務基本資訊
  tripTitle: "VAULT 台北一日冒險：新北投 × 兒童新樂園",
  tripSubtitle: "新北投午餐 ➔ 百鬼夜行展 ➔ 兒童新樂園家庭日",
  tripStartDate: "2026-12-06T11:00:00+08:00",
  tripYear: "2026",
  storagePrefix: "vault_beitou_daytrip_v1",
  firebaseDbPrefix: "vault_beitou_daytrip_v1",

  // 2. 🔥 跨裝置多人即時連線設定 (Firebase Realtime Database)
  // 👉 留空時會自動以「單機模式」運作；若要三人跨手機同步裝備、寶箱與大廳走動，填入 Firebase 設定即可！
  firebaseConfig: {
    apiKey: "",
    authDomain: "",
    databaseURL: "",
    projectId: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: ""
  },

  // 3. 領隊遺漏檢查優先掃描的必帶裝備 ID（對應下方 defaultChecklist）
  criticalCheckIds: ["c1", "c2", "c3", "c4"],

  // 4. 3 位避難所小隊成員（晏廷、下巴、德豪）
  members: [
    {
      id: "hero1",
      name: "晏廷",
      en: "YAN-TING",
      role: "",
      special: "",
      isCaptain: true,
      avatar: "avatars/hero1.jpg",
      sprite: "sprites/hero1.gif",
      sheet: "sheets/hero1_4x4.png",
      quote: "「11 點新北投吃飯，一路玩到晚上 9 點兒童新樂園！」",
      gearNote: ""
    },
    {
      id: "hero2",
      name: "下巴",
      en: "XIABA",
      role: "",
      special: "",
      isCaptain: false,
      avatar: "avatars/hero2.jpg",
      sprite: "sprites/hero2.gif",
      sheet: "sheets/hero2_4x4.png",
      quote: "「登山包跟靴子都準備好了，出發！」",
      gearNote: ""
    },
    {
      id: "hero3",
      name: "得豪",
      en: "DEHAO",
      role: "",
      special: "",
      isCaptain: false,
      avatar: "avatars/hero3.jpg",
      sprite: "sprites/hero3.gif",
      sheet: "sheets/hero3_4x4.png",
      quote: "「出發啦！今天先去新北投吃飯，晚上兒童新樂園玩起來！」",
      gearNote: ""
    }
  ],

  // 5. ☢️ 3D 廢土工業機庫初始站位（對應上方 3 位成員的 id）
  tavernSpots: {
    hero1: { x: -1.2, z: -2.2, dir: "down" },
    hero2: { x: -5.2, z:  1.0, dir: "right" },
    hero3: { x:  5.4, z: -3.2, dir: "left" }
  },

  // 6. 🎒 國內一日遊預設個人裝備檢查清單（3 人各一份）
  defaultChecklist: [
    { id: "c1", text: "💳 悠遊卡 ／ 交通票卡（確認餘額足夠搭捷運）", done: false },
    { id: "c2", text: "🔋 行動電源 ＋ 充電線（從早玩到 21:00 必備）", done: false },
    { id: "c3", text: "🎟️ 百鬼夜行展門票 ／ 兒童新樂園家庭日手環", done: false },
    { id: "c4", text: "💵 現金、信用卡或行動支付（餐費與紀念品）", done: false },
    { id: "c5", text: "💧 隨身水壺 ／ 個人飲用水", done: false },
    { id: "c6", text: "☂️ 輕便折疊傘 ／ 防曬小物", done: false },
    { id: "c7", text: "🧥 薄外套（晚上 18:30–21:00 戶外玩設施防風）", done: false },
    { id: "c8", text: "🧻 面紙、濕紙巾與個人常備小物", done: false }
  ],

  // 7. 📅 一日冒險任務時間軸（新北投 ➔ 百鬼夜行展 ➔ 兒童新樂園家庭日）
  itineraryDays: [
    {
      day: 1,
      date: "一日任務",
      title: "新北投午餐 ➔ 百鬼夜行展 ➔ 兒童新樂園家庭日",
      location: "台北市・北投區 ➔ 士林區（國內一日遊）",
      items: ["💳 悠遊卡", "🔋 行動電源", "🎟️ 展票／兒童新樂園手環", "🧥 夜間薄外套", "☂️ 輕便雨具"],
      events: [
        {
          time: "11:00",
          tag: "🍜 午餐補給",
          desc: "<b>新北投集合吃飯</b>：於新北投捷運站周邊碰面享用午餐，補滿體力與水分！"
        },
        {
          time: "13:00 左右",
          tag: "👹 特展探索",
          desc: "<b>參觀「百鬼夜行」特展</b>：進入妖怪世界拍照打卡、逛展場與限定紀念品區。"
        },
        {
          time: "15:00 左右",
          tag: "🎡 轉場報到",
          desc: "<b>前往兒童新樂園家庭日</b>：移動至台北兒童新樂園完成報到、領取並配戴<b>家庭日手環</b>。"
        },
        {
          time: "16:00",
          tag: "🍽️ 預定晚餐",
          desc: "<b>16:00 預定晚餐補給</b>：準時入座享用預定晚餐，趁設施開放前先吃飽喝足！"
        },
        {
          time: "18:30 - 21:00",
          tag: "🎢 星光攻略",
          desc: "<b>憑手環暢玩遊樂設備！</b>18:30 起全力攻略園區各大設施（摩天輪、雲霄飛車、星光排隊衝刺）。"
        },
        {
          time: "21:00",
          tag: "🏠 任務完成",
          desc: "<b>活動圓滿結束</b>：21:00 撤離兒童新樂園，清點裝備完畢、各自平安返家！"
        }
      ],
      quickMaps: [
        {
          label: "🚆 導航：新北投捷運站",
          url: "https://www.google.com/maps/search/?api=1&query=新北投捷運站"
        },
        {
          label: "🎡 導航：台北兒童新樂園",
          url: "https://www.google.com/maps/search/?api=1&query=台北市立兒童新樂園"
        }
      ]
    }
  ]
};
