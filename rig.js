// 관절 없는 해부 모델(body.glb)에 뼈대를 만들어 붙인다: 꼭짓점 위치로 몸 부위를 나누고, 관절 근처는 두 뼈에 나눠 붙여 부드럽게 굽힌다.
import * as THREE from "three";

const S = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
// 관절 위치 (모델 왼쪽 = x+). 오른쪽은 x 부호만 바꾼다
export const J = {
  root:[0, .95, -.01], chest:[0, 1.10, -.03], head:[0, 1.52, -.04],
  shoulder:[.185, 1.415, -.035], elbow:[.243, 1.095, -.035], hip:[.092, .915, .0], knee:[.088, .495, .0], ankle:[.082, .085, -.035]
};
export const BONES = ["root","chest","head","armL","foreL","armR","foreR","thighL","shinL","footL","thighR","shinR","footR"];
const PARENT = {chest:"root", head:"chest", armL:"chest", foreL:"armL", armR:"chest", foreR:"armR", thighL:"root", shinL:"thighL", footL:"shinL", thighR:"root", shinR:"thighR", footR:"shinR"};
const POS = {root:J.root, chest:J.chest, head:J.head, armL:J.shoulder, foreL:J.elbow, thighL:J.hip, shinL:J.knee, footL:J.ankle};
["arm","fore","thigh","shin","foot"].forEach(k => { const p = POS[k + "L"]; POS[k + "R"] = [-p[0], p[1], p[2]]; });

const ARM = {biceps:1, triceps:1, forearm:1}, LEG = {quad:1, ham:1, adductor:1, calf:1}, TORSO = {abs:1, oblique:1, erector:1, lat:1, trap:1, back_etc:1, pec:1, cuff:1};
function armInner(y){ return y < 1.10 ? .20 - (y - .75) / .35 * .015 : .185 - (y - 1.10) / .30 * .03; }
// 꼭짓점 하나가 어느 뼈에 얼마나 붙는지: {뼈 이름: 무게}
function weights(name, x, y, z){
  const sd = x >= 0 ? "L" : "R", ax = Math.abs(x), w = {};
  const add = (b, v) => { if (v > 0.001) w[b] = (w[b] || 0) + v; };
  const arm = wa => { const f = S(J.elbow[1] + .045, J.elbow[1] - .045, y); add("fore" + sd, wa * f); add("arm" + sd, wa * (1 - f)); };
  const leg = wl => {
    const ft = S(.135, .075, y), sh = S(J.knee[1] + .05, J.knee[1] - .05, y) * (1 - ft);
    add("foot" + sd, wl * ft); add("shin" + sd, wl * sh); add("thigh" + sd, wl * (1 - ft - sh));
  };
  const torso = wt => { const hd = S(1.50, 1.57, y), ch = S(.99, 1.17, y) * (1 - hd); add("head", wt * hd); add("chest", wt * ch); add("root", wt * (1 - hd - ch)); };
  if (ARM[name]) arm(1);
  else if (name === "delt_f" || name === "delt_m" || name === "delt_r"){ const a = Math.max(S(.135, .185, ax), S(1.40, 1.34, y)); arm(a); torso(1 - a); }
  else if (LEG[name]){ const p = name === "calf" ? 0 : S(.86, .97, y) * (ax < .09 ? 1 : .6); leg(1 - p); add("root", p); }
  else if (name === "glute"){ const t = S(.93, .78, y) * S(.03, .10, ax); leg(t); add("root", 1 - t); }
  else if (TORSO[name]){
    let a = 0;
    if (name === "pec" || name === "lat" || name === "back_etc" || name === "cuff") a = S(.155, .205, ax) * S(1.22, 1.32, y);      // 팔뼈에 붙는 끝부분은 팔을 따라간다
    arm(a); torso(1 - a);
  } else {                                             // 뼈 · 그 밖의 근육: 위치로만 가른다
    if (y < .97 && !(ax > .20 && y > .70)){
      if (y > .775){ const t = S(.045, .10, ax) * S(.975, .88, y); leg(t); add("root", 1 - t); } else leg(1);
    } else if (y < 1.49 && ax > armInner(y) - .012){
      const a = y > 1.36 ? S(.15, .195, ax) * S(1.485, 1.43, y) : S(armInner(y) - .012, armInner(y) + .008, ax);
      arm(a); torso(1 - a);
    } else torso(1);
  }
  return w;
}

