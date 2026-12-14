// ============================================================================
// [모듈 1] Three.js WebGL 기반 3D 고정 렌더링 엔진 (가구 사라짐/깜빡임 100% 해결)
// ============================================================================

// ----------------------------------------------------------------------------
// [1-1] 재질 및 색상 팔레트 정의 (RGB 배열)
// ----------------------------------------------------------------------------
const PAL = {
  stucco:    [245, 242, 235], // 본채 외벽 스타코
  wallInt:   [250, 249, 246], // 실내 벽체
  wallCap:   [54, 58, 66],    // 벽체 상단 단면 마감선
  wood:      [204, 152, 98],  // 원목 가구·마루
  tile:      [188, 194, 200], // 화장실·현관 타일
  deck:      [166, 112, 68],  // 외부 합성목 데크
  concrete:  [185, 190, 196], // 기초·옹벽 콘크리트
  roof:      [64, 68, 86],    // 본채·창고 지붕재
  frame:     [46, 50, 62],    // 창호 프레임
  glass:     [155, 210, 235], // 반투명 유리
  door:      [115, 90, 70],   // 출입문·방문
  ground:    [224, 226, 220], // 대지 바닥면
  house1:    [205, 210, 216], // 좌측 기존 주1동
  shed:      [185, 194, 204]  // 우측 창고 외벽
};

// ----------------------------------------------------------------------------
// [1-2] Three.js 씬(Scene), 카메라(Camera), 렌더러(Renderer) 및 컨트롤 초기화
// ----------------------------------------------------------------------------
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe6eef6);

const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(0, 14, 12);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.insertBefore(renderer.domElement, document.body.firstChild);
renderer.domElement.id = 'view3d';

const controls = new THREE.OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxPolarAngle = Math.PI / 2 - 0.03;

// ----------------------------------------------------------------------------
// [1-3] 자연광(반구광) 및 그림자(직사광) 설정
// ----------------------------------------------------------------------------
const hemiLight = new THREE.HemisphereLight(0xffffff, 0xd8d0c5, 0.72);
scene.add(hemiLight);

const dirLight = new THREE.DirectionalLight(0xfff8ee, 0.68);
dirLight.position.set(-12, 22, 14);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 2048;
dirLight.shadow.mapSize.height = 2048;
dirLight.shadow.camera.near = 1;
dirLight.shadow.camera.far = 60;
const d = 16;
dirLight.shadow.camera.left = -d;
dirLight.shadow.camera.right = d;
dirLight.shadow.camera.top = d;
dirLight.shadow.camera.bottom = -d;
dirLight.shadow.bias = -0.0005;
scene.add(dirLight);

// ----------------------------------------------------------------------------
// [1-4] 구조별 레이어 그룹 관리 (본채 1·2층·지붕 + 대지·창고 본체·창고 지붕)
// ----------------------------------------------------------------------------
  const layerGroups = {
  siteGround: new THREE.Group(), // 대지 바닥·그리드선 (기존건물·창고 숨김 시에도 유지)
  site:       new THREE.Group(), // 대지 주변 기존 주1동·부대시설
  shed:       new THREE.Group(), // 우측 창고 본체·문·창문·선반
  shedRoof:   new THREE.Group(), // 우측 창고 사선 지붕 (창고 평면도 시 숨김)
  base:       new THREE.Group(), // 본채 기초·데크·경사로
  f1:         new THREE.Group(), // 본채 1층 구조 및 가구
  f2:         new THREE.Group(), // 본채 2층 구조 및 가구
  roof:       new THREE.Group()  // 본채 지붕
};

Object.values(layerGroups).forEach(g => scene.add(g));

function setGroupVisible(groupName, visible) {
  if (layerGroups[groupName]) {
    layerGroups[groupName].visible = Boolean(visible);
  }
}

const extMeshes = [];  // 외벽 반투명(X-ray) 대상 메시 배열
const wallMeshes = []; // 외벽 + 실내 내벽 통합 투시 대상 메시 배열
const labels = [];     // 3D 공간 텍스트 라벨 배열

