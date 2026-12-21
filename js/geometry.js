import * as T from 'three';

const palette = new Map();
const ballGeo = new T.SphereGeometry(1, 16, 12);
const boxGeo = new T.BoxGeometry(1, 1, 1);
const cylinderGeo = new T.CylinderGeometry(1, 1, 1, 16);

export const place = (o, x, y, z) => { o.position.set(x, y, z); return o; };
export const group = (parent, x = 0, y = 0, z = 0) => {
  const o = place(new T.Group(), x, y, z);
  parent.add(o);
  return o;
};

export function surface(color, glow = 0) {
  const key = color + ':' + glow;
  if (!palette.has(key)) palette.set(key, new T.MeshStandardMaterial({
    color, roughness: .82, ...(glow ? {emissive: color, emissiveIntensity: glow} : {}),
  }));
  return palette.get(key);
}

function mesh(g, geo, mat, x, y, z, sx, sy, sz) {
  const o = place(new T.Mesh(geo, typeof mat === 'string' ? surface(mat) : mat), x, y, z);
  o.scale.set(sx, sy, sz);
  o.castShadow = o.receiveShadow = true;
  g.add(o);
  return o;
}

export const box = (g, mat, x, y, z, w, h, d) => mesh(g, boxGeo, mat, x, y, z, w, h, d);
export const ball = (g, mat, x, y, z, sx, sy = sx, sz = sx) => mesh(g, ballGeo, mat, x, y, z, sx, sy, sz);
export const cylinder = (g, mat, x, y, z, r, h, d = r) => mesh(g, cylinderGeo, mat, x, y, z, r, h, d);
export function cone(g, mat, x, y, z, r, h, segments = 14) {
  return mesh(g, new T.ConeGeometry(1, 1, segments), mat, x, y, z, r, h, r);
}

function beam(g, mat, from, to, width) {
  const a = new T.Vector3(...from), b = new T.Vector3(...to);
  const p = a.clone().lerp(b, .5);
  const o = cylinder(g, mat, p.x, p.y, p.z, width, a.distanceTo(b));
  o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize());
  return o;
}

export function paintedPanel(g, canvas, x, y, z, width, height) {
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const o = mesh(g, new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({map: texture}), x, y, z, width, height, 1);
  o.castShadow = false;
  return o;
}

export function boothSign(g) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = 256;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#203633'; ctx.fillRect(0, 0, 1024, 256);
  ctx.strokeStyle = '#b68556'; ctx.lineWidth = 4; ctx.strokeRect(20, 18, 984, 220);
  ctx.fillStyle = '#f3d2a2'; ctx.textAlign = 'center';
  ctx.font = '73px Georgia'; ctx.fillText('N O R T H L I G H T', 512, 122);
  ctx.font = '28px system-ui'; ctx.fillText('✦    P H O T O   S T U D I O    ✦', 512, 184);
  box(g, '#775235', 0, 3.23, -1.39, 3.45, .66, .15);
  paintedPanel(g, canvas, 0, 3.23, -1.305, 3.27, .56);
}

export function backdrop(g) {
  box(g, '#72523f', 0, 1.65, -1.95, 7.1, 3.3, .24);
  box(g, '#2e5856', 0, 1.68, -1.80, 5.18, 3.25, .14);
  for (let i = 0; i < 14; i++) {
    const x = (i - 6.5) * .372;
    box(g, i % 2 ? '#40615c' : '#3c5b54', x, 1.64, -1.71, .348, 3.09, .07);
  }
  for (const s of [-1, 1]) {
    box(g, '#77503c', s * 2.7, 1.65, -1.62, .21, 3.3, .26);
    box(g, '#8e6a50', s * 3.53, 1.67, -1.81, .21, 3.35, .26);
    for (let i = 0; i < 4; i++) box(g, '#8e514d', s * (2.4 - i * .16), 1.75, -1.48 + .04 * (i % 2), .2, 2.9, .22);
    box(g, '#d4a269', s * 2.18, 1.23, -1.33, .58, .09, .03);
  }
  box(g, '#9a694a', 0, .15, -1.54, 7.15, .2, .25);
  box(g, '#805b43', 0, 3.64, -1.54, 7.5, .26, .48);
  box(g, '#b9d0db', 0, 3.8, -1.62, 7.62, .13, .46);
}

