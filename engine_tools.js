// ============================================================================
// [모듈 1-2] 거리측정 · 간격선 · 가구 선택/드래그/회전/크기·위치 수정 도구
// ============================================================================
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

let activeDragPointerId = null;

function endFurnDrag() {
  if (!isDraggingFurn && activeDragPointerId === null) return;
  isDraggingFurn = false;
  activeDragPointerId = null;
  controls.enabled = true;
  renderer.domElement.style.cursor = measureMode ? 'crosshair' : 'grab';
}

// 캡처 단계에서 선택된 가구 드래그 시작을 먼저 잡아 OrbitControls 회전과 충돌 방지
renderer.domElement.addEventListener('pointerdown', (ev) => {
  if (ev.button !== 0) return;

  // 두 번째 손가락 등 보조 포인터가 들어오면 기존 가구 드래그를 즉시 취소하고 줌/회전에 양보
  if (isDraggingFurn && ev.pointerId !== activeDragPointerId) {
    endFurnDrag();
    didDragMove = false;
    return;
  }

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
          activeDragPointerId = ev.pointerId;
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
    // 드래그를 시작한 그 손가락/마우스 포인터만 추적
    if (ev.pointerId !== activeDragPointerId) return;

    // 터치 미세 흔들림 방지 데드존 (5px 이상 움직였을 때만 실제 이동)
    if (!didDragMove && Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y) <= 5) {
      return;
    }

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

  // 호버 시 선택된 가구 위에서는 이동 커서 표시 (마우스 전용)
  if (ev.pointerType !== 'touch' && !measureMode && isDragMoveEnabled() && selectedInspectMesh && ev.target === renderer.domElement) {
    setToolPointerFromEvent(ev);
    toolRaycaster.setFromCamera(toolPointer, camera);
    const hits = toolRaycaster.intersectObjects(getVisibleTargetMeshes(isFurnOnlyMode()), false);
    const overSelected = hits.length > 0 && (findFurnGroupAncestor(hits[0].object) || hits[0].object) === selectedInspectMesh;
    renderer.domElement.style.cursor = overSelected ? 'move' : 'grab';
  }
});

// 태블릿/모바일에서 pointerup 대신 발생하는 pointercancel 및 창 포커스 이탈 시 드래그 상태 강제 해제
window.addEventListener('pointercancel', (ev) => {
  if (isDraggingFurn && (ev.pointerId === activeDragPointerId || activeDragPointerId === null)) {
    endFurnDrag();
    didDragMove = false;
  }
});

window.addEventListener('blur', () => {
  endFurnDrag();
  didDragMove = false;
});

window.addEventListener('pointerup', (ev) => {
  if (isDraggingFurn && ev.pointerId === activeDragPointerId) {
    endFurnDrag();
    if (didDragMove) {
      didDragMove = false;
      return;
    }
  }

  if (ev.button !== 0 || ev.target !== renderer.domElement) return;
  const tapTol = ev.pointerType === 'touch' ? 10 : 4;
  const moved = Math.hypot(ev.clientX - downPos.x, ev.clientY - downPos.y);
  if (moved > tapTol) return; // 화면 드래그 이동·회전 중에는 클릭 처리 생략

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
