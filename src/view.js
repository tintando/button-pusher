// The engineering view: the clip and the tube drawn as a shaded drawing in
// their identity colours with ink contours, the gear features as labelled
// points of interest, live dimension lines, a section with hatched cut faces,
// a scale bar and an axis triad. Every colour comes from the page's CSS tokens
// and is read again whenever the theme changes.
import * as THREE from 'three';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { tubeGeometry } from './tube.js';

// ------------------------------------------------------------------ tokens
const probe = document.createElement('canvas');
probe.width = probe.height = 1;
const pctx = probe.getContext('2d', { willReadFrequently: true });
function token(name) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  pctx.clearRect(0, 0, 1, 1);
  pctx.fillStyle = '#000';
  pctx.fillStyle = v;
  pctx.fillRect(0, 0, 1, 1);
  const d = pctx.getImageData(0, 0, 1, 1).data;
  return new THREE.Color().setRGB(d[0] / 255, d[1] / 255, d[2] / 255, THREE.SRGBColorSpace);
}
const mix = (a, b, t) => a.clone().lerp(b, t);

// ----------------------------------------------------------------- shaders
// Three flat tones, the way a hand-shaded drawing reads, and a contour line
// wherever the surface turns edge-on to the eye. The contour width comes from
// how fast the facing ratio changes across a pixel, so it stays about 2px at
// any zoom.
const VERT = /* glsl */`
#include <common>
#include <clipping_planes_pars_vertex>
varying vec3 vN;
varying vec3 vV;
void main() {
  vN = normalize(normalMatrix * normal);
  vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
  vV = -mvPosition.xyz;
  gl_Position = projectionMatrix * mvPosition;
  #include <clipping_planes_vertex>
}`;
const FRAG = /* glsl */`
#include <common>
#include <clipping_planes_pars_fragment>
uniform vec3 lit;
uniform vec3 mid;
uniform vec3 dark;
uniform vec3 edge;
uniform float alpha;
uniform float edgePx;
varying vec3 vN;
varying vec3 vV;
void main() {
  #include <clipping_planes_fragment>
  vec3 n = normalize(vN);
  if (!gl_FrontFacing) n = -n;
  vec3 v = normalize(vV);
  float d = dot(n, normalize(vec3(-0.45, 0.65, 0.62)));
  float w = max(fwidth(d), 1e-4);
  float a = smoothstep(0.30 - w, 0.30 + w, d);
  float b = smoothstep(-0.25 - w, -0.25 + w, d);
  vec3 c = mix(dark, mix(mid, lit, a), b);
  float f = abs(dot(n, v));
  float px = f / max(fwidth(f), 1e-4);
  float e = 1.0 - smoothstep(edgePx - 0.75, edgePx + 0.75, px);
  gl_FragColor = vec4(mix(c, edge, e), max(alpha, e));
  #include <colorspace_fragment>
}`;
// Section caps: the identity tint, hatched at 45 degrees in the identity
// stroke, the way a cut face is drawn on a section view.
const CAP_VERT = /* glsl */`
void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const CAP_FRAG = /* glsl */`
uniform vec3 fill;
uniform vec3 line;
uniform float px;
void main() {
  float s = mod(gl_FragCoord.x - gl_FragCoord.y, 8.5 * px);
  float h = 1.0 - smoothstep(1.1 * px, 1.1 * px + 1.0, s);
  gl_FragColor = vec4(mix(fill, line, h), 1.0);
  #include <colorspace_fragment>
}`;

function drawMat(extra = {}) {
  return new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FRAG, clipping: true, side: THREE.DoubleSide,
    uniforms: {
      lit: { value: new THREE.Color() }, mid: { value: new THREE.Color() },
      dark: { value: new THREE.Color() }, edge: { value: new THREE.Color() },
      alpha: { value: 1 }, edgePx: { value: 2.2 },
    },
    ...extra,
  });
}

export function createView(holder, overlay) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, stencil: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.localClippingEnabled = true;
  holder.insertBefore(renderer.domElement, overlay);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(34, 1, 1, 2000);
  camera.up.set(0, 0, 1);
  camera.position.set(105, -62, 52);
  const orbit = new OrbitControls(camera, renderer.domElement);
  orbit.enableDamping = true;
  orbit.dampingFactor = 0.08;

  // The cut keeps y >= 0, the half the pegs and the default camera look into.
  const clipPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  const clipMat = drawMat();
  const clipMesh = new THREE.Mesh(new THREE.BufferGeometry(), clipMat);
  clipMesh.renderOrder = 5;
  scene.add(clipMesh);

  const tubeMat = drawMat({ transparent: true });
  const tube = new THREE.Mesh(new THREE.BufferGeometry(), tubeMat);
  tube.renderOrder = 6;
  scene.add(tube);
  const tubeEdgeMat = new THREE.LineBasicMaterial({ transparent: true });
  const tubeEdges = new THREE.LineSegments(new THREE.BufferGeometry(), tubeEdgeMat);
  tubeEdges.renderOrder = 7;
  scene.add(tubeEdges);

  // Stencil capping: count front and back faces behind the cut, and fill the
  // plane wherever the count says the eye is inside the solid.
  function capFor(mesh, order) {
    const base = { depthWrite: false, depthTest: false, colorWrite: false, stencilWrite: true,
      stencilFunc: THREE.AlwaysStencilFunc, clippingPlanes: [clipPlane] };
    const back = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ ...base, side: THREE.BackSide,
      stencilFail: THREE.IncrementWrapStencilOp, stencilZFail: THREE.IncrementWrapStencilOp, stencilZPass: THREE.IncrementWrapStencilOp }));
    const front = new THREE.Mesh(mesh.geometry, new THREE.MeshBasicMaterial({ ...base, side: THREE.FrontSide,
      stencilFail: THREE.DecrementWrapStencilOp, stencilZFail: THREE.DecrementWrapStencilOp, stencilZPass: THREE.DecrementWrapStencilOp }));
    back.renderOrder = front.renderOrder = order;
    const capMat = new THREE.ShaderMaterial({
      vertexShader: CAP_VERT, fragmentShader: CAP_FRAG,
      uniforms: { fill: { value: new THREE.Color() }, line: { value: new THREE.Color() }, px: { value: 1 } },
      stencilWrite: true, stencilRef: 0, stencilFunc: THREE.NotEqualStencilFunc,
      stencilFail: THREE.ReplaceStencilOp, stencilZFail: THREE.ReplaceStencilOp, stencilZPass: THREE.ReplaceStencilOp,
      side: THREE.DoubleSide,
    });
    const cap = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), capMat);
    cap.rotation.x = Math.PI / 2;                     // into the xz plane, y = 0
    cap.renderOrder = order + 0.5;
    cap.onAfterRender = (r) => r.clearStencil();
    const group = new THREE.Group();
    group.add(back, front, cap);
    group.visible = false;
    scene.add(group);
    return { group, back, front, cap, capMat, sync() { back.geometry = front.geometry = mesh.geometry; } };
  }
  const clipCap = capFor(clipMesh, 1);
  const tubeCap = capFor(tube, 3);

  let bed = null;
  let bedZ = 0;
  function makeBed(c) {
    if (bed) { scene.remove(bed); bed.geometry.dispose(); bed.material.dispose(); }
    bed = new THREE.GridHelper(120, 12, c.line, c.lineFaint);
    bed.rotation.x = Math.PI / 2;
    bed.position.z = bedZ;
    bed.visible = state.bed;
    scene.add(bed);
  }

  // ------------------------------------------------------------- colours
  let C = {};
  const state = { bed: true, section: false, spin: false, tubeMode: 'see', gear: true, alpha: 0.42 };
  function recolor() {
    const t = (n) => token(n);
    C = {
      sheet: t('--sheet'), ink: t('--ink'), line: t('--line'), lineFaint: t('--line-faint'),
      ochre: t('--ochre'), ochreTint: t('--ochre-tint'), teal: t('--teal'), tealTint: t('--teal-tint'),
    };
    const dark = document.documentElement.matches('[data-theme="dark"]')
      || (!document.documentElement.matches('[data-theme="light"]') && matchMedia('(prefers-color-scheme: dark)').matches);
    scene.background = C.sheet;
    const u = clipMat.uniforms;
    if (dark) {
      u.lit.value.copy(mix(C.ochreTint, C.ochre, 0.62));
      u.mid.value.copy(mix(C.ochreTint, C.ochre, 0.32));
      u.dark.value.copy(mix(C.ochreTint, C.sheet, 0.25));
    } else {
      u.lit.value.copy(C.ochreTint);
      u.mid.value.copy(mix(C.ochreTint, C.ochre, 0.38));
      u.dark.value.copy(mix(C.ochreTint, C.ochre, 0.72));
    }
    u.edge.value.copy(C.ink);
    const v = tubeMat.uniforms;
    if (dark) {
      v.lit.value.copy(mix(C.tealTint, C.teal, 0.45));
      v.mid.value.copy(mix(C.tealTint, C.teal, 0.2));
      v.dark.value.copy(C.tealTint);
    } else {
      v.lit.value.copy(C.tealTint);
      v.mid.value.copy(mix(C.tealTint, C.teal, 0.3));
      v.dark.value.copy(mix(C.tealTint, C.teal, 0.6));
    }
    v.edge.value.copy(C.teal);
    tubeEdgeMat.color.copy(C.teal);
    const pr = renderer.getPixelRatio();
    for (const [cap, fill, line] of [[clipCap, C.ochreTint, C.ochre], [tubeCap, C.tealTint, C.teal]]) {
      cap.capMat.uniforms.fill.value.copy(fill);
      cap.capMat.uniforms.line.value.copy(dark ? line : mix(line, C.ink, 0.15));
      cap.capMat.uniforms.px.value = pr;
    }
    clipMat.uniforms.edgePx.value = tubeMat.uniforms.edgePx.value = 2.2 * pr;
    makeBed(C);
    dirty = true;
  }

  // ----------------------------------------------------------------- tube
  let span = { R: 24, top: 25, bot: 0, centre: 0, holes: [], P: null };
  function applyTube() {
    const { R, top, bot, centre, holes, P } = span;
    if (!P) return;
    const len = Math.max(90, (top - bot) * 2.6), mid = (top + bot) / 2;
    tube.geometry.dispose();
    tube.geometry = tubeGeometry(THREE, {
      R, wall: P.tubeWall, shownDeg: P.tubeShown, centre,
      z0: mid - len / 2, z1: mid + len / 2,
      holes: state.gear ? holes : [],
    });
    tubeCap.sync();
    tubeEdges.geometry.dispose();
    tubeEdges.geometry = new THREE.EdgesGeometry(tube.geometry, 35);
    const vis = state.tubeMode !== 'off';
    tube.visible = tubeEdges.visible = vis;
    const a = state.tubeMode === 'solid' ? 1 : P.tubeAlpha / 100;
    tubeMat.uniforms.alpha.value = a;
    tubeMat.transparent = a < 1;
    tubeMat.depthWrite = a >= 1;
    tubeMat.needsUpdate = true;
    tubeEdgeMat.opacity = Math.max(0.55, a);
    tubeCap.group.visible = state.section && vis;
    dirty = true;
  }

  function setSection(on) {
    state.section = on;
    for (const m of [clipMat, tubeMat]) { m.clippingPlanes = on ? [clipPlane] : null; m.needsUpdate = true; }
    tubeEdgeMat.clippingPlanes = on ? [clipPlane] : null;
    tubeEdgeMat.needsUpdate = true;
    clipCap.group.visible = on;
    tubeCap.group.visible = on && state.tubeMode !== 'off';
    dirty = true;
  }

  // ---------------------------------------------------------- the overlay
  // Dimension lines and points of interest are SVG on top of the canvas,
  // projected from model space every frame the camera moves.
  let info = null, P = null, active = null, dirty = true;
  const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
  let W = 1, H = 1;
  function scr(p) {
    const q = p.clone().project(camera);
    return { x: (q.x * 0.5 + 0.5) * W, y: (-q.y * 0.5 + 0.5) * H, z: q.z };
  }
  const f1 = (v) => (Math.round(v * 10) / 10).toString();
  const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

  function chevron(p, ux, uy) {
    // open head, 6px long, tip at p, pointing along (ux, uy)
    const bx = p.x - ux * 7, by = p.y - uy * 7, nx = -uy * 4, ny = ux * 4;
    return `M${bx + nx} ${by + ny} L${p.x} ${p.y} L${bx - nx} ${by - ny}`;
  }
  // A dimension between model points a and b, drawn offset by `off`.
  function dim(key, a, b, off, label, extFrom = true) {
    const A = scr(a.clone().add(off)), B = scr(b.clone().add(off));
    if (A.z > 1 || B.z > 1) return '';
    const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy);
    if (L < 28) return '';
    const ux = dx / L, uy = dy / L;
    let s = `<g class="dim${active === key ? ' on' : ''}">`;
    if (extFrom) {
      const a0 = scr(a), b0 = scr(b);
      const ext = (p0, p1) => {
        const ex = p1.x - p0.x, ey = p1.y - p0.y, el = Math.hypot(ex, ey) || 1;
        return `<line class="ext" x1="${p0.x + ex / el * 4}" y1="${p0.y + ey / el * 4}" x2="${p1.x + ex / el * 6}" y2="${p1.y + ey / el * 6}"/>`;
      };
      s += ext(a0, A) + ext(b0, B);
    }
    s += `<line x1="${A.x}" y1="${A.y}" x2="${B.x}" y2="${B.y}"/>`;
    s += `<path d="${chevron(A, -ux, -uy)} ${chevron(B, ux, uy)}"/>`;
    // the figure sits beside the middle of the line, on the side away from the part
    const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
    let nx = -uy, ny = ux;
    const c = scr(v3(0, 0, (a.z + b.z) / 2));
    if ((mx - c.x) * nx + (my - c.y) * ny < 0) { nx = -nx; ny = -ny; }
    let tx = mx + nx * 16;
    const ty = my + ny * 16 + 5;
    const anchor = Math.abs(nx) > 0.5 ? (nx > 0 ? 'start' : 'end') : 'middle';
    // keep the figure inside the frame
    const tw = label.length * 9.6;
    const left = anchor === 'start' ? tx : anchor === 'end' ? tx - tw : tx - tw / 2;
    tx += Math.max(0, 6 - left) - Math.max(0, left + tw - (W - 6));
    s += `<text class="dimt" x="${tx}" y="${ty}" text-anchor="${anchor}">${esc(label)}</text></g>`;
    return s;
  }
  function poi(p, outward, colour, name, value) {
    const S = scr(p);
    if (S.z > 1) return '';
    const facing = outward.dot(camera.position.clone().sub(p)) > 0;
    const col = `var(--${colour})`;
    // a filled mark faces the eye; a ring is a feature on the far side of the tube
    const mark = facing
      ? `<circle cx="${S.x}" cy="${S.y}" r="9" fill="var(--sheet)"/><circle cx="${S.x}" cy="${S.y}" r="7" fill="${col}"/>`
      : `<circle cx="${S.x}" cy="${S.y}" r="9" fill="var(--sheet)"/><circle cx="${S.x}" cy="${S.y}" r="6" fill="var(--sheet)" stroke="${col}" stroke-width="2.5"/>`;
    const lx = S.x + 16, ly = S.y + 6;
    return mark + `<text x="${lx}" y="${ly}" fill="${col}"><tspan class="poi-l">${esc(name)}</tspan><tspan class="poi-v" dx="6">${esc(value)}</tspan></text>`;
  }

  function drawOverlay() {
    let s = '';
    if (info && P) {
      const R = info.Rt;
      const tp = info.pusher.s / R, tl = info.locator.s / R;
      const radial = (t) => v3(Math.cos(t), Math.sin(t), 0);
      const onTube = (t, z, r = R) => v3(r * Math.cos(t), r * Math.sin(t), z);
      const az = Math.atan2(camera.position.y - orbit.target.y, camera.position.x - orbit.target.x);
      const rOut = R + P.airGap + P.wall;
      const top = info.zTop;

      // section plane outline, drawn first so everything else sits over it
      if (state.section) {
        const xr = rOut + 8, z0 = info.zFloor - 4, z1 = top + 4;
        const pts = [v3(-xr, 0, z0), v3(xr, 0, z0), v3(xr, 0, z1), v3(-xr, 0, z1)].map(scr);
        if (pts.every((q) => q.z < 1)) {
          s += `<polygon class="cut" points="${pts.map((q) => `${q.x},${q.y}`).join(' ')}"/>`;
          // the note hangs under the plane's lowest corner, clear of the dimensions above
          const lo = pts.reduce((m, q) => (q.y > m.y ? q : m));
          s += `<text class="cutl" x="${lo.x}" y="${lo.y + 22}" text-anchor="middle">section through the pegs</text>`;
        }
      }

      // tube diameter, straight across above the part, square to the eye
      {
        const z = top + 9, t = az + Math.PI / 2;
        s += dim('tubeDia', onTube(t, z), onTube(t + Math.PI, z), v3(0, 0, 0), `⌀${f1(P.tubeDia)} mm`, false);
      }
      // shell height, up the side of the shell nearest the eye
      {
        // the side nearer the eye, or the half the section keeps
        let side = Math.sin(az - tp) >= 0 ? 1 : -1;
        if (state.section && Math.sin(tp + side * 1.35) < 0) side = -side;
        const t = tp + side * 1.35;
        s += dim('shellHeight', onTube(t, 0, rOut), onTube(t, info.H, rOut), radial(t).multiplyScalar(9), `${f1(P.shellHeight)} mm`);
      }
      // the bare metal between the two features, straight up the tube
      if (P.bumpGap > 0) {
        const up = info.locator.z > info.pusher.z ? 1 : -1;
        const a = onTube(tp, info.pusher.z + up * P.buttonDia / 2);
        const b = onTube(tp, info.locator.z - up * P.holeDia / 2);
        s += dim('bumpGap', a, b, radial(tp).multiplyScalar(rOut - R + 9), `${f1(P.bumpGap)} mm`);
      }
      // points of interest last, on top of everything
      if (state.gear) {
        s += poi(onTube(tl, info.locator.z), radial(tl), 'violet', 'locator hole', `⌀${f1(P.holeDia)}`);
        s += poi(onTube(tp, info.pusher.z), radial(tp), 'cobalt', 'button', `⌀${f1(P.buttonDia)}`);
      }
    }
    // scale bar, bottom left, true at the orbit target
    {
      const dist = camera.position.distanceTo(orbit.target);
      const ppm = (H / 2) / (dist * Math.tan((camera.fov * Math.PI) / 360));
      const L = [1, 2, 5, 10, 20, 50, 100, 200].find((l) => l * ppm >= 70) || 200;
      const w = L * ppm, x0 = 20, y0 = H - 22;
      s += `<g class="scale"><line x1="${x0}" y1="${y0}" x2="${x0 + w}" y2="${y0}"/>`
        + `<line x1="${x0}" y1="${y0 - 7}" x2="${x0}" y2="${y0 + 7}"/><line x1="${x0 + w}" y1="${y0 - 7}" x2="${x0 + w}" y2="${y0 + 7}"/>`
        + `<text x="${x0 + w / 2}" y="${y0 - 10}" text-anchor="middle">${L} mm</text></g>`;
    }
    // axis triad, top right, clear of the part, in the conventional colours
    {
      const o = v3(W - 52, 60, 0);
      const q = camera.quaternion.clone().invert();
      s += '<g class="axes">';
      for (const [ax, name, vec] of [['x', 'x', v3(1, 0, 0)], ['y', 'y', v3(0, 1, 0)], ['z', 'z', v3(0, 0, 1)]]) {
        const d = vec.applyQuaternion(q);
        const ex = o.x + d.x * 30, ey = o.y - d.y * 30;
        s += `<line x1="${o.x}" y1="${o.y}" x2="${ex}" y2="${ey}" stroke="var(--axis-${ax})"/>`
          + `<text x="${o.x + d.x * 44}" y="${o.y - d.y * 44 + 5}" text-anchor="middle" fill="var(--axis-${ax})">${name}</text>`;
      }
      s += '</g>';
    }
    overlay.innerHTML = s;
  }

  // --------------------------------------------------------------- frame
  function resize() {
    W = holder.clientWidth; H = holder.clientHeight;
    if (!W || !H) return;
    // setSize writes the CSS size as well as the drawing buffer. Skipping that
    // leaves the canvas laid out at its buffer size, which is the container
    // times the pixel ratio, so on any HiDPI screen it overflows and you see the
    // top-left corner of the render.
    renderer.setSize(W, H);
    camera.aspect = W / H;
    camera.updateProjectionMatrix();
    dirty = true;
  }
  new ResizeObserver(resize).observe(holder);

  let last = performance.now();
  let lastKey = '';
  (function loop(t) {
    requestAnimationFrame(loop);
    const dt = (t - last) / 1000; last = t;
    if (state.spin) {
      const a = dt * 0.35, c = Math.cos(a), s = Math.sin(a);
      const p = camera.position.clone().sub(orbit.target);
      camera.position.set(p.x * c - p.y * s, p.x * s + p.y * c, p.z).add(orbit.target);
    }
    orbit.update();
    renderer.render(scene, camera);
    const key = camera.matrixWorld.elements.map((e) => e.toFixed(3)).join(',') + W + 'x' + H;
    if (dirty || key !== lastKey) { lastKey = key; dirty = false; drawOverlay(); }
  })(performance.now());

  // ----------------------------------------------------------------- api
  let framed = false;
  return {
    clipMesh, tube, span: () => span,
    recolor,
    setMesh(geo) { clipMesh.geometry.dispose(); clipMesh.geometry = geo; clipCap.sync(); },
    update(inf, stats, params) {
      info = { ...inf, zTop: stats.max[2] };
      P = params;
      span = {
        R: inf.Rt, top: stats.max[2], bot: stats.min[2], centre: inf.offArc, P: params,
        // the features themselves, straight off the gear numbers
        holes: [
          { u: inf.pusher.s, v: inf.pusher.z, r: params.buttonDia / 2 },
          { u: inf.locator.s, v: inf.locator.z, r: params.holeDia / 2 },
        ],
      };
      applyTube();
      bedZ = inf.zFloor;
      if (bed) bed.position.z = bedZ;
      if (!framed) {
        framed = true;
        const c = v3((stats.min[0] + stats.max[0]) / 2, (stats.min[1] + stats.max[1]) / 2, (stats.min[2] + stats.max[2]) / 2);
        const rad = 0.5 * Math.hypot(stats.max[0] - stats.min[0], stats.max[1] - stats.min[1], stats.max[2] - stats.min[2]);
        const d = (rad / Math.sin((camera.fov * Math.PI) / 360)) * 1.15;
        orbit.target.copy(c);
        camera.position.copy(c).add(v3(0.88, -0.46, 0.30).normalize().multiplyScalar(d));
      }
      dirty = true;
    },
    setParams(params) { P = params; span.P = params; applyTube(); },
    setTubeMode(m) { state.tubeMode = m; applyTube(); },
    setGear(on) { state.gear = on; applyTube(); },
    setBed(on) { state.bed = on; if (bed) bed.visible = on; dirty = true; },
    setSection,
    setSpin(on) { state.spin = on; },
    setActive(k) { if (active !== k) { active = k; dirty = true; } },
  };
}