// 1층 안방 화장대 1안(분리형) / 2안(빌트인 3단) 실시간 전환 그룹
const bed1VanityGroups = {
  opt1: new THREE.Group(),
  opt2: new THREE.Group()
};
bed1VanityGroups.opt1.visible = false; // 초기값: 2안(빌트인) 표시
bed1VanityGroups.opt2.visible = true;
layerGroups.f1.add(bed1VanityGroups.opt1);
layerGroups.f1.add(bed1VanityGroups.opt2);

function setBed1Vanity(optionNum) {
  bed1VanityGroups.opt1.visible = (optionNum === 1);
  bed1VanityGroups.opt2.visible = (optionNum === 2);
}

// 1층 주방 바닥 1안(그레이 타일) / 2안(거실 동일 오크 강마루) 실시간 전환 그룹
const kitchenFloorGroups = {
  opt1: new THREE.Group(), // 그레이 포세린 타일
  opt2: new THREE.Group()  // 거실 동일 강마루 (전체 마루 노출용 빈 그룹)
};
kitchenFloorGroups.opt1.visible = true;  // 초기값: 1안(그레이 타일) 표시
kitchenFloorGroups.opt2.visible = false;
layerGroups.f1.add(kitchenFloorGroups.opt1);
layerGroups.f1.add(kitchenFloorGroups.opt2);

function setKitchenFloor(optionNum) {
  kitchenFloorGroups.opt1.visible = (optionNum === 1);
  kitchenFloorGroups.opt2.visible = (optionNum === 2);
}

// ----------------------------------------------------------------------------
// [1-5] 기본 3D 도형·건축 요소 생성 유틸리티 (박스, 벽체, 가구, 창호, 다각형 면)
// ----------------------------------------------------------------------------
const _brickTextureCache = {};

