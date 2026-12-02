// =============================================================================
// ☢️ 異塵餘生 廢土工業機庫大廳 (Three.js HD-2D 38 × 26)
// - 採用 Banana AI 設計之 Overseer 復古 CRT 終端機貼圖 (textures/overseer_terminal.jpg)
// - Fallout 4 紅火箭車庫風格：T-60 動力裝甲黃色液壓整備台、類比儀表檢修櫃、紅色機械工具車、
//   油漬水泥鋼板地面、生鏽鐵管工業牆面、核子可樂維修吧檯、北投×兒樂戰術地圖桌、Vault 111 齒輪大門
// - 全手機友善操作：隱形浮動搖桿拖曳 ＋ 點地板自動走路 ＋ 點隊友頭上冒 😊 微笑氣泡 ＋ 點設施自動互動
// =============================================================================
(function () {
  const DIR_ROW = { down: 0, left: 1, right: 2, up: 3 };

  // 超寬敞廢土工業機庫活動範圍 (38 x 26)
  const ROOM_BOUNDS = { minX: -16.4, maxX: 16.4, minZ: -10.2, maxZ: 10.6 };
  const OBSTACLES = [
    // 西側核子可樂補給維修吧檯
    { minX: -17.5, maxX: -12.6, minZ: -5.8, maxZ: 4.8 },
    // 中央偏南「北投×兒樂 戰術全息地圖桌」
    { minX: -2.6, maxX: 2.6, minZ: 4.0, maxZ: 6.4 },
    // 西南角廢土工業工具長桌
    { minX: -10.2, maxX: -7.2, minZ: 4.8, maxZ: 6.8 },
    // 東南角廢土工業工具長桌
    { minX: 7.4, maxX: 10.4, minZ: 4.8, maxZ: 6.8 },
    // 四根生鏽工字鋼立柱
    { minX: -6.9, maxX: -5.7, minZ: -3.9, maxZ: -2.7 },
    { minX:  5.7, maxX:  6.9, minZ: -3.9, maxZ: -2.7 },
    { minX: -6.9, maxX: -5.7, minZ:  2.4, maxZ:  3.6 },
    { minX:  5.7, maxX:  6.9, minZ:  2.4, maxZ:  3.6 }
  ];

  // 角色初始站位（優先讀取 trip-data.js 的 tavernSpots）
  const DEFAULT_SPOTS = (window.TRIP_CONFIG && window.TRIP_CONFIG.tavernSpots) || {
    hero1: { x:  0.0, z:  0.6, dir: "down" },
    hero2: { x: -4.2, z: -1.6, dir: "down" },
    hero3: { x:  4.2, z: -1.6, dir: "down" }
  };

  // 廢土機庫大廳可互動設備＆任務出口
  const INTERACTABLES = [
    {
      id: "power-armor-bay",
      type: "armor",
      title: "🛡️ T-60 動力裝甲整備工作站",
      actionLabel: "🎒 檢視隨身裝備＆手環清單",
      x: 0.0,
      z: -9.8,
      walkX: 0.0,
      walkZ: -8.2,
      radius: 3.1,
      trigger: () => { if (window.switchTab) window.switchTab("bag"); }
    },
    {
      id: "portal-osaka",
      type: "adventure",
      title: "⚙️ VAULT 111 任務出口：新北投 × 兒樂",
      actionLabel: "⚙️ 開啟一日任務簡報",
      x: 9.2,
      z: -9.8,
      walkX: 9.2,
      walkZ: -8.2,
      radius: 3.0,
      trigger: () => { if (window.openOsakaPortalDialog) window.openOsakaPortalDialog(); }
    },
    {
      id: "portal-future",
      type: "future",
      title: "📡 未來荒土探索傳送門",
      actionLabel: "📡 查看預留頻道",
      x: 15.6,
      z: -0.6,
      walkX: 14.2,
      walkZ: -0.6,
      radius: 2.8,
      trigger: () => { if (window.openFuturePortalDialog) window.openFuturePortalDialog(); }
    },
    {
      id: "board-guild",
      type: "board",
      title: "🖥️ OVERSEER 任務佈告終端機",
      actionLabel: "🖥️ 閱讀終端機情報",
      x: -5.8,
      z: -9.8,
      walkX: -5.8,
      walkZ: -8.4,
      radius: 2.9,
      trigger: () => { if (window.openGuildBoardDialog) window.openGuildBoardDialog(); }
    },
    {
      id: "map-table",
      type: "map",
      title: "🗺️ 北投 × 兒樂 戰術全息地圖桌",
      actionLabel: "📅 查看一日任務時間軸",
      x: 0.0,
      z: 5.2,
      walkX: 0.0,
      walkZ: 3.1,
      radius: 3.0,
      trigger: () => { if (window.switchTab) window.switchTab("quest"); }
    },
    {
      id: "tavern-bar",
      type: "bar",
      title: "🥤 核子可樂廢土補給吧檯",
      actionLabel: "🥤 領取冰鎮核子可樂",
      x: -12.0,
      z: -0.6,
      walkX: -11.4,
      walkZ: -0.6,
      radius: 2.7,
      trigger: () => { if (window.openTavernBarDialog) window.openTavernBarDialog(); }
    }
  ];

  let scene, camera, renderer, raycaster, floorMesh;
  let initialized = false;
  let isActiveTab = false;
  let lastFrameTime = performance.now();
  let elapsed = 0;

  let fireLight = null;
  let fireParticles = [];
  let chestSparkles = [];
  let candleFlames = [];
  let lanternLights = [];
  let osakaRing = null;
  let osakaCurtain = null;
  let futureRing = null;
  let targetMarker = null;

  const clickableMeshes = [];
  const actorMap = {};
  let currentPlayerId = (window.TRIP_CONFIG && window.TRIP_CONFIG.members && window.TRIP_CONFIG.members[0].id) || "hero1";
  let remotePositions = {};
  let lastSyncSent = 0;

  const keys = { up: false, down: false, left: false, right: false };
  const joyVec = { x: 0, z: 0 };
  let activePointer = null;
  let walkGoal = null;
  let nearestTarget = null;
  let smileTexCache = null;

  // ===========================================================================
  // 高精細像素美術貼圖工具 (256x256 精繪貼圖 + AI 圖片載入)
  // ===========================================================================
  function makePixelCanvasTexture(w, h, drawFn, repeatX = 1, repeatY = 1) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const ctx = c.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    drawFn(ctx, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.magFilter = THREE.NearestFilter;
    tex.minFilter = THREE.NearestFilter;
    tex.colorSpace = THREE.SRGBColorSpace;
    if (repeatX > 1 || repeatY > 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    return tex;
  }

  // ☢️ FALLOUT 4 紅火箭車庫：油漬龜裂水泥＋生鏽防滑鐵板地板貼圖
  function createVaultFloorTexture() {
    return makePixelCanvasTexture(128, 128, (ctx, w, h) => {
      ctx.fillStyle = "#24211c";
      ctx.fillRect(0, 0, w, h);
      const shades = ["#2f2b24", "#2a2620", "#332e26", "#2c2821"];
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 2; c++) {
          const x = c * 64, y = r * 64;
          ctx.fillStyle = shades[r * 2 + c];
          ctx.fillRect(x + 2, y + 2, 60, 60);
          // 磨損邊緣與油垢斑點
          ctx.fillStyle = "rgba(180, 155, 115, 0.08)";
          ctx.fillRect(x + 3, y + 3, 58, 2);
          ctx.fillStyle = "rgba(15, 12, 8, 0.35)";
          ctx.fillRect(x + 12 + c * 9, y + 18 + r * 7, 16, 10);
          ctx.fillStyle = "rgba(138, 72, 34, 0.22)";
          ctx.fillRect(x + 36 - c * 6, y + 40 - r * 5, 14, 9);
          // 四角生鏽地錨螺栓
          ctx.fillStyle = "#16130f";
          [[6, 6], [56, 6], [6, 56], [56, 56]].forEach(([rx, ry]) => {
            ctx.fillRect(x + rx, y + ry, 3, 3);
          });
          // 工業水泥龜裂細紋
          ctx.fillStyle = "#1a1712";
          ctx.fillRect(x + 20, y + 8, 2, 18);
          ctx.fillRect(x + 22, y + 24, 10, 2);
        }
      }
      // 斑駁的廠房黑黃地坪線
      ctx.fillStyle = "rgba(196, 146, 36, 0.22)";
      ctx.fillRect(0, 0, w, 2);
      ctx.fillRect(0, 0, 2, h);
    }, 9, 6);
  }

  // ☢️ FALLOUT 4 紅火箭機庫：斑駁橄欖灰水泥牆＋生鏽瓦楞鐵板護牆＋外露鏽蝕管線
  function createRichWallTexture() {
    return makePixelCanvasTexture(256, 128, (ctx, w, h) => {
      // 上半部：油煙斑駁橄欖棕水泥牆（比照 Fallout 4 紅火箭車庫牆色）
      ctx.fillStyle = "#3f3b31";
      ctx.fillRect(0, 0, w, 78);
      // 垂直污漬、水痕與鏽斑
      for (let x = 0; x < w; x += 24) {
        ctx.fillStyle = "rgba(24, 21, 16, 0.28)";
        ctx.fillRect(x, 0, 3, 78);
        ctx.fillStyle = "rgba(132, 68, 30, 0.2)";
        ctx.fillRect(x + 6, 14 + (x % 18), 8, 28);
      }
      // 頂部生鏽工字鋼樑＋外露排氣鏽管
      ctx.fillStyle = "#221e19";
      ctx.fillRect(0, 0, w, 13);
      ctx.fillStyle = "#5c4836";
      ctx.fillRect(0, 3, w, 4);
      ctx.fillStyle = "#7a4424";
      ctx.fillRect(0, 9, w, 3);
      // 垂直鏽蝕結構鋼柱＋鉚釘
      [0, 124, 244].forEach(bx => {
        ctx.fillStyle = "#1e1a16";
        ctx.fillRect(bx, 0, 12, h);
        ctx.fillStyle = "#4d463a";
        ctx.fillRect(bx + 2, 0, 7, h);
        ctx.fillStyle = "rgba(145, 72, 28, 0.45)";
        ctx.fillRect(bx + 2, 26, 7, 18);
        for (let ry = 16; ry < h - 8; ry += 18) {
          ctx.fillStyle = "#14110e";
          ctx.fillRect(bx + 4, ry, 3, 3);
        }
      });
      // 褪色磨損的工業警示黃腰帶
      ctx.fillStyle = "#b5851f";
      ctx.fillRect(0, 68, w, 7);
      ctx.fillStyle = "#2b251c";
      for (let sx = 0; sx < w; sx += 20) {
        ctx.fillRect(sx, 68, 7, 7);
      }
      // 下半部：生鏽深灰瓦楞鐵板護牆
      ctx.fillStyle = "#2c2a26";
      ctx.fillRect(0, 75, w, 45);
      for (let x = 12; x < w - 12; x += 10) {
        if (Math.abs(x - 124) < 10) continue;
        ctx.fillStyle = (x % 20 === 0) ? "#3b3831" : "#211f1b";
        ctx.fillRect(x, 76, 5, 43);
        if ((x * 7) % 5 === 0) {
          ctx.fillStyle = "rgba(142, 66, 26, 0.35)";
          ctx.fillRect(x, 94, 5, 22);
        }
      }
      // 底部厚重黑黃警示防撞踢腳板
      ctx.fillStyle = "#171512";
      ctx.fillRect(0, 120, w, 8);
      ctx.fillStyle = "#c28e1e";
      for (let x = 0; x < w; x += 16) {
        ctx.fillRect(x, 121, 8, 6);
      }
    }, 6, 1);
  }

  // ☢️ 廢土機庫防爆鐵柵窗（望見夕陽塵霧與兒童新樂園摩天輪剪影）
  function createArchWindowTexture() {
    return makePixelCanvasTexture(128, 160, (ctx, w, h) => {
      ctx.fillStyle = "#1f1c18";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#4d4438";
      ctx.fillRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = "#8a5228";
      ctx.fillRect(8, 8, w - 16, h - 16);

      ctx.save();
      ctx.beginPath();
      ctx.rect(14, 14, w - 28, h - 28);
      ctx.clip();

      const sky = ctx.createLinearGradient(0, 14, 0, h - 14);
      sky.addColorStop(0, "#29231b");
      sky.addColorStop(0.45, "#5c4a32");
      sky.addColorStop(0.8, "#b87a35");
      sky.addColorStop(1, "#df9f47");
      ctx.fillStyle = sky;
      ctx.fillRect(14, 14, w - 28, h - 28);

      // 遠方山巒與摩天輪剪影（兒童新樂園彩蛋）
      ctx.fillStyle = "#261f18";
      ctx.beginPath();
      ctx.moveTo(14, 146); ctx.lineTo(42, 102); ctx.lineTo(76, 124);
      ctx.lineTo(100, 98); ctx.lineTo(114, 146); ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#f2c15a";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(82, 92, 16, 0, Math.PI * 2); ctx.stroke();

      // 工業防爆鐵柵網格
      ctx.fillStyle = "#24201b";
      ctx.fillRect(w / 2 - 3, 14, 6, h - 28);
      ctx.fillRect(14, 52, w - 28, 5);
      ctx.fillRect(14, 98, w - 28, 5);
      ctx.restore();
    });
  }

  // 🖥️ 備用 OVERSEER CRT 終端機貼圖（主視覺優先載入 Banana 生成之 textures/overseer_terminal.jpg）
  function createQuestBoardTexture() {
    return makePixelCanvasTexture(256, 160, (ctx, w, h) => {
      ctx.fillStyle = "#08140d";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#3dff85";
      ctx.lineWidth = 5;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = "#1ec960";
      ctx.fillRect(10, 10, w - 20, 20);
      ctx.fillStyle = "#04140a";
      ctx.font = 'bold 13px monospace';
      ctx.fillText("OVERSEER // MISSION CRT", 24, 24);
      ctx.fillStyle = "#3dff85";
      for (let ly = 42; ly < 142; ly += 12) {
        ctx.fillRect(16, ly, 126 - ((ly * 11) % 38), 4);
      }
      ctx.strokeStyle = "#3dff85";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(196, 88, 36, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(196, 88, 20, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#f5ca3c";
      ctx.beginPath(); ctx.arc(204, 78, 5, 0, Math.PI * 2); ctx.fill();
    });
  }

  // 🥤 廢土核子可樂補給吧檯正面（鏽蝕瓦楞鐵皮＋紅白褪色條紋＋黑黃防撞底條）
  function createBarFrontTexture() {
    return makePixelCanvasTexture(256, 96, (ctx, w, h) => {
      ctx.fillStyle = "#2b2620";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#6e2520";
      ctx.fillRect(0, 6, w, 16);
      ctx.fillStyle = "#3b352d";
      ctx.fillRect(0, 22, w, h - 36);
      for (let x = 8; x < w - 12; x += 32) {
        ctx.fillStyle = "#25211c";
        ctx.fillRect(x, 26, 26, 50);
        ctx.fillStyle = "#4a4339";
        ctx.fillRect(x + 3, 29, 20, 44);
        ctx.fillStyle = "rgba(148, 70, 26, 0.35)";
        ctx.fillRect(x + 5, 52, 14, 16);
      }
      ctx.fillStyle = "#171410";
      ctx.fillRect(0, h - 14, w, 14);
      ctx.fillStyle = "#c9961c";
      for (let sx = 0; sx < w; sx += 18) {
        ctx.fillRect(sx, h - 10, 9, 6);
      }
    });
  }

  // ☢️ 廢土生鏽油桶貼圖（斑駁黃黑輻射警示帶＋鐵鏽流痕）
  function createBarrelTexture() {
    return makePixelCanvasTexture(64, 64, (ctx, w, h) => {
      ctx.fillStyle = "#4d4336";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#b88418";
      ctx.fillRect(0, 19, w, 26);
      // 鏽斑與油漬
      ctx.fillStyle = "rgba(128, 54, 20, 0.55)";
      ctx.fillRect(6, 4, 14, 18);
      ctx.fillRect(42, 34, 16, 22);
      [10, 48].forEach(hy => {
        ctx.fillStyle = "#1e1a16";
        ctx.fillRect(0, hy, w, 6);
        ctx.fillStyle = "#695c4d";
        ctx.fillRect(0, hy + 1, w, 2);
      });
      // 中央輻射警告圓點
      ctx.fillStyle = "#1a1714";
      ctx.beginPath(); ctx.arc(32, 32, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#d9a520";
      ctx.beginPath(); ctx.arc(32, 32, 3.5, 0, Math.PI * 2); ctx.fill();
    });
  }

  // 🔧 廢土工業金屬檢修工作桌面貼圖
  function createFeastTableTexture() {
    return makePixelCanvasTexture(192, 128, (ctx, w, h) => {
      ctx.fillStyle = "#292520";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#403b33";
      ctx.fillRect(6, 6, w - 12, h - 12);
      // 刮痕與油漬
      ctx.fillStyle = "rgba(138, 66, 28, 0.35)";
      ctx.fillRect(24, 22, 42, 26);
      ctx.fillRect(118, 68, 48, 30);
      ctx.fillStyle = "#c28e1e";
      ctx.fillRect(6, 6, w - 12, 4);
      ctx.fillRect(6, h - 10, w - 12, 4);
    });
  }

  // ☢️ 廢土機庫中央鋼鐵檢修地墊（斑駁防滑鐵板＋黑黃警示框＋VAULT GARAGE 噴漆）
  function createGrandRugTexture() {
    return makePixelCanvasTexture(256, 160, (ctx, w, h) => {
      ctx.fillStyle = "#1c1915";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#312d26";
      ctx.fillRect(10, 8, w - 20, h - 16);
      // 外圈黑黃斜紋警戒框
      ctx.strokeStyle = "#c4901d";
      ctx.lineWidth = 6;
      ctx.strokeRect(14, 12, w - 28, h - 24);
      ctx.fillStyle = "#1c1915";
      for (let i = 14; i < w - 20; i += 22) {
        ctx.fillRect(i, 9, 10, 7);
        ctx.fillRect(i, h - 16, 10, 7);
      }
      // 油污與鏽蝕斑塊
      ctx.fillStyle = "rgba(18, 15, 11, 0.38)";
      ctx.beginPath(); ctx.arc(62, 54, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(130, 62, 24, 0.25)";
      ctx.beginPath(); ctx.arc(198, 112, 26, 0, Math.PI * 2); ctx.fill();
      // 中央斑駁齒輪噴漆標誌
      const mx = w / 2, my = h / 2;
      ctx.fillStyle = "#b5851f";
      for (let a = 0; a < 8; a++) {
        const ang = (a * Math.PI) / 4;
        ctx.save();
        ctx.translate(mx, my);
        ctx.rotate(ang);
        ctx.fillRect(-7, -40, 14, 14);
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(mx, my, 32, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#2b2720";
      ctx.beginPath(); ctx.arc(mx, my, 23, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#d9a72e";
      ctx.font = 'bold 17px monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("GARAGE", mx, my + 1);
    });
  }

  // 📟 動力裝甲站左側：Fallout 4 黃色類比指針檢修儀表盤貼圖（比照紅火箭車庫截圖！）
  function createGaugeConsoleTexture() {
    return makePixelCanvasTexture(128, 128, (ctx, w, h) => {
      ctx.fillStyle = "#9c7316";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#2e261b";
      ctx.fillRect(6, 6, w - 12, h - 12);
      // 2 排 × 3 個復古發黃指針表頭
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 3; c++) {
          const cx = 26 + c * 38;
          const cy = 32 + r * 40;
          ctx.fillStyle = "#191510";
          ctx.fillRect(cx - 15, cy - 15, 30, 30);
          ctx.fillStyle = "#d9c79a";
          ctx.beginPath(); ctx.arc(cx, cy, 11, 0, Math.PI * 2); ctx.fill();
          ctx.strokeStyle = "#2a2015";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + ((r + c) % 2 === 0 ? 7 : -6), cy - 6);
          ctx.stroke();
        }
      }
      // 下方工業旋鈕與開關
      for (let sx = 20; sx < 112; sx += 22) {
        ctx.fillStyle = "#7a3b1e";
        ctx.beginPath(); ctx.arc(sx, 104, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#d4a428";
        ctx.fillRect(sx - 2, 100, 4, 4);
      }
    });
  }

  // 🔨 動力裝甲站右側：木質工具洞洞板貼圖（扳手、鋸子、夾鉗，比照紅火箭車庫截圖！）
  function createPegboardTexture() {
    return makePixelCanvasTexture(128, 128, (ctx, w, h) => {
      ctx.fillStyle = "#5c4a35";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#3a2e20";
      for (let y = 10; y < h - 8; y += 10) {
        for (let x = 10; x < w - 8; x += 10) {
          ctx.fillRect(x, y, 2, 2);
        }
      }
      // 懸掛的生鏽鋸子與扳手剪影
      ctx.fillStyle = "#2b2926";
      ctx.fillRect(16, 22, 10, 46);
      ctx.fillRect(14, 18, 14, 8);
      ctx.fillRect(42, 24, 8, 52);
      ctx.fillRect(64, 28, 44, 14);
      ctx.fillStyle = "#7a311e";
      ctx.fillRect(102, 26, 12, 18);
      ctx.fillStyle = "#8a5228";
      ctx.fillRect(22, 86, 80, 10);
    });
  }

  // 🥤 核子可樂＆醫療針＆機油罐生鏽鐵架貼圖
  function createBarShelfTexture() {
    return makePixelCanvasTexture(220, 128, (ctx, w, h) => {
      ctx.fillStyle = "#221e19";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#332e27";
      ctx.fillRect(6, 6, w - 12, h - 12);
      const bottleColors = ["#38e8ff", "#d9362e", "#52ff96", "#d9a223", "#38e8ff", "#d9362e"];
      [28, 66, 104].forEach((sy, r) => {
        ctx.fillStyle = "#1a1714";
        ctx.fillRect(6, sy + 14, w - 12, 8);
        ctx.fillStyle = "#8f5226";
        ctx.fillRect(8, sy + 16, w - 16, 3);
        for (let bx = 18; bx < w - 24; bx += 18) {
          const col = bottleColors[(bx + r * 3) % bottleColors.length];
          ctx.fillStyle = "#12100d";
          ctx.fillRect(bx - 1, sy - 4, 12, 18);
          ctx.fillStyle = col;
          ctx.fillRect(bx + 1, sy, 8, 13);
          ctx.fillStyle = "rgba(255,255,255,0.75)";
          ctx.fillRect(bx + 2, sy + 2, 2, 6);
        }
      });
    });
  }

  // 🧰 廢土紅黑工業零件工具櫃貼圖
  function createBookshelfTexture() {
    return makePixelCanvasTexture(128, 160, (ctx, w, h) => {
      ctx.fillStyle = "#241f1a";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#7a241d";
      ctx.fillRect(8, 8, w - 16, h - 16);
      for (let row = 0; row < 5; row++) {
        const y = 14 + row * 28;
        ctx.fillStyle = "#912c24";
        ctx.fillRect(14, y, w - 28, 22);
        ctx.fillStyle = "#291815";
        ctx.fillRect(14, y + 20, w - 28, 3);
        // 銀灰生鏽金屬抽屜手把
        ctx.fillStyle = "#b5aba0";
        ctx.fillRect(w / 2 - 22, y + 7, 44, 5);
        // 磨損刮漆鏽痕
        ctx.fillStyle = "rgba(92, 46, 22, 0.45)";
        ctx.fillRect(16 + (row * 17) % 50, y + 2, 18, 10);
      }
    });
  }

  // ⚙️ 巨型生鏽鋼鐵 VAULT 111 齒輪防爆大門貼圖
  function createOsakaPortalArtTexture() {
    return makePixelCanvasTexture(192, 192, (ctx, w, h) => {
      ctx.fillStyle = "#1a1714";
      ctx.fillRect(0, 0, w, h);
      // 門框斑駁黑黃警示條
      for (let i = 0; i < w; i += 16) {
        ctx.fillStyle = (i % 32 === 0) ? "#c28e1e" : "#221e1a";
        ctx.fillRect(i, 0, 16, 12);
        ctx.fillRect(i, h - 12, 16, 12);
      }
      const cx = w / 2, cy = h / 2;
      // 巨型鏽蝕鋼鐵齒輪門
      ctx.fillStyle = "#5c5549";
      for (let a = 0; a < 8; a++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((a * Math.PI) / 4);
        ctx.fillRect(-14, -76, 28, 26);
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(cx, cy, 62, 0, Math.PI * 2); ctx.fill();
      // 鐵鏽斑塊
      ctx.fillStyle = "rgba(135, 62, 24, 0.45)";
      ctx.beginPath(); ctx.arc(cx - 24, cy - 16, 20, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 22, cy + 20, 18, 0, Math.PI * 2); ctx.fill();

      ctx.lineWidth = 6;
      ctx.strokeStyle = "#c9961c";
      ctx.beginPath(); ctx.arc(cx, cy, 52, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#363129";
      ctx.beginPath(); ctx.arc(cx, cy, 46, 0, Math.PI * 2); ctx.fill();
      // Pip-Boy 綠色解鎖環與編號
      ctx.strokeStyle = "#3dff85";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(cx, cy, 36, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#e0ad2b";
      ctx.font = 'bold 28px monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("111", cx, cy - 8);
      ctx.fillStyle = "#52ff96";
      ctx.font = 'bold 13px "Microsoft JhengHei", sans-serif';
      ctx.fillText("新北投×兒樂", cx, cy + 18);
    });
  }

  // 🗺️ Pip-Boy 螢光綠戰術全息地圖桌（新北投 ➔ 百鬼夜行 ➔ 兒童新樂園）
  function createDetailedKansaiMapTexture() {
    return makePixelCanvasTexture(384, 224, (ctx, w, h) => {
      ctx.fillStyle = "#292520";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#08170e";
      ctx.fillRect(14, 14, w - 28, h - 28);
      ctx.strokeStyle = "#3dff85";
      ctx.lineWidth = 3;
      ctx.strokeRect(14, 14, w - 28, h - 28);
      // 雷達座標格線
      ctx.strokeStyle = "rgba(61, 255, 133, 0.2)";
      ctx.lineWidth = 1;
      for (let x = 38; x < w - 20; x += 28) {
        ctx.beginPath(); ctx.moveTo(x, 16); ctx.lineTo(x, h - 16); ctx.stroke();
      }
      for (let y = 38; y < h - 20; y += 28) {
        ctx.beginPath(); ctx.moveTo(16, y); ctx.lineTo(w - 16, y); ctx.stroke();
      }
      // 台北北投→士林任務路線虛線
      ctx.strokeStyle = "#e5b22c";
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.moveTo(76, 68);
      ctx.lineTo(186, 98);
      ctx.lineTo(298, 152);
      ctx.stroke();
      ctx.setLineDash([]);
      // 3 個任務光點與標籤
      [[76, 68, "11:00 新北投"], [186, 98, "百鬼夜行展"], [298, 152, "15:00 兒童新樂園"]].forEach(([px, py, lbl]) => {
        ctx.fillStyle = "#3dff85";
        ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#f2c64b";
        ctx.font = 'bold 14px "Microsoft JhengHei", sans-serif';
        ctx.fillText(lbl, px - 38, py - 14);
      });
    });
  }

  // 🏗️ 生鏽工字鋼柱貼圖
  function createPillarWoodTexture() {
    return makePixelCanvasTexture(64, 160, (ctx, w, h) => {
      ctx.fillStyle = "#36312a";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#4d463c";
      ctx.fillRect(10, 0, w - 20, h);
      ctx.fillStyle = "rgba(138, 62, 24, 0.42)";
      ctx.fillRect(10, 28, w - 20, 34);
      ctx.fillRect(10, 102, w - 20, 26);
      [14, 76, 138].forEach(by => {
        ctx.fillStyle = "#1c1814";
        ctx.fillRect(0, by, w, 12);
        ctx.fillStyle = "#c28e1e";
        ctx.fillRect(0, by + 3, w, 5);
      });
    });
  }

  function createStoneBaseTexture() {
    return makePixelCanvasTexture(64, 64, (ctx, w, h) => {
      ctx.fillStyle = "#26231e";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#3b362e";
      ctx.fillRect(2, 2, w - 4, h - 4);
      ctx.fillStyle = "#b88418";
      ctx.fillRect(0, 0, w, 6);
    });
  }

  function createWarmHaloTexture() {
    const c = document.createElement("canvas");
    c.width = 64; c.height = 64;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, "rgba(255, 224, 148, 0.92)");
    g.addColorStop(0.45, "rgba(235, 162, 62, 0.38)");
    g.addColorStop(1, "rgba(180, 100, 30, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createSignSprite(text, bgColor = "#0b2417", borderColor = "#f5ca3c", textColor = "#52ff96") {
    const c = document.createElement("canvas");
    c.width = 420;
    c.height = 82;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#040d08";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = borderColor;
    ctx.fillRect(4, 4, c.width - 8, c.height - 8);
    ctx.fillStyle = bgColor;
    ctx.fillRect(9, 9, c.width - 18, c.height - 18);

    ctx.font = 'bold 28px "DotGothic16", "Microsoft JhengHei", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#031209";
    ctx.fillText(text, c.width / 2 + 2, c.height / 2 + 3);
    ctx.fillStyle = textColor;
    ctx.fillText(text, c.width / 2, c.height / 2 + 1);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(4.3, 0.86, 1);
    sp.renderOrder = 20;
    return sp;
  }

  function createNameTagSprite(name, isOnline, isCurrent) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 68;
    const ctx = c.getContext("2d");

    const bg = isCurrent ? "rgba(27, 75, 138, 0.94)" : "rgba(8, 26, 17, 0.9)";
    const border = isCurrent ? "#f5ca3c" : "#3dff85";

    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(12, 10, 232, 48, 12);
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = border;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(38, 34, 8, 0, Math.PI * 2);
    ctx.fillStyle = isOnline ? "#3dff85" : "#6c8c78";
    ctx.fill();

    ctx.font = 'bold 27px "DotGothic16", "Microsoft JhengHei", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = isCurrent ? "#ffe985" : "#d9ffe7";
    ctx.fillText(name + (isCurrent ? " ★" : ""), 140, 35);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function getSmileBubbleTexture() {
    if (smileTexCache) return smileTexCache;
    const c = document.createElement("canvas");
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#3b1908";
    ctx.beginPath(); ctx.roundRect(14, 10, 100, 86, 22); ctx.fill();
    ctx.beginPath(); ctx.moveTo(48, 92); ctx.lineTo(64, 118); ctx.lineTo(80, 92); ctx.closePath(); ctx.fill();

    ctx.fillStyle = "#fff9e6";
    ctx.beginPath(); ctx.roundRect(20, 16, 88, 74, 17); ctx.fill();
    ctx.beginPath(); ctx.moveTo(54, 88); ctx.lineTo(64, 108); ctx.lineTo(74, 88); ctx.closePath(); ctx.fill();

    ctx.fillStyle = "#ffd54f";
    ctx.beginPath(); ctx.arc(64, 53, 27, 0, Math.PI * 2); ctx.fill();
    ctx.lineWidth = 3.5; ctx.strokeStyle = "#8a4b08"; ctx.stroke();

    ctx.fillStyle = "rgba(255, 110, 110, 0.55)";
    ctx.beginPath(); ctx.ellipse(47, 57, 6, 4, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(81, 57, 6, 4, 0, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = "#4a2206";
    ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.arc(53, 50, 5.5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(75, 50, 5.5, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    ctx.beginPath(); ctx.arc(64, 56, 9, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();

    smileTexCache = new THREE.CanvasTexture(c);
    smileTexCache.colorSpace = THREE.SRGBColorSpace;
    return smileTexCache;
  }

  // ===========================================================================
  // 建立 38 × 26 異塵餘生 廢土工業機庫環境 (Fallout 4 Red Rocket Garage 風格)
  // ===========================================================================
  function buildTavernEnvironment() {
    const texLoader = new THREE.TextureLoader();

    // 共用廢土工業生鏽鋼鐵、斑駁警示黃、紅工具箱、動力裝甲橄欖鋼材質
    const oakDark = new THREE.MeshStandardMaterial({ color: 0x322d26, roughness: 0.78, metalness: 0.42 });
    const oakTop = new THREE.MeshStandardMaterial({ color: 0x4d463b, roughness: 0.72, metalness: 0.38 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xc9961c, emissive: 0x2b1d00, roughness: 0.55, metalness: 0.42 });
    const ironDarkMat = new THREE.MeshStandardMaterial({ color: 0x211e1a, roughness: 0.72, metalness: 0.58 });
    const rustMat = new THREE.MeshStandardMaterial({ color: 0x7d3f20, roughness: 0.88, metalness: 0.32 });
    const copperMat = new THREE.MeshStandardMaterial({ color: 0x8f4e28, roughness: 0.62, metalness: 0.52 });
    const toolRedMat = new THREE.MeshStandardMaterial({ color: 0x94271e, roughness: 0.64, metalness: 0.35 });
    const armorOliveMat = new THREE.MeshStandardMaterial({ color: 0x6c6d58, roughness: 0.52, metalness: 0.58 });
    const armorSteelMat = new THREE.MeshStandardMaterial({ color: 0x56544e, roughness: 0.48, metalness: 0.66 });
    const toriiRed = new THREE.MeshStandardMaterial({ color: 0x5c3c24, roughness: 0.74, metalness: 0.44 });
    const toriiDark = new THREE.MeshStandardMaterial({ color: 0xc28e1e, roughness: 0.58, metalness: 0.36 });
    const stoneBaseTex = createStoneBaseTexture();
    const stoneBaseMat = new THREE.MeshStandardMaterial({ map: stoneBaseTex, roughness: 0.86, metalness: 0.28 });
    const haloTex = createWarmHaloTexture();

    // 1. 地板：油漬龜裂水泥＋生鏽鋼板機庫地面
    const floorTex = createVaultFloorTexture();

    floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(38, 26),
      new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.84, metalness: 0.22 })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, 0, 0.2);
    scene.add(floorMesh);

    // 中央廢土機庫防滑鋼板檢修地墊
    const rugTex = createGrandRugTexture();
    const rug = new THREE.Mesh(
      new THREE.PlaneGeometry(12.2, 6.4),
      new THREE.MeshStandardMaterial({ map: rugTex, roughness: 0.88, metalness: 0.22 })
    );
    rug.rotation.x = -Math.PI / 2;
    rug.position.set(0, 0.015, -0.4);
    scene.add(rug);

    // 斑駁工業警戒導引地坪（通往 Vault 111 任務出口）
    const runner = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 5.2),
      new THREE.MeshStandardMaterial({ color: 0x3b352c, roughness: 0.9 })
    );
    runner.rotation.x = -Math.PI / 2;
    runner.position.set(9.2, 0.014, -6.2);
    scene.add(runner);
    [-1.32, 1.32].forEach(rx => {
      const strip = new THREE.Mesh(
        new THREE.PlaneGeometry(0.14, 5.2),
        new THREE.MeshStandardMaterial({ color: 0xc28e1e, roughness: 0.8 })
      );
      strip.rotation.x = -Math.PI / 2;
      strip.position.set(9.2 + rx, 0.017, -6.2);
      scene.add(strip);
    });

    // 2. 四周紅火箭車庫風格斑駁橄欖棕水泥牆＋瓦楞鐵護牆
    const wallTex = createRichWallTexture();
    const wallMat = new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.92 });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(38.4, 6.2, 0.5), wallMat);
    backWall.position.set(0, 3.1, -12.4);
    scene.add(backWall);

    const sideWallTex = createRichWallTexture();
    sideWallTex.repeat.set(4, 1);
    const sideWallMat = new THREE.MeshStandardMaterial({ map: sideWallTex, roughness: 0.92 });
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.2, 26.4), sideWallMat);
    leftWall.position.set(-18.8, 3.1, 0.4);
    scene.add(leftWall);

    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.2, 26.4), sideWallMat);
    rightWall.position.set(18.8, 3.1, 0.4);
    scene.add(rightWall);

    // 外露橫向生鏽工業蒸汽管線沿北牆與東牆貫穿
    const northPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 36.8, 8), rustMat);
    northPipe.rotation.z = Math.PI / 2;
    northPipe.position.set(0, 5.45, -12.02);
    scene.add(northPipe);
    const northPipe2 = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 36.8, 8), ironDarkMat);
    northPipe2.rotation.z = Math.PI / 2;
    northPipe2.position.set(0, 5.12, -12.06);
    scene.add(northPipe2);

    // 🪟 工業防爆鐵柵窗（無積雪，透出廢土夕陽橘黃微光）
    const archWinTex = createArchWindowTexture();
    const archWinMat = new THREE.MeshBasicMaterial({ map: archWinTex });

    function addArchWindow(wx, wy, wz, rotY) {
      const wg = new THREE.Group();
      wg.position.set(wx, wy, wz);
      wg.rotation.y = rotY;
      scene.add(wg);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.86, 0.24), ironDarkMat);
      wg.add(frame);
      const glass = new THREE.Mesh(new THREE.PlaneGeometry(2.08, 2.58), archWinMat);
      glass.position.z = 0.135;
      wg.add(glass);

      // 生鏽鋼鐵窗台與遮雨棚
      const sill = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.18, 0.42), rustMat);
      sill.position.set(0, -1.48, 0.14);
      wg.add(sill);
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.22, 0.34), ironDarkMat);
      lintel.position.set(0, 1.48, 0.08);
      wg.add(lintel);
      [-1.08, 1.08].forEach(cx => {
        const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.28), rustMat);
        bracket.position.set(cx, -1.68, 0.08);
        wg.add(bracket);
      });

      // 暖黃夕陽塵霧斜光
      const sunsetLight = new THREE.PointLight(0xe5a24a, 0.65, 7.5);
      sunsetLight.position.set(0, 0.15, 0.85);
      wg.add(sunsetLight);
    }

    addArchWindow(-13.4, 3.4, -12.06, 0);
    addArchWindow(14.8, 3.4, -12.06, 0);
    addArchWindow(18.46, 3.4, -6.8, -Math.PI / 2);
    addArchWindow(18.46, 3.4, 5.6, -Math.PI / 2);

    // 3. 🛡️ 北牆正中央主視覺：Fallout 4 紅火箭車庫「T-60 動力裝甲整備工作站」！
    //    （黃色液壓吊架＋T-60 動力裝甲本體＋Pip-Boy 綠色掃描右腿＋左側黃色指針儀表櫃＋右側洞洞板＆紅工具箱＋垂掛鐵鍊！）
    const paGroup = new THREE.Group();
    paGroup.position.set(0, 0, -11.25);
    scene.add(paGroup);

    const bayBase = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.24, 2.35), stoneBaseMat);
    bayBase.position.set(0, 0.12, 0.2);
    bayBase.userData = { clickType: "interactable", targetId: "power-armor-bay" };
    clickableMeshes.push(bayBase);
    paGroup.add(bayBase);

    // 地面兩條黑黃斑駁鋼鐵固定軌道（比照紅火箭車庫截圖底部黃色軌道！）
    [-1.25, 1.25].forEach(rx => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 2.1), brassMat);
      rail.position.set(rx, 0.3, 0.22);
      paGroup.add(rail);
      for (let rz = -0.65; rz <= 1.0; rz += 0.42) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.17, 0.14), ironDarkMat);
        stripe.position.set(rx, 0.3, rz);
        paGroup.add(stripe);
      }
    });

    // 經典 Fallout 4 黃色液壓動力裝甲吊架 (Power Armor Gantry)
    [-1.22, 1.22].forEach(gx => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.65, 0.28), brassMat);
      col.position.set(gx, 2.15, -0.22);
      col.userData = { clickType: "interactable", targetId: "power-armor-bay" };
      clickableMeshes.push(col);
      paGroup.add(col);
      // 液壓斜臂撐桿
      const boom = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.25, 0.22), brassMat);
      boom.position.set(gx * 0.85, 3.72, 0.16);
      boom.rotation.x = 0.65;
      paGroup.add(boom);
      const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.3, 8), ironDarkMat);
      piston.position.set(gx * 0.9, 3.1, 0.08);
      piston.rotation.x = 0.42;
      paGroup.add(piston);
    });
    const gantryCross = new THREE.Mesh(new THREE.BoxGeometry(2.75, 0.26, 0.34), brassMat);
    gantryCross.position.set(0, 4.18, 0.42);
    paGroup.add(gantryCross);
    const gantryBackBar = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.22, 0.22), rustMat);
    gantryBackBar.position.set(0, 3.85, -0.22);
    paGroup.add(gantryBackBar);

    // 兩條從頂部垂掛的生鏽鐵鍊（比照紅火箭車庫懸吊鐵鍊）
    [-1.78, 1.85].forEach(cx => {
      for (let cy = 2.6; cy <= 4.7; cy += 0.26) {
        const link = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 5, 8), ironDarkMat);
        link.position.set(cx, cy, 0.55);
        link.rotation.y = (Math.round(cy * 10) % 2 === 0) ? 0 : Math.PI / 2;
        paGroup.add(link);
      }
    });

    // 站立於吊架中央的 3D T-60 動力裝甲本體！
    const paSuit = new THREE.Group();
    paSuit.position.set(0, 0.34, 0.15);
    paGroup.add(paSuit);

    // 雙腿（右腿外覆 Pip-Boy 螢光綠維修掃描特效，直接致敬參考截圖！）
    const holoGreenMat = new THREE.MeshBasicMaterial({ color: 0x3dff85, transparent: true, opacity: 0.48, wireframe: false });
    const leftLeg = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.25, 0.42), armorSteelMat);
    leftLeg.position.set(-0.34, 0.72, 0);
    paSuit.add(leftLeg);
    const leftBoot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.58), ironDarkMat);
    leftBoot.position.set(-0.34, 0.14, 0.08);
    paSuit.add(leftBoot);

    const rightLeg = new THREE.Mesh(new THREE.BoxGeometry(0.36, 1.25, 0.42), armorOliveMat);
    rightLeg.position.set(0.34, 0.72, 0);
    paSuit.add(rightLeg);
    const rightBoot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.28, 0.58), ironDarkMat);
    rightBoot.position.set(0.34, 0.14, 0.08);
    paSuit.add(rightBoot);
    // Pip-Boy 綠色檢修掃描覆蓋層
    const holoLegOverlay = new THREE.Mesh(new THREE.BoxGeometry(0.46, 1.38, 0.54), holoGreenMat);
    holoLegOverlay.position.set(0.34, 0.72, 0.02);
    paSuit.add(holoLegOverlay);

    // 骨盆與重裝胸甲
    const pelvis = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.34, 0.52), ironDarkMat);
    pelvis.position.set(0, 1.46, 0);
    paSuit.add(pelvis);
    const chestMain = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.96, 0.74), armorOliveMat);
    chestMain.position.set(0, 2.08, 0.04);
    chestMain.userData = { clickType: "interactable", targetId: "power-armor-bay" };
    clickableMeshes.push(chestMain);
    paSuit.add(chestMain);
    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.56, 0.24), armorSteelMat);
    chestPlate.position.set(0, 2.14, 0.42);
    paSuit.add(chestPlate);
    const backFusionPack = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.85, 0.42), rustMat);
    backFusionPack.position.set(0, 2.16, -0.42);
    paSuit.add(backFusionPack);

    // 巨型弧形肩甲與雙臂
    [-0.78, 0.78].forEach(sx => {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), armorOliveMat);
      pauldron.scale.set(1.05, 0.85, 1.12);
      pauldron.position.set(sx, 2.48, 0.02);
      paSuit.add(pauldron);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.05, 0.34), armorSteelMat);
      arm.position.set(sx * 1.04, 1.78, 0.06);
      paSuit.add(arm);
    });

    // T-60 頭盔＋護目鏡細縫＋圓形呼吸濾嘴
    const helmet = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.58, 0.6), armorSteelMat);
    helmet.position.set(0, 2.86, 0.06);
    helmet.userData = { clickType: "interactable", targetId: "power-armor-bay" };
    clickableMeshes.push(helmet);
    paSuit.add(helmet);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.11, 0.08), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
    visor.position.set(0, 2.92, 0.36);
    paSuit.add(visor);
    const breather = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 8), ironDarkMat);
    breather.rotation.x = Math.PI / 2;
    breather.position.set(0, 2.74, 0.38);
    paSuit.add(breather);

    // 左側：Fallout 4 黃色類比指針檢修儀表櫃（比照截圖左側黃色儀表台！）
    const gaugeTex = createGaugeConsoleTexture();
    const gaugeConsole = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.25, 0.82), brassMat);
    gaugeConsole.position.set(-2.22, 0.86, 0.15);
    gaugeConsole.userData = { clickType: "interactable", targetId: "power-armor-bay" };
    clickableMeshes.push(gaugeConsole);
    paGroup.add(gaugeConsole);
    const gaugeTopPanel = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 0.82, 0.24),
      [brassMat, brassMat, brassMat, brassMat, new THREE.MeshStandardMaterial({ map: gaugeTex, roughness: 0.65 }), brassMat]
    );
    gaugeTopPanel.position.set(-2.22, 1.82, -0.05);
    gaugeTopPanel.rotation.x = -0.18;
    paGroup.add(gaugeTopPanel);

    // 右側：紅火箭車庫木質工具洞洞板＋經典紅色多層機械工具車！
    const pegTex = createPegboardTexture();
    const pegBoard = new THREE.Mesh(
      new THREE.BoxGeometry(1.48, 1.45, 0.12),
      new THREE.MeshStandardMaterial({ map: pegTex, roughness: 0.9 })
    );
    pegBoard.position.set(2.26, 2.68, -0.52);
    paGroup.add(pegBoard);

    const sideBench = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.96, 0.85), oakTop);
    sideBench.position.set(2.26, 0.72, 0.12);
    paGroup.add(sideBench);
    const redToolChest = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.66, 0.56), toolRedMat);
    redToolChest.position.set(2.26, 1.52, 0.08);
    paGroup.add(redToolChest);
    [-0.14, 0.02, 0.18].forEach(dy => {
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.04, 0.06), ironDarkMat);
      handle.position.set(2.26, 1.52 + dy, 0.37);
      paGroup.add(handle);
    });

    // 吊架頂部暖琥珀工業泛光燈＋微弱綠色 Pip-Boy 掃描浮動微粒
    const paLampShade = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.26, 10), ironDarkMat);
    paLampShade.position.set(0, 4.46, 0.55);
    paGroup.add(paLampShade);
    const paLampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd67a }));
    paLampBulb.position.set(0, 4.3, 0.55);
    paGroup.add(paLampBulb);

    const holoColors = [0x3dff85, 0x22c55e, 0x86efac, 0xe5b22c];
    for (let i = 0; i < 12; i++) {
      const p = new THREE.Mesh(
        new THREE.BoxGeometry(0.12, 0.12, 0.12),
        new THREE.MeshBasicMaterial({ color: holoColors[i % holoColors.length] })
      );
      p.position.set(0.34 + (Math.random() - 0.5) * 0.95, 0.55 + Math.random() * 1.15, -11.0 + (Math.random() - 0.5) * 0.45);
      p.userData = { baseX: p.position.x, phase: Math.random() * Math.PI * 2, speed: 0.9 + Math.random() * 0.9 };
      scene.add(p);
      fireParticles.push(p);
    }
    fireLight = new THREE.PointLight(0xffb85c, 2.8, 19);
    fireLight.position.set(0, 3.85, -9.8);
    scene.add(fireLight);
    const paScanLight = new THREE.PointLight(0x3dff85, 1.35, 8.5);
    paScanLight.position.set(0.45, 1.35, -10.35);
    scene.add(paScanLight);

    const paSign = createSignSprite("🛡️ T-60 動力裝甲整備站", "#1c1812", "#c9961c", "#ffd670");
    paSign.position.set(0, 5.15, -10.65);
    paSign.userData = { clickType: "interactable", targetId: "power-armor-bay" };
    clickableMeshes.push(paSign);
    scene.add(paSign);

    // 北牆右側褪色工業懷舊宣傳海報板（取代原藍天山巒畫框）
    const groupPhotoTex = makePixelCanvasTexture(256, 144, (ctx, w, h) => {
      ctx.fillStyle = "#2b251c";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#3f382d";
      ctx.fillRect(8, 8, w - 16, h - 16);
      // 褪色復古紅黃工業宣傳條紋
      ctx.fillStyle = "#7a2c20";
      ctx.fillRect(14, 14, w - 28, 34);
      ctx.fillStyle = "#c9961c";
      ctx.fillRect(14, 52, w - 28, 6);
      // 刮痕斑駁感
      ctx.fillStyle = "rgba(24, 20, 15, 0.35)";
      ctx.fillRect(28, 14, 18, 116);
      ctx.fillRect(198, 64, 24, 62);
      ctx.fillStyle = "#f2dfb3";
      ctx.font = 'bold 16px monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("VAULT-TEC GARAGE // 111", w / 2, 31);
      ctx.fillStyle = "#52ff96";
      ctx.font = 'bold 15px "Microsoft JhengHei", sans-serif';
      ctx.fillText("新北投 × 兒童新樂園小隊", w / 2, 82);
      ctx.fillStyle = "#e0b34c";
      ctx.font = 'bold 12px "Microsoft JhengHei", sans-serif';
      ctx.fillText("晏廷 · 下巴 · 德豪  憑手環全區暢玩", w / 2, 112);
    });
    const outerGalleryFrame = new THREE.Mesh(new THREE.BoxGeometry(3.86, 2.38, 0.14), ironDarkMat);
    outerGalleryFrame.position.set(4.6, 3.6, -12.11);
    scene.add(outerGalleryFrame);
    const frameBox = new THREE.Mesh(new THREE.BoxGeometry(3.62, 2.16, 0.18), rustMat);
    frameBox.position.set(4.6, 3.6, -12.06);
    scene.add(frameBox);
    const photoPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(3.32, 1.86),
      new THREE.MeshBasicMaterial({ map: groupPhotoTex })
    );
    photoPlane.position.set(4.6, 3.6, -11.96);
    scene.add(photoPlane);

    const picLampBar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.45, 8), ironDarkMat);
    picLampBar.rotation.z = Math.PI / 2;
    picLampBar.position.set(4.6, 4.92, -11.65);
    scene.add(picLampBar);
    const picLampArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.48), rustMat);
    picLampArm.position.set(4.6, 4.92, -11.92);
    scene.add(picLampArm);
    const picLight = new THREE.PointLight(0xffbd59, 0.95, 6.5);
    picLight.position.set(4.6, 4.65, -11.2);
    scene.add(picLight);

    // 4. 🧰 紅黑生鏽工業機械工具櫃（位於動力裝甲站左側）
    const shelfTex = createBookshelfTexture();
    const shelfMat = new THREE.MeshStandardMaterial({ map: shelfTex, roughness: 0.78, metalness: 0.32 });
    const toolCabinet = new THREE.Mesh(new THREE.BoxGeometry(1.55, 3.15, 0.78), shelfMat);
    toolCabinet.position.set(-3.45, 1.58, -11.78);
    scene.add(toolCabinet);

    // 5. 🖥️ Banana 設計之 OVERSEER 復古 CRT 任務終端機控制台（生鏽鋼架＋瓦楞鐵遮罩＋工業工作燈）
    const boardGroup = new THREE.Group();
    boardGroup.position.set(-6.4, 0, -11.92);
    scene.add(boardGroup);

    // 雙生鏽工字鋼立柱＋水泥基座
    [-1.82, 1.82].forEach(px => {
      const bFoot = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.28, 0.42), stoneBaseMat);
      bFoot.position.set(px, 0.14, 0);
      boardGroup.add(bFoot);
      const bPost = new THREE.Mesh(new THREE.BoxGeometry(0.22, 3.65, 0.22), ironDarkMat);
      bPost.position.set(px, 1.9, 0);
      boardGroup.add(bPost);
    });

    // 重型生鏽機殼外框＋警示黃護角
    const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(3.86, 2.38, 0.36), oakDark);
    boardFrame.position.set(0, 2.32, 0.04);
    boardFrame.userData = { clickType: "interactable", targetId: "board-guild" };
    clickableMeshes.push(boardFrame);
    boardGroup.add(boardFrame);

    [[-1.82, 3.42], [1.82, 3.42], [-1.82, 1.22], [1.82, 1.22]].forEach(([bx, by]) => {
      const corner = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.4), brassMat);
      corner.position.set(bx, by, 0.06);
      boardGroup.add(corner);
    });

    // 載入 Banana 生成的復古廢土三螢幕 CRT 終端機貼圖 (textures/overseer_terminal.jpg)
    const fallbackBoardTex = createQuestBoardTexture();
    const overseerScreenMat = new THREE.MeshStandardMaterial({
      map: fallbackBoardTex,
      roughness: 0.45,
      metalness: 0.18
    });
    texLoader.load("textures/overseer_terminal.jpg", loadedTex => {
      loadedTex.colorSpace = THREE.SRGBColorSpace;
      overseerScreenMat.map = loadedTex;
      overseerScreenMat.needsUpdate = true;
    });

    const overseerScreen = new THREE.Mesh(
      new THREE.PlaneGeometry(3.52, 1.98),
      overseerScreenMat
    );
    overseerScreen.position.set(0, 2.32, 0.24);
    overseerScreen.userData = { clickType: "interactable", targetId: "board-guild" };
    clickableMeshes.push(overseerScreen);
    boardGroup.add(overseerScreen);

    // 頂部生鏽瓦楞鋼遮罩與工業工作燈
    const awning = new THREE.Mesh(new THREE.BoxGeometry(4.18, 0.14, 0.92), rustMat);
    awning.position.set(0, 3.68, 0.24);
    awning.rotation.x = 0.24;
    boardGroup.add(awning);
    const awningRidge = new THREE.Mesh(new THREE.BoxGeometry(4.24, 0.14, 0.24), ironDarkMat);
    awningRidge.position.set(0, 3.8, -0.14);
    boardGroup.add(awningRidge);

    const bLampCap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 8), ironDarkMat);
    bLampCap.position.set(0, 3.52, 0.52);
    boardGroup.add(bLampCap);
    const bLampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
    bLampBulb.position.set(0, 3.42, 0.52);
    boardGroup.add(bLampBulb);
    const bLampHalo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: haloTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
    }));
    bLampHalo.scale.set(1.25, 1.25, 1);
    bLampHalo.position.set(0, 3.42, 0.54);
    boardGroup.add(bLampHalo);
    const boardLight = new THREE.PointLight(0x8fffb5, 1.0, 6.8);
    boardLight.position.set(0, 2.55, 0.85);
    boardGroup.add(boardLight);

    // 終端機下方金屬鍵盤操作平台
    const boardLedge = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.16, 0.52), ironDarkMat);
    boardLedge.position.set(0, 1.08, 0.28);
    boardGroup.add(boardLedge);

    const boardSign = createSignSprite("🖥️ OVERSEER 任務終端機", "#122117", "#c9961c", "#52ff96");
    boardSign.position.set(-6.4, 4.48, -11.45);
    boardSign.userData = { clickType: "interactable", targetId: "board-guild" };
    clickableMeshes.push(boardSign);
    scene.add(boardSign);

    // （原寶箱區域已依需求完全移除，西北角改為開闊機庫走道＋生鏽零件油桶堆）
    const nwBarrelTex = createBarrelTexture();
    const nwBarrelMat = new THREE.MeshStandardMaterial({ map: nwBarrelTex, roughness: 0.84 });
    [[-10.6, -10.8, 0.59], [-9.4, -11.0, 0.59]].forEach(([bx, bz, by]) => {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.44, 1.15, 12), nwBarrelMat);
      b.position.set(bx, by, bz);
      scene.add(b);
    });

    // 7. ⚙️ 巨型鋼鐵 VAULT 齒輪大門（北牆右側：新北投 × 兒童新樂園任務出口）
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xf5ca3c, emissive: 0x5c4000, roughness: 0.35 });

    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.1, 0.52), toriiRed);
    leftPillar.position.set(7.5, 2.05, -11.2);
    scene.add(leftPillar);
    const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.45, 4.1, 0.52), toriiRed);
    rightPillar.position.set(10.9, 2.05, -11.2);
    scene.add(rightPillar);

    const kasagiTop = new THREE.Mesh(new THREE.BoxGeometry(4.5, 0.34, 0.6), toriiDark);
    kasagiTop.position.set(9.2, 4.22, -11.2);
    scene.add(kasagiTop);
    const kasagiRed = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.24, 0.48), toriiRed);
    kasagiRed.position.set(9.2, 3.92, -11.2);
    scene.add(kasagiRed);
    const nukiBeam = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.16, 0.3), toriiDark);
    nukiBeam.position.set(9.2, 3.68, -11.2);
    scene.add(nukiBeam);
    const plaque = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.48, 0.2), goldMat);
    plaque.position.set(9.2, 3.95, -11.05);
    scene.add(plaque);

    // 巨型鋼鐵齒輪大門主視覺
    const osakaArtTex = createOsakaPortalArtTexture();
    osakaCurtain = new THREE.Mesh(
      new THREE.PlaneGeometry(3.45, 3.45),
      new THREE.MeshBasicMaterial({ map: osakaArtTex, transparent: true, opacity: 0.98, side: THREE.DoubleSide })
    );
    osakaCurtain.position.set(9.2, 1.82, -11.32);
    osakaCurtain.userData = { clickType: "interactable", targetId: "portal-osaka" };
    clickableMeshes.push(osakaCurtain);
    scene.add(osakaCurtain);

    osakaRing = new THREE.Mesh(
      new THREE.RingGeometry(1.15, 1.68, 28),
      new THREE.MeshBasicMaterial({ color: 0x3dff85, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    osakaRing.rotation.x = -Math.PI / 2;
    osakaRing.position.set(9.2, 0.03, -9.6);
    osakaRing.userData = { clickType: "interactable", targetId: "portal-osaka" };
    clickableMeshes.push(osakaRing);
    scene.add(osakaRing);

    const osakaLight = new THREE.PointLight(0x3dff85, 2.8, 14);
    osakaLight.position.set(9.2, 2.4, -9.5);
    scene.add(osakaLight);

    const osakaSign = createSignSprite("⚙️ 任務出口：新北投×兒樂", "#241d15", "#c9961c", "#ffd670");
    osakaSign.position.set(9.2, 5.1, -10.8);
    osakaSign.userData = { clickType: "interactable", targetId: "portal-osaka" };
    clickableMeshes.push(osakaSign);
    scene.add(osakaSign);

    // 8. 📡 東側牆壁：未來荒土探索傳送門（生鏽鋼架＋雷達光幕）
    const stoneArchMat = new THREE.MeshStandardMaterial({ color: 0x4a4338, roughness: 0.78, metalness: 0.45 });
    const fPillar1 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.6, 0.45), stoneArchMat);
    fPillar1.position.set(17.8, 1.8, -2.2);
    scene.add(fPillar1);
    const fPillar2 = new THREE.Mesh(new THREE.BoxGeometry(0.45, 3.6, 0.45), stoneArchMat);
    fPillar2.position.set(17.8, 1.8, 1.0);
    scene.add(fPillar2);
    const fTop = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.42, 3.9), stoneArchMat);
    fTop.position.set(17.8, 3.7, -0.6);
    scene.add(fTop);

    const futureCurtain = new THREE.Mesh(
      new THREE.PlaneGeometry(2.7, 3.3),
      new THREE.MeshBasicMaterial({ color: 0x56ccf2, transparent: true, opacity: 0.36, side: THREE.DoubleSide })
    );
    futureCurtain.rotation.y = Math.PI / 2;
    futureCurtain.position.set(17.8, 1.65, -0.6);
    futureCurtain.userData = { clickType: "interactable", targetId: "portal-future" };
    clickableMeshes.push(futureCurtain);
    scene.add(futureCurtain);

    futureRing = new THREE.Mesh(
      new THREE.RingGeometry(1.0, 1.48, 26),
      new THREE.MeshBasicMaterial({ color: 0x56ccf2, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    futureRing.rotation.x = -Math.PI / 2;
    futureRing.position.set(15.8, 0.03, -0.6);
    futureRing.userData = { clickType: "interactable", targetId: "portal-future" };
    clickableMeshes.push(futureRing);
    scene.add(futureRing);

    const futureLight = new THREE.PointLight(0x4cc9f0, 2.5, 13);
    futureLight.position.set(16.0, 2.2, -0.6);
    scene.add(futureLight);

    const futureSign = createSignSprite("📡 未來荒土探索傳送門", "#0e2238", "#6ab0ff", "#d4ecff");
    futureSign.position.set(16.6, 4.5, -0.6);
    futureSign.userData = { clickType: "interactable", targetId: "portal-future" };
    clickableMeshes.push(futureSign);
    scene.add(futureSign);

    // 9. 🥤 西側 3D 廢土核子可樂＆機修補給吧檯（鏽蝕瓦楞鐵吧檯＋核子可樂三管壓頭＋量子可樂／治療針發光瓶＋生鏽油桶＋工業吊燈！）
    const barGroup = new THREE.Group();
    barGroup.position.set(-14.2, 0, -0.5);
    scene.add(barGroup);

    const barFrontTex = createBarFrontTexture();
    barFrontTex.wrapS = THREE.RepeatWrapping;
    barFrontTex.repeat.set(3, 1);
    const barFrontMat = new THREE.MeshStandardMaterial({ map: barFrontTex, roughness: 0.82 });

    const barBody = new THREE.Mesh(
      new THREE.BoxGeometry(1.88, 1.24, 9.8),
      [barFrontMat, oakDark, oakDark, oakDark, oakDark, oakDark]
    );
    barBody.position.y = 0.62;
    barBody.userData = { clickType: "interactable", targetId: "tavern-bar" };
    clickableMeshes.push(barBody);
    barGroup.add(barBody);

    // 雙層厚重刮痕鋼鐵檯面＋生鏽警示角鐵
    const barMolding = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.12, 10.0), ironDarkMat);
    barMolding.position.y = 1.24;
    barGroup.add(barMolding);

    const barTop = new THREE.Mesh(new THREE.BoxGeometry(2.32, 0.16, 10.22), oakTop);
    barTop.position.y = 1.36;
    barTop.userData = { clickType: "interactable", targetId: "tavern-bar" };
    clickableMeshes.push(barTop);
    barGroup.add(barTop);

    [[-1.08, -5.02], [1.08, -5.02], [-1.08, 5.02], [1.08, 5.02]].forEach(([bx, bz]) => {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.24), brassMat);
      cap.position.set(bx, 1.36, bz);
      barGroup.add(cap);
    });

    // 吧檯正面生鏽鋼管腳踏欄杆
    const footRail = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 9.5, 8), rustMat);
    footRail.rotation.x = Math.PI / 2;
    footRail.position.set(1.12, 0.18, 0);
    barGroup.add(footRail);
    [-4.2, -2.1, 0, 2.1, 4.2].forEach(fz => {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.06, 0.07), ironDarkMat);
      post.position.set(1.02, 0.18, fz);
      barGroup.add(post);
      const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 0.18, 6), ironDarkMat);
      foot.position.set(1.12, 0.09, fz);
      barGroup.add(foot);
    });

    // 3D 核子可樂三管氣壓飲料機塔 (Nuka-Cola Dispenser Tower)
    const tapBase = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.07, 1.1), ironDarkMat);
    tapBase.position.set(0.22, 1.47, -1.6);
    barGroup.add(tapBase);
    const tapCol = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 0.72, 10), toolRedMat);
    tapCol.position.set(0.08, 1.84, -1.6);
    barGroup.add(tapCol);
    const tapHead = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.88), ironDarkMat);
    tapHead.position.set(0.16, 2.22, -1.6);
    barGroup.add(tapHead);
    [[-0.28, 0xd9362e], [0, 0x38e8ff], [0.28, 0x3dff85]].forEach(([tz, handleCol]) => {
      const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.16, 6), brassMat);
      spout.position.set(0.32, 2.08, -1.6 + tz);
      barGroup.add(spout);
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.022, 0.26, 6), new THREE.MeshStandardMaterial({ color: handleCol, emissive: handleCol, emissiveIntensity: 0.25, roughness: 0.35 }));
      handle.position.set(0.32, 2.38, -1.6 + tz);
      handle.rotation.z = -0.22;
      barGroup.add(handle);
    });

    // 吧檯上的發光量子核子可樂 (Nuka-Cola Quantum) 與經典核子可樂瓶組
    [[0.48, -3.1, 0x38e8ff, 0x0b6b88], [0.52, -0.4, 0xd9362e, 0x5c0c0c], [0.46, 1.15, 0x38e8ff, 0x0b6b88], [0.5, 3.05, 0x3dff85, 0x0b5228]].forEach(([bx, bz, col, emi]) => {
      const bBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.075, 0.085, 0.28, 8),
        new THREE.MeshStandardMaterial({ color: col, emissive: emi, roughness: 0.25 })
      );
      bBody.position.set(bx, 1.58, bz);
      barGroup.add(bBody);
      const bNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.055, 0.14, 8), new THREE.MeshStandardMaterial({ color: col, emissive: emi, roughness: 0.25 }));
      bNeck.position.set(bx, 1.78, bz);
      barGroup.add(bNeck);
      const bCap = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.03, 8), brassMat);
      bCap.position.set(bx, 1.86, bz);
      barGroup.add(bCap);
    });

    // 吧檯上的發光治療針 (Stimpak) 與紅色手提工具盒
    [[0.12, 1.95, 0xd9362e, 0x590b0b], [0.36, 2.25, 0x38e8ff, 0x0b4a6e], [0.05, 2.42, 0x3dff85, 0x0a592b]].forEach(([px, pz, col, emi]) => {
      const vial = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, 0.24, 8),
        new THREE.MeshStandardMaterial({ color: col, emissive: emi, roughness: 0.2 })
      );
      vial.position.set(px, 1.56, pz);
      barGroup.add(vial);
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.08, 6), ironDarkMat);
      cap.position.set(px, 1.71, pz);
      barGroup.add(cap);
    });
    const barMiniBox = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.26, 0.32), toolRedMat);
    barMiniBox.position.set(0.35, 1.57, 0.35);
    barMiniBox.rotation.y = 0.22;
    barGroup.add(barMiniBox);

    // 吧檯後方生鏽核子可樂＆機油補給鐵架
    const barShelfTex = createBarShelfTexture();
    const barShelfFront = new THREE.MeshStandardMaterial({ map: barShelfTex, roughness: 0.72 });
    const barShelf = new THREE.Mesh(
      new THREE.BoxGeometry(0.48, 4.1, 7.3),
      [barShelfFront, ironDarkMat, ironDarkMat, ironDarkMat, ironDarkMat, ironDarkMat]
    );
    barShelf.position.set(-18.2, 2.8, -0.5);
    scene.add(barShelf);
    const shelfCrown = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 7.7), rustMat);
    shelfCrown.position.set(-18.08, 4.92, -0.5);
    scene.add(shelfCrown);

    // 5 座生鏽黃黑警示大油桶（含橫放堆疊油桶！）
    const barrelTex = createBarrelTexture();
    const barrelMat = new THREE.MeshStandardMaterial({ map: barrelTex, roughness: 0.84 });
    for (let i = 0; i < 5; i++) {
      const bz = -4.1 + i * 1.8;
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.5, 1.18, 12), barrelMat);
      barrel.position.set(-16.8, 0.59, bz);
      scene.add(barrel);
      const barrelRim = new THREE.Mesh(new THREE.TorusGeometry(0.51, 0.04, 6, 12), ironDarkMat);
      barrelRim.rotation.x = Math.PI / 2;
      barrelRim.position.set(-16.8, 1.15, bz);
      scene.add(barrelRim);
    }
    [-3.2, 2.2].forEach(cz => {
      const cask = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.92, 10), barrelMat);
      cask.rotation.z = Math.PI / 2;
      cask.position.set(-16.8, 1.54, cz);
      scene.add(cask);
    });

    // 吧檯上方三盞生鏽工業罩暖琥珀吊燈
    [-3.6, -0.5, 2.6].forEach(lz => {
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.8, 6), ironDarkMat);
      chain.position.set(-14.1, 5.1, lz);
      scene.add(chain);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.44, 0.28, 10), ironDarkMat);
      shade.position.set(-14.1, 4.18, lz);
      scene.add(shade);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd67a }));
      bulb.position.set(-14.1, 4.0, lz);
      scene.add(bulb);
      const pHalo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: haloTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      pHalo.scale.set(1.5, 1.5, 1);
      pHalo.position.set(-14.1, 4.0, lz);
      scene.add(pHalo);
      const barLampLight = new THREE.PointLight(0xffb44d, 1.1, 9.5);
      barLampLight.position.set(-13.8, 3.85, lz);
      scene.add(barLampLight);
      lanternLights.push(barLampLight);
    });

    const barSign = createSignSprite("🥤 核子可樂廢土補給吧檯", "#261912", "#c9961c", "#ffd97d");
    barSign.position.set(-14.2, 3.25, -0.5);
    barSign.userData = { clickType: "interactable", targetId: "tavern-bar" };
    clickableMeshes.push(barSign);
    scene.add(barSign);

    // 10. 🗺️ 中央偏南「北投 × 兒樂 廢土戰術全息地圖桌」（重鋼桌架＋Pip-Boy 地圖＋雷達信標＋輻射偵測儀＋工業工作檯燈！）
    const mapGroup = new THREE.Group();
    mapGroup.position.set(0, 0, 5.2);
    scene.add(mapGroup);

    const mapTex = createDetailedKansaiMapTexture();
    const mapTableTop = new THREE.Mesh(
      new THREE.BoxGeometry(5.1, 0.22, 2.5),
      [ironDarkMat, ironDarkMat, new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.55 }), ironDarkMat, ironDarkMat, ironDarkMat]
    );
    mapTableTop.position.y = 0.94;
    mapTableTop.userData = { clickType: "interactable", targetId: "map-table" };
    clickableMeshes.push(mapTableTop);
    mapGroup.add(mapTableTop);

    const apron = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.22, 2.05), oakDark);
    apron.position.y = 0.74;
    mapGroup.add(apron);

    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.14, 0.18), rustMat);
    crossBar.position.y = 0.26;
    mapGroup.add(crossBar);

    [[-2.1, -0.9], [2.1, -0.9], [-2.1, 0.9], [2.1, 0.9]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.88, 0.26), ironDarkMat);
      leg.position.set(lx, 0.44, lz);
      mapGroup.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.36), rustMat);
      foot.position.set(lx, 0.07, lz);
      mapGroup.add(foot);
      const cornerBrass = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.26), brassMat);
      cornerBrass.position.set(lx * 1.17, 0.95, lz * 1.28);
      mapGroup.add(cornerBrass);
    });

    // 3 個發光 Pip-Boy 戰術任務據點信標（新北投、百鬼夜行、兒童新樂園）
    [[-1.35, -0.25, 0x3dff85], [0.0, 0.05, 0xffcc00], [1.25, 0.32, 0x38e8ff]].forEach(([px, pz, col]) => {
      const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.02, 0.32, 6), ironDarkMat);
      needle.position.set(px, 1.2, pz);
      mapGroup.add(needle);
      const pinHead = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.11, 0),
        new THREE.MeshBasicMaterial({ color: col })
      );
      pinHead.position.set(px, 1.4, pz);
      mapGroup.add(pinHead);
    });

    // 左側：軍綠鋼鐵彈藥零件箱＋黃銅指針羅盤
    const ammoBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 0.36), armorOliveMat);
    ammoBox.position.set(-1.78, 1.19, -0.45);
    ammoBox.rotation.y = 0.24;
    mapGroup.add(ammoBox);

    const compBody = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.08, 14), brassMat);
    compBody.position.set(1.65, 1.09, 0.58);
    mapGroup.add(compBody);
    const compFace = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.09, 14), new THREE.MeshBasicMaterial({ color: 0x0b2416 }));
    compFace.position.set(1.65, 1.095, 0.58);
    mapGroup.add(compFace);

    // 左前角：黃色蓋格輻射偵測儀 (Geiger Counter)
    const geiger = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.24), brassMat);
    geiger.position.set(-1.75, 1.13, 0.58);
    geiger.rotation.y = -0.18;
    mapGroup.add(geiger);

    // 右後角：工業鐵網桌上工作燈（取代中世紀蠟燭）
    const dLampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.08, 10), ironDarkMat);
    dLampBase.position.set(1.92, 1.09, -0.58);
    mapGroup.add(dLampBase);
    const dLampStem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.52, 6), rustMat);
    dLampStem.position.set(1.92, 1.35, -0.58);
    mapGroup.add(dLampStem);
    const dLampShade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.2, 8), ironDarkMat);
    dLampShade.position.set(1.85, 1.62, -0.52);
    dLampShade.rotation.z = 0.35;
    mapGroup.add(dLampShade);
    const dLampGlow = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
    dLampGlow.position.set(1.82, 1.54, -0.5);
    mapGroup.add(dLampGlow);

    const mapCandleLight = new THREE.PointLight(0xffbe55, 1.35, 8.0);
    mapCandleLight.position.set(1.72, 1.75, -0.45);
    mapGroup.add(mapCandleLight);
    lanternLights.push(mapCandleLight);

    const mapSign = createSignSprite("🗺️ 北投×兒樂 戰術地圖桌", "#122117", "#3dff85", "#52ff96");
    mapSign.position.set(0, 2.65, 5.2);
    mapSign.userData = { clickType: "interactable", targetId: "map-table" };
    clickableMeshes.push(mapSign);
    scene.add(mapSign);

    // 11. 🔧 兩張角落 3D 廢土工業檢修工作台（刮痕鋼鐵桌面＋紅色機械工具箱＋扳手＋核子可樂＋工業工作燈！）
    const feastTableTex = createFeastTableTexture();
    const feastTopMat = new THREE.MeshStandardMaterial({ map: feastTableTex, roughness: 0.78, metalness: 0.35 });

    function addWorkbench(tx, tz) {
      const tg = new THREE.Group();
      tg.position.set(tx, 0, tz);
      scene.add(tg);

      const top = new THREE.Mesh(
        new THREE.BoxGeometry(2.76, 0.16, 1.66),
        [ironDarkMat, ironDarkMat, feastTopMat, ironDarkMat, ironDarkMat, ironDarkMat]
      );
      top.position.y = 0.88;
      tg.add(top);

      const tApron = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.18, 1.28), oakDark);
      tApron.position.y = 0.72;
      tg.add(tApron);
      const tBeam = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.1, 0.14), rustMat);
      tBeam.position.y = 0.24;
      tg.add(tBeam);

      [[-1.12, -0.58], [1.12, -0.58], [-1.12, 0.58], [1.12, 0.58]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.82, 0.18), ironDarkMat);
        leg.position.set(lx, 0.41, lz);
        tg.add(leg);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.1, 0.28), rustMat);
        foot.position.set(lx, 0.05, lz);
        tg.add(foot);
      });

      // 左側：經典 Fallout 紅色鋼鐵機械工具箱＋生鏽大扳手
      const toolbox = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.36, 0.42), toolRedMat);
      toolbox.position.set(-0.74, 1.14, 0.05);
      toolbox.rotation.y = 0.12;
      tg.add(toolbox);
      const tbHandle = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.05, 0.05), ironDarkMat);
      tbHandle.position.set(-0.74, 1.35, 0.05);
      tg.add(tbHandle);
      const wrench = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.04, 0.09), armorSteelMat);
      wrench.position.set(-0.15, 0.98, 0.34);
      wrench.rotation.y = -0.45;
      tg.add(wrench);

      // 中央：小型工業鐵籠工作燈
      const wLampBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.06, 8), ironDarkMat);
      wLampBase.position.set(0.05, 0.99, -0.22);
      tg.add(wLampBase);
      const wLampCage = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 8), new THREE.MeshBasicMaterial({ color: 0xffd269 }));
      wLampCage.position.set(0.05, 1.16, -0.22);
      tg.add(wLampCage);
      const wLampTop = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.1, 8), rustMat);
      wLampTop.position.set(0.05, 1.34, -0.22);
      tg.add(wLampTop);

      const cLight = new THREE.PointLight(0xffb44d, 0.9, 6.2);
      cLight.position.set(0.05, 1.6, -0.22);
      tg.add(cLight);
      lanternLights.push(cLight);

      // 右側：兩瓶發光核子可樂＋軍綠零件盒
      [[0.74, -0.18, 0x38e8ff, 0x0b6b88], [0.96, 0.14, 0xd9362e, 0x5c0c0c]].forEach(([bx, bz, col, emi]) => {
        const bottle = new THREE.Mesh(
          new THREE.CylinderGeometry(0.065, 0.075, 0.24, 8),
          new THREE.MeshStandardMaterial({ color: col, emissive: emi, roughness: 0.25 })
        );
        bottle.position.set(bx, 1.08, bz);
        tg.add(bottle);
      });
      const partsTray = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.34), armorOliveMat);
      partsTray.position.set(0.66, 1.0, 0.36);
      partsTray.rotation.y = -0.22;
      tg.add(partsTray);
    }
    addWorkbench(-8.7, 5.8);
    addWorkbench(8.9, 5.8);

    // 12. 🏗️ 四根生鏽工業工字鋼立柱套件（水泥防撞基座＋鉚釘鋼柱＋警示斜撐＋懸吊鐵鍊＋工業鐵籠暖光壁燈！）
    const pillarWoodTex = createPillarWoodTexture();
    const pillarWoodMat = new THREE.MeshStandardMaterial({ map: pillarWoodTex, roughness: 0.82, metalness: 0.42 });

    [[-6.3, -3.3], [6.3, -3.3], [-6.3, 3.0], [6.3, 3.0]].forEach(([px, pz]) => {
      const pg = new THREE.Group();
      pg.position.set(px, 0, pz);
      scene.add(pg);

      const inward = px < 0 ? 1 : -1;

      // 雙層防撞水泥與警示黃基座
      const baseBottom = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.28, 1.18), stoneBaseMat);
      baseBottom.position.y = 0.14;
      pg.add(baseBottom);
      const baseTop = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.28, 0.96), stoneBaseMat);
      baseTop.position.y = 0.42;
      pg.add(baseTop);

      // 生鏽工字鋼主柱身
      const shaft = new THREE.Mesh(new THREE.BoxGeometry(0.72, 5.1, 0.72), pillarWoodMat);
      shaft.position.y = 3.1;
      pg.add(shaft);

      // 頂部工業鋼樑柱頭與鋼鐵斜撐
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.36, 1.08), ironDarkMat);
      cap.position.y = 5.65;
      pg.add(cap);
      [[0.55, 0, -0.55], [-0.55, 0, 0.55], [0, 0.55, 0.55], [0, -0.55, -0.55]].forEach(([cx, cz, tilt]) => {
        const corbel = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.82, 0.22), rustMat);
        corbel.position.set(cx, 5.15, cz);
        if (cx !== 0) corbel.rotation.z = tilt;
        else corbel.rotation.x = tilt;
        pg.add(corbel);
      });

      // 柱面安裝的小型紅鏽緊急配電箱＋電纜管
      const fuseBox = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.16), toolRedMat);
      fuseBox.position.set(0, 2.35, 0.42);
      pg.add(fuseBox);
      const conduit = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 2.6, 6), ironDarkMat);
      conduit.position.set(0, 3.85, 0.4);
      pg.add(conduit);

      // 鋼鐵彎臂＋工業鐵籠防爆燈＋暖琥珀光暈
      const armBar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.08), ironDarkMat);
      armBar.position.set(inward * 0.62, 3.85, 0);
      pg.add(armBar);
      const armBrace = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.07, 0.07), rustMat);
      armBrace.position.set(inward * 0.5, 3.65, 0);
      armBrace.rotation.z = inward * 0.68;
      pg.add(armBrace);
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.32, 6), ironDarkMat);
      chain.position.set(inward * 0.9, 3.66, 0);
      pg.add(chain);

      const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.18, 8), ironDarkMat);
      lanternCap.position.set(inward * 0.9, 3.48, 0);
      pg.add(lanternCap);
      const lanternGlass = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.14, 0.32, 8),
        new THREE.MeshBasicMaterial({ color: 0xffd97d })
      );
      lanternGlass.position.set(inward * 0.9, 3.24, 0);
      pg.add(lanternGlass);
      const lanternBot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.12, 0.08, 8), rustMat);
      lanternBot.position.set(inward * 0.9, 3.04, 0);
      pg.add(lanternBot);

      const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: haloTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      halo.scale.set(1.75, 1.75, 1);
      halo.position.set(inward * 0.9, 3.24, 0);
      pg.add(halo);

      const ll = new THREE.PointLight(0xffb44d, 1.35, 12.5);
      ll.position.set(inward * 0.9, 3.15, 0);
      pg.add(ll);
      lanternLights.push(ll);
    });

    // 13. 🛢️ 四角落廢土工業裝備堆（生鏽輻射油桶＋高壓焊接紅／綠鋼瓶氣罐＋軍綠零件補給箱，完全取代中世紀盆栽樹！）
    const gasGreenMat = new THREE.MeshStandardMaterial({ color: 0x3f5438, roughness: 0.62, metalness: 0.45 });
    [[-16.4, -10.4], [16.2, -10.4], [-16.4, 9.6], [16.2, 9.6]].forEach(([tx, tz], idx) => {
      const pg = new THREE.Group();
      pg.position.set(tx, 0, tz);
      pg.rotation.y = idx * 1.4;
      scene.add(pg);

      // 主生鏽黃黑警示油桶
      const drum1 = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.46, 1.18, 12), barrelMat);
      drum1.position.set(-0.32, 0.59, 0.12);
      pg.add(drum1);
      const drum1Rim = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.035, 6, 12), ironDarkMat);
      drum1Rim.rotation.x = Math.PI / 2;
      drum1Rim.position.set(-0.32, 1.16, 0.12);
      pg.add(drum1Rim);

      // 高壓工業焊接乙炔紅鋼瓶＋氧氣橄欖綠鋼瓶（比照紅火箭車庫角落氣瓶！）
      [[0.42, -0.22, toolRedMat, 1.85], [0.58, 0.28, gasGreenMat, 1.62]].forEach(([gx, gz, gMat, gh]) => {
        const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, gh, 10), gMat);
        cyl.position.set(gx, gh / 2, gz);
        pg.add(cyl);
        const dome = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 6), gMat);
        dome.position.set(gx, gh, gz);
        pg.add(dome);
        const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.18, 6), brassMat);
        valve.position.set(gx, gh + 0.22, gz);
        pg.add(valve);
      });

      // 堆疊的生鏽金屬零件箱
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.54, 0.62), armorOliveMat);
      crate.position.set(-0.22, 0.27, -0.58);
      crate.rotation.y = 0.25;
      pg.add(crate);
    });

    // 14. 點地板目標光環
    targetMarker = new THREE.Mesh(
      new THREE.RingGeometry(0.3, 0.48, 18),
      new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    targetMarker.rotation.x = -Math.PI / 2;
    targetMarker.position.set(0, 0.04, 0);
    targetMarker.visible = false;
    scene.add(targetMarker);

    // 15. Fallout 4 紅火箭車庫風格：暖塵霧琥珀工業混合照明
    scene.add(new THREE.AmbientLight(0xcbbba0, 0.9));
    const dirLight = new THREE.DirectionalLight(0xffdca8, 0.72);
    dirLight.position.set(5, 18, 12);
    scene.add(dirLight);
  }

  // ===========================================================================
  // 建立 9 位家族成員 4 方向精靈角色（含頭頂 😊 微笑氣泡）
  // ===========================================================================
  function buildActors(members) {
    const loader = new THREE.TextureLoader();
    const smileTex = getSmileBubbleTexture();

    members.forEach(m => {
      const group = new THREE.Group();
      const spot = DEFAULT_SPOTS[m.id] || { x: ((members.indexOf(m) % 5) - 2) * 3.5, z: -1.5 + Math.floor(members.indexOf(m) / 5) * 3, dir: "down" };

      const shadow = new THREE.Mesh(
        new THREE.CircleGeometry(0.5, 16),
        new THREE.MeshBasicMaterial({ color: 0x1e0e05, transparent: true, opacity: 0.36 })
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.y = 0.025;
      group.add(shadow);

      const playerRing = new THREE.Mesh(
        new THREE.RingGeometry(0.58, 0.78, 20),
        new THREE.MeshBasicMaterial({ color: 0xffd647, transparent: true, opacity: 0.92, side: THREE.DoubleSide })
      );
      playerRing.rotation.x = -Math.PI / 2;
      playerRing.position.y = 0.032;
      playerRing.visible = (m.id === currentPlayerId);
      group.add(playerRing);

      const tex = loader.load(m.sheet, () => { tex.needsUpdate = true; });
      tex.magFilter = THREE.NearestFilter;
      tex.minFilter = THREE.NearestFilter;
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.repeat.set(0.25, 0.25);
      const initRow = DIR_ROW[spot.dir] || 0;
      tex.offset.set(0, (3 - initRow) * 0.25);

      const spriteMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.95, 1.95),
        new THREE.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.15, side: THREE.DoubleSide })
      );
      spriteMesh.position.y = 0.98;
      spriteMesh.rotation.x = -0.22;
      spriteMesh.userData = { clickType: "member", memberId: m.id };
      clickableMeshes.push(spriteMesh);
      group.add(spriteMesh);

      const online = window.isMemberOnline ? window.isMemberOnline(m.id) : (m.id === currentPlayerId);
      const nameTex = createNameTagSprite(m.name, online, m.id === currentPlayerId, m.inOsakaTrip);
      const nameSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: nameTex, transparent: true, depthTest: false }));
      nameSprite.scale.set(1.85, 0.49, 1);
      nameSprite.position.y = 2.25;
      nameSprite.renderOrder = 15;
      nameSprite.userData = { clickType: "member", memberId: m.id };
      clickableMeshes.push(nameSprite);
      group.add(nameSprite);

      const smileSprite = new THREE.Sprite(new THREE.SpriteMaterial({
        map: smileTex, transparent: true, opacity: 0, depthTest: false
      }));
      smileSprite.scale.set(1.2, 1.2, 1);
      smileSprite.position.y = 3.05;
      smileSprite.visible = false;
      smileSprite.renderOrder = 25;
      group.add(smileSprite);

      group.position.set(spot.x, 0, spot.z);
      scene.add(group);

      actorMap[m.id] = {
        member: m,
        group,
        spriteMesh,
        tex,
        nameSprite,
        smileSprite,
        playerRing,
        x: spot.x,
        z: spot.z,
        dir: spot.dir,
        frame: 0,
        walkTimer: 0,
        moving: false,
        smileUntil: 0,
        smileStartedAt: 0,
        lastTagKey: `${online}_${m.id === currentPlayerId}`
      };
    });
  }

  function triggerSmileOnActor(memberId) {
    const actor = actorMap[memberId];
    if (!actor) return;
    const now = performance.now();
    actor.smileStartedAt = now;
    actor.smileUntil = now + 2600;
    actor.smileSprite.visible = true;
    actor.smileSprite.material.opacity = 1;
  }

  function setActorSpriteFrame(actor, dir, frame) {
    const row = DIR_ROW[dir] ?? 0;
    const col = frame % 4;
    actor.tex.offset.set(col * 0.25, (3 - row) * 0.25);
  }

  function collides(nx, nz) {
    const r = 0.48;
    if (nx < ROOM_BOUNDS.minX || nx > ROOM_BOUNDS.maxX || nz < ROOM_BOUNDS.minZ || nz > ROOM_BOUNDS.maxZ) {
      return true;
    }
    for (const o of OBSTACLES) {
      if (nx + r > o.minX && nx - r < o.maxX && nz + r > o.minZ && nz - r < o.maxZ) {
        return true;
      }
    }
    return false;
  }

  function updateNearbyPrompt() {
    const player = actorMap[currentPlayerId];
    if (!player) return;

    let best = null;
    let bestDist = Infinity;

    for (const obj of INTERACTABLES) {
      const d = Math.hypot(player.x - obj.x, player.z - obj.z);
      if (d <= obj.radius && d < bestDist) {
        bestDist = d;
        best = obj;
      }
    }

    if (!best) {
      Object.values(actorMap).forEach(other => {
        if (other.member.id === currentPlayerId) return;
        const d = Math.hypot(player.x - other.x, player.z - other.z);
        if (d <= 2.2 && d < bestDist) {
          bestDist = d;
          best = {
            id: "smile-" + other.member.id,
            type: "member",
            title: `${other.member.name}`,
            actionLabel: `😊 跟 ${other.member.name} 打招呼`,
            trigger: () => {
              triggerSmileOnActor(other.member.id);
              triggerSmileOnActor(currentPlayerId);
            }
          };
        }
      });
    }

    nearestTarget = best;
    const btn = document.getElementById("tavern-interact-btn");
    const hint = document.getElementById("tavern-nearby-hint");
    if (!btn || !hint) return;

    if (best) {
      btn.style.display = "inline-flex";
      btn.textContent = best.actionLabel;
      hint.textContent = `✨ 附近：${best.title}`;
    } else {
      btn.style.display = "none";
      hint.textContent = "🕹️ 拖曳滑動自由逛機庫 ｜ 點設備互動 ｜ 點隊友微笑 😊";
    }
  }

  // ===========================================================================
  // 主迴圈 (60 FPS)
  // ===========================================================================
  function tick(now) {
    requestAnimationFrame(tick);
    if (!isActiveTab) {
      lastFrameTime = now;
      return;
    }

    const dt = Math.min(0.05, (now - lastFrameTime) / 1000);
    lastFrameTime = now;
    elapsed += dt;

    if (fireLight) {
      fireLight.intensity = 3.4 + Math.sin(elapsed * 9.5) * 0.45 + Math.cos(elapsed * 15.2) * 0.22;
    }
    fireParticles.forEach(p => {
      const u = p.userData;
      p.position.y = 0.45 + ((elapsed * u.speed + u.phase) % 0.95);
      p.position.x = u.baseX + Math.sin(elapsed * 5 + u.phase) * 0.12;
      const s = 1 - ((p.position.y - 0.45) / 1.05);
      p.scale.setScalar(Math.max(0.25, s));
    });
    lanternLights.forEach((ll, i) => {
      ll.intensity = 1.35 + Math.sin(elapsed * 3.5 + i * 1.4) * 0.14;
    });
    chestSparkles.forEach(sp => {
      const u = sp.userData;
      sp.position.y = 0.95 + ((elapsed * u.speed + u.phase) % 1.15);
      sp.position.x = u.baseX + Math.sin(elapsed * 2.5 + u.phase) * 0.12;
      sp.rotation.y = elapsed * 3.0;
    });
    candleFlames.forEach((fl, i) => {
      fl.scale.set(1, 0.85 + Math.sin(elapsed * 12 + i) * 0.22, 1);
    });
    if (osakaRing) osakaRing.rotation.z = elapsed * 0.7;
    if (futureRing) futureRing.rotation.z = -elapsed * 0.6;
    if (targetMarker && targetMarker.visible) {
      const sc = 0.85 + Math.sin(elapsed * 8) * 0.15;
      targetMarker.scale.set(sc, sc, 1);
    }

    const player = actorMap[currentPlayerId];
    if (player) {
      let dx = 0, dz = 0;
      let speedScale = 1;

      if (keys.up) dz -= 1;
      if (keys.down) dz += 1;
      if (keys.left) dx -= 1;
      if (keys.right) dx += 1;

      if (dx !== 0 || dz !== 0) {
        walkGoal = null;
        if (targetMarker) targetMarker.visible = false;
      } else if (Math.abs(joyVec.x) > 0.04 || Math.abs(joyVec.z) > 0.04) {
        dx = joyVec.x;
        dz = joyVec.z;
        speedScale = Math.min(1, Math.hypot(dx, dz));
        walkGoal = null;
        if (targetMarker) targetMarker.visible = false;
      } else if (walkGoal) {
        const gx = walkGoal.x - player.x;
        const gz = walkGoal.z - player.z;
        const dist = Math.hypot(gx, gz);
        if (dist < 0.28) {
          const cb = walkGoal.onArrive;
          walkGoal = null;
          if (targetMarker) targetMarker.visible = false;
          if (typeof cb === "function") cb();
        } else {
          dx = gx / dist;
          dz = gz / dist;
        }
      }

      const moving = (dx !== 0 || dz !== 0);
      if (moving) {
        const len = Math.hypot(dx, dz);
        const speed = 5.4 * Math.max(0.35, speedScale);
        const stepX = (dx / len) * speed * dt;
        const stepZ = (dz / len) * speed * dt;

        const prevX = player.x;
        const prevZ = player.z;
        if (!collides(player.x + stepX, player.z)) player.x += stepX;
        if (!collides(player.x, player.z + stepZ)) player.z += stepZ;

        if (walkGoal && Math.hypot(player.x - prevX, player.z - prevZ) < 0.005) {
          walkGoal = null;
          if (targetMarker) targetMarker.visible = false;
        }

        if (Math.abs(dx) >= Math.abs(dz)) {
          player.dir = dx > 0 ? "right" : "left";
        } else {
          player.dir = dz > 0 ? "down" : "up";
        }

        player.walkTimer += dt;
        if (player.walkTimer >= 0.13) {
          player.walkTimer = 0;
          player.frame = (player.frame + 1) % 4;
        }
        player.moving = true;
      } else {
        if (player.moving) pushPositionToCloud(player, false);
        player.moving = false;
        player.frame = 0;
        player.walkTimer = 0;
      }

      player.group.position.set(player.x, 0, player.z);
      setActorSpriteFrame(player, player.dir, player.frame);

      if (player.moving && now - lastSyncSent > 250) {
        lastSyncSent = now;
        pushPositionToCloud(player, true);
      }

      // 攝影機平滑跟隨（寬敞大廳舒適視野）
      const camTargetX = player.x * 0.72;
      const camTargetZ = player.z * 0.72 + 12.6;
      camera.position.x += (camTargetX - camera.position.x) * Math.min(1, dt * 5);
      camera.position.z += (camTargetZ - camera.position.z) * Math.min(1, dt * 5);
      camera.lookAt(player.x * 0.8, 1.0, player.z * 0.8 - 1.0);
    }

    Object.values(actorMap).forEach(actor => {
      if (actor.member.id !== currentPlayerId) {
        const remote = remotePositions[actor.member.id];
        const isOnline = window.isMemberOnline ? window.isMemberOnline(actor.member.id) : false;

        if (remote && isOnline && (Date.now() - (remote.t || 0) < 600000)) {
          const ddx = remote.x - actor.x;
          const ddz = remote.z - actor.z;
          const dist = Math.hypot(ddx, ddz);
          if (dist > 0.08) {
            actor.x += ddx * Math.min(1, dt * 6);
            actor.z += ddz * Math.min(1, dt * 6);
            actor.dir = remote.dir || actor.dir;
            actor.walkTimer += dt;
            if (actor.walkTimer >= 0.16) {
              actor.walkTimer = 0;
              actor.frame = (actor.frame + 1) % 4;
            }
          } else {
            actor.dir = remote.dir || actor.dir;
            actor.frame = 0;
          }
          actor.group.position.set(actor.x, 0, actor.z);
          setActorSpriteFrame(actor, actor.dir, actor.frame);
        } else {
          actor.frame = 0;
          setActorSpriteFrame(actor, actor.dir, 0);
        }
      }

      if (actor.smileUntil > now) {
        const age = (now - actor.smileStartedAt) / 1000;
        const remain = (actor.smileUntil - now) / 1000;
        actor.smileSprite.visible = true;
        actor.smileSprite.position.y = 3.12 + Math.sin(age * 6) * 0.12;
        actor.smileSprite.material.opacity = remain < 0.45 ? Math.max(0, remain / 0.45) : 1;
        const hop = age < 0.35 ? Math.sin((age / 0.35) * Math.PI) * 0.25 : 0;
        actor.spriteMesh.position.y = 0.98 + hop;
      } else if (actor.smileSprite.visible) {
        actor.smileSprite.visible = false;
        actor.spriteMesh.position.y = 0.98;
      }
    });

    updateNearbyPrompt();
    renderer.render(scene, camera);
  }

  function pushPositionToCloud(player, moving) {
    if (window.syncTavernPosition) {
      window.syncTavernPosition(currentPlayerId, {
        x: Math.round(player.x * 100) / 100,
        z: Math.round(player.z * 100) / 100,
        dir: player.dir,
        moving: !!moving,
        t: Date.now()
      });
    }
  }

  function bindInputs(canvasEl) {
    function isTyping() {
      const tag = document.activeElement && document.activeElement.tagName;
      return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
    }

    window.addEventListener("keydown", e => {
      if (!isActiveTab || isTyping()) return;
      const k = e.key.toLowerCase();
      if (k === "arrowup" || k === "w") { keys.up = true; e.preventDefault(); }
      else if (k === "arrowdown" || k === "s") { keys.down = true; e.preventDefault(); }
      else if (k === "arrowleft" || k === "a") { keys.left = true; e.preventDefault(); }
      else if (k === "arrowright" || k === "d") { keys.right = true; e.preventDefault(); }
      else if ((k === "enter" || k === " ") && nearestTarget) {
        e.preventDefault();
        nearestTarget.trigger();
      }
    });

    window.addEventListener("keyup", e => {
      const k = e.key.toLowerCase();
      if (k === "arrowup" || k === "w") keys.up = false;
      if (k === "arrowdown" || k === "s") keys.down = false;
      if (k === "arrowleft" || k === "a") keys.left = false;
      if (k === "arrowright" || k === "d") keys.right = false;
    });

    const interactBtn = document.getElementById("tavern-interact-btn");
    if (interactBtn) {
      interactBtn.addEventListener("click", () => {
        if (nearestTarget) nearestTarget.trigger();
      });
    }

    const shell = document.getElementById("tavern-stage-shell");
    const joyBase = document.getElementById("floating-joy-base");
    const joyKnob = document.getElementById("floating-joy-knob");
    const DRAG_THRESHOLD = 12;
    const JOY_MAX_RADIUS = 44;

    function hideJoystick() {
      joyVec.x = 0;
      joyVec.z = 0;
      activePointer = null;
      if (joyBase) joyBase.style.display = "none";
      if (joyKnob) joyKnob.style.transform = "translate(0px, 0px)";
    }

    function handleTapAt(clientX, clientY) {
      if (!isActiveTab || !renderer || !camera || !floorMesh) return;
      const rect = canvasEl.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(ndc, camera);

      const objHits = raycaster.intersectObjects(clickableMeshes, false);
      if (objHits.length > 0) {
        const meta = objHits[0].object.userData;
        if (meta && meta.clickType === "member") {
          triggerSmileOnActor(meta.memberId);
          if (meta.memberId !== currentPlayerId) {
            const p = actorMap[currentPlayerId];
            const t = actorMap[meta.memberId];
            if (p && t && Math.hypot(p.x - t.x, p.z - t.z) < 5.0) {
              triggerSmileOnActor(currentPlayerId);
            }
          }
          return;
        }
        if (meta && meta.clickType === "interactable") {
          const obj = INTERACTABLES.find(i => i.id === meta.targetId);
          if (obj) {
            const p = actorMap[currentPlayerId];
            if (p && Math.hypot(p.x - obj.x, p.z - obj.z) <= obj.radius + 0.6) {
              obj.trigger();
            } else {
              walkGoal = { x: obj.walkX, z: obj.walkZ, onArrive: () => obj.trigger() };
              if (targetMarker) {
                targetMarker.position.set(obj.walkX, 0.04, obj.walkZ);
                targetMarker.visible = true;
              }
            }
          }
          return;
        }
      }

      const floorHits = raycaster.intersectObject(floorMesh);
      if (floorHits.length > 0) {
        const pt = floorHits[0].point;
        const gx = Math.max(ROOM_BOUNDS.minX, Math.min(ROOM_BOUNDS.maxX, pt.x));
        const gz = Math.max(ROOM_BOUNDS.minZ, Math.min(ROOM_BOUNDS.maxZ, pt.z));
        walkGoal = { x: gx, z: gz };
        if (targetMarker) {
          targetMarker.position.set(gx, 0.04, gz);
          targetMarker.visible = true;
        }
      }
    }

    canvasEl.addEventListener("pointerdown", e => {
      if (!isActiveTab || activePointer) return;
      e.preventDefault();
      activePointer = { id: e.pointerId, startX: e.clientX, startY: e.clientY, dragging: false };
      try { canvasEl.setPointerCapture(e.pointerId); } catch (_) {}
    });

    canvasEl.addEventListener("pointermove", e => {
      if (!activePointer || e.pointerId !== activePointer.id) return;
      const dx = e.clientX - activePointer.startX;
      const dy = e.clientY - activePointer.startY;
      const dist = Math.hypot(dx, dy);

      if (!activePointer.dragging && dist > DRAG_THRESHOLD) {
        activePointer.dragging = true;
        if (joyBase && shell) {
          const sRect = shell.getBoundingClientRect();
          joyBase.style.left = `${activePointer.startX - sRect.left}px`;
          joyBase.style.top = `${activePointer.startY - sRect.top}px`;
          joyBase.style.display = "block";
        }
      }

      if (activePointer.dragging) {
        const clamped = Math.min(dist, JOY_MAX_RADIUS);
        const angle = Math.atan2(dy, dx);
        const kx = Math.cos(angle) * clamped;
        const ky = Math.sin(angle) * clamped;
        if (joyKnob) joyKnob.style.transform = `translate(${kx}px, ${ky}px)`;
        joyVec.x = kx / JOY_MAX_RADIUS;
        joyVec.z = ky / JOY_MAX_RADIUS;
      }
    });

    canvasEl.addEventListener("pointerup", e => {
      if (!activePointer || e.pointerId !== activePointer.id) return;
      const wasDragging = activePointer.dragging;
      try { canvasEl.releasePointerCapture(e.pointerId); } catch (_) {}
      hideJoystick();
      if (!wasDragging) handleTapAt(e.clientX, e.clientY);
    });

    canvasEl.addEventListener("pointercancel", e => {
      if (!activePointer || e.pointerId !== activePointer.id) return;
      try { canvasEl.releasePointerCapture(e.pointerId); } catch (_) {}
      hideJoystick();
    });
  }

  function handleResize() {
    const wrap = document.getElementById("tavern-canvas-wrap");
    if (!wrap || !renderer || !camera) return;
    const w = wrap.clientWidth;
    const h = wrap.clientHeight;
    if (w > 0 && h > 0) {
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    }
  }

  window.TavernEngine = {
    init(members, initialMemberId) {
      if (initialized) return;
      const wrap = document.getElementById("tavern-canvas-wrap");
      if (!wrap) return;

      if (typeof THREE === "undefined") {
        wrap.innerHTML = `<div style="padding:24px; text-align:center; color:#fce7b8;">⚠️ 無法載入 Three.js，請直接點下方按鈕查看任務行程！</div>`;
        return;
      }

      currentPlayerId = initialMemberId || (members[0] && members[0].id) || "hero1";

      scene = new THREE.Scene();
      scene.background = new THREE.Color(0x16140f);
      scene.fog = new THREE.Fog(0x16140f, 26, 54);

      const w = wrap.clientWidth || 640;
      const h = wrap.clientHeight || 450;
      camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
      camera.position.set(0, 11.4, 13.4);

      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      renderer.domElement.style.display = "block";
      wrap.appendChild(renderer.domElement);

      raycaster = new THREE.Raycaster();

      buildTavernEnvironment();
      buildActors(members);
      bindInputs(renderer.domElement);

      window.addEventListener("resize", handleResize);
      initialized = true;
      lastFrameTime = performance.now();
      tick(lastFrameTime);
    },

    isInitialized() {
      return initialized;
    },

    setCurrentMember(memberId) {
      currentPlayerId = memberId;
      walkGoal = null;
      if (targetMarker) targetMarker.visible = false;
      this.refreshTags();
    },

    refreshTags() {
      if (!initialized) return;
      Object.values(actorMap).forEach(actor => {
        const m = actor.member;
        const isCurrent = m.id === currentPlayerId;
        const online = window.isMemberOnline ? window.isMemberOnline(m.id) : isCurrent;
        actor.playerRing.visible = isCurrent;
        const key = `${online}_${isCurrent}`;
        if (actor.lastTagKey !== key) {
          actor.lastTagKey = key;
          const oldMap = actor.nameSprite.material.map;
          actor.nameSprite.material.map = createNameTagSprite(m.name, online, isCurrent, m.inOsakaTrip);
          actor.nameSprite.material.needsUpdate = true;
          if (oldMap) oldMap.dispose();
        }
      });
    },

    updateRemotePositions(data) {
      remotePositions = data || {};
    },

    setActive(active) {
      isActiveTab = !!active;
      joyVec.x = 0;
      joyVec.z = 0;
      activePointer = null;
      const jb = document.getElementById("floating-joy-base");
      if (jb) jb.style.display = "none";
      if (active) {
        keys.up = keys.down = keys.left = keys.right = false;
        setTimeout(handleResize, 30);
      }
    },

    walkToPortal(portalId) {
      const obj = INTERACTABLES.find(i => i.id === portalId);
      if (!obj || !initialized) return;
      walkGoal = { x: obj.walkX, z: obj.walkZ, onArrive: () => obj.trigger() };
      if (targetMarker) {
        targetMarker.position.set(obj.walkX, 0.04, obj.walkZ);
        targetMarker.visible = true;
      }
    }
  };
})();
