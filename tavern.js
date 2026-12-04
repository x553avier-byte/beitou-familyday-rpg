// =============================================================================
// ☢️ FALLOUT 4 紅火箭廢土工業機庫 3D 大廳 (Three.js HD-2D 38 × 26 完全重製版)
// - 徹底告別酒館格局：零中庭四柱、零對稱木桌、零地毯、零酒館吧檯
// - 非對稱廢土車庫佈局：
//   1. 北西：巨型半開捲門車庫入口＋廢土夕陽與摩天輪剪影
//   2. 北中：Fallout 4 T-60 動力裝甲黃色液壓整備工作站（含右腿綠色掃描＋類比指針櫃＋洞洞板＋紅工具箱）
//   3. 北東：傾斜水泥掩體＋圓形液壓 VAULT 111 防爆齒輪大門
//   4. 西牆：核融合發電機組（地板黑電纜串聯全場）＋經典紅鐵殼核子可樂自動販賣機
//   5. 東牆：Banana AI 設計之 OVERSEER 三螢幕復古 CRT 戰情控制台 ＋ 荒土無線電中繼天線塔
//   6. 中央開闊機庫地坪：油漬龜裂水泥＋凹陷鐵網檢修溝＋廢土戰術製圖島＋移動焊接氣瓶車＋滾輪紅工具車與輪胎堆
// =============================================================================
(function () {
  const DIR_ROW = { down: 0, left: 1, right: 2, up: 3 };

  // 寬敞無柱廢土車庫活動範圍
  const ROOM_BOUNDS = { minX: -16.2, maxX: 16.2, minZ: -9.8, maxZ: 10.2 };
  const OBSTACLES = [
    // 西北牆：核融合發電機組與變電箱
    { minX: -17.5, maxX: -14.2, minZ: -7.2, maxZ: -1.4 },
    // 西南牆：核子可樂自動販賣機＋補給貨箱
    { minX: -17.5, maxX: -13.0, minZ: 2.2, maxZ: 7.6 },
    // 北中央：T-60 動力裝甲整備工作站台座
    { minX: -4.4, maxX: 2.2, minZ: -12.0, maxZ: -9.1 },
    // 西中走道旁：移動式高壓氣瓶焊接推車
    { minX: -9.9, maxX: -7.5, minZ: -2.0, maxZ: 0.3 },
    // 偏南中央：廢土戰術全息製圖島
    { minX: -4.6, maxX: 0.6, minZ: 4.1, maxZ: 6.7 },
    // 東南中段：紅色滾輪工具車＋千斤頂＋輪胎油桶堆
    { minX: 5.3, maxX: 8.6, minZ: 2.2, maxZ: 4.8 },
    // 東牆中段：OVERSEER 復古 CRT 戰情控制台
    { minX: 14.6, maxX: 17.8, minZ: -4.6, maxZ: 0.2 },
    // 東南角：無線電中繼天線塔
    { minX: 14.0, maxX: 17.5, minZ: 5.4, maxZ: 8.4 }
  ];

  // 角色初始站位（優先讀取 trip-data.js 的 tavernSpots）
  const DEFAULT_SPOTS = (window.TRIP_CONFIG && window.TRIP_CONFIG.tavernSpots) || {
    hero1: { x: -1.2, z: -2.2, dir: "down" },
    hero2: { x: -5.2, z:  1.0, dir: "right" },
    hero3: { x:  5.4, z: -3.2, dir: "left" }
  };

  // 廢土機庫可互動設備＆任務出口
  const INTERACTABLES = [
    {
      id: "power-armor-bay",
      type: "armor",
      title: "🛡️ T-60 動力裝甲整備工作站",
      actionLabel: "🎒 檢視隨身裝備＆手環清單",
      x: -1.2,
      z: -9.8,
      walkX: -1.2,
      walkZ: -7.6,
      radius: 3.2,
      trigger: () => { if (window.switchTab) window.switchTab("bag"); }
    },
    {
      id: "portal-osaka",
      type: "adventure",
      title: "⚙️ VAULT 111 防爆齒輪大門（新北投 × 兒樂）",
      actionLabel: "⚙️ 開啟一日任務簡報",
      x: 10.6,
      z: -10.2,
      walkX: 10.6,
      walkZ: -8.0,
      radius: 3.2,
      trigger: () => { if (window.openOsakaPortalDialog) window.openOsakaPortalDialog(); }
    },
    {
      id: "board-guild",
      type: "board",
      title: "🖥️ OVERSEER CRT 戰情終端機",
      actionLabel: "🖥️ 閱讀終端機情報",
      x: 15.6,
      z: -2.2,
      walkX: 13.4,
      walkZ: -2.2,
      radius: 3.1,
      trigger: () => { if (window.openGuildBoardDialog) window.openGuildBoardDialog(); }
    },
    {
      id: "portal-future",
      type: "future",
      title: "📡 荒土無線電中繼站（未來行程）",
      actionLabel: "📡 查看預留頻道",
      x: 15.2,
      z: 6.4,
      walkX: 12.6,
      walkZ: 5.8,
      radius: 3.2,
      trigger: () => { if (window.openFuturePortalDialog) window.openFuturePortalDialog(); }
    },
    {
      id: "map-table",
      type: "map",
      title: "🗺️ 北投 × 兒樂 戰術全息製圖島",
      actionLabel: "📅 查看一日任務時間軸",
      x: -2.0,
      z: 5.4,
      walkX: -2.0,
      walkZ: 2.8,
      radius: 3.2,
      trigger: () => { if (window.switchTab) window.switchTab("quest"); }
    },
    {
      id: "tavern-bar",
      type: "bar",
      title: "🥤 核子可樂自動販賣機補給站",
      actionLabel: "🥤 投幣領取冰鎮核子可樂",
      x: -14.2,
      z: 4.8,
      walkX: -11.8,
      walkZ: 4.8,
      radius: 3.1,
      trigger: () => { if (window.openTavernBarDialog) window.openTavernBarDialog(); }
    }
  ];

  let scene, camera, renderer, raycaster, floorMesh;
  let initialized = false;
  let isActiveTab = false;
  let lastFrameTime = performance.now();
  let elapsed = 0;

  let paSpotlight = null;
  let holoParticles = [];
  let workLights = [];
  let beaconMeshes = [];
  let vaultRing = null;
  let radioRing = null;
  let radarDish = null;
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
  let camZoomClose = false;

  // ===========================================================================
  // 像素／廢土工業紋理生成工具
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

  // 1. 整體紅火箭廢土車庫水泥地板（單張高解析地圖，內含車道標線、油污、輪胎痕、檢修區噴漆，徹底取代重複方磚＆地毯！）
  function createGarageFloorMasterTexture() {
    return makePixelCanvasTexture(768, 520, (ctx, w, h) => {
      // 基礎龜裂水泥灰棕色
      ctx.fillStyle = "#2d2a24";
      ctx.fillRect(0, 0, w, h);

      // 大面積水泥分縫與色差（非酒館木板／地毯！）
      for (let gx = 0; gx < w; gx += 96) {
        for (let gy = 0; gy < h; gy += 86) {
          const v = ((gx * 3 + gy * 7) % 14) - 7;
          ctx.fillStyle = `rgb(${46 + v}, ${42 + v}, ${36 + v})`;
          ctx.fillRect(gx + 2, gy + 2, 92, 82);
        }
      }

      // 隨機油污、鏽漬與龜裂
      const stains = [
        [150, 140, 48, "rgba(14,12,9,0.42)"],
        [360, 120, 62, "rgba(18,15,10,0.45)"],
        [520, 290, 52, "rgba(130,62,24,0.22)"],
        [230, 355, 44, "rgba(15,12,9,0.38)"],
        [610, 155, 40, "rgba(110,55,22,0.2)"],
        [390, 310, 56, "rgba(20,17,12,0.32)"]
      ];
      stains.forEach(([sx, sy, sr, col]) => {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.ellipse(sx, sy, sr, sr * 0.65, 0.3, 0, Math.PI * 2);
        ctx.fill();
      });

      // 從西北大捲門駛入車庫的雙道泥塵輪胎壓痕！
      ctx.strokeStyle = "rgba(18, 15, 11, 0.36)";
      ctx.lineWidth = 14;
      ctx.setLineDash([10, 6]);
      ctx.beginPath();
      ctx.moveTo(148, 22); ctx.quadraticCurveTo(168, 175, 290, 240);
      ctx.moveTo(192, 22); ctx.quadraticCurveTo(212, 165, 326, 224);
      ctx.stroke();
      ctx.setLineDash([]);

      // 褪色工業警示黃車間動線框線（Bay 01 動力裝甲檢修區 / Bay 02 出口通道）
      ctx.strokeStyle = "rgba(204, 152, 34, 0.58)";
      ctx.lineWidth = 5;
      ctx.strokeRect(272, 26, 178, 134); // 動力裝甲停機坪警戒框
      ctx.setLineDash([16, 10]);
      ctx.strokeRect(86, 26, 148, 140);  // 西北捲門裝卸區
      ctx.strokeRect(528, 26, 132, 134); // 東北 Vault 111 出口警戒框
      ctx.beginPath();
      ctx.moveTo(74, 210); ctx.lineTo(688, 210); // 中央橫向人車安全走道線
      ctx.stroke();
      ctx.setLineDash([]);

      // 斑駁的廠房地坪噴漆字樣
      ctx.fillStyle = "rgba(214, 164, 48, 0.42)";
      ctx.font = 'bold 20px monospace';
      ctx.fillText("BAY-01 // PA MAINTENANCE", 282, 180);
      ctx.fillText("LOADING DOCK", 96, 184);
      ctx.fillText("EXIT // VAULT 111", 534, 180);

      // 水泥裂縫線條
      ctx.strokeStyle = "rgba(15, 13, 10, 0.65)";
      ctx.lineWidth = 2;
      [[110, 260, 165, 295, 195, 285], [440, 195, 485, 242, 530, 236], [280, 410, 335, 438, 370, 468]].forEach(pts => {
        ctx.beginPath();
        ctx.moveTo(pts[0], pts[1]);
        ctx.lineTo(pts[2], pts[3]);
        ctx.lineTo(pts[4], pts[5]);
        ctx.stroke();
      });
    });
  }

  // 2. 地面凹陷檢修鐵網地溝貼圖
  function createFloorGrateTexture() {
    return makePixelCanvasTexture(256, 64, (ctx, w, h) => {
      ctx.fillStyle = "#0e0c0a";
      ctx.fillRect(0, 0, w, h);
      // 底部微弱熱管暗橘反光
      ctx.fillStyle = "rgba(138, 62, 20, 0.35)";
      ctx.fillRect(10, 22, w - 20, 18);
      // 生鏽鋼鐵格柵條
      ctx.fillStyle = "#3a352e";
      for (let x = 0; x < w; x += 12) ctx.fillRect(x, 0, 4, h);
      for (let y = 0; y < h; y += 14) ctx.fillRect(0, y, w, 4);
      // 邊緣磨損警示黃
      ctx.fillStyle = "#a87918";
      ctx.fillRect(0, 0, w, 4);
      ctx.fillRect(0, h - 4, w, 4);
    });
  }

  // 3. Fallout 4 紅火箭車庫斑駁橄欖棕水泥＋生鏽瓦楞鐵護牆
  function createGarageWallTexture() {
    return makePixelCanvasTexture(256, 128, (ctx, w, h) => {
      ctx.fillStyle = "#3e3a30";
      ctx.fillRect(0, 0, w, 82);
      for (let x = 0; x < w; x += 22) {
        ctx.fillStyle = "rgba(22, 19, 15, 0.25)";
        ctx.fillRect(x, 0, 3, 82);
        ctx.fillStyle = "rgba(128, 62, 26, 0.18)";
        ctx.fillRect(x + 7, 16 + (x % 20), 9, 26);
      }
      // 頂部工業鋼樑與鏽管
      ctx.fillStyle = "#201c18";
      ctx.fillRect(0, 0, w, 12);
      ctx.fillStyle = "#6e4024";
      ctx.fillRect(0, 8, w, 4);
      // 褪色黑黃廠房警示線
      ctx.fillStyle = "#b5841c";
      ctx.fillRect(0, 74, w, 7);
      ctx.fillStyle = "#24201a";
      for (let sx = 0; sx < w; sx += 22) ctx.fillRect(sx, 74, 8, 7);
      // 下半部深色波浪瓦楞鐵板
      ctx.fillStyle = "#292722";
      ctx.fillRect(0, 81, w, 47);
      for (let x = 0; x < w; x += 8) {
        ctx.fillStyle = (x % 16 === 0) ? "#38342d" : "#1e1c18";
        ctx.fillRect(x, 82, 4, 44);
      }
      ctx.fillStyle = "rgba(135, 62, 24, 0.28)";
      ctx.fillRect(18, 96, 46, 26);
      ctx.fillRect(154, 92, 62, 30);
    }, 6, 1);
  }

  // 4. 西北巨型車庫捲門與廢土夕陽外景貼圖
  function createRollerShutterTexture() {
    return makePixelCanvasTexture(256, 192, (ctx, w, h) => {
      // 上半部：捲起到一半的生鏽波浪鋼捲門
      ctx.fillStyle = "#484237";
      ctx.fillRect(0, 0, w, 108);
      for (let y = 0; y < 108; y += 12) {
        ctx.fillStyle = "#26221c";
        ctx.fillRect(0, y, w, 3);
        ctx.fillStyle = "rgba(145, 72, 28, 0.28)";
        ctx.fillRect((y * 7) % 180, y + 3, 52, 6);
      }
      // 捲門底緣黑黃警示條
      ctx.fillStyle = "#c28e1e";
      ctx.fillRect(0, 98, w, 10);
      ctx.fillStyle = "#1c1914";
      for (let x = 0; x < w; x += 24) ctx.fillRect(x, 98, 12, 10);

      // 下半部：透過安全防爆鐵柵看到的廢土夕陽與兒童新樂園摩天輪剪影！
      const sky = ctx.createLinearGradient(0, 108, 0, h);
      sky.addColorStop(0, "#5e472e");
      sky.addColorStop(0.55, "#b87632");
      sky.addColorStop(1, "#e3a64b");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 108, w, h - 108);

      // 遠山與摩天輪剪影
      ctx.fillStyle = "#241d15";
      ctx.beginPath();
      ctx.moveTo(0, h); ctx.lineTo(0, 152); ctx.lineTo(54, 134); ctx.lineTo(118, 148);
      ctx.lineTo(178, 128); ctx.lineTo(w, 146); ctx.lineTo(w, h); ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = "#f2c65a";
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(178, 136, 20, 0, Math.PI * 2); ctx.stroke();

      // 粗重工業安全鐵柵欄
      ctx.fillStyle = "#1b1814";
      for (let bx = 28; bx < w; bx += 36) ctx.fillRect(bx, 108, 5, h - 108);
      ctx.fillRect(0, 148, w, 5);
    });
  }

  // 5. Fallout 4 黃色類比指針檢修儀表櫃貼圖（比照截圖左側黃箱）
  function createGaugeConsoleTexture() {
    return makePixelCanvasTexture(128, 128, (ctx, w, h) => {
      ctx.fillStyle = "#9c7316";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#2c2419";
      ctx.fillRect(6, 6, w - 12, h - 12);
      for (let r = 0; r < 2; r++) {
        for (let c = 0; c < 3; c++) {
          const cx = 26 + c * 38, cy = 32 + r * 40;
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
      for (let sx = 20; sx < 112; sx += 22) {
        ctx.fillStyle = "#7a3b1e";
        ctx.beginPath(); ctx.arc(sx, 104, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#d4a428";
        ctx.fillRect(sx - 2, 100, 4, 4);
      }
    });
  }

  // 6. 工具洞洞板貼圖（比照截圖右側）
  function createPegboardTexture() {
    return makePixelCanvasTexture(128, 128, (ctx, w, h) => {
      ctx.fillStyle = "#5c4a35";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#3a2e20";
      for (let y = 10; y < h - 8; y += 10) {
        for (let x = 10; x < w - 8; x += 10) ctx.fillRect(x, y, 2, 2);
      }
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

  // 7. 經典紅鐵殼 NUKA-COLA 自動販賣機正面貼圖
  function createNukaVendingTexture() {
    return makePixelCanvasTexture(128, 224, (ctx, w, h) => {
      ctx.fillStyle = "#8f221b";
      ctx.fillRect(0, 0, w, h);
      // 鏽斑與刮漆
      ctx.fillStyle = "rgba(84, 38, 18, 0.5)";
      ctx.fillRect(4, 150, 26, 48);
      ctx.fillRect(92, 24, 28, 40);
      // 頂部發光復古標牌
      ctx.fillStyle = "#f2e1b8";
      ctx.fillRect(12, 14, w - 24, 34);
      ctx.fillStyle = "#9e1c14";
      ctx.font = 'bold 17px monospace';
      ctx.textAlign = "center";
      ctx.fillText("NUKA-COLA", w / 2, 37);
      // 發光量子可樂展示櫥窗
      ctx.fillStyle = "#10242c";
      ctx.fillRect(16, 58, 60, 96);
      ctx.strokeStyle = "#c9bfa8";
      ctx.lineWidth = 3;
      ctx.strokeRect(16, 58, 60, 96);
      for (let row = 0; row < 3; row++) {
        const y = 72 + row * 28;
        for (let col = 0; col < 3; col++) {
          ctx.fillStyle = (row + col) % 2 === 0 ? "#38e8ff" : "#e0382d";
          ctx.fillRect(23 + col * 17, y, 10, 18);
        }
      }
      // 右側投幣口＆按鈕面板
      ctx.fillStyle = "#2b2824";
      ctx.fillRect(84, 64, 30, 82);
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i === 0 ? "#38e8ff" : "#d9a223";
        ctx.fillRect(91, 74 + i * 16, 16, 9);
      }
      // 底部取物口
      ctx.fillStyle = "#181512";
      ctx.fillRect(18, 168, w - 36, 38);
      ctx.fillStyle = "#4d463d";
      ctx.fillRect(22, 172, w - 44, 6);
    });
  }

  // 8. 巨型生鏽 VAULT 111 圓形防爆齒輪門貼圖
  function createVaultBlastDoorTexture() {
    return makePixelCanvasTexture(256, 256, (ctx, w, h) => {
      ctx.fillStyle = "#1a1714";
      ctx.fillRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2;
      // 外圈水泥洞口陰影
      ctx.fillStyle = "#0e0c0a";
      ctx.beginPath(); ctx.arc(cx, cy, 114, 0, Math.PI * 2); ctx.fill();
      // 巨型 8 齒鋼鐵防爆門
      ctx.fillStyle = "#5c5548";
      for (let a = 0; a < 8; a++) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate((a * Math.PI) / 4);
        ctx.fillRect(-20, -106, 40, 36);
        ctx.restore();
      }
      ctx.beginPath(); ctx.arc(cx, cy, 86, 0, Math.PI * 2); ctx.fill();
      // 鏽蝕與金屬磨損
      ctx.fillStyle = "rgba(135, 62, 24, 0.45)";
      ctx.beginPath(); ctx.arc(cx - 32, cy - 20, 26, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(cx + 30, cy + 28, 22, 0, Math.PI * 2); ctx.fill();
      // 褪色 Vault 黃色外環
      ctx.lineWidth = 10;
      ctx.strokeStyle = "#c9961c";
      ctx.beginPath(); ctx.arc(cx, cy, 72, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#332e26";
      ctx.beginPath(); ctx.arc(cx, cy, 62, 0, Math.PI * 2); ctx.fill();
      // 綠色解鎖燈環與編號
      ctx.strokeStyle = "#3dff85";
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, 48, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#e0ad2b";
      ctx.font = 'bold 42px monospace';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("111", cx, cy - 10);
      ctx.fillStyle = "#52ff96";
      ctx.font = 'bold 17px "Microsoft JhengHei", sans-serif';
      ctx.fillText("新北投×兒樂", cx, cy + 24);
    });
  }

  // 9. 備用 Overseer CRT 貼圖（實際主畫面載入 Banana AI textures/overseer_terminal.jpg）
  function createFallbackOverseerTexture() {
    return makePixelCanvasTexture(256, 144, (ctx, w, h) => {
      ctx.fillStyle = "#08140d";
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = "#3dff85";
      ctx.lineWidth = 5;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = "#3dff85";
      ctx.font = 'bold 16px monospace';
      ctx.fillText("OVERSEER TERMINAL", 36, 48);
    });
  }

  // 10. Pip-Boy 螢光綠戰術全息地圖桌貼圖
  function createTacticalMapTexture() {
    return makePixelCanvasTexture(384, 224, (ctx, w, h) => {
      ctx.fillStyle = "#292520";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#07170d";
      ctx.fillRect(14, 14, w - 28, h - 28);
      ctx.strokeStyle = "#3dff85";
      ctx.lineWidth = 3;
      ctx.strokeRect(14, 14, w - 28, h - 28);
      ctx.strokeStyle = "rgba(61, 255, 133, 0.2)";
      ctx.lineWidth = 1;
      for (let x = 38; x < w - 20; x += 28) {
        ctx.beginPath(); ctx.moveTo(x, 16); ctx.lineTo(x, h - 16); ctx.stroke();
      }
      for (let y = 38; y < h - 20; y += 28) {
        ctx.beginPath(); ctx.moveTo(16, y); ctx.lineTo(w - 16, y); ctx.stroke();
      }
      ctx.strokeStyle = "#e5b22c";
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 5]);
      ctx.beginPath();
      ctx.moveTo(76, 68);
      ctx.lineTo(186, 98);
      ctx.lineTo(298, 152);
      ctx.stroke();
      ctx.setLineDash([]);
      [[76, 68, "11:00 新北投"], [186, 98, "百鬼夜行展"], [298, 152, "15:00 兒童新樂園"]].forEach(([px, py, lbl]) => {
        ctx.fillStyle = "#3dff85";
        ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#f2c64b";
        ctx.font = 'bold 14px "Microsoft JhengHei", sans-serif';
        ctx.fillText(lbl, px - 38, py - 14);
      });
    });
  }

  // 11. 生鏽黃黑輻射油桶貼圖
  function createBarrelTexture() {
    return makePixelCanvasTexture(64, 64, (ctx, w, h) => {
      ctx.fillStyle = "#4d4336";
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#b88418";
      ctx.fillRect(0, 19, w, 26);
      ctx.fillStyle = "rgba(128, 54, 20, 0.55)";
      ctx.fillRect(6, 4, 14, 18);
      ctx.fillRect(42, 34, 16, 22);
      [10, 48].forEach(hy => {
        ctx.fillStyle = "#1e1a16";
        ctx.fillRect(0, hy, w, 6);
      });
      ctx.fillStyle = "#1a1714";
      ctx.beginPath(); ctx.arc(32, 32, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#d9a520";
      ctx.beginPath(); ctx.arc(32, 32, 3.5, 0, Math.PI * 2); ctx.fill();
    });
  }

  function createWarmHaloTexture() {
    const c = document.createElement("canvas");
    c.width = 64; c.height = 64;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    g.addColorStop(0, "rgba(255, 224, 148, 0.92)");
    g.addColorStop(0.45, "rgba(235, 162, 62, 0.36)");
    g.addColorStop(1, "rgba(180, 100, 30, 0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createSignSprite(text, bgColor = "#16130e", borderColor = "#c9961c", textColor = "#ffd670") {
    const c = document.createElement("canvas");
    c.width = 430;
    c.height = 76;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "rgba(8, 7, 5, 0.88)";
    ctx.beginPath(); ctx.roundRect(2, 2, c.width - 4, c.height - 4, 10); ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = borderColor;
    ctx.stroke();
    ctx.fillStyle = bgColor;
    ctx.globalAlpha = 0.82;
    ctx.beginPath(); ctx.roundRect(8, 8, c.width - 16, c.height - 16, 6); ctx.fill();
    ctx.globalAlpha = 1;
    ctx.font = 'bold 25px "DotGothic16", "Microsoft JhengHei", sans-serif';
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#080705";
    ctx.fillText(text, c.width / 2 + 2, c.height / 2 + 2);
    ctx.fillStyle = textColor;
    ctx.fillText(text, c.width / 2, c.height / 2 + 1);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, opacity: 0.92, depthTest: false }));
    sp.scale.set(3.35, 0.62, 1);
    sp.renderOrder = 20;
    return sp;
  }

  function createNameTagSprite(name, isOnline, isCurrent) {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 68;
    const ctx = c.getContext("2d");
    const bg = isCurrent ? "rgba(38, 30, 16, 0.94)" : "rgba(12, 24, 16, 0.9)";
    const border = isCurrent ? "#f5ca3c" : "#3dff85";
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.roundRect(12, 10, 232, 48, 12); ctx.fill();
    ctx.lineWidth = 4; ctx.strokeStyle = border; ctx.stroke();
    ctx.beginPath(); ctx.arc(38, 34, 8, 0, Math.PI * 2);
    ctx.fillStyle = isOnline ? "#3dff85" : "#6c8c78"; ctx.fill();
    ctx.font = 'bold 27px "DotGothic16", "Microsoft JhengHei", sans-serif';
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillStyle = isCurrent ? "#ffe985" : "#d9ffe7";
    ctx.fillText(name + (isCurrent ? " ★" : ""), 140, 35);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function getSmileBubbleTexture() {
    if (smileTexCache) return smileTexCache;
    const c = document.createElement("canvas");
    c.width = 128; c.height = 128;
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
  // 建立全新 38 × 26 Fallout 4 紅火箭廢土工業車庫環境（全套 Banana AI 精繪貼圖！）
  // ===========================================================================
  function buildGarageEnvironment() {
    const texLoader = new THREE.TextureLoader();
    const maxAniso = (renderer && renderer.capabilities && renderer.capabilities.getMaxAnisotropy)
      ? Math.min(8, renderer.capabilities.getMaxAnisotropy())
      : 4;

    function loadBananaTex(url, mat, opts = {}) {
      texLoader.load(url, loaded => {
        loaded.colorSpace = THREE.SRGBColorSpace;
        loaded.anisotropy = maxAniso;
        if (opts.repeatX || opts.repeatY) {
          const wrap = opts.mirrored ? THREE.MirroredRepeatWrapping : THREE.RepeatWrapping;
          loaded.wrapS = wrap;
          loaded.wrapT = wrap;
          loaded.repeat.set(opts.repeatX || 1, opts.repeatY || 1);
        }
        mat.map = loaded;
        if (opts.bump) {
          mat.bumpMap = loaded;
          mat.bumpScale = opts.bumpScale || 0.04;
        }
        mat.needsUpdate = true;
      });
    }

    // 共用全貼圖廢土工業材質（全數綁定 Banana 高解析紋理＋bumpMap 凹凸立體質感，徹底消除純色方塊！）
    const steelDark = new THREE.MeshStandardMaterial({ color: 0xbcb7ae, roughness: 0.68, metalness: 0.56 });
    loadBananaTex("textures/rusted_steel.jpg", steelDark, { bump: true, bumpScale: 0.045 });

    const steelMid = new THREE.MeshStandardMaterial({ color: 0xe6e0d6, roughness: 0.64, metalness: 0.48 });
    loadBananaTex("textures/rusted_steel.jpg", steelMid, { bump: true, bumpScale: 0.04 });

    const concreteMat = new THREE.MeshStandardMaterial({ color: 0xe2ddd2, roughness: 0.92, metalness: 0.08 });
    loadBananaTex("textures/bunker_concrete.jpg", concreteMat, { repeatX: 2, repeatY: 1, mirrored: true, bump: true, bumpScale: 0.05 });

    const yellowMat = new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x1a1100, roughness: 0.56, metalness: 0.36 });
    loadBananaTex("textures/yellow_industrial.jpg", yellowMat, { bump: true, bumpScale: 0.045 });

    const rustMat = new THREE.MeshStandardMaterial({ color: 0xdfd0c5, roughness: 0.84, metalness: 0.36 });
    loadBananaTex("textures/corrugated_rust.jpg", rustMat, { bump: true, bumpScale: 0.05 });

    const toolRedMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.56, metalness: 0.36 });
    loadBananaTex("textures/red_enamel.jpg", toolRedMat, { bump: true, bumpScale: 0.04 });

    const redChestFrontMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.54, metalness: 0.36 });
    loadBananaTex("textures/red_toolchest.jpg", redChestFrontMat, { bump: true, bumpScale: 0.045 });

    const armorOliveMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.52, metalness: 0.54 });
    loadBananaTex("textures/armor_olive.jpg", armorOliveMat, { bump: true, bumpScale: 0.045 });

    const armorSteelMat = new THREE.MeshStandardMaterial({ color: 0xf2eee6, roughness: 0.46, metalness: 0.64 });
    loadBananaTex("textures/rusted_steel.jpg", armorSteelMat, { bump: true, bumpScale: 0.045 });

    const tireMat = new THREE.MeshStandardMaterial({ color: 0x22201e, roughness: 0.92, metalness: 0.08 });
    const gasGreenMat = new THREE.MeshStandardMaterial({ color: 0xa6c4a0, roughness: 0.58, metalness: 0.42 });
    loadBananaTex("textures/armor_olive.jpg", gasGreenMat, { bump: true, bumpScale: 0.03 });

    const haloTex = createWarmHaloTexture();
    const barrelMat = new THREE.MeshStandardMaterial({ map: createBarrelTexture(), color: 0xffffff, roughness: 0.76, metalness: 0.38 });
    loadBananaTex("textures/hazard_barrel.jpg", barrelMat, { bump: true, bumpScale: 0.045 });

    // -------------------------------------------------------------------------
    // 1. 廢土車庫整體水泥地坪（Banana AI textures/garage_floor.jpg）＋檢修地溝＋地板黑電纜
    // -------------------------------------------------------------------------
    const floorMat = new THREE.MeshStandardMaterial({
      map: createGarageFloorMasterTexture(),
      roughness: 0.86,
      metalness: 0.14
    });
    loadBananaTex("textures/garage_floor.jpg", floorMat, { repeatX: 2, repeatY: 2, mirrored: true, bump: true, bumpScale: 0.035 });
    floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(38, 26), floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.set(0, 0, 0.2);
    scene.add(floorMesh);

    // 凹陷生鏽鐵網檢修地溝（真實鏽蝕金屬格柵貼圖 textures/floor_grate.jpg）
    const grateMat = new THREE.MeshStandardMaterial({ map: createFloorGrateTexture(), roughness: 0.68, metalness: 0.55 });
    loadBananaTex("textures/floor_grate.jpg", grateMat, { repeatX: 3, repeatY: 1, bump: true, bumpScale: 0.045 });
    const floorGrate = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 1.45), grateMat);
    floorGrate.rotation.x = -Math.PI / 2;
    floorGrate.position.set(-1.5, 0.015, -5.6);
    scene.add(floorGrate);

    // 地板粗黑高壓電纜（從西牆核融合發電機一路拉線到動力裝甲站與製圖島！）
    function addFloorCable(points) {
      for (let i = 0; i < points.length - 1; i++) {
        const [x1, z1] = points[i];
        const [x2, z2] = points[i + 1];
        const len = Math.hypot(x2 - x1, z2 - z1);
        const seg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, len, 6), tireMat);
        seg.rotation.z = Math.PI / 2;
        seg.rotation.y = -Math.atan2(z2 - z1, x2 - x1);
        seg.position.set((x1 + x2) / 2, 0.045, (z1 + z2) / 2);
        scene.add(seg);
      }
    }
    addFloorCable([[-14.5, -5.2], [-8.8, -5.2], [-6.2, -8.2], [-3.8, -9.6]]);
    addFloorCable([[-14.5, -3.4], [-10.5, -3.4], [-5.2, 2.2], [-2.5, 4.4]]);
    addFloorCable([[14.6, -2.2], [9.5, -2.2], [6.2, -5.6], [1.6, -9.2]]);

    // -------------------------------------------------------------------------
    // 2. 四周紅火箭水泥瓦楞鐵牆壁（Banana AI textures/garage_wall.jpg）＋無柱高空鋼樑吊燈
    // -------------------------------------------------------------------------
    const wallMat = new THREE.MeshStandardMaterial({ map: createGarageWallTexture(), roughness: 0.9 });
    loadBananaTex("textures/garage_wall.jpg", wallMat, { repeatX: 3, repeatY: 1, mirrored: true });
    const backWall = new THREE.Mesh(new THREE.BoxGeometry(38.4, 6.4, 0.5), wallMat);
    backWall.position.set(0, 3.2, -12.4);
    scene.add(backWall);

    const sideWallTex = createGarageWallTexture();
    sideWallTex.repeat.set(4, 1);
    const sideWallMat = new THREE.MeshStandardMaterial({ map: sideWallTex, roughness: 0.9 });
    loadBananaTex("textures/garage_wall.jpg", sideWallMat, { repeatX: 2, repeatY: 1, mirrored: true });
    const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.4, 26.4), sideWallMat);
    leftWall.position.set(-18.8, 3.2, 0.4);
    scene.add(leftWall);
    const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 6.4, 26.4), sideWallMat);
    rightWall.position.set(18.8, 3.2, 0.4);
    scene.add(rightWall);

    // 北牆上方貫穿生鏽排氣管＋排氣通風口
    [5.65, 5.25].forEach((py, idx) => {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(idx === 0 ? 0.16 : 0.09, idx === 0 ? 0.16 : 0.09, 36.8, 8), idx === 0 ? rustMat : steelDark);
      pipe.rotation.z = Math.PI / 2;
      pipe.position.set(0, py, -11.98);
      scene.add(pipe);
    });

    // 高空無柱鋼骨橫樑（僅在視覺邊緣上方 y=6.1，地面完全無立柱遮擋！）＋高懸工業吊燈
    [-6.2, 3.6].forEach(tz => {
      const beam = new THREE.Mesh(new THREE.BoxGeometry(37.4, 0.28, 0.34), steelDark);
      beam.position.set(0, 6.18, tz);
      scene.add(beam);
    });
    [[-7.8, -6.2], [5.8, -6.2], [-2.0, 3.6], [8.2, 3.6]].forEach(([lx, lz]) => {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.0, 6), steelDark);
      rod.position.set(lx, 5.65, lz);
      scene.add(rod);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.52, 0.28, 10), steelMid);
      shade.position.set(lx, 5.1, lz);
      scene.add(shade);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd982 }));
      bulb.position.set(lx, 4.94, lz);
      scene.add(bulb);
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: haloTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      halo.scale.set(2.1, 2.1, 1);
      halo.position.set(lx, 4.92, lz);
      scene.add(halo);
      const pl = new THREE.PointLight(0xffb85c, 1.35, 16);
      pl.position.set(lx, 4.7, lz);
      scene.add(pl);
      workLights.push(pl);
    });

    // -------------------------------------------------------------------------
    // 3. 北西牆：巨型半開捲門車庫裝卸口（Banana AI textures/roller_shutter.jpg）
    // -------------------------------------------------------------------------
    const dockGroup = new THREE.Group();
    dockGroup.position.set(-11.4, 0, -11.95);
    scene.add(dockGroup);

    const shutterMat = new THREE.MeshBasicMaterial({ map: createRollerShutterTexture() });
    loadBananaTex("textures/roller_shutter.jpg", shutterMat);
    const shutterMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 4.9), shutterMat);
    shutterMesh.position.set(0, 2.48, 0.05);
    dockGroup.add(shutterMesh);

    // 捲門左右厚重鋼製滑軌與上方捲門箱
    [-3.55, 3.55].forEach(rx => {
      const track = new THREE.Mesh(new THREE.BoxGeometry(0.36, 5.1, 0.42), steelDark);
      track.position.set(rx, 2.55, 0.14);
      dockGroup.add(track);
      // 地面黃黑防撞鋼柱 (Safety Bollards)
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 1.05, 8), yellowMat);
      bollard.position.set(rx * 1.05, 0.52, 0.72);
      dockGroup.add(bollard);
      const bBand = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.195, 0.22, 8), steelDark);
      bBand.position.set(rx * 1.05, 0.74, 0.72);
      dockGroup.add(bBand);
    });
    const shutterHood = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.72, 0.76), rustMat);
    shutterHood.position.set(0, 5.02, 0.24);
    dockGroup.add(shutterHood);

    // 夕陽斜射進車庫地板的暖橘光
    const dockSun = new THREE.PointLight(0xe5963e, 1.8, 12);
    dockSun.position.set(0, 1.6, 2.2);
    dockGroup.add(dockSun);

    // -------------------------------------------------------------------------
    // 4. 北中央主視覺：Fallout 4 紅火箭車庫「T-60 動力裝甲整備工作站」
    //    （黃色液壓吊架＋T-60 裝甲＋右腿 Pip-Boy 綠掃描＋黃色 6 指針櫃＋洞洞板＋紅工具箱！）
    // -------------------------------------------------------------------------
    const paGroup = new THREE.Group();
    paGroup.position.set(-1.2, 0, -10.8);
    scene.add(paGroup);

    const bayBase = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.22, 2.55), concreteMat);
    bayBase.position.set(0, 0.11, 0.2);
    bayBase.userData = { clickType: "interactable", targetId: "power-armor-bay" };
    clickableMeshes.push(bayBase);
    paGroup.add(bayBase);

    // 地面雙條黑黃斑駁鋼鐵固定軌道
    [-1.25, 1.25].forEach(rx => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 2.2), yellowMat);
      rail.position.set(rx, 0.29, 0.24);
      paGroup.add(rail);
      for (let rz = -0.65; rz <= 1.05; rz += 0.42) {
        const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.17, 0.14), steelDark);
        stripe.position.set(rx, 0.29, rz);
        paGroup.add(stripe);
      }
    });

    // 經典黃色液壓動力裝甲吊架 (Power Armor Gantry)
    [-1.22, 1.22].forEach(gx => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.24, 3.7, 0.28), yellowMat);
      col.position.set(gx, 2.15, -0.22);
      col.userData = { clickType: "interactable", targetId: "power-armor-bay" };
      clickableMeshes.push(col);
      paGroup.add(col);
      const boom = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.28, 0.22), yellowMat);
      boom.position.set(gx * 0.85, 3.75, 0.16);
      boom.rotation.x = 0.65;
      paGroup.add(boom);
      const piston = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.32, 8), steelDark);
      piston.position.set(gx * 0.9, 3.1, 0.08);
      piston.rotation.x = 0.42;
      paGroup.add(piston);
    });
    const gantryCross = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.26, 0.34), yellowMat);
    gantryCross.position.set(0, 4.2, 0.42);
    paGroup.add(gantryCross);
    const gantryBackBar = new THREE.Mesh(new THREE.BoxGeometry(2.68, 0.22, 0.22), rustMat);
    gantryBackBar.position.set(0, 3.85, -0.22);
    paGroup.add(gantryBackBar);

    // 懸掛生鏽鐵鍊
    [-1.8, 1.88].forEach(cx => {
      for (let cy = 2.6; cy <= 4.75; cy += 0.26) {
        const link = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.018, 5, 8), steelDark);
        link.position.set(cx, cy, 0.56);
        link.rotation.y = (Math.round(cy * 10) % 2 === 0) ? 0 : Math.PI / 2;
        paGroup.add(link);
      }
    });

    // 站立 3D T-60 動力裝甲本體（圓弧裝甲柱體＋關節護膝＋立體頭盔＋全貼圖凹凸質感，告別方塊人！）
    const paSuit = new THREE.Group();
    paSuit.position.set(0, 0.34, 0.16);
    paGroup.add(paSuit);

    const holoGreenMat = new THREE.MeshBasicMaterial({ color: 0x3dff85, transparent: true, opacity: 0.38 });
    [-0.34, 0.34].forEach((lx, idx) => {
      const legMat = idx === 0 ? armorSteelMat : armorOliveMat;
      const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.62, 12), legMat);
      thigh.position.set(lx, 1.05, 0);
      paSuit.add(thigh);
      const knee = new THREE.Mesh(new THREE.SphereGeometry(0.19, 10, 8), armorSteelMat);
      knee.position.set(lx, 0.74, 0.06);
      paSuit.add(knee);
      const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.6, 12), legMat);
      shin.position.set(lx, 0.44, 0);
      paSuit.add(shin);
      const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.26, 0.24, 10), steelDark);
      boot.scale.set(1.0, 1.0, 1.35);
      boot.position.set(lx, 0.12, 0.08);
      paSuit.add(boot);
    });
    // 右腿 Pip-Boy 綠色維修掃描全息外框（致敬紅火箭車庫截圖！）
    const holoLegOverlay = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.28, 1.34, 12), holoGreenMat);
    holoLegOverlay.position.set(0.34, 0.72, 0.02);
    paSuit.add(holoLegOverlay);

    // 圓弧裝甲腰盆＋八角切面厚重胸甲＋肩部領口環
    const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 0.36, 12), steelDark);
    pelvis.scale.set(1.15, 1, 0.78);
    pelvis.position.set(0, 1.46, 0);
    paSuit.add(pelvis);

    const chestMain = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.44, 0.98, 8), armorOliveMat);
    chestMain.scale.set(1.15, 1, 0.78);
    chestMain.position.set(0, 2.08, 0.04);
    chestMain.userData = { clickType: "interactable", targetId: "power-armor-bay" };
    clickableMeshes.push(chestMain);
    paSuit.add(chestMain);

    const chestPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.36, 0.54, 6), armorSteelMat);
    chestPlate.scale.set(1.12, 1, 0.45);
    chestPlate.position.set(0, 2.15, 0.38);
    paSuit.add(chestPlate);

    const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.09, 8, 16), armorSteelMat);
    collarRing.rotation.x = Math.PI / 2;
    collarRing.position.set(0, 2.56, 0.06);
    paSuit.add(collarRing);

    const backFusionPack = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.42, 0.85, 8), rustMat);
    backFusionPack.scale.set(1.1, 1, 0.65);
    backFusionPack.position.set(0, 2.16, -0.42);
    paSuit.add(backFusionPack);

    [-0.78, 0.78].forEach(sx => {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), armorOliveMat);
      pauldron.scale.set(1.08, 0.85, 1.12);
      pauldron.position.set(sx, 2.48, 0.02);
      paSuit.add(pauldron);
      const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.15, 0.56, 10), armorSteelMat);
      upperArm.position.set(sx * 1.04, 2.02, 0.04);
      paSuit.add(upperArm);
      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), steelDark);
      elbow.position.set(sx * 1.04, 1.74, 0.06);
      paSuit.add(elbow);
      const forearm = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.13, 0.52, 10), armorOliveMat);
      forearm.position.set(sx * 1.02, 1.48, 0.1);
      paSuit.add(forearm);
    });

    // 圓弧穹頂 T-60 頭盔＋側面耳罩＋護目鏡細縫＋圓形呼吸濾嘴
    const helmetDome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), armorSteelMat);
    helmetDome.scale.set(0.95, 1.02, 1.08);
    helmetDome.position.set(0, 2.88, 0.06);
    helmetDome.userData = { clickType: "interactable", targetId: "power-armor-bay" };
    clickableMeshes.push(helmetDome);
    paSuit.add(helmetDome);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.08), new THREE.MeshBasicMaterial({ color: 0xffe08a }));
    visor.position.set(0, 2.91, 0.36);
    paSuit.add(visor);
    const breather = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.22, 10), steelDark);
    breather.rotation.x = Math.PI / 2;
    breather.position.set(0, 2.74, 0.36);
    paSuit.add(breather);
    [-0.31, 0.31].forEach(ex => {
      const ear = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 10), armorOliveMat);
      ear.rotation.z = Math.PI / 2;
      ear.position.set(ex, 2.84, 0.06);
      paSuit.add(ear);
    });

    // 左側：黃色 6 類比指針診斷櫃（Banana AI textures/gauge_console.jpg ＋ textures/yellow_industrial.jpg）
    const gaugeMat = new THREE.MeshStandardMaterial({ map: createGaugeConsoleTexture(), roughness: 0.62 });
    loadBananaTex("textures/gauge_console.jpg", gaugeMat, { bump: true, bumpScale: 0.03 });
    const gaugeConsole = new THREE.Mesh(new THREE.BoxGeometry(1.18, 1.25, 0.82), yellowMat);
    gaugeConsole.position.set(-2.32, 0.84, 0.18);
    gaugeConsole.userData = { clickType: "interactable", targetId: "power-armor-bay" };
    clickableMeshes.push(gaugeConsole);
    paGroup.add(gaugeConsole);
    const gaugeTopPanel = new THREE.Mesh(
      new THREE.BoxGeometry(1.06, 1.02, 0.24),
      [yellowMat, yellowMat, yellowMat, yellowMat, gaugeMat, yellowMat]
    );
    gaugeTopPanel.position.set(-2.32, 1.9, -0.02);
    gaugeTopPanel.rotation.x = -0.16;
    paGroup.add(gaugeTopPanel);

    // 右側：工具洞洞板（Banana AI textures/tool_pegboard.jpg）＋紅鐵機械工具箱（Banana AI textures/red_toolchest.jpg）
    const pegMat = new THREE.MeshStandardMaterial({ map: createPegboardTexture(), roughness: 0.85 });
    loadBananaTex("textures/tool_pegboard.jpg", pegMat, { bump: true, bumpScale: 0.035 });
    const pegBoard = new THREE.Mesh(
      new THREE.BoxGeometry(1.56, 1.56, 0.12),
      [steelDark, steelDark, steelDark, steelDark, pegMat, steelDark]
    );
    pegBoard.position.set(2.38, 2.75, -0.92);
    paGroup.add(pegBoard);

    const sideBench = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.96, 0.85), steelMid);
    sideBench.position.set(2.38, 0.7, 0.12);
    paGroup.add(sideBench);
    const redToolChest = new THREE.Mesh(
      new THREE.BoxGeometry(1.04, 0.82, 0.58),
      [toolRedMat, toolRedMat, toolRedMat, toolRedMat, redChestFrontMat, toolRedMat]
    );
    redToolChest.position.set(2.38, 1.58, 0.08);
    paGroup.add(redToolChest);

    // 吊架照明與 Pip-Boy 綠色全息掃描微粒
    const paLampShade = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.26, 10), steelDark);
    paLampShade.position.set(0, 4.5, 0.58);
    paGroup.add(paLampShade);
    const paLampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), new THREE.MeshBasicMaterial({ color: 0xffd67a }));
    paLampBulb.position.set(0, 4.34, 0.58);
    paGroup.add(paLampBulb);

    const holoCols = [0x3dff85, 0x22c55e, 0x86efac, 0xe5b22c];
    for (let i = 0; i < 12; i++) {
      const p = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.11, 0.11),
        new THREE.MeshBasicMaterial({ color: holoCols[i % holoCols.length] })
      );
      p.position.set(-0.86 + (Math.random() - 0.5) * 0.85, 0.5 + Math.random() * 1.2, -10.55 + (Math.random() - 0.5) * 0.45);
      p.userData = { baseX: p.position.x, phase: Math.random() * Math.PI * 2, speed: 0.85 + Math.random() * 0.85 };
      scene.add(p);
      holoParticles.push(p);
    }
    paSpotlight = new THREE.PointLight(0xffb85c, 2.7, 19);
    paSpotlight.position.set(-1.2, 3.9, -9.2);
    scene.add(paSpotlight);
    const paScanLight = new THREE.PointLight(0x3dff85, 1.4, 8.5);
    paScanLight.position.set(-0.75, 1.35, -9.85);
    scene.add(paScanLight);

    const paSign = createSignSprite("🛡️ T-60 動力裝甲整備工作站", "#1c1812", "#c9961c", "#ffd670");
    paSign.position.set(-1.2, 5.2, -10.1);
    paSign.userData = { clickType: "interactable", targetId: "power-armor-bay" };
    clickableMeshes.push(paSign);
    scene.add(paSign);

    // -------------------------------------------------------------------------
    // 5. 北東牆：傾斜水泥掩體＋巨型圓形液壓 VAULT 111 防爆齒輪大門（完全移除鳥居造型！）
    // -------------------------------------------------------------------------
    const vaultGroup = new THREE.Group();
    vaultGroup.position.set(10.6, 0, -11.55);
    scene.add(vaultGroup);

    // 梯形厚重防爆水泥掩體外殼
    const bulkheadMain = new THREE.Mesh(new THREE.BoxGeometry(6.2, 4.9, 1.2), concreteMat);
    bulkheadMain.position.set(0, 2.45, -0.35);
    vaultGroup.add(bulkheadMain);
    [-3.15, 3.15].forEach(bx => {
      const buttress = new THREE.Mesh(new THREE.BoxGeometry(0.85, 4.6, 1.65), steelDark);
      buttress.position.set(bx, 2.3, -0.15);
      vaultGroup.add(buttress);
    });
    const lintelWarn = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.34, 1.35), yellowMat);
    lintelWarn.position.set(0, 4.78, -0.2);
    vaultGroup.add(lintelWarn);

    // 圓形齒輪鋼門本體（Banana AI textures/vault_door.jpg 正面圓盤確保 111 絕對端正！）
    const vaultDoorDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(2.08, 2.08, 0.36, 32),
      steelDark
    );
    vaultDoorDisc.rotation.x = Math.PI / 2;
    vaultDoorDisc.position.set(0, 2.25, 0.34);
    vaultDoorDisc.userData = { clickType: "interactable", targetId: "portal-osaka" };
    clickableMeshes.push(vaultDoorDisc);
    vaultGroup.add(vaultDoorDisc);

    const vaultDoorFaceMat = new THREE.MeshStandardMaterial({
      map: createVaultBlastDoorTexture(),
      roughness: 0.58,
      metalness: 0.45
    });
    loadBananaTex("textures/vault_door.jpg", vaultDoorFaceMat, { bump: true, bumpScale: 0.04 });
    const vaultDoorFace = new THREE.Mesh(new THREE.CircleGeometry(2.06, 32), vaultDoorFaceMat);
    vaultDoorFace.position.set(0, 2.25, 0.54);
    vaultDoorFace.userData = { clickType: "interactable", targetId: "portal-osaka" };
    clickableMeshes.push(vaultDoorFace);
    vaultGroup.add(vaultDoorFace);

    // 圓形厚重鋼鐵防爆門套環（消除方塊掩體接縫感！）
    const vaultCollar = new THREE.Mesh(new THREE.TorusGeometry(2.14, 0.24, 12, 32), steelDark);
    vaultCollar.position.set(0, 2.25, 0.46);
    vaultGroup.add(vaultCollar);

    // 右側粗大工業液壓開門推臂
    const hydroArm = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 0.48), yellowMat);
    hydroArm.position.set(2.35, 2.25, 0.56);
    vaultGroup.add(hydroArm);
    const hydroPiston = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 1.2, 10), steelMid);
    hydroPiston.rotation.z = Math.PI / 2;
    hydroPiston.position.set(1.55, 2.25, 0.56);
    vaultGroup.add(hydroPiston);

    // 頂部閃爍橘紅防爆警示燈
    const vBeacon = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.32, 10), new THREE.MeshBasicMaterial({ color: 0xff6b2b }));
    vBeacon.position.set(0, 5.12, 0.12);
    vaultGroup.add(vBeacon);
    beaconMeshes.push(vBeacon);

    vaultRing = new THREE.Mesh(
      new THREE.RingGeometry(1.2, 1.72, 28),
      new THREE.MeshBasicMaterial({ color: 0x3dff85, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
    );
    vaultRing.rotation.x = -Math.PI / 2;
    vaultRing.position.set(10.6, 0.03, -9.4);
    vaultRing.userData = { clickType: "interactable", targetId: "portal-osaka" };
    clickableMeshes.push(vaultRing);
    scene.add(vaultRing);

    const vaultLight = new THREE.PointLight(0x3dff85, 2.4, 13);
    vaultLight.position.set(10.6, 2.5, -9.5);
    scene.add(vaultLight);

    const osakaSign = createSignSprite("⚙️ 任務出口：新北投×兒樂", "#1c1812", "#c9961c", "#ffd670");
    osakaSign.position.set(10.6, 5.75, -10.8);
    osakaSign.userData = { clickType: "interactable", targetId: "portal-osaka" };
    clickableMeshes.push(osakaSign);
    scene.add(osakaSign);

    // -------------------------------------------------------------------------
    // 6. 西牆北段：核融合發電機組＋排氣管＋高壓變電盤（徹底取代酒館吧檯！）
    // -------------------------------------------------------------------------
    const genGroup = new THREE.Group();
    genGroup.position.set(-16.2, 0, -4.3);
    scene.add(genGroup);

    const genBase = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.36, 5.2), concreteMat);
    genBase.position.y = 0.18;
    genGroup.add(genBase);
    const genBody = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.55, 3.6), yellowMat);
    genBody.position.set(-0.15, 1.14, 0);
    genGroup.add(genBody);
    // 頂部圓筒型渦輪機殼與端蓋法蘭（消除方盒感！）
    const genTurbine = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 3.3, 16), steelDark);
    genTurbine.rotation.x = Math.PI / 2;
    genTurbine.position.set(-0.2, 2.22, 0);
    genGroup.add(genTurbine);
    [-1.4, 0, 1.4].forEach(fz => {
      const flange = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.08, 8, 16), yellowMat);
      flange.position.set(-0.2, 2.22, fz);
      genGroup.add(flange);
    });
    // 正側方加裝 Banana 類比指針電力監控盤
    const genMeter = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), gaugeMat);
    genMeter.rotation.y = Math.PI / 2;
    genMeter.position.set(0.82, 1.25, -1.05);
    genGroup.add(genMeter);

    // 3 根發光綠色核融合核心管＋防爆金屬箍環
    [-0.1, 0.65, 1.35].forEach(gz => {
      const coreTube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.22, 1.28, 12),
        new THREE.MeshStandardMaterial({ color: 0x3dff85, emissive: 0x16803c, roughness: 0.2 })
      );
      coreTube.position.set(0.78, 1.32, gz);
      genGroup.add(coreTube);
      [0.85, 1.35, 1.88].forEach(ry => {
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.04, 6, 12), steelDark);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(0.78, ry, gz);
        genGroup.add(ring);
      });
    });
    // 雙排煙生鏽煙囪直通屋頂
    [-0.95, 0.95].forEach(ez => {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 3.8, 10), rustMat);
      stack.position.set(-0.7, 3.9, ez);
      genGroup.add(stack);
    });
    const genGlow = new THREE.PointLight(0x3dff85, 1.45, 9.5);
    genGlow.position.set(1.6, 1.6, 0);
    genGroup.add(genGlow);

    // -------------------------------------------------------------------------
    // 7. 西南牆：經典紅鐵殼 NUKA-COLA 自動販賣機＋補給貨箱＋生鏽油桶（互動點 tavern-bar）
    // -------------------------------------------------------------------------
    const nukaGroup = new THREE.Group();
    nukaGroup.position.set(-15.5, 0, 4.8);
    scene.add(nukaGroup);

    const nukaMat = new THREE.MeshStandardMaterial({
      map: createNukaVendingTexture(),
      roughness: 0.42,
      metalness: 0.32
    });
    loadBananaTex("textures/nuka_vending.jpg", nukaMat);
    const vending = new THREE.Mesh(
      new THREE.BoxGeometry(1.65, 3.35, 1.9),
      [nukaMat, toolRedMat, toolRedMat, toolRedMat, toolRedMat, toolRedMat]
    );
    vending.position.set(0.1, 1.68, 0);
    vending.userData = { clickType: "interactable", targetId: "tavern-bar" };
    clickableMeshes.push(vending);
    nukaGroup.add(vending);

    // 販賣機頂部圓弧復古鐵帽（取代尖角方塊！）
    const vendCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 1.9, 14, 1, false, 0, Math.PI), toolRedMat);
    vendCrown.rotation.x = Math.PI / 2;
    vendCrown.rotation.z = -Math.PI / 2;
    vendCrown.scale.set(0.55, 1, 1);
    vendCrown.position.set(0.1, 3.34, 0);
    nukaGroup.add(vendCrown);

    // 旁邊軍綠補給鐵櫃＋堆疊飲料箱＋發光量子可樂瓶
    const locker = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.7, 1.35), armorOliveMat);
    locker.position.set(-0.1, 1.35, -1.95);
    nukaGroup.add(locker);
    const crate1 = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 1.15), rustMat);
    crate1.position.set(0.25, 0.36, 1.85);
    crate1.rotation.y = 0.18;
    nukaGroup.add(crate1);
    const crate2 = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.56, 0.88), armorOliveMat);
    crate2.position.set(0.22, 0.98, 1.82);
    crate2.rotation.y = -0.24;
    nukaGroup.add(crate2);

    const nukaLight = new THREE.PointLight(0x38e8ff, 1.65, 8.5);
    nukaLight.position.set(1.65, 2.1, 0);
    nukaGroup.add(nukaLight);

    const nukaSign = createSignSprite("🥤 核子可樂販賣機補給站", "#2b1210", "#d9362e", "#ffd97d");
    nukaSign.position.set(-14.6, 4.35, 4.8);
    nukaSign.userData = { clickType: "interactable", targetId: "tavern-bar" };
    clickableMeshes.push(nukaSign);
    scene.add(nukaSign);

    // -------------------------------------------------------------------------
    // 8. 東牆中段：Banana AI 設計之 OVERSEER 三螢幕 CRT 戰情控制台（移至東牆獨立戰情區！）
    // -------------------------------------------------------------------------
    const cmdGroup = new THREE.Group();
    cmdGroup.position.set(16.6, 0, -2.2);
    cmdGroup.rotation.y = -Math.PI / 2;
    scene.add(cmdGroup);

    // 工業重型鋼鐵操作底座與鍵盤斜檯
    const deskBase = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.15, 1.35), steelDark);
    deskBase.position.set(0, 0.58, 0.15);
    deskBase.userData = { clickType: "interactable", targetId: "board-guild" };
    clickableMeshes.push(deskBase);
    cmdGroup.add(deskBase);
    const deskSlope = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.18, 0.78), steelMid);
    deskSlope.position.set(0, 1.24, 0.52);
    deskSlope.rotation.x = 0.22;
    cmdGroup.add(deskSlope);

    // 螢幕外機殼＋警示黃角鐵
    const crtHousing = new THREE.Mesh(new THREE.BoxGeometry(4.15, 2.48, 0.85), armorOliveMat);
    crtHousing.position.set(0, 2.42, -0.18);
    crtHousing.userData = { clickType: "interactable", targetId: "board-guild" };
    clickableMeshes.push(crtHousing);
    cmdGroup.add(crtHousing);
    [[-1.98, 3.56], [1.98, 3.56], [-1.98, 1.28], [1.98, 1.28]].forEach(([cx, cy]) => {
      const bolt = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.9), yellowMat);
      bolt.position.set(cx, cy, -0.16);
      cmdGroup.add(bolt);
    });

    // 載入 Banana 生成之復古三螢幕 CRT 終端機貼圖 (textures/overseer_terminal.jpg)
    const overseerMat = new THREE.MeshStandardMaterial({
      map: createFallbackOverseerTexture(),
      roughness: 0.42,
      metalness: 0.18
    });
    texLoader.load("textures/overseer_terminal.jpg", loadedTex => {
      loadedTex.colorSpace = THREE.SRGBColorSpace;
      overseerMat.map = loadedTex;
      overseerMat.needsUpdate = true;
    });
    const crtFace = new THREE.Mesh(new THREE.PlaneGeometry(3.78, 2.12), overseerMat);
    crtFace.position.set(0, 2.42, 0.27);
    crtFace.userData = { clickType: "interactable", targetId: "board-guild" };
    clickableMeshes.push(crtFace);
    cmdGroup.add(crtFace);

    // 頂部工業護罩與螢光綠 CRT 氣氛光
    const crtHood = new THREE.Mesh(new THREE.BoxGeometry(4.35, 0.18, 1.1), rustMat);
    crtHood.position.set(0, 3.72, 0.05);
    crtHood.rotation.x = 0.15;
    cmdGroup.add(crtHood);

    const crtLight = new THREE.PointLight(0x52ff96, 1.6, 8.5);
    crtLight.position.set(0, 2.4, 1.65);
    cmdGroup.add(crtLight);

    const boardSign = createSignSprite("🖥️ OVERSEER 任務終端機", "#102116", "#3dff85", "#52ff96");
    boardSign.position.set(15.6, 4.6, -2.2);
    boardSign.userData = { clickType: "interactable", targetId: "board-guild" };
    clickableMeshes.push(boardSign);
    scene.add(boardSign);

    // -------------------------------------------------------------------------
    // 9. 東南角：荒土無線電中繼天線塔（互動點 portal-future）
    // -------------------------------------------------------------------------
    const radioGroup = new THREE.Group();
    radioGroup.position.set(15.6, 0, 6.8);
    scene.add(radioGroup);

    const rBase = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.35, 2.2), steelDark);
    rBase.position.y = 0.68;
    rBase.userData = { clickType: "interactable", targetId: "portal-future" };
    clickableMeshes.push(rBase);
    radioGroup.add(rBase);

    const rMast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.24, 4.2, 8), rustMat);
    rMast.position.y = 3.2;
    radioGroup.add(rMast);

    radarDish = new THREE.Group();
    radarDish.position.set(0, 4.5, 0);
    const dishCone = new THREE.Mesh(new THREE.ConeGeometry(1.15, 0.55, 14, 1, true), steelMid);
    dishCone.rotation.z = Math.PI / 2.6;
    radarDish.add(dishCone);
    const dishTip = new THREE.Mesh(new THREE.SphereGeometry(0.15, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38e8ff }));
    dishTip.position.set(-0.55, 0.25, 0);
    radarDish.add(dishTip);
    radioGroup.add(radarDish);

    const rBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: 0x38e8ff }));
    rBeacon.position.set(0, 5.4, 0);
    radioGroup.add(rBeacon);
    beaconMeshes.push(rBeacon);

    radioRing = new THREE.Mesh(
      new THREE.RingGeometry(1.0, 1.46, 26),
      new THREE.MeshBasicMaterial({ color: 0x38e8ff, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    radioRing.rotation.x = -Math.PI / 2;
    radioRing.position.set(13.2, 0.03, 6.0);
    radioRing.userData = { clickType: "interactable", targetId: "portal-future" };
    clickableMeshes.push(radioRing);
    scene.add(radioRing);

    const radioLight = new THREE.PointLight(0x38e8ff, 1.6, 10);
    radioLight.position.set(14.5, 2.5, 6.2);
    scene.add(radioLight);

    const futureSign = createSignSprite("📡 未來荒土探索中繼站", "#0f1e29", "#38e8ff", "#c7f2ff");
    futureSign.position.set(14.8, 5.95, 6.4);
    futureSign.userData = { clickType: "interactable", targetId: "portal-future" };
    clickableMeshes.push(futureSign);
    scene.add(futureSign);

    // -------------------------------------------------------------------------
    // 10. 偏南中央：單座工業鋼架「北投 × 兒樂 戰術全息製圖島」（無左右對稱餐桌！）
    // -------------------------------------------------------------------------
    const mapGroup = new THREE.Group();
    mapGroup.position.set(-2.0, 0, 5.4);
    scene.add(mapGroup);

    const mapTopMat = new THREE.MeshStandardMaterial({
      map: createTacticalMapTexture(),
      roughness: 0.42,
      metalness: 0.18
    });
    loadBananaTex("textures/tactical_map.jpg", mapTopMat);
    const mapTop = new THREE.Mesh(
      new THREE.BoxGeometry(4.9, 0.2, 2.65),
      [steelDark, steelDark, mapTopMat, steelDark, steelDark, steelDark]
    );
    mapTop.position.y = 0.94;
    mapTop.userData = { clickType: "interactable", targetId: "map-table" };
    clickableMeshes.push(mapTop);
    mapGroup.add(mapTop);

    // 工業工字鋼桌腳與下層零件托盤
    [[-2.05, -0.86], [2.05, -0.86], [-2.05, 0.86], [2.05, 0.86]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.9, 0.22), steelDark);
      leg.position.set(lx, 0.45, lz);
      mapGroup.add(leg);
      const pad = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.32), yellowMat);
      pad.position.set(lx, 0.05, lz);
      mapGroup.add(pad);
    });
    const underTray = new THREE.Mesh(new THREE.BoxGeometry(4.1, 0.08, 1.75), rustMat);
    underTray.position.y = 0.28;
    mapGroup.add(underTray);

    // 3 個發光 Pip-Boy 任務據點信標＋蓋格輻射偵測儀＋軍綠彈藥箱
    [[-1.3, -0.22, 0x3dff85], [0.0, 0.04, 0xffcc00], [1.2, 0.28, 0x38e8ff]].forEach(([px, pz, col]) => {
      const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 0.3, 6), steelDark);
      pin.position.set(px, 1.18, pz);
      mapGroup.add(pin);
      const head = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), new THREE.MeshBasicMaterial({ color: col }));
      head.position.set(px, 1.38, pz);
      mapGroup.add(head);
    });
    const geiger = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 0.25), yellowMat);
    geiger.position.set(-1.72, 1.12, 0.54);
    geiger.rotation.y = -0.2;
    mapGroup.add(geiger);
    const ammoBox = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 0.36), armorOliveMat);
    ammoBox.position.set(1.68, 1.18, -0.42);
    ammoBox.rotation.y = 0.22;
    mapGroup.add(ammoBox);

    const mapSign = createSignSprite("🗺️ 北投×兒樂 戰術製圖島", "#102116", "#3dff85", "#52ff96");
    mapSign.position.set(-2.0, 2.55, 5.4);
    mapSign.userData = { clickType: "interactable", targetId: "map-table" };
    clickableMeshes.push(mapSign);
    scene.add(mapSign);

    // -------------------------------------------------------------------------
    // 11. 非對稱車間工作道具群（取代四根酒館立柱與左右對稱餐桌！）
    // -------------------------------------------------------------------------
    // (A) 東南中段：紅色滾輪機械工具車＋千斤頂＋輪胎疊堆＋生鏽輻射油桶
    const mechCluster = new THREE.Group();
    mechCluster.position.set(6.9, 0, 3.5);
    scene.add(mechCluster);

    const rollCabGroup = new THREE.Group();
    rollCabGroup.position.set(-0.35, 0, -0.25);
    rollCabGroup.rotation.y = -0.18;
    mechCluster.add(rollCabGroup);

    // 經典紅色五層滾輪工具櫃（正面套用 Banana AI textures/red_toolchest.jpg＋四角工業萬向輪＋側邊鋼管推手＋黑橡膠防滑墊！）
    const rollCab = new THREE.Mesh(
      new THREE.BoxGeometry(1.75, 1.32, 0.92),
      [toolRedMat, toolRedMat, toolRedMat, toolRedMat, redChestFrontMat, toolRedMat]
    );
    rollCab.position.y = 0.84;
    rollCabGroup.add(rollCab);
    const rollTopMat = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.04, 0.84), tireMat);
    rollTopMat.position.y = 1.52;
    rollCabGroup.add(rollTopMat);
    const pushBar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.72, 8), steelMid);
    pushBar.rotation.x = Math.PI / 2;
    pushBar.position.set(-0.98, 1.38, 0);
    rollCabGroup.add(pushBar);
    [[-0.72, -0.34], [0.72, -0.34], [-0.72, 0.34], [0.72, 0.34]].forEach(([cx, cz]) => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 10), tireMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(cx, 0.11, cz);
      rollCabGroup.add(wheel);
    });
    // 滾輪車上方放置扳手與發光量子可樂
    const wBar = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.05, 0.1), armorSteelMat);
    wBar.position.set(-0.22, 1.56, 0.05);
    wBar.rotation.y = 0.38;
    rollCabGroup.add(wBar);
    const qBottle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.07, 0.08, 0.26, 8),
      new THREE.MeshStandardMaterial({ color: 0x38e8ff, emissive: 0x0b6b88, roughness: 0.25 })
    );
    qBottle.position.set(0.38, 1.66, -0.1);
    rollCabGroup.add(qBottle);

    // 兩條堆疊的黑色廢土橡膠大輪胎
    [0.2, 0.56].forEach((ty, i) => {
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.18, 8, 16), tireMat);
      tire.rotation.x = Math.PI / 2;
      tire.position.set(0.95 + i * 0.06, ty, 0.35);
      mechCluster.add(tire);
    });
    // 一座生鏽黃黑油桶
    const mBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.45, 1.15, 12), barrelMat);
    mBarrel.position.set(1.02, 0.58, -0.68);
    mechCluster.add(mBarrel);

    // (B) 西中走道旁：移動式高壓氣瓶焊接推車（紅乙炔瓶＋綠氧氣瓶＋鋼架手推車）
    const weldCart = new THREE.Group();
    weldCart.position.set(-8.7, 0, -0.8);
    weldCart.rotation.y = 0.38;
    scene.add(weldCart);

    const cartPlate = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.12, 0.92), steelDark);
    cartPlate.position.y = 0.24;
    weldCart.add(cartPlate);
    const cartBack = new THREE.Mesh(new THREE.BoxGeometry(1.28, 1.55, 0.12), rustMat);
    cartBack.position.set(0, 1.0, -0.38);
    weldCart.add(cartBack);
    [-0.58, 0.58].forEach(wx => {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 12), tireMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(wx, 0.24, -0.32);
      weldCart.add(wheel);
    });
    [[-0.32, toolRedMat, 1.65], [0.32, gasGreenMat, 1.45]].forEach(([gx, gMat, gh]) => {
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, gh, 10), gMat);
      cyl.position.set(gx, 0.3 + gh / 2, 0.02);
      weldCart.add(cyl);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 6), gMat);
      dome.position.set(gx, 0.3 + gh, 0.02);
      weldCart.add(dome);
      const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.2, 6), yellowMat);
      valve.position.set(gx, 0.3 + gh + 0.22, 0.02);
      weldCart.add(valve);
    });

    // -------------------------------------------------------------------------
    // 12. 點地板目標光環與紅火箭車庫暖塵霧燈光
    // -------------------------------------------------------------------------
    targetMarker = new THREE.Mesh(
      new THREE.RingGeometry(0.3, 0.48, 18),
      new THREE.MeshBasicMaterial({ color: 0xffe066, transparent: true, opacity: 0.9, side: THREE.DoubleSide })
    );
    targetMarker.rotation.x = -Math.PI / 2;
    targetMarker.position.set(0, 0.04, 0);
    targetMarker.visible = false;
    scene.add(targetMarker);

    scene.add(new THREE.AmbientLight(0xcbbba0, 0.92));
    const dirLight = new THREE.DirectionalLight(0xffdca8, 0.72);
    dirLight.position.set(4, 18, 12);
    scene.add(dirLight);
  }

  // ===========================================================================
  // 建立小隊 4 方向像素精靈角色（含頭頂 😊 微笑氣泡）
  // ===========================================================================
  function buildActors(members) {
    const loader = new THREE.TextureLoader();
    const smileTex = getSmileBubbleTexture();

    members.forEach((m, idx) => {
      const group = new THREE.Group();
      const spot = DEFAULT_SPOTS[m.id] || { x: (idx - 1) * 3.8, z: -1.5, dir: "down" };

      const shadow = new THREE.Mesh(
        new THREE.CircleGeometry(0.5, 16),
        new THREE.MeshBasicMaterial({ color: 0x18130d, transparent: true, opacity: 0.42 })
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
      const nameTex = createNameTagSprite(m.name, online, m.id === currentPlayerId);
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
      hint.textContent = "🕹️ 拖曳滑動巡邏機庫 ｜ 點設備互動 ｜ 點隊友微笑 😊";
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

    if (paSpotlight) {
      paSpotlight.intensity = 2.65 + Math.sin(elapsed * 6.5) * 0.22 + Math.cos(elapsed * 13.0) * 0.1;
    }
    holoParticles.forEach(p => {
      const u = p.userData;
      p.position.y = 0.5 + ((elapsed * u.speed + u.phase) % 1.25);
      p.position.x = u.baseX + Math.sin(elapsed * 4 + u.phase) * 0.1;
      const s = 1 - ((p.position.y - 0.5) / 1.35);
      p.scale.setScalar(Math.max(0.25, s));
    });
    workLights.forEach((ll, i) => {
      ll.intensity = 1.32 + Math.sin(elapsed * 2.8 + i * 1.5) * 0.1;
    });
    beaconMeshes.forEach((b, i) => {
      const pulse = 0.85 + Math.sin(elapsed * 5 + i * 2) * 0.25;
      b.scale.setScalar(pulse);
    });
    if (radarDish) radarDish.rotation.y = Math.sin(elapsed * 0.8) * 0.9 - 0.6;
    if (vaultRing) vaultRing.rotation.z = elapsed * 0.7;
    if (radioRing) radioRing.rotation.z = -elapsed * 0.6;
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

      const camTargetX = player.x * (camZoomClose ? 0.85 : 0.72);
      const camTargetY = camZoomClose ? 7.2 : 11.4;
      const camTargetZ = player.z * (camZoomClose ? 0.85 : 0.72) + (camZoomClose ? 7.8 : 12.6);
      camera.position.x += (camTargetX - camera.position.x) * Math.min(1, dt * 5);
      camera.position.y += (camTargetY - camera.position.y) * Math.min(1, dt * 5);
      camera.position.z += (camTargetZ - camera.position.z) * Math.min(1, dt * 5);
      camera.lookAt(player.x * 0.82, camZoomClose ? 1.45 : 1.0, player.z * 0.82 - 1.0);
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

      buildGarageEnvironment();
      buildActors(members);
      bindInputs(renderer.domElement);

      window.addEventListener("resize", handleResize);
      initialized = true;
      lastFrameTime = performance.now();
      tick(lastFrameTime);
      setTimeout(() => {
        const veil = document.getElementById("tavern-loading-veil");
        if (veil) veil.classList.add("hidden");
      }, 320);
    },

    resize() {
      setTimeout(handleResize, 40);
      setTimeout(handleResize, 240);
    },

    toggleCameraZoom() {
      camZoomClose = !camZoomClose;
      return camZoomClose;
    },

    waveCurrentPlayer() {
      if (!initialized) return;
      triggerSmileOnActor(currentPlayerId);
      const p = actorMap[currentPlayerId];
      if (p) {
        Object.values(actorMap).forEach(other => {
          if (other.member.id !== currentPlayerId && Math.hypot(p.x - other.x, p.z - other.z) < 6.0) {
            triggerSmileOnActor(other.member.id);
          }
        });
      }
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
          actor.nameSprite.material.map = createNameTagSprite(m.name, online, isCurrent);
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
