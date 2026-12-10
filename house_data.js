// ============================================================================
// [모듈 3] 신축 주2동 상세 구조 & 고디테일 가구 배치
// (현관중문 양면표시 / 간이싱크대 절반축소 / 보일러실 외부문 삭제 / 복도-보일러실 3단중문 / 후면창 축소 및 계단창 삭제)
// ============================================================================
const HOUSE_CONFIG = {
  W: 8.7,
  D: 6.5,
  W_LEFT: 5.4,
  W_RIGHT: 3.3,

  H_BASE: 0.4,
  H_F1: 3.0,
  H_F2: 3.0,
  H_RIDGE: 1.0,
  H_R_SLOPE: 1.2,

  WALL_EXT: 0.16,
  WALL_INT: 0.12
};

function cx(x0, w) { return -HOUSE_CONFIG.W / 2 + x0 + w / 2; }
function cz(z0, d) { return -HOUSE_CONFIG.D / 2 + z0 + d / 2; }

// 현관 및 복도-보일러실 공용 3단 슬라이딩 중문 생성 헬퍼 (앞면·뒷면 양쪽 시점에서 모두 선명하게 표시)
function addThreePanelSlidingDoor(xCenter, zCenter, width, height, yBase, axis, layer) {
  const fCol = [56, 62, 70];
  const frameT = 0.14; // 내벽(0.12m)보다 약간 두껍게 설정해 앞면과 뒷면 양쪽에서 모두 돌출·표시됨
  const barT = 0.045;
  const panels = 3;

  if (axis === 'z') {
    // Z축 방향 개구부 (X = xCenter 고정, 폭 = width는 Z방향)
    const zStart = zCenter - width / 2;
    // 외곽 테두리 프레임 (상·하·좌·우)
    addBox(frameT, barT, width, xCenter, yBase + barT / 2, zCenter, fCol, layer);
    addBox(frameT, barT, width, xCenter, yBase + height - barT / 2, zCenter, fCol, layer);
    addBox(frameT, height, barT, xCenter, yBase + height / 2, zStart + barT / 2, fCol, layer);
    addBox(frameT, height, barT, xCenter, yBase + height / 2, zStart + width - barT / 2, fCol, layer);

    // 3단 분할 세로 간살 + 양면 유리판
    const step = width / panels;
    for (let i = 1; i < panels; i++) {
      addBox(frameT, height, 0.035, xCenter, yBase + height / 2, zStart + step * i, fCol, layer);
    }
    // 유리판 (앞/뒤 양면 시인성 확보)
    addBox(0.03, height - barT * 2, width - barT * 2, xCenter, yBase + height / 2, zCenter, PAL.glass, layer, { alpha: 0.52 });
    // 손잡이 (양면 부착)
    addBox(frameT + 0.03, 0.24, 0.025, xCenter, yBase + 1.02, zStart + 0.09, fCol, layer);
  } else {
    // X축 방향 개구부 (Z = zCenter 고정, 폭 = width는 X방향)
    const xStart = xCenter - width / 2;
    // 외곽 테두리 프레임 (상·하·좌·우)
    addBox(width, barT, frameT, xCenter, yBase + barT / 2, zCenter, fCol, layer);
    addBox(width, barT, frameT, xCenter, yBase + height - barT / 2, zCenter, fCol, layer);
    addBox(barT, height, frameT, xStart + barT / 2, yBase + height / 2, zCenter, fCol, layer);
    addBox(barT, height, frameT, xStart + width - barT / 2, yBase + height / 2, zCenter, fCol, layer);

    // 3단 분할 세로 간살 + 양면 유리판
    const step = width / panels;
    for (let i = 1; i < panels; i++) {
      addBox(0.035, height, frameT, xStart + step * i, yBase + height / 2, zCenter, fCol, layer);
    }
    addBox(width - barT * 2, height - barT * 2, 0.03, xCenter, yBase + height / 2, zCenter, PAL.glass, layer, { alpha: 0.52 });
    // 손잡이 (앞·뒤 양면 부착)
    addBox(0.025, 0.24, frameT + 0.03, xStart + 0.09, yBase + 1.02, zCenter, fCol, layer);
  }
}