export function tree(g) {
  cylinder(g, '#644434', 0, .34, 0, .15, .66);
  for (let i = 0; i < 5; i++) {
    const radius = 1.07 - i * .165;
    const y = .96 + i * .39;
    cone(g, ['#315b4e','#386b55','#3d7560','#467a60','#59876d'][i], 0, y, 0, radius, 1.3 - i * .10);
    for (let j = 0; j < 10; j++) {
      const angle = ((j + i * .47) / 10) * Math.PI * 2;
      const r = radius * (.80 + .075 * Math.sin(i * 4 + j * 13));
      const ox = Math.cos(angle) * r, oz = Math.sin(angle) * r;
      const oy = y - .39 + .065 * Math.sin(j * 1.3);
      const color = ['#f0b95f', '#a54356', '#e6cf8e', '#e69b75'][(i * 3 + j) % 4];
      ball(g, surface(color, j % 2 ? .13 : .54), ox, oy, oz, .047 + (j % 3) * .012);
      if (j % 2 === 0) ball(g, '#b5ccd0', ox * .94, oy - .08, oz * .94, .12, .035, .10);
    }
  }
  const star = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? .105 : .235, a = Math.PI / 2 + i * Math.PI / 5;
    if (i === 0) star.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else star.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  star.closePath();
  mesh(g, new T.ExtrudeGeometry(star,{depth:.055,bevelEnabled:false}), surface('#f9cc72',.62), 0, 3.08, .03, 1, 1, 1);
}

export function makeCamera(g) {
  const wood = '#614231', metal = '#556461';
  for (const a of [.3, 2.39, 4.49]) {
    beam(g, wood, [.28 * Math.cos(a), 1.13, .28 * Math.sin(a)], [.53 * Math.cos(a), .02, .53 * Math.sin(a)], .038);
    beam(g, metal, [.40 * Math.cos(a), .66, .40 * Math.sin(a)], [0, .76, 0], .02);
  }
  box(g, '#3b3932', 0, 1.28, 0, .57, .35, .31);
  box(g, '#b4a990', 0, 1.47, 0, .52, .07, .29);
  cylinder(g, '#222932', .04, 1.29, .23, .145, .27).rotation.x = Math.PI / 2;
  cylinder(g, '#51848b', .04, 1.29, .375, .108, .025).rotation.x = Math.PI / 2;
  box(g, surface('#ffe6b4',.23), -.18, 1.38, .166, .10, .06, .02);
}

export function gift(g) {
  box(g, '#a83e51', 0, .27, 0, .61, .54, .53);
  box(g, '#c45a64', 0, .52, 0, .64, .105, .55);
  box(g, '#edbf73', 0, .28, .271, .115, .56, .016);
  box(g, '#edbf73', 0, .577, 0, .12, .016, .54);
  for (const side of [-1, 1]) ball(g, '#f0bc6a', side * .099, .624, 0, .13, .046, .056).rotation.z = side * .38;
  ball(g, '#ffe29a', 0, .62, 0, .055);
}

export function snowman(g) {
  ball(g, '#c6dbe4', 0, .26, 0, .25, .26, .23);
  ball(g, '#e2e6e3', 0, .595, 0, .177, .185, .171);
  for (const side of [-1, 1]) ball(g, '#302f30', side * .060, .638, .155, .024);
  cone(g, '#e38f59', 0, .593, .184, .044, .12, 8).rotation.x = Math.PI / 2;
  cylinder(g, '#924957', 0, .46, 0, .18, .055);
  cylinder(g, '#2f383c', 0, .758, 0, .191, .033);
  cylinder(g, '#37474a', 0, .814, 0, .127, .111);
  cylinder(g, '#af525a', 0, .787, 0, .13, .028);
}

