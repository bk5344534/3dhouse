// ============================================================================
// [모듈 2] 외부 대지 및 주변 건물 배치 (정면뷰 기준: 뒤쪽 옹벽, 좌측 주1동, 우측 창고)
// ============================================================================
const SITE_CONFIG = {
  // 후면 콘크리트 옹벽 (정면에서 볼 때 집 뒤쪽 배경에 위치)
  wallGapBack: 2.6,
  wallHeight: 2.0,
  wallLength: 27.0,

  // 좌측 기존 주1동 (단순 사각형 매스)
  house1GapLeft: 2.6,
  house1Protrude: 2.0,
  house1W: 9.5,
  house1D: 7.5,
  house1H: 3.2,

  // 우측 창고 (가로 3m x 세로 6m)
  shedGapRight: 0.5,
  shedW: 3.0,
  shedD: 6.0,
  shedH: 2.8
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

  // 3. 좌측 기존 주1동 (정면뷰 기준 좌측: X < -W/2)
  const h1X = -W / 2 - SITE_CONFIG.house1GapLeft - SITE_CONFIG.house1W / 2;
  const h1Z = (D / 2 + SITE_CONFIG.house1Protrude) - SITE_CONFIG.house1D / 2;
  addBox(SITE_CONFIG.house1W, SITE_CONFIG.house1H, SITE_CONFIG.house1D, h1X, SITE_CONFIG.house1H / 2, h1Z, PAL.house1, 'site');
  addBox(SITE_CONFIG.house1W + 0.4, 0.2, SITE_CONFIG.house1D + 0.4, h1X, SITE_CONFIG.house1H + 0.1, h1Z, [130, 138, 148], 'site');
  addLabel('기존 주1동 (단순 사각)', h1X, SITE_CONFIG.house1H + 0.6, h1Z, 'site');

  // 4. 우측 창고 (정면뷰 기준 우측: X > W/2, 가로 3.0m x 세로 6.0m)
  const shedX = W / 2 + SITE_CONFIG.shedGapRight + SITE_CONFIG.shedW / 2;
  const shedZ = D / 2 - SITE_CONFIG.shedD / 2; // 전면 라인 일치
  addBox(SITE_CONFIG.shedW, SITE_CONFIG.shedH, SITE_CONFIG.shedD, shedX, SITE_CONFIG.shedH / 2, shedZ, PAL.shed, 'site');
  addBox(SITE_CONFIG.shedW + 0.3, 0.18, SITE_CONFIG.shedD + 0.3, shedX, SITE_CONFIG.shedH + 0.09, shedZ, PAL.roof, 'site');
  addLabel('창고 (3.0m×6.0m)', shedX, SITE_CONFIG.shedH + 0.6, shedZ, 'site');
}