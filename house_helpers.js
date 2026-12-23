// ============================================================================
// [모듈 3] 신축 주택 상세 구조 & 고디테일 가구 배치 (모듈화 & 상세 주석 버전)
// ----------------------------------------------------------------------------
// * 좌표계 기준 (단위: m / 미터)
//   - X축 (가로): 좌측 외벽 끝(0.0m) ~ 우측 외벽 끝(8.7m)  [cx(시작X, 폭)]
//   - Z축 (세로): 뒤쪽 외벽 끝(0.0m) ~ 앞쪽 외벽 끝(6.5m)  [cz(시작Z, 깊이)]
//   - Y축 (높이): 땅바닥(0.0m) -> 기초상단(0.4m) -> 2층바닥(3.4m) -> 2층천장(6.4m)
// ============================================================================

// ============================================================================
// [1] 기본 규격 설정 및 좌표 변환 함수
// ============================================================================
const HOUSE_CONFIG = {
  W: 8.7,          // 건물 전체 가로 폭 (좌측 2층부 5.4m + 우측 1층부 3.3m)
  D: 6.5,          // 건물 전체 세로 깊이 (후면 0.0m ~ 전면 6.5m)
  W_LEFT: 5.4,     // 좌측 2층 구간 가로 폭
  W_RIGHT: 3.3,    // 우측 1층 단층 구간 가로 폭

  H_BASE: 0.4,     // 기초 콘크리트 높이 (40cm)
  H_F1: 2.7,       // 1층 벽체 높이 (2.7m) + 2층 바닥 슬래브 두께(0.3m) = 1층~2층 바닥 간 3.0m
  H_F2: 3.0,       // 2층 층고 (3.0m)
  H_RIDGE: 1.0,    // 2층 박공지붕 용마루 추가 높이
  H_R_SLOPE: 0.75, // 1층 우측 경사지붕 최고점 추가 높이

  WALL_EXT: 0.16,  // 외벽 두께 (16cm)
  WALL_INT: 0.12   // 내벽(칸막이벽) 두께 (12cm)
};

// 좌측 상단(0,0) 기준 좌표를 3D 월드 중심 좌표로 변환하는 헬퍼
function cx(x0, w) { return -HOUSE_CONFIG.W / 2 + x0 + w / 2; }
function cz(z0, d) { return -HOUSE_CONFIG.D / 2 + z0 + d / 2; }


// ============================================================================
// [2] 공통 3D 오브젝트 생성 헬퍼 함수 모음
// ============================================================================

// [2-1] 두께감이 있는 솔리드 경사 지붕 슬래브 생성
function addSolidRoofSlab(x1, y1, x2, y2, zB, zF, thickness, col, layer) {
  const b0 = [x1, y1, zF], b1 = [x2, y2, zF], b2 = [x2, y2, zB], b3 = [x1, y1, zB];
  const t0 = [x1, y1 + thickness, zF], t1 = [x2, y2 + thickness, zF], t2 = [x2, y2 + thickness, zB], t3 = [x1, y1 + thickness, zB];

  addFace([t0, t1, t2, t3], col, layer, { isExt: true }); // 지붕 윗면
  addFace([b3, b2, b1, b0], col, layer, { isExt: true }); // 지붕 아랫면
  addFace([b0, b1, t1, t0], col, layer, { isExt: true }); // 전면 마구리
  addFace([b2, b3, t3, t2], col, layer, { isExt: true }); // 후면 마구리
  addFace([b3, b0, t0, t3], col, layer, { isExt: true }); // 좌측 처마 마구리
  addFace([b1, b2, t2, t1], col, layer, { isExt: true }); // 우측 처마 마구리
}

// [2-2] 다각형 입체 프리즘 생성 (사선 와인더 계단 디딤판용)
function addPolyPrism(pts2D, y0, y1, col, layer) {
  const topPts = pts2D.map(([x, z]) => [x, y1, z]);
  const botPts = [...pts2D].reverse().map(([x, z]) => [x, y0, z]);
  addFace(topPts, col, layer);
  addFace(botPts, col, layer);
  for (let i = 0; i < pts2D.length; i++) {
    const [xA, zA] = pts2D[i];
    const [xB, zB] = pts2D[(i + 1) % pts2D.length];
    addFace([[xA, y0, zA], [xB, y0, zB], [xB, y1, zB], [xA, y1, zA]], col, layer);
  }
}

