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
const furnGroups = []; // 개별 가구 그룹 배열 (통째 선택·이동·회전·크기 수정용)
let _activeFurnGroup = null;
let _looseFurnCtx = null; // 개별 선택 모드(싱크대 부재 등 낱개 그룹화용)

// 지정 구간 안의 addBox/addFurn 호출을 1개짜리 독립 가구 그룹으로 자동 분리
function addLooseFurnBoxes(prefix, layer, buildFn) {
  const prev = _looseFurnCtx;
  _looseFurnCtx = { prefix, layer, count: 0 };
  try {
    buildFn();
  } finally {
    _looseFurnCtx = prev;
  }
}

// 가구 단위 THREE.Group 생성 (피벗을 가구 바닥 중심으로 자동 이동)
function addFurnGroup(name, layer, parentGroup, buildFn) {
  const grp = new THREE.Group();
  grp.userData.isFurnGroup = true;
  grp.userData.furnName = name;
  grp.userData.layer = layer;
  grp.userData.rotDeg = 0;

  const targetParent = parentGroup || layerGroups[layer] || layerGroups.f1;
  targetParent.add(grp);

  const prev = _activeFurnGroup;
  _activeFurnGroup = grp;
  try {
    buildFn(grp);
  } finally {
    _activeFurnGroup = prev;
  }

  if (grp.children.length > 0) {
    grp.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(grp);
    const center = new THREE.Vector3();
    box.getCenter(center);
    const pivotX = center.x;
    const pivotY = box.min.y;
    const pivotZ = center.z;

    grp.children.forEach(ch => {
      ch.position.x -= pivotX;
      ch.position.y -= pivotY;
      ch.position.z -= pivotZ;
    });
    grp.position.set(pivotX, pivotY, pivotZ);
    grp.updateMatrixWorld(true);

    const size = new THREE.Vector3();
    box.getSize(size);
    grp.userData.initialState = {
      w: Math.max(size.x, 0.001),
      h: Math.max(size.y, 0.001),
      d: Math.max(size.z, 0.001),
      scale: grp.scale.clone(),
      position: grp.position.clone(),
      rotDeg: 0
    };
  }

  furnGroups.push(grp);
  return grp;
}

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
  const group = _activeFurnGroup || layerGroups[layer] || layerGroups.f1;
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

  if (_looseFurnCtx && !_activeFurnGroup) {
    _looseFurnCtx.count += 1;
    const itemName = `${_looseFurnCtx.prefix} #${_looseFurnCtx.count}`;
    const itemLayer = layer || _looseFurnCtx.layer || 'f1';
    const grp = new THREE.Group();
    grp.userData.isFurnGroup = true;
    grp.userData.isLooseFurn = true;
    grp.userData.furnName = itemName;
    grp.userData.layer = itemLayer;
    grp.userData.rotDeg = 0;

    (layerGroups[itemLayer] || layerGroups.f1).add(grp);
    const pivotX = mesh.position.x;
    const pivotY = mesh.position.y - h / 2;
    const pivotZ = mesh.position.z;
    mesh.position.set(0, h / 2, 0);
    grp.position.set(pivotX, pivotY, pivotZ);
    grp.add(mesh);
    grp.updateMatrixWorld(true);

    grp.userData.initialState = {
      w: Math.max(w, 0.001),
      h: Math.max(h, 0.001),
      d: Math.max(d, 0.001),
      scale: grp.scale.clone(),
      position: grp.position.clone(),
      rotDeg: 0
    };
    furnGroups.push(grp);
    return mesh;
  }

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
  const group = _activeFurnGroup || layerGroups[layer] || layerGroups.f1;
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

function toggleLabels() {
  const chk = document.getElementById('chk-labels');
  if (!chk) return;
  chk.checked = !chk.checked;
  if (typeof syncLabelsToggleButton === 'function') syncLabelsToggleButton();
  updateLabels();
}

function setLayerState(roof, f2, xray) {
  document.getElementById('chk-roof').checked = roof;
  document.getElementById('chk-f2').checked = f2;
  document.getElementById('chk-xray').checked = xray;
}

