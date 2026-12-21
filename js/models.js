import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { installedModels } from '../assets/models/manifest.js';

export const models = {
  camera: ['Vintage camera on tripod', 1.37, '#443936'],
  backdrop: ['Photo booth backdrop', 3.8, '#705440'],
  tree: ['Christmas tree', 3.05, '#2c6b5b'],
  dad: ['Dad in a winter coat', 2.35, '#8c493f'],
  pip: ['Pip in a knit hat', 2.16, '#a64954'],
  mira: ['Mira in winter clothes', 2.28, '#416a79'],
  noel: ['Noel in a winter scarf', 2.22, '#677c52'],
  tess: ['Tess in a purple winter coat', 2.14, '#867192'],
  gift: ['Red ribbon gift', .66, '#b84150'],
  snowman: ['Little snowman', .84, '#cad9e2'],
  lantern: ['Brass lantern', .66, '#b48a4d'],
};

const loader = new GLTFLoader();
const gradient = new THREE.DataTexture(new Uint8Array([66, 145, 224, 255]), 4, 1, THREE.RedFormat);
gradient.needsUpdate = true;
gradient.generateMipmaps = false;
gradient.minFilter = gradient.magFilter = THREE.NearestFilter;

export function replaceWithModel(id, slot, fallback) {
  const entry = installedModels[id];
  if (!entry) return;
  const url = new URL(`../assets/models/${id}.glb`, import.meta.url);
  loader.load(url.href, ({scene}) => {
    const [, height, tone] = models[id];
    const bounds = new THREE.Box3().setFromObject(scene);
    const center = bounds.getCenter(new THREE.Vector3());
    const size = bounds.getSize(new THREE.Vector3());
    if (size.y < .001 || !Number.isFinite(size.y)) return;
    const scale = entry.scale ?? height / size.y;
    const pivot = new THREE.Group();
    pivot.scale.setScalar(scale);
    pivot.rotation.y = (entry.turn ?? 0) * Math.PI / 180;
    scene.position.sub(new THREE.Vector3(center.x, bounds.min.y, center.z));
    scene.traverse(node => {
      if (!node.isMesh) return;
      node.castShadow = node.receiveShadow = true;
      node.material = new THREE.MeshToonMaterial({color: tone, gradientMap: gradient});
    });
    pivot.add(scene);
    fallback.visible = false;
    slot.add(pivot);
  }, undefined, () => {});
}

export function populateCredits(list, note) {
  let linked = 0;
  for (const [id, [label]] of Object.entries(models)) {
    const li = document.createElement('li');
    const url = installedModels[id]?.url;
    if (url) {
      const link = document.createElement('a');
      link.href = url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = label;
      li.append(link);
      linked++;
    } else {
      li.textContent = `${label} · pending`;
    }
    list.append(li);
  }
  if (linked) note.textContent = 'Meshy models are licensed under CC BY 4.0. Materials and presentation were adapted for this game; pending models use procedural stand-ins.';
}