function getBrickVeneerTexture(baseRgb) {
  const key = baseRgb.join(',');
  if (_brickTextureCache[key]) return _brickTextureCache[key];

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  // 줄눈(모르타르) 배경
  ctx.fillStyle = '#d6d2c9';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const rows = 4;
  const cols = 4;
  const mortar = 4;
  const rowH = canvas.height / rows;
  const colW = canvas.width / cols;

  for (let r = 0; r < rows; r++) {
    const shiftX = (r % 2) * (colW * 0.5);
    for (let c = -1; c <= cols; c++) {
      // 파벽돌 특유의 벽돌 낱장별 미세 색조 차이
      const delta = ((r * 5 + c * 11) % 5 - 2) * 8;
      const rr = Math.min(255, Math.max(0, baseRgb[0] + delta));
      const gg = Math.min(255, Math.max(0, baseRgb[1] + delta * 0.7));
      const bb = Math.min(255, Math.max(0, baseRgb[2] + delta * 0.5));

      ctx.fillStyle = `rgb(${rr | 0}, ${gg | 0}, ${bb | 0})`;
      ctx.fillRect(
        c * colW + shiftX + mortar * 0.5,
        r * rowH + mortar * 0.5,
        colW - mortar,
        rowH - mortar
      );
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.needsUpdate = true;

  _brickTextureCache[key] = tex;
  return tex;
}

function rgbToHex(rgb) {
  return (rgb[0] << 16) | (rgb[1] << 8) | rgb[2];
}

function makeMat(rgb, opts = {}) {
  const alpha = opts.alpha !== undefined ? opts.alpha : 1.0;
  const isBrick = opts.pattern === 'brick';
  const matOptions = {
    color: isBrick ? 0xffffff : rgbToHex(rgb),
    transparent: alpha < 1.0,
    opacity: alpha,
    side: THREE.DoubleSide
  };

  if (isBrick) {
    matOptions.map = getBrickVeneerTexture(rgb);
  }

  return new THREE.MeshLambertMaterial(matOptions);
}

// 육면체(박스) 생성 (상단 단면 색상 분리, 파벽돌 패턴 및 모형 외곽선 지원)
function addBox(w, h, d, x, y, z, rgb, layer, opts = {}) {
  const group = layerGroups[layer] || layerGroups.f1;
  const geom = new THREE.BoxGeometry(w, h, d);

  let mat;
  if (opts.topRgb || opts.topPattern) {
    const sideMat = makeMat(rgb, opts);
    const topOpts = Object.assign({}, opts, {
      pattern: opts.topPattern || opts.pattern
    });
    const topMat = makeMat(opts.topRgb || rgb, topOpts);
    mat = [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];
  } else {
    mat = makeMat(rgb, opts);
  }

  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = (opts.alpha === undefined || opts.alpha >= 0.9);
  mesh.receiveShadow = true;
  mesh.userData.dims = { w, h, d };
  mesh.userData.layer = layer;

  // 미세한 외곽선(건축 모형 느낌)
  if (opts.stroke !== false && h > 0.03) {
    const edges = new THREE.EdgesGeometry(geom);
    const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({
      color: 0x2a303a, transparent: true, opacity: 0.18
    }));
    mesh.add(line);
  }

  if (opts.isExt) extMeshes.push(mesh);
  if (opts.isExt || opts.isWall) wallMeshes.push(mesh);
  group.add(mesh);
  return mesh;
}

// 건축 벽체 생성 (상단 단면에 wallCap 색상 자동 적용 + 투시 대상 등록)
function addWall(w, h, d, x, y, z, rgb, layer, isExt = false) {
  return addBox(w, h, d, x, y, z, rgb, layer, { isExt, isWall: true, topRgb: PAL.wallCap });
}

// 실내 가구 생성
function addFurn(w, h, d, x, y, z, rgb, layer) {
  return addBox(w, h, d, x, y, z, rgb, layer);
}

// 창호 프레임 + 분할 바 + 반투명 유리 생성 (전·후면창 및 좌·우측면창 자동 판별)
function addWindow(w, h, d, x, y, z, layer, divisions = 2) {
  const fT = 0.05; // 창틀 두께 (5cm)

  if (w >= d) {
    // 전면/후면 가로 창문 (4면 창틀 + 중간 분할 바 + 파란색 반투명 유리)
    addBox(w, fT, d, x, y - h / 2 + fT / 2, z, PAL.frame, layer); // 하부 창틀
    addBox(w, fT, d, x, y + h / 2 - fT / 2, z, PAL.frame, layer); // 상부 창틀
    addBox(fT, h, d, x - w / 2 + fT / 2, y, z, PAL.frame, layer); // 좌측 창틀
    addBox(fT, h, d, x + w / 2 - fT / 2, y, z, PAL.frame, layer); // 우측 창틀

    if (divisions >= 2) {
      for (let i = 1; i < divisions; i++) {
        const offset = -w / 2 + (w / divisions) * i;
        addBox(0.04, h - fT * 2, d + 0.01, x + offset, y, z, PAL.frame, layer);
      }
    }

    addBox(w - fT * 2, h - fT * 2, 0.03, x, y, z, PAL.glass, layer, { alpha: 0.45, stroke: false });
  } else {
    // 좌/우측면 세로 창문 (w: 벽두께, d: 창문 가로폭)
    addBox(w, fT, d, x, y - h / 2 + fT / 2, z, PAL.frame, layer);
    addBox(w, fT, d, x, y + h / 2 - fT / 2, z, PAL.frame, layer);
    addBox(w, h, fT, x, y, z - d / 2 + fT / 2, PAL.frame, layer);
    addBox(w, h, fT, x, y, z + d / 2 - fT / 2, PAL.frame, layer);

    if (divisions >= 2) {
      for (let i = 1; i < divisions; i++) {
        const offset = -d / 2 + (d / divisions) * i;
        addBox(w + 0.01, h - fT * 2, 0.04, x, y, z + offset, PAL.frame, layer);
      }
    }

    addBox(0.03, h - fT * 2, d - fT * 2, x, y, z, PAL.glass, layer, { alpha: 0.45, stroke: false });
  }
}

// 임의의 3~4각형 면 생성 (경사로, 지붕 경사면, 박공 삼각벽, 대지 등)
function addFace(pts, rgb, layer, opts = {}) {
  const group = layerGroups[layer] || layerGroups.f1;
  const geom = new THREE.BufferGeometry();
  const vertices = [];

  if (pts.length === 3) {
    vertices.push(...pts[0], ...pts[1], ...pts[2]);
  } else if (pts.length === 4) {
    vertices.push(...pts[0], ...pts[1], ...pts[2]);
    vertices.push(...pts[0], ...pts[2], ...pts[3]);
  }

  geom.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geom.computeVertexNormals();

  const mesh = new THREE.Mesh(geom, makeMat(rgb, opts));
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData.layer = layer;
  if (opts.isExt) extMeshes.push(mesh);
  if (opts.isExt || opts.isWall) wallMeshes.push(mesh);
  group.add(mesh);
  return mesh;
}

// ----------------------------------------------------------------------------
// [1-6] 3D 공간 라벨 생성 및 화면 투영 업데이트
// ----------------------------------------------------------------------------
function addLabel(text, x, y, z, layer) {
  const el = document.createElement('div');
  el.className = 'label-tag';
  el.textContent = text;
  document.getElementById('label-container').appendChild(el);
  labels.push({ el, pos: new THREE.Vector3(x, y, z), layer });
}

function updateLabels() {
  const showLabels = document.getElementById('chk-labels').checked;
  const showF2 = document.getElementById('chk-f2').checked;
  const showSite = document.getElementById('chk-site').checked;

  labels.forEach(lb => {
    if (!showLabels || (lb.layer === 'f2' && !showF2) || ((lb.layer === 'site' || lb.layer === 'shed') && !showSite)) {
      lb.el.style.display = 'none';
      return;
    }
    const v = lb.pos.clone().project(camera);
    if (v.z > 1) {
      lb.el.style.display = 'none';
    } else {
      lb.el.style.display = 'block';
      lb.el.style.left = ((v.x + 1) / 2 * window.innerWidth) + 'px';
      lb.el.style.top = ((-v.y + 1) / 2 * window.innerHeight) + 'px';
    }
  });
}

// ----------------------------------------------------------------------------
// [1-7] 레이어 가시성 제어(체크박스·버튼 연동) 및 카메라 시점 프리셋 전환
// ----------------------------------------------------------------------------

function updateVisibility() {
  const showRoof = document.getElementById('chk-roof').checked;
  const showF2 = document.getElementById('chk-f2').checked;
  const isXray = document.getElementById('chk-xray').checked;
  const showSite = document.getElementById('chk-site').checked;
  const isShedMode = document.getElementById('btn-shed') && document.getElementById('btn-shed').classList.contains('active');

  const xrayBtn = document.getElementById('btn-xray');
  if (xrayBtn) {
    xrayBtn.classList.toggle('active', isXray);
  }

  layerGroups.siteGround.visible = true;
  layerGroups.roof.visible = showRoof;
  layerGroups.f2.visible = showF2;
  layerGroups.site.visible = showSite;
  layerGroups.shed.visible = showSite;
  layerGroups.shedRoof.visible = showSite && showRoof && !isShedMode;

  wallMeshes.forEach(m => {
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    mats.forEach(mat => {
      mat.transparent = isXray;
      mat.opacity = isXray ? 0.20 : 1.0;
      mat.depthWrite = !isXray;
      mat.needsUpdate = true;
    });
  });
}

// '외벽 투시' 버튼 클릭 토글 함수
function toggleXray() {
  const chk = document.getElementById('chk-xray');
  if (chk) {
    chk.checked = !chk.checked;
    updateVisibility();
  }
}

function setLayerState(roof, f2, xray) {
  document.getElementById('chk-roof').checked = roof;
  document.getElementById('chk-f2').checked = f2;
  document.getElementById('chk-xray').checked = xray;
}

function setView(mode) {
  document.querySelectorAll('#ui-panel button:not(#btn-xray):not(#btn-measure)').forEach(b => b.classList.remove('active'));
  const btn = document.getElementById('btn-' + mode);
  if (btn) btn.classList.add('active');

  // 기본 카메라 화각·클리핑·줌 거리 복원 (좁은 실내 뷰에서 빠져나올 때 대비)
  camera.near = 0.1;
  camera.fov = 42;
  camera.updateProjectionMatrix();
  controls.minDistance = 0;

  if (mode === 'overview') {
    setLayerState(true, true, false);
    camera.position.set(10, 14, 18);
    controls.target.set(0, 1.5, 0);
  } else if (mode === 'front') {
    setLayerState(true, true, false);
    camera.position.set(0, 5.5, 19);
    controls.target.set(0, 2.2, 0);
  } else if (mode === 'floor1') {
    setLayerState(false, false, false);
    camera.position.set(0, 11.5, 8.5);
    controls.target.set(0, 0.5, 0.3);
  } else if (mode === 'bed1_closet') {
    // 1층 침실1(안방) 3단 붙박이장 & 중앙 빌트인 화장대 뷰 (벽체 경계가 함께 보이도록 소폭 줌아웃)
    setLayerState(false, false, false);
    camera.near = 0.05;
    camera.fov = 60;
    camera.updateProjectionMatrix();
    controls.minDistance = 0.3;

    const camX = typeof cx === 'function' ? cx(3.72, 0) : -0.63;
    const tgtX = typeof cx === 'function' ? cx(0.35, 0) : -4.00;
    const midZ = typeof cz === 'function' ? cz(4.78, 0) : 1.53;
    camera.position.set(camX, 1.65, midZ);
    controls.target.set(tgtX, 1.40, midZ);
  } else if (mode === 'floor2') {
    setLayerState(false, true, false);
    camera.position.set(-1.5, 13.5, 8.5);
    controls.target.set(-1.5, 3.5, 0);
  } else if (mode === 'shed') {
    // 창고 평면도: 지붕 제거 + 창고 중심 상단 수직 뷰
    document.getElementById('chk-site').checked = true;
    setLayerState(false, false, false);
    const shedX = (typeof HOUSE_CONFIG !== 'undefined' ? HOUSE_CONFIG.W : 8.7) / 2
                + (typeof SITE_CONFIG !== 'undefined' ? SITE_CONFIG.shedGapRight : 0.5)
                + (typeof SITE_CONFIG !== 'undefined' ? SITE_CONFIG.shedW : 3.0) / 2;
    const shedZ = (typeof HOUSE_CONFIG !== 'undefined' ? HOUSE_CONFIG.D : 6.0) / 2
                - (typeof SITE_CONFIG !== 'undefined' ? SITE_CONFIG.shedD : 6.0) / 2;
    camera.position.set(shedX, 20, shedZ + 0.01);
    controls.target.set(shedX, 0.8, shedZ);
  } else if (mode === 'kitchen') {
    setLayerState(false, false, false);
    camera.position.set(4.5, 6.2, 4.8);
    controls.target.set(2.2, 0.8, -0.8);
  } else if (mode === 'right') {
    setLayerState(true, true, false);
    camera.position.set(14, 9.5, 11);
    controls.target.set(2.0, 1.5, 0);
  }
  updateVisibility();
}

// ----------------------------------------------------------------------------
// [1-8] 메인 렌더링 루프 및 창 크기 반응형 처리
// ----------------------------------------------------------------------------
function animate() {
  requestAnimationFrame(animate);
  controls.update();
  updateLabels();
  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// 페이지 초기 로드 시 기존 전체 조감도(overview) 상태로 시작
window.addEventListener('DOMContentLoaded', () => {
  if (typeof setView === 'function') {
    setView('overview');
  }
});

// ----------------------------------------------------------------------------
// [1-9] 3D 조감도 직선 거리 측정 + 부재 클릭 치수 조회 + 크기·위치 수정
// ----------------------------------------------------------------------------
let measureMode = false;
let measurePoints = [];
const measureGroup = new THREE.Group();
scene.add(measureGroup);

let selectedInspectMesh = null;
let inspectBoxHelper = null;

const toolRaycaster = new THREE.Raycaster();
const toolPointer = new THREE.Vector2();
let downPos = { x: 0, y: 0 };

function isObjectVisibleInScene(obj) {
  let curr = obj;
  while (curr) {
    if (curr.visible === false) return false;
    curr = curr.parent;
  }
  return true;
}

function getVisibleTargetMeshes() {
  const targets = [];
  Object.values(layerGroups).forEach(grp => {
    if (!grp.visible) return;
    grp.traverse(obj => {
      if (obj.isMesh && isObjectVisibleInScene(obj)) {
        targets.push(obj);
      }
    });
  });
  return targets;
}

function clearMeasureVisuals() {
  while (measureGroup.children.length > 0) {
    const obj = measureGroup.children.pop();
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) obj.material.dispose();
  }
  measurePoints = [];
}

function updateMeasureHud(text) {
  const el = document.getElementById('measure-readout');
  if (el) el.textContent = text;
}

function toggleMeasureMode() {
  measureMode = !measureMode;
  const btn = document.getElementById('btn-measure');
  if (btn) btn.classList.toggle('active', measureMode);

  controls.enableRotate = !measureMode;
  renderer.domElement.style.cursor = measureMode ? 'crosshair' : 'grab';

  if (measureMode) {
    clearMeasureVisuals();
    updateMeasureHud('첫 번째 지점을 클릭하세요');
  } else {
    clearMeasureVisuals();
    updateMeasureHud('거리측정 꺼짐');
  }
}

function addMeasurePointMarker(pt) {
  const geom = new THREE.SphereGeometry(0.07, 16, 16);
  const mat = new THREE.MeshBasicMaterial({ color: 0xe11d48 });
  const sphere = new THREE.Mesh(geom, mat);
  sphere.position.copy(pt);
  measureGroup.add(sphere);
}

function addMeasureLine(ptA, ptB) {
  const geom = new THREE.BufferGeometry().setFromPoints([ptA, ptB]);
  const mat = new THREE.LineBasicMaterial({ color: 0xe11d48 });
  const line = new THREE.Line(geom, mat);
  measureGroup.add(line);
}

function clearInspectHighlight() {
  if (inspectBoxHelper) {
    scene.remove(inspectBoxHelper);
    if (inspectBoxHelper.geometry) inspectBoxHelper.geometry.dispose();
    if (inspectBoxHelper.material) inspectBoxHelper.material.dispose();
    inspectBoxHelper = null;
  }
}

function updateInspectHud(text) {
  const el = document.getElementById('inspect-readout');
  if (el) el.textContent = text;
}

function ensureInitialSnapshot(mesh) {
  if (!mesh.userData.initialState) {
    const box = new THREE.Box3().setFromObject(mesh);
    const size = new THREE.Vector3();
    box.getSize(size);
    mesh.userData.initialState = {
      w: Math.max(size.x, 0.001),
      h: Math.max(size.y, 0.001),
      d: Math.max(size.z, 0.001),
      scale: mesh.scale.clone(),
      position: mesh.position.clone()
    };
  }
}

function populateTransformInputs(mesh) {
  const ctrl = document.getElementById('inspect-edit-controls');
  if (!mesh) {
    if (ctrl) ctrl.style.display = 'none';
    return;
  }

  ensureInitialSnapshot(mesh);
  mesh.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(mesh);
  const size = new THREE.Vector3();
  box.getSize(size);

  if (ctrl) ctrl.style.display = 'block';
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = Number(val).toFixed(2);
  };

  setVal('edit-w', size.x);
  setVal('edit-d', size.z);
  setVal('edit-h', size.y);
  setVal('edit-x', mesh.position.x);
  setVal('edit-y', mesh.position.y);
  setVal('edit-z', mesh.position.z);
}