// [2-3] 3단 슬라이딩 중문 생성 (현관 중문 & 복도-계단하부 중문 공용)
function addThreePanelSlidingDoor(xCenter, zCenter, width, height, yBase, axis, layer) {
  const fCol = [56, 62, 70]; // 다크 그레이 알루미늄 프레임
  const frameT = 0.14;
  const barT = 0.045;
  const panels = 3;

  if (axis === 'z') {
    const zStart = zCenter - width / 2;
    addBox(frameT, barT, width, xCenter, yBase + barT / 2, zCenter, fCol, layer);
    addBox(frameT, barT, width, xCenter, yBase + height - barT / 2, zCenter, fCol, layer);
    addBox(frameT, height, barT, xCenter, yBase + height / 2, zStart + barT / 2, fCol, layer);
    addBox(frameT, height, barT, xCenter, yBase + height / 2, zStart + width - barT / 2, fCol, layer);

    const step = width / panels;
    for (let i = 1; i < panels; i++) {
      addBox(frameT, height, 0.035, xCenter, yBase + height / 2, zStart + step * i, fCol, layer);
    }
    addBox(0.03, height - barT * 2, width - barT * 2, xCenter, yBase + height / 2, zCenter, PAL.glass, layer, { alpha: 0.52 });
    addBox(frameT + 0.03, 0.24, 0.025, xCenter, yBase + Math.min(1.02, height * 0.55), zStart + 0.09, fCol, layer);
  } else {
    const xStart = xCenter - width / 2;
    addBox(width, barT, frameT, xCenter, yBase + barT / 2, zCenter, fCol, layer);
    addBox(width, barT, frameT, xCenter, yBase + height - barT / 2, zCenter, fCol, layer);
    addBox(barT, height, frameT, xStart + barT / 2, yBase + height / 2, zCenter, fCol, layer);
    addBox(barT, height, frameT, xStart + width - barT / 2, yBase + height / 2, zCenter, fCol, layer);

    const step = width / panels;
    for (let i = 1; i < panels; i++) {
      addBox(0.035, height, frameT, xStart + step * i, yBase + height / 2, zCenter, fCol, layer);
    }
    addBox(width - barT * 2, height - barT * 2, 0.03, xCenter, yBase + height / 2, zCenter, PAL.glass, layer, { alpha: 0.52 });
    addBox(0.025, 0.24, frameT + 0.03, xStart + 0.09, yBase + Math.min(1.02, height * 0.55), zCenter, fCol, layer);
  }
}

// [2-4] 실내 일반 여닫이문 & 슬라이딩 도어 생성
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
  } else {
    const leafW = width - 0.08;
    addBox(leafW, doorH - 0.04, 0.04, cx(x0 + 0.04, leafW), yBase + (doorH - 0.04) / 2, zPos, doorColor, layer);
    const hX = opts.hingeRight ? (x0 + 0.10) : (x0 + width - 0.13);
    addBox(0.08, 0.03, 0.07, cx(hX, 0.08), yBase + 1.00, zPos, handleColor, layer);
  }
}

// [2-5] 2층 개방형 안전 난간(상·하부 바 + 수직 살대) 생성
function addRailing(x0, z0, length, axis, yBase, layer) {
  const railH = 0.95;
  const railCol = [68, 72, 78];
  const postStep = 0.28;

  if (axis === 'z') {
    addBox(0.05, 0.04, length, cx(x0, 0), yBase + railH, cz(z0, length), railCol, layer);
    addBox(0.04, 0.03, length, cx(x0, 0), yBase + 0.06, cz(z0, length), railCol, layer);
    const count = Math.max(2, Math.round(length / postStep) + 1);
    for (let i = 0; i < count; i++) {
      const pz = z0 + (length * i) / (count - 1);
      const isEnd = (i === 0 || i === count - 1);
      addBox(isEnd ? 0.045 : 0.022, railH, isEnd ? 0.045 : 0.022, cx(x0, 0), yBase + railH / 2, cz(pz, 0), railCol, layer);
    }
  } else {
    addBox(length, 0.04, 0.05, cx(x0, length), yBase + railH, cz(z0, 0), railCol, layer);
    addBox(length, 0.03, 0.04, cx(x0, length), yBase + 0.06, cz(z0, 0), railCol, layer);
    const count = Math.max(2, Math.round(length / postStep) + 1);
    for (let i = 0; i < count; i++) {
      const px = x0 + (length * i) / (count - 1);
      const isEnd = (i === 0 || i === count - 1);
      addBox(isEnd ? 0.045 : 0.022, railH, isEnd ? 0.045 : 0.022, cx(px, 0), yBase + railH / 2, cz(z0, 0), railCol, layer);
    }
  }
}

