import * as T from 'three';
import {backdrop, ball, boothSign, box, cone, cylinder, gift, group, lantern, makeCamera, paintedPanel, person, place, snowman, surface, tree} from './geometry.js';
import {replaceWithModel} from './models.js';
import {familyMark, visitors as guestOrder, walkOrigin} from './game.js';

const styles = {
  amber: [0xffd59b, 3.3, 0xd2e5fc, 1.22],
  rose: [0xffb5af, 3.8, 0xe6d3ff, 1.2],
  moon: [0xc1ddff, 3.2, 0xb5d4ff, 1.56],
};

function randomGenerator(seed) {
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

function asset(parent, id, build, x, z, y = 0) {
  const slot = group(parent, x, y, z);
  const fallback = group(slot);
  const parts = build(fallback, id);
  replaceWithModel(id, slot, fallback);
  return {slot, parts};
}

function glowTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext('2d');
  const halo = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  halo.addColorStop(0, '#ffffff');
  halo.addColorStop(.13, '#ffffffba');
  halo.addColorStop(.42, '#ffffff43');
  halo.addColorStop(1, '#ffffff00');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, 64, 64);
  return new T.CanvasTexture(canvas);
}

function glow(parent, map, color, x, y, z, size, opacity) {
  const o = place(new T.Sprite(new T.SpriteMaterial({
    map, color, opacity, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  })), x, y, z);
  o.scale.set(size, size, 1);
  parent.add(o);
  return o;
}

function fairyLights(scene, map) {
  const strands = group(scene);
  const phases = [];
  for (let n = 0; n < 2; n++) {
    const points = [];
    for (let i = 0; i <= 22; i++) {
      const s = i / 22;
      const x = (s - .5) * (n ? 9.2 : 7.65);
      const y = (n ? 4.3 : 3.72) - (n ? .50 : .58) * Math.sin(Math.PI * s) ** 2;
      const z = n ? -3.1 : -1.18;
      points.push(new T.Vector3(x, y + .045, z));
      const color = ['#ffcc7a','#ffde9b','#ffac77','#ffe0aa'][i % 4];
      ball(strands, surface(color, 1.5), x, y, z, n ? .041 : .038);
      const sprite = glow(strands, map, color, x, y, z + .027, n ? .46 : .44, .61);
      phases.push([sprite, i * .77 + n * 2]);
    }
    const wire = new T.BufferGeometry().setFromPoints(points);
    strands.add(new T.Line(wire, new T.LineBasicMaterial({color: '#4a3e32'})));
  }
  return phases;
}

function landscape(scene, diffuse) {
  const rng = randomGenerator(14);
  box(scene, '#99b7c4', 0, -.11, 0, 52, .18, 46).castShadow = false;
  box(scene, '#665247', 0, -.015, -.51, 6.25, .20, 3.08).castShadow = false;
  for (let i = 0; i < 12; i++) {
    box(scene, ['#a67955','#9d7356','#967055'][i % 3], (i - 5.5) * .513, .09, -.49, .496, .06, 3.0);
  }
  const rug = cylinder(scene, '#875354', .02, .133, -.09, 1, .02);
  rug.scale.set(1.77, .02, .79);
  const rugInset = cylinder(scene, '#a96767', .02, .146, -.09, 1, .01);
  rugInset.scale.set(1.58, .01, .68);
  for (let i = 0; i < 18; i++) {
    const x = (rng() - .5) * 17, z = -3.1 - rng() * 13;
    const h = 1.65 + rng() * 3.1;
    for (let j = 0; j < 3; j++) {
      const o = cone(scene, ['#395666','#496573','#55707b'][j], x, h * (.31 + j * .18), z, h * (.29 - j * .055), h * .65, 7);
      o.castShadow = false;
    }
  }
  for (let i = 0; i < 17; i++) {
    const x = (rng() - .5) * 16, z = (rng() - .45) * 12;
    if (Math.abs(x) < 3.35 && z > -2.1 && z < 2) continue;
    ball(scene, '#acc6cf', x, -.02, z, .6 + rng() * 1.3, .10 + rng() * .11, .56 + rng() * .55).castShadow = false;
  }
  for (let i = 0; i < 22; i++) {
    const x = (rng() - .5) * 30, y = 1.6 + rng() * 6;
    glow(scene, diffuse, i % 5 === 0 ? 0xffbd80 : 0xd0ebff, x, y, -10 - rng() * 5, .09 + rng() * .39, .65);
  }
  ball(scene, surface('#d9e8ec', .5), 5.3, 5.5, -13, .53);
  glow(scene, diffuse, '#c4dcec', 5.3, 5.5, -12.85, 2.5, .5);
}

