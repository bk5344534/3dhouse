// ============================================================================
// [모듈 2] 외부 대지 및 주변 건물 배치 (기존건물 40cm 기초·지붕 겹침 해결·창호 재배치)
// ============================================================================
const SITE_CONFIG = {
  // 좌측 기존 건물 (가로 12.0m x 세로 6.0m + 좌측 전면 1.0m 돌출, 전·후면 경사 박공지붕)
  house1GapLeft: 2.2,     // 신축건물 좌측 외벽과의 이격 거리
  house1FrontOffset: 2.0, // 신축건물 전면선 대비 앞으로 2.0m 돌출 (기존 0.0 -> 2.0)
  house1W: 12.0,          // 전체 가로 폭 (12000)
  house1D: 6.0,           // 우측 메인 세로 폭 (6000)
  house1BumpW: 3.8,       // 좌측 전면 돌출부 가로 폭
  house1BumpD: 1.0,       // 좌측 전면 돌출부 깊이 (1000)
  house1BaseH: 0.40,      // 기존건물 콘크리트 기초 높이 (40cm)
  house1WallH: 3.00,      // 기초 위 벽체 높이 (3.0m)
  house1RidgeH: 1.30,     // 전·후면 박공 용마루 추가 높이

  // 우측 창고 (가로 3m x 세로 6m, 우측 하향 사선지붕)
  shedGapRight: 0.5,
  shedW: 3.0,
  shedD: 6.0,
  shedHLeft: 3.0,         // 창고 좌측(높은 쪽) 벽체 높이
  shedHRight: 2.3,        // 창고 우측(낮아지는 쪽) 벽체 높이
  shedWallT: 0.16         // 창고 외벽 두께
};

// 창고 내부 선반 배치 데이터 (기본 4단, 크기 1.5m x 0.6m x 총 5개 배치)
// (창고 좌측 상단 모서리 기준 로컬 좌표: x는 0~3.0m, z는 0~6.0m)
const SHED_SHELVES = [
  // 1. 맞은편 뒤쪽 짧은 벽 중앙 (가로 배치: 1.5m x 0.6m)
  { name: '후면 중앙 선반',     x: 0.75, z: 0.18, w: 1.50, d: 0.60, h: 1.85, tiers: 4 },

  // 2. 왼쪽 긴 벽 2개 (세로 배치: 0.6m x 1.5m)
  { name: '좌측 상단 선반',     x: 0.18, z: 0.95, w: 0.60, d: 1.50, h: 1.85, tiers: 4 },
  { name: '좌측 하단 선반',     x: 0.18, z: 2.75, w: 0.60, d: 1.50, h: 1.85, tiers: 4 },

  // 3. 오른쪽 창문(Z: 2.5~3.5m) 기준 위·아래 각 1개 (세로 배치: 0.6m x 1.5m)
  { name: '우측 창문 위 선반',  x: 2.22, z: 0.90, w: 0.60, d: 1.50, h: 1.85, tiers: 4 },
  { name: '우측 창문 아래 선반', x: 2.22, z: 3.60, w: 0.60, d: 1.50, h: 1.85, tiers: 4 }
];

// 전·후면(Z축)으로 경사져 떨어지는 박공지붕 슬래브 생성 헬퍼 (정점 교차 버그 수정 완료)
function addRoofSlopeZ(x0, x1, z0, y0, z1, y1, thick, rgb, layer) {
  const top = [
    [x0, y0 + thick, z0],
    [x1, y0 + thick, z0],
    [x1, y1 + thick, z1],
    [x0, y1 + thick, z1]
  ];
  const bot = [
    [x0, y0, z0],
    [x0, y1, z1],
    [x1, y1, z1],
    [x1, y0, z0]
  ];
  addFace(top, rgb, layer);
  addFace(bot, rgb, layer);
  addFace([[x0, y0, z0], [x1, y0, z0], [x1, y0 + thick, z0], [x0, y0 + thick, z0]], rgb, layer); // 용마루 마구리면
  addFace([[x1, y1, z1], [x0, y1, z1], [x0, y1 + thick, z1], [x1, y1 + thick, z1]], rgb, layer); // 처마 끝면
  addFace([[x0, y0, z0], [x0, y0 + thick, z0], [x0, y1 + thick, z1], [x0, y1, z1]], rgb, layer); // 좌측 측면
  addFace([[x1, y1, z1], [x1, y1 + thick, z1], [x1, y0 + thick, z0], [x1, y0, z0]], rgb, layer); // 우측 측면
}

