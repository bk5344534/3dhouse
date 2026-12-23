// ============================================================================
// [모듈 3-4] 2층 실내 가구 및 설비 배치 (buildFurnitureF2)
// ============================================================================
function buildFurnitureF2(y2) {
  const f2Floor = y2 + 0.04;

  const matCab    = FURN_MAT.cab;
  const matTop    = FURN_MAT.top;
  const matWood   = FURN_MAT.wood;
  const matBed    = FURN_MAT.bed;
  const matThrow  = FURN_MAT.throw;
  const matSan    = FURN_MAT.san;
  const matChrome = FURN_MAT.chrome;

// ==========================================================================
  // [7-6] 2층 가구 및 설비 배치
  // ==========================================================================
  const k2X0 = 1.96, k2Z0 = 0.16, k2W = 1.58, k2D = 0.58;
  addFurnGroup('2층 미니주방 하부장', 'f2', null, () => {
    addFurn(k2W, 0.84, k2D, cx(k2X0, k2W), y2 + 0.42, cz(k2Z0, k2D), matCab, 'f2', f2Floor); // 2층 미니주방 하부장
    addBox(k2W, 0.04, k2D + 0.02, cx(k2X0, k2W), y2 + 0.86, cz(k2Z0, k2D + 0.02), matTop, 'f2'); // 2층 미니주방 상판
    addBox(0.56, 0.02, 0.40, cx(k2X0 + 0.25, 0.56), y2 + 0.88, cz(k2Z0 + 0.09, 0.40), [165, 172, 180], 'f2'); // 2층 싱크볼
    addBox(0.04, 0.24, 0.04, cx(k2X0 + 0.53, 0.04), y2 + 1.00, cz(k2Z0 + 0.05, 0.04), matChrome, 'f2'); // 2층 싱크 수전
    addBox(0.34, 0.02, 0.38, cx(k2X0 + 1.05, 0.34), y2 + 0.88, cz(k2Z0 + 0.10, 0.38), [42, 44, 48], 'f2'); // 2층 쿡탑/인덕션
  });

  const k2UpH = 0.62, k2UpD = 0.36;
  addFurnGroup('2층 미니주방 상부장', 'f2', null, () => {
    addBox(k2W, k2UpH, k2UpD, cx(k2X0, k2W), y2 + 1.80 + k2UpH / 2, cz(k2Z0, k2UpD), matCab, 'f2'); // 2층 상부장 본체
    [k2X0 + k2W / 3, k2X0 + (k2W * 2) / 3].forEach(dx => {
      addBox(0.02, k2UpH - 0.02, 0.02, cx(dx, 0.02), y2 + 1.80 + k2UpH / 2, cz(k2Z0 + k2UpD, 0.02), [195, 192, 185], 'f2'); // 2층 상부장 문짝 분할선
    });
  });

  // 2층 욕실 위생도기 (세면대·수전·양변기)
  addFurnGroup('2층 화장실 세면대', 'f2', null, () => {
    addFurn(0.50, 0.80, 0.42, cx(3.82, 0.50), y2 + 0.40, cz(0.22, 0.42), matSan, 'f2', f2Floor); // 2층 세면대 하부/본체
    addBox(0.05, 0.20, 0.05, cx(4.07, 0.05), y2 + 0.90, cz(0.28, 0.05), matChrome, 'f2'); // 2층 세면 수전
  });
  addFurnGroup('2층 화장실 양변기', 'f2', null, () => {
    addFurn(0.38, 0.42, 0.56, cx(4.56, 0.38), y2 + 0.21, cz(0.22, 0.56), matSan, 'f2', f2Floor); // 2층 양변기 좌대
    addBox(0.36, 0.76, 0.16, cx(4.57, 0.36), y2 + 0.38, cz(0.22, 0.16), matSan, 'f2'); // 2층 양변기 물탱크/등받이
  });

  // 2층 침실 침대 및 침구
  const b2X0 = 0.18, b2D = 1.50, b2Z0 = 6.32 - b2D, b2W = 2.05;
  addFurnGroup('2층 침대', 'f2', null, () => {
    addFurn(b2W, 0.24, b2D, cx(b2X0, b2W), y2 + 0.12, cz(b2Z0, b2D), [140, 100, 68], 'f2', f2Floor); // 2층 침대 프레임
    addBox(1.95, 0.22, b2D - 0.09, cx(b2X0 + 0.08, 1.95), y2 + 0.35, cz(b2Z0 + 0.045, b2D - 0.09), matBed, 'f2'); // 2층 매트리스
    addBox(0.62, 0.23, b2D - 0.07, cx(b2X0 + 1.12, 0.62), y2 + 0.355, cz(b2Z0 + 0.035, b2D - 0.07), matThrow, 'f2'); // 2층 이불/협탁·러그 덮개
    addBox(0.12, 0.92, b2D, cx(b2X0, 0.12), y2 + 0.46, cz(b2Z0, b2D), [140, 100, 68], 'f2'); // 2층 침대 헤드보드
    addBox(0.36, 0.11, 0.54, cx(b2X0 + 0.18, 0.36), y2 + 0.52, cz(b2Z0 + 0.16, 0.54), [255, 255, 255], 'f2'); // 2층 베개 1
    addBox(0.36, 0.11, 0.54, cx(b2X0 + 0.18, 0.36), y2 + 0.52, cz(b2Z0 + b2D - 0.70, 0.54), [255, 255, 255], 'f2'); // 2층 베개 2
  });

  // 2층 테이블 및 의자
  const t2X0 = 2.64, t2Z0 = 2.90, t2W = 0.72, t2D = 1.05;
  addFurnGroup('2층 테이블 세트', 'f2', null, () => {
    addFurn(t2W, 0.05, t2D, cx(t2X0, t2W), y2 + 0.72, cz(t2Z0, t2D), matWood, 'f2', f2Floor); // 2층 테이블 상판
    [[0.05, 0.05], [t2W - 0.11, 0.05], [0.05, t2D - 0.11], [t2W - 0.11, t2D - 0.11]].forEach(([dx, dz]) => {
      addBox(0.055, 0.70, 0.055, cx(t2X0 + dx, 0.055), y2 + 0.35, cz(t2Z0 + dz, 0.055), [130, 90, 58], 'f2'); // 2층 테이블 다리(4개)
    });
    [0.14, 0.62].forEach(dz => {
      addFurn(0.34, 0.44, 0.34, cx(t2X0 - 0.28, 0.34), y2 + 0.22, cz(t2Z0 + dz, 0.34), matWood, 'f2', f2Floor); // 2층 좌측 의자(2개)
      addFurn(0.34, 0.44, 0.34, cx(t2X0 + t2W - 0.06, 0.34), y2 + 0.22, cz(t2Z0 + dz, 0.34), matWood, 'f2', f2Floor); // 2층 우측 의자(2개)
    });
  });

// 2층 침실 붙박이장 (3칸 여닫이: 칸별 가운데 분할선 + 문 열림용 손잡이 2개씩 총 6개)
  const wdrW = 0.70, wdrZ0 = 3.50, wdrD = 6.34 - wdrZ0;
  const wdrX0 = 5.24 - wdrW;
  const f2HandleCol = (typeof handleCol !== 'undefined') ? handleCol : [62, 68, 76];
  addFurnGroup('2층 붙박이장', 'f2', null, () => {
    addFurn(wdrW, 2.25, wdrD, cx(wdrX0, wdrW), y2 + 1.125, cz(wdrZ0, wdrD), matCab, 'f2', f2Floor); // 2층 붙박이장 본체
    [wdrZ0 + wdrD / 3, wdrZ0 + (wdrD * 2) / 3].forEach(mz => {
      addBox(0.02, 2.22, 0.02, cx(wdrX0, 0.02), y2 + 1.125, cz(mz, 0.02), [195, 192, 185], 'f2'); // 2층 붙박이장 3칸 구획선
    });
    for (let i = 0; i < 3; i++) {
      const doorCenterZ = wdrZ0 + (wdrD / 3) * (i + 0.5);
      addBox(0.02, 2.20, 0.015, cx(wdrX0 - 0.005, 0.02), y2 + 1.125, cz(doorCenterZ - 0.0075, 0.015), [195, 192, 185], 'f2'); // 칸별 가운데 여닫이 분할선
      addBox(0.02, 0.26, 0.02, cx(wdrX0 - 0.015, 0.02), y2 + 1.05, cz(doorCenterZ - 0.055, 0.02), f2HandleCol, 'f2'); // 칸별 좌측 여닫이 손잡이
      addBox(0.02, 0.26, 0.02, cx(wdrX0 - 0.015, 0.02), y2 + 1.05, cz(doorCenterZ + 0.035, 0.02), f2HandleCol, 'f2'); // 칸별 우측 여닫이 손잡이
    }
  });

  addFurnGroup('2층 에어컨', 'f2', null, () => {
    addAngledAC(cx(4.92, 0), cz(1.78, 0), y2 + 0.04, 'f2'); // 2층 에어컨 실내기
  });
}