// gltf 장면 → 뼈대가 붙은 그룹. mat(name) 은 메시 이름에 쓸 재질을 돌려준다
export function buildRig(gltfScene, mat){
  const group = new THREE.Group(), bones = {};
  BONES.forEach(n => { const b = new THREE.Bone(); b.name = n; bones[n] = b; });
  BONES.forEach(n => { const p = PARENT[n], b = bones[n], a = POS[n]; if (p){ const q = POS[p]; b.position.set(a[0] - q[0], a[1] - q[1], a[2] - q[2]); bones[p].add(b); } else b.position.set(a[0], a[1], a[2]); });
  group.add(bones.root);
  const skeleton = new THREE.Skeleton(BONES.map(n => bones[n]));
  gltfScene.updateMatrixWorld(true);
  const v = new THREE.Vector3(), nm = new THREE.Matrix3(), meshes = [];
  gltfScene.traverse(o => {
    if (!o.isMesh) return;
    const name = (o.name || (o.parent && o.parent.name) || "").replace(/_\d+$/, ""), src = o.geometry, pa = src.attributes.position, na = src.attributes.normal, n = pa.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
    nm.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < n; i++){
      v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); pos[i * 3] = v.x; pos[i * 3 + 1] = v.y; pos[i * 3 + 2] = v.z;
      const w = weights(name, v.x, v.y, v.z), ks = Object.keys(w).sort((a, b) => w[b] - w[a]).slice(0, 4); let sum = 0; ks.forEach(k => { sum += w[k]; });
      ks.forEach((k, j) => { si[i * 4 + j] = BONES.indexOf(k); sw[i * 4 + j] = w[k] / sum; });
      if (na){ v.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); nor[i * 3] = v.x; nor[i * 3 + 1] = v.y; nor[i * 3 + 2] = v.z; }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3)); if (na) g.setAttribute("normal", new THREE.BufferAttribute(nor, 3));
    g.setAttribute("skinIndex", new THREE.BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
    if (src.index) g.setIndex(new THREE.BufferAttribute(src.index.array.slice(), 1)); if (!na) g.computeVertexNormals();
    const m = new THREE.SkinnedMesh(g, mat(name)); m.name = name; m.frustumCulled = false; meshes.push(m);
  });
  group.updateMatrixWorld(true); skeleton.calculateInverses();
  meshes.forEach(m => { group.add(m); m.bind(skeleton, new THREE.Matrix4()); });
  return {group, bones, skeleton, meshes};
}