function buildSite() {
  const W = HOUSE_CONFIG.W;
  const D = HOUSE_CONFIG.D;

  // 1. 마당/대지 바닥
  addFace([[-28, 0, -18], [22, 0, -18], [22, 0, 22], [-28, 0, 22]], PAL.ground, 'site', false, 1.0, false);

  // 2m 그리드선
  for (let x = -24; x <= 18; x += 2) {
    addFace([[x, 0.01, -14], [x + 0.03, 0.01, -14], [x + 0.03, 0.01, 18], [x, 0.01, 18]], [195, 200, 192], 'site', false, 0.6, false);
  }
  for (let z = -14; z <= 18; z += 2) {
    addFace([[-24, 0.01, z], [18, 0.01, z], [18, 0.01, z + 0.03], [-24, 0.01, z + 0.03]], [195, 200, 192], 'site', false, 0.6, false);
  }

  // --------------------------------------------------------------------------
  // 2. 좌측 기존 건물 (40cm 기초 + 3.0m 벽체 + 전·후면 경사 박공지붕 + 현관·창호)
  // --------------------------------------------------------------------------
  const h1X1 = -W / 2 - SITE_CONFIG.house1GapLeft;         // 기존건물 우측 외벽 X선
  const h1X0 = h1X1 - SITE_CONFIG.house1W;                // 기존건물 좌측 외벽 X선
  const h1X  = (h1X0 + h1X1) / 2;
  const h1ZF = D / 2 + SITE_CONFIG.house1FrontOffset;     // 우측 6.0m 본체 전면 Z선
  const h1ZB = h1ZF - SITE_CONFIG.house1D;                // 후면 Z선
  const h1Z  = (h1ZB + h1ZF) / 2;                         // 박공 용마루 중심 Z선

  const bumpW  = SITE_CONFIG.house1BumpW;
  const bumpD  = SITE_CONFIG.house1BumpD;
  const bumpZF = h1ZF + bumpD;                            // 좌측 돌출부 전면 Z선
  const bumpX1 = h1X0 + bumpW;                            // 좌측 돌출부 우측 꺾임 X선

  const baseH   = SITE_CONFIG.house1BaseH;                // 0.40m (기초)
  const wallH   = SITE_CONFIG.house1WallH;                // 3.00m (벽체)
  const h1Top   = baseH + wallH;                          // 3.40m (처마 높이)
  const h1Ridge = h1Top + SITE_CONFIG.house1RidgeH;       // 4.70m (용마루 높이)
  const h1Ov    = 0.25;
  const h1RoofCol = [130, 138, 148];

  // [2-1] 기존건물 콘크리트 기초 (높이 40cm)
  addBox(SITE_CONFIG.house1W, baseH, SITE_CONFIG.house1D, h1X, baseH / 2, h1Z, PAL.concrete, 'site');
  addBox(bumpW, baseH, bumpD, h1X0 + bumpW / 2, baseH / 2, h1ZF + bumpD / 2, PAL.concrete, 'site');

  // [2-2] 기존건물 1층 외벽 (메인 본체 3.0m + 좌측 전면 돌출부는 지붕 경사 높이에 맞춰 낮춤)
  const wallMidY = baseH + wallH / 2;
  addBox(SITE_CONFIG.house1W, wallH, SITE_CONFIG.house1D, h1X, wallMidY, h1Z, PAL.house1, 'site');

  // 지붕 경사율 및 돌출부 전면(bumpZF)에서의 지붕 처마 아랫면 높이 계산
  const slopeRatio = (h1Ridge - (h1Top - 0.05)) / (h1ZF + h1Ov - h1Z);
  const bumpTop    = h1Ridge - slopeRatio * (bumpZF - h1Z) - 0.02; // 지붕 아랫면보다 2cm 아래로 밀착
  const bumpWallH  = bumpTop - baseH;
  addBox(bumpW, bumpWallH, bumpD, h1X0 + bumpW / 2, baseH + bumpWallH / 2, h1ZF + bumpD / 2, PAL.house1, 'site');

  // [2-3] 좌·우측면 삼각 박공 벽체 및 돌출부 측면 경사 마감 (지붕 위로 튀어나옴 방지)
  // 우측면 삼각 박공 (Z: h1ZB ~ h1ZF)
  addFace([[h1X1, h1Top, h1ZF], [h1X1, h1Top, h1ZB], [h1X1, h1Ridge, h1Z]], PAL.house1, 'site', { isExt: true });
  // 좌측면 본체 삼각 박공 (Z: h1ZB ~ h1ZF)
  addFace([[h1X0, h1Top, h1ZB], [h1X0, h1Top, h1ZF], [h1X0, h1Ridge, h1Z]], PAL.house1, 'site', { isExt: true });
  // 좌측면 돌출부 연장 구간(h1ZF ~ bumpZF) 상부 삼각 경사 마감
  addFace([[h1X0, bumpTop, bumpZF], [h1X0, h1Top, h1ZF], [h1X0, bumpTop, h1ZF]], PAL.house1, 'site', { isExt: true });
  // 돌출부 우측면(bumpX1) 상부 삼각 경사 마감
  addFace([[bumpX1, bumpTop, bumpZF], [bumpX1, bumpTop, h1ZF], [bumpX1, h1Top, h1ZF]], PAL.house1, 'site', { isExt: true });

  // [2-4] 전·후면 경사 박공지붕 슬래브 (단일 슬래브, 뒤집힘 없음)
  // 후면 사선 지붕
  addRoofSlopeZ(h1X0 - h1Ov, h1X1 + h1Ov, h1Z, h1Ridge, h1ZB - h1Ov, h1Top - 0.05, 0.20, h1RoofCol, 'site');
  // 전면 우측 본체 사선 지붕
  addRoofSlopeZ(bumpX1, h1X1 + h1Ov, h1Z, h1Ridge, h1ZF + h1Ov, h1Top - 0.05, 0.20, h1RoofCol, 'site');
  // 전면 좌측 돌출부 연장 사선 지붕 (동일 경사각으로 돌출부 처마까지 연장)
  const yBumpEave = h1Ridge - slopeRatio * (bumpZF + h1Ov - h1Z);
  addRoofSlopeZ(h1X0 - h1Ov, bumpX1, h1Z, h1Ridge, bumpZF + h1Ov, yBumpEave, 0.20, h1RoofCol, 'site');

// [2-5] 기존건물 외벽 현관문 및 창호 배치 (벽체 바닥 Y = baseH = 0.40m 기준)
  // ① 현관 방화문 (기존 대비 X축 음수 방향 -0.50m 이동: bumpX1 + 0.85)
  const h1DoorX = bumpX1 + 0.85;
  addBox(1.06, 2.14, 0.08, h1DoorX, baseH + 1.07, h1ZF + 0.01, PAL.frame, 'site');           // 현관 문틀
  addBox(0.96, 2.08, 0.06, h1DoorX, baseH + 1.04, h1ZF + 0.03, PAL.door, 'site');            // 현관 문짝
  addBox(0.04, 0.22, 0.12, h1DoorX + 0.36, baseH + 1.02, h1ZF + 0.05, [55, 60, 68], 'site'); // 현관 손잡이

  // ② 거실 대형창 (위아래 10cm씩 확장 -> 폭 2.0m x 높이 2.2m, 벽체 바닥에서 0.20m 띄움 -> 중심 Y = baseH + 1.30)
  addWindow(2.00, 2.20, 0.10, bumpX1 + 3.45, baseH + 1.20, h1ZF + 0.02, 'site', 2);

  // ③ 우측 방 창문 (폭 1.8m x 높이 1.4m -> 하단 0.90m, 중심 Y = baseH + 0.90 + 0.70)
  addWindow(1.80, 1.40, 0.10, bumpX1 + 6.35, baseH + 1.60, h1ZF + 0.02, 'site', 2);

  // ④ 가장 왼쪽 돌출부 화장실창 (0.5m x 0.5m, 기존 위치에서 오른쪽으로 +0.50m 추가 이동)
  addWindow(0.50, 0.50, 0.10, h1X0 + bumpW / 2 + 1, baseH + 1.75, bumpZF + 0.02, 'site', 2);

  // ⑤ 후면벽(Z = h1ZB) 창문 2개소 (1.2m x 1.0m)
  addWindow(1.20, 1.00, 0.10, h1X0 + 3.20, baseH + 1.55, h1ZB - 0.02, 'site', 2);
  addWindow(1.20, 1.00, 0.10, h1X0 + 8.60, baseH + 1.55, h1ZB - 0.02, 'site', 2);

  addLabel('기존건물 (12×6m)', h1X, h1Ridge + 0.5, h1Z, 'site');

  // [2-6] 기존건물 현관 앞 데크 (가로 1.6m x 세로 1.0m, 좌측 돌출부 벽면 bumpX1에 밀착) + 2단 계단 + 우측 2.0m 경사로
  const d1X0 = bumpX1;                        // 왼쪽 돌출부 우측 벽면(bumpX1)에 빈틈없이 밀착
  const d1W = 1.60;                           // 기존 1.50m + 좌측 확장 0.10m = 1.60m
  const d1D = 1.00;                           // 평면 데크 돌출 깊이 (1.0m)
  const d1X1 = d1X0 + d1W;                    // 평면 데크 우측 끝 X (bumpX1 + 1.60)
  const d1CenterX = d1X0 + d1W / 2;           // 데크 및 계단 중심 X
  const d1Z0 = h1ZF;                          // 전면 외벽 밀착 Z
  const d1Z1 = h1ZF + d1D;                    // 평면 데크 앞쪽 끝 Z

  // [2-6-1] 현관 앞 평면 데크 (가로 1.6m x 세로 1.0m, 높이 0.40m)
  addBox(d1W, baseH, d1D, d1CenterX, baseH / 2, d1Z0 + d1D / 2, PAL.deck, 'site');

  // [2-6-2] 평면 데크 앞 2칸 계단 (각 디딤판 깊이 0.30m, 폭 1.60m)
  const stepD1 = 0.30;
  const hStep1 = baseH * (2 / 3);             // 1단 높이 (~0.267m)
  const hStep2 = baseH * (1 / 3);             // 2단 높이 (~0.133m)
  addBox(d1W, hStep1, stepD1, d1CenterX, hStep1 / 2, d1Z1 + stepD1 * 0.5, PAL.deck, 'site');
  addBox(d1W, hStep2, stepD1, d1CenterX, hStep2 / 2, d1Z1 + stepD1 * 1.5, PAL.deck, 'site');

  // [2-6-3] 우측 사선 경사로 (평면 데크 우측 끝에서 +X 방향으로 2.0m 연장, 깊이 1.0m)
  const ramp1Len = 2.00;
  const r1X0 = d1X1;
  const r1X1 = d1X1 + ramp1Len;
  // 경사로 상부 사선 면
  addFace([[r1X0, baseH, d1Z0], [r1X1, 0.01, d1Z0], [r1X1, 0.01, d1Z1], [r1X0, baseH, d1Z1]], PAL.deck, 'site');
  // 경사로 전면·후면 삼각 측면 마감
  addFace([[r1X0, 0, d1Z1], [r1X1, 0.01, d1Z1], [r1X0, baseH, d1Z1]], PAL.deck, 'site');
  addFace([[r1X1, 0.01, d1Z0], [r1X0, 0, d1Z0], [r1X0, baseH, d1Z0]], PAL.deck, 'site');

// [2-7] 기존건물 우측 외벽(h1X1) 옆 야외 수돗가 (1.0m x 1.0m 콘크리트 바닥 + 벽체 쪽 스탠드 수도기둥)
  const tapW = 1.00;                         // 가로 1.0m
  const tapD = 1.00;                         // 세로 1.0m
  const tapX0 = h1X1;                        // 기존건물 우측 외벽에 밀착
  const tapX1 = h1X1 + tapW;                 // 우측 끝선
  const tapZF = h1ZF;                        // 기존건물 앞벽체선(h1ZF)과 앞라인 일치
  const tapZB = h1ZF - tapD;                 // 뒤쪽 끝선 (h1ZF - 1.0m)
  const tapCX = (tapX0 + tapX1) / 2;         // 수돗가 중심 X
  const tapCZ = (tapZB + tapZF) / 2;         // 수돗가 중심 Z

  // ① 콘크리트 바닥 배수 패드 (1.0m x 1.0m x 높이 0.06m) & 중앙 배수구
  addBox(tapW, 0.06, tapD, tapCX, 0.03, tapCZ, PAL.concrete, 'site');
  addBox(0.14, 0.01, 0.14, tapCX + 0.08, 0.065, tapCZ, [90, 96, 104], 'site');

  // ② 스탠드 수도 기둥 & 크롬 수도꼭지 (기존건물 벽체 쪽 위치, 반시계 90도 회전 -> +X 방향 토출)
  const postX = tapX0 + 0.12;
  addBox(0.12, 0.78, 0.12, postX, 0.06 + 0.39, tapCZ, [130, 138, 148], 'site');          // 수도 기둥
  addBox(0.22, 0.03, 0.03, postX + 0.14, 0.72, tapCZ, [215, 222, 230], 'site');          // 수평 토출관 (+X 방향)
  addBox(0.03, 0.06, 0.03, postX + 0.24, 0.69, tapCZ, [215, 222, 230], 'site');          // 물 나오는 수전 끝단
  addBox(0.03, 0.02, 0.08, postX + 0.09, 0.76, tapCZ, [220, 65, 65], 'site');            // 수도 핸들

  addLabel('야외 수돗가', tapCX, 1.15, tapCZ, 'site');



  // --------------------------------------------------------------------------
  // 3. 우측 창고 (가로 3.0m x 세로 6.0m, 내부 투시 가능 구조 + 정면 문 + 우측 1x1m 창)
  // --------------------------------------------------------------------------
  const shedX = W / 2 + SITE_CONFIG.shedGapRight + SITE_CONFIG.shedW / 2;
  const shedZ = D / 2 - SITE_CONFIG.shedD / 2;
  const shX0 = shedX - SITE_CONFIG.shedW / 2;
  const shX1 = shedX + SITE_CONFIG.shedW / 2;
  const shZB = shedZ - SITE_CONFIG.shedD / 2;
  const shZF = shedZ + SITE_CONFIG.shedD / 2;
  const shHL = SITE_CONFIG.shedHLeft;
  const shHR = SITE_CONFIG.shedHRight;
  const tShed = SITE_CONFIG.shedWallT;
  const shFloorY = 0.06;

  // [3-1] 창고 콘크리트 바닥 슬래브
  addBox(SITE_CONFIG.shedW, shFloorY, SITE_CONFIG.shedD, shedX, shFloorY / 2, shedZ, [188, 192, 196], 'shed');

  // [3-2] 좌측 외벽 & 후면 외벽
  addBox(tShed, shHL, SITE_CONFIG.shedD, shX0 + tShed / 2, shHL / 2, shedZ, PAL.shed, 'shed');
  addBox(SITE_CONFIG.shedW - tShed * 2, shHR, tShed, shedX, shHR / 2, shZB + tShed / 2, PAL.shed, 'shed');
  addFace([[shX1, shHR, shZB], [shX0, shHR, shZB], [shX0, shHL, shZB]], PAL.shed, 'shed', { isExt: true });

// [3-3] 정면 외벽 + 정면 출입문 (폭 0.90m x 높이 2.05m, 좌측에서 0.50m 지점으로 좌측 50cm 이동)
  const doorOffset = 0.50;                   // 기존 1.00 -> 0.50 (좌측으로 0.50m 이동)
  const doorW = 0.90;
  const doorH = 2.05;
  const fWallZ = shZF - tShed / 2;
  const rightFrontW = SITE_CONFIG.shedW - doorOffset - doorW; // 1.60m

  // 정면 좌측 벽체 (0 ~ 0.50m)
  addBox(doorOffset, shHR, tShed, shX0 + doorOffset / 2, shHR / 2, fWallZ, PAL.shed, 'shed');
  // 정면 우측 벽체 (1.40 ~ 3.00m)
  addBox(rightFrontW, shHR, tShed, shX0 + doorOffset + doorW + rightFrontW / 2, shHR / 2, fWallZ, PAL.shed, 'shed');
  // 출입문 상부 인방 벽체 (2.05 ~ 2.30m)
  addBox(doorW, shHR - doorH, tShed, shX0 + doorOffset + doorW / 2, doorH + (shHR - doorH) / 2, fWallZ, PAL.shed, 'shed');
  // 정면 상부 삼각 경사벽 (2.30 ~ 3.00m)
  addFace([[shX0, shHR, shZF], [shX1, shHR, shZF], [shX0, shHL, shZF]], PAL.shed, 'shed', { isExt: true });

// 정면 출입문 문짝 및 문고리 (손잡이 위치: 문 좌측)
  const doorCenterX = shX0 + doorOffset + doorW / 2;
  addBox(doorW - 0.04, doorH - 0.02, 0.05, doorCenterX, shFloorY + (doorH - 0.02) / 2, fWallZ, PAL.door, 'shed');
  addBox(0.03, 0.16, 0.12, shX0 + doorOffset + 0.10, shFloorY + 1.00, fWallZ, [55, 60, 68], 'shed');

  // [3-4] 우측 외벽 + 우측 정중앙 1.0m x 1.0m 창문 개구부
  const winW = 1.00;
  const winH = 1.00;
  const winY0 = 1.00;
  const rWallX = shX1 - tShed / 2;
  const sideSegD = (SITE_CONFIG.shedD - tShed * 2 - winW) / 2;

  addBox(tShed, shHR, sideSegD, rWallX, shHR / 2, shZB + tShed + sideSegD / 2, PAL.shed, 'shed');
  addBox(tShed, shHR, sideSegD, rWallX, shHR / 2, shZF - tShed - sideSegD / 2, PAL.shed, 'shed');
  addBox(tShed, winY0, winW, rWallX, winY0 / 2, shedZ, PAL.shed, 'shed');
  addBox(tShed, shHR - (winY0 + winH), winW, rWallX, winY0 + winH + (shHR - (winY0 + winH)) / 2, shedZ, PAL.shed, 'shed');
  addWindow(tShed + 0.04, winH, winW, rWallX, winY0 + winH / 2, shedZ, 'shed', 2);

  // [3-5] 창고 내부 보관 선반 렌더링
  SHED_SHELVES.forEach(s => {
    const sx = shX0 + s.x + s.w / 2;
    const sz = shZB + s.z + s.d / 2;
    const postCol = [95, 102, 112];
    const boardCol = [205, 175, 138];

    [[-s.w / 2 + 0.02, -s.d / 2 + 0.02], [s.w / 2 - 0.02, -s.d / 2 + 0.02],
     [-s.w / 2 + 0.02,  s.d / 2 - 0.02], [s.w / 2 - 0.02,  s.d / 2 - 0.02]].forEach(([dx, dz]) => {
      addBox(0.04, s.h, 0.04, sx + dx, shFloorY + s.h / 2, sz + dz, postCol, 'shed');
    });

    for (let t = 0; t < s.tiers; t++) {
      const py = shFloorY + 0.12 + (t * (s.h - 0.16)) / Math.max(1, s.tiers - 1);
      addBox(s.w - 0.02, 0.03, s.d - 0.02, sx, py, sz, boardCol, 'shed');
    }
  });

  // [3-6] 창고 사선 지붕 ('shedRoof' 레이어 -> 창고 평면도 시 숨김)
  addSolidRoofSlab(shX0 - 0.15, shHL + 0.03, shX1 + 0.20, shHR - 0.05, shZB - 0.18, shZF + 0.18, 0.18, PAL.roof, 'shedRoof');
  addLabel('창고 (3.0m×6.0m)', shedX, shHL + 0.5, shedZ, 'shed');
}
