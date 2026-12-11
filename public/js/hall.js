/* Jatra — the salon as a real 3D scene (after uberdesigner's "Liberty").

   A grand salon of a museum, in the manner of the Louvre's Salle Mollien where Liberty hangs: deep red walls on a
   skirting of dark marble, a cornice of cream stone with gilded fillets, a cove rising to a flat ceiling, and down the
   middle of the ceiling a long skylight of frosted glass in an iron grid. A herringbone parquet, polished. A bench on
   the axis, a rope in front of the painting on brass posts, and on each side wall another large painting in a gilded
   frame. Everything here is geometry, so when the camera moves, things pass it, hide one another and catch the light
   as they would in a room. The end wall itself (the canvas, its carved gilded frame and the red wall round it) is not
   built here: it is drawn by js/hero3d.js with the painting's own shader, so the painting and the film can take each
   other's place without a seam, and the film can spread over the frame and the wall.

   By day the skylight lets in a soft warm daylight from above (restore 1); in winter (restore 0) the same light, cold
   and blue-grey, the glass dimmed by snow lying on it.

   The pictures for the materials are made by tools/hall_textures.py (parquet, marble, plaster); the two side paintings
   are frames of the film itself.

   Units and axes are those of js/hero3d.js: the camera of the first frame stands at the origin and looks down -z;
   the end wall is at z = -F; one unit is about 8 mm. */
const lerp = (a, b, t) => a + (b - a) * t;