// 일반 문틀·도어 생성 헬퍼
function addInteriorDoor(x0, z0, width, yBase, layer, opts = {}) {
  const doorH = 2.10;
  const wallT = HOUSE_CONFIG.WALL_INT;
  const frameColor = [235, 232, 226];
  const doorColor = opts.color || [226, 218, 206];
  const handleColor = [55, 60, 68];

  if (opts.axis === 'z') {
    const xPos = x0;
    addBox(wallT + 0.02, doorH, 0.04, xPos, yBase + doorH / 2, cz(z0, 0.04), frameColor, layer);
    addBox(wallT + 0.02, doorH, 0.04, xPos, yBase + doorH / 2, cz(z0 + width - 0.04, 0.04), frameColor, layer);
    addBox(wallT + 0.02, 0.04, width, xPos, yBase + doorH, cz(z0, width), frameColor, layer);

    const leafW = width - 0.08;
    addBox(0.04, doorH - 0.04, leafW, xPos, yBase + (doorH - 0.04) / 2, cz(z0 + 0.04, leafW), doorColor, layer);
    const hZ = opts.hingeBottom ? (z0 + 0.10) : (z0 + width - 0.13);
    addBox(0.07, 0.03, 0.08, xPos, yBase + 1.00, cz(hZ, 0.08), handleColor, layer);
    return;
  }

  const zPos = z0;
  addBox(0.04, doorH, wallT + 0.02, cx(x0, 0.04), yBase + doorH / 2, zPos, frameColor, layer);
  addBox(0.04, doorH, wallT + 0.02, cx(x0 + width - 0.04, 0.04), yBase + doorH / 2, zPos, frameColor, layer);
  addBox(width, 0.04, wallT + 0.02, cx(x0, width), yBase + doorH, zPos, frameColor, layer);

  if (opts.type === 'sliding') {
    const railW = opts.railW || (width * 1.95);
    const railX0 = opts.railX0 !== undefined ? opts.railX0 : x0;
    addBox(railW, 0.05, 0.04, cx(railX0, railW), yBase + doorH + 0.06, zPos + wallT / 2 + 0.03, [48, 52, 60], layer);
    const slideShift = opts.openOffset !== undefined ? opts.openOffset : 0.12;
    addBox(width, doorH - 0.02, 0.04, cx(x0 + slideShift, width), yBase + (doorH - 0.02) / 2, zPos + wallT / 2 + 0.025, doorColor, layer);
    const hOffset = opts.handleRight ? (width - 0.11) : 0.08;
    addBox(0.03, 0.16, 0.05, cx(x0 + slideShift + hOffset, 0.03), yBase + 1.02, zPos + wallT / 2 + 0.025, handleColor, layer);
  } else if (opts.type === 'glass_sliding') {
    const fCol = [72, 78, 86];
    const railW = opts.railW || (width * 1.85);
    const railX0 = opts.railX0 !== undefined ? opts.railX0 : x0;
    addBox(railW, 0.05, 0.04, cx(railX0, railW), yBase + doorH + 0.06, zPos, fCol, layer);
    addBox(width, 0.05, 0.04, cx(x0, width), yBase + 0.025, zPos, fCol, layer);
    addBox(width, 0.05, 0.04, cx(x0, width), yBase + doorH - 0.025, zPos, fCol, layer);
    addBox(0.05, doorH, 0.04, cx(x0 + 0.025, 0.05), yBase + doorH / 2, zPos, fCol, layer);
    addBox(0.05, doorH, 0.04, cx(x0 + width - 0.025, 0.05), yBase + doorH / 2, zPos, fCol, layer);
    addBox(width - 0.10, doorH - 0.10, 0.02, cx(x0 + 0.05, width - 0.10), yBase + doorH / 2, zPos, PAL.glass, layer, { alpha: 0.48 });
    addBox(0.025, 0.22, 0.05, cx(x0 + width - 0.09, 0.025), yBase + 1.02, zPos, fCol, layer);
  } else {
    const leafW = width - 0.08;
    addBox(leafW, doorH - 0.04, 0.04, cx(x0 + 0.04, leafW), yBase + (doorH - 0.04) / 2, zPos, doorColor, layer);
    const hX = opts.hingeRight ? (x0 + 0.10) : (x0 + width - 0.13);
    addBox(0.08, 0.03, 0.07, cx(hX, 0.08), yBase + 1.00, zPos, handleColor, layer);
  }
}