function printWall(scene) {
  const stand = group(scene, 2.86, .12, -.86);
  stand.rotation.y = -.14;
  for (const x of [-.56,.56]) box(stand, '#694b37', x, .86, -.10, .085, 1.72, .12);
  box(stand, '#8e6750', 0, 1.62, -.047, 1.47, 1.15, .12);
  box(stand, '#504440', 0, 1.62, .023, 1.31, .99, .03);
  const posts = [];
  for (let i = 0; i < guestOrder.length; i++) {
    const x = i < 3 ? .415 * (i - 1) : .415 * (i - 3.5), y = i < 3 ? 1.83 : 1.4;
    const frame = group(stand, x, y, .055);
    frame.rotation.z = (i % 2 ? -1 : 1) * .07;
    box(frame, '#ddc4a2', 0, 0, 0, .37, .30, .017);
    box(frame, '#77665f', 0, .029, .013, .312, .188, .015);
    box(frame, '#bb9569', 0, .161, .024, .06, .035, .016);
    posts.push(frame);
  }
  return posts;
}

function footprintTrail(scene) {
  const geo = new T.CircleGeometry(1, 12).rotateX(-Math.PI / 2);
  const trail = new T.InstancedMesh(geo, new T.MeshBasicMaterial({color: '#557989', transparent: true, opacity: .38, depthWrite: false}), 90);
  trail.count = 0;
  trail.frustumCulled = false;
  const stamp = new T.Object3D();
  scene.add(trail);
  return {
    add(x, z, turn, side) {
      if ((Math.abs(x) < 3.13 && z < 1.05) || trail.count >= 90) return;
      stamp.position.set(x + side * .12 * Math.cos(turn), .015, z - side * .12 * Math.sin(turn));
      stamp.rotation.y = turn + side * .13;
      stamp.scale.set(.096, 1, .16);
      stamp.updateMatrix();
      trail.setMatrixAt(trail.count++, stamp.matrix);
      trail.instanceMatrix.needsUpdate = true;
    },
    clear() { trail.count = 0; },
  };
}

function snowBurst(scene, diffuse) {
  const rng = randomGenerator(912);
  const count = 70, positions = new Float32Array(count * 3);
  const velocity = Array.from({length:count}, () => [(rng() - .5) * 5.6, rng() * 3 + .5, (rng() - .5) * 3]);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(positions, 3).setUsage(T.DynamicDrawUsage));
  const burst = new T.Points(geo, new T.PointsMaterial({
    color: '#ffe2b0', map: diffuse, size: .095, transparent: true, depthWrite: false,
  }));
  burst.frustumCulled = false;
  burst.visible = false;
  scene.add(burst);
  let at = -10;
  return {
    start(time) { at = time; },
    tick(time) {
      const age = time - at;
      burst.visible = age >= 0 && age < 1.65;
      if (!burst.visible) return;
      burst.material.opacity = (1 - age / 1.65) * .93;
      velocity.forEach(([vx, vy, vz], i) => {
        positions[i * 3] = vx * (age + .065);
        positions[i * 3 + 1] = 1.10 + vy * age - 1.55 * age ** 2;
        positions[i * 3 + 2] = .45 + vz * (age + .09);
      });
      geo.attributes.position.needsUpdate = true;
    },
  };
}