// 선 자세 기준의 한 점이 지금 자세에서 어디에 있는지 (근육의 기시 · 정지 선이 동작을 따라가게)
const _m = new THREE.Matrix4(), _v = new THREE.Vector3();
export function skinPoint(rig, name, p){
  const w = weights(name, p.x, p.y, p.z), out = new THREE.Vector3(); let sum = 0;
  Object.keys(w).forEach(k => { _m.multiplyMatrices(rig.bones[k].matrixWorld, rig.skeleton.boneInverses[BONES.indexOf(k)]); out.addScaledVector(_v.copy(p).applyMatrix4(_m), w[k]); sum += w[k]; });
  return rig.group.worldToLocal(out.multiplyScalar(1 / (sum || 1)));
}
const D = Math.PI / 180, e = new THREE.Euler(), inv = new THREE.Quaternion(), DOWN = new THREE.Vector3(0, -1, 0), dv = new THREE.Vector3();
export const HAND = new THREE.Vector3(.062, -.30, .075);          // 팔꿈치(아래팔 뼈) 기준 손 가운데
const SIDE = ["arm","fore","thigh","shin","foot"];
// 좌우 같은 자세는 arm / fore / thigh / shin / foot 로 한 번만 적는다 (왼쪽 기준, 오른쪽은 거울상)
function mirror(a){
  if (Array.isArray(a)) return [a[0], -a[1], -a[2]];
  const o = {}; ["d","c"].forEach(k => { if (a[k]) o[k] = [-a[k][0], a[k][1], a[k][2]]; }); if (a.t) o.t = -a.t; return o;
}
export function expand(p){
  const o = Object.assign({}, p);
  SIDE.forEach(k => { if (p[k] != null){ if (o[k + "L"] == null) o[k + "L"] = p[k]; if (o[k + "R"] == null) o[k + "R"] = mirror(p[k]); delete o[k]; } });
  return o;
}
// 한 뼈의 자세: [x, y, z] 도(세상 기준 회전) · {d:[x,y,z]} 그 뼈가 가리킬 방향 · {c:[x,y,z]} 가슴 기준 방향. 안 적은 뼈는 부모를 따라간다
function toQuat(a, chestQ){
  const q = new THREE.Quaternion();
  if (Array.isArray(a)){ e.set(a[0] * D, a[1] * D, a[2] * D, "ZYX"); q.setFromEuler(e); return q; }
  const v = a.d || a.c; dv.set(v[0], v[1], v[2]).normalize(); q.setFromUnitVectors(DOWN, dv);
  if (a.t) q.multiply(new THREE.Quaternion().setFromAxisAngle(DOWN, a.t * D));
  if (a.c) q.premultiply(chestQ);
  return q;
}
export function solve(pose){
  const p = expand(pose), o = {dy:p.dy || 0, dz:p.dz || 0, sh:p.sh || 0, q:{}};
  BONES.forEach(n => { o.q[n] = p[n] ? toQuat(p[n], o.q.chest) : PARENT[n] ? o.q[PARENT[n]].clone() : new THREE.Quaternion(); });
  return o;
}
export function mix(A, B, k){
  const o = {dy:A.dy + (B.dy - A.dy) * k, dz:A.dz + (B.dz - A.dz) * k, sh:A.sh + (B.sh - A.sh) * k, q:{}};
  BONES.forEach(n => { o.q[n] = A.q[n].clone().slerp(B.q[n], k); });
  return o;
}
const tmp = new THREE.Vector3();
// 뼈대 기준 좌표로 본 한 점의 위치. what = "foot"(왼발목) | "hand"(왼손)
export function pointOf(rig, what){
  rig.group.updateMatrixWorld(true);
  const b = what === "hand" ? rig.bones.foreL : rig.bones.footL;
  tmp.copy(what === "hand" ? HAND : new THREE.Vector3(0, 0, 0)).applyMatrix4(b.matrixWorld); return rig.group.worldToLocal(tmp.clone());
}
export function handOf(rig, side){
  const b = rig.bones["fore" + side]; tmp.set(side === "L" ? HAND.x : -HAND.x, HAND.y, HAND.z).applyMatrix4(b.matrixWorld); return rig.group.worldToLocal(tmp.clone());
}
// anchor = {what, at} : 그 점(발 또는 손)이 at 자리에 머물도록 몸 전체를 옮긴다
export function apply(rig, sp, anchor){
  BONES.forEach(n => { const b = rig.bones[n], p = PARENT[n]; if (p){ inv.copy(sp.q[p]).invert(); b.quaternion.copy(inv).multiply(sp.q[n]); } else b.quaternion.copy(sp.q[n]); });
  ["armL","armR"].forEach(n => { rig.bones[n].position.y = J.shoulder[1] - J.chest[1] + sp.sh; });
  const r = rig.bones.root; r.position.set(J.root[0], J.root[1] + sp.dy, J.root[2] + sp.dz);
  if (anchor){ const a = pointOf(rig, anchor.what); r.position.y += anchor.at.y - a.y; r.position.z += anchor.at.z - a.z; }
  rig.group.updateMatrixWorld(true);
}