// [2-6] 45도 대각선 스탠드 에어컨 생성 (폭 42cm x 깊이 34cm x 높이 182cm)
function addAngledAC(xCenter, zCenter, yBase, layer) {
  const w = 0.42, d = 0.34, h = 1.82;
  const rad = Math.PI / 4;
  const cos = Math.cos(rad), sin = Math.sin(rad);

  function rotPt(lx, lz) {
    return [xCenter + lx * cos - lz * sin, zCenter + lx * sin + lz * cos];
  }

  function addRotPrism(localW, localD, y0, y1, col) {
    const hw = localW / 2, hd = localD / 2;
    const p0 = rotPt(-hw, -hd), p1 = rotPt(hw, -hd), p2 = rotPt(hw, hd), p3 = rotPt(-hw, hd);

    addFace([[p0[0], y1, p0[1]], [p1[0], y1, p1[1]], [p2[0], y1, p2[1]], [p3[0], y1, p3[1]]], col, layer);
    addFace([[p3[0], y0, p3[1]], [p2[0], y0, p2[1]], [p1[0], y0, p1[1]], [p0[0], y0, p0[1]]], col, layer);
    addFace([[p0[0], y0, p0[1]], [p1[0], y0, p1[1]], [p1[0], y1, p1[1]], [p0[0], y1, p0[1]]], col, layer);
    addFace([[p1[0], y0, p1[1]], [p2[0], y0, p2[1]], [p2[0], y1, p2[1]], [p1[0], y1, p1[1]]], col, layer);
    addFace([[p2[0], y0, p2[1]], [p3[0], y0, p3[1]], [p3[0], y1, p3[1]], [p2[0], y1, p2[1]]], col, layer);
    addFace([[p3[0], y0, p3[1]], [p0[0], y0, p0[1]], [p0[0], y1, p0[1]], [p3[0], y1, p3[1]]], col, layer);
  }

  addRotPrism(w, d, yBase, yBase + h, [248, 250, 253]); // 에어컨 본체 화이트 바디
  const vhw = 0.14, vhd = 0.01;
  const vp2 = rotPt(vhw, d / 2 + vhd), vp3 = rotPt(-vhw, d / 2 + vhd);
  const vy0 = yBase + 1.08, vy1 = yBase + 1.66;
  addFace([[vp2[0], vy0, vp2[1]], [vp3[0], vy0, vp3[1]], [vp3[0], vy1, vp3[1]], [vp2[0], vy1, vp2[1]]], [48, 54, 62], layer); // 전면 토출구
}

// [2-7] 외벽에 창문 구멍(개구부)을 뚫어 벽체를 자동 분할 생성하는 헬퍼
function addWallWithOpenings(axis, wallStart, wallLen, wallT, yBase, wallH, fixedCoord, rgb, layer, isExt, openings = []) {
  const sorted = [...openings].sort((a, b) => a.pos - b.pos);
  let cur = wallStart;

  const makeSegment = (segStart, segLen, segY0, segH, isTopSegment = false) => {
    if (segLen <= 0.001 || segH <= 0.001) return;
    const opts = { isExt };
    if (isTopSegment) opts.topRgb = PAL.wallCap;
    if (axis === 'x') {
      addBox(segLen, segH, wallT, cx(segStart, segLen), segY0 + segH / 2, fixedCoord, rgb, layer, opts);
    } else {
      addBox(wallT, segH, segLen, fixedCoord, segY0 + segH / 2, cz(segStart, segLen), rgb, layer, opts);
    }
  };

  for (const op of sorted) {
    makeSegment(cur, op.pos - cur, yBase, wallH, true);
    makeSegment(op.pos, op.len, yBase, op.y0 - yBase, false);
    const opTop = op.y0 + op.h;
    makeSegment(op.pos, op.len, opTop, (yBase + wallH) - opTop, true);
    cur = op.pos + op.len;
  }
  makeSegment(cur, (wallStart + wallLen) - cur, yBase, wallH, true);
}