function buildHouse() {
  const C = HOUSE_CONFIG;
  const tExt = C.WALL_EXT;
  const tInt = C.WALL_INT;

  // --------------------------------------------------------------------------
  // 1. 기초 및 전면 데크
  // --------------------------------------------------------------------------
  addBox(C.W, C.H_BASE, C.D, 0, C.H_BASE / 2, 0, PAL.concrete, 'base');

  const deckH = C.H_BASE - 0.03;
  const zFrontWall = C.D / 2;

  // 좌측 경사로 (X: 1.0 ~ 3.0m, 돌출 1.0m)
  const rampX0 = -C.W / 2 + 1.0, rampX1 = -C.W / 2 + 3.0;
  const rampZ0 = zFrontWall, rampZ1 = zFrontWall + 1.0;
  addFace([[rampX0, 0.02, rampZ1], [rampX1, deckH, rampZ1], [rampX1, deckH, rampZ0], [rampX0, 0.02, rampZ0]], PAL.deck, 'base', { pattern: 'deck' });
  addFace([[rampX0, 0.0, rampZ1], [rampX1, 0.0, rampZ1], [rampX1, deckH, rampZ1]], PAL.deck, 'base');
  addFace([[rampX1, 0.0, rampZ0], [rampX0, 0.0, rampZ0], [rampX1, deckH, rampZ0]], PAL.deck, 'base');
  addFace([[rampX1, 0.0, rampZ1], [rampX1, 0.0, rampZ0], [rampX1, deckH, rampZ0], [rampX1, deckH, rampZ1]], PAL.deck, 'base');

  // 중앙 현관 데크 (X: 3.0 ~ 5.2m, 돌출 2.0m) + 3단 계단
  const midW = 2.2, midX = cx(3.0, midW), midDeckD = 1.4;
  addBox(midW, deckH, midDeckD, midX, deckH / 2, zFrontWall + midDeckD / 2, PAL.deck, 'base', { topPattern: 'deck' });
  for (let i = 0; i < 3; i++) {
    const sH = deckH * ((3 - i) / 3);
    addBox(midW, sH, 0.2, midX, sH / 2, zFrontWall + midDeckD + 0.1 + i * 0.2, PAL.deck, 'base');
  }

  // 우측 거실 데크 (X: 5.2 ~ 8.7m, 돌출 2.0m) + 우측 하단 보조 계단
  addBox(3.1, deckH, 2.0, cx(5.2, 3.1), deckH / 2, zFrontWall + 1.0, PAL.deck, 'base', { topPattern: 'deck' });
  addBox(0.4, deckH, 1.4, cx(8.3, 0.4), deckH / 2, zFrontWall + 0.7, PAL.deck, 'base', { topPattern: 'deck' });
  for (let i = 0; i < 3; i++) {
    const sH = deckH * ((3 - i) / 3);
    addBox(0.4, sH, 0.2, cx(8.3, 0.4), sH / 2, zFrontWall + 1.4 + 0.1 + i * 0.2, PAL.deck, 'base');
  }

  // 데크 플랜터 화분 포인트
  [[3.18, zFrontWall + 0.22], [5.40, zFrontWall + 0.22], [8.48, zFrontWall + 1.15]].forEach(([px, pz]) => {
    addBox(0.32, 0.28, 0.32, cx(px, 0.32), deckH + 0.14, pz, [90, 75, 65], 'base');
    addBox(0.26, 0.22, 0.26, cx(px, 0.32), deckH + 0.34, pz, [78, 128, 68], 'base');
  });

  // --------------------------------------------------------------------------
  // 2. 1층 구조
  // --------------------------------------------------------------------------
  const y1 = C.H_BASE;
  const h1 = C.H_F1;
  const y1Mid = y1 + h1 / 2;
  const doorH = 2.10;
  const headerH = h1 - doorH;

  // 전체 오크 강마루 베이스
  addBox(C.W - tExt, 0.04, C.D - tExt, 0, y1 + 0.02, 0, PAL.wood, 'f1', { topPattern: 'wood' });

  // 그레이 포세린 타일 구역 (주방 바닥 + 화장실1 + 다용도실 + 보일러실 + 현관)
  addBox(3.14, 0.05, 2.15, cx(5.4, 3.14), y1 + 0.025, cz(0.16, 2.15), PAL.tile, 'f1', { topPattern: 'tile' });
  addBox(3.5, 0.05, 2.0, cx(1.9, 3.5), y1 + 0.025, cz(0, 2.0), PAL.tile, 'f1', { topPattern: 'tile' });
  addBox(0.9 - tExt, 0.05, 3.5, cx(0, 0.9), y1 + 0.025, cz(0, 3.5), PAL.tile, 'f1', { topPattern: 'tile' });
  addBox(1.5, 0.05, 2.5, cx(3.9, 1.5), y1 + 0.025, cz(4.0, 2.5), PAL.tile, 'f1', { topPattern: 'tile' });

  // 1층 외벽 (좌측 외벽 보일러실 외부문 없이 전체 벽 마감)
  addWall(C.W, h1, tExt, 0, y1Mid, cz(0, tExt), PAL.stucco, 'f1', true);
  addWall(tExt, h1, C.D, cx(0, tExt), y1Mid, 0, PAL.stucco, 'f1', true);
  addWall(tExt, h1, C.D, cx(C.W - tExt, tExt), y1Mid, 0, PAL.stucco, 'f1', true);
  addWall(3.9, h1, tExt, cx(0, 3.9), y1Mid, cz(C.D - tExt, tExt), PAL.stucco, 'f1', true);
  addWall(3.3, h1, tExt, cx(5.4, 3.3), y1Mid, cz(C.D - tExt, tExt), PAL.stucco, 'f1', true);
  addWall(1.5, 0.8, tExt, cx(3.9, 1.5), y1 + h1 - 0.4, cz(C.D - tExt, tExt), PAL.stucco, 'f1', true);

  // [보일러실 칸막이 내벽 (Z = 0.85 ~ 2.00m) + 복도->보일러실 현관중문형 3단 슬라이딩 도어 (Z = 2.00 ~ 3.50m)]
  addWall(tInt, h1, 1.15, cx(0.90, 0), y1Mid, cz(0.85, 1.15), PAL.wallInt, 'f1');
  addWall(tInt, h1 - 2.15, 1.50, cx(0.90, 0), y1 + 2.15 + (h1 - 2.15) / 2, cz(2.00, 1.50), PAL.wallInt, 'f1');
  addThreePanelSlidingDoor(cx(0.90, 0), cz(2.00, 1.50), 1.50, 2.15, y1, 'z', 'f1');

  // [계단 지나서 보일러실 입구 슬라이딩 중문] (Z = 0.85m, X = 0.16 ~ 0.90m)
  const zBoilerDoor = cz(0.85, 0);
  addWall(0.74, headerH, tInt, cx(0.16, 0.74), y1 + doorH + headerH / 2, zBoilerDoor, PAL.wallInt, 'f1');
  addInteriorDoor(0.16, zBoilerDoor, 0.74, y1, 'f1', {
    type: 'glass_sliding',
    railX0: 0.16,
    railW: 1.55
  });

  // [화장실1 좌측 벽체] (X = 1.90m, Z = 0 ~ 2.00m에서 종료 -> Z=2.00m부터 계단 시작, 앞쪽은 복도)
  addWall(tInt, h1, 2.0, cx(1.90, 0), y1Mid, cz(0, 2.0), PAL.wallInt, 'f1');

  // [화장실1 & 다용도실 사이 내벽] (X = 3.90m, Z = 0 ~ 2.00m)
  addWall(tInt, h1, 2.0, cx(3.90, 0), y1Mid, cz(0, 2.0), PAL.wallInt, 'f1');

  // [다용도실 우측(주방쪽) 벽체 및 출입문] (X = 5.40m, 냉장고 앞 Z = 1.05 ~ 1.85m 출입문)
  const xUtilWall = cx(5.40, 0);
  addWall(tInt, h1, 1.05, xUtilWall, y1Mid, cz(0, 1.05), PAL.wallInt, 'f1');
  addWall(tInt, headerH, 0.80, xUtilWall, y1 + doorH + headerH / 2, cz(1.05, 0.80), PAL.wallInt, 'f1');
  addInteriorDoor(xUtilWall, 1.05, 0.80, y1, 'f1', { axis: 'z', hingeBottom: true });
  addWall(tInt, h1, 0.15, xUtilWall, y1Mid, cz(1.85, 0.15), PAL.wallInt, 'f1');

  // [화장실1 & 다용도실 하단 벽체] (Z = 2.0m)
  const zBathWall = cz(2.0, 0);
  addWall(1.15, h1, tInt, cx(1.90, 1.15), y1Mid, zBathWall, PAL.wallInt, 'f1');
  addWall(0.85, headerH, tInt, cx(3.05, 0.85), y1 + doorH + headerH / 2, zBathWall, PAL.wallInt, 'f1');
  addInteriorDoor(3.05, zBathWall, 0.85, y1, 'f1', {
    type: 'sliding',
    railX0: 2.15,
    railW: 1.75,
    openOffset: 0.0,
    handleRight: true
  });
  addWall(1.50, h1, tInt, cx(3.90, 1.50), y1Mid, zBathWall, PAL.wallInt, 'f1');

  // [안방(침실1) 상단 벽체] (Z = 3.5m, 우측 복도 쪽 안방 문 개구부)
  const zBedWall = cz(3.5, 0);
  addWall(2.95, h1, tInt, cx(0, 2.95), y1Mid, zBedWall, PAL.wallInt, 'f1');
  addWall(0.85, headerH, tInt, cx(2.95, 0.85), y1 + doorH + headerH / 2, zBedWall, PAL.wallInt, 'f1');
  addInteriorDoor(2.95, zBedWall, 0.85, y1, 'f1', { hingeRight: false });
  addWall(0.10, h1, tInt, cx(3.80, 0.10), y1Mid, zBedWall, PAL.wallInt, 'f1');

  // [현관 좌·우·상단 벽체 및 상부 인방벽] (Z = 4.0m 현관 3단 중문 앞·뒤 양면 표시)
  addWall(tInt, h1, 3.0, cx(3.9, 0), y1Mid, cz(3.5, 3.0), PAL.wallInt, 'f1');
  addWall(tInt, h1, 2.5, cx(5.4, 0), y1Mid, cz(4.0, 2.5), PAL.wallInt, 'f1');
  addWall(1.5, h1 - 2.15, tInt, cx(3.9, 1.5), y1 + 2.15 + (h1 - 2.15) / 2, cz(4.0, 0), PAL.wallInt, 'f1');

  // 1층 창호 및 외부 도어
  const fZ1 = cz(C.D - tExt / 2, 0);
  const bZ1 = cz(tExt / 2, 0);
  // 전면 창호
  addWindow(1.8, 1.2, tExt + 0.05, cx(1.1, 1.8), y1 + 1.5, fZ1, 'f1', 2);
  addBox(0.95, 2.15, tExt + 0.04, cx(4.0, 0.95), y1 + 1.075, fZ1, PAL.door, 'f1');
  addWindow(0.35, 2.15, tExt + 0.05, cx(4.95, 0.35), y1 + 1.075, fZ1, 'f1', 1);
  addWindow(1.3, 0.35, tExt + 0.05, cx(4.0, 1.3), y1 + 2.48, fZ1, 'f1', 1);
  addWindow(2.6, 2.1, tExt + 0.05, cx(5.75, 2.6), y1 + 1.15, fZ1, 'f1', 2);

  // 후면(뒤쪽) 창호: 계단 뒤쪽 창문 삭제 / 화장실·다용도실·주방 창문 크기 축소
  addWindow(0.45, 0.45, tExt + 0.05, cx(2.68, 0.45), y1 + 2.15, bZ1, 'f1', 1); // 화장실1 환기창 (축소)
  addWindow(0.55, 0.60, tExt + 0.05, cx(4.78, 0.55), y1 + 2.05, bZ1, 'f1', 1); // 다용도실 창문 (축소)
  addWindow(0.95, 0.55, tExt + 0.05, cx(7.15, 0.95), y1 + 1.50, bZ1, 'f1', 2); // 주방 창문 (축소)

  // --------------------------------------------------------------------------
  // 3. 2층 구조
  // --------------------------------------------------------------------------
  const y2 = y1 + h1;
  const h2 = C.H_F2;
  const y2Mid = y2 + h2 / 2;
  const w2 = C.W_LEFT;

  addBox(w2, 0.16, C.D, cx(0, w2), y2 - 0.08, 0, PAL.wood, 'f2', { topPattern: 'wood' });
  addBox(3.5 - tExt, 0.04, 2.0, cx(1.9, 3.5), y2 + 0.02, cz(0, 2.0), PAL.tile, 'f2', { topPattern: 'tile' });

  addWall(w2, h2, tExt, cx(0, w2), y2Mid, cz(0, tExt), PAL.stucco, 'f2', true);
  addWall(w2, h2, tExt, cx(0, w2), y2Mid, cz(C.D - tExt, tExt), PAL.stucco, 'f2', true);
  addWall(tExt, h2, C.D, cx(0, tExt), y2Mid, 0, PAL.stucco, 'f2', true);
  addWall(tExt, h2, C.D, cx(w2 - tExt, tExt), y2Mid, 0, PAL.stucco, 'f2', true);

  addBox(0.08, 1.2, 3.5, cx(1.9, 0), y2 + 0.6, cz(0, 3.5), PAL.frame, 'f2');
  addBox(1.9, 1.2, 0.08, cx(0, 1.9), y2 + 0.6, cz(3.5, 0), PAL.frame, 'f2');
  addWall(3.5, h2, tInt, cx(1.9, 3.5), y2Mid, cz(2.0, 0), PAL.wallInt, 'f2');
  addWall(tInt, h2, 2.0, cx(3.6, 0), y2Mid, cz(0, 2.0), PAL.wallInt, 'f2');

  addWindow(1.8, 1.2, tExt + 0.05, cx(1.1, 1.8), y2 + 1.5, fZ1, 'f2', 2);
  addWindow(1.0, 1.2, tExt + 0.05, cx(3.75, 1.0), y2 + 1.35, fZ1, 'f2', 1);
  addWindow(1.0, 1.0, tExt + 0.05, cx(2.25, 1.0), y2 + 1.7, bZ1, 'f2', 2);
  addWindow(0.6, 0.6, tExt + 0.05, cx(4.2, 0.6), y2 + 2.0, bZ1, 'f2', 1);
  addWindow(tExt + 0.05, 1.2, 1.4, cx(w2 - tExt / 2, 0), y2 + 1.6, cz(3.2, 1.4), 'f2', 1);

  addLabel('2층 거실/방 (5.4×4.5)', cx(0, 5.4), y2 + 1.4, cz(3.5, 3.0), 'f2');
  addLabel('2층 간이주방', cx(1.9, 1.7), y2 + 1.4, cz(0, 2.0), 'f2');
  addLabel('2층 화장실', cx(3.6, 1.8), y2 + 1.4, cz(0, 2.0), 'f2');

  // --------------------------------------------------------------------------
  // 4. 지붕
  // --------------------------------------------------------------------------
  const yTop2 = y2 + h2;
  const yTop1 = y1 + h1;
  const ov = 0.35;
  const xL0 = -C.W / 2, xMid = xL0 + C.W_LEFT, xR1 = C.W / 2;
  const zB = -C.D / 2, zF = C.D / 2;

  const xRidge = (xL0 + xMid) / 2;
  const yRidge = yTop2 + C.H_RIDGE;
  addFace([[xL0, yTop2, zF], [xMid, yTop2, zF], [xRidge, yRidge, zF]], PAL.stucco, 'roof', { isExt: true });
  addFace([[xMid, yTop2, zB], [xL0, yTop2, zB], [xRidge, yRidge, zB]], PAL.stucco, 'roof', { isExt: true });

  const rT = 0.25, zB_ov = zB - ov, zF_ov = zF + ov;
  addFace([[xL0 - ov, yTop2 - 0.05, zF_ov], [xRidge, yRidge, zF_ov], [xRidge, yRidge, zB_ov], [xL0 - ov, yTop2 - 0.05, zB_ov]], PAL.roof, 'roof', { isExt: true });
  addFace([[xL0 - ov, yTop2 - 0.05 + rT, zF_ov], [xRidge, yRidge + rT, zF_ov], [xRidge, yRidge + rT, zB_ov], [xL0 - ov, yTop2 - 0.05 + rT, zB_ov]], PAL.roof, 'roof', { isExt: true });
  addFace([[xRidge, yRidge, zF_ov], [xMid + ov, yTop2 - 0.05, zF_ov], [xMid + ov, yTop2 - 0.05, zB_ov], [xRidge, yRidge, zB_ov]], PAL.roof, 'roof', { isExt: true });
  addFace([[xRidge, yRidge + rT, zF_ov], [xMid + ov, yTop2 - 0.05 + rT, zF_ov], [xMid + ov, yTop2 - 0.05 + rT, zB_ov], [xRidge, yRidge + rT, zB_ov]], PAL.roof, 'roof', { isExt: true });

  const ySlopeHigh = yTop1 + C.H_R_SLOPE;
  addFace([[xMid, yTop1, zF], [xR1, yTop1, zF], [xMid, ySlopeHigh, zF]], PAL.stucco, 'roof', { isExt: true });
  addFace([[xR1, yTop1, zB], [xMid, yTop1, zB], [xMid, ySlopeHigh, zB]], PAL.stucco, 'roof', { isExt: true });
  addFace([[xMid, ySlopeHigh, zF_ov], [xR1 + ov, yTop1 - 0.08, zF_ov], [xR1 + ov, yTop1 - 0.08, zB_ov], [xMid, ySlopeHigh, zB_ov]], PAL.roof, 'roof', { isExt: true });
  addFace([[xMid, ySlopeHigh + rT, zF_ov], [xR1 + ov, yTop1 - 0.08 + rT, zF_ov], [xR1 + ov, yTop1 - 0.08 + rT, zB_ov], [xMid, ySlopeHigh + rT, zB_ov]], PAL.roof, 'roof', { isExt: true });

  // --------------------------------------------------------------------------
  // 5. 실내 가구 배치
  // --------------------------------------------------------------------------
  buildFurniture(y1, y2);
}