function refreshSelectedInspectDisplay(mesh) {
  if (!mesh) return;
  mesh.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(mesh);
  const size = new THREE.Vector3();
  box.getSize(size);

  clearInspectHighlight();
  inspectBoxHelper = new THREE.Box3Helper(box, 0x2563eb);
  scene.add(inspectBoxHelper);

  const layerName = mesh.userData && mesh.userData.layer ? mesh.userData.layer : '구조';
  updateInspectHud(
    `[${layerName}] 가로(X): ${size.x.toFixed(2)}m · 세로(Z): ${size.z.toFixed(2)}m · 높이(Y): ${size.y.toFixed(2)}m`
  );
  populateTransformInputs(mesh);
}

function applySelectedTransform() {
  if (!selectedInspectMesh) return;
  ensureInitialSnapshot(selectedInspectMesh);

  const newW = Math.max(parseFloat(document.getElementById('edit-w').value) || 0.01, 0.01);
  const newD = Math.max(parseFloat(document.getElementById('edit-d').value) || 0.01, 0.01);
  const newH = Math.max(parseFloat(document.getElementById('edit-h').value) || 0.01, 0.01);

  const newX = parseFloat(document.getElementById('edit-x').value);
  const newY = parseFloat(document.getElementById('edit-y').value);
  const newZ = parseFloat(document.getElementById('edit-z').value);

  const init = selectedInspectMesh.userData.initialState;
  selectedInspectMesh.scale.set(
    init.scale.x * (newW / init.w),
    init.scale.y * (newH / init.h),
    init.scale.z * (newD / init.d)
  );

  if (!Number.isNaN(newX) && !Number.isNaN(newY) && !Number.isNaN(newZ)) {
    selectedInspectMesh.position.set(newX, newY, newZ);
  }

  refreshSelectedInspectDisplay(selectedInspectMesh);
}

