// ============================================================================
// [모듈 1] Three.js WebGL 기반 3D 고정 렌더링 엔진 (가구 사라짐/깜빡임 100% 해결)
// ============================================================================
const PAL = {
  stucco:    [245, 242, 235],
  wallInt:   [250, 249, 246],
  wallCap:   [54, 58, 66],
  wood:      [204, 152, 98],
  tile:      [188, 194, 200],
  deck:      [166, 112, 68],
  concrete:  [185, 190, 196],
  roof:      [64, 68, 86],
  frame:     [46, 50, 62],
  glass:     [155, 210, 235],
  door:      [115, 90, 70],
  ground:    [224, 226, 220],
  house1:    [205, 210, 216],
  shed:      [185, 194, 204]
};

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

// 자연광 & 그림자 설정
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

const layerGroups = {
  site: new THREE.Group(),
  base: new THREE.Group(),
  f1:   new THREE.Group(),
  f2:   new THREE.Group(),
  roof: new THREE.Group()
};
Object.values(layerGroups).forEach(g => scene.add(g));

const extMeshes = [];
const labels = [];

function rgbToHex(rgb) {
  return (rgb[0] << 16) | (rgb[1] << 8) | rgb[2];
}

function makeMat(rgb, opts = {}) {
  const alpha = opts.alpha !== undefined ? opts.alpha : 1.0;
  return new THREE.MeshLambertMaterial({
    color: rgbToHex(rgb),
    transparent: alpha < 1.0,
    opacity: alpha,
    side: THREE.DoubleSide
  });
}

// 기존 addBox 호환 (지붕/벽체 상단 단면 색상 및 테두리 선 지원)
function addBox(w, h, d, x, y, z, rgb, layer, opts = {}) {
  const group = layerGroups[layer] || layerGroups.f1;
  const geom = new THREE.BoxGeometry(w, h, d);

  let mat;
  if (opts.topRgb) {
    const sideMat = makeMat(rgb, opts);
    const topMat = makeMat(opts.topRgb, opts);
    mat = [sideMat, sideMat, topMat, sideMat, sideMat, sideMat];
  } else {
    mat = makeMat(rgb, opts);
  }

  const mesh = new THREE.Mesh(geom, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = (opts.alpha === undefined || opts.alpha >= 0.9);
  mesh.receiveShadow = true;

  // 미세한 외곽선(건축 모형 느낌)
  if (opts.stroke !== false && h > 0.03) {
    const edges = new THREE.EdgesGeometry(geom);
    const line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({
      color: 0x2a303a, transparent: true, opacity: 0.18
    }));
    mesh.add(line);
  }

  if (opts.isExt) extMeshes.push(mesh);
  group.add(mesh);
  return mesh;
}

function addWall(w, h, d, x, y, z, rgb, layer, isExt = false) {
  return addBox(w, h, d, x, y, z, rgb, layer, { isExt, topRgb: PAL.wallCap });
}

function addFurn(w, h, d, x, y, z, rgb, layer) {
  return addBox(w, h, d, x, y, z, rgb, layer);
}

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


// 기존 addFace 호환 (경사로, 지붕 경사면, 러그 등 임의의 3~4각형)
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
  if (opts.isExt) extMeshes.push(mesh);
  group.add(mesh);
  return mesh;
}

function addLabel(text, x, y, z, layer) {
  const el = document.createElement('div');
  el.className = 'label-tag';
  el.textContent = text;
  document.getElementById('label-container').appendChild(el);
  labels.push({ el, pos: new THREE.Vector3(x, y, z), layer });
}

function updateVisibility() {
  const showRoof = document.getElementById('chk-roof').checked;
  const showF2 = document.getElementById('chk-f2').checked;
  const isXray = document.getElementById('chk-xray').checked;
  const showSite = document.getElementById('chk-site').checked;

  layerGroups.roof.visible = showRoof;
  layerGroups.f2.visible = showF2;
  layerGroups.site.visible = showSite;

  extMeshes.forEach(m => {
    const mats = Array.isArray(m.material) ? m.material : [m.material];
    mats.forEach(mat => {
      mat.transparent = isXray;
      mat.opacity = isXray ? 0.22 : 1.0;
    });
  });
}

function setView(mode) {
  document.querySelectorAll('#ui-panel button').forEach(b => b.classList.remove('active'));
  const btn = document.getElementById('btn-' + mode);
  if (btn) btn.classList.add('active');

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
  } else if (mode === 'floor2') {
    setLayerState(false, true, false);
    camera.position.set(-1.5, 13.5, 8.5);
    controls.target.set(-1.5, 3.5, 0);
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

function setLayerState(roof, f2, xray) {
  document.getElementById('chk-roof').checked = roof;
  document.getElementById('chk-f2').checked = f2;
  document.getElementById('chk-xray').checked = xray;
}

function updateLabels() {
  const showLabels = document.getElementById('chk-labels').checked;
  const showF2 = document.getElementById('chk-f2').checked;
  const showSite = document.getElementById('chk-site').checked;

  labels.forEach(lb => {
    if (!showLabels || (lb.layer === 'f2' && !showF2) || (lb.layer === 'site' && !showSite)) {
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