// [2-8] 4도어 양문형 냉장고 상세 렌더링 헬퍼 (상부 2도어 + 하부 2도어 + 디스펜서)
function addFridge4Door(x, z, yBase = 0.4, layer = 'f1', opts = {}) {
  const w = opts.w || 0.92;
  const d = opts.d || 0.72;
  const h = opts.h || 1.85;
  const facing = opts.facing || 'front';

  const bodyCol    = [72, 76, 84];
  const topDoorCol = opts.topRgb || [236, 233, 226];
  const botDoorCol = opts.botRgb || [198, 202, 208];
  const trimCol    = [48, 52, 60];
  const dispCol    = [32, 36, 44];

  const baseH = 0.06;
  const doorT = 0.045;
  const gap   = 0.022;
  const botH  = (h - baseH) * 0.39;
  const topH  = (h - baseH) - botH - gap;

  const botY  = yBase + baseH + botH / 2;
  const topY  = yBase + baseH + botH + gap + topH / 2;

  if (facing === 'front' || facing === 'back') {
    const dir = (facing === 'front') ? 1 : -1;
    const bodyD = d - doorT;
    const bodyZ = z - dir * (doorT / 2);
    const doorZ = z + dir * (bodyD / 2);
    const halfW = (w - gap * 3) / 2;

    addFurn(w, h - baseH, bodyD, x, yBase + baseH + (h - baseH) / 2, bodyZ, bodyCol, layer);
    addFurn(w - 0.04, baseH, d - 0.03, x, yBase + baseH / 2, z - dir * 0.01, trimCol, layer);

    addFurn(halfW, topH, doorT, x - halfW / 2 - gap / 2, topY, doorZ, topDoorCol, layer);
    addFurn(halfW, topH, doorT, x + halfW / 2 + gap / 2, topY, doorZ, topDoorCol, layer);

    addFurn(halfW, botH, doorT, x - halfW / 2 - gap / 2, botY, doorZ, botDoorCol, layer);
    addFurn(halfW, botH, doorT, x + halfW / 2 + gap / 2, botY, doorZ, botDoorCol, layer);

    addFurn(w - 0.02, gap, 0.02, x, yBase + baseH + botH + gap / 2, doorZ - dir * 0.01, trimCol, layer);
    addFurn(gap, h - baseH - 0.02, 0.02, x, yBase + baseH + (h - baseH) / 2, doorZ - dir * 0.01, trimCol, layer);
    addFurn(0.16, 0.34, 0.015, x - halfW / 2 - gap / 2, topY - 0.05, doorZ + dir * (doorT / 2 + 0.005), dispCol, layer);
    addFurn(0.11, 0.04, 0.018, x - halfW / 2 - gap / 2, topY + 0.16, doorZ + dir * (doorT / 2 + 0.006), [110, 190, 235], layer);

  } else {
    const dir = (facing === 'right') ? 1 : -1;
    const bodyD = d - doorT;
    const bodyX = x - dir * (doorT / 2);
    const doorX = x + dir * (bodyD / 2);
    const halfW = (w - gap * 3) / 2;

    addFurn(bodyD, h - baseH, w, bodyX, yBase + baseH + (h - baseH) / 2, z, bodyCol, layer);
    addFurn(d - 0.03, baseH, w - 0.04, x - dir * 0.01, yBase + baseH / 2, z, trimCol, layer);

    addFurn(doorT, topH, halfW, doorX, topY, z - halfW / 2 - gap / 2, topDoorCol, layer);
    addFurn(doorT, topH, halfW, doorX, topY, z + halfW / 2 + gap / 2, topDoorCol, layer);

    addFurn(doorT, botH, halfW, doorX, botY, z - halfW / 2 - gap / 2, botDoorCol, layer);
    addFurn(doorT, botH, halfW, doorX, botY, z + halfW / 2 + gap / 2, botDoorCol, layer);

    addFurn(0.02, gap, w - 0.02, doorX - dir * 0.01, yBase + baseH + botH + gap / 2, z, trimCol, layer);
    addFurn(0.02, h - baseH - 0.02, gap, doorX - dir * 0.01, yBase + baseH + (h - baseH) / 2, z, trimCol, layer);
    addFurn(0.015, 0.34, 0.16, doorX + dir * (doorT / 2 + 0.005), topY - 0.05, z - halfW / 2 - gap / 2, dispCol, layer);
    addFurn(0.018, 0.04, 0.11, doorX + dir * (doorT / 2 + 0.006), topY + 0.16, z - halfW / 2 - gap / 2, [110, 190, 235], layer);
  }
}

// [2-9] 가구 공통 색상 팔레트 (1층·2층 가구 파일 공용)
const FURN_MAT = {
  cab:    [246, 245, 240],
  top:    [232, 228, 220],
  fridge: [225, 226, 222],
  wood:   [178, 128, 82],
  sofa:   [118, 124, 132],
  cushion:[212, 138, 72],
  bed:    [242, 242, 240],
  throw:  [205, 145, 78],
  san:    [252, 253, 255],
  chrome: [195, 202, 210],
  handle: [62, 68, 76]
};