function resetSelectedTransform() {
  if (!selectedInspectMesh || !selectedInspectMesh.userData.initialState) return;
  const init = selectedInspectMesh.userData.initialState;
  selectedInspectMesh.scale.copy(init.scale);
  selectedInspectMesh.position.copy(init.position);
  refreshSelectedInspectDisplay(selectedInspectMesh);
}

renderer.domElement.addEventListener('pointerdown', (ev) => {
  if (ev.button !== 0) return;
  downPos = { x: ev.clientX, y: ev.clientY };
});

renderer.domElement.addEventListener('pointerup', (ev) => {
  if (ev.button !== 0) return;
  const moved = Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y);
  if (moved > 4) return; // 화면 드래그 이동·회전 중에는 클릭 처리 생략

  const rect = renderer.domElement.getBoundingClientRect();
  toolPointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  toolPointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;

  toolRaycaster.setFromCamera(toolPointer, camera);
  const hits = toolRaycaster.intersectObjects(getVisibleTargetMeshes(), false);

  // 1) 거리측정 모드
  if (measureMode) {
    if (!hits.length) return;
    const hitPt = hits[0].point.clone();

    if (measurePoints.length >= 2) {
      clearMeasureVisuals();
    }
    measurePoints.push(hitPt);
    addMeasurePointMarker(hitPt);

    if (measurePoints.length === 1) {
      updateMeasureHud('두 번째 지점을 클릭하세요');
    } else if (measurePoints.length === 2) {
      const [p1, p2] = measurePoints;
      addMeasureLine(p1, p2);
      const dist = p1.distanceTo(p2);
      const dx = Math.abs(p2.x - p1.x);
      const dy = Math.abs(p2.y - p1.y);
      const dz = Math.abs(p2.z - p1.z);
      updateMeasureHud(
        `거리: ${dist.toFixed(2)}m (X: ${dx.toFixed(2)}m · Y: ${dy.toFixed(2)}m · Z: ${dz.toFixed(2)}m)`
      );
    }
    return;
  }

  // 2 & 3) 부재 클릭 치수 조회 + 크기/위치 수정 대상 선택
  if (!hits.length) {
    selectedInspectMesh = null;
    clearInspectHighlight();
    populateTransformInputs(null);
    updateInspectHud('부재를 클릭하면 가로·세로·높이가 표시됩니다');
    return;
  }

  selectedInspectMesh = hits[0].object;
  refreshSelectedInspectDisplay(selectedInspectMesh);
});