function snow(scene, diffuse) {
  const rng = randomGenerator(422);
  const count = 210, points = new Float32Array(count * 3), speed = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    points[i * 3] = (rng() - .5) * 15;
    points[i * 3 + 1] = rng() * 7;
    points[i * 3 + 2] = -5 + rng() * 11;
    speed[i] = .29 + rng() * .64;
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(points, 3).setUsage(T.DynamicDrawUsage));
  const flakes = new T.Points(geo, new T.PointsMaterial({
    color: 0xd5edff, size: .064, map: diffuse, opacity: .83, transparent: true, depthWrite: false,
  }));
  flakes.frustumCulled = false;
  scene.add(flakes);
  return (time, dt) => {
    for (let i = 0; i < count; i++) {
      points[i * 3] += Math.sin(time * .8 + i) * .12 * dt - .13 * dt;
      points[i * 3 + 1] -= speed[i] * dt;
      if (points[i * 3] < -7.5) points[i * 3] += 15;
      if (points[i * 3 + 1] < .04) points[i * 3 + 1] += 7;
    }
    geo.attributes.position.needsUpdate = true;
  };
}

const toSrgb = Array.from({length: 256}, (_, i) => {
  const v = i / 255;
  return Math.round(255 * (v <= .0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - .055));
});

export function createBooth(container) {
  const renderer = new T.WebGLRenderer({antialias: true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.35));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFSoftShadowMap;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.setClearColor(0x243f56);
  container.append(renderer.domElement);

  const scene = new T.Scene();
  scene.fog = new T.FogExp2(0x263f52, .049);
  const camera = new T.PerspectiveCamera(32, 1.5, .1, 70);
  const diffuse = glowTexture();
  scene.add(new T.HemisphereLight('#c6defa', '#ac7563', 1.3));
  const fill = place(new T.DirectionalLight(), -5, 4, -2);
  scene.add(fill);
  const key = place(new T.DirectionalLight(), -3.5, 7, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, {left: -7, right: 7, top: 6, bottom: -6, near: .5, far: 22});
  key.shadow.normalBias = .026;
  key.shadow.bias = -.00013;
  scene.add(key);
  const lanternLight = place(new T.PointLight('#ffbb78', 10, 7, 2), 2.35, 2.4, .05);
  scene.add(lanternLight);

  landscape(scene, diffuse);
  asset(scene, 'backdrop', g => {
    g.position.z = 1.75;
    backdrop(g);
  }, 0, -1.75);
  boothSign(scene);
  asset(scene, 'tree', tree, -2.62, .13, .12);
  asset(scene, 'camera', makeCamera, 3.10, .42, .09).slot.rotation.y = -.58;
  const marker = cylinder(scene, surface('#e7c28b', .54), familyMark.x, .161, familyMark.z, .31, .008);
  marker.scale.z *= .81;
  marker.visible = false;
  const prints = printWall(scene);
  const props = {
    gift: asset(scene, 'gift', gift, -.90, .51, .13).slot,
    snowman: asset(scene, 'snowman', snowman, 1.08, .38, .13).slot,
    lantern: asset(scene, 'lantern', lantern, 1.35, .48, .13).slot,
  };
  const visitors = {
    pip: asset(scene, 'pip', person, 0, 0, .15),
    mira: asset(scene, 'mira', person, -.90, 0, .15),
    noel: asset(scene, 'noel', person, .73, 0, .15),
    tess: asset(scene, 'tess', person, .55, 0, .15),
    dad: asset(scene, 'dad', person, -.61, .02, .15),
  };
  const marks = Object.fromEntries(Object.entries(visitors).map(([id, {slot}]) => [id, {x:slot.position.x,z:slot.position.z}]));
  const player = group(scene, walkOrigin.x, .15, walkOrigin.z);
  const playerParts = person(player, 'player');
  const glowSprites = fairyLights(scene, diffuse);
  const tickSnow = snow(scene, diffuse);
  const footprints = footprintTrail(scene);
  const burst = snowBurst(scene, diffuse);
  const selection = {
    visitor: null, prop: 'none', light: 'amber', pan: 0, zoom: 40,
    keeper: null, moving: 0, timer: false, pose: 0, preview: true, entrance: 1, entranceSide: 1,
    reaction: 0, reactionAt: -10, glow: false,
  };
  let x = .26, lens = 1, last = 0, shadowAt = -1, guestStep = -1;
  let previousGuest;
  const raycaster = new T.Raycaster(), plane = new T.Plane(new T.Vector3(0,1,0), -.02);

  function resize() {
    const {width, height} = container.getBoundingClientRect();
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.fov = 32 * Math.max(1, 1.58 / camera.aspect);
    camera.updateProjectionMatrix();
  }
  new ResizeObserver(resize).observe(container);
  resize();

  function sync(time, snap = false) {
    const {visitor, prop, light, pan, zoom, keeper, moving, timer, pose, preview, entrance, entranceSide, reaction, reactionAt} = selection;
    const [keyColor, keyIntensity, fillColor, fillIntensity] = styles[light];
    key.color.setHex(selection.glow ? 0xffd3a2 : keyColor);
    key.intensity = keyIntensity + (selection.glow ? .80 : 0);
    fill.color.setHex(fillColor);
    fill.intensity = fillIntensity;
    for (const id of Object.keys(visitors)) visitors[id].slot.visible = id === visitor || (preview && id === 'pip');
    for (const id of Object.keys(props)) props[id].visible = id === prop || (preview && id === 'gift');
    lanternLight.intensity = selection.glow ? 17 : 10;
    player.visible = visitor === 'dad' && keeper !== null;
    marker.visible = timer;
    if (keeper) {
      player.position.set(keeper.x, .15 + moving * Math.abs(Math.sin(time * 15)) * .094, keeper.z);
      player.rotation.y = moving ? -.28 : -.075;
      playerParts.head.rotation.z = selection.glow ? .12 : Math.sin(time * 1.45) * .025;
      playerParts.boots.forEach((boot, i) => boot.rotation.x = Math.sin(time * 16 + i * Math.PI) * .61 * moving);
      playerParts.mouth.scale.y = selection.glow ? .047 : .021;
      playerParts.teeth.visible = selection.glow;
    }
    const appearing = visitors[visitor ?? 'pip'];
    if (appearing) {
      const {slot, parts} = appearing;
      const walking = entrance < 1;
      const gait = 1 - T.MathUtils.smoothstep(entrance, .89, 1);
      const path = T.MathUtils.smoothstep(entrance, 0, 1);
      const mark = marks[visitor ?? 'pip'];
      slot.position.x = T.MathUtils.lerp(entranceSide * 4.72, mark.x, path);
      slot.position.z = T.MathUtils.lerp(2.26, mark.z, path);
      const age = Math.max(0, time - reactionAt);
      const reacting = age < 1.3 ? (1 - age / 1.3) : 0;
      const cheer = Math.max(0, reaction) * reacting;
      const pout = Math.max(0, -reaction) * reacting;
      slot.rotation.y = walking ? -entranceSide * 1.11 * gait : Math.sin(time * 1.8) * .08;
      slot.rotation.z = cheer * .11 * Math.sin(age * 21) - pout * .08;
      slot.position.y = .15 + Math.sin(time * 2.1) * .021 + Math.abs(Math.sin(time * 16)) * .092 * gait + cheer * .21 * Math.abs(Math.sin(age * 10));
      parts.head.rotation.z = Math.sin(time * 2.05) * .072 - pout * .23;
      parts.mouth.scale.y = .019 + (pout ? 0 : Math.max(pose, cheer) * .026);
      parts.mouth.position.y = -.146 - pout * .028;
      parts.teeth.visible = !pout && (pose > .66 || cheer > .3);
      const blinkPhase = (time + (visitor?.length ?? 0) * .41) % 3.25;
      const blink = snap ? 1 : Math.max(.08, Math.min(1, Math.abs(blinkPhase - .12) / .12));
      parts.eyes.forEach(eye => { eye.scale.y = blink; });
      parts.arms.forEach((arm, i) => {
        const sign = i ? 1 : -1;
        arm.rotation.x = Math.sin(time * 16 + i * Math.PI) * .52 * gait;
        arm.rotation.z = sign * (.22 + cheer * 2.06);
      });
      parts.boots.forEach((boot, i) => boot.rotation.x = Math.sin(time * 16 + i * Math.PI) * .64 * gait);
      if (previousGuest !== visitor || !walking) guestStep = -1;
      previousGuest = visitor;
      const footstep = Math.floor(entrance * 10);
      if (walking && footstep !== guestStep && !snap) {
        footprints.add(slot.position.x, slot.position.z, -entranceSide, footstep % 2 ? 1 : -1);
        guestStep = footstep;
      }
    }
    const interpolate = snap ? 1 : .18;
    x = T.MathUtils.lerp(x, timer ? .32 : pan * .024 + (preview ? .43 : 0), interpolate);
    lens = T.MathUtils.lerp(lens, timer ? .85 : .76 + zoom * .0078, interpolate);
    camera.position.set(x + .03, 2.18, 8.5);
    camera.lookAt(x, 1.68, -.16);
    camera.zoom = lens;
    camera.updateProjectionMatrix();
  }

  renderer.setAnimationLoop(ms => {
    const time = ms / 1000, delta = last ? Math.min(time - last, .07) : .016;
    last = time;
    sync(time);
    glowSprites.forEach(([sprite, phase]) => { sprite.material.opacity = .55 + Math.sin(time * 1.5 + phase) * .13; });
    tickSnow(time, delta);
    burst.tick(time);
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = time - shadowAt >= 1 / 30;
    if (renderer.shadowMap.needsUpdate) shadowAt = time;
    renderer.render(scene, camera);
  });

  function capture() {
    sync(last, true);
    const width = 760, height = Math.round(width / camera.aspect);
    const target = new T.WebGLRenderTarget(width, height, {samples: 2});
    const pixels = new Uint8Array(width * height * 4);
    renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    renderer.readRenderTargetPixels(target, 0, 0, width, height, pixels);
    renderer.setRenderTarget(null);
    target.dispose();
    const canvas = document.createElement('canvas');
    canvas.width = width; canvas.height = height;
    const ctx = canvas.getContext('2d');
    const image = ctx.createImageData(width, height);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const from = ((height - y - 1) * width + x) * 4, to = (y * width + x) * 4;
        image.data[to] = toSrgb[pixels[from]];
        image.data[to + 1] = toSrgb[pixels[from + 1]];
        image.data[to + 2] = toSrgb[pixels[from + 2]];
        image.data[to + 3] = 255;
      }
    }
    ctx.putImageData(image, 0, 0);
    return canvas;
  }

  function setPrint(index, canvas) {
    const frame = prints[index];
    const old = frame.getObjectByName('photo');
    if (old) {
      old.material.map.dispose();
      old.material.dispose();
      old.geometry.dispose();
      frame.remove(old);
    }
    if (canvas) paintedPanel(frame, canvas, 0, .029, .026, .31, .186).name = 'photo';
  }

  function project(x, y, z) {
    const p = new T.Vector3(x, y, z).project(camera);
    return {x: (p.x + 1) / 2, y: (1 - p.y) / 2};
  }

  function groundAt(clientX, clientY) {
    const r = container.getBoundingClientRect();
    raycaster.setFromCamera(new T.Vector2((clientX - r.left) * 2 / r.width - 1, 1 - (clientY - r.top) * 2 / r.height), camera);
    return raycaster.ray.intersectPlane(plane, new T.Vector3());
  }

  function guestScreen() {
    const slot = visitors[selection.visitor]?.slot;
    if (slot) return project(slot.position.x, 2.38, slot.position.z);
  }

  return {
    selection, capture, setPrint, project, groundAt, guestScreen,
    footprint: (x, z, turn, side) => footprints.add(x, z, turn, side),
    clearFootprints: () => footprints.clear(),
    familyBurst: () => burst.start(last),
  };
}