export function lantern(g) {
  cylinder(g, '#534232', 0, .06, 0, .20, .12);
  cylinder(g, surface('#ffc678',1.7), 0, .28, 0, .116, .32);
  for (const x of [-.12,.12]) for (const z of [-.12,.12]) cylinder(g, '#715634', x, .28, z, .026, .34);
  cylinder(g, '#75553c', 0, .45, 0, .18, .075);
  cone(g, '#846546', 0, .55, 0, .175, .19, 8);
  const handle = mesh(g, new T.TorusGeometry(.073, .013, 8, 18), surface('#c29860'), 0, .653, 0, 1, 1, 1);
  handle.castShadow = false;
}

const coats = {
  pip: ['#aa4f5e','#e7b774','#edaf87','#6e413c'],
  mira: ['#527b89','#d2a989','#bc7b64','#483a3d'],
  noel: ['#72804d','#d89561','#e9b28e','#654b3c'],
  tess: ['#8c638d','#dcc08c','#aa7462','#4e393b'],
  dad: ['#98594c','#d5ab77','#cb8d6d','#66514a'],
  player: ['#385e6a','#dfb071','#e0a183','#554344'],
};

export function person(g, id) {
  const [coat, scarf, skin, hair] = coats[id];
  const height = id === 'dad' ? 1.09 : id === 'pip' ? .94 : 1;
  g.scale.y = height;
  const boots = [], arms = [], eyes = [];
  for (const s of [-1, 1]) {
    const leg = group(g, s * .17, .14, 0);
    ball(leg, '#38454a', 0, .33, 0, .137, .39, .14);
    ball(leg, '#403834', 0, .015, .08, .175, .155, .237);
    boots.push(leg);
  }
  ball(g, coat, 0, 1.02, 0, .42, .57, .31);
  ball(g, coat, 0, 1.21, 0, .41, .31, .30);
  for (let i = 0; i < 3; i++) ball(g, '#d3a46e', 0, .8 + i * .145, .30 + i * .005, .035);
  for (const s of [-1,1]) {
    const arm = group(g, s * .35, 1.21, 0);
    arm.rotation.z = s * .22;
    arms.push(arm);
    ball(arm, coat, s * .02, -.20, 0, .148, .32, .15);
    ball(arm, scarf, s * .025, -.46, .045, .115, .127, .115);
  }
  cylinder(g, scarf, 0, 1.45, .017, .271, .14, .245);
  box(g, scarf, .17, 1.2, .26, .145, .43, .055).rotation.z = .13;
  const head = group(g, 0, 1.74, .015);
  ball(head, skin, 0, 0, 0, .31, .325, .282);
  for (const s of [-1,1]) {
    ball(head, skin, s * .303, -.025, .014, .069, .095, .061);
    ball(head, '#bd7770', s * .132, -.092, .253, .052, .026, .014);
    const eye = group(head, s * .107, -.011, .267);
    ball(eye, '#272b2e', 0, 0, 0, .032, .044, .019);
    ball(eye, '#f5ddc5', -.008, .015, .015, .009);
    eyes.push(eye);
  }
  ball(head, '#bb826a', 0, -.067, .277, .055, .044, .044);
  const mouth = ball(head, '#663c36', 0, -.146, .249, .082, .020, .015);
  const teeth = ball(head, '#f9e6cd', 0, -.132, .261, .062, .010, .008);
  teeth.visible = false;
  if (id === 'dad') {
    for (const s of [-1,1]) {
      ball(head, hair, s * .060, -.108, .278, .076, .028, .022).rotation.z = s * -.23;
      ball(head, '#b9aa94', s * .262, .092, .02, .061, .14, .16);
    }
  }
  ball(head, hair, 0, .159, -.025, .315, .192, .278);
  ball(head, id === 'dad' ? '#5b584b' : coat, 0, .237, -.031, .327, .163, .292);
  if (id === 'dad') {
    ball(head, '#6a6558', 0, .212, .148, .31, .048, .23);
  } else {
    ball(head, scarf, 0, .37, -.041, .082);
    for (const s of [-1,1]) ball(head, scarf, s * .275, .092, .015, .075, .117, .103);
  }
  return {head,mouth,teeth,boots,arms,eyes};
}
