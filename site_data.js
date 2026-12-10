// ============================================================================
// [모듈 2] 외부 대지 및 주변 건물 배치 (정면뷰 기준: 뒤쪽 옹벽, 좌측 주1동, 우측 창고)
// (좌측 주1동 박공지붕 적용 / 우측 창고 오른쪽 아래로 낮아지는 사선지붕 적용)
// ============================================================================
const SITE_CONFIG = {
  // 후면 콘크리트 옹벽 (정면에서 볼 때 집 뒤쪽 배경에 위치)
  wallGapBack: 2.6,
  wallHeight: 2.0,
  wallLength: 27.0,

  // 좌측 기존 주1동 (박공지붕 매스)
  house1GapLeft: 2.6,
  house1Protrude: 2.0,
  house1W: 9.5,
  house1D: 7.5,
  house1H: 3.2,
  house1RidgeH: 1.2, // 주1동 박공 용마루 추가 높이

  // 우측 창고 (가로 3m x 세로 6m, 우측 하향 사선지붕)
  shedGapRight: 0.5,
  shedW: 3.0,
  shedD: 6.0,
  shedHLeft: 3.0,  // 창고 좌측(높은 쪽) 벽체 높이
  shedHRight: 2.3  // 창고 우측(낮아지는 쪽) 벽체 높이
};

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

  // 2. 후면(북측) 콘크리트 옹벽 (Z < 0 영역 -> 정면뷰에서 뒤쪽으로 보임)
  const wallZ = -D / 2 - SITE_CONFIG.wallGapBack;
  addBox(SITE_CONFIG.wallLength, SITE_CONFIG.wallHeight, 0.3, -4.5, SITE_CONFIG.wallHeight / 2, wallZ, PAL.concrete, 'site');
  addLabel('콘크리트 옹벽 (H:2m)', -4.5, SITE_CONFIG.wallHeight + 0.4, wallZ, 'site');

  // 3. 좌측 기존 주1동 (정면뷰 기준 좌측: X < -W/2, 박공지붕 형태)
  const h1X = -W / 2 - SITE_CONFIG.house1GapLeft - SITE_CONFIG.house1W / 2;
  const h1Z = (D / 2 + SITE_CONFIG.house1Protrude) - SITE_CONFIG.house1D / 2;
  const h1X0 = h1X - SITE_CONFIG.house1W / 2;
  const h1X1 = h1X + SITE_CONFIG.house1W / 2;
  const h1ZB = h1Z - SITE_CONFIG.house1D / 2;
  const h1ZF = h1Z + SITE_CONFIG.house1D / 2;
  const h1Top = SITE_CONFIG.house1H;
  const h1Ridge = h1Top + SITE_CONFIG.house1RidgeH;
  const h1Ov = 0.25;
  const h1RoofCol = [130, 138, 148];

  // 주1동 본체 벽체
  addBox(SITE_CONFIG.house1W, h1Top, SITE_CONFIG.house1D, h1X, h1Top / 2, h1Z, PAL.house1, 'site');
  // 주1동 전·후면 삼각 박공 벽체
  addFace([[h1X0, h1Top, h1ZF], [h1X1, h1Top, h1ZF], [h1X, h1Ridge, h1ZF]], PAL.house1, 'site', { isExt: true });
  addFace([[h1X1, h1Top, h1ZB], [h1X0, h1Top, h1ZB], [h1X, h1Ridge, h1ZB]], PAL.house1, 'site', { isExt: true });
  // 주1동 좌·우 박공지붕 솔리드 슬래브
  addSolidRoofSlab(h1X0 - h1Ov, h1Top - 0.05, h1X, h1Ridge, h1ZB - h1Ov, h1ZF + h1Ov, 0.20, h1RoofCol, 'site');
  addSolidRoofSlab(h1X, h1Ridge, h1X1 + h1Ov, h1Top - 0.05, h1ZB - h1Ov, h1ZF + h1Ov, 0.20, h1RoofCol, 'site');
  addLabel('기존 주1동', h1X, h1Ridge + 0.5, h1Z, 'site');

  // 4. 우측 창고 (정면뷰 기준 우측: X > W/2, 가로 3.0m x 세로 6.0m, 오른쪽 아래 사선지붕)
  const shedX = W / 2 + SITE_CONFIG.shedGapRight + SITE_CONFIG.shedW / 2;
  const shedZ = D / 2 - SITE_CONFIG.shedD / 2; // 전면 라인 일치
  const shX0 = shedX - SITE_CONFIG.shedW / 2;
  const shX1 = shedX + SITE_CONFIG.shedW / 2;
  const shZB = shedZ - SITE_CONFIG.shedD / 2;
  const shZF = shedZ + SITE_CONFIG.shedD / 2;
  const shHL = SITE_CONFIG.shedHLeft;
  const shHR = SITE_CONFIG.shedHRight;

  // 창고 하부 본체 (낮은 우측 높이 기준)
  addBox(SITE_CONFIG.shedW, shHR, SITE_CONFIG.shedD, shedX, shHR / 2, shedZ, PAL.shed, 'site');
  // 창고 상부 경사 벽체 (전·후면 삼각형 및 좌측 높은 면 마감)
  addFace([[shX0, shHR, shZF], [shX1, shHR, shZF], [shX0, shHL, shZF]], PAL.shed, 'site', { isExt: true });
  addFace([[shX1, shHR, shZB], [shX0, shHR, shZB], [shX0, shHL, shZB]], PAL.shed, 'site', { isExt: true });
  addFace([[shX0, shHR, shZB], [shX0, shHR, shZF], [shX0, shHL, shZF], [shX0, shHL, shZB]], PAL.shed, 'site', { isExt: true });
  // 창고 오른쪽 아래로 낮아지는 사선지붕 솔리드 슬래브
  addSolidRoofSlab(shX0 - 0.15, shHL + 0.03, shX1 + 0.20, shHR - 0.05, shZB - 0.18, shZF + 0.18, 0.18, PAL.roof, 'site');
  addLabel('창고 (3.0m×6.0m)', shedX, shHL + 0.5, shedZ, 'site');
}
