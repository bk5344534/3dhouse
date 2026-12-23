// ============================================================================
// [모듈 3-2] 신축 주택 골조·데크·외벽·내벽·창호·지붕 (buildHouse)
// ============================================================================

// ============================================================================
// [메인 빌더] 주택 골조 및 데크/지붕 생성
// ============================================================================
function buildHouse() {
  const C = HOUSE_CONFIG;
  const tExt = C.WALL_EXT;
  const tInt = C.WALL_INT;

  // --------------------------------------------------------------------------
  // [3] 1. 기초 콘크리트(하단 40cm 파벽돌 마감) 및 전면 합성목재 데크
  // --------------------------------------------------------------------------
  const baseBrickRgb = [118, 122, 128]; // 파벽돌 기본 톤 (원하시면 [82, 86, 94] 차콜 계열 등으로 변경 가능)
  addBox(C.W, C.H_BASE, C.D, 0, C.H_BASE / 2, 0, baseBrickRgb, 'base', {
    pattern: 'brick',
    topRgb: PAL.concrete
  });

  const deckH = C.H_BASE - 0.03; // 데크 마감 높이 (0.37m)
  const zFrontWall = C.D / 2;    // 건물 전면 외벽선 (Z = 6.5m 지점)

  // [3-2] 좌측 휠체어/유모차 경사로 (X: 1.0 ~ 3.0m, 전면 돌출 1.0m)
  const rampX0 = -C.W / 2 + 1.0, rampX1 = -C.W / 2 + 3.0;
  const rampZ0 = zFrontWall, rampZ1 = zFrontWall + 1.0;
  addFace([[rampX0, 0.02, rampZ1], [rampX1, deckH, rampZ1], [rampX1, deckH, rampZ0], [rampX0, 0.02, rampZ0]], PAL.deck, 'base', { pattern: 'deck' });
  addFace([[rampX0, 0.0, rampZ1], [rampX1, 0.0, rampZ1], [rampX1, deckH, rampZ1]], PAL.deck, 'base');
  addFace([[rampX1, 0.0, rampZ0], [rampX0, 0.0, rampZ0], [rampX1, deckH, rampZ0]], PAL.deck, 'base');
  addFace([[rampX1, 0.0, rampZ1], [rampX1, 0.0, rampZ0], [rampX1, deckH, rampZ0], [rampX1, deckH, rampZ1]], PAL.deck, 'base');

  // [3-3] 중앙 현관 앞 데크(Z 1.0m 유지) & 2단 계단(각 단 Z폭 0.25m) (X: 3.0 ~ 5.2m)
  const midW = 2.2, midX = cx(3.0, midW), midDeckD = 1.0;
  const stepD = 0.25;
  addBox(midW, deckH, midDeckD, midX, deckH / 2, zFrontWall + midDeckD / 2, PAL.deck, 'base', { topPattern: 'deck' });
  for (let i = 0; i < 2; i++) {
    const sH = deckH * ((2 - i) / 3);
    addBox(midW, sH, stepD, midX, sH / 2, zFrontWall + midDeckD + stepD / 2 + i * stepD, PAL.deck, 'base');
  }

// [3-4] 우측 거실 앞 메인 데크(가로 3.1m -> 3.0m) & 우측면 2단 계단(각 단 X폭 0.20m -> 0.25m)
  const rightDeckD = 1.5;
  const rightDeckX0 = 5.2;
  const rightDeckW = 3.0;
  const rightStepX = 0.25;
  addBox(rightDeckW, deckH, rightDeckD, cx(rightDeckX0, rightDeckW), deckH / 2, zFrontWall + rightDeckD / 2, PAL.deck, 'base', { topPattern: 'deck' });
  for (let i = 0; i < 2; i++) {
    const sH = deckH * ((2 - i) / 3);
    addBox(rightStepX, sH, rightDeckD, cx(rightDeckX0 + rightDeckW + i * rightStepX, rightStepX), sH / 2, zFrontWall + rightDeckD / 2, PAL.deck, 'base');
  }

// --------------------------------------------------------------------------
  // [4] 2. 1층 바닥, 외벽, 내벽 및 창호
  // --------------------------------------------------------------------------
  const y1 = C.H_BASE;          // 1층 바닥 기준 높이 (0.4m)
  const h1 = C.H_F1;            // 1층 벽체 높이 (2.7m)
  const slab1to2 = 0.30;        // 1층 천장 ~ 2층 바닥 슬래브 두께 (0.3m) -> 바닥 간 총 3.0m
  const y1Mid = y1 + h1 / 2;
  const doorH = 2.10;           // 실내 방문 표준 높이 (2.1m)
  const headerH = h1 - doorH;   // 문 상부 인방벽 높이 (2.7 - 2.1 = 0.6m)

  // [4-1] 1층 바닥재 (전체 오크 강마루 + 습식/현관 구역 그레이 포세린 타일)
  addBox(C.W - tExt, 0.04, C.D - tExt, 0, y1 + 0.02, 0, PAL.wood, 'f1', { topPattern: 'wood' });

  // [주방바닥1: 그레이 포세린 타일] (주방바닥2 선택 시 숨겨져 아래 전체 오크 강마루가 그대로 노출됨)
  const kTileMesh = addBox(3.14, 0.05, 1.94, cx(5.4, 3.14), y1 + 0.025, cz(0.16, 1.94), PAL.tile, 'f1', { topPattern: 'tile' });
  if (typeof kitchenFloorGroups !== 'undefined') {
    kitchenFloorGroups.opt1.add(kTileMesh);
  }

  addBox(3.5, 0.05, 2.0, cx(1.9, 3.5), y1 + 0.025, cz(0, 2.0), PAL.tile, 'f1', { topPattern: 'tile' });       // 화장실1 + 다용도실 타일
  addBox(0.9 - tExt, 0.05, 1.5, cx(0, 0.9), y1 + 0.025, cz(2.0, 1.5), PAL.tile, 'f1', { topPattern: 'tile' }); // 계단 하부 보일러실 타일
  addBox(1.5, 0.05, 2.5, cx(3.9, 1.5), y1 + 0.025, cz(4.0, 2.5), PAL.tile, 'f1', { topPattern: 'tile' });      // 현관 타일

  // [4-2] 1층 외벽 (좌측·현관 2.7m + 거실·주방 구역 +0.30m 상향하여 3.0m 맞춤)
  const fZ1 = cz(C.D - tExt / 2, 0);
  const bZ1 = cz(tExt / 2, 0);
  const hRoom1 = h1 + slab1to2; // 거실·주방 벽체 높이 (2.7 + 0.3 = 3.0m)

  // 후면 외벽: 좌측·중앙(2.7m) + 주방 구역(X: 5.4~8.7m, 3.0m 상향)
  addWallWithOpenings('x', 0, 5.4, tExt, y1, h1, bZ1, PAL.stucco, 'f1', true, [
    { pos: 2.06, len: 0.50, y0: y1 + 1.40, h: 0.50 },
    { pos: 4.06, len: 0.50, y0: y1 + 1.40, h: 0.50 }
  ]);
  addWallWithOpenings('x', 5.4, 3.3, tExt, y1, hRoom1, bZ1, PAL.stucco, 'f1', true, [
    { pos: 7.125, len: 1.00, y0: y1 + 1.55 - 0.50 / 2, h: 0.50 }
  ]);

  // 좌측 외벽(2.7m) & 우측 외벽(거실·주방 3.0m 상향)
  addWall(tExt, h1, C.D, cx(0, tExt), y1Mid, 0, PAL.stucco, 'f1', true);
  addWall(tExt, hRoom1, C.D, cx(C.W - tExt, tExt), y1 + hRoom1 / 2, 0, PAL.stucco, 'f1', true);

  // 전면 외벽: 침실·현관(2.7m) + 거실 구역(X: 5.4~8.7m, 3.0m 상향, 거실창 하단 0.10m 하향 확장 -> 2.3m x 2.4m)
  addWallWithOpenings('x', 0, 3.9, tExt, y1, h1, fZ1, PAL.stucco, 'f1', true, [
    { pos: 1.1, len: 1.8, y0: y1 + 1.20, h: 1.2 } // 1층 침실 전면창 개구부 하단 1.20m로 상향
  ]);
  addWallWithOpenings('x', 5.4, 3.3, tExt, y1, hRoom1, fZ1, PAL.stucco, 'f1', true, [
    { pos: 5.90, len: 2.3, y0: y1 + 0.10, h: 2.40 }
  ]);
  addWall(1.5, headerH, tExt, cx(3.9, 1.5), y1 + doorH + headerH / 2, fZ1, PAL.stucco, 'f1', true);
  addWall(0.10, doorH, tExt, cx(3.90, 0.10), y1 + doorH / 2, fZ1, PAL.stucco, 'f1', true);
  addWall(0.45, doorH, tExt, cx(4.95, 0.45), y1 + doorH / 2, fZ1, PAL.stucco, 'f1', true);

  // [4-3] 1층 계단 중앙 칸막이벽 & 보일러실 3단 슬라이딩 중문 (1층 벽체 높이 2.7m 기준)
  {
    const wCol = (typeof PAL !== 'undefined' && PAL.wallInt) ? PAL.wallInt : [250, 249, 246];
    const xP = cx(0.90, 0);
    const zTurn = cz(1.00, 0);
    const z0 = cz(2.00, 0);
    const z1 = cz(3.50, 0);

    const doorH_Boiler = 2.10; // 일반 실내 방문과 동일한 높이 (2.10m)
    const yDoorTop = y1 + doorH_Boiler;
    const yTop = y1 + h1;      // 1층 벽체 상단 (y1 + 2.70m)

    // 1) Z=1.0~2.0m 구간: 계단 사이 칸막이벽 하단을 바닥(y1)까지 내려 공중 뜸 현상 제거
    addFace([[xP - tInt / 2, y1, zTurn], [xP - tInt / 2, y1, z0], [xP - tInt / 2, yTop, z0], [xP - tInt / 2, yTop, zTurn]], wCol, 'f1');
    addFace([[xP + tInt / 2, y1, z0], [xP + tInt / 2, y1, zTurn], [xP + tInt / 2, yTop, zTurn], [xP + tInt / 2, yTop, z0]], wCol, 'f1');
    addFace([[xP - tInt / 2, y1, zTurn], [xP + tInt / 2, y1, zTurn], [xP + tInt / 2, y1, z0], [xP - tInt / 2, y1, z0]], wCol, 'f1');
    addFace([[xP - tInt / 2, y1, zTurn], [xP - tInt / 2, yTop, zTurn], [xP + tInt / 2, yTop, zTurn], [xP + tInt / 2, y1, zTurn]], wCol, 'f1');

    // 2) Z=2.0~3.5m 구간: 중문(높이 2.10m) 위쪽 빈 공간을 채우는 상부 인방 벽체 (yTop까지 정확히 연결)
    const upperWallH = yTop - yDoorTop;
    addWall(tInt, upperWallH, 1.50, xP, yDoorTop + upperWallH / 2, cz(2.00, 1.50), wCol, 'f1', false, { topRgb: PAL.wallCap });

    // 3) 보일러실 3단 슬라이딩 중문 (일반 문 높이 2.10m)
    if (typeof addThreePanelSlidingDoor === 'function') {
      addThreePanelSlidingDoor(xP, cz(2.00, 1.50), 1.50, doorH_Boiler, y1, 'z', 'f1');
    }
  }

  // [4-4] 1층 화장실1 & 다용도실 구획 내벽 및 출입문 (주방·거실 경계벽 +0.30m 상향)
  addWall(tInt, h1, 2.0, cx(1.90, 0), y1Mid, cz(0, 2.0), PAL.wallInt, 'f1');
  addWall(tInt, h1, 2.0, cx(3.90, 0), y1Mid, cz(0, 2.0), PAL.wallInt, 'f1');

  const xUtilWall = cx(5.40, 0);
  addWall(tInt, hRoom1, 1.05, xUtilWall, y1 + hRoom1 / 2, cz(0, 1.05), PAL.wallInt, 'f1');
  addWall(tInt, hRoom1 - doorH, 0.80, xUtilWall, y1 + doorH + (hRoom1 - doorH) / 2, cz(1.05, 0.80), PAL.wallInt, 'f1');
  addInteriorDoor(xUtilWall, 1.05, 0.80, y1, 'f1', { axis: 'z', hingeBottom: true });
  addWall(tInt, hRoom1, 0.15, xUtilWall, y1 + hRoom1 / 2, cz(1.85, 0.15), PAL.wallInt, 'f1');

  const zBathWall = cz(2.0, 0);
  addWall(1.00, h1, tInt, cx(1.90, 1.00), y1Mid, zBathWall, PAL.wallInt, 'f1');
  addWall(1.00, headerH, tInt, cx(2.90, 1.00), y1 + doorH + headerH / 2, zBathWall, PAL.wallInt, 'f1');
  addInteriorDoor(2.90, zBathWall, 1.00, y1, 'f1', {
    type: 'sliding',
    railX0: 1.95,
    railW: 1.95,
    openOffset: 0.0,
    handleRight: true
  });
  addWall(1.50, h1, tInt, cx(3.90, 1.50), y1Mid, zBathWall, PAL.wallInt, 'f1');

  // [4-5] 1층 침실1(안방) & 현관 구획 내벽 및 출입문
  const zBedWall = cz(3.5, 0);
  addWall(2.95, h1, tInt, cx(0, 2.95), y1Mid, zBedWall, PAL.wallInt, 'f1');
  addWall(0.85, headerH, tInt, cx(2.95, 0.85), y1 + doorH + headerH / 2, zBedWall, PAL.wallInt, 'f1');
  addInteriorDoor(2.95, zBedWall, 0.85, y1, 'f1', { hingeRight: true });
  addWall(0.10, h1, tInt, cx(3.80, 0.10), y1Mid, zBedWall, PAL.wallInt, 'f1');

  addWall(tInt, h1, 3.0, cx(3.9, 0), y1Mid, cz(3.5, 3.0), PAL.wallInt, 'f1');
  addWall(tInt, h1, 2.5, cx(5.4, 0), y1Mid, cz(4.0, 2.5), PAL.wallInt, 'f1');
  addWall(1.5, headerH, tInt, cx(3.9, 1.5), y1 + doorH + headerH / 2, cz(4.0, 0), PAL.wallInt, 'f1');

  // [4-6] 1층 창호 및 외부 출입문
  addWindow(1.8, 1.2, tExt + 0.05, cx(1.1, 1.8), y1 + 1.80, fZ1, 'f1', 2);       // 1층 침실 전면창 (바닥에서 하단 1.20m 높이)
  addBox(0.95, 2.10, tExt + 0.04, cx(4.0, 0.95), y1 + 1.05, fZ1, PAL.door, 'f1'); // 1층 현관 출입문
  addBox(0.04, 0.24, tExt + 0.14, cx(4.09, 0.04), y1 + 1.02, fZ1, [56, 62, 70], 'f1'); // 1층 현관 출입문 손잡이
  addWindow(2.3, 2.4, tExt + 0.05, cx(5.90, 2.3), y1 + 1.30, fZ1, 'f1', 2);     // 1층 거실 대형창 (2.3m x 2.4m)

  addWindow(0.5, 0.5, tExt + 0.05, cx(2.06, 0.5), y1 + 1.65, bZ1, 'f1', 2);      // 1층 배면 좌측 소형창 (침실/다용도실 측)
  addWindow(0.5, 0.5, tExt + 0.05, cx(4.06, 0.5), y1 + 1.65, bZ1, 'f1', 2);      // 1층 배면 중앙 소형창 (욕실/복도 측)
  addWindow(1.0, 0.5, tExt + 0.05, cx(7.125, 1.0), y1 + 1.55, bZ1, 'f1', 2);     // 1층 주방 창문 (벽체 개구부에 맞춰 +0.15m 상향)


// --------------------------------------------------------------------------
  // [5] 3. 1·2층 사이 천장(벽체 동일 색상, ㄱ자 계단 개구부 제외) 및 2층 바닥 슬래브
  // --------------------------------------------------------------------------
  const y2 = y1 + h1 + slab1to2; // 2층 바닥 상단 (y1 + 2.70 + 0.30 = y1 + 3.00m)
  const h2 = C.H_F2;
  const y2Mid = y2 + h2 / 2;
  const w2 = C.W_LEFT;           // 5.40m (외벽 끝 0.0m ~ 현관·다용도실 벽체 끝선 5.40m)
  const slabY = y2 - slab1to2 / 2;
  const slabOpts = { topRgb: PAL.wallCap };

  // 1층 천장 ~ 2층 바닥 사이 슬래브 (ㄱ자 계단 올라오는 공간 개방, 나머지 X:0~5.4m / Z:0~6.5m 덮음)
  addBox(0.16, slab1to2, C.D, cx(0.00, 0.16), slabY, cz(0.00, C.D), PAL.wallInt, 'f2', slabOpts);               // 좌측 끝 스트립 (X: 0.00~0.16m)
  addBox(1.68, slab1to2, 0.16, cx(0.16, 1.68), slabY, cz(0.00, 0.16), PAL.wallInt, 'f2', slabOpts);              // 후면 여백 스트립 (X: 0.16~1.84m, Z: 0.00~0.16m)
  addBox(0.94, slab1to2, C.D - 2.00, cx(0.90, 0.94), slabY, cz(2.00, C.D - 2.00), PAL.wallInt, 'f2', slabOpts); // 계단 우측 전방 (X: 0.90~1.84m, Z: 2.00~6.50m)
  addBox(0.74, slab1to2, C.D - 3.50, cx(0.16, 0.74), slabY, cz(3.50, C.D - 3.50), PAL.wallInt, 'f2', slabOpts); // 계단 좌측 전방 (X: 0.16~0.90m, Z: 3.50~6.50m)
  addBox(w2 - 1.84, slab1to2, C.D, cx(1.84, w2 - 1.84), slabY, cz(0.00, C.D), PAL.wallInt, 'f2', slabOpts);       // 우측 구역 슬래브 (X: 1.84~5.40m)

  // 2층 실내 바닥 마감재 (오크 강마루 + 욕실 타일)
  addBox(w2 - tExt, 0.04, C.D - 3.50 - tExt / 2, cx(tExt / 2, w2 - tExt), y2 + 0.02, cz(3.50, C.D - 3.50 - tExt / 2), PAL.wood, 'f2', { topPattern: 'wood' });
  addBox(w2 - 0.90 - tExt / 2, 0.04, 2.50, cx(0.90, w2 - 0.90 - tExt / 2), y2 + 0.02, cz(1.00, 2.50), PAL.wood, 'f2', { topPattern: 'wood' });
  addBox(w2 - 1.96 - tExt / 2, 0.04, 0.84, cx(1.96, w2 - 1.96 - tExt / 2), y2 + 0.02, cz(0.16, 0.84), PAL.wood, 'f2', { topPattern: 'wood' });
  addBox(w2 - 3.60 - tExt / 2, 0.04, 1.50 - tExt / 2, cx(3.60, w2 - 3.60 - tExt / 2), y2 + 0.02, cz(tExt / 2, 1.50 - tExt / 2), PAL.tile, 'f2', { topPattern: 'tile' });

  // 2층 후면 외벽 및 개구부
  addWallWithOpenings('x', 0, w2, tExt, y2, h2, bZ1, PAL.stucco, 'f2', true, [
    { pos: 2.25, len: 1.00, y0: y2 + 1.40 - 0.50 / 2, h: 0.50 },
    { pos: 4.50, len: 0.50, y0: y2 + 1.50, h: 0.50 }
  ]);

  // 2층 좌측 외벽
  addWall(tExt, h2, C.D, cx(0, tExt), y2Mid, 0, PAL.stucco, 'f2', true);

  // 2층 전면 외벽 및 개구부 (2층 침실 전면창 하단 1.20m로 상향)
  addWallWithOpenings('x', 0, w2, tExt, y2, h2, fZ1, PAL.stucco, 'f2', true, [
    { pos: 1.1, len: 1.8, y0: y2 + 1.20, h: 1.2 },
    { pos: 3.75, len: 1.0, y0: y2 + 0.75, h: 1.2 }
  ]);

  // 2층 우측 외벽 및 개구부
  addWallWithOpenings('z', 0, C.D, tExt, y2, h2, cx(w2 - tExt / 2, 0), PAL.stucco, 'f2', true, [
    { pos: 2.37, len: 1.00, y0: y2 + 1.125, h: 1.00 }
  ]);

  // 2층 난간
  addRailing(0.90, 1.00, 1.06, 'x', y2, 'f2');
  addRailing(1.96, 0.16, 0.84, 'z', y2, 'f2');
  addRailing(0.90, 1.00, 2.50, 'z', y2, 'f2');

  // 2층 내벽 및 문
  addWall(tInt, h2, 1.50, cx(3.6, 0), y2Mid, cz(0, 1.50), PAL.wallInt, 'f2');
  addWall(0.25, h2, tInt, cx(3.6, 0.25), y2Mid, cz(1.50, 0), PAL.wallInt, 'f2');
  addWall(0.80, h2 - doorH, tInt, cx(3.85, 0.80), y2 + doorH + (h2 - doorH) / 2, cz(1.50, 0), PAL.wallInt, 'f2');
  addInteriorDoor(3.85, cz(1.50, 0), 0.80, y2, 'f2', { hingeRight: false });
  addWall(0.60, h2, tInt, cx(4.65, 0.60), y2Mid, cz(1.50, 0), PAL.wallInt, 'f2');

  // 2층 창호
  addWindow(1.8, 1.2, tExt + 0.05, cx(1.1, 1.8), y2 + 1.80, fZ1, 'f2', 2);       // 2층 침실 전면창 (바닥에서 하단 1.20m 높이로 상향)
  addWindow(1.0, 1.2, tExt + 0.05, cx(3.75, 1.0), y2 + 1.35, fZ1, 'f2', 1);      // 2층 전면 우측 소방창
  addWindow(1.0, 0.5, tExt + 0.05, cx(2.25, 1.0), y2 + 1.40, bZ1, 'f2', 2);      // 2층 배면 싱크대 창문
  addWindow(0.5, 0.5, tExt + 0.05, cx(4.50, 0.5), y2 + 1.75, bZ1, 'f2', 2);      // 2층 배면 화장실 소형창
  addWindow(tExt + 0.05, 1.00, 1.00, cx(w2 - tExt / 2, 0), y2 + 1.625, cz(2.37, 1.00), 'f2', 2); // 2층 우측 외벽 창문

  // --------------------------------------------------------------------------
  // [6] 4. 지붕 구조 (2층 박공지붕 + 1층 우측 단면 경사지붕)
  // --------------------------------------------------------------------------
  const yTop2 = y2 + h2;
  const yTop1 = y1 + h1 + slab1to2;
  const ov = 0.35;
  const xL0 = -C.W / 2, xMid = xL0 + C.W_LEFT, xR1 = C.W / 2;
  const zB = -C.D / 2, zF = C.D / 2;
  const rT = 0.25, zB_ov = zB - ov, zF_ov = zF + ov;

  const xRidge = (xL0 + xMid) / 2;
  const yRidge = yTop2 + C.H_RIDGE;
  addFace([[xL0, yTop2, zF], [xMid, yTop2, zF], [xRidge, yRidge, zF]], PAL.stucco, 'roof', { isExt: true });
  addFace([[xMid, yTop2, zB], [xL0, yTop2, zB], [xRidge, yRidge, zB]], PAL.stucco, 'roof', { isExt: true });
  addSolidRoofSlab(xL0 - ov, yTop2 - 0.05, xRidge, yRidge, zB_ov, zF_ov, rT, PAL.roof, 'roof');
  addSolidRoofSlab(xRidge, yRidge, xMid + ov, yTop2 - 0.05, zB_ov, zF_ov, rT, PAL.roof, 'roof');

  const ySlopeHigh = yTop1 + C.H_R_SLOPE;
  addFace([[xMid, yTop1, zF], [xR1, yTop1, zF], [xMid, ySlopeHigh, zF]], PAL.stucco, 'roof', { isExt: true });
  addFace([[xR1, yTop1, zB], [xMid, yTop1, zB], [xMid, ySlopeHigh, zB]], PAL.stucco, 'roof', { isExt: true });
  addSolidRoofSlab(xMid, ySlopeHigh, xR1 + ov, yTop1 - 0.08, zB_ov, zF_ov, rT, PAL.roof, 'roof');

  // --------------------------------------------------------------------------
  // [7] 5. 실내 가구 및 설비 배치 호출
  // --------------------------------------------------------------------------
  if (typeof buildFurnitureF1 === 'function') buildFurnitureF1(y1, y2);
  if (typeof buildFurnitureF2 === 'function') buildFurnitureF2(y2);
}
