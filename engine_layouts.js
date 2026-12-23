// ============================================================================
// [모듈 1-3] 임시 박스 가구 추가/삭제 · A/B/C 배치안 비교 · JSON 복사
// ============================================================================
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
