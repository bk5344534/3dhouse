// ============================================================================
// [모듈 3-3] 1층 실내 가구·설비 및 계단 배치 (buildFurnitureF1)
// ============================================================================
function buildFurnitureF1(y1, y2) {
  const fFloor = y1 + 0.05;

  const matCab     = FURN_MAT.cab;
  const matTop     = FURN_MAT.top;
  const matFridge  = FURN_MAT.fridge;
  const matWood    = FURN_MAT.wood;
  const matSofa    = FURN_MAT.sofa;
  const matCushion = FURN_MAT.cushion;
  const matBed     = FURN_MAT.bed;
  const matThrow   = FURN_MAT.throw;
  const matSan     = FURN_MAT.san;
  const matChrome  = FURN_MAT.chrome;

// ==========================================================================
  // [7-1] 1층 주방 & 식당 (역ㄷ자 주방 + 4인용 식탁)
  // ==========================================================================
  const kX0 = 5.54, kZ0 = 0.16;
  const kHandleCol = [62, 68, 76]; // 주방 도어·서랍 손잡이 색상
  const kSplitCol = [195, 192, 185]; // 문짝·서랍 경계 라인 색상

  // 1) 냉장고 및 냉장고 상부장 (가운데 분할 + 손잡이 2개)
  const fridgeX = cx(kX0, 1.0);
  const fridgeZ = cz(kZ0, 0.72);
  addFurnGroup('1층 냉장고', 'f1', null, () => {
    addFridge4Door(fridgeX, fridgeZ, y1, 'f1', { w: 0.92, d: 0.72, h: 1.85, facing: 'front' }); // 4도어 냉장고 본체
  });

  const fUpX0 = 5.46, fUpW = 1.08, fUpH = 0.52, fUpD = 0.65, fUpY = y1 + 2.16;
  const fUpMidX = fUpX0 + fUpW / 2;
  addFurnGroup('1층 냉장고 상부장', 'f1', null, () => {
    addBox(fUpW, fUpH, fUpD, cx(fUpX0, fUpW), fUpY, cz(kZ0, fUpD), matCab, 'f1'); // 냉장고 상부장 본체
    addBox(0.015, fUpH - 0.02, 0.02, cx(fUpMidX - 0.0075, 0.015), fUpY, cz(kZ0 + fUpD, 0.02), kSplitCol, 'f1'); // 냉장고 상부장 가운데 분할선
    addBox(0.02, 0.14, 0.02, cx(fUpMidX - 0.065, 0.02), fUpY - 0.12, cz(kZ0 + fUpD + 0.01, 0.02), kHandleCol, 'f1'); // 냉장고 상부장 좌측 손잡이
    addBox(0.02, 0.14, 0.02, cx(fUpMidX + 0.045, 0.02), fUpY - 0.12, cz(kZ0 + fUpD + 0.01, 0.02), kHandleCol, 'f1'); // 냉장고 상부장 우측 손잡이
  });

// 2) 냉장고 옆 60cm 수직장 (+Z 정면 방향 정렬: 10cm 난간 + 25cm 서랍 2개 + 밥솥 + 50cm 전자레인지 + 상부장 왼쪽 하단 손잡이)
  const vCabX0 = kX0 + 1.0, vCabW = 0.60, vCabD = 0.65;
  const vCabFrontZ = kZ0 + vCabD; // 정면(+Z) 앞면 위치
  const vCabRightX = vCabX0 + vCabW;
  const vCabMidX = vCabX0 + vCabW / 2;
  const vCabTopY = y1 + 2.11 + 0.62 / 2; // 다른 상부장 상단 높이(y1 + 2.42m)와 통일

  addFurnGroup('1층 주방 수직장', 'f1', null, () => {
    addBox(0.03, vCabTopY - y1, vCabD, cx(vCabX0, 0.03), y1 + (vCabTopY - y1) / 2, cz(kZ0, vCabD), matCab, 'f1'); // 수직장 좌측 측판
    addBox(0.03, vCabTopY - y1, vCabD, cx(vCabRightX - 0.03, 0.03), y1 + (vCabTopY - y1) / 2, cz(kZ0, vCabD), matCab, 'f1'); // 수직장 우측 측판
    addBox(vCabW, vCabTopY - y1, 0.03, cx(vCabX0, vCabW), y1 + (vCabTopY - y1) / 2, cz(kZ0, 0.03), matCab, 'f1'); // 수직장 뒷판

    addBox(vCabW - 0.06, 0.10, vCabD - 0.04, cx(vCabX0 + 0.03, vCabW - 0.06), y1 + 0.05, cz(kZ0 + 0.02, vCabD - 0.04), [110, 115, 122], 'f1'); // 바닥 10cm 난간/걸레받이
    addBox(vCabW - 0.04, 0.08, 0.02, cx(vCabX0 + 0.02, vCabW - 0.04), y1 + 0.06, cz(vCabFrontZ - 0.02, 0.02), [90, 95, 102], 'f1'); // 하부 10cm 정면(+Z) 난간바

    // 25cm 서랍 2개 (y1 + 0.10 ~ y1 + 0.35, y1 + 0.35 ~ y1 + 0.60) + 정면(+Z) 상단 중앙 손잡이
    [0.10, 0.35].forEach(zOffY => {
      const drH = 0.25;
      const drCenterY = y1 + zOffY + drH / 2;
      const drTopHandleY = y1 + zOffY + drH - 0.035;
      addBox(vCabW - 0.06, drH - 0.01, vCabD - 0.06, cx(vCabX0 + 0.03, vCabW - 0.06), drCenterY, cz(kZ0 + 0.03, vCabD - 0.06), matCab, 'f1'); // 25cm 서랍 본체
      addBox(vCabW - 0.06, drH - 0.02, 0.02, cx(vCabX0 + 0.03, vCabW - 0.06), drCenterY, cz(vCabFrontZ - 0.02, 0.02), matTop, 'f1'); // 25cm 서랍 정면(+Z) 앞판
      addBox(0.14, 0.02, 0.02, cx(vCabMidX - 0.07, 0.14), drTopHandleY, cz(vCabFrontZ + 0.005, 0.02), kHandleCol, 'f1'); // 25cm 서랍 정면 상단 중앙 손잡이
    });

    // 밥솥 상판 (y1 + 0.60m) & 정면(+Z)을 바라보는 밥솥 + 정면 가운데 계기판
    const riceShelfY = y1 + 0.60;
    const riceW = 0.40, riceH = 0.28, riceD = 0.38;
    const riceX0 = vCabX0 + (vCabW - riceW) / 2, riceZ0 = kZ0 + 0.14;
    const riceFrontZ = riceZ0 + riceD;
    addBox(vCabW - 0.04, 0.03, vCabD - 0.02, cx(vCabX0 + 0.02, vCabW - 0.04), riceShelfY + 0.015, cz(kZ0 + 0.01, vCabD - 0.02), matTop, 'f1'); // 밥솥 상판
    addBox(riceW, riceH, riceD, cx(riceX0, riceW), riceShelfY + 0.03 + riceH / 2, cz(riceZ0, riceD), [85, 90, 98], 'f1'); // 밥솥 본체
    addBox(0.14, 0.055, 0.015, cx(riceX0 + riceW / 2 - 0.07, 0.14), riceShelfY + 0.03 + riceH * 0.72, cz(riceFrontZ + 0.005, 0.015), [60, 195, 235], 'f1'); // 밥솥 정면(+Z) 가운데 계기판

    // 전자레인지 공간 높이 50cm (y1 + 1.10m ~ y1 + 1.60m) & 정면(+Z) 전자레인지(전면 창 + 우측 계기판 + 우측 손잡이)
    const microShelfY = y1 + 1.10;
    const microSpaceH = 0.50; // 전자레인지 공간 높이 50cm
    const microW = 0.48, microH = 0.32, microD = 0.38;
    const microX0 = vCabX0 + (vCabW - microW) / 2, microZ0 = kZ0 + 0.14;
    const microCenterY = microShelfY + 0.03 + microH / 2;
    const microFrontZ = microZ0 + microD;
    addBox(vCabW - 0.04, 0.03, vCabD - 0.02, cx(vCabX0 + 0.02, vCabW - 0.04), microShelfY + 0.015, cz(kZ0 + 0.01, vCabD - 0.02), matTop, 'f1'); // 전자레인지 상판
    addBox(microW, microH, microD, cx(microX0, microW), microCenterY, cz(microZ0, microD), [235, 237, 240], 'f1'); // 전자레인지 외곽 바디
    addBox(microW * 0.60, microH - 0.06, 0.015, cx(microX0 + 0.03, microW * 0.60), microCenterY, cz(microFrontZ + 0.005, 0.015), [42, 46, 54], 'f1'); // 전자레인지 정면(+Z) 왼쪽 창
    addBox(microW * 0.28, microH - 0.04, 0.015, cx(microX0 + microW * 0.68, microW * 0.28), microCenterY, cz(microFrontZ + 0.005, 0.015), [28, 32, 38], 'f1'); // 전자레인지 정면(+Z) 오른쪽 계기판
    addBox(0.018, microH - 0.08, 0.022, cx(microX0 + microW * 0.635, 0.018), microCenterY, cz(microFrontZ + 0.012, 0.022), kHandleCol, 'f1'); // 전자레인지 정면(+Z) 오른쪽 손잡이

    // 상부 수납장 (50cm 전자레인지 공간 위 y1 + 1.60m ~ vCabTopY 높이 통일 + 정면 왼쪽 하단 손잡이)
    const topCabBaseY = microShelfY + microSpaceH; // y1 + 1.60m
    const topCabH = Math.max(0.30, vCabTopY - topCabBaseY);
    const topCabCenterY = topCabBaseY + topCabH / 2;
    addBox(vCabW - 0.04, topCabH, vCabD - 0.02, cx(vCabX0 + 0.02, vCabW - 0.04), topCabCenterY, cz(kZ0 + 0.01, vCabD - 0.02), matCab, 'f1'); // 수직장 상부 수납장 본체
    addBox(0.02, 0.16, 0.022, cx(vCabX0 + 0.06, 0.02), topCabBaseY + 0.10, cz(vCabFrontZ + 0.005, 0.022), kHandleCol, 'f1'); // 수직장 상부 수납장 정면(+Z) 왼쪽 하단 손잡이
  });

  // 3) 개수대 하부장·상부장 (각각 가운데로 나눠서 손잡이 2개씩)
  const sinkX0 = kX0 + 1.6, sinkW = 1.40;
  const sinkMidX = sinkX0 + sinkW / 2;
  const sinkLowY = y1 + 0.425, sinkLowH = 0.85, sinkLowD = 0.65;
  const sinkUpY = y1 + 2.11, sinkUpH = 0.62, sinkUpD = 0.36;

  addFurnGroup('1층 개수대 하부장', 'f1', null, () => {
    addFurn(sinkW, sinkLowH, sinkLowD, cx(sinkX0, sinkW), sinkLowY, cz(kZ0, sinkLowD), matCab, 'f1'); // 개수대 하부장 본체
    addBox(0.02, 0.81, 0.05, cx(7.54, 0.02), 0.42 + 0.81 / 2, cz(0.775, 0.05), kSplitCol, 'f1');     // 개수대 하부장 분할선 (planX: 7.55, planZ: 0.80)
    addBox(0.02, 0.16, 0.02, cx(7.49, 0.02), 0.93 + 0.16 / 2, cz(0.82, 0.02), kHandleCol, 'f1');     // 개수대 하부장 좌측 손잡이 (planX: 7.50, planZ: 0.83)
    addBox(0.02, 0.16, 0.02, cx(7.87, 0.02), 0.92 + 0.16 / 2, cz(0.82, 0.02), kHandleCol, 'f1');     // 개수대 하부장 우측 손잡이 (planX: 7.88, planZ: 0.83)

    addBox(sinkW, 0.04, 0.66, cx(sinkX0, sinkW), y1 + 0.87, cz(kZ0, 0.66), matTop, 'f1'); // 개수대 상판
    addBox(0.66, 0.02, 0.46, cx(kX0 + 1.65, 0.66), y1 + 0.89, cz(kZ0 + 0.10, 0.46), [165, 172, 180], 'f1'); // 싱크볼
    addBox(0.04, 0.24, 0.04, cx(kX0 + 1.95, 0.04), y1 + 1.01, cz(kZ0 + 0.06, 0.04), matChrome, 'f1'); // 싱크 수전
  });

  addFurnGroup('1층 개수대 상부장', 'f1', null, () => {
    const sinkUpFrontZ = kZ0 + sinkUpD;
    const sinkHalfW = sinkW / 2;              // 0.70m
    const sinkLMidX = sinkX0 + sinkHalfW / 2; // 왼쪽 70cm 구간 중앙 (7.49m)
    const sinkRMidX = sinkMidX + sinkHalfW / 2; // 오른쪽 70cm 구간 중앙 (8.19m)

    addBox(sinkW, sinkUpH, sinkUpD, cx(sinkX0, sinkW), sinkUpY, cz(kZ0, sinkUpD), matCab, 'f1'); // 개수대 상부장 본체

    // 전체 1.40m 가운데 분할선 (70cm / 70cm)
    addBox(0.015, sinkUpH - 0.02, 0.02, cx(sinkMidX - 0.0075, 0.015), sinkUpY, cz(sinkUpFrontZ, 0.02), kSplitCol, 'f1');

    // 왼쪽 70cm 구간: 가운데 나누고 양문형 손잡이 2개
    addBox(0.015, sinkUpH - 0.02, 0.02, cx(sinkLMidX - 0.0075, 0.015), sinkUpY, cz(sinkUpFrontZ, 0.02), kSplitCol, 'f1');
    addBox(0.02, 0.16, 0.02, cx(sinkLMidX - 0.07, 0.02), sinkUpY - 0.14, cz(sinkUpFrontZ + 0.01, 0.02), kHandleCol, 'f1'); // 왼쪽 문 손잡이
    addBox(0.02, 0.16, 0.02, cx(sinkLMidX + 0.05, 0.02), sinkUpY - 0.14, cz(sinkUpFrontZ + 0.01, 0.02), kHandleCol, 'f1'); // 오른쪽 문 손잡이

    // 오른쪽 70cm 구간: 왼쪽 35cm 문(손잡이 1개)만 유지, 오른쪽(가스레인지 상부장과 겹치는 부분)은 문·손잡이 없음
    addBox(0.02, 0.16, 0.02, cx(sinkRMidX - 0.07, 0.02), sinkUpY - 0.14, cz(sinkUpFrontZ + 0.01, 0.02), kHandleCol, 'f1'); // 오른쪽 70cm 구간 왼쪽 문 손잡이
  });

  // 4) ㄱ자로 꺾인 가스레인지 구역 (하부장 + 상부장 65cm / 80cm 양문형 / 50cm 3분할 + -X 방향 손잡이)
  const gZ0 = kZ0 + 0.65, gD = 0.80, gW = 0.60, gX0 = kX0 + 2.40;
  const gLowY = y1 + 0.425, gLowH = 0.85;
  const gLowMidZ = gZ0 + gD / 2;

  addFurnGroup('1층 가스레인지 하부장', 'f1', null, () => {
    addFurn(gW, gLowH, gD, cx(gX0, gW), gLowY, cz(gZ0, gD), matCab, 'f1'); // 가스레인지 하부장 본체
    addBox(0.02, 0.81, 0.01, cx(7.93, 0.02), 0.42 + 0.81 / 2, cz(1.205, 0.01), kSplitCol, 'f1');     // 가스레인지 하부장 가운데 문 분할선 (planX: 7.94, planZ: 1.21)
    addBox(0.02, 0.16, 0.02, cx(7.92, 0.02), 0.92 + 0.16 / 2, cz(0.86, 0.02), kHandleCol, 'f1');     // 가스레인지 하부장 좌측 문 손잡이(-X, planX: 7.93, planZ: 0.87)
    addBox(0.024, 0.16, 0.024, cx(gX0 - 0.024, 0.024), gLowY + 0.18, cz(gLowMidZ + 0.05, 0.024), kHandleCol, 'f1'); // 가스레인지 하부장 우측 문 손잡이(-X)

    addBox(gW + 0.01, 0.04, gD, cx(gX0, gW + 0.01), y1 + 0.87, cz(gZ0, gD), matTop, 'f1'); // 가스레인지 상판
    addBox(0.46, 0.03, 0.58, cx(gX0, gW), y1 + 0.90, cz(gZ0 + 0.11, 0.58), [42, 44, 48], 'f1'); // 가스 쿡탑
  });

  // 가스레인지 위 상부장 3분할: 65cm(코너) + 80cm(가운데 양문형) + 50cm(끝단), 손잡이는 -X 방향
  const gUpX0 = kX0 + 2.64, gUpW = 0.36, gUpH = 0.62, gUpY = y1 + 2.11;

  addFurnGroup('1층 가스레인지 상부장', 'f1', null, () => {
    // (a) 1번 상부장: 65cm (kZ0 ~ kZ0 + 0.65) - 개수대 상부장(깊이 36cm) 제외 약 30cm 문 + 개수대 쪽(왼쪽) 손잡이
    const gUp1Z0 = kZ0, gUp1D = 0.65;
    addBox(gUpW, gUpH, gUp1D, cx(gUpX0, gUpW), gUpY, cz(gUp1Z0, gUp1D), matCab, 'f1'); // 가스레인지 상부장 1구간(65cm)
    addBox(0.024, 0.16, 0.024, cx(gUpX0 - 0.024, 0.024), gUpY - 0.14, cz(kZ0 + sinkUpD + 0.05, 0.024), kHandleCol, 'f1'); // 1구간(약 30cm 노출 문) 개수대 쪽 -X 방향 손잡이

    // (b) 2번 상부장: 80cm (kZ0 + 0.65 ~ kZ0 + 1.45) - 중앙에서 여는 양문형 + 가운데 양쪽 -X 손잡이 2개
    const gUp2Z0 = gUp1Z0 + gUp1D, gUp2D = 0.80;
    const gUp2MidZ = gUp2Z0 + gUp2D / 2;
    addBox(0.02, gUpH, 0.015, cx(gUpX0 - 0.02, 0.02), gUpY, cz(gUp2Z0 - 0.0075, 0.015), kSplitCol, 'f1'); // 65cm-80cm 구간 경계선
    addBox(gUpW, gUpH, gUp2D, cx(gUpX0, gUpW), gUpY, cz(gUp2Z0, gUp2D), matCab, 'f1'); // 가스레인지 상부장 2구간(80cm 양문형)
    addBox(0.02, gUpH - 0.02, 0.015, cx(gUpX0 - 0.02, 0.02), gUpY, cz(gUp2MidZ - 0.0075, 0.015), kSplitCol, 'f1'); // 80cm 상부장 중앙 문 분할선
    addBox(0.024, 0.16, 0.024, cx(gUpX0 - 0.024, 0.024), gUpY - 0.14, cz(gUp2MidZ - 0.065, 0.024), kHandleCol, 'f1'); // 80cm 상부장 중앙 좌측 -X 손잡이
    addBox(0.024, 0.16, 0.024, cx(gUpX0 - 0.024, 0.024), gUpY - 0.14, cz(gUp2MidZ + 0.045, 0.024), kHandleCol, 'f1'); // 80cm 상부장 중앙 우측 -X 손잡이

    // (c) 3번 상부장: 50cm (kZ0 + 1.45 ~ kZ0 + 1.95)
    const gUp3Z0 = gUp2Z0 + gUp2D, gUp3D = 0.50;
    addBox(0.02, gUpH, 0.015, cx(gUpX0 - 0.02, 0.02), gUpY, cz(gUp3Z0 - 0.0075, 0.015), kSplitCol, 'f1'); // 80cm-50cm 구간 경계선
    addBox(gUpW, gUpH, gUp3D, cx(gUpX0, gUpW), gUpY, cz(gUp3Z0, gUp3D), matCab, 'f1'); // 가스레인지 상부장 3구간(50cm)
    addBox(0.024, 0.16, 0.024, cx(gUpX0 - 0.024, 0.024), gUpY - 0.14, cz(gUp3Z0 + 0.05, 0.024), kHandleCol, 'f1'); // 3구간(50cm) -X 방향 손잡이
  });

// 5) 아일랜드 식탁 (+Z 식탁 쪽 3단 서랍 / -Z 면 +45cm 분할선 및 양옆 손잡이)
  const islZ0 = gZ0 + 0.80, islX0 = kX0 + 1.50, islW = 1.50, islD = 0.50;
  const islLowY = y1 + 0.425, islLowH = 0.85;
  const islBaseY = y1; // 아일랜드 하부장 바닥 기준 높이
  const islMidX = islX0 + islW / 2;

  addFurnGroup('1층 아일랜드 식탁', 'f1', null, () => {
    addFurn(islW, islLowH, islD, cx(islX0, islW), islLowY, cz(islZ0, islD), matCab, 'f1'); // 아일랜드 하부장 본체

    // +Z 방향 (식탁 쪽): 기존 손잡이 삭제 후 분할선 오른쪽에 3단 서랍 배치
    const splitPlusZX = cx(islMidX - 0.0075, 0.015) + 0.2;
    addBox(0.015, islLowH - 0.04, 0.02, splitPlusZX, islLowY, cz(islZ0 + islD, 0.02), kSplitCol, 'f1'); // +Z 방향 수직 분할선

    const dr3X0 = islX0 + 0.96, dr3W = islW - 0.98;
    const dr3H = (islLowH - 0.06) / 3;
    for (let i = 0; i < 3; i++) {
      const dY0 = islBaseY + 0.02 + i * dr3H;
      const dCenterY = dY0 + dr3H / 2;
      if (i > 0) {
        addBox(dr3W, 0.015, 0.02, cx(dr3X0, dr3W), dY0, cz(islZ0 + islD, 0.02), kSplitCol, 'f1'); // +Z 3단 서랍 단간 경계선
      }
      addBox(0.14, 0.02, 0.022, cx(dr3X0 + dr3W / 2 - 0.07, 0.14), dCenterY + dr3H * 0.25, cz(islZ0 + islD + 0.012, 0.022), kHandleCol, 'f1'); // +Z 3단 서랍 손잡이
    }

    // -Z 방향 (주방 안쪽 면): 가로 분할 2단 서랍 (상·하 각 단 중앙 상단 손잡이)
    const dr2W = islW - 0.04;
    const dr2X0 = islX0 + 0.02;
    const dr2H = (islLowH - 0.06) / 2;
    for (let i = 0; i < 2; i++) {
      const dY0 = islBaseY + 0.02 + i * dr2H;
      const dCenterY = dY0 + dr2H / 2;
      if (i > 0) {
        addBox(dr2W, 0.015, 0.02, cx(dr2X0, dr2W), dY0, cz(islZ0 - 0.02, 0.02), kSplitCol, 'f1'); // -Z 2단 서랍 가로 경계선
      }
      addBox(0.16, 0.02, 0.022, cx(islMidX - 0.38, 0.16), dCenterY + dr2H * 0.28, cz(islZ0 - 0.025, 0.022), kHandleCol, 'f1'); // -Z 2단 서랍 손잡이 (-X 30cm 이동)
    }

    // ㄱ자 코너 세로 마감 막대 (아일랜드 식탁 · 가스레인지 하부장 만나는 지점: X=7.94m, Z=1.61m)
    addBox(0.02, islLowH - 0.04, 0.025, cx(gX0 - 0.01, 0.02), islLowY, cz(islZ0 - 0.025, 0.025), kSplitCol, 'f1');

    addBox(islW + 0.02, 0.04, islD + 0.02, cx(islX0, islW), y1 + 0.87, cz(islZ0, islD), matTop, 'f1'); // 아일랜드 상판
  });

  // 아일랜드 위 정수기 (별도 그룹, 위에서 봤을 때 시계방향 90° 회전 -> 전면 -X 방향)
  const wpGrp = addFurnGroup('1층 정수기', 'f1', null, () => {
    const wpX0 = islX0 + 1.18, wpZ0 = islZ0 + 0.09;
    const wpW = 0.24, wpH = 0.38, wpBodyD = 0.26;
    const wpY0 = y1 + 0.89; // 아일랜드 상판 상단
    const wpMidX = wpX0 + wpW / 2;
    const wpFrontZ = wpZ0 + wpBodyD;

    addBox(wpW, wpH, wpBodyD, cx(wpX0, wpW), wpY0 + wpH / 2, cz(wpZ0, wpBodyD), [245, 248, 252], 'f1'); // 정수기 본체
    addBox(wpW, 0.10, 0.07, cx(wpX0, wpW), wpY0 + wpH - 0.05, cz(wpFrontZ - 0.01, 0.07), [238, 242, 248], 'f1'); // 상단 코크 헤드부
    addBox(0.14, 0.035, 0.01, cx(wpMidX - 0.07, 0.14), wpY0 + wpH - 0.045, cz(wpFrontZ + 0.058, 0.01), [42, 48, 56], 'f1'); // 전면 상단 조작 패널

    // 코크 (노즐)
    addBox(0.026, 0.022, 0.035, cx(wpMidX - 0.013, 0.026), wpY0 + wpH - 0.11, cz(wpFrontZ + 0.015, 0.035), matChrome, 'f1'); // 코크 상부 바디
    addBox(0.02, 0.04, 0.02, cx(wpMidX - 0.01, 0.02), wpY0 + wpH - 0.135, cz(wpFrontZ + 0.03, 0.02), [58, 64, 72], 'f1'); // 코크 출수구 끝단

    // 하부 물받이 (드립 트레이 + 메탈 그릴)
    addBox(wpW, 0.035, 0.09, cx(wpX0, wpW), wpY0 + 0.0175, cz(wpFrontZ - 0.01, 0.09), [58, 64, 72], 'f1'); // 물받이 트레이
    addBox(wpW - 0.04, 0.008, 0.065, cx(wpX0 + 0.02, wpW - 0.04), wpY0 + 0.039, cz(wpFrontZ + 0.005, 0.065), [185, 192, 200], 'f1'); // 물받이 메탈 그릴
  });
  wpGrp.userData.rotDeg = 270;
  wpGrp.rotation.y = (270 * Math.PI) / 180;
  if (wpGrp.userData.initialState) {
    wpGrp.userData.initialState.rotDeg = 270;
  }

  // 6) 4인용 식탁 및 의자 4개
  const tblZ0 = islZ0 + 0.52, tblX0 = islX0;
  addFurnGroup('1층 식탁 세트', 'f1', null, () => {
    addFurn(0.85, 0.05, 1.25, cx(tblX0, 0.85), y1 + 0.72, cz(tblZ0, 1.25), matWood, 'f1'); // 4인용 식탁 상판
    [[0.05, 0.05], [0.74, 0.05], [0.05, 1.14], [0.74, 1.14]].forEach(([dx, dz]) => {
      addBox(0.06, 0.70, 0.06, cx(tblX0 + dx, 0.06), y1 + 0.35, cz(tblZ0 + dz, 0.06), [130, 90, 58], 'f1'); // 식탁 다리(4개)
    });
    [0.24, 0.80].forEach(dz => {
      addFurn(0.38, 0.44, 0.38, cx(tblX0 - 0.30, 0.38), y1 + 0.22, cz(tblZ0 + dz, 0.38), matWood, 'f1'); // 식탁 좌측 의자(2개)
      addFurn(0.38, 0.44, 0.38, cx(tblX0 + 0.77, 0.38), y1 + 0.22, cz(tblZ0 + dz, 0.38), matWood, 'f1'); // 식탁 우측 의자(2개)
    });
  });


// ==========================================================================
  // [7-2] 1층 거실 (소파, -Z 방향 40x40cm 협탁 + -X 2단 서랍, 러그, 거실 테이블, 벽걸이 TV, 벽걸이 에어컨)
  // ==========================================================================
  const sofaX0 = 8.54 - 0.85, sofaZ0 = 4.15;
  const endTableCol = [62, 68, 76]; // 협탁 서랍 손잡이 다크 메탈 색상

  addFurnGroup('1층 소파', 'f1', null, () => {
    addFurn(0.85, 0.40, 2.00, cx(sofaX0, 0.85), y1 + 0.20, cz(sofaZ0, 2.00), matSofa, 'f1', fFloor); // 거실 소파 좌석
    addBox(0.20, 0.42, 2.00, cx(sofaX0 + 0.65, 0.20), y1 + 0.61, cz(sofaZ0, 2.00), matSofa, 'f1'); // 거실 소파 등받이
    addBox(0.85, 0.22, 0.16, cx(sofaX0, 0.85), y1 + 0.51, cz(sofaZ0, 0.16), matSofa, 'f1'); // 거실 소파 좌측(-Z) 팔걸이
    addBox(0.85, 0.22, 0.16, cx(sofaX0, 0.85), y1 + 0.51, cz(sofaZ0 + 1.84, 0.16), matSofa, 'f1'); // 거실 소파 우측(+Z) 팔걸이
  });

  // 소파 -Z 방향 옆 40cm x 40cm 협탁 + -X 방향 2단 서랍
  const etW = 0.40, etD = 0.40, etH = 0.48;
  const etX0 = sofaX0 + 0.45;
  const etZ0 = sofaZ0 - etD - 0.02; // 소파 -Z 방향 바로 옆
  const etMidZ = etZ0 + etD / 2;

  addFurnGroup('1층 거실 협탁', 'f1', null, () => {
    addFurn(etW, etH, etD, cx(etX0, etW), y1 + etH / 2, cz(etZ0, etD), matWood, 'f1', fFloor); // 거실 협탁 본체(40cm x 40cm)
    addBox(etW + 0.02, 0.03, etD + 0.02, cx(etX0 - 0.01, etW + 0.02), y1 + etH + 0.015, cz(etZ0 - 0.01, etD + 0.02), matTop, 'f1'); // 거실 협탁 상판

    [0.06, 0.26].forEach((offY, idx) => {
      const dH = 0.18;
      const dCenterY = y1 + offY + dH / 2;
      addBox(0.02, dH, etD - 0.04, cx(etX0 - 0.015, 0.02), dCenterY, cz(etZ0 + 0.02, etD - 0.04), idx === 0 ? matTop : matCab, 'f1'); // 협탁 -X 방향 서랍 앞판(2개)
      addBox(0.018, 0.018, 0.12, cx(etX0 - 0.032, 0.018), dCenterY + dH * 0.22, cz(etMidZ - 0.06, 0.12), endTableCol, 'f1'); // 협탁 -X 방향 서랍 손잡이(2개)
    });
  });

  addFurnGroup('1층 거실 러그', 'f1', null, () => {
    addFace([
      [cx(6.15, 0), fFloor + 0.008, cz(4.25, 0)],
      [cx(7.55, 0), fFloor + 0.008, cz(4.25, 0)],
      [cx(7.55, 0), fFloor + 0.008, cz(6.05, 0)],
      [cx(6.15, 0), fFloor + 0.008, cz(6.05, 0)]
    ], [238, 232, 222], 'f1', { pattern: 'rug', stroke: true }); // 거실 러그
  });
  addFurnGroup('1층 거실 테이블', 'f1', null, () => {
    addFurn(0.55, 0.36, 0.95, cx(6.65, 0.55), y1 + 0.18, cz(4.68, 0.95), matWood, 'f1', fFloor); // 거실 테이블
  });

  addFurnGroup('1층 벽걸이 TV', 'f1', null, () => {
    addBox(0.06, 0.78, 1.35, cx(5.47, 0.06), 1.16 + 0.78 / 2, cz(4.475, 1.35), [32, 35, 42], 'f1'); // 벽걸이 TV (planX: 5.50, planZ: 5.15)
  });
  addFurnGroup('1층 거실 에어컨', 'f1', null, () => {
    addBox(0.24, 0.32, 0.95, cx(8.54 - 0.24, 0.24), y1 + 2.5, cz(2.95 - 0.2, 0.95), [250, 252, 255], 'f1'); // 거실 벽걸이 에어컨
  });


// ==========================================================================
  // [7-3] 1층 침실1 / 안방 (화장대 2안 고정, 1안은 주석 보관, 킹침대, 벽걸이 에어컨)
  // ==========================================================================
  const handleCol = [62, 68, 76]; // 장롱 및 서랍 손잡이 다크 메탈 색상

  /* [보관용 주석] 화장대 1안: 독립형 화장대(상단 수평서랍 + 양옆 단일 수직서랍 위높이 정렬) + 슬라이딩 장롱(양끝 손잡이)
  const v1X0 = 0.18, v1D = 0.45, v1Z0 = 3.62, v1W = 0.80;
  const sideColW = 0.18;              // 양옆 수직 서랍 폭 (18cm)
  const centerW = v1W - sideColW * 2; // 중앙 의자 공간 및 상단 서랍 폭 (44cm)
  const v1H = 0.76;
  const drawerTopY = y1 + v1H - 0.01; // 수직 서랍·상단 수평 서랍 공통 위높이 (y1 + 0.75m)
  const vDrawerH = 0.72;              // 양옆 단일 수직 서랍 전면 높이 (72cm)
  const hDrawerH = 0.14;              // 상단 수평 서랍 높이 (14cm)

  const wdr1X0 = 0.18, wdr1W = 0.70, wdr1H = 2.10, wdr1Z0 = 4.47, wdr1L = 1.85;
  const slideHalfL = wdr1L / 2;

  const opt1Parent = typeof bed1VanityGroups !== 'undefined' ? bed1VanityGroups.opt1 : null;
  addFurnGroup('안방 화장대 (1안)', 'f1', opt1Parent, () => {
    // 1) 독립형 화장대: 좌·우 단일 수직 서랍 기둥 (위높이 drawerTopY 정렬 + 손잡이 1개씩)
    addFurn(v1D, v1H, sideColW, cx(v1X0, v1D), y1 + v1H / 2, cz(v1Z0, sideColW), matWood, 'f1', fFloor);
    addBox(0.02, vDrawerH, sideColW - 0.03, cx(v1X0 + v1D, 0.02), drawerTopY - vDrawerH / 2, cz(v1Z0 + 0.015, sideColW - 0.03), matTop, 'f1');
    addBox(0.015, 0.02, 0.08, cx(v1X0 + v1D + 0.015, 0.015), drawerTopY - 0.06, cz(v1Z0 + sideColW / 2 - 0.04, 0.08), handleCol, 'f1');

    addFurn(v1D, v1H, sideColW, cx(v1X0, v1D), y1 + v1H / 2, cz(v1Z0 + v1W - sideColW, sideColW), matWood, 'f1', fFloor);
    addBox(0.02, vDrawerH, sideColW - 0.03, cx(v1X0 + v1D, 0.02), drawerTopY - vDrawerH / 2, cz(v1Z0 + v1W - sideColW + 0.015, sideColW - 0.03), matTop, 'f1');
    addBox(0.015, 0.02, 0.08, cx(v1X0 + v1D + 0.015, 0.015), drawerTopY - 0.06, cz(v1Z0 + v1W - sideColW / 2 - 0.04, 0.08), handleCol, 'f1');

    // 2) 독립형 화장대: 상단 가로 서랍 및 상판 (수직 서랍과 위높이 drawerTopY 일치, 하부 중앙 의자 공간 개방)
    addBox(v1D, hDrawerH, centerW, cx(v1X0, v1D), drawerTopY - hDrawerH / 2, cz(v1Z0 + sideColW, centerW), matWood, 'f1');
    addBox(0.02, hDrawerH - 0.02, centerW - 0.02, cx(v1X0 + v1D, 0.02), drawerTopY - hDrawerH / 2, cz(v1Z0 + sideColW + 0.01, centerW - 0.02), matTop, 'f1');
    addBox(0.015, 0.02, 0.10, cx(v1X0 + v1D + 0.015, 0.015), drawerTopY - hDrawerH / 2, cz(v1Z0 + v1W / 2 - 0.05, 0.10), handleCol, 'f1');
    addBox(v1D + 0.02, 0.03, v1W + 0.02, cx(v1X0, v1D + 0.02), y1 + v1H + 0.015, cz(v1Z0 - 0.01, v1W + 0.02), matWood, 'f1');

    // 3) 중앙 하부 화장대 의자(스툴) & 상부 벽면 거울
    addFurn(0.34, 0.42, 0.34, cx(v1X0 + 0.16, 0.34), y1 + 0.21, cz(v1Z0 + sideColW + (centerW - 0.34) / 2, 0.34), [140, 100, 68], 'f1', fFloor);
    addBox(0.04, 0.68, 0.62, cx(v1X0 + 0.02, 0.04), y1 + 1.14, cz(v1Z0 + (v1W - 0.62) / 2, 0.62), [180, 215, 235], 'f1');
  });

  addFurnGroup('안방 슬라이딩 장롱 (1안)', 'f1', opt1Parent, () => {
    // 4) 슬라이딩 장롱 본체 + 2짝 슬라이딩 도어 + 문 양쪽 끝단 손잡이
    addFurn(wdr1W - 0.04, wdr1H, wdr1L, cx(wdr1X0, wdr1W - 0.04), y1 + wdr1H / 2, cz(wdr1Z0, wdr1L), matCab, 'f1', fFloor);
    addBox(0.025, wdr1H - 0.04, slideHalfL, cx(wdr1X0 + wdr1W - 0.04, 0.025), y1 + wdr1H / 2, cz(wdr1Z0, slideHalfL), matCab, 'f1');
    addBox(0.025, wdr1H - 0.04, slideHalfL, cx(wdr1X0 + wdr1W - 0.015, 0.025), y1 + wdr1H / 2, cz(wdr1Z0 + slideHalfL, slideHalfL), [240, 239, 234], 'f1');
    addBox(0.02, 0.36, 0.025, cx(wdr1X0 + wdr1W - 0.015, 0.02), y1 + 1.05, cz(wdr1Z0 + 0.06, 0.025), handleCol, 'f1');
    addBox(0.02, 0.36, 0.025, cx(wdr1X0 + wdr1W + 0.01, 0.02), y1 + 1.05, cz(wdr1Z0 + wdr1L - 0.085, 0.025), handleCol, 'f1');
  });
  */

  // [화장대 2안: 빌트인 화장대(상판 아래 가로 서랍) + 양쪽 여닫이 장롱(각각의 가운데 손잡이)]
  const bWdrX0 = 0.18, bWdrW = 0.65, bWdrH = 2.10;
  const zSec1 = 3.58, dSec1 = 0.97;
  const zSec2 = 4.55, dSec2 = 0.80;
  const zSec3 = 5.35, dSec3 = 0.97;
  const vanityTopCol = [156, 114, 76];
  const bDrawerH = 0.10;         // 상판 바로 아래 가로 서랍 높이 (10cm)
  const bDrawerTopY = y1 + 0.77; // 상판 하단 기준 높이
  const upCabH = 0.42;           // 중앙 빌트인 화장대 상부 수납장 높이
  const upCabY = y1 + 1.89;      // 중앙 빌트인 화장대 상부 수납장 중심 Y
  const upMidZ = zSec2 + dSec2 / 2;

  const opt2Parent = typeof bed1VanityGroups !== 'undefined' ? bed1VanityGroups.opt2 : null;
  addFurnGroup('안방 우측 여닫이 장롱 (2안)', 'f1', opt2Parent, () => {
    // 우측 여닫이 장롱 + 문짝 가운데 2개 손잡이
    addFurn(bWdrW, bWdrH, dSec1, cx(bWdrX0, bWdrW), y1 + bWdrH / 2, cz(zSec1, dSec1), matCab, 'f1', fFloor);
    addBox(0.02, bWdrH - 0.03, 0.015, cx(bWdrX0 + bWdrW, 0.02), y1 + bWdrH / 2, cz(zSec1 + dSec1 / 2 - 0.0075, 0.015), [195, 192, 185], 'f1');
    addBox(0.02, 0.26, 0.02, cx(bWdrX0 + bWdrW + 0.01, 0.02), y1 + 1.05, cz(zSec1 + dSec1 / 2 - 0.055, 0.02), handleCol, 'f1');
    addBox(0.02, 0.26, 0.02, cx(bWdrX0 + bWdrW + 0.01, 0.02), y1 + 1.05, cz(zSec1 + dSec1 / 2 + 0.035, 0.02), handleCol, 'f1');
  });

  addFurnGroup('안방 중앙 빌트인 화장대 (2안)', 'f1', opt2Parent, () => {
    // 중앙 빌트인 화장대: 상판 아래 가로 서랍 + 상판 + 거울 + 하부 의자
    addBox(bWdrW, bDrawerH, dSec2, cx(bWdrX0, bWdrW), bDrawerTopY - bDrawerH / 2, cz(zSec2, dSec2), matCab, 'f1');
    addBox(0.02, bDrawerH - 0.02, dSec2 - 0.03, cx(bWdrX0 + bWdrW, 0.02), bDrawerTopY - bDrawerH / 2, cz(zSec2 + 0.015, dSec2 - 0.03), matTop, 'f1');
    addBox(0.015, 0.02, 0.12, cx(bWdrX0 + bWdrW + 0.015, 0.015), bDrawerTopY - bDrawerH / 2, cz(zSec2 + dSec2 / 2 - 0.06, 0.12), handleCol, 'f1');
    addBox(bWdrW + 0.02, 0.04, dSec2, cx(bWdrX0, bWdrW + 0.02), bDrawerTopY + 0.02, cz(zSec2, dSec2), vanityTopCol, 'f1');
    addBox(0.04, 0.82, dSec2 - 0.10, cx(bWdrX0 + 0.04, 0.04), y1 + 1.22, cz(zSec2 + 0.05, dSec2 - 0.10), [185, 218, 238], 'f1');
    addFurn(0.36, 0.42, 0.38, cx(bWdrX0 + 0.45, 0.36), y1 + 0.21, cz(zSec2 + 0.21, 0.38), matWood, 'f1', fFloor);

    // 중앙 빌트인 화장대 상부 수납장 (가운데 수직 분할 + 양쪽 작은 손잡이)
    addBox(bWdrW, upCabH, dSec2, cx(bWdrX0, bWdrW), upCabY, cz(zSec2, dSec2), matCab, 'f1');
    addBox(0.02, upCabH - 0.02, 0.015, cx(bWdrX0 + bWdrW, 0.02), upCabY, cz(upMidZ - 0.0075, 0.015), [195, 192, 185], 'f1');
    addBox(0.015, 0.015, 0.06, cx(bWdrX0 + bWdrW + 0.015, 0.015), upCabY - 0.14, cz(upMidZ - 0.08, 0.06), handleCol, 'f1');
    addBox(0.015, 0.015, 0.06, cx(bWdrX0 + bWdrW + 0.015, 0.015), upCabY - 0.14, cz(upMidZ + 0.02, 0.06), handleCol, 'f1');
  });

  addFurnGroup('안방 좌측 여닫이 장롱 (2안)', 'f1', opt2Parent, () => {
    // 좌측 여닫이 장롱 + 문짝 가운데 2개 손잡이
    addFurn(bWdrW, bWdrH, dSec3, cx(bWdrX0, bWdrW), y1 + bWdrH / 2, cz(zSec3, dSec3), matCab, 'f1', fFloor);
    addBox(0.02, bWdrH - 0.03, 0.015, cx(bWdrX0 + bWdrW, 0.02), y1 + bWdrH / 2, cz(zSec3 + dSec3 / 2 - 0.0075, 0.015), [195, 192, 185], 'f1');
    addBox(0.02, 0.26, 0.02, cx(bWdrX0 + bWdrW + 0.01, 0.02), y1 + 1.05, cz(zSec3 + dSec3 / 2 - 0.055, 0.02), handleCol, 'f1');
    addBox(0.02, 0.26, 0.02, cx(bWdrX0 + bWdrW + 0.01, 0.02), y1 + 1.05, cz(zSec3 + dSec3 / 2 + 0.035, 0.02), handleCol, 'f1');
  });

  // 1층 침대
  const bedX0 = 3.84 - 2.10, bedZ0 = 6.34 - 1.80;
  addFurnGroup('1층 안방 침대', 'f1', null, () => {
    addFurn(2.10, 0.25, 1.80, cx(bedX0, 2.10), y1 + 0.125, cz(bedZ0, 1.80), [140, 100, 68], 'f1', fFloor);
    addBox(2.00, 0.24, 1.72, cx(bedX0 + 0.03, 2.00), y1 + 0.37, cz(bedZ0 + 0.04, 1.72), matBed, 'f1');
    addBox(0.70, 0.25, 1.74, cx(bedX0 + 0.30, 0.70), y1 + 0.375, cz(bedZ0 + 0.03, 1.74), matThrow, 'f1');
    addBox(0.12, 0.95, 1.80, cx(3.84 - 0.12, 0.12), y1 + 0.475, cz(bedZ0, 1.80), [140, 100, 68], 'f1');
    addBox(0.38, 0.12, 0.58, cx(3.84 - 0.55, 0.38), y1 + 0.55, cz(bedZ0 + 0.22, 0.58), [255, 255, 255], 'f1');
    addBox(0.38, 0.12, 0.58, cx(3.84 - 0.55, 0.38), y1 + 0.55, cz(bedZ0 + 1.00, 0.58), [255, 255, 255], 'f1');
  });

  // 벽걸이 에어컨
  addFurnGroup('1층 안방 에어컨', 'f1', null, () => {
    addBox(0.24, 0.32, 0.95, cx(3.84 - 0.24, 0.24), y1 + 2.35, cz(4.96 - 0.2, 0.95), [250, 252, 255], 'f1');
  });

// ==========================================================================
  // [7-4] 1층 현관, 화장실1, 다용도실, 보일러실 설비
  // ==========================================================================
  addFurnGroup('1층 현관 신발장', 'f1', null, () => {
    // 사용자 배치 반영: W 0.35m · D 1.51m · H 2.10m (도면 중심 X: 5.15m, Z: 5.55m)
    const scX0 = 4.975, scW = 0.35, scH = 2.10, scZ0 = 4.795, scD = 1.51;
    const scSeg = scD / 3;           // 약 50.3cm씩 3등분
    const scSplit1Z = scZ0 + scSeg;  // 왼쪽·가운데 문 경계 (5.298m)
    const scSplit2Z = scZ0 + scSeg * 2; // 가운데·오른쪽 문 경계 (5.802m)
    const scHandleY = y1 + 1.05;

    addFurn(scW, scH, scD, cx(scX0, scW), y1 + scH / 2, cz(scZ0, scD), matCab, 'f1', fFloor); // 현관 신발장 본체

    // 3등분 수직 분할선 2개 (현관 전면 -X 방향)
    [scSplit1Z, scSplit2Z].forEach(sz => {
      addBox(0.015, scH - 0.04, 0.015, cx(scX0 - 0.012, 0.015), y1 + scH / 2, cz(sz - 0.0075, 0.015), kSplitCol, 'f1');
    });

    // 왼쪽 2칸 여닫이(양문형) 손잡이 2개 (경계선 양옆)
    addBox(0.02, 0.24, 0.02, cx(scX0 - 0.02, 0.02), scHandleY, cz(scSplit1Z - 0.055, 0.02), handleCol, 'f1');
    addBox(0.02, 0.24, 0.02, cx(scX0 - 0.02, 0.02), scHandleY, cz(scSplit1Z + 0.035, 0.02), handleCol, 'f1');

    // 오른쪽 1칸: 왼쪽(-Z, 경계선 5.802m 쪽) 손잡이 1개
    addBox(0.02, 0.24, 0.02, cx(scX0 - 0.02, 0.02), scHandleY, cz(scSplit2Z + 0.04, 0.02), handleCol, 'f1');
  });

  // 1층 현관 신발장 의자 (W 0.40m · D 0.60m · H 0.60m, 도면 중심 X: 5.15m, Z: 4.45m, 아래 2칸 서랍)
  addFurnGroup('1층 현관 신발장의자', 'f1', null, () => {
    const sbZ0 = 4.15, sbD = 0.60;
    const sbH = 0.60, sbSeatH = 0.06;
    const sbPlinthH = 0.04;
    const sbBodyX0 = 4.97, sbBodyW = 0.38;
    const sbBodyH = sbH - sbSeatH;

    // 하부 걸레받이 및 캐비닛 본체
    addBox(sbBodyW - 0.02, sbPlinthH, sbD - 0.02, cx(sbBodyX0 + 0.02, sbBodyW - 0.02), y1 + sbPlinthH / 2, cz(sbZ0 + 0.01, sbD - 0.02), [110, 115, 122], 'f1');
    addFurn(sbBodyW, sbBodyH - sbPlinthH, sbD, cx(sbBodyX0, sbBodyW), y1 + sbPlinthH + (sbBodyH - sbPlinthH) / 2, cz(sbZ0, sbD), matCab, 'f1', fFloor);

    // 좌석 상판 (원목)
    addBox(0.40, sbSeatH, sbD, cx(4.95, 0.40), y1 + sbBodyH + sbSeatH / 2, cz(sbZ0, sbD), matWood, 'f1');

    // 아래 상·하 2단 서랍장 (전면 -X 방향)
    const drTotalH = sbBodyH - sbPlinthH - 0.03; // 0.47m
    const drGap = 0.015;
    const drH = (drTotalH - drGap) / 2;          // 칸당 0.2275m
    const drW = sbD - 0.04;                      // 0.56m
    const drZ0 = sbZ0 + 0.02;
    const drBaseY = y1 + sbPlinthH + 0.015;
    const drFrontX = 4.955, drHandleX = 4.945;

    for (let i = 0; i < 2; i++) {
      const drCenterY = drBaseY + i * (drH + drGap) + drH / 2;
      addBox(0.018, drH, drW, cx(drFrontX, 0.018), drCenterY, cz(drZ0, drW), matTop, 'f1'); // 서랍 앞판
      addBox(0.014, 0.02, 0.12, cx(drHandleX, 0.014), drCenterY + drH * 0.24, cz(drZ0 + (drW - 0.12) / 2, 0.12), handleCol, 'f1'); // 서랍 중앙 상단 손잡이
    }
    // 상·하 2단 서랍 사이 수평 분할선
    addBox(0.015, 0.01, drW, cx(drFrontX - 0.002, 0.015), drBaseY + drH + drGap / 2, cz(drZ0, drW), [185, 182, 175], 'f1');
  });

  // 1층 현관 거울 (W 0.03m · D 0.60m · H 1.01m, 도면 중심 X: 5.30m, Z: 4.45m, Y: 1.40m, 불투명 유리)
  addFurnGroup('1층 현관 거울', 'f1', null, () => {
    const mX0 = 5.285, mW = 0.03;
    const mZ0 = 4.15, mD = 0.60;
    const mY0 = y1 + 1.00, mH = 1.01;
    const mCenterY = mY0 + mH / 2;
    const fT = 0.025;
    const mFrameCol = [62, 68, 76];

    // 거울 4면 프레임
    addBox(mW, fT, mD, cx(mX0, mW), mY0 + mH - fT / 2, cz(mZ0, mD), mFrameCol, 'f1'); // 상단 프레임
    addBox(mW, fT, mD, cx(mX0, mW), mY0 + fT / 2, cz(mZ0, mD), mFrameCol, 'f1');      // 하단 프레임
    addBox(mW, mH - fT * 2, fT, cx(mX0, mW), mCenterY, cz(mZ0, fT), mFrameCol, 'f1');           // 뒤쪽(-Z) 프레임
    addBox(mW, mH - fT * 2, fT, cx(mX0, mW), mCenterY, cz(mZ0 + mD - fT, fT), mFrameCol, 'f1'); // 앞쪽(+Z) 프레임

    // 불투명 거울 유리 판 (전면 -X 방향 반사 광택 + 완전 불투명)
    const mirrorMesh = addBox(0.018, mH - fT * 2, mD - fT * 2, cx(mX0 + 0.004, 0.018), mCenterY, cz(mZ0 + fT, mD - fT * 2), [198, 218, 232], 'f1', { stroke: false });
    if (typeof THREE !== 'undefined' && mirrorMesh) {
      mirrorMesh.material = new THREE.MeshPhongMaterial({
        color: 0xc6dae8,
        specular: 0xffffff,
        shininess: 95,
        transparent: false,
        opacity: 1.0,
        side: THREE.DoubleSide
      });
    }
  });
  addThreePanelSlidingDoor(cx(3.96, 1.38), cz(4.0, 0), 1.38, 2.10, y1, 'x', 'f1'); // 현관 3단 슬라이딩 중문

  addFurnGroup('1층 화장실 세면대', 'f1', null, () => {
    addFurn(0.65, 0.42, 0.40, cx(1.96, 0.65), y1 + 0.21, cz(1.35, 0.40), matSan, 'f1', fFloor); // 화장실1 세면대 하부/좌대
    addBox(0.20, 0.78, 0.38, cx(1.96, 0.20), y1 + 0.39, cz(1.36, 0.38), matSan, 'f1'); // 화장실1 세면대 기둥/몸체
    addBox(0.05, 0.20, 0.05, cx(2.02, 0.05), y1 + 0.90, cz(0.80, 0.05), matChrome, 'f1'); // 화장실1 세면 수전
  });
  addFurnGroup('1층 화장실 양변기', 'f1', null, () => {
    addFurn(0.44, 0.80, 0.55, cx(1.96, 0.44), y1 + 0.40, cz(0.55, 0.55), matSan, 'f1', fFloor); // 화장실1 양변기 본체
  });
  const shX = cx(3.40, 0.10);
  addBox(0.22, 0.08, 0.10, shX - 0.2, y1 + 0.95, cz(0.16, 0.10), matChrome, 'f1'); // 화장실1 샤워 수전

  // 다용도실 세탁기 및 건조기
  const wtX0 = 3.96, wtZ0 = 0.16, wtW = 0.70, wtD = 0.76;
  addFurnGroup('다용도실 세탁기·건조기', 'f1', null, () => {
    addFurn(wtW, 0.92, wtD, cx(wtX0, wtW), y1 + 0.46, cz(wtZ0, wtD), [245, 247, 250], 'f1', fFloor); // 다용도실 하부 세탁기 본체
    addBox(0.46, 0.46, 0.04, cx(wtX0 + 0.12, 0.46), y1 + 0.46, cz(wtZ0 + wtD, 0.04), [52, 58, 66], 'f1'); // 다용도실 세탁기 전면 도어/창
    addFurn(wtW, 0.88, wtD, cx(wtX0, wtW), y1 + 0.92 + 0.44, cz(wtZ0, wtD), [242, 244, 248], 'f1', fFloor); // 다용도실 상부 건조기 본체
    addBox(0.46, 0.46, 0.04, cx(wtX0 + 0.12, 0.46), y1 + 0.92 + 0.44, cz(wtZ0 + wtD, 0.04), [42, 46, 54], 'f1'); // 다용도실 건조기 전면 도어/창
  });

  // 다용도실 간이개수대 (수도꼭지 -X 방향 이동)
  const uSinkW = 0.42, uSinkD = 0.52;
  const uSinkX0 = 3.96, uSinkZ0 = 1.94 - uSinkD;
  addFurnGroup('다용도실 간이개수대', 'f1', null, () => {
    addFurn(uSinkW, 0.82, uSinkD, cx(uSinkX0, uSinkW), y1 + 0.41, cz(uSinkZ0, uSinkD), matCab, 'f1', fFloor); // 다용도실 간이개수대 하부장
    addBox(uSinkW + 0.02, 0.04, uSinkD + 0.02, cx(uSinkX0, uSinkW + 0.02), y1 + 0.84, cz(uSinkZ0, uSinkD + 0.02), matTop, 'f1'); // 다용도실 간이개수대 상판
    addBox(0.30, 0.02, 0.40, cx(uSinkX0 + 0.06, 0.30), y1 + 0.86, cz(uSinkZ0 + 0.06, 0.40), [165, 172, 180], 'f1'); // 다용도실 간이개수대 싱크볼
    addBox(0.04, 0.22, 0.04, cx(uSinkX0 + 0.04, 0.04), y1 + 0.97, cz(uSinkZ0 + uSinkD / 2 - 0.02, 0.04), matChrome, 'f1'); // 다용도실 간이개수대 수도꼭지(-X 방향)
  });

  // [7-4-4] 1층 계단 하부 보일러실·창고 설비 (4단 선반 폭 0.40m 및 좌측 외벽 밀착)
  addBox(0.28, 0.66, 0.42, cx(0.18, 0.28), y1 + 0.75, cz(1.02, 0.42), [248, 250, 253], 'f1'); // 보일러 본체
  addBox(0.03, 0.14, 0.10, cx(0.46, 0.03), y1 + 0.82, cz(1.18, 0.10), [48, 54, 62], 'f1'); // 보일러 전면 조작부 디스플레이
  addBox(0.22, 0.18, 0.08, cx(0.22, 0.22), y1 + 1.17, cz(1.19, 0.08), [195, 202, 210], 'f1'); // 보일러 상부 급·배기 연통

  // 보일러실 내부 4단 수납 선반 (폭 0.40m x 길이 1.20m x 높이 1.80m, 좌측 외벽 밀착 + Z축 +0.10m 이동)
  addFurnGroup('보일러실 4단 선반', 'f1', null, () => {
    const shX0 = 0.16, shZ0 = 2.25;
    const shW = 0.40, shL = 1.20, shH = 1.80;
    const postT = 0.03;
    const postCol = [52, 58, 66];

    // 수직 프레임 기둥 4개
    [
      [shX0, shZ0],
      [shX0 + shW - postT, shZ0],
      [shX0, shZ0 + shL - postT],
      [shX0 + shW - postT, shZ0 + shL - postT]
    ].forEach(([px, pz]) => {
      addBox(postT, shH, postT, cx(px, postT), y1 + shH / 2, cz(pz, postT), postCol, 'f1'); // 보일러실 선반 수직 기둥
    });

    // 4단 선반판 (바닥에서 0.15m, 0.68m, 1.21m, 1.74m 위치)
    [0.15, 0.68, 1.21, 1.74].forEach(sy => {
      addBox(shW, 0.025, shL, cx(shX0, shW), y1 + sy, cz(shZ0, shL), matWood, 'f1'); // 보일러실 선반 단별 선반판(4단)
    });
  });

  // ==========================================================================
  // [7-5] 1층 -> 2층 180도 사선 회전(와인더) 계단 (1층~2층 바닥 간 3.0m 기준)
  // ==========================================================================
  const totalSteps = 18;
  const stepRise = (HOUSE_CONFIG.H_F1 + 0.30) / totalSteps; // 3.0m / 18단
  const stepThickness = 0.16;

  // [7-5-1] 하부 직선 계단 1~5단 (Z=2.0m 시작 -> 칸막이벽 끝 Z=1.0m까지 상승)
  const stair1W = 0.88;
  const stair1X = cx(0.96, stair1W);
  for (let s = 0; s < 5; s++) {
    const h = stepRise * (s + 1);
    const zPos = 1.80 - s * 0.20;
    addBox(stair1W, h, 0.20, stair1X, y1 + h / 2, cz(zPos, 0.20), matWood, 'f1');
  }

  // [7-5-2] 뒤쪽 개방 구간(Z=0.16~1.0m) 4단 사선 와인더 회전 계단 (6~9단)
  const px = cx(0.90, 0), pz = cz(1.00, 0);
  const xL = cx(0.16, 0), xR = cx(1.84, 0);
  const zBack = cz(0.16, 0), zTurn = cz(1.00, 0);
  addPolyPrism([[px, pz], [xR, zTurn], [xR, zBack]], y1, y1 + stepRise * 6, matWood, 'f1');
  addPolyPrism([[px, pz], [xR, zBack], [px, zBack]], y1, y1 + stepRise * 7, matWood, 'f1');
  addPolyPrism([[px, pz], [px, zBack], [xL, zBack]], y1 + stepRise * 8 - stepThickness, y1 + stepRise * 8, matWood, 'f1');
  addPolyPrism([[px, pz], [xL, zBack], [xL, zTurn]], y1 + stepRise * 9 - stepThickness, y1 + stepRise * 9, matWood, 'f1');

  // [7-5-3] 상부 직선 계단 10~17단 (8개 동일 크기 계단을 올라가는 방향에 맞춰 공중에 띄움)
  const stair2W = 0.68;
  const stair2X = cx(0.16, stair2W);
  const stair2Count = 8;
  const stair2Run = (3.50 - 1.00) / stair2Count;
  for (let s = 0; s < stair2Count; s++) {
    const stepNum = 10 + s;
    const hTop = stepRise * stepNum;
    const zPos = 1.00 + s * stair2Run;
    addBox(stair2W, stepThickness, stair2Run, stair2X, y1 + hTop - stepThickness / 2, cz(zPos, stair2Run), matWood, 'f1');
  }
}