function setView(mode) {
  document.querySelectorAll('#ui-panel .view-btn').forEach(b => b.classList.remove('active'));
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
const clearanceGroup = new THREE.Group();
scene.add(clearanceGroup);
const customFurnGroups = [];
const deletedFurnNames = [];
let customFurnCounter = 0;
const layoutSlots = { A: null, B: null, C: null }; // 메모리 기반 슬롯 보관 (새로고침 시 초기화)
let activeLayoutSlot = 'A';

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

function findFurnGroupAncestor(obj) {
  let curr = obj;
  while (curr) {
    if (curr.userData && curr.userData.isFurnGroup) return curr;
    curr = curr.parent;
  }
  return null;
}

function isFurnOnlyMode() {
  const chk = document.getElementById('chk-furn-only');
  return chk ? chk.checked : true;
}

function getVisibleTargetMeshes(furnOnly = false) {
  const targets = [];
  Object.values(layerGroups).forEach(grp => {
    if (!grp.visible) return;
    grp.traverse(obj => {
      if (obj.isMesh && isObjectVisibleInScene(obj)) {
        if (!furnOnly || findFurnGroupAncestor(obj)) {
          targets.push(obj);
        }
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

function clearClearanceVisuals() {
  while (clearanceGroup.children.length > 0) {
    const obj = clearanceGroup.children.pop();
    if (obj.geometry) obj.geometry.dispose();
    if (obj.material) obj.material.dispose();
  }
}

function isClearanceEnabled() {
  const chk = document.getElementById('chk-clearance');
  return chk ? chk.checked : true;
}

function addClearanceLine(p1, p2, colorHex, axis) {
  const geom = new THREE.BufferGeometry().setFromPoints([p1, p2]);
  const mat = new THREE.LineBasicMaterial({ color: colorHex, depthTest: false, transparent: true, opacity: 0.9 });
  const line = new THREE.Line(geom, mat);
  line.renderOrder = 999;
  clearanceGroup.add(line);

  // 양끝 치수 눈금선
  const tick = 0.08;
  const tickPts = axis === 'x'
    ? [
        new THREE.Vector3(p1.x, p1.y, p1.z - tick), new THREE.Vector3(p1.x, p1.y, p1.z + tick),
        new THREE.Vector3(p2.x, p2.y, p2.z - tick), new THREE.Vector3(p2.x, p2.y, p2.z + tick)
      ]
    : [
        new THREE.Vector3(p1.x - tick, p1.y, p1.z), new THREE.Vector3(p1.x + tick, p1.y, p1.z),
        new THREE.Vector3(p2.x - tick, p2.y, p2.z), new THREE.Vector3(p2.x + tick, p2.y, p2.z)
      ];
  const tickGeom = new THREE.BufferGeometry().setFromPoints(tickPts);
  const tickLines = new THREE.LineSegments(tickGeom, mat.clone());
  tickLines.renderOrder = 999;
  clearanceGroup.add(tickLines);
}

function computeAndDrawClearances(obj, targetBox) {
  clearClearanceVisuals();
  if (!obj || !isClearanceEnabled()) return null;

  const layer = obj.userData && obj.userData.layer;
  if (layer !== 'f1' && layer !== 'f2') return null;

  const obsBoxes = [];
  wallMeshes.forEach(m => {
    if (m.userData && m.userData.layer === layer && isObjectVisibleInScene(m)) {
      m.updateMatrixWorld(true);
      obsBoxes.push(new THREE.Box3().setFromObject(m));
    }
  });
  furnGroups.forEach(g => {
    if (g !== obj && g.userData && g.userData.layer === layer && isObjectVisibleInScene(g)) {
      g.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(g);
      if ((b.max.y - b.min.y) > 0.03) {
        obsBoxes.push(b);
      }
    }
  });

  const best = { left: null, right: null, back: null, front: null };
  const trySet = (dir, dist, coord) => {
    if (best[dir] === null || dist < best[dir].dist) {
      best[dir] = { dist, coord };
    }
  };

  obsBoxes.forEach(b => {
    const yOverlap = b.max.y > targetBox.min.y + 0.03 && b.min.y < targetBox.max.y - 0.03;
    if (!yOverlap) return;

    const zOverlap = b.max.z > targetBox.min.z + 0.02 && b.min.z < targetBox.max.z - 0.02;
    if (zOverlap) {
      if (b.max.x <= targetBox.min.x + 0.05) {
        trySet('left', Math.max(0, targetBox.min.x - b.max.x), b.max.x);
      }
      if (b.min.x >= targetBox.max.x - 0.05) {
        trySet('right', Math.max(0, b.min.x - targetBox.max.x), b.min.x);
      }
    }

    const xOverlap = b.max.x > targetBox.min.x + 0.02 && b.min.x < targetBox.max.x - 0.02;
    if (xOverlap) {
      if (b.max.z <= targetBox.min.z + 0.05) {
        trySet('back', Math.max(0, targetBox.min.z - b.max.z), b.max.z);
      }
      if (b.min.z >= targetBox.max.z - 0.05) {
        trySet('front', Math.max(0, b.min.z - targetBox.max.z), b.min.z);
      }
    }
  });

  const midX = (targetBox.min.x + targetBox.max.x) / 2;
  const midZ = (targetBox.min.z + targetBox.max.z) / 2;
  const lineY = targetBox.min.y + Math.min(0.45, Math.max(0.18, (targetBox.max.y - targetBox.min.y) * 0.45));
  const colorForDist = (d) => (d < 0.02 ? 0x64748b : (d < 0.60 ? 0xf59e0b : 0x10b981));

  if (best.left && best.left.dist > 0.01) {
    addClearanceLine(new THREE.Vector3(best.left.coord, lineY, midZ), new THREE.Vector3(targetBox.min.x, lineY, midZ), colorForDist(best.left.dist), 'x');
  }
  if (best.right && best.right.dist > 0.01) {
    addClearanceLine(new THREE.Vector3(targetBox.max.x, lineY, midZ), new THREE.Vector3(best.right.coord, lineY, midZ), colorForDist(best.right.dist), 'x');
  }
  if (best.back && best.back.dist > 0.01) {
    addClearanceLine(new THREE.Vector3(midX, lineY, best.back.coord), new THREE.Vector3(midX, lineY, targetBox.min.z), colorForDist(best.back.dist), 'z');
  }
  if (best.front && best.front.dist > 0.01) {
    addClearanceLine(new THREE.Vector3(midX, lineY, targetBox.max.z), new THREE.Vector3(midX, lineY, best.front.coord), colorForDist(best.front.dist), 'z');
  }

  return {
    left: best.left ? best.left.dist : null,
    right: best.right ? best.right.dist : null,
    back: best.back ? best.back.dist : null,
    front: best.front ? best.front.dist : null
  };
}

function clearInspectHighlight() {
  if (inspectBoxHelper) {
    scene.remove(inspectBoxHelper);
    if (inspectBoxHelper.geometry) inspectBoxHelper.geometry.dispose();
    if (inspectBoxHelper.material) inspectBoxHelper.material.dispose();
    inspectBoxHelper = null;
  }
  clearClearanceVisuals();
}

function updateInspectHud(text) {
  const el = document.getElementById('inspect-readout');
  if (el) el.textContent = text;
}

function ensureInitialSnapshot(obj) {
  if (!obj.userData.initialState) {
    obj.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(obj);
    const size = new THREE.Vector3();
    box.getSize(size);
    obj.userData.initialState = {
      w: Math.max(size.x, 0.001),
      h: Math.max(size.y, 0.001),
      d: Math.max(size.z, 0.001),
      scale: obj.scale.clone(),
      position: obj.position.clone(),
      rotDeg: obj.userData.rotDeg || 0
    };
  }
}

function getCurrentLocalDims(obj) {
  ensureInitialSnapshot(obj);
  const init = obj.userData.initialState;
  return {
    w: init.w * (obj.scale.x / Math.max(init.scale.x, 0.0001)),
    h: init.h * (obj.scale.y / Math.max(init.scale.y, 0.0001)),
    d: init.d * (obj.scale.z / Math.max(init.scale.z, 0.0001))
  };
}

function getHousePlanOffset() {
  const w = typeof HOUSE_CONFIG !== 'undefined' ? HOUSE_CONFIG.W : 8.7;
  const d = typeof HOUSE_CONFIG !== 'undefined' ? HOUSE_CONFIG.D : 6.5;
  return { ox: w / 2, oz: d / 2 };
}

function worldToPlanXZ(wx, wz) {
  const { ox, oz } = getHousePlanOffset();
  return { x: wx + ox, z: wz + oz };
}

function planToWorldXZ(px, pz) {
  const { ox, oz } = getHousePlanOffset();
  return { x: px - ox, z: pz - oz };
}

function getDragSnapSize() {
  const sel = document.getElementById('sel-snap');
  if (!sel) return 0.05;
  const val = parseFloat(sel.value);
  return Number.isNaN(val) ? 0.05 : val;
}

function isDragMoveEnabled() {
  const chk = document.getElementById('chk-drag-move');
  return chk ? chk.checked : true;
}

let isDraggingFurn = false;
let didDragMove = false;
const dragPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const dragIntersect = new THREE.Vector3();
const dragOffset = new THREE.Vector3();

function setToolPointerFromEvent(ev) {
  const rect = renderer.domElement.getBoundingClientRect();
  toolPointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
  toolPointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
}

function populateTransformInputs(obj) {
  const ctrl = document.getElementById('inspect-edit-controls');
  const delBtn = document.getElementById('btn-delete-custom');
  if (!obj) {
    if (ctrl) ctrl.style.display = 'none';
    if (delBtn) delBtn.style.display = 'none';
    return;
  }

  const dims = getCurrentLocalDims(obj);
  const planPos = worldToPlanXZ(obj.position.x, obj.position.z);
  if (ctrl) ctrl.style.display = 'block';
  const canDelete = Boolean(obj.userData && (obj.userData.isCustomFurn || obj.userData.isLooseFurn));
  if (delBtn) delBtn.style.display = canDelete ? 'inline-block' : 'none';
  const setVal = (id, val) => {
    const el = document.getElementById(id);
    if (el) el.value = Number(val).toFixed(2);
  };

  setVal('edit-w', dims.w);
  setVal('edit-d', dims.d);
  setVal('edit-h', dims.h);
  setVal('edit-x', planPos.x);
  setVal('edit-y', obj.position.y);
  setVal('edit-z', planPos.z);
}

function refreshSelectedInspectDisplay(obj, skipInputs = false) {
  if (!obj) return;
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(obj);
  const dims = getCurrentLocalDims(obj);
  const planPos = worldToPlanXZ(obj.position.x, obj.position.z);
  const rotDeg = ((Math.round(obj.userData.rotDeg || 0) % 360) + 360) % 360;

  clearInspectHighlight();
  inspectBoxHelper = new THREE.Box3Helper(box, 0x2563eb);
  scene.add(inspectBoxHelper);

  const clr = computeAndDrawClearances(obj, box);
  const fmtClr = (v) => (v === null ? '-' : `${v.toFixed(2)}m`);
  const clrLine = clr
    ? `\n간격 좌 ${fmtClr(clr.left)} · 우 ${fmtClr(clr.right)} · 뒤 ${fmtClr(clr.back)} · 앞 ${fmtClr(clr.front)}`
    : '';

  const layerName = obj.userData && obj.userData.layer ? obj.userData.layer : '구조';
  const title = obj.userData && obj.userData.furnName
    ? `[${layerName}] ${obj.userData.furnName}`
    : `[${layerName}] 개별 부재`;
  updateInspectHud(
    `${title}\nW: ${dims.w.toFixed(2)} · D: ${dims.d.toFixed(2)} · H: ${dims.h.toFixed(2)}m · 회전: ${rotDeg}°\n도면 X: ${planPos.x.toFixed(2)}m · Z: ${planPos.z.toFixed(2)}m · Y: ${obj.position.y.toFixed(2)}m${clrLine}`
  );
  if (!skipInputs) {
    populateTransformInputs(obj);
  }
}

function applySelectedTransform(skipInputs = false) {
  if (!selectedInspectMesh) return;
  ensureInitialSnapshot(selectedInspectMesh);

  const wVal = parseFloat(document.getElementById('edit-w').value);
  const dVal = parseFloat(document.getElementById('edit-d').value);
  const hVal = parseFloat(document.getElementById('edit-h').value);
  const planX = parseFloat(document.getElementById('edit-x').value);
  const newY = parseFloat(document.getElementById('edit-y').value);
  const planZ = parseFloat(document.getElementById('edit-z').value);

  const init = selectedInspectMesh.userData.initialState;
  if (!Number.isNaN(wVal) && wVal >= 0.01 && !Number.isNaN(dVal) && dVal >= 0.01 && !Number.isNaN(hVal) && hVal >= 0.01) {
    selectedInspectMesh.scale.set(
      init.scale.x * (wVal / init.w),
      init.scale.y * (hVal / init.h),
      init.scale.z * (dVal / init.d)
    );
  }

  if (!Number.isNaN(planX) && !Number.isNaN(newY) && !Number.isNaN(planZ)) {
    const worldPos = planToWorldXZ(planX, planZ);
    selectedInspectMesh.position.set(worldPos.x, newY, worldPos.z);
  }

  refreshSelectedInspectDisplay(selectedInspectMesh, skipInputs);
  if (typeof syncCurrentSlotToMemory === 'function') syncCurrentSlotToMemory();
}

function rotateSelectedFurn(deltaDeg = 90) {
  if (!selectedInspectMesh) return;
  ensureInitialSnapshot(selectedInspectMesh);
  const nextDeg = (((selectedInspectMesh.userData.rotDeg || 0) + deltaDeg) % 360 + 360) % 360;
  selectedInspectMesh.userData.rotDeg = nextDeg;
  selectedInspectMesh.rotation.y = (nextDeg * Math.PI) / 180;
  refreshSelectedInspectDisplay(selectedInspectMesh);
  if (typeof syncCurrentSlotToMemory === 'function') syncCurrentSlotToMemory();
}

function resetSelectedTransform() {
  if (!selectedInspectMesh || !selectedInspectMesh.userData.initialState) return;
  const init = selectedInspectMesh.userData.initialState;
  selectedInspectMesh.scale.copy(init.scale);
  selectedInspectMesh.position.copy(init.position);
  selectedInspectMesh.userData.rotDeg = init.rotDeg || 0;
  selectedInspectMesh.rotation.y = ((init.rotDeg || 0) * Math.PI) / 180;
  refreshSelectedInspectDisplay(selectedInspectMesh);
  if (typeof syncCurrentSlotToMemory === 'function') syncCurrentSlotToMemory();
}

function nudgeSelectedFurn(dx, dz) {
  if (!selectedInspectMesh) return;
  selectedInspectMesh.position.x += dx;
  selectedInspectMesh.position.z += dz;
  refreshSelectedInspectDisplay(selectedInspectMesh);
  if (typeof syncCurrentSlotToMemory === 'function') syncCurrentSlotToMemory();
}

window.addEventListener('keydown', (ev) => {
  const tag = ev.target && ev.target.tagName;
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
  if (!selectedInspectMesh || measureMode) return;

  if (ev.key === 'r' || ev.key === 'R') {
    rotateSelectedFurn(90);
    return;
  }

  const step = ev.shiftKey ? 0.01 : (getDragSnapSize() || 0.05);
  if (ev.key === 'ArrowLeft') {
    ev.preventDefault();
    nudgeSelectedFurn(-step, 0);
  } else if (ev.key === 'ArrowRight') {
    ev.preventDefault();
    nudgeSelectedFurn(step, 0);
  } else if (ev.key === 'ArrowUp') {
    ev.preventDefault();
    nudgeSelectedFurn(0, -step);
  } else if (ev.key === 'ArrowDown') {
    ev.preventDefault();
    nudgeSelectedFurn(0, step);
  }
});

// 캡처 단계에서 선택된 가구 드래그 시작을 먼저 잡아 OrbitControls 회전과 충돌 방지
renderer.domElement.addEventListener('pointerdown', (ev) => {
  if (ev.button !== 0) return;
  downPos = { x: ev.clientX, y: ev.clientY };
  didDragMove = false;

  if (!measureMode && isDragMoveEnabled() && selectedInspectMesh && isObjectVisibleInScene(selectedInspectMesh)) {
    setToolPointerFromEvent(ev);
    toolRaycaster.setFromCamera(toolPointer, camera);
    const hits = toolRaycaster.intersectObjects(getVisibleTargetMeshes(isFurnOnlyMode()), false);
    if (hits.length > 0) {
      const hitTarget = findFurnGroupAncestor(hits[0].object) || hits[0].object;
      if (hitTarget === selectedInspectMesh) {
        dragPlane.setFromNormalAndCoplanarPoint(
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3(0, selectedInspectMesh.position.y, 0)
        );
        if (toolRaycaster.ray.intersectPlane(dragPlane, dragIntersect)) {
          isDraggingFurn = true;
          dragOffset.copy(selectedInspectMesh.position).sub(dragIntersect);
          controls.enabled = false;
          renderer.domElement.style.cursor = 'grabbing';
          ev.stopPropagation();
        }
      }
    }
  }
}, true);

window.addEventListener('pointermove', (ev) => {
  if (isDraggingFurn && selectedInspectMesh) {
    setToolPointerFromEvent(ev);
    toolRaycaster.setFromCamera(toolPointer, camera);
    if (toolRaycaster.ray.intersectPlane(dragPlane, dragIntersect)) {
      const rawX = dragIntersect.x + dragOffset.x;
      const rawZ = dragIntersect.z + dragOffset.z;
      const snap = ev.shiftKey ? 0 : getDragSnapSize();

      if (snap > 0) {
        const planPos = worldToPlanXZ(rawX, rawZ);
        const snappedX = Math.round(planPos.x / snap) * snap;
        const snappedZ = Math.round(planPos.z / snap) * snap;
        const worldPos = planToWorldXZ(snappedX, snappedZ);
        selectedInspectMesh.position.x = worldPos.x;
        selectedInspectMesh.position.z = worldPos.z;
      } else {
        selectedInspectMesh.position.x = rawX;
        selectedInspectMesh.position.z = rawZ;
      }

      didDragMove = true;
      refreshSelectedInspectDisplay(selectedInspectMesh);
      if (typeof syncCurrentSlotToMemory === 'function') syncCurrentSlotToMemory();
    }
    return;
  }

  // 호버 시 선택된 가구 위에서는 이동 커서 표시
  if (!measureMode && isDragMoveEnabled() && selectedInspectMesh && ev.target === renderer.domElement) {
    setToolPointerFromEvent(ev);
    toolRaycaster.setFromCamera(toolPointer, camera);
    const hits = toolRaycaster.intersectObjects(getVisibleTargetMeshes(isFurnOnlyMode()), false);
    const overSelected = hits.length > 0 && (findFurnGroupAncestor(hits[0].object) || hits[0].object) === selectedInspectMesh;
    renderer.domElement.style.cursor = overSelected ? 'move' : 'grab';
  }
});

window.addEventListener('pointerup', (ev) => {
  if (isDraggingFurn) {
    isDraggingFurn = false;
    controls.enabled = true;
    renderer.domElement.style.cursor = measureMode ? 'crosshair' : 'move';
    if (didDragMove) {
      didDragMove = false;
      return;
    }
  }

  if (ev.button !== 0 || ev.target !== renderer.domElement) return;
  const moved = Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y);
  if (moved > 4) return; // 화면 드래그 이동·회전 중에는 클릭 처리 생략

  setToolPointerFromEvent(ev);
  toolRaycaster.setFromCamera(toolPointer, camera);
  const hits = toolRaycaster.intersectObjects(getVisibleTargetMeshes(!measureMode && isFurnOnlyMode()), false);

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

  // 2 & 3) 가구 그룹(또는 개별 부재) 클릭 조회 + 크기/위치/회전 수정 대상 선택
  if (!hits.length) {
    selectedInspectMesh = null;
    clearInspectHighlight();
    populateTransformInputs(null);
    renderer.domElement.style.cursor = 'grab';
    updateInspectHud(isFurnOnlyMode() ? '가구를 클릭해 선택하고, 선택된 가구를 드래그해 이동하세요' : '부재를 클릭하면 가로·세로·높이가 표시됩니다');
    return;
  }

  const hitObj = hits[0].object;
  selectedInspectMesh = findFurnGroupAncestor(hitObj) || hitObj;
  refreshSelectedInspectDisplay(selectedInspectMesh);
});

// ----------------------------------------------------------------------------
// [1-10] 3단계: 임시 박스 가구 추가/삭제 · A/B/C 배치안 저장/불러오기 · JSON 복사
// ----------------------------------------------------------------------------
function setLayoutStatus(msg) {
  const el = document.getElementById('layout-status');
  if (el) el.textContent = msg;
}

function getFloorBaseY(layer) {
  const base = typeof HOUSE_CONFIG !== 'undefined' ? HOUSE_CONFIG.H_BASE : 0.4;
  const f1 = typeof HOUSE_CONFIG !== 'undefined' ? HOUSE_CONFIG.H_F1 : 2.7;
  return layer === 'f2' ? (base + f1 + 0.30) : base;
}

function addCustomFurnBox(opts = {}) {
  const layer = opts.layer === 'f2' ? 'f2' : 'f1';
  const w = Math.max(Number(opts.w) || 0.80, 0.05);
  const d = Math.max(Number(opts.d) || 0.40, 0.05);
  const h = Math.max(Number(opts.h) || 0.80, 0.05);
  const colorRgb = Array.isArray(opts.colorRgb) ? opts.colorRgb : [132, 169, 204];

  customFurnCounter += 1;
  const name = (opts.name && String(opts.name).trim()) || `임시가구 ${customFurnCounter}`;
  const houseW = typeof HOUSE_CONFIG !== 'undefined' ? HOUSE_CONFIG.W : 8.7;
  const houseD = typeof HOUSE_CONFIG !== 'undefined' ? HOUSE_CONFIG.D : 6.5;

  let planX = opts.planX;
  let planZ = opts.planZ;
  if (planX === undefined || planZ === undefined || Number.isNaN(planX) || Number.isNaN(planZ)) {
    const tgtPlan = worldToPlanXZ(controls.target.x, controls.target.z);
    const maxX = layer === 'f2' ? (typeof HOUSE_CONFIG !== 'undefined' ? HOUSE_CONFIG.W_LEFT : 5.4) - 0.6 : houseW - 0.6;
    planX = Math.round(Math.min(maxX, Math.max(0.6, tgtPlan.x)) / 0.05) * 0.05;
    planZ = Math.round(Math.min(houseD - 0.6, Math.max(0.6, tgtPlan.z)) / 0.05) * 0.05;
  }

  const worldPos = planToWorldXZ(planX, planZ);
  const baseY = (opts.y !== undefined && !Number.isNaN(Number(opts.y))) ? Number(opts.y) : getFloorBaseY(layer);

  const grp = addFurnGroup(name, layer, null, () => {
    addBox(w, h, d, worldPos.x, baseY + h / 2, worldPos.z, colorRgb, layer);
  });
  grp.userData.isCustomFurn = true;
  grp.userData.customMeta = { name, layer, w, d, h, colorRgb };
  customFurnGroups.push(grp);

  const rotDeg = ((Math.round(Number(opts.rotDeg) || 0) % 360) + 360) % 360;
  grp.userData.rotDeg = rotDeg;
  grp.rotation.y = (rotDeg * Math.PI) / 180;
  if (grp.userData.initialState) {
    grp.userData.initialState.rotDeg = 0;
  }
  return grp;
}

function createCustomFurnFromUI() {
  const nameEl = document.getElementById('custom-name');
  const layerEl = document.getElementById('custom-layer');
  const wEl = document.getElementById('custom-w');
  const dEl = document.getElementById('custom-d');
  const hEl = document.getElementById('custom-h');

  const layer = layerEl ? layerEl.value : 'f1';
  const grp = addCustomFurnBox({
    name: nameEl ? nameEl.value : '',
    layer,
    w: wEl ? parseFloat(wEl.value) : 0.80,
    d: dEl ? parseFloat(dEl.value) : 0.40,
    h: hEl ? parseFloat(hEl.value) : 0.80
  });

  if (layer === 'f2' && !document.getElementById('chk-f2').checked) {
    document.getElementById('chk-f2').checked = true;
    updateVisibility();
  }

  selectedInspectMesh = grp;
  refreshSelectedInspectDisplay(grp);
  if (nameEl) nameEl.value = '';
  if (typeof syncCurrentSlotToMemory === 'function') syncCurrentSlotToMemory();
  setLayoutStatus(`[${activeLayoutSlot}안] "${grp.userData.furnName}" (${layer}) 추가됨`);
}

function disposeGroupObject(grp) {
  grp.traverse(child => {
    if (child.geometry) child.geometry.dispose();
    if (child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach(m => m.dispose());
    }
  });
  if (grp.parent) grp.parent.remove(grp);
}

function removeCustomFurnGroup(grp) {
  disposeGroupObject(grp);
  const fIdx = furnGroups.indexOf(grp);
  if (fIdx >= 0) furnGroups.splice(fIdx, 1);
  const cIdx = customFurnGroups.indexOf(grp);
  if (cIdx >= 0) customFurnGroups.splice(cIdx, 1);
}

function extractFirstRgb(obj) {
  let rgb = [132, 169, 204];
  obj.traverse(ch => {
    if (ch.isMesh && ch.material) {
      const m = Array.isArray(ch.material) ? ch.material[0] : ch.material;
      if (m && m.color) {
        rgb = [Math.round(m.color.r * 255), Math.round(m.color.g * 255), Math.round(m.color.b * 255)];
      }
    }
  });
  return rgb;
}

function duplicateSelectedFurn() {
  if (!selectedInspectMesh) return;
  const src = selectedInspectMesh;
  const dims = getCurrentLocalDims(src);
  const layer = (src.userData && src.userData.layer) === 'f2' ? 'f2' : 'f1';
  const planPos = worldToPlanXZ(src.position.x, src.position.z);
  const rotDeg = ((Math.round(src.userData.rotDeg || 0) % 360) + 360) % 360;
  const srcName = (src.userData && src.userData.furnName) || '부재';
  const colorRgb = extractFirstRgb(src);

  const grp = addCustomFurnBox({
    name: `${srcName} 복사`,
    layer,
    w: dims.w,
    d: dims.d,
    h: dims.h,
    planX: planPos.x + 0.10,
    planZ: planPos.z,
    y: src.position.y,
    rotDeg,
    colorRgb
  });

  selectedInspectMesh = grp;
  refreshSelectedInspectDisplay(grp);
  if (typeof syncCurrentSlotToMemory === 'function') syncCurrentSlotToMemory();
  setLayoutStatus(`[${activeLayoutSlot}안] "${grp.userData.furnName}" 복제됨`);
}

function deleteSelectedCustomFurn() {
  if (!selectedInspectMesh) return;
  const isCustom = Boolean(selectedInspectMesh.userData && selectedInspectMesh.userData.isCustomFurn);
  const isLoose = Boolean(selectedInspectMesh.userData && selectedInspectMesh.userData.isLooseFurn);
  if (!isCustom && !isLoose) return;

  const delName = selectedInspectMesh.userData.furnName || '임시가구';
  if (isCustom) {
    removeCustomFurnGroup(selectedInspectMesh);
  } else if (isLoose) {
    selectedInspectMesh.visible = false;
    if (!deletedFurnNames.includes(delName)) deletedFurnNames.push(delName);
  }

  selectedInspectMesh = null;
  clearInspectHighlight();
  populateTransformInputs(null);
  updateInspectHud('가구를 클릭해 선택하고, 선택된 가구를 드래그해 이동하세요');
  syncCurrentSlotToMemory();
  setLayoutStatus(`[${activeLayoutSlot}안] "${delName}" 삭제됨`);
}

function isFurnModified(grp) {
  const init = grp.userData && grp.userData.initialState;
  if (!init) return false;
  const eps = 0.004;
  const rotNow = ((Math.round(grp.userData.rotDeg || 0) % 360) + 360) % 360;
  const rotInit = ((Math.round(init.rotDeg || 0) % 360) + 360) % 360;
  return (
    Math.abs(grp.position.x - init.position.x) > eps ||
    Math.abs(grp.position.y - init.position.y) > eps ||
    Math.abs(grp.position.z - init.position.z) > eps ||
    Math.abs(grp.scale.x - init.scale.x) > eps ||
    Math.abs(grp.scale.y - init.scale.y) > eps ||
    Math.abs(grp.scale.z - init.scale.z) > eps ||
    rotNow !== rotInit
  );
}

function round2(n) {
  return Math.round(n * 100) / 100;
}

function describeFurnDiff(grp) {
  const init = grp.userData && grp.userData.initialState;
  if (!init) return '';
  const eps = 0.004;
  const parts = [];
  const initPlan = worldToPlanXZ(init.position.x, init.position.z);
  const nowPlan = worldToPlanXZ(grp.position.x, grp.position.z);
  const dims = getCurrentLocalDims(grp);
  const rotInit = ((Math.round(init.rotDeg || 0) % 360) + 360) % 360;
  const rotNow = ((Math.round(grp.userData.rotDeg || 0) % 360) + 360) % 360;

  if (Math.abs(nowPlan.x - initPlan.x) > eps) parts.push(`X ${initPlan.x.toFixed(2)}→${nowPlan.x.toFixed(2)}`);
  if (Math.abs(nowPlan.z - initPlan.z) > eps) parts.push(`Z ${initPlan.z.toFixed(2)}→${nowPlan.z.toFixed(2)}`);
  if (Math.abs(grp.position.y - init.position.y) > eps) parts.push(`Y ${init.position.y.toFixed(2)}→${grp.position.y.toFixed(2)}`);
  if (Math.abs(dims.w - init.w) > eps) parts.push(`W ${init.w.toFixed(2)}→${dims.w.toFixed(2)}`);
  if (Math.abs(dims.d - init.d) > eps) parts.push(`D ${init.d.toFixed(2)}→${dims.d.toFixed(2)}`);
  if (Math.abs(dims.h - init.h) > eps) parts.push(`H ${init.h.toFixed(2)}→${dims.h.toFixed(2)}`);
  if (rotNow !== rotInit) parts.push(`회전 ${rotNow}°`);
  return parts.join(', ');
}

function collectLayoutSnapshot() {
  const modified = [];
  const custom = [];

  furnGroups.forEach(grp => {
    const dims = getCurrentLocalDims(grp);
    const planPos = worldToPlanXZ(grp.position.x, grp.position.z);
    const rotDeg = ((Math.round(grp.userData.rotDeg || 0) % 360) + 360) % 360;
    const entry = {
      name: grp.userData.furnName,
      layer: grp.userData.layer,
      planX: round2(planPos.x),
      y: round2(grp.position.y),
      planZ: round2(planPos.z),
      w: round2(dims.w),
      d: round2(dims.d),
      h: round2(dims.h),
      rotDeg
    };

    if (grp.userData.isCustomFurn) {
      entry.colorRgb = (grp.userData.customMeta && grp.userData.customMeta.colorRgb) || [132, 169, 204];
      custom.push(entry);
    } else if (isFurnModified(grp)) {
      entry.diffText = describeFurnDiff(grp);
      modified.push(entry);
    }
  });

  return { modified, custom, deleted: [...deletedFurnNames] };
}

function hasSnapshotChanges(snap) {
  if (!snap) return false;
  return (snap.modified && snap.modified.length > 0)
    || (snap.custom && snap.custom.length > 0)
    || (snap.deleted && snap.deleted.length > 0);
}

function syncCurrentSlotToMemory() {
  const snap = collectLayoutSnapshot();
  layoutSlots[activeLayoutSlot] = hasSnapshotChanges(snap) ? snap : null;
  syncLayoutSlotButtons();
  renderLayoutSlotSummaries();
}

function syncLayoutSlotButtons() {
  ['A', 'B', 'C'].forEach(slot => {
    const btn = document.getElementById('btn-slot-' + slot);
    if (!btn) return;
    const hasData = hasSnapshotChanges(layoutSlots[slot]);
    btn.classList.toggle('active', activeLayoutSlot === slot);
    btn.textContent = hasData ? `${slot}안 ●` : `${slot}안`;
  });
}

function escapeHtmlText(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderLayoutSlotSummaries() {
  const box = document.getElementById('layout-summary');
  if (!box) return;

  const html = ['A', 'B', 'C'].map(slot => {
    const snap = layoutSlots[slot];
    const isActive = slot === activeLayoutSlot;
    const cls = isActive ? 'slot-sum-item active' : 'slot-sum-item';
    if (!hasSnapshotChanges(snap)) {
      return `<div class="${cls}"><strong>${slot}안</strong>: 초기 배치 (변경 없음)</div>`;
    }

    const lines = [];
    (snap.modified || []).forEach(m => {
      const detail = m.diffText ? ` (${escapeHtmlText(m.diffText)})` : '';
      lines.push(`<div>· ${escapeHtmlText(m.name)}${detail}</div>`);
    });
    (snap.custom || []).forEach(c => {
      lines.push(`<div>+ ${escapeHtmlText(c.name)} (${c.w.toFixed(2)}×${c.d.toFixed(2)}×${c.h.toFixed(2)})</div>`);
    });
    (snap.deleted || []).forEach(d => {
      lines.push(`<div>− ${escapeHtmlText(d)}</div>`);
    });

    const header = `<strong>${slot}안</strong> · 변경 ${snap.modified.length} / 추가 ${snap.custom.length} / 삭제 ${snap.deleted.length}`;
    return `<div class="${cls}">${header}${lines.join('')}</div>`;
  }).join('');

  box.innerHTML = html;
}

function resetAllFurnitureToInitial() {
  while (customFurnGroups.length > 0) {
    removeCustomFurnGroup(customFurnGroups[customFurnGroups.length - 1]);
  }
  customFurnCounter = 0;
  deletedFurnNames.length = 0;

  furnGroups.forEach(grp => {
    const init = grp.userData && grp.userData.initialState;
    if (!init) return;
    grp.visible = true;
    grp.scale.copy(init.scale);
    grp.position.copy(init.position);
    grp.userData.rotDeg = init.rotDeg || 0;
    grp.rotation.y = ((init.rotDeg || 0) * Math.PI) / 180;
  });
}

function applyLayoutSnapshot(data) {
  resetAllFurnitureToInitial();
  if (!data) return;

  const byName = new Map();
  furnGroups.forEach(g => {
    if (!g.userData.isCustomFurn) byName.set(g.userData.furnName, g);
  });

  (data.modified || []).forEach(item => {
    const grp = byName.get(item.name);
    if (!grp || !grp.userData.initialState) return;
    const init = grp.userData.initialState;
    const worldPos = planToWorldXZ(item.planX, item.planZ);
    grp.position.set(worldPos.x, item.y, worldPos.z);
    grp.scale.set(
      init.scale.x * (Math.max(item.w, 0.01) / init.w),
      init.scale.y * (Math.max(item.h, 0.01) / init.h),
      init.scale.z * (Math.max(item.d, 0.01) / init.d)
    );
    const rotDeg = ((Math.round(Number(item.rotDeg) || 0) % 360) + 360) % 360;
    grp.userData.rotDeg = rotDeg;
    grp.rotation.y = (rotDeg * Math.PI) / 180;
  });

  (data.deleted || []).forEach(name => {
    const grp = byName.get(name);
    if (grp && grp.userData.isLooseFurn) {
      grp.visible = false;
      if (!deletedFurnNames.includes(name)) deletedFurnNames.push(name);
    }
  });

  (data.custom || []).forEach(item => {
    addCustomFurnBox(item);
  });
}

function selectLayoutSlot(slot) {
  if (slot === activeLayoutSlot) {
    renderLayoutSlotSummaries();
    return;
  }

  // 떠나기 전 현재 슬롯 상태를 메모리에 자동 보관
  const curSnap = collectLayoutSnapshot();
  layoutSlots[activeLayoutSlot] = hasSnapshotChanges(curSnap) ? curSnap : null;

  activeLayoutSlot = slot;
  const nextSnap = layoutSlots[slot];
  applyLayoutSnapshot(nextSnap);

  selectedInspectMesh = null;
  clearInspectHighlight();
  populateTransformInputs(null);
  updateInspectHud('가구를 클릭해 선택하고, 선택된 가구를 드래그해 이동하세요');
  syncLayoutSlotButtons();
  renderLayoutSlotSummaries();

  if (hasSnapshotChanges(nextSnap)) {
    setLayoutStatus(`${slot}안으로 전환됨 (변경 ${nextSnap.modified.length} · 추가 ${nextSnap.custom.length} · 삭제 ${nextSnap.deleted.length})`);
  } else {
    setLayoutStatus(`${slot}안으로 전환됨 (초기 배치)`);
  }
}

function copyLayoutJson() {
  syncCurrentSlotToMemory();
  const snap = layoutSlots[activeLayoutSlot] || { modified: [], custom: [], deleted: [] };
  const cleanModified = (snap.modified || []).map(({ diffText, ...rest }) => rest);
  const payload = {
    version: 1,
    slot: activeLayoutSlot,
    modified: cleanModified,
    custom: snap.custom || [],
    deleted: snap.deleted || []
  };
  const text = JSON.stringify(payload, null, 2);

  const okMsg = `${activeLayoutSlot}안 JSON 복사 완료 (변경 ${payload.modified.length} · 추가 ${payload.custom.length} · 삭제 ${payload.deleted.length})`;
  const fallbackCopy = () => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    setLayoutStatus(ok ? okMsg : '클립보드 복사 실패 (브라우저 권한 확인)');
  };

  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    navigator.clipboard.writeText(text).then(() => {
      setLayoutStatus(okMsg);
    }).catch(fallbackCopy);
  } else {
    fallbackCopy();
  }
}

window.addEventListener('DOMContentLoaded', () => {
  if (typeof syncLayoutSlotButtons === 'function') syncLayoutSlotButtons();
  if (typeof renderLayoutSlotSummaries === 'function') renderLayoutSlotSummaries();
});
