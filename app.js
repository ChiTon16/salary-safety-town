// =========================================================
// SALARY SAFETY TOWN (2006 STYLE) — PERSONAL FINANCE ENGINE
// =========================================================

(function () {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const STORAGE_KEY = 'salary_safety_town_v1';

  // Town Buildings Blueprint
  const BUILDINGS = [
    {
      id: 'salary_bank',
      name: 'Ngân hàng Lương',
      shortName: 'Salary Bank',
      group: 'NGUỒN THU',
      subtitle: 'Trung tâm phân bổ lương tháng cho toàn thị trấn',
      x: 775,
      y: 445,
      color: '#2B8FD9',
      isBank: true
    },
    {
      id: 'housing',
      name: 'Nhà ở & Hóa đơn',
      shortName: 'Housing',
      group: 'THIẾT YẾU',
      subtitle: 'Tiền thuê nhà, điện, nước, internet, phí quản lý',
      x: 350,
      y: 350,
      color: '#3B82F6',
      defaultPct: 28
    },
    {
      id: 'food',
      name: 'Ăn uống & Siêu thị',
      shortName: 'Food Market',
      group: 'THIẾT YẾU',
      subtitle: 'Đi chợ, cơm trưa, siêu thị & nhu yếu phẩm',
      x: 645,
      y: 245,
      color: '#F59E0B',
      defaultPct: 20
    },
    {
      id: 'transport',
      name: 'Di chuyển & Xăng xe',
      shortName: 'Transit Hub',
      group: 'THIẾT YẾU',
      subtitle: 'Xăng xe, gửi xe, bảo dưỡng, Grab / đi lại',
      x: 1030,
      y: 270,
      color: '#0EA5E9',
      defaultPct: 7
    },
    {
      id: 'lifestyle',
      name: 'Vui chơi & Mua sắm',
      shortName: 'Fun Plaza',
      group: 'LINH HOẠT',
      subtitle: 'Cà phê, xem phim, quần áo, du lịch, sở thích',
      x: 1185,
      y: 495,
      color: '#EC4899',
      defaultPct: 15
    },
    {
      id: 'emergency',
      name: 'Y tế & Dự phòng',
      shortName: 'Safety Clinic',
      group: 'AN TOÀN',
      subtitle: 'Khám bệnh, thuốc men, bảo hiểm & việc đột xuất',
      x: 325,
      y: 590,
      color: '#10B981',
      defaultPct: 5
    },
    {
      id: 'savings',
      name: 'Két Sắt Tiết Kiệm',
      shortName: 'Savings Vault',
      group: 'MỤC TIÊU',
      subtitle: 'Tiền cất giữ, gửi tiết kiệm & tích lũy tương lai',
      x: 845,
      y: 660,
      color: '#FDB813',
      isSavings: true,
      defaultPct: 25
    }
  ];

  const BUILDING_MAP = new Map(BUILDINGS.map((b) => [b.id, b]));
  const BUDGET_CATEGORIES = BUILDINGS.filter((b) => !b.isBank);

  const PRESETS = {
    balanced: { savePct: 20, pcts: { housing: 28, food: 18, transport: 6, lifestyle: 23, emergency: 5, savings: 20 } },
    saver:    { savePct: 30, pcts: { housing: 25, food: 18, transport: 7, lifestyle: 15, emergency: 5, savings: 30 } },
    fire:     { savePct: 45, pcts: { housing: 22, food: 14, transport: 5, lifestyle: 10, emergency: 4, savings: 45 } }
  };

  // Format VND
  function fmtVND(num) {
    const n = Math.round(Number(num) || 0);
    return n.toLocaleString('vi-VN') + ' ₫';
  }
  function fmtShort(num) {
    const n = Math.round(Number(num) || 0);
    const sign = n < 0 ? '-' : '';
    const abs = Math.abs(n);
    if (abs >= 1000000) {
      const tr = Math.floor(abs / 1000000);
      const remK = Math.round((abs % 1000000) / 1000);
      if (remK === 1000) return `${sign}${tr + 1}tr`;
      if (remK === 0) return `${sign}${tr}tr`;
      return `${sign}${tr}tr${String(remK).padStart(3, '0')}`;
    }
    if (abs >= 1000) return `${sign}${Math.round(abs / 1000)}k`;
    return `${sign}${abs}`;
  }

  function updateNumberPreview(inputId, previewId) {
    const inp = document.getElementById(inputId);
    const prev = document.getElementById(previewId);
    if (!inp || !prev) return;
    const val = Number(inp.value);
    if (!val || val <= 0) {
      prev.textContent = '';
      return;
    }
    prev.textContent = `= ${fmtVND(val)} (${fmtShort(val)})`;
  }

  function getCurrentMonthKey() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    return `${y}-${m}`;
  }

  function createSampleMonth(monthKey) {
    const salary = 20000000;
    const budgets = {};
    BUDGET_CATEGORIES.forEach((c) => {
      budgets[c.id] = Math.round((salary * c.defaultPct) / 100);
    });
    return {
      salary,
      saveTargetPct: 25,
      budgets,
      transactions: [
        { id: 't1', category: 'housing', amount: 4500000, note: 'Tiền thuê nhà + dịch vụ', date: `${monthKey}-01` },
        { id: 't2', category: 'housing', amount: 650000, note: 'Tiền điện, nước, internet', date: `${monthKey}-02` },
        { id: 't3', category: 'food', amount: 850000, note: 'Đi siêu thị tuần 1', date: `${monthKey}-02` },
        { id: 't4', category: 'food', amount: 120000, note: 'Cơm trưa & nước ép', date: `${monthKey}-02` },
        { id: 't5', category: 'transport', amount: 220000, note: 'Đổ xăng + gửi xe tháng', date: `${monthKey}-01` },
        { id: 't6', category: 'lifestyle', amount: 350000, note: 'Cà phê cuối tuần & xem phim', date: `${monthKey}-02` },
        { id: 't7', category: 'savings', amount: 3000000, note: 'Chuyển quỹ tiết kiệm đầu tháng', date: `${monthKey}-01` }
      ]
    };
  }

  function loadStore() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && parsed.months) return parsed;
      }
    } catch (_) {}
    const mk = getCurrentMonthKey();
    return { months: { [mk]: createSampleMonth(mk) } };
  }

  function saveStore(skipCloud = false) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
    } catch (_) {}
    if (!skipCloud && window.CloudSync && typeof window.CloudSync.schedulePush === 'function') {
      window.CloudSync.schedulePush();
    }
  }

  let store = loadStore();

  // App UI State
  const ui = {
    monthKey: getCurrentMonthKey(),
    selectedId: null,
    soundOn: true,
    trafficOn: true,
    camX: 0,
    camY: 0,
    scale: 1,
    targetCamX: 0,
    targetCamY: 0,
    targetScale: 1,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragOriginCamX: 0,
    dragOriginCamY: 0
  };

  function getMonthData(mk = ui.monthKey) {
    if (!store.months[mk]) {
      // Clone budget settings from latest existing month, start with empty transactions
      const existingKeys = Object.keys(store.months).sort();
      if (existingKeys.length) {
        const prev = store.months[existingKeys[existingKeys.length - 1]];
        store.months[mk] = {
          salary: prev.salary,
          saveTargetPct: prev.saveTargetPct,
          budgets: { ...prev.budgets },
          transactions: []
        };
      } else {
        store.months[mk] = createSampleMonth(mk);
      }
      saveStore();
    }
    return store.months[mk];
  }

  // =========================================================
  // FINANCIAL CALCULATIONS
  // =========================================================
  function computeMetrics() {
    const data = getMonthData();
    const spentByCat = {};
    BUDGET_CATEGORIES.forEach((c) => (spentByCat[c.id] = 0));
    data.transactions.forEach((tx) => {
      if (spentByCat[tx.category] !== undefined) {
        spentByCat[tx.category] += Number(tx.amount) || 0;
      }
    });

    const totalExpenses = BUDGET_CATEGORIES
      .filter((c) => !c.isSavings)
      .reduce((acc, c) => acc + spentByCat[c.id], 0);

    const savedDeposited = spentByCat.savings || 0;
    const projectedSavings = data.salary - totalExpenses;
    const targetSavings = Math.round((data.salary * data.saveTargetPct) / 100);
    const spendableBudget = Math.max(0, data.salary - targetSavings);
    const remainingSpendable = spendableBudget - totalExpenses;

    // Remaining days in selected month
    const [yy, mm] = ui.monthKey.split('-').map(Number);
    const daysInMonth = new Date(yy, mm, 0).getDate();
    const now = new Date();
    let remainingDays = daysInMonth;
    if (now.getFullYear() === yy && now.getMonth() + 1 === mm) {
      remainingDays = Math.max(1, daysInMonth - now.getDate() + 1);
    }
    const safeDailySpend = Math.max(0, remainingSpendable / remainingDays);

    // Safety Shield Score (0-100)
    let score = 100;
    let overCount = 0;
    BUDGET_CATEGORIES.filter((c) => !c.isSavings).forEach((c) => {
      const cap = data.budgets[c.id] || 1;
      const ratio = spentByCat[c.id] / cap;
      if (ratio > 1) {
        overCount++;
        score -= Math.min(25, Math.round((ratio - 1) * 40) + 10);
      } else if (ratio > 0.85) {
        score -= 5;
      }
    });
    if (projectedSavings < targetSavings) {
      const shortfallRatio = (targetSavings - projectedSavings) / Math.max(1, targetSavings);
      score -= Math.min(40, Math.round(shortfallRatio * 45));
    }
    score = Math.max(0, Math.min(100, score));

    return {
      data,
      spentByCat,
      totalExpenses,
      savedDeposited,
      projectedSavings,
      targetSavings,
      remainingSpendable,
      remainingDays,
      safeDailySpend,
      score,
      overCount
    };
  }

  // =========================================================
  // 2006 FLASH SFX SYNTHESIZER
  // =========================================================
  let audioCtx = null;
  function playSfx(type) {
    if (!ui.soundOn) return;
    try {
      if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      const now = audioCtx.currentTime;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);

      if (type === 'hover') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(660, now);
        osc.frequency.exponentialRampToValueAtTime(900, now + 0.04);
        gain.gain.setValueAtTime(0.025, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
        osc.start(now);
        osc.stop(now + 0.05);
      } else if (type === 'click') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(1020, now + 0.075);
        gain.gain.setValueAtTime(0.055, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
        osc.start(now);
        osc.stop(now + 0.095);
      } else if (type === 'coin') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.setValueAtTime(1320, now + 0.06);
        gain.gain.setValueAtTime(0.065, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.start(now);
        osc.stop(now + 0.19);
      } else if (type === 'close') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(460, now);
        osc.frequency.exponentialRampToValueAtTime(260, now + 0.07);
        gain.gain.setValueAtTime(0.04, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.085);
      }
    } catch (_) {}
  }

  // =========================================================
  // DOM & SVG HELPERS
  // =========================================================
  const viewport = document.getElementById('world-viewport');
  const worldTransform = document.getElementById('world-transform');
  const layerTerrain = document.getElementById('layer-terrain');
  const layerRoads = document.getElementById('layer-roads');
  const layerHighlights = document.getElementById('layer-flow-highlights');
  const layerPropsBack = document.getElementById('layer-props-back');
  const layerVehicles = document.getElementById('layer-vehicles');
  const layerBuildings = document.getElementById('layer-buildings');
  const layerPropsFront = document.getElementById('layer-props-front');
  const hoverBubble = document.getElementById('hover-bubble');
  const inspectorPanel = document.getElementById('inspector-panel');

  function el(tag, attrs = {}, parent = null) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
    if (parent) parent.appendChild(node);
    return node;
  }

  // =========================================================
  // RENDER TERRAIN, ROADS & TREES
  // =========================================================
  function renderTerrain() {
    el('ellipse', { cx: 800, cy: 525, rx: 710, ry: 385, fill: 'rgba(60, 148, 200, 0.22)' }, layerTerrain);
    el('path', { d: 'M 140 500 L 790 145 L 1465 495 L 810 865 Z', fill: '#7D9E58', transform: 'translate(0, 26)' }, layerTerrain);
    el('path', { d: 'M 140 500 L 810 865 L 810 891 L 140 526 Z', fill: '#7C6952' }, layerTerrain);
    el('path', { d: 'M 810 865 L 1465 495 L 1465 521 L 810 891 Z', fill: '#5F4F3D' }, layerTerrain);
    el('path', { d: 'M 140 500 L 790 145 L 1465 495 L 810 865 Z', fill: 'url(#meadowGrad)', stroke: '#E2F6C8', 'stroke-width': 3 }, layerTerrain);
    el('path', { d: 'M 140 500 L 790 145 L 1465 495 L 810 865 Z', fill: 'url(#isoGrid)' }, layerTerrain);

    // Park Pond
    el('ellipse', { cx: 550, cy: 505, rx: 68, ry: 35, fill: '#DDF2C8' }, layerTerrain);
    el('ellipse', { cx: 550, cy: 505, rx: 58, ry: 28, fill: 'url(#waterGrad)', stroke: '#B7E7FC', 'stroke-width': 2 }, layerTerrain);
    el('path', { d: 'M 520 500 Q 540 494 562 500 M 540 512 Q 558 508 576 512', fill: 'none', stroke: 'rgba(255,255,255,0.68)', 'stroke-width': 2, 'stroke-linecap': 'round' }, layerTerrain);
  }

  function getRoadD(targetId) {
    const bank = BUILDING_MAP.get('salary_bank');
    const b = BUILDING_MAP.get(targetId);
    const mx = (bank.x + b.x) / 2;
    const my = (bank.y + b.y) / 2;
    const dx = b.x - bank.x;
    const dy = b.y - bank.y;
    const nx = -dy * 0.08;
    const ny = dx * 0.08;
    return `M ${bank.x} ${bank.y + 18} Q ${mx + nx} ${my + ny + 18} ${b.x} ${b.y + 18}`;
  }

  function renderRoads() {
    BUDGET_CATEGORIES.forEach((cat) => {
      const d = getRoadD(cat.id);
      const isSav = !!cat.isSavings;
      el('path', { d, fill: 'none', stroke: '#EFECE2', 'stroke-width': isSav ? 26 : 21, 'stroke-linecap': 'round' }, layerRoads);
      el('path', { d, fill: 'none', stroke: isSav ? '#D9C89A' : '#B9C4D0', 'stroke-width': isSav ? 18 : 14, 'stroke-linecap': 'round' }, layerRoads);
      el('path', { d, fill: 'none', stroke: isSav ? '#FFF3B0' : '#FFFFFF', 'stroke-width': 2, 'stroke-dasharray': '8 8', 'stroke-linecap': 'round' }, layerRoads);
    });
  }

  function drawIsoTree(x, y, scale, parent) {
    const g = el('g', { transform: `translate(${x}, ${y}) scale(${scale})` }, parent);
    el('ellipse', { cx: 6, cy: 4, rx: 14, ry: 7, fill: 'rgba(34, 61, 27, 0.2)' }, g);
    el('rect', { x: -3, y: -14, width: 6, height: 18, rx: 2, fill: '#8B6242' }, g);
    el('circle', { cx: -8, cy: -18, r: 11, fill: '#57A94E' }, g);
    el('circle', { cx: 8, cy: -17, r: 10, fill: '#4A9642' }, g);
    el('circle', { cx: 0, cy: -27, r: 13, fill: '#6CC25C' }, g);
    el('circle', { cx: -4, cy: -31, r: 4.5, fill: '#97DF7E', opacity: 0.75 }, g);
  }

  function renderProps() {
    [
      [230, 445, 0.95], [470, 225, 0.9], [525, 205, 0.75],
      [840, 195, 1.0], [890, 215, 0.8], [1190, 300, 0.9],
      [1290, 390, 0.85], [450, 470, 0.8], [215, 535, 0.9]
    ].forEach(([x, y, s]) => drawIsoTree(x, y, s, layerPropsBack));

    [
      [630, 755, 0.95], [690, 785, 0.8], [1060, 665, 0.9],
      [1120, 635, 0.75], [1325, 540, 0.95], [435, 725, 0.85]
    ].forEach(([x, y, s]) => drawIsoTree(x, y, s, layerPropsFront));
  }

  // =========================================================
  // ISOMETRIC ARCHITECTURAL BUILDINGS
  // =========================================================
  function drawIsoBox(parent, cx, cy, w, d, h, colors) {
    const ix = (u, v) => cx + (u - v) * 0.866;
    const iy = (u, v, z) => cy + (u + v) * 0.5 - z;

    const pTop = [
      [ix(0, 0), iy(0, 0, h)], [ix(w, 0), iy(w, 0, h)],
      [ix(w, d), iy(w, d, h)], [ix(0, d), iy(0, d, h)]
    ].map((p) => p.join(',')).join(' ');

    const pFrontLeft = [
      [ix(0, d), iy(0, d, h)], [ix(w, d), iy(w, d, h)],
      [ix(w, d), iy(w, d, 0)], [ix(0, d), iy(0, d, 0)]
    ].map((p) => p.join(',')).join(' ');

    const pFrontRight = [
      [ix(w, 0), iy(w, 0, h)], [ix(w, d), iy(w, d, h)],
      [ix(w, d), iy(w, d, 0)], [ix(w, 0), iy(w, 0, 0)]
    ].map((p) => p.join(',')).join(' ');

    el('polygon', { points: pFrontLeft, fill: colors.left, stroke: colors.stroke || '#334155', 'stroke-width': 1.2, 'stroke-linejoin': 'round' }, parent);
    el('polygon', { points: pFrontRight, fill: colors.right, stroke: colors.stroke || '#334155', 'stroke-width': 1.2, 'stroke-linejoin': 'round' }, parent);
    el('polygon', { points: pTop, fill: colors.top, stroke: colors.stroke || '#334155', 'stroke-width': 1.2, 'stroke-linejoin': 'round' }, parent);
  }

  function renderBuildingArt(g, b) {
    // Sidewalk base pad
    el('polygon', {
      points: '0,-32 74,8 0,48 -74,8',
      fill: b.isSavings ? '#FFF8DB' : '#F1EEE6',
      stroke: b.isSavings ? '#E6B84C' : '#CBD5E1',
      'stroke-width': 1.6
    }, g);

    if (b.id === 'salary_bank') {
      // Grand Classical-Modern 2006 Bank HQ with Gold Dome
      drawIsoBox(g, 0, -24, 58, 52, 52, { top: '#E0F2FE', left: '#FFFFFF', right: '#CBE4F9', stroke: '#3B6A94' });
      // Pillars on front-left
      for (let i = 0; i < 3; i++) {
        el('rect', { x: -34 + i * 13, y: -14 + i * 7, width: 5, height: 28, fill: '#E2E8F0', stroke: '#64748B', 'stroke-width': 0.8 }, g);
      }
      // Gold dome roof
      el('ellipse', { cx: 0, cy: -54, rx: 28, ry: 14, fill: '#FDB813', stroke: '#9C6500', 'stroke-width': 1.4 }, g);
      el('path', { d: 'M -26 -54 A 26 24 0 0 1 26 -54 Z', fill: '#FFE66D', stroke: '#9C6500', 'stroke-width': 1.4 }, g);
      const t = el('text', { x: 0, y: -59, 'text-anchor': 'middle', 'font-size': 13, 'font-weight': 900, fill: '#2B1D00' }, g);
      t.textContent = '₫';
    } else if (b.id === 'housing') {
      // Cozy Residential Apartment
      drawIsoBox(g, 0, -24, 52, 46, 54, { top: '#DBEAFE', left: '#FFFFFF', right: '#BFDBFE', stroke: '#3B6A94' });
      drawIsoBox(g, 0, -78, 42, 36, 10, { top: '#60A5FA', left: '#3B82F6', right: '#2563EB', stroke: '#1D4ED8' });
      for (let r = 0; r < 3; r++) {
        const yy = -36 + r * 14;
        el('polygon', { points: `-32,${yy} -8,${yy + 13} -8,${yy + 20} -32,${yy + 7}`, fill: '#93C5FD' }, g);
        el('polygon', { points: `8,${yy + 13} 34,${yy - 1} 34,${yy + 6} 8,${yy + 20}`, fill: '#60A5FA' }, g);
      }
    } else if (b.id === 'food') {
      // Charming 2006 Vector Market with Striped Awning
      drawIsoBox(g, 0, -22, 54, 46, 38, { top: '#FEF3C7', left: '#FFFBEB', right: '#FDE68A', stroke: '#B45309' });
      // Red/White striped awning
      el('polygon', { points: '-42,-4 -4,17 -12,26 -50,5', fill: '#EF4444', stroke: '#991B1B', 'stroke-width': 1.1 }, g);
      el('polygon', { points: '-33,1 -24,6 -32,15 -41,10', fill: '#FFFFFF' }, g);
      el('polygon', { points: '-16,10 -7,15 -15,24 -24,19', fill: '#FFFFFF' }, g);
      // Roof sign
      drawIsoBox(g, -4, -60, 26, 14, 12, { top: '#FCD34D', left: '#F59E0B', right: '#D97706', stroke: '#92400E' });
    } else if (b.id === 'transport') {
      // Modern Transit / Fuel Station Canopy
      drawIsoBox(g, 4, -22, 42, 36, 32, { top: '#E0F2FE', left: '#F8FAFC', right: '#BAE6FD', stroke: '#0369A1' });
      // Extended canopy roof
      drawIsoBox(g, -16, -48, 56, 44, 8, { top: '#38BDF8', left: '#0EA5E9', right: '#0284C7', stroke: '#075985' });
      el('line', { x1: -28, y1: -10, x2: -28, y2: 14, stroke: '#475569', 'stroke-width': 3 }, g);
    } else if (b.id === 'lifestyle') {
      // Colorful Fun Plaza / Cinema
      drawIsoBox(g, 0, -24, 56, 46, 46, { top: '#FCE7F3', left: '#FFFFFF', right: '#FBCFE8', stroke: '#9D174D' });
      drawIsoBox(g, 0, -70, 34, 28, 12, { top: '#F472B6', left: '#EC4899', right: '#DB2777', stroke: '#9D174D' });
      // Marquee glow strip
      el('polygon', { points: '-38,-14 -4,5 -4,14 -38,-5', fill: '#FDB813', stroke: '#B45309', 'stroke-width': 1 }, g);
    } else if (b.id === 'emergency') {
      // Safety Clinic / Emergency Shield Station
      drawIsoBox(g, 0, -22, 50, 46, 40, { top: '#D1FAE5', left: '#FFFFFF', right: '#A7F3D0', stroke: '#047857' });
      el('circle', { cx: -18, cy: 2, r: 9.5, fill: '#10B981', stroke: '#065F46', 'stroke-width': 1.2 }, g);
      el('path', { d: 'M -22 2 L -14 2 M -18 -2 L -18 6', stroke: '#FFFFFF', 'stroke-width': 2.5, 'stroke-linecap': 'round' }, g);
    } else if (b.id === 'savings') {
      // Signature Symantec-style Gold Savings Vault!
      drawIsoBox(g, 0, -26, 58, 52, 54, { top: '#FEF08A', left: '#FFFBEB', right: '#FDE047', stroke: '#9C6500' });
      // Vault circular steel door
      el('ellipse', { cx: -20, cy: 4, rx: 12, ry: 15, fill: '#CBD5E1', stroke: '#334155', 'stroke-width': 2 }, g);
      el('circle', { cx: -20, cy: 4, r: 4.5, fill: '#FDB813', stroke: '#9C6500', 'stroke-width': 1.3 }, g);
      // Giant Golden Shield Emblem on Roof
      el('path', {
        d: 'M 0 -92 L 18 -84 V -70 C 18 -58 10 -50 0 -46 C -10 -50 -18 -58 -18 -70 V -84 Z',
        fill: '#FDB813', stroke: '#9C6500', 'stroke-width': 2
      }, g);
      el('path', {
        d: 'M -7 -71 L -1 -65 L 9 -76',
        fill: 'none', stroke: '#1E293B', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round'
      }, g);
    }
  }

  function renderBuildings() {
    layerBuildings.innerHTML = '';
    const metrics = computeMetrics();
    const sorted = [...BUILDINGS].sort((a, b) => a.y - b.y);

    sorted.forEach((b) => {
      const g = el('g', {
        class: 'iso-building',
        'data-id': b.id,
        transform: `translate(${b.x}, ${b.y})`,
        filter: 'url(#softShadow)'
      }, layerBuildings);

      const inner = el('g', { class: 'iso-building-inner' }, g);
      renderBuildingArt(inner, b);

      // Compute live status for tag & beacon
      let spent = 0;
      let cap = 0;
      let pct = 0;
      let isOver = false;
      let barColor = '#28A75E';

      if (b.isBank) {
        spent = metrics.data.salary;
        cap = metrics.data.salary;
        pct = 100;
        barColor = '#2B8FD9';
      } else if (b.isSavings) {
        spent = metrics.savedDeposited;
        cap = metrics.targetSavings || 1;
        pct = Math.min(100, Math.round((spent / cap) * 100));
        barColor = '#FDB813';
      } else {
        spent = metrics.spentByCat[b.id] || 0;
        cap = metrics.data.budgets[b.id] || 1;
        pct = Math.round((spent / cap) * 100);
        isOver = spent > cap;
        barColor = isOver ? '#E84C3D' : pct >= 80 ? '#F59E0B' : '#28A75E';
      }

      if (isOver) {
        g.classList.add('over-budget');
        // Pulsing red alert beacon on roof
        el('circle', { cx: 0, cy: -66, r: 11, fill: 'none', stroke: '#E84C3D', 'stroke-width': 3, class: 'beacon-ring' }, inner);
        el('circle', { cx: 0, cy: -66, r: 6.5, fill: '#E84C3D', stroke: '#FFFFFF', 'stroke-width': 1.5 }, inner);
      }

      if (ui.selectedId === b.id) g.classList.add('selected');

      // Floating 2006 Live Budget Tag above building
      const tagY = b.id === 'savings' || b.id === 'salary_bank' ? -118 : -98;
      const tagG = el('g', { transform: `translate(0, ${tagY})` }, inner);
      el('rect', { x: -72, y: -22, width: 144, height: 42, rx: 10, class: 'bldg-tag-bg' }, tagG);

      const tTitle = el('text', { x: -62, y: -7, class: 'bldg-tag-title' }, tagG);
      tTitle.textContent = b.name;

      const tSub = el('text', { x: -62, y: 7, class: 'bldg-tag-sub' }, tagG);
      tSub.textContent = b.isBank
        ? `Lương: ${fmtShort(metrics.data.salary)}`
        : `${fmtShort(spent)} / ${fmtShort(cap)} (${pct}%)`;

      // Mini progress bar inside tag
      el('rect', { x: -62, y: 11, width: 124, height: 5, rx: 2.5, fill: '#DDE7F0' }, tagG);
      el('rect', { x: -62, y: 11, width: Math.min(124, Math.max(4, (Math.min(pct, 100) / 100) * 124)), height: 5, rx: 2.5, fill: barColor }, tagG);

      // Events
      g.addEventListener('mouseenter', (evt) => {
        playSfx('hover');
        showHoverBubble(b, evt, { spent, cap, pct, isOver, barColor });
      });
      g.addEventListener('mousemove', positionHoverBubble);
      g.addEventListener('mouseleave', () => hoverBubble.classList.add('hidden'));
      g.addEventListener('click', (evt) => {
        evt.stopPropagation();
        playSfx('click');
        selectBuilding(b.id, true);
      });
    });
  }

  // =========================================================
  // ANIMATED MONEY-DELIVERY VANS
  // =========================================================
  const vehicles = [];
  function initVehicles() {
    BUDGET_CATEGORIES.forEach((cat, idx) => {
      const pathEl = el('path', { d: getRoadD(cat.id), fill: 'none', stroke: 'none' }, layerVehicles);
      const totalLen = pathEl.getTotalLength();
      const vanGroup = el('g', { class: 'money-van' }, layerVehicles);
      const vanColor = cat.isSavings ? '#FDB813' : cat.color;
      el('ellipse', { cx: 0, cy: 3, rx: 9, ry: 4.5, fill: 'rgba(20,40,20,0.26)' }, vanGroup);
      el('rect', { x: -7, y: -6, width: 14, height: 8, rx: 3, fill: vanColor, stroke: '#1E293B', 'stroke-width': 1.2 }, vanGroup);
      el('rect', { x: -4, y: -5, width: 6, height: 3.5, rx: 1, fill: '#FFFFFF', opacity: 0.85 }, vanGroup);

      vehicles.push({
        catId: cat.id,
        pathEl,
        totalLen,
        vanGroup,
        progress: (idx * 0.17) % 1,
        speed: cat.isSavings ? 0.0024 : 0.0018
      });
    });
  }

  function highlightRoad(buildingId) {
    layerHighlights.innerHTML = '';
    if (!buildingId) return;
    if (buildingId === 'salary_bank') {
      BUDGET_CATEGORIES.forEach((c) => {
        el('path', { d: getRoadD(c.id), class: 'flow-highlight-path' }, layerHighlights);
      });
    } else {
      el('path', { d: getRoadD(buildingId), class: 'flow-highlight-path' }, layerHighlights);
    }
  }

  // =========================================================
  // HOVER BUBBLE
  // =========================================================
  function showHoverBubble(b, evt, info) {
    document.getElementById('bubble-code').textContent = b.group;
    const statusEl = document.getElementById('bubble-status');
    if (b.isBank) {
      statusEl.textContent = 'Nguồn thu chính';
      statusEl.style.color = '#1F74B8';
    } else if (b.isSavings) {
      statusEl.textContent = info.pct >= 100 ? '🎉 Đạt mục tiêu!' : `Đã cất ${info.pct}%`;
      statusEl.style.color = '#B87800';
    } else if (info.isOver) {
      statusEl.textContent = '⚠ Vượt ngân sách!';
      statusEl.style.color = '#C9302C';
    } else if (info.pct >= 80) {
      statusEl.textContent = '⚡ Cận hạn mức';
      statusEl.style.color = '#C96A09';
    } else {
      statusEl.textContent = '✅ An toàn';
      statusEl.style.color = '#197A42';
    }

    document.getElementById('bubble-title').textContent = b.name;
    document.getElementById('bubble-numbers').textContent = b.isBank
      ? `Lương tháng: ${fmtVND(info.spent)}`
      : `${fmtVND(info.spent)} / ${fmtVND(info.cap)}`;

    const fill = document.getElementById('bubble-bar-fill');
    fill.style.width = `${Math.min(100, info.pct)}%`;
    fill.style.background = info.barColor;

    hoverBubble.classList.remove('hidden');
    positionHoverBubble(evt);
  }

  function positionHoverBubble(evt) {
    let x = evt.clientX + 18;
    let y = evt.clientY - 24;
    if (x + 258 > window.innerWidth) x = evt.clientX - 264;
    if (y + 150 > window.innerHeight) y = window.innerHeight - 160;
    if (y < 84) y = 84;
    hoverBubble.style.left = `${x}px`;
    hoverBubble.style.top = `${y}px`;
  }

  // =========================================================
  // UPDATE HUD & SAFETY SHIELD METER
  // =========================================================
  function refreshAllUI() {
    const m = computeMetrics();
    const [yy, mm] = ui.monthKey.split('-');
    document.getElementById('current-month-label').textContent = `Tháng ${Number(mm)}/${yy}`;
    document.getElementById('hud-salary').textContent = fmtVND(m.data.salary);
    document.getElementById('hud-spent').textContent = fmtVND(m.totalExpenses);

    const savEl = document.getElementById('hud-savings');
    savEl.textContent = fmtVND(m.projectedSavings);
    savEl.className = m.projectedSavings >= m.targetSavings ? 'text-green' : m.projectedSavings > 0 ? 'text-orange' : 'text-red';

    // Safety Shield Meter
    const scoreBadge = document.getElementById('safety-score-badge');
    scoreBadge.textContent = `${m.score}/100`;
    scoreBadge.style.background = m.score >= 80 ? '#28A75E' : m.score >= 55 ? '#D98A00' : '#E84C3D';

    document.getElementById('meter-target-pct').textContent = `${m.data.saveTargetPct}% (${fmtVND(m.targetSavings)})`;
    const saveProgressPct = Math.max(0, Math.min(100, Math.round((m.projectedSavings / Math.max(1, m.targetSavings)) * 100)));
    const bar = document.getElementById('meter-savings-bar');
    bar.style.width = `${saveProgressPct}%`;
    bar.style.background = m.projectedSavings >= m.targetSavings
      ? 'linear-gradient(180deg, #6EE7B7 0%, #28A75E 55%, #1E8449 100%)'
      : 'linear-gradient(180deg, #FDE68A 0%, #F59E0B 55%, #D97706 100%)';

    document.getElementById('daily-safe-spend').textContent = `${fmtVND(m.safeDailySpend)} / ngày (${m.remainingDays} ngày)`;

    const adv = document.getElementById('safety-advisor-msg');
    if (m.overCount > 0) {
      adv.textContent = `⚠ Có ${m.overCount} khu vực vượt ngân sách! Click tòa nhà có đèn đỏ để kiểm tra.`;
      adv.style.color = '#B91C1C';
    } else if (m.projectedSavings >= m.targetSavings) {
      adv.textContent = `✅ Xuất sắc! Bạn đang bảo vệ tốt mục tiêu tiết kiệm ${m.data.saveTargetPct}% lương.`;
      adv.style.color = '#1D5E38';
    } else {
      adv.textContent = `⚡ Chi tiêu đang ăn nhẹ vào quỹ tiết kiệm. Giữ mức chi dưới ${fmtShort(m.safeDailySpend)}/ngày nhé!`;
      adv.style.color = '#92400E';
    }

    renderBuildings();
    if (ui.selectedId) {
      renderInspector(ui.selectedId);
      highlightRoad(ui.selectedId);
    }
  }

  // =========================================================
  // BUILDING INSPECTOR PANEL
  // =========================================================
  function selectBuilding(id, pan = true) {
    ui.selectedId = id;
    const b = BUILDING_MAP.get(id);
    if (!b) return;

    document.querySelectorAll('.iso-building').forEach((n) => {
      n.classList.toggle('selected', n.getAttribute('data-id') === id);
    });
    highlightRoad(id);
    renderInspector(id);
    inspectorPanel.classList.remove('closed');

    if (pan) focusCameraOn(b.x, b.y, Math.max(ui.targetScale, 1.08));
  }

  function closeInspector() {
    ui.selectedId = null;
    inspectorPanel.classList.add('closed');
    layerHighlights.innerHTML = '';
    document.querySelectorAll('.iso-building').forEach((n) => n.classList.remove('selected'));
    playSfx('close');
  }

  function renderInspector(id) {
    const b = BUILDING_MAP.get(id);
    const m = computeMetrics();
    document.getElementById('ins-badge').textContent = b.group;
    document.getElementById('ins-title').textContent = b.name;
    document.getElementById('ins-subtitle').textContent = b.subtitle;

    const summaryBar = document.getElementById('ins-summary-bar');
    const body = document.getElementById('ins-body');
    const addBtn = document.getElementById('btn-ins-add');

    if (b.isBank) {
      document.getElementById('ins-status-pill').textContent = `Mục tiêu tiết kiệm ${m.data.saveTargetPct}%`;
      summaryBar.innerHTML = `
        <div class="ins-kpi-grid">
          <div class="ins-kpi"><small>Lương tháng này</small><strong>${fmtVND(m.data.salary)}</strong></div>
          <div class="ins-kpi"><small>Tổng đã chi</small><strong class="text-orange">${fmtVND(m.totalExpenses)}</strong></div>
          <div class="ins-kpi"><small>Dự kiến tiết kiệm</small><strong class="text-green">${fmtVND(m.projectedSavings)}</strong></div>
          <div class="ins-kpi"><small>Đã cất vào Két</small><strong>${fmtVND(m.savedDeposited)}</strong></div>
        </div>
      `;
      body.innerHTML = `
        <div class="tx-list-title">🏦 Phân bổ ngân sách từ lương</div>
        ${BUDGET_CATEGORIES.map((c) => {
          const cap = m.data.budgets[c.id] || 0;
          const sp = m.spentByCat[c.id] || 0;
          const p = Math.round((sp / Math.max(1, cap)) * 100);
          return `
            <div class="tx-item" style="cursor:pointer" data-jump="${c.id}">
              <div>
                <div class="tx-note">${c.name}</div>
                <div class="tx-date">Ngân sách: ${fmtVND(cap)}</div>
              </div>
              <div class="tx-right">
                <span class="tx-amt" style="color:${!c.isSavings && sp > cap ? '#C9302C' : '#1E3A5F'}">${fmtShort(sp)} (${p}%)</span>
              </div>
            </div>
          `;
        }).join('')}
      `;
      body.querySelectorAll('[data-jump]').forEach((item) => {
        item.addEventListener('click', () => {
          playSfx('click');
          selectBuilding(item.dataset.jump, true);
        });
      });
      addBtn.textContent = '⚙ Chỉnh Lương & Phân bổ Ngân sách';
      addBtn.onclick = () => openSalaryModal();
      return;
    }

    const spent = m.spentByCat[id] || 0;
    const cap = m.data.budgets[id] || 1;
    const remain = cap - spent;
    const pct = Math.round((spent / cap) * 100);

    document.getElementById('ins-status-pill').textContent = b.isSavings
      ? `Đã cất ${pct}% mục tiêu`
      : spent > cap ? '⚠ Vượt hạn mức' : `Còn ${fmtShort(remain)}`;

    summaryBar.innerHTML = `
      <div class="ins-kpi-grid">
        <div class="ins-kpi"><small>${b.isSavings ? 'Đã cất vào Két' : 'Đã chi tháng này'}</small><strong>${fmtVND(spent)}</strong></div>
        <div class="ins-kpi"><small>${b.isSavings ? 'Mục tiêu tiết kiệm' : 'Ngân sách được cấp'}</small><strong>${fmtVND(cap)}</strong></div>
      </div>
      <div class="gloss-progress-track" style="margin-bottom:0">
        <div class="gloss-progress-fill" style="width:${Math.min(100, pct)}%; background:${!b.isSavings && spent > cap ? '#E84C3D' : b.isSavings ? '#FDB813' : '#28A75E'}"></div>
      </div>
    `;

    const txs = m.data.transactions
      .filter((t) => t.category === id)
      .sort((a, b2) => (b2.date || '').localeCompare(a.date || ''));

    body.innerHTML = `
      <div class="tx-list-title">🧾 Lịch sử giao dịch (${txs.length})</div>
      ${txs.length === 0 ? '<div style="color:#64748B;padding:10px 0;">Chưa có giao dịch nào trong mục này.</div>' : txs.map((t) => `
        <div class="tx-item">
          <div>
            <div class="tx-note">${escapeHtml(t.note)}</div>
            <div class="tx-date">${t.date}</div>
          </div>
          <div class="tx-right">
            <span class="tx-amt">${fmtVND(t.amount)}</span>
            <button class="tx-del" data-del="${t.id}" title="Xóa giao dịch">✕</button>
          </div>
        </div>
      `).join('')}
    `;

    body.querySelectorAll('[data-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const md = getMonthData();
        md.transactions = md.transactions.filter((t) => t.id !== btn.dataset.del);
        saveStore();
        playSfx('close');
        refreshAllUI();
      });
    });

    addBtn.textContent = b.isSavings ? '+ Nạp tiền vào Két Tiết Kiệm' : `+ Ghi chi tiêu vào ${b.shortName}`;
    addBtn.onclick = () => openExpenseModal(id);
  }

  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  // =========================================================
  // MODALS: EXPENSE, SALARY SETUP, REPORT
  // =========================================================
  function openModal(id) {
    document.getElementById(id).classList.remove('hidden');
  }
  function closeModal(id) {
    document.getElementById(id).classList.add('hidden');
  }

  function openExpenseModal(defaultCatId = 'food') {
    const sel = document.getElementById('exp-category');
    sel.innerHTML = BUDGET_CATEGORIES.map((c) => `<option value="${c.id}">${c.name} (${c.group})</option>`).join('');
    sel.value = BUDGET_CATEGORIES.some((c) => c.id === defaultCatId) ? defaultCatId : 'food';

    document.getElementById('exp-amount').value = '';
    updateNumberPreview('exp-amount', 'exp-amount-preview');
    document.getElementById('exp-note').value = '';
    const today = new Date().toISOString().slice(0, 10);
    document.getElementById('exp-date').value = today.startsWith(ui.monthKey) ? today : `${ui.monthKey}-01`;
    openModal('modal-expense');
  }

  function openSalaryModal() {
    const md = getMonthData();
    document.getElementById('inp-salary').value = md.salary;
    updateNumberPreview('inp-salary', 'salary-preview');
    document.getElementById('inp-save-pct').value = md.saveTargetPct;
    renderSalaryAllocInputs(md.salary, md.budgets);
    openModal('modal-salary');
  }

  function renderSalaryAllocInputs(salary, budgets) {
    const list = document.getElementById('budget-alloc-list');
    list.innerHTML = BUDGET_CATEGORIES.map((c) => {
      const val = budgets[c.id] || 0;
      const pct = salary > 0 ? Math.round((val / salary) * 100) : 0;
      return `
        <div class="alloc-row">
          <span>${c.name}</span>
          <input type="number" class="alloc-input" data-cat="${c.id}" value="${val}" min="0" step="1" />
          <span class="alloc-pct" id="alloc-pct-${c.id}">${fmtShort(val)} (${pct}%)</span>
        </div>
      `;
    }).join('');

    list.querySelectorAll('.alloc-input').forEach((inp) => {
      inp.addEventListener('input', updateAllocSummary);
    });
    updateAllocSummary();
  }

  function updateAllocSummary() {
    const salary = Number(document.getElementById('inp-salary').value) || 0;
    let total = 0;
    document.querySelectorAll('.alloc-input').forEach((inp) => {
      const v = Number(inp.value) || 0;
      total += v;
      const pctEl = document.getElementById(`alloc-pct-${inp.dataset.cat}`);
      if (pctEl) pctEl.textContent = salary > 0 ? `${fmtShort(v)} (${Math.round((v / salary) * 100)}%)` : '0 (0%)';
    });
    const diff = salary - total;
    const sumEl = document.getElementById('budget-alloc-summary');
    if (diff === 0) {
      sumEl.textContent = `✅ Tổng phân bổ khớp 100% lương (${fmtVND(total)})`;
      sumEl.style.color = '#197A42';
    } else if (diff > 0) {
      sumEl.textContent = `ℹ Còn dư chưa phân bổ: ${fmtVND(diff)} (sẽ tự động cộng vào dự kiến tiết kiệm)`;
      sumEl.style.color = '#1F5280';
    } else {
      sumEl.textContent = `⚠ Tổng ngân sách đang vượt lương ${fmtVND(Math.abs(diff))}!`;
      sumEl.style.color = '#C9302C';
    }
  }

  function openReportModal() {
    const m = computeMetrics();
    const content = document.getElementById('report-content');
    const actualRate = m.data.salary > 0 ? Math.round((m.projectedSavings / m.data.salary) * 100) : 0;

    content.innerHTML = `
      <div class="report-grid">
        <div class="report-card"><small>Lương tháng</small><strong>${fmtVND(m.data.salary)}</strong></div>
        <div class="report-card"><small>Tổng chi tiêu</small><strong class="text-orange">${fmtVND(m.totalExpenses)}</strong></div>
        <div class="report-card"><small>Dự kiến tiết kiệm (${actualRate}%)</small><strong class="${m.projectedSavings >= m.targetSavings ? 'text-green' : 'text-red'}">${fmtVND(m.projectedSavings)}</strong></div>
      </div>
      <div class="tx-list-title">Chi tiết từng tòa nhà</div>
      <div class="report-row" style="font-weight:800;color:#46607A;border-bottom:2px solid #C2D6E8;">
        <span>Hạng mục</span><span>Đã chi / Cất</span><span>Ngân sách</span><span style="text-align:right">Tỷ lệ</span>
      </div>
      ${BUDGET_CATEGORIES.map((c) => {
        const sp = m.spentByCat[c.id] || 0;
        const cap = m.data.budgets[c.id] || 0;
        const p = cap > 0 ? Math.round((sp / cap) * 100) : 0;
        const cls = !c.isSavings && sp > cap ? 'text-red' : c.isSavings ? 'text-green' : '';
        return `
          <div class="report-row">
            <strong>${c.name}</strong>
            <span class="${cls}">${fmtVND(sp)}</span>
            <span>${fmtVND(cap)}</span>
            <strong class="${cls}" style="text-align:right">${p}%</strong>
          </div>
        `;
      }).join('')}
    `;
    openModal('modal-report');
  }

  // =========================================================
  // CAMERA PAN / ZOOM & LOOP
  // =========================================================
  function fitTown() {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const s = Math.min((vw - 50) / 1450, (vh - 110) / 860, 1.05);
    ui.targetScale = Math.max(0.55, s);
    ui.targetCamX = (vw - 1600 * ui.targetScale) / 2;
    ui.targetCamY = (vh - 1000 * ui.targetScale) / 2 + 12;
  }

  function focusCameraOn(wx, wy, zoom = 1.08) {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    ui.targetScale = zoom;
    ui.targetCamX = vw * 0.42 - wx * zoom;
    ui.targetCamY = vh * 0.52 - wy * zoom;
  }

  function zoomBy(factor, px = window.innerWidth / 2, py = window.innerHeight / 2) {
    const oldS = ui.targetScale;
    const newS = Math.min(2.0, Math.max(0.5, oldS * factor));
    const wx = (px - ui.targetCamX) / oldS;
    const wy = (py - ui.targetCamY) / oldS;
    ui.targetScale = newS;
    ui.targetCamX = px - wx * newS;
    ui.targetCamY = py - wy * newS;
  }

  function animateLoop() {
    const lerp = ui.isDragging ? 0.45 : 0.14;
    ui.camX += (ui.targetCamX - ui.camX) * lerp;
    ui.camY += (ui.targetCamY - ui.camY) * lerp;
    ui.scale += (ui.targetScale - ui.scale) * lerp;

    worldTransform.style.transform = `translate3d(${ui.camX.toFixed(1)}px, ${ui.camY.toFixed(1)}px, 0) scale(${ui.scale.toFixed(4)})`;

    if (ui.trafficOn) {
      vehicles.forEach((v) => {
        v.progress = (v.progress + v.speed) % 1;
        const pt = v.pathEl.getPointAtLength(v.progress * v.totalLen);
        v.vanGroup.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`);
      });
    }
    requestAnimationFrame(animateLoop);
  }

  // =========================================================
  // EVENT BINDINGS
  // =========================================================
  function shiftMonth(delta) {
    const [y, m] = ui.monthKey.split('-').map(Number);
    const d = new Date(y, m - 1 + delta, 1);
    ui.monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    playSfx('click');
    refreshAllUI();
  }

  function bindEvents() {
    // Viewport drag & wheel zoom
    viewport.addEventListener('mousedown', (evt) => {
      if (evt.button !== 0) return;
      ui.isDragging = true;
      ui.dragStartX = evt.clientX;
      ui.dragStartY = evt.clientY;
      ui.dragOriginCamX = ui.targetCamX;
      ui.dragOriginCamY = ui.targetCamY;
      viewport.classList.add('dragging');
    });
    window.addEventListener('mousemove', (evt) => {
      if (!ui.isDragging) return;
      ui.targetCamX = ui.dragOriginCamX + (evt.clientX - ui.dragStartX);
      ui.targetCamY = ui.dragOriginCamY + (evt.clientY - ui.dragStartY);
    });
    window.addEventListener('mouseup', () => {
      ui.isDragging = false;
      viewport.classList.remove('dragging');
    });
    viewport.addEventListener('wheel', (evt) => {
      evt.preventDefault();
      zoomBy(evt.deltaY < 0 ? 1.12 : 0.89, evt.clientX, evt.clientY);
    }, { passive: false });

    viewport.addEventListener('click', (evt) => {
      if (evt.target === viewport || evt.target.id === 'town-svg' || evt.target.closest('#layer-terrain')) {
        if (ui.selectedId) closeInspector();
      }
    });

    // HUD buttons
    document.getElementById('btn-prev-month').addEventListener('click', () => shiftMonth(-1));
    document.getElementById('btn-next-month').addEventListener('click', () => shiftMonth(1));
    document.getElementById('stat-salary-pill').addEventListener('click', () => { playSfx('click'); openSalaryModal(); });
    document.getElementById('btn-add-expense').addEventListener('click', () => { playSfx('click'); openExpenseModal(ui.selectedId || 'food'); });
    document.getElementById('btn-salary-setup').addEventListener('click', () => { playSfx('click'); openSalaryModal(); });
    document.getElementById('btn-report').addEventListener('click', () => { playSfx('click'); openReportModal(); });
    document.getElementById('btn-cloud-sync').addEventListener('click', () => { playSfx('click'); openModal('modal-cloud'); });
    document.getElementById('btn-close-inspector').addEventListener('click', closeInspector);

    const btnSound = document.getElementById('btn-sound');
    btnSound.addEventListener('click', () => {
      ui.soundOn = !ui.soundOn;
      btnSound.textContent = ui.soundOn ? '🔊' : '🔇';
      if (ui.soundOn) playSfx('click');
    });

    // Camera buttons
    document.getElementById('btn-zoom-in').addEventListener('click', () => { playSfx('hover'); zoomBy(1.2); });
    document.getElementById('btn-zoom-out').addEventListener('click', () => { playSfx('hover'); zoomBy(0.83); });
    document.getElementById('btn-reset-view').addEventListener('click', () => { playSfx('click'); fitTown(); });

    const btnTraffic = document.getElementById('btn-toggle-traffic');
    btnTraffic.addEventListener('click', () => {
      ui.trafficOn = !ui.trafficOn;
      btnTraffic.classList.toggle('active', ui.trafficOn);
      layerVehicles.style.display = ui.trafficOn ? '' : 'none';
      playSfx('click');
    });

    // Modal close triggers
    document.querySelectorAll('[data-close]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playSfx('close');
        closeModal(btn.dataset.close);
      });
    });

    // Quick amount chips
    document.querySelectorAll('.qa-chip').forEach((chip) => {
      chip.addEventListener('click', () => {
        const inp = document.getElementById('exp-amount');
        inp.value = (Number(inp.value) || 0) + Number(chip.dataset.amt);
        updateNumberPreview('exp-amount', 'exp-amount-preview');
        playSfx('hover');
      });
    });

    document.getElementById('exp-amount').addEventListener('input', () => {
      updateNumberPreview('exp-amount', 'exp-amount-preview');
    });

    // Submit Expense Form
    document.getElementById('form-expense').addEventListener('submit', (evt) => {
      evt.preventDefault();
      const cat = document.getElementById('exp-category').value;
      const amount = Number(document.getElementById('exp-amount').value);
      const note = document.getElementById('exp-note').value.trim();
      const date = document.getElementById('exp-date').value;
      if (!amount || amount <= 0) return;

      const md = getMonthData();
      md.transactions.push({ id: 'tx_' + Date.now(), category: cat, amount, note, date });
      saveStore();
      playSfx('coin');
      closeModal('modal-expense');
      refreshAllUI();
      selectBuilding(cat, true);
    });

    // Salary Presets
    document.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = PRESETS[btn.dataset.preset];
        const salary = Number(document.getElementById('inp-salary').value) || 20000000;
        document.getElementById('inp-save-pct').value = preset.savePct;
        const newBudgets = {};
        BUDGET_CATEGORIES.forEach((c) => {
          newBudgets[c.id] = Math.round((salary * preset.pcts[c.id]) / 100);
        });
        renderSalaryAllocInputs(salary, newBudgets);
        playSfx('click');
      });
    });

    document.getElementById('inp-salary').addEventListener('input', () => {
      updateNumberPreview('inp-salary', 'salary-preview');
      updateAllocSummary();
    });

    // Submit Salary Setup Form
    document.getElementById('form-salary').addEventListener('submit', (evt) => {
      evt.preventDefault();
      const md = getMonthData();
      md.salary = Number(document.getElementById('inp-salary').value) || 20000000;
      md.saveTargetPct = Number(document.getElementById('inp-save-pct').value) || 20;
      document.querySelectorAll('.alloc-input').forEach((inp) => {
        md.budgets[inp.dataset.cat] = Math.max(0, Number(inp.value) || 0);
      });
      saveStore();
      playSfx('coin');
      closeModal('modal-salary');
      refreshAllUI();
    });

    // Export / Import / Reset Sample
    document.getElementById('btn-export-json').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(store, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `salary-safety-town-${ui.monthKey}.json`;
      a.click();
      URL.revokeObjectURL(url);
    });

    document.getElementById('inp-import-json').addEventListener('change', (evt) => {
      const file = evt.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (parsed && parsed.months) {
            store = parsed;
            saveStore();
            playSfx('coin');
            refreshAllUI();
            openReportModal();
          }
        } catch (_) {
          alert('File JSON không hợp lệ.');
        }
      };
      reader.readAsText(file);
      evt.target.value = '';
    });

    document.getElementById('btn-reset-demo').addEventListener('click', () => {
      store.months[ui.monthKey] = createSampleMonth(ui.monthKey);
      saveStore();
      playSfx('click');
      refreshAllUI();
      openReportModal();
    });

    window.addEventListener('resize', () => {
      if (!ui.selectedId) fitTown();
    });
  }

  // =========================================================
  // INIT
  // =========================================================
  renderTerrain();
  renderRoads();
  renderProps();
  initVehicles();
  bindEvents();
  refreshAllUI();

  fitTown();
  ui.camX = ui.targetCamX;
  ui.camY = ui.targetCamY;
  ui.scale = ui.targetScale;

  // Initialize Supabase Cloud Sync (auto-pulls if already logged in)
  if (window.CloudSync && typeof window.CloudSync.init === 'function') {
    window.CloudSync.init({
      getLocalStore: () => store,
      applyCloudStore: (cloudData) => {
        store = cloudData;
        saveStore(true);
        refreshAllUI();
      }
    });
  }

  requestAnimationFrame(animateLoop);
})();