export function buildHall(THREE, m) {
  const { F, FLOOR_Y, ap } = m;        // m.floatType: the kind of picture the GPU can draw into with more range than a screen has
  const zW = -F;                       // the end wall
  const HALF = m.half;                 // the room is this wide on each side of its axis
  const SKIRT = m.skirt;               // the top of the marble skirting
  const CORNICE = m.cornice;           // the underside of the cornice
  const CEIL = m.ceiling;              // the flat of the ceiling
  const SKY = m.sky;                   // the skylight's half-width
  const GLASS = m.glass;               // the height of its glass
  const NEAR = 700;                    // the room goes on this far behind the camera
  const group = new THREE.Group();

  /* ---- Materials ---- */
  /* Stone has no unwrapped surface to paint on: its picture is laid on from three sides, by where each point is in the room. */
  const painted = [];   // [material, which picture]
  /* o.gain, o.tint: how the picture colours the surface (gain brings its average to 1; tint 1 = fully, less = a wash).
     o.mid, o.rough: its lighter and darker places are a little smoother and rougher (mid: its average).
     o.bump: the same picture read as relief, this many units from its darkest to its lightest. */
  const triplanar = (mat, picture, size, o = {}) => {
    const u = mat.userData.u = { tTri: { value: null }, uTri: { value: 1 / size } };
    const f = (x) => Number(x).toFixed(3);
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vTriP; varying vec3 vTriN;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTriP = (modelMatrix * vec4(transformed, 1.0)).xyz; vTriN = mat3(modelMatrix) * objectNormal;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tTri; uniform float uTri; varying vec3 vTriP; varying vec3 vTriN;')
        .replace('#include <map_fragment>', `
          vec3 triN = normalize(vTriN + vec3(0.0, 1e-6, 0.0)); vec3 tw = pow(abs(triN), vec3(4.0)); tw /= max(tw.x + tw.y + tw.z, 1e-5);
          vec3 tp = vTriP * uTri;
          vec3 triC = (texture2D(tTri, tp.zy) * tw.x + texture2D(tTri, tp.xz) * tw.y + texture2D(tTri, tp.xy) * tw.z).rgb;
          float triV = dot(triC, vec3(0.3333));
          diffuseColor.rgb *= mix(vec3(1.0), triC * ${f(o.gain ?? 1)}, ${f(o.tint ?? 1)});`)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = clamp(roughnessFactor + (${f(o.mid ?? 0.5)} - triV) * ${f(o.rough ?? 0)}, 0.08, 1.0);`)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          ${o.bump ? `{
            vec2 dH = vec2(dFdx(triV), dFdy(triV)) * ${f(o.bump)};
            vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);   // in the room's own units, so the relief is the same at any size of screen
            vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
            float det = dot(sx, r1) * faceDirection;
            if (abs(det) > 1e-12) normal = normalize(abs(det) * normal - sign(det) * (dH.x * r1 + dH.y * r2));
          }` : ''}`);
    };
    mat.customProgramCacheKey = () => 'tri' + JSON.stringify(o).length + JSON.stringify(o);
    painted.push([mat, picture]);
    return mat;
  };
  /* The walls, the cove and the ceiling are fully matte, with no reflections of the room: big flat surfaces that
     change with the camera's angle read as light sliding over them. Gilt, brass and the polished floor keep theirs. */
  const stone = (side) => triplanar(new THREE.MeshStandardMaterial({ color: 0xefe6d6, roughness: 0.46, metalness: 0, side, envMapIntensity: 0.55 }), 'marble', 640, { gain: 1.12, mid: 0.72, rough: 0.9, bump: 0.3 });
  const sheet = stone(THREE.DoubleSide);
  const wallMat = triplanar(new THREE.MeshStandardMaterial({ color: 0x8c201c, roughness: 1, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0 }), 'plaster', 700, { gain: 2, tint: 0.3, mid: 0.5, rough: 0.2 });   // deep red (no relief: read at a glance it striped the wall)
  const skirtMat = triplanar(new THREE.MeshStandardMaterial({ color: 0x3a3c36, roughness: 0.3, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0.6 }), 'marble', 380, { gain: 1.1, mid: 0.7, rough: 0.6, bump: 0.2 });   // dark marble at the foot of the walls
  const coveMat = triplanar(new THREE.MeshStandardMaterial({ color: 0xe8dcc4, roughness: 1, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 0 }), 'plaster', 900, { gain: 2, tint: 0.4, mid: 0.5, rough: 0.2 });   // cream plaster
  const gilt = triplanar(new THREE.MeshStandardMaterial({ color: 0xc9a259, roughness: 0.42, metalness: 0.8, side: THREE.DoubleSide, envMapIntensity: 1.0 }), 'plaster', 160, { gain: 2, tint: 0.45, mid: 0.5, rough: 0.5, bump: 0.4 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc2a468, roughness: 0.4, metalness: 0.85, envMapIntensity: 0.85 });
  const velvet = new THREE.MeshStandardMaterial({ color: 0x6a1216, roughness: 0.97, metalness: 0, envMapIntensity: 0.2 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x2c2a28, roughness: 0.6, metalness: 0.5, envMapIntensity: 0.4 });
  const wood = new THREE.MeshStandardMaterial({ color: 0x1c140f, roughness: 0.45, metalness: 0, envMapIntensity: 0.5 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x5a3422, roughness: 0.5, metalness: 0, envMapIntensity: 0.35 });
  /* The skylight's glass: frosted panes in an iron grid, glowing with the light behind it. By day warm and bright (it
     blooms in the lens); in winter dimmer, blue-grey, with snow lying in drifts on the panes. */
  const glassU = { uDay: { value: 1 } };
  const glassMat = new THREE.ShaderMaterial({
    uniforms: glassU,
    vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uDay; varying vec3 vW;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }
      void main() {
        vec2 p = vW.xz / vec2(78.0, 104.0), cell = floor(p), f = fract(p);
        float bar = 1.0 - smoothstep(0.0, 0.05, min(min(f.x, 1.0 - f.x) * 1.33, min(f.y, 1.0 - f.y)));   // the iron glazing bars
        float pane = 0.9 + 0.2 * hash(cell);
        vec3 day = vec3(2.3, 2.2, 2.0) * pane;
        float drift = smoothstep(0.42, 0.72, noise(vW.xz / 160.0) * 0.7 + noise(vW.xz / 41.0) * 0.3);
        vec3 winter = mix(vec3(0.34, 0.42, 0.66) * pane, vec3(0.22, 0.28, 0.5) * pane, drift * 0.5);   // a night sky through the panes
        vec3 c = mix(winter, day, uDay) * (1.0 - 0.9 * bar);
        gl_FragColor = vec4(c, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  /* The floor: polished parquet. What it mirrors is the room drawn from under the floor (reflect(), below),
     found for each point of the floor and laid over the wood: faint looking straight down, stronger at a glance. */
  const refl = { tRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uReflK: { value: 1 } };
  const floorMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.32, metalness: 0, envMapIntensity: 0 });
  floorMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, refl);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nuniform mat4 uReflM; varying vec4 vRefl;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRefl = uReflM * modelMatrix * vec4(transformed, 1.0);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tRefl; uniform float uReflK; varying vec4 vRefl;')
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        {
          vec2 ruv = vRefl.xy / vRefl.w;
          float cosT = clamp(dot(normalize(vNormal), normalize(vViewPosition)), 0.0, 1.0);
          float fres = 0.04 + 0.42 * pow(1.0 - cosT, 4.0);   // waxed wood, not a looking-glass
          vec3 rc = texture2D(tRefl, ruv, 1.0).rgb * 0.3
            + (texture2D(tRefl, ruv + vec2(0.0, 0.005), 1.5).rgb + texture2D(tRefl, ruv - vec2(0.0, 0.005), 1.5).rgb) * 0.2
            + (texture2D(tRefl, ruv + vec2(0.0, 0.013), 2.5).rgb + texture2D(tRefl, ruv - vec2(0.0, 0.013), 2.5).rgb) * 0.15;   // smeared a little up and down, as a floor does
          totalEmissiveRadiance += max(rc, 0.0) * fres * uReflK * step(0.0, vRefl.w);
        }`);
  };

  const add = (geo, mat, x = 0, y = 0, z = 0, shadow = true) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z); mesh.castShadow = shadow; mesh.receiveShadow = true; mesh.frustumCulled = false;
    group.add(mesh);
    return mesh;
  };
  const box = (x0, x1, y0, y1, z0, z1, mat = sheet, shadow = true) =>
    add(new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)), mat, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, shadow);
  const sortX = (r) => [Math.min(r[0], r[1]), Math.max(r[0], r[1]), r[2], r[3], Math.min(r[4], r[5]), Math.max(r[4], r[5])];
  /* Many boxes as one mesh (mouldings): [x0, x1, y0, y1, z0, z1] each, in any order. */
  const boxes = (list, mat = sheet) => {
    const pos = [];
    for (const [x0, x1, y0, y1, z0, z1] of list.map(sortX)) {
      const c = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
      for (const [a, b, d, e] of [[0, 3, 2, 1], [4, 5, 6, 7], [0, 4, 7, 3], [1, 2, 6, 5], [3, 7, 6, 2], [0, 1, 5, 4]]) pos.push(...c[a], ...c[b], ...c[d], ...c[a], ...c[d], ...c[e]);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    return add(g, mat);
  };
  /* A modelled part put together from surfaces: grids of points (smooth across each grid) and ready geometries. */
  const builder = () => {
    const pos = [], idx = [];
    return {
      grid(nu, nv, f) {
        const o = pos.length / 3;
        for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) pos.push(...f(i / nu, j / nv));
        for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
      },
      lathe(pts, seg = 40) { this.grid(seg, pts.length - 1, (u, v) => { const [r, y] = pts[Math.round(v * (pts.length - 1))], th = u * Math.PI * 2; return [Math.cos(th) * r, y, Math.sin(th) * r]; }); },
      append(g, mtx) {
        if (mtx) g.applyMatrix4(mtx);
        const o = pos.length / 3, p = g.attributes.position;
        for (let i = 0; i < p.count; i++) pos.push(p.getX(i), p.getY(i), p.getZ(i));
        if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(o + g.index.getX(i)); else for (let i = 0; i < p.count; i++) idx.push(o + i);
      },
      geo() {
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
        return g;
      },
    };
  };

  /* ---- Floor: herringbone parquet, polished. What it mirrors is the room drawn from under the floor (reflect(),
          below), found for each point of the floor and laid over the wood: faint looking straight down, more at a glance. ---- */
  const PARQUET = 230;   // one picture of the parquet covers this much
  const floor = (() => {
    const w = 2 * HALF, d = NEAR - zW;
    const g = new THREE.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2);
    const uv = g.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) - 0.5) * w / PARQUET + 0.5, uv.getY(i) * d / PARQUET);
    return add(g, floorMat, 0, FLOOR_Y, (NEAR + zW) / 2, false);
  })();

  /* ---- The walls: deep red, on a skirting of dark marble, up to a cornice of cream stone with gilded fillets ---- */
  for (const side of [-1, 1]) {
    const x = side * HALF;
    box(x, x + side * 10, SKIRT, CORNICE + 2, zW - 10, NEAR, wallMat, false);
    // the skirting: a plinth, its field, a moulding on top
    boxes([[x, x - side * 12, FLOOR_Y, FLOOR_Y + 14, zW, NEAR], [x, x - side * 7, FLOOR_Y + 14, SKIRT - 8, zW, NEAR], [x, x - side * 11, SKIRT - 8, SKIRT, zW, NEAR]], skirtMat);
  }
  // the skirting runs on across the end wall, under the painted wall
  boxes([[-HALF, HALF, FLOOR_Y, FLOOR_Y + 14, zW, zW + 12], [-HALF, HALF, FLOOR_Y + 14, SKIRT - 8, zW, zW + 7], [-HALF, HALF, SKIRT - 8, SKIRT, zW, zW + 11]], skirtMat);
  // behind the end wall: a wall that keeps the room closed whatever angle it is seen from
  box(-HALF - 200, HALF + 200, FLOOR_Y - 10, GLASS + 60, zW - 40, zW - 30, wallMat, false);

  /* ---- Cornice and cove, round three sides: a stepped cornice, then a cove of cream plaster rising to the flat of the
          ceiling, gilded ribs across it. Each side is its own surface, so the corners meet in a mitre. ---- */
  const COVE = { in0: 34, in1: 160, y0: CORNICE + 40 };   // the cove leaves the cornice 34 in from the wall and meets the ceiling 160 in
  const coveAt = (th) => [COVE.in0 + (COVE.in1 - COVE.in0) * (1 - Math.cos(th)), COVE.y0 + (CEIL - COVE.y0) * Math.sin(th)];   // inset, height
  {
    const steps = [[0, 10, 8, 'g'], [10, 24, 16, 's'], [24, 32, 26, 'g'], [32, 40, 34, 's']];   // [from, to (above the underside), projection, gilt or stone]
    const lists = { g: [], s: [] };
    for (const [a, b, out, k] of steps) {
      const y0 = CORNICE + a, y1 = CORNICE + b;
      for (const side of [-1, 1]) lists[k].push([side * HALF, side * (HALF - out), y0, y1, zW, NEAR]);
      lists[k].push([-HALF, HALF, y0, y1, zW, zW + out]);
    }
    boxes(lists.s); boxes(lists.g, gilt);
    const cove = builder();
    for (const side of [-1, 1]) cove.grid(24, 1, (u, v) => { const [i, y] = coveAt(u * Math.PI / 2); return [side * (HALF - i), y, lerp(zW + i, NEAR, v)]; });
    cove.grid(24, 1, (u, v) => { const [i, y] = coveAt(u * Math.PI / 2); return [lerp(-(HALF - i), HALF - i, v), y, zW + i]; });
    add(cove.geo(), coveMat);
    const ribs = builder();   // gilded ribs across the cove
    const rib = (f) => { for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI / 2, b = (k + 1) / 16 * Math.PI / 2; const [ia, ya] = coveAt(a), [ib, yb] = coveAt(b);
      const g = new THREE.BoxGeometry(7, Math.hypot(ib - ia, yb - ya) + 1, 9); ribs.append(g, f(ia, ya, ib, yb)); } };
    const m4 = new THREE.Matrix4();
    for (let z = zW + 240; z < NEAR; z += 240) for (const side of [-1, 1]) rib((ia, ya, ib, yb) => m4.clone().makeRotationZ(side * Math.atan2(ib - ia, yb - ya)).setPosition(side * (HALF - (ia + ib) / 2), (ya + yb) / 2, z));
    for (let x = -HALF + 240; x < HALF - 200; x += 240) rib((ia, ya, ib, yb) => m4.clone().makeRotationX(Math.atan2(ib - ia, yb - ya)).setPosition(x, (ya + yb) / 2, zW + (ia + ib) / 2));
    add(ribs.geo(), gilt);
  }

  /* ---- The ceiling and the long skylight: a flat band round a glazed opening down the length of the room, the glass
          recessed above it, iron girders under the glass ---- */
  {
    const inner = HALF - COVE.in1, zS = zW + COVE.in1 + 120;   // where the flat ends; where the skylight begins
    const flat = (x0, x1, z0, z1) => { const g = new THREE.PlaneGeometry(Math.abs(x1 - x0), Math.abs(z1 - z0)); g.rotateX(Math.PI / 2); add(g, coveMat, (x0 + x1) / 2, CEIL, (z0 + z1) / 2); };
    flat(-inner - 2, -SKY, zW + COVE.in1 - 2, NEAR); flat(SKY, inner + 2, zW + COVE.in1 - 2, NEAR); flat(-SKY, SKY, zW + COVE.in1 - 2, zS);
    // the lantern's sides, from the ceiling up to the glass
    for (const side of [-1, 1]) box(side * SKY, side * (SKY + 6), CEIL, GLASS, zS, NEAR, coveMat);
    box(-SKY, SKY, CEIL, GLASS, zS - 6, zS, coveMat);
    // gilded mouldings round the opening and along the foot of the cove
    boxes([[-SKY - 10, -SKY, CEIL - 10, CEIL, zS - 10, NEAR], [SKY, SKY + 10, CEIL - 10, CEIL, zS - 10, NEAR], [-SKY - 10, SKY + 10, CEIL - 10, CEIL, zS - 10, zS],
      [-inner - 8, -inner, CEIL - 8, CEIL, zW + COVE.in1 - 8, NEAR], [inner, inner + 8, CEIL - 8, CEIL, zW + COVE.in1 - 8, NEAR], [-inner - 8, inner + 8, CEIL - 8, CEIL, zW + COVE.in1 - 8, zW + COVE.in1]], gilt);
    // the glass: frosted panes in an iron grid, lit from behind (its colour is set by the season, setState)
    const g = new THREE.PlaneGeometry(2 * SKY, NEAR - zS); g.rotateX(Math.PI / 2);
    const glass = add(g, glassMat, 0, GLASS, (zS + NEAR) / 2, false); glass.receiveShadow = false;
    // iron girders across, under the glass
    const girders = [];
    for (let z = zS + 150; z < NEAR; z += 300) girders.push([-SKY, SKY, GLASS - 22, GLASS - 2, z - 4, z + 4]);
    boxes(girders, iron);
  }

  /* ---- Two more large paintings in gilded frames, one on each side wall ---- */
  const sideCanvas = [];
  for (const side of [-1, 1]) {
    const zc = -1930, len = 560, hgt = 420, yc = 250, x = side * HALF, fw = 34;
    const g = new THREE.PlaneGeometry(len, hgt); g.rotateY(-side * Math.PI / 2);
    const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0, envMapIntensity: 0.25 });
    add(g, mat, x - side * 9, yc, zc, false);
    sideCanvas.push(mat);
    const z0 = zc - len / 2, z1 = zc + len / 2, y0 = yc - hgt / 2, y1 = yc + hgt / 2;
    boxes([[x, x - side * 24, y0 - fw, y0, z0 - fw, z1 + fw], [x, x - side * 24, y1, y1 + fw, z0 - fw, z1 + fw], [x, x - side * 24, y0, y1, z0 - fw, z0], [x, x - side * 24, y0, y1, z1, z1 + fw],
      [x - side * 24, x - side * 30, y0 - fw * 0.5, y0, z0 - fw * 0.5, z1 + fw * 0.5], [x - side * 24, x - side * 30, y1, y1 + fw * 0.5, z0 - fw * 0.5, z1 + fw * 0.5],
      [x - side * 24, x - side * 30, y0, y1, z0 - fw * 0.5, z0], [x - side * 24, x - side * 30, y0, y1, z1, z1 + fw * 0.5]], gilt);
  }

  /* ---- A bench on the axis of the room: a long, low seat of dark leather on a black wooden base ---- */
  {
    const z = -1250, h = 50;
    box(-150, 150, FLOOR_Y + 8, FLOOR_Y + h - 12, z - 36, z + 36, wood);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(sx * 146 - 8, sx * 146 + 8, FLOOR_Y, FLOOR_Y + 10, z + sz * 32 - 8, z + sz * 32 + 8, wood);
    const seat = new THREE.BoxGeometry(320, 14, 92, 1, 1, 1);
    add(seat, leather, 0, FLOOR_Y + h - 6, z);
    box(-161, 161, FLOOR_Y + h - 14, FLOOR_Y + h - 11, z - 47, z + 47, wood);
  }

  /* ---- The rope in front of the painting: brass posts and a sagging cord of red velvet ---- */
  {
    const zR = zW + 360, top = FLOOR_Y + 112, xs = [-560, -280, 0, 280, 560];
    for (const x of xs) {
      add(new THREE.CylinderGeometry(22, 25, 7, 32), brass, x, FLOOR_Y + 3.5, zR);
      add(new THREE.CylinderGeometry(4.5, 4.5, 104, 16), brass, x, FLOOR_Y + 56, zR);
      add(new THREE.SphereGeometry(8.5, 20, 14), brass, x, top, zR);
    }
    for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i] + 6, b = xs[i + 1] - 6, y = top - 10;
      const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(a, y, zR), new THREE.Vector3(a + (b - a) * 0.25, y - 22, zR), new THREE.Vector3((a + b) / 2, y - 30, zR), new THREE.Vector3(a + (b - a) * 0.75, y - 22, zR), new THREE.Vector3(b, y, zR)]);
      add(new THREE.TubeGeometry(curve, 32, 4, 10), velvet);
    }
  }

  /* ---- Light. By day the skylight: soft light from above that pools on the parquet under the glass, the sky's own
          glow everywhere else, a little bounced back off the floor onto the end wall. In winter the same light, cold,
          blue-grey and weaker. ---- */
  const sky = new THREE.HemisphereLight(0xfff4e6, 0x5a2a20, 1);
  group.add(sky);
  const DOWN = new THREE.Vector3(0.12, -1, -0.32).normalize();   // through the skylight: down, a little towards the end wall
  const sun = new THREE.DirectionalLight(0xfff3e2, 1);
  sun.target.position.set(0, 0, -1300);
  sun.position.copy(sun.target.position).addScaledVector(DOWN, -2600);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -1300, right: 1300, top: 1900, bottom: -1900, near: 600, far: 5200 });
  sun.shadow.bias = -0.0012; sun.shadow.normalBias = 5; sun.shadow.radius = 6;
  sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true;   // nothing in the room moves: the shadows are worked out once
  group.add(sun, sun.target);
  const fill = new THREE.DirectionalLight(0xffe6d0, 1);   // what the lit floor throws back towards the end wall
  fill.position.set(0, -200, -400); fill.target.position.set(0, 500, zW);
  group.add(fill, fill.target);
  /* The skylight's light off the parquet and the cove reaches the side walls too: two soft washes, level, one onto
     each wall (no shadows), so the red of the side walls matches the end wall's at the corners. */
  const washes = [-1, 1].map((side) => {
    const w = new THREE.DirectionalLight(0xffeee0, 1);
    w.position.set(0, 300, -1400); w.target.position.set(side * HALF, 260, -1400);
    group.add(w, w.target);
    return w;
  });
  /* …and a third onto the far end (the cove, cornice and skirting there face the room, as the painted end wall does),
     so the cove reads the same all the way round. */
  const endWash = new THREE.DirectionalLight(0xffeee0, 1);
  endWash.position.set(0, 300, 0); endWash.target.position.set(0, 300, zW);
  group.add(endWash, endWash.target);
  const glowLight = new THREE.PointLight(0xffe2b0, 0, 2400, 1);    // the painting coming alive lights the room in front of it
  glowLight.position.set(ap.cx, ap.cy, zW + 320);
  group.add(glowLight);

  /* ---- What arrives later: the pictures for the materials and the side paintings (called once they are loaded) ---- */
  function setAssets(a) {
    for (const t of [a.marble, a.plaster, a.floor]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 16; t.needsUpdate = true; }
    for (const [mat, picture] of painted) mat.userData.u.tTri.value = a[picture];
    floorMat.map = a.floor; floorMat.needsUpdate = true;
    sideCanvas[0].map = a.sideLeft; sideCanvas[1].map = a.sideRight;
    for (const mt of sideCanvas) mt.needsUpdate = true;
    consolidate();
    sun.shadow.needsUpdate = true;
  }

  /* ---- Nothing in the room moves, so everything made of one material is handed to the GPU as one mesh: some twenty
          draws for the whole room instead of two hundred (and the room is drawn twice a frame: once for the mirror).
          The floor stays on its own: it is hidden while its mirror is drawn. ---- */
  function consolidate() {
    const sets = new Map(), v = new THREE.Vector3(), nm = new THREE.Matrix3();
    for (const mesh of group.children) {
      if (!mesh.isMesh || mesh === floor) continue;
      const k = `${mesh.material.uuid}|${mesh.castShadow}|${mesh.receiveShadow}|${mesh.renderOrder}`;
      if (!sets.has(k)) sets.set(k, []);
      sets.get(k).push(mesh);
    }
    const used = new Set();
    for (const list of sets.values()) {
      if (list.length < 2) continue;
      let nv = 0, ni = 0;
      const withUv = list.every((o) => o.geometry.attributes.uv);
      for (const o of list) { const g = o.geometry; if (!g.attributes.normal) g.computeVertexNormals(); nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
      const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = withUv ? new Float32Array(nv * 2) : null, idx = new Uint32Array(ni);
      let vo = 0, io = 0;
      for (const o of list) {
        o.updateMatrix();
        const g = o.geometry, p = g.attributes.position, n = g.attributes.normal, t = g.attributes.uv, ix = g.index;
        const flip = o.matrix.determinant() < 0;   // a mirrored part: its faces would turn inside out
        nm.getNormalMatrix(o.matrix);
        for (let i = 0; i < p.count; i++) {
          const a = (vo + i) * 3;
          v.fromBufferAttribute(p, i).applyMatrix4(o.matrix); pos[a] = v.x; pos[a + 1] = v.y; pos[a + 2] = v.z;
          v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor[a] = v.x; nor[a + 1] = v.y; nor[a + 2] = v.z;
          if (uv) { uv[(vo + i) * 2] = t.getX(i); uv[(vo + i) * 2 + 1] = t.getY(i); }
        }
        const count = ix ? ix.count : p.count;
        for (let i = 0; i < count; i += 3) {
          const a = ix ? ix.getX(i) : i, b = ix ? ix.getX(i + 1) : i + 1, c = ix ? ix.getX(i + 2) : i + 2;
          idx[io++] = vo + a; idx[io++] = vo + (flip ? c : b); idx[io++] = vo + (flip ? b : c);
        }
        vo += p.count; used.add(g); group.remove(o);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      if (uv) g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setIndex(new THREE.BufferAttribute(idx, 1));
      const one = new THREE.Mesh(g, list[0].material);
      one.castShadow = list[0].castShadow; one.receiveShadow = list[0].receiveShadow; one.renderOrder = list[0].renderOrder; one.frustumCulled = false;
      group.add(one);
    }
    for (const g of used) g.dispose();
  }

  /* ---- The room as its own surroundings: what the gilding and the polished stone reflect. Taken once, by day, from
          where the visitor stands. ---- */
  let envOf = null;
  function bakeEnv(renderer, scene) {
    const pm = new THREE.PMREMGenerator(renderer);
    const was = floor.visible; floor.visible = false;
    const keep = [lastGlow, lastRestore];
    setState(0, 1);
    scene.environment = pm.fromScene(scene, 0.03, 10, 9000).texture;
    floor.visible = was; pm.dispose(); envOf = scene;
    setState(keep[0], keep[1]);
  }

  /* ---- The mirror in the floor: the room seen from as far under the floor as the camera is above it ---- */
  const mirror = new THREE.PerspectiveCamera(64, 1.7, 8, 12000);
  const reflRT = new THREE.WebGLRenderTarget(960, 540, { samples: 4, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, type: m.floatType ?? THREE.HalfFloatType });   // fine and smoothed: a thin bright edge up on the wall must not shimmer in the floor
  refl.tRefl.value = reflRT.texture;
  /* The mirror is drawn smaller than the room's own picture (share: how much smaller along each side): the floor shows
     it blurred, so it has to be fine enough that nothing in it shimmers and no finer. share 0 → no mirror: plain stone. */
  let share = 0.6, mirrorOn = 1, lastGlow = 0, lastRestore = 1;
  function setMirror(o) {
    share = o.share; mirrorOn = o.share > 0 ? 1 : 0;
    if (reflRT.samples !== o.samples) { reflRT.samples = o.samples; reflRT.dispose(); }
    setState(lastGlow, lastRestore);
  }
  function resize(w, h) { const k = share || 0.1; reflRT.setSize(Math.max(64, Math.round(w * k)), Math.max(36, Math.round(h * k))); }
  const toUv = new THREE.Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  function reflect(renderer, scene, camera, hide = []) {
    mirror.position.set(camera.position.x, 2 * FLOOR_Y - camera.position.y, camera.position.z);
    mirror.rotation.set(0.16, 0, 0);
    mirror.updateMatrixWorld();
    refl.uReflM.value.copy(toUv).multiply(mirror.projectionMatrix).multiply(mirror.matrixWorldInverse);
    const was = hide.map((o) => o.visible), target = renderer.getRenderTarget();
    for (const o of hide) o.visible = false;
    floor.visible = false;
    renderer.setRenderTarget(reflRT); renderer.render(scene, mirror); renderer.setRenderTarget(target);
    floor.visible = true;
    hide.forEach((o, i) => { o.visible = was[i]; });
  }

  const WASH = 1.65, END_WASH = 1.1;   // (the right wall also catches the skylight's light, which leans a little that way: its wash is weaker)
  const warmSky = new THREE.Color(0xfff4e6), coldSky = new THREE.Color(0xa9b8d0), warmGround = new THREE.Color(0x5a2a20), coldGround = new THREE.Color(0x24262e);
  const warmSun = new THREE.Color(0xfff3e2), coldSun = new THREE.Color(0xb6c6e2);
  /* glow: the painting coming alive (0…1). restore: 1 the salon by day, 0 in winter. */
  function setState(glow, restore) {
    lastGlow = glow; lastRestore = restore;
    sky.intensity = 0.42 + 0.68 * restore; sky.color.copy(coldSky).lerp(warmSky, restore); sky.groundColor.copy(coldGround).lerp(warmGround, restore);
    sun.intensity = 1.1 + 1.7 * restore; sun.color.copy(coldSun).lerp(warmSun, restore);
    fill.intensity = 0.25 + 0.35 * restore;
    endWash.intensity = END_WASH * (0.42 + 0.58 * restore); endWash.color.copy(coldSun).lerp(warmSun, restore);
    for (const [i, w] of washes.entries()) { w.intensity = WASH * (i ? 0.86 : 1) * (0.42 + 0.58 * restore); w.color.copy(coldSun).lerp(warmSun, restore); }
    glassU.uDay.value = restore;
    refl.uReflK.value = (0.6 + 0.4 * restore) * mirrorOn;
    if (envOf) envOf.environmentIntensity = 0.35 + 0.65 * restore;
    glowLight.intensity = 1400 * glow;
    return 1;
  }
  setState(0, 1);

  /* After the GPU was taken away and given back: what was worked out once is worked out again. */
  function renew(renderer, scene) { bakeEnv(renderer, scene); sun.shadow.needsUpdate = true; }

  return { group, setState, setAssets, bakeEnv, reflect, resize, setMirror, renew };
}