function buildFurniture(y1, y2) {
  const fFloor = y1 + 0.05;
  const matCab     = [246, 245, 240];
  const matTop     = [232, 228, 220];
  const matFridge  = [225, 226, 222];
  const matWood    = [178, 128, 82];
  const matSofa    = [118, 124, 132];
  const matCushion = [212, 138, 72];
  const matBed     = [242, 242, 240];
  const matThrow   = [205, 145, 78];
  const matSan     = [252, 253, 255];
  const matChrome  = [195, 202, 210];

  // ==========================================================================
  // [A] 1층 식당 & 주방
  // ==========================================================================
  const kX0 = 5.54, kZ0 = 0.16;

  // 1) 냉장고 (1000mm) + 상부 수납장
  addFurn(1.0, 1.85, 0.72, cx(kX0, 1.0), y1 + 0.925, cz(kZ0, 0.72), matFridge, 'f1', fFloor);
  addBox(1.0, 0.55, 0.72, cx(kX0, 1.0), y1 + 2.15, cz(kZ0, 0.72), matCab, 'f1');

  // 2) 밥솥·전자레인지 키큰장 (600mm)
  addFurn(0.6, 2.42, 0.65, cx(kX0 + 1.0, 0.6), y1 + 1.21, cz(kZ0, 0.65), matCab, 'f1', fFloor);
  addBox(0.50, 0.34, 0.55, cx(kX0 + 1.0, 0.6), y1 + 1.55, cz(kZ0 + 0.12, 0.55), [55, 60, 68], 'f1');
  addBox(0.50, 0.34, 0.55, cx(kX0 + 1.0, 0.6), y1 + 1.12, cz(kZ0 + 0.12, 0.55), [85, 90, 98], 'f1');

  // 3) 개수대 하부장 (700mm) & 코너 연결부
  addFurn(1.40, 0.85, 0.65, cx(kX0 + 1.6, 1.40), y1 + 0.425, cz(kZ0, 0.65), matCab, 'f1', fFloor);
  addBox(1.40, 0.04, 0.66, cx(kX0 + 1.6, 1.40), y1 + 0.87, cz(kZ0, 0.66), matTop, 'f1');
  addBox(0.66, 0.02, 0.46, cx(kX0 + 1.62, 0.66), y1 + 0.89, cz(kZ0 + 0.10, 0.46), [165, 172, 180], 'f1');
  addBox(0.04, 0.24, 0.04, cx(kX0 + 1.95, 0.04), y1 + 1.01, cz(kZ0 + 0.06, 0.04), matChrome, 'f1');
  addBox(1.40, 0.62, 0.36, cx(kX0 + 1.6, 1.40), y1 + 2.11, cz(kZ0, 0.36), matCab, 'f1');

  // 4) 우측 가스레인지 하부장(800mm) + 상부장
  const gZ0 = kZ0 + 0.65;
  addFurn(0.65, 0.85, 0.80, cx(kX0 + 2.35, 0.65), y1 + 0.425, cz(gZ0, 0.80), matCab, 'f1', fFloor);
  addBox(0.66, 0.04, 0.80, cx(kX0 + 2.35, 0.65), y1 + 0.87, cz(gZ0, 0.80), matTop, 'f1');
  addBox(0.46, 0.03, 0.58, cx(kX0 + 2.35, 0.65), y1 + 0.90, cz(gZ0 + 0.11, 0.58), [42, 44, 48], 'f1');
  addBox(0.36, 0.62, 1.45, cx(kX0 + 2.64, 0.36), y1 + 2.11, cz(kZ0, 1.45), matCab, 'f1');

  // 5) 아일랜드 조리대 (1500mm × 500mm)
  const islZ0 = gZ0 + 0.80, islX0 = kX0 + 1.50;
  addFurn(1.50, 0.85, 0.50, cx(islX0, 1.50), y1 + 0.425, cz(islZ0, 0.50), matCab, 'f1', fFloor);
  addBox(1.52, 0.04, 0.52, cx(islX0, 1.50), y1 + 0.87, cz(islZ0, 0.52), matTop, 'f1');
  addBox(0.24, 0.38, 0.32, cx(islX0 + 1.18, 0.24), y1 + 1.07, cz(islZ0 + 0.09, 0.32), [245, 248, 252], 'f1');

  // 6) 4인용 식탁 & 의자 (아일랜드 끝선 정렬)
  const tblZ0 = islZ0 + 0.52, tblX0 = islX0;
  addFurn(0.85, 0.05, 1.25, cx(tblX0, 0.85), y1 + 0.72, cz(tblZ0, 1.25), matWood, 'f1', fFloor);
  [[0.05, 0.05], [0.74, 0.05], [0.05, 1.14], [0.74, 1.14]].forEach(([dx, dz]) => {
    addBox(0.06, 0.70, 0.06, cx(tblX0 + dx, 0.06), y1 + 0.35, cz(tblZ0 + dz, 0.06), [130, 90, 58], 'f1');
  });
  [0.24, 0.80].forEach(dz => {
    addFurn(0.38, 0.44, 0.38, cx(tblX0 - 0.30, 0.38), y1 + 0.22, cz(tblZ0 + dz, 0.38), matWood, 'f1', fFloor);
    addFurn(0.38, 0.44, 0.38, cx(tblX0 + 0.77, 0.38), y1 + 0.22, cz(tblZ0 + dz, 0.38), matWood, 'f1', fFloor);
  });

  // ==========================================================================
  // [B] 1층 거실 가구 및 벽걸이 에어컨
  // ==========================================================================
  const sofaX0 = 8.54 - 0.85, sofaZ0 = 4.15;
  addFurn(0.85, 0.40, 2.00, cx(sofaX0, 0.85), y1 + 0.20, cz(sofaZ0, 2.00), matSofa, 'f1', fFloor);
  addBox(0.20, 0.42, 2.00, cx(sofaX0 + 0.65, 0.20), y1 + 0.61, cz(sofaZ0, 2.00), matSofa, 'f1');
  addBox(0.85, 0.22, 0.16, cx(sofaX0, 0.85), y1 + 0.51, cz(sofaZ0, 0.16), matSofa, 'f1');
  addBox(0.85, 0.22, 0.16, cx(sofaX0, 0.85), y1 + 0.51, cz(sofaZ0 + 1.84, 0.16), matSofa, 'f1');
  addBox(0.18, 0.28, 0.32, cx(sofaX0 + 0.42, 0.18), y1 + 0.54, cz(sofaZ0 + 0.25, 0.32), matCushion, 'f1');
  addBox(0.18, 0.28, 0.32, cx(sofaX0 + 0.42, 0.18), y1 + 0.54, cz(sofaZ0 + 1.43, 0.32), matCushion, 'f1');

  addFace([
    [cx(6.15, 0), fFloor + 0.008, cz(4.25, 0)],
    [cx(7.55, 0), fFloor + 0.008, cz(4.25, 0)],
    [cx(7.55, 0), fFloor + 0.008, cz(6.05, 0)],
    [cx(6.15, 0), fFloor + 0.008, cz(6.05, 0)]
  ], [238, 232, 222], 'f1', { pattern: 'rug', stroke: true });
  addFurn(0.55, 0.36, 0.95, cx(6.65, 0.55), y1 + 0.18, cz(4.68, 0.95), matWood, 'f1', fFloor);

  addBox(0.06, 0.78, 1.35, cx(5.49, 0.06), y1 + 1.15, cz(4.48, 1.35), [32, 35, 42], 'f1');
  addBox(0.24, 0.32, 0.95, cx(8.54 - 0.24, 0.24), y1 + 2.35, cz(2.95, 0.95), [250, 252, 255], 'f1');
  addLabel('거실 (3.3×2.5)', cx(5.4, 3.3), y1 + 1.5, cz(4.0, 2.5), 'f1');

  // ==========================================================================
  // [C] 1층 침실1
  // ==========================================================================
  addFurn(0.45, 0.75, 0.80, cx(0.18, 0.45), y1 + 0.375, cz(3.62, 0.80), matWood, 'f1', fFloor);
  addBox(0.05, 0.65, 0.60, cx(0.20, 0.05), y1 + 1.08, cz(3.72, 0.60), [180, 215, 235], 'f1');

  addFurn(0.70, 2.10, 1.85, cx(0.18, 0.70), y1 + 1.05, cz(4.47, 1.85), matWood, 'f1', fFloor);

  const bedX0 = 3.84 - 2.10, bedZ0 = 6.34 - 1.80;
  addFurn(2.10, 0.25, 1.80, cx(bedX0, 2.10), y1 + 0.125, cz(bedZ0, 1.80), [140, 100, 68], 'f1', fFloor);
  addBox(2.00, 0.24, 1.72, cx(bedX0 + 0.03, 2.00), y1 + 0.37, cz(bedZ0 + 0.04, 1.72), matBed, 'f1');
  addBox(0.70, 0.25, 1.74, cx(bedX0 + 0.30, 0.70), y1 + 0.375, cz(bedZ0 + 0.03, 1.74), matThrow, 'f1');
  addBox(0.12, 0.95, 1.80, cx(3.84 - 0.12, 0.12), y1 + 0.475, cz(bedZ0, 1.80), [140, 100, 68], 'f1');
  addBox(0.38, 0.12, 0.58, cx(3.84 - 0.55, 0.38), y1 + 0.55, cz(bedZ0 + 0.22, 0.58), [255, 255, 255], 'f1');
  addBox(0.38, 0.12, 0.58, cx(3.84 - 0.55, 0.38), y1 + 0.55, cz(bedZ0 + 1.00, 0.58), [255, 255, 255], 'f1');

  addBox(0.24, 0.32, 0.95, cx(3.84 - 0.24, 0.24), y1 + 2.35, cz(4.96, 0.95), [250, 252, 255], 'f1');

  // ==========================================================================
  // [D] 현관 신발장 및 3단 중문(앞/뒤 양면 표시), 화장실1, 다용도실(간이싱크대 절반), 계단
  // ==========================================================================
  addFurn(0.35, 2.10, 1.80, cx(5.34 - 0.35, 0.35), y1 + 1.05, cz(4.25, 1.80), matCab, 'f1', fFloor);
  // 현관 중문 (Z = 4.0m, 앞면과 뒷면 모두 선명하게 보이도록 양면 3단 슬라이딩 중문 배치)
  addThreePanelSlidingDoor(cx(3.96, 1.38), cz(4.0, 0), 1.38, 2.15, y1, 'x', 'f1');

  // [화장실1 내부]
  addFurn(0.65, 0.42, 0.40, cx(1.96, 0.65), y1 + 0.21, cz(1.35, 0.40), matSan, 'f1', fFloor);
  addBox(0.20, 0.78, 0.38, cx(1.96, 0.20), y1 + 0.39, cz(1.36, 0.38), matSan, 'f1');
  addFurn(0.44, 0.80, 0.55, cx(1.96, 0.44), y1 + 0.40, cz(0.55, 0.55), matSan, 'f1', fFloor);
  addBox(0.05, 0.20, 0.05, cx(2.02, 0.05), y1 + 0.90, cz(0.80, 0.05), matChrome, 'f1');
  const shX = cx(3.40, 0.10);
  addBox(0.22, 0.08, 0.10, shX, y1 + 0.95, cz(0.16, 0.10), matChrome, 'f1');
  addBox(0.03, 0.95, 0.04, shX, y1 + 1.48, cz(0.18, 0.04), matChrome, 'f1');
  addBox(0.03, 0.03, 0.28, shX, y1 + 1.95, cz(0.16, 0.28), matChrome, 'f1');
  addBox(0.20, 0.03, 0.20, shX, y1 + 1.93, cz(0.32, 0.20), matChrome, 'f1');

  // [다용도실 내부]
  // 1) 화장실 쪽 벽(X = 3.96m) 상단 코너에 밀착한 세탁기 + 건조기 수직 워시타워
  const wtX0 = 3.96, wtZ0 = 0.16, wtW = 0.70, wtD = 0.76;
  addFurn(wtW, 0.92, wtD, cx(wtX0, wtW), y1 + 0.46, cz(wtZ0, wtD), [245, 247, 250], 'f1', fFloor);
  addBox(0.46, 0.46, 0.04, cx(wtX0 + 0.12, 0.46), y1 + 0.46, cz(wtZ0 + wtD, 0.04), [52, 58, 66], 'f1');
  addFurn(wtW, 0.88, wtD, cx(wtX0, wtW), y1 + 0.92 + 0.44, cz(wtZ0, wtD), [242, 244, 248], 'f1', fFloor);
  addBox(0.46, 0.46, 0.04, cx(wtX0 + 0.12, 0.46), y1 + 0.92 + 0.44, cz(wtZ0 + wtD, 0.04), [42, 46, 54], 'f1');

  // 2) 화장실 쪽 벽(X = 3.96m) 간이싱크대 (기존 대비 절반 크기로 축소: 420mm × 420mm)
  const uSinkX0 = 3.96, uSinkZ0 = 1.15, uSinkW = 0.42, uSinkD = 0.42;
  addFurn(uSinkW, 0.82, uSinkD, cx(uSinkX0, uSinkW), y1 + 0.41, cz(uSinkZ0, uSinkD), matCab, 'f1', fFloor);
  addBox(uSinkW + 0.02, 0.04, uSinkD, cx(uSinkX0, uSinkW + 0.02), y1 + 0.84, cz(uSinkZ0, uSinkD), matTop, 'f1');
  addBox(0.30, 0.02, 0.30, cx(uSinkX0 + 0.06, 0.30), y1 + 0.86, cz(uSinkZ0 + 0.06, 0.30), [165, 172, 180], 'f1');
  addBox(0.04, 0.22, 0.04, cx(uSinkX0 + 0.05, 0.04), y1 + 0.97, cz(uSinkZ0 + 0.21, 0.04), matChrome, 'f1');

  // 2층 올라가는 계단
  const stairW = 0.88;
  const stairX = cx(0.96, stairW);
  for (let s = 0; s < 6; s++) {
    const stepH = 0.22 * (s + 1);
    const stepZ = 1.76 - s * 0.24;
    addBox(stairW, stepH, 0.24, stairX, y1 + stepH / 2, cz(stepZ, 0.24), matWood, 'f1');
  }
  const landingH = 0.22 * 7;
  addBox(stairW, landingH, 0.40, stairX, y1 + landingH / 2, cz(0.16, 0.40), matWood, 'f1');
  addBox(0.74, landingH + 0.22, 0.40, cx(0.16, 0.74), y1 + (landingH + 0.22) / 2, cz(0.16, 0.40), matWood, 'f1');

  addLabel('복도', cx(0.96, 0.94), y1 + 0.5, cz(2.00, 1.50), 'f1');
  addLabel('현관', cx(3.9, 1.5), y1 + 2.3, cz(4.0, 2.5), 'f1');
  addLabel('다용도실', cx(3.9, 1.5), y1 + 1.4, cz(0, 2.0), 'f1');
  addLabel('화장실1', cx(1.9, 2.0), y1 + 1.4, cz(0, 2.0), 'f1');
}