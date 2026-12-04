import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';

const MODEL_PATHS = {
  jaw: '../public/models/jaw/jaw.glb',
  molar: '../public/models/molar/molar.obj',
  airotor: '../public/models/tools/Airotor.obj',
};

const STAGES = [
  {
    id: 'examination',
    name: 'Examination',
    instrument: 'mirror',
    instruction: 'Required instrument: Mouth mirror. Select the mouth mirror, then click the cavity area to examine the decay.',
    actionLabel: 'Complete Examination',
  },
  {
    id: 'isolation',
    name: 'Isolation',
    instrument: 'rubber-dam',
    instruction: 'Required instrument: Rubber dam. Select the rubber dam, then click the tooth/cavity area to place isolation.',
    actionLabel: 'Complete Isolation',
  },
  {
    id: 'decay-removal',
    name: 'Decay Removal',
    instrument: 'airotor',
    instruction: 'Required instrument: Airotor. Select the airotor, then click the cavity repeatedly to remove decay gradually.',
    actionLabel: 'Complete Decay Removal',
  },
  {
    id: 'cavity-cleaning',
    name: 'Cavity Cleaning',
    instrument: 'excavator',
    instruction: 'Required instrument: Spoon excavator. Select the spoon excavator, then click the cavity to remove remaining debris.',
    actionLabel: 'Complete Cleaning',
  },
  {
    id: 'filling',
    name: 'Composite Filling',
    instrument: 'composite',
    instruction: 'Required instrument: Composite placement tool. Select the composite tool, then click the cavity repeatedly to place filling.',
    actionLabel: 'Complete Filling',
  },
  {
    id: 'curing',
    name: 'Curing',
    instrument: 'curing-light',
    instruction: 'Required instrument: LED curing light. Select the curing light, then click the filled cavity to cure the composite.',
    actionLabel: 'Complete Curing',
  },
  {
    id: 'finishing',
    name: 'Finishing',
    instrument: 'finishing',
    instruction: 'Required instrument: Finishing/polishing tool. Select the finishing tool, then click the restoration to polish it.',
    actionLabel: 'Finish Restoration',
  },
];

const DECAY_STAGE_INDEX = STAGES.findIndex((stage) => stage.id === 'decay-removal');
const DRILL_PASSES_REQUIRED = 5;

const INSTRUMENTS = [
  {
    id: 'mirror',
    name: 'Mouth Mirror',
    icon: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="18" cy="16" r="9"/><circle cx="18" cy="16" r="5.5" stroke-opacity=".45"/><path d="M24.5 22.5 38 36"/><path d="M35 33l3 3"/></svg>`,
  },
  {
    id: 'rubber-dam',
    name: 'Rubber Dam',
    icon: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="8" y="8" width="32" height="32" rx="4"/><circle cx="24" cy="24" r="5"/><path d="M24 8v11M24 29v11M8 24h11M29 24h11" stroke-opacity=".45"/></svg>`,
  },
  {
    id: 'airotor',
    name: 'Airotor',
    icon: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M8 30c4-8 11-12 20-12h8"/><path d="M28 14l8 4-8 4z"/><path d="M36 18h4"/><path d="M14 27l-4 8"/><circle cx="10" cy="37" r="2"/></svg>`,
  },
  {
    id: 'excavator',
    name: 'Spoon Excavator',
    icon: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 36c8-2 14-7 20-16"/><path d="M30 20c2-3 4-5 7-7"/><ellipse cx="36.5" cy="11.5" rx="3.5" ry="2.2" transform="rotate(-35 36.5 11.5)"/><path d="M12 38l-2 2"/></svg>`,
  },
  {
    id: 'composite',
    name: 'Composite Tool',
    icon: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 36l18-18"/><path d="M30 18l4-4 4 4-4 4z"/><path d="M10 38l4-4"/><path d="M33 21l4 4" stroke-opacity=".5"/><rect x="8" y="34" width="6" height="4" rx="1.2" stroke-opacity=".6"/></svg>`,
  },
  {
    id: 'curing-light',
    name: 'LED Curing Light',
    icon: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 10h10v8l6 4v8H16z"/><path d="M22 30v8"/><path d="M18 38h8"/><path d="M32 18l5-2M32 22h5M32 26l5 2" stroke-opacity=".7"/></svg>`,
  },
  {
    id: 'finishing',
    name: 'Finishing/Polishing Tool',
    icon: `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 34l14-14"/><path d="M28 20l4-4"/><circle cx="34" cy="14" r="4"/><path d="M31 17l-2 2M37 11l2-2M30 12l-2-1M38 16l2 1" stroke-opacity=".55"/><path d="M10 38l4-4"/></svg>`,
  },
];

// DOM
const viewport = document.getElementById('viewport');
const loadingOverlay = document.getElementById('loadingOverlay');
const loadingText = document.getElementById('loadingText');
const statusText = document.getElementById('statusText');
const statusDot = document.getElementById('statusDot');
const jawHint = document.getElementById('jawHint');
const toothLabel = document.getElementById('toothLabel');
const startTreatmentBtn = document.getElementById('startTreatmentBtn');
const transitionOverlay = document.getElementById('transitionOverlay');
const modeHint = document.getElementById('modeHint');
const stageBadge = document.getElementById('stageBadge');
const stageProgressFill = document.getElementById('stageProgressFill');
const stageName = document.getElementById('stageName');
const stageInstruction = document.getElementById('stageInstruction');
const instrumentTray = document.getElementById('instrumentTray');
const selectedInstrumentText = document.getElementById('selectedInstrumentText');
const actionDescription = document.getElementById('actionDescription');
const sliderContainer = document.getElementById('sliderContainer');
const actionSlider = document.getElementById('actionSlider');
const sliderLabel = document.getElementById('sliderLabel');
const sliderValue = document.getElementById('sliderValue');
const actionBtn = document.getElementById('actionBtn');
const resetViewBtn = document.getElementById('resetViewBtn');
const feedbackBox = document.getElementById('feedbackBox');
const feedbackText = document.getElementById('feedbackText');
const correctCountEl = document.getElementById('correctCount');
const mistakeCountEl = document.getElementById('mistakeCount');
const progressCountEl = document.getElementById('progressCount');
const completionOverlay = document.getElementById('completionOverlay');
const resultProgress = document.getElementById('resultProgress');
const resultScore = document.getElementById('resultScore');
const resultCorrect = document.getElementById('resultCorrect');
const resultMistakes = document.getElementById('resultMistakes');
const restartBtn = document.getElementById('restartBtn');
const reviewBtn = document.getElementById('reviewBtn');
const drillProgress = document.getElementById('drillProgress');
const drillProgressFill = document.getElementById('drillProgressFill');
const drillStatus = document.getElementById('drillStatus');
const startDrillingBtn = document.getElementById('startDrillingBtn');
const drillBtn = document.getElementById('drillBtn');
const resetDrillingBtn = document.getElementById('resetDrillingBtn');

// Three state
let scene, camera, renderer, controls;
let jawObject = null;
let overviewMolar = null;
let overviewAirotor = null;
let targetMarker = null;
let treatmentGroup = null;
let treatmentMolar = null;
let treatmentAirotor = null;
let cavityGroup = null;
let cavityParts = [];
let preparedCavity = null;
let fillingGroup = null;
let fillingParts = [];
let curingLightMesh = null;
let curingLightCone = null;
let activeToolGroup = null;
let drillBur = null;
let preparedCavityRim = null;

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
const clock = new THREE.Clock();

const defaultView = {
  position: new THREE.Vector3(0, 2.2, 6.5),
  target: new THREE.Vector3(0, 0.4, 0),
};

const sim = {
  mode: 'overview', // overview | treatment | complete
  stageIndex: 0,
  selectedInstrument: null,
  correctSelections: 0,
  mistakes: 0,
  stageCompleted: Array(STAGES.length).fill(false),
  stageInteractionDone: Array(STAGES.length).fill(false),
  stageCorrectCredited: Array(STAGES.length).fill(false),
  decayRemovalProgress: 0,
  fillingProgress: 0,
  curingDone: false,
  cleaningDone: false,
  isolationDone: false,
  examinationDone: false,
  finishingDone: false,
  jawSelected: false,
  toolAnim: null,
  drill: {
    engaged: false,   // airotor has reached the cavity
    count: 0,         // successful drill passes (0..5)
    rotating: false,  // bur rotation / vibration while drilling
    completed: false,
  },
  drillAnim: null,
  drillPulse: 0,
};

const toolMeshes = {};
let rubberDamMesh = null;

init();

function init() {
  try {
    setupScene();
    setupLights();
    setupGround();
    buildInstrumentTray();
    bindEvents();
    loadModels();
    updateUI();
    animate();
  } catch (error) {
    console.error('Simulator initialization failed:', error);
    showFatalError('Failed to initialize the 3D simulator. Please check console for details.');
  }
}

function setupScene() {
  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeef4f8);
  scene.fog = new THREE.Fog(0xeef4f8, 12, 30);

  const width = viewport.clientWidth || 800;
  const height = viewport.clientHeight || 500;
  camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
  camera.position.copy(defaultView.position);

  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  viewport.appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.06;
  controls.target.copy(defaultView.target);
  controls.minDistance = 1.2;
  controls.maxDistance = 20;
  controls.maxPolarAngle = Math.PI * 0.92;
  controls.update();
}

function setupLights() {
  scene.add(new THREE.HemisphereLight(0xffffff, 0xcfdce6, 1.15));

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.35);
  keyLight.position.set(5, 8, 6);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 35;
  keyLight.shadow.camera.left = -8;
  keyLight.shadow.camera.right = 8;
  keyLight.shadow.camera.top = 8;
  keyLight.shadow.camera.bottom = -8;
  scene.add(keyLight);

  const fill = new THREE.DirectionalLight(0xe8f4ff, 0.65);
  fill.position.set(-6, 4, -4);
  scene.add(fill);

  const rim = new THREE.DirectionalLight(0xffffff, 0.45);
  rim.position.set(-2, 5, -8);
  scene.add(rim);
}

function setupGround() {
  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(14, 64),
    new THREE.MeshStandardMaterial({ color: 0xf7fbfe, roughness: 0.95, metalness: 0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -2.2;
  ground.receiveShadow = true;
  scene.add(ground);

  const grid = new THREE.GridHelper(20, 20, 0xc9dce8, 0xdce8f0);
  grid.position.y = -2.19;
  grid.material.opacity = 0.45;
  grid.material.transparent = true;
  scene.add(grid);
}

function buildInstrumentTray() {
  instrumentTray.innerHTML = '';
  INSTRUMENTS.forEach((inst) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'instrument-btn';
    btn.dataset.instrument = inst.id;
    btn.setAttribute('role', 'radio');
    btn.setAttribute('aria-checked', 'false');
    btn.innerHTML = `
      <span class="instrument-icon" aria-hidden="true">${inst.icon}</span>
      <span class="instrument-name">${inst.name}</span>
    `;
    btn.addEventListener('click', () => onInstrumentSelect(inst.id));
    instrumentTray.appendChild(btn);
  });
}

function bindEvents() {
  window.addEventListener('resize', onResize);
  resetViewBtn.addEventListener('click', resetView);
  actionBtn.addEventListener('click', onActionButton);
  actionSlider.addEventListener('input', onSliderInput);
  startDrillingBtn.addEventListener('click', onStartDrilling);
  drillBtn.addEventListener('click', onDrillPass);
  resetDrillingBtn.addEventListener('click', () => resetDrilling(true));
  restartBtn.addEventListener('click', restartSimulation);
  reviewBtn.addEventListener('click', () => {
    completionOverlay.classList.add('hidden');
    setFeedback('Review mode: inspect the restored molar. Use Restart to run the procedure again.', 'info');
  });
  startTreatmentBtn.addEventListener('click', () => {
    if (sim.jawSelected) {
      setFeedback('Treatment already started. Use Reset View or continue the procedure.', 'info');
      return;
    }
    if (!jawObject) {
      setFeedback('Jaw model is still loading. Please wait a moment.', 'info');
      return;
    }
    selectJawMolar();
  });
  renderer.domElement.addEventListener('pointerdown', onPointerDown);
}

function loadModels() {
  const gltfLoader = new GLTFLoader();
  const objLoader = new OBJLoader();
  const tasks = [loadJaw(gltfLoader), loadMolar(objLoader), loadAirotor(objLoader)];

  Promise.allSettled(tasks).then((results) => {
    const loadedCount = results.filter((r) => r.status === 'fulfilled').length;
    const failedCount = results.filter((r) => r.status === 'rejected').length;
    loadingOverlay.classList.add('hidden');

    if (loadedCount === 0) {
      showFatalError('Unable to load any 3D models. Ensure the simulator is served from the project so ../public/models paths resolve.');
      return;
    }

    if (jawObject) {
      createTargetMarker();
      jawHint.classList.remove('hidden');
    }

    if (overviewMolar) {
      buildTreatmentScene();
    }

    if (failedCount > 0) {
      statusDot.classList.add('error');
      statusText.textContent = `Loaded ${loadedCount}/3 models`;
      setFeedback('Some models failed to load. The demo may be limited; check console for details.', 'error');
    } else {
      statusDot.classList.add('ready');
      statusText.textContent = 'Ready - select molar';
      setFeedback('Jaw loaded. Click the highlighted molar to begin the restoration procedure.', 'info');
    }
    updateUI();
  });
}

function loadJaw(loader) {
  loadingText.textContent = 'Loading jaw model...';
  return new Promise((resolve, reject) => {
    loader.load(MODEL_PATHS.jaw, (gltf) => {
      const object = gltf.scene || gltf.scenes?.[0];
      if (!object) { reject(new Error('Jaw GLB contained no scene')); return; }
      object.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          applyMaterialDefaults(child, { color: 0xf2efe8, roughness: 0.55, metalness: 0.02 });
        }
      });
      centerAndScale(object, 4.2);
      object.position.y += 0.2;
      scene.add(object);
      jawObject = object;
      frameObject(object);
      resolve(object);
    }, undefined, (err) => { console.error('Jaw load failed', err); reject(err); });
  });
}

function loadMolar(loader) {
  return new Promise((resolve, reject) => {
    loader.load(MODEL_PATHS.molar, (object) => {
      object.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          applyMaterialDefaults(child, { color: 0xf5f1ea, roughness: 0.45, metalness: 0.03 });
        }
      });
      centerAndScale(object, 1.1);
      object.position.set(2.8, -0.7, 0.8);
      object.rotation.set(-0.15, 0.6, 0.08);
      object.visible = false; // hidden in overview; used for treatment clone source
      scene.add(object);
      overviewMolar = object;
      resolve(object);
    }, undefined, (err) => { console.error('Molar load failed', err); reject(err); });
  });
}

function loadAirotor(loader) {
  return new Promise((resolve, reject) => {
    loader.load(MODEL_PATHS.airotor, (object) => {
      object.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          const name = (child.name || '').toLowerCase();
          const isTip = name.includes('tip') || name.includes('head') || name.includes('bur');
          applyMaterialDefaults(child, {
            color: isTip ? 0xd7dde2 : 0xa8b4be,
            roughness: isTip ? 0.25 : 0.35,
            metalness: isTip ? 0.7 : 0.55,
          });
        }
      });
      centerAndScale(object, 2.4);
      object.position.set(-3.0, -0.4, 0.8);
      object.rotation.set(0.35, 0.9, -0.35);
      object.visible = false; // shown in treatment as needed
      scene.add(object);
      overviewAirotor = object;
      resolve(object);
    }, undefined, (err) => { console.error('Airotor load failed', err); reject(err); });
  });
}
 
function applyMaterialDefaults(mesh, defaults) {
  const ensureMaterial = (mat) => {
    if (!mat) return new THREE.MeshStandardMaterial({ ...defaults });
    if (mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial) {
      if (mat.roughness == null) mat.roughness = defaults.roughness;
      if (mat.metalness == null) mat.metalness = defaults.metalness;
      mat.needsUpdate = true;
      return mat;
    }
    const converted = new THREE.MeshStandardMaterial({
      color: mat.color ? mat.color.clone() : new THREE.Color(defaults.color),
      map: mat.map || null,
      normalMap: mat.normalMap || null,
      roughness: defaults.roughness,
      metalness: defaults.metalness,
    });
    if (mat.map) converted.map.colorSpace = THREE.SRGBColorSpace;
    return converted;
  };
  if (Array.isArray(mesh.material)) mesh.material = mesh.material.map(ensureMaterial);
  else mesh.material = ensureMaterial(mesh.material);
}

function centerAndScale(object, targetSize) {
  const box = new THREE.Box3().setFromObject(object);
  if (box.isEmpty()) return;
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  object.position.sub(center);
  const maxDim = Math.max(size.x, size.y, size.z, 0.0001);
  object.scale.setScalar(targetSize / maxDim);
  const scaledBox = new THREE.Box3().setFromObject(object);
  const scaledCenter = new THREE.Vector3();
  scaledBox.getCenter(scaledCenter);
  object.position.sub(scaledCenter);
}

function frameObject(object) {
  const box = new THREE.Box3().setFromObject(object);
  if (box.isEmpty()) return;
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const maxDim = Math.max(size.x, size.y, size.z);
  const fov = THREE.MathUtils.degToRad(camera.fov);
  let distance = (maxDim / 2) / Math.tan(fov / 2);
  distance *= 1.8;
  const dir = new THREE.Vector3(0.35, 0.35, 1).normalize();
  defaultView.position.copy(center.clone().add(dir.multiplyScalar(distance)));
  defaultView.target.copy(center);
  camera.position.copy(defaultView.position);
  controls.target.copy(defaultView.target);
  controls.update();
}

function resetView() {
  if (sim.mode === 'overview') {
    camera.position.copy(defaultView.position);
    controls.target.copy(defaultView.target);
  } else {
    frameTreatmentView(false);
  }
  controls.update();
}

function createTargetMarker() {
  if (!jawObject) return;
  const box = new THREE.Box3().setFromObject(jawObject);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  // Try to place marker on an actual tooth surface by raycasting down onto jaw.
  const probe = new THREE.Vector3(center.x + size.x * 0.22, box.max.y + size.y * 0.8, center.z - size.z * 0.05);
  const ray = new THREE.Raycaster(probe, new THREE.Vector3(0, -1, 0));
  const jawMeshes = [];
  jawObject.traverse((c) => { if (c.isMesh) jawMeshes.push(c); });
  const hits = ray.intersectObjects(jawMeshes, true);
  const hitPoint = hits.length ? hits[0].point.clone() : new THREE.Vector3(center.x + size.x * 0.22, box.max.y - size.y * 0.15, center.z - size.z * 0.05);

  targetMarker = new THREE.Group();
  targetMarker.name = 'targetMolarMarker';
  targetMarker.userData.anchorPoint = hitPoint.clone();

  const ringMat = new THREE.MeshBasicMaterial({ color: 0x00d4ff, transparent: true, opacity: 0.95, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.34, 0.045, 20, 64), ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.userData.clickableTarget = true;
  targetMarker.add(ring);

  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.46, 0.02, 16, 64),
    new THREE.MeshBasicMaterial({ color: 0x7feaff, transparent: true, opacity: 0.7, side: THREE.DoubleSide })
  );
  outerRing.rotation.x = Math.PI / 2;
  outerRing.userData.clickableTarget = true;
  targetMarker.add(outerRing);

  const glow = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 40),
    new THREE.MeshBasicMaterial({ color: 0x00bfff, transparent: true, opacity: 0.18, side: THREE.DoubleSide })
  );
  glow.rotation.x = -Math.PI / 2;
  glow.position.y = -0.01;
  glow.userData.clickableTarget = true;
  targetMarker.add(glow);

  const column = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.015, 0.9, 12),
    new THREE.MeshBasicMaterial({ color: 0x87e6ff, transparent: true, opacity: 0.7 })
  );
  column.position.y = 0.45;
  column.userData.clickableTarget = true;
  targetMarker.add(column);

  const beacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.06, 16, 16),
    new THREE.MeshBasicMaterial({ color: 0xffffff })
  );
  beacon.position.y = 0.92;
  beacon.userData.clickableTarget = true;
  targetMarker.add(beacon);

  const hit = new THREE.Mesh(
    new THREE.SphereGeometry(0.52, 18, 18),
    new THREE.MeshBasicMaterial({ visible: false })
  );
  hit.userData.clickableTarget = true;
  targetMarker.add(hit);

  // Slightly above the tooth surface so it sits visibly over it.
  targetMarker.position.set(hitPoint.x, hitPoint.y + 0.06, hitPoint.z);
  scene.add(targetMarker);
}

function onPointerDown(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);

  // Overview: select target molar
  if (sim.mode === 'overview' && !sim.jawSelected) {
    if (targetMarker) {
      const markerHits = raycaster.intersectObjects(targetMarker.children, true);
      if (markerHits.length > 0) { selectJawMolar(); return; }
    }
    if (jawObject && targetMarker) {
      const jawMeshes = [];
      jawObject.traverse((c) => { if (c.isMesh) jawMeshes.push(c); });
      const jawHits = raycaster.intersectObjects(jawMeshes, true);
      if (jawHits.length > 0) {
        const targetPos = targetMarker.position.clone();
        if (jawHits[0].point.distanceTo(targetPos) < 0.95) { selectJawMolar(); }
      }
    }
    return;
  }

  // Treatment: clicking cavity/molar triggers stage interaction
  if ((sim.mode === 'treatment' || sim.mode === 'complete') && treatmentMolar) {
    if (completionOverlay && !completionOverlay.classList.contains('hidden')) return;
    const targets = [];
    treatmentMolar.traverse((c) => { if (c.isMesh) targets.push(c); });
    const hits = raycaster.intersectObjects(targets, true);
    if (hits.length > 0) {
      handleCavityInteraction(hits[0].point.clone());
    }
  }
}

function getCavityTargetPoint() {
  return getMolarTopCenter();
}

function getActiveToolMesh() {
  if (!sim.selectedInstrument) return null;
  return toolMeshes[sim.selectedInstrument] || null;
}

function animateToolApproach(onDone) {
  const tool = getActiveToolMesh();
  if (!tool) { if (onDone) onDone(); return; }
  const target = getCavityTargetPoint();
  const basePos = tool.userData.basePos ? tool.userData.basePos.clone() : tool.position.clone();
  const baseRot = tool.userData.baseRot ? tool.userData.baseRot.clone() : tool.rotation.clone();

  // Compute approach position: near cavity, slightly above
  const approach = target.clone();
  approach.y += 0.35;
  approach.x += 0.25;
  approach.z += 0.25;

  // Specific tweaks
  if (sim.selectedInstrument === 'airotor') { approach.set(target.x + 0.35, target.y + 0.45, target.z + 0.35); }
  if (sim.selectedInstrument === 'curing-light') { approach.set(target.x + 0.5, target.y + 0.55, target.z + 0.2); }
  if (sim.selectedInstrument === 'mirror') { approach.set(target.x - 0.35, target.y + 0.45, target.z + 0.3); }

  sim.toolAnim = { tool, basePos, baseRot, approach, start: performance.now(), duration: 450, phase: 'in', onDone };
}

// ---------------------------------------------------------------------------
// Decay removal drill interaction (5 controlled passes with the real airotor)
// ---------------------------------------------------------------------------

function setDrillStatus(message, type) {
  if (!drillStatus) return;
  drillStatus.textContent = message;
  drillStatus.classList.remove('success', 'error');
  if (type) drillStatus.classList.add(type);
}

function updateDrillUI() {
  const active = sim.jawSelected && sim.mode === 'treatment';
  const count = sim.drill.count;
  if (drillProgress) drillProgress.textContent = `${count}/${DRILL_PASSES_REQUIRED}`;
  if (drillProgressFill) drillProgressFill.style.width = `${(count / DRILL_PASSES_REQUIRED) * 100}%`;

  if (startDrillingBtn) {
    startDrillingBtn.disabled = !active || sim.drill.engaged || sim.drill.completed;
    startDrillingBtn.textContent = sim.drill.engaged && !sim.drill.completed ? 'Drill Positioned' : 'Start Drilling';
  }
  if (drillBtn) {
    drillBtn.disabled = !active || !sim.drill.engaged || sim.drill.completed ||
      count >= DRILL_PASSES_REQUIRED || !!sim.drillAnim;
    drillBtn.textContent = sim.drill.completed ? 'Drill Complete' : 'Drill';
  }
  if (resetDrillingBtn) {
    resetDrillingBtn.disabled = !active ||
      (count === 0 && !sim.drill.engaged && !sim.drill.completed);
  }
}

// Make the decay-removal stage reachable directly, without touching the logic
// of the other stages. Earlier stages are only skipped if they were not done.
function ensureDecayRemovalStage() {
  if (DECAY_STAGE_INDEX < 0 || sim.stageIndex === DECAY_STAGE_INDEX) return;
  if (sim.stageIndex < DECAY_STAGE_INDEX) {
    for (let i = sim.stageIndex; i < DECAY_STAGE_INDEX; i += 1) {
      sim.stageCompleted[i] = true;
      sim.stageInteractionDone[i] = true;
    }
  }
  sim.stageIndex = DECAY_STAGE_INDEX;
  updateUI();
}

function onStartDrilling() {
  if (!sim.jawSelected || sim.mode !== 'treatment') {
    setFeedback('Select the highlighted molar first to open the treatment view.', 'info');
    return;
  }
  if (sim.drill.completed) {
    setFeedback('Decay removal is already complete. Use Reset Drilling to repeat it.', 'info');
    return;
  }
  if (sim.drill.engaged || sim.drillAnim) {
    setFeedback('The airotor is already at the cavity. Click "Drill" to remove decay.', 'info');
    return;
  }

  ensureDecayRemovalStage();
  if (sim.selectedInstrument !== 'airotor') {
    onInstrumentSelect('airotor'); // uses existing instrument scoring logic
  }
  if (!treatmentAirotor || !treatmentAirotor.userData.contactPos) {
    setFeedback('The airotor model is not available. Cannot start drilling.', 'error');
    return;
  }

  // Cancel any generic tool approach so it cannot fight the drill animation.
  sim.toolAnim = null;

  sim.drillAnim = {
    fromPos: treatmentAirotor.position.clone(),
    fromRot: treatmentAirotor.rotation.clone(),
    toPos: treatmentAirotor.userData.contactPos.clone(),
    toRot: treatmentAirotor.userData.contactRot.clone(),
    start: performance.now(),
    duration: 650,
    onDone: () => {
      sim.drill.engaged = true;
      sim.drill.rotating = true;
      setDrillStatus('Airotor at the cavity. Click "Drill" five times to remove the decay.', 'info');
      setFeedback('Airotor positioned on the cavity. Click "Drill" to begin decay removal.', 'success');
    },
  };
  setDrillStatus('Moving airotor to the cavity...', 'info');
  updateDrillUI();
}

function onDrillPass() {
  if (!sim.jawSelected || sim.mode !== 'treatment') return;
  if (!sim.drill.engaged || sim.drill.completed || sim.drillAnim) return;
  if (sim.drill.count >= DRILL_PASSES_REQUIRED) return; // no drilling after completion

  sim.drill.count = Math.min(DRILL_PASSES_REQUIRED, sim.drill.count + 1);
  sim.decayRemovalProgress = (sim.drill.count / DRILL_PASSES_REQUIRED) * 100;
  sim.drillPulse = performance.now();
  updateCavityVisuals();

  if (sim.drill.count >= DRILL_PASSES_REQUIRED) {
    finishDrilling();
  } else {
    setDrillStatus(`Decay removal: ${sim.drill.count}/${DRILL_PASSES_REQUIRED} passes complete.`, 'info');
    setFeedback(`Drill pass ${sim.drill.count}/${DRILL_PASSES_REQUIRED}. The brown decay is shrinking - keep drilling.`, 'info');
  }
  updateDrillUI();
  updateUI();
}

function finishDrilling() {
  sim.drill.completed = true;
  sim.drill.rotating = false; // stop the drilling animation immediately
  sim.decayRemovalProgress = 100;

  cavityParts.forEach((mesh) => { mesh.visible = false; });
  updateCavityVisuals(); // reveals the dark recessed prepared cavity
  sim.stageInteractionDone[DECAY_STAGE_INDEX] = true;
  sim.stageCompleted[DECAY_STAGE_INDEX] = true;

  // Unlock the following procedure stage and refresh score/progress immediately.
  if (sim.stageIndex === DECAY_STAGE_INDEX) {
    if (DECAY_STAGE_INDEX < STAGES.length - 1) {
      sim.stageIndex += 1;
      updateToolVisibility();
    } else {
      completeSimulation();
    }
  }

  // Move the (now idle) handpiece aside so the prepared cavity is unobstructed.
  if (treatmentAirotor && treatmentAirotor.userData.homePos) {
    sim.drillAnim = {
      fromPos: treatmentAirotor.position.clone(),
      fromRot: treatmentAirotor.rotation.clone(),
      toPos: treatmentAirotor.userData.homePos.clone(),
      toRot: treatmentAirotor.userData.homeRot.clone(),
      start: performance.now(),
      duration: 650,
      onDone: null,
    };
  }

  const nextStage = STAGES[DECAY_STAGE_INDEX + 1];
  setDrillStatus('Decay removal completed! Prepared cavity is visible.', 'success');
  setFeedback(`Decay removal completed! Prepared cavity exposed. Next stage: ${nextStage ? nextStage.name : 'Completion'}.`, 'success');
}

function resetDrilling(showFeedback) {
  if (!sim.jawSelected || sim.mode !== 'treatment') {
    if (showFeedback) setFeedback('Start the treatment before resetting the drill.', 'info');
    return;
  }

  sim.drill.engaged = false;
  sim.drill.count = 0;
  sim.drill.rotating = false;
  sim.drill.completed = false;
  sim.drillPulse = 0;
  sim.drillAnim = null;
  sim.toolAnim = null;
  sim.decayRemovalProgress = 0;

  if (treatmentAirotor && treatmentAirotor.userData.homePos) {
    treatmentAirotor.position.copy(treatmentAirotor.userData.homePos);
    treatmentAirotor.rotation.copy(treatmentAirotor.userData.homeRot);
  }
  if (drillBur) {
    drillBur.rotation.set(0, 0, 0);
    drillBur.scale.setScalar(1);
  }

  // Reopen the decay-removal stage so the demonstration can be repeated.
  if (DECAY_STAGE_INDEX >= 0 && sim.stageIndex >= DECAY_STAGE_INDEX) {
    for (let i = DECAY_STAGE_INDEX; i < STAGES.length; i += 1) {
      sim.stageCompleted[i] = false;
      sim.stageInteractionDone[i] = false;
    }
    sim.stageIndex = DECAY_STAGE_INDEX;
  }
  sim.stageInteractionDone[DECAY_STAGE_INDEX] = false;

  cavityParts.forEach((mesh) => { mesh.visible = true; });
  updateCavityVisuals();
  setDrillStatus('Start drilling to position the airotor at the cavity.', 'info');
  if (showFeedback) {
    setFeedback('Drill reset. Brown decay is restored - start drilling again to repeat the demonstration.', 'info');
  }
  updateDrillUI();
  updateUI();
}

function handleCavityInteraction(hitPoint) {
  if (!sim.jawSelected || sim.mode === 'complete') return;
  const stage = STAGES[sim.stageIndex];
  if (!stage || sim.stageCompleted[sim.stageIndex]) return;

  // Decay removal uses the dedicated 5-pass drill controls, not cavity clicks.
  if (stage.id === 'decay-removal') {
    setFeedback('Use "Start Drilling" and the "Drill" button in the Decay Removal Drill panel.', 'info');
    return;
  }

  if (!sim.selectedInstrument) {
    setFeedback(`No instrument selected. Required: ${instrumentName(stage.instrument)}. Select it, then click the cavity.`, 'error');
    return;
  }

  if (sim.selectedInstrument !== stage.instrument) {
    sim.mistakes += 1;
    updateUI();
    flashInstrument(sim.selectedInstrument, 'wrong');
    setFeedback(`Wrong instrument: ${instrumentName(sim.selectedInstrument)}. Required for ${stage.name}: ${instrumentName(stage.instrument)}.`, 'error');
    return;
  }

  if (sim.toolAnim) return; // prevent spam during animation

  animateToolApproach(() => {
    applyStageInteraction(stage);
  });
}

function applyStageInteraction(stage) {
  switch (stage.id) {
    case 'examination':
      sim.examinationDone = true;
      sim.stageInteractionDone[sim.stageIndex] = true;
      // Visual: briefly highlight cavity
      pulseCavityHighlight(0x66ccff);
      setFeedback('Examination complete: decay identified on the chewing surface. Click "Complete Examination" to continue.', 'success');
      break;
    case 'isolation':
      sim.isolationDone = true;
      sim.stageInteractionDone[sim.stageIndex] = true;
      if (rubberDamMesh) rubberDamMesh.visible = true;
      setFeedback('Rubber dam placed: isolation completed. Click "Complete Isolation" to continue.', 'success');
      break;
    case 'decay-removal':
      sim.decayRemovalProgress = Math.min(100, sim.decayRemovalProgress + 25);
      updateCavityVisuals();
      if (sim.decayRemovalProgress >= 100) {
        sim.stageInteractionDone[sim.stageIndex] = true;
        setFeedback('Decay removal complete. Click "Complete Decay Removal" to continue.', 'success');
      } else {
        setFeedback(`Decay removal in progress: ${sim.decayRemovalProgress}%. Click the cavity again with the airotor.`, 'info');
      }
      break;
    case 'cavity-cleaning':
      sim.cleaningDone = true;
      sim.stageInteractionDone[sim.stageIndex] = true;
      // Visual: remaining decay/prepared cavity looks cleaner
      if (preparedCavity) { preparedCavity.material.color.setHex(0xe8e0d2); preparedCavity.material.opacity = 0.95; }
      pulseCavityHighlight(0xcff5e8);
      setFeedback('Cavity cleaned: debris removed. Click "Complete Cleaning" to continue.', 'success');
      break;
    case 'filling':
      sim.fillingProgress = Math.min(100, sim.fillingProgress + 25);
      updateCavityVisuals();
      if (sim.fillingProgress >= 100) {
        sim.stageInteractionDone[sim.stageIndex] = true;
        setFeedback('Composite filling complete. Click "Complete Filling" to continue.', 'success');
      } else {
        setFeedback(`Composite filling in progress: ${sim.fillingProgress}%. Click the cavity again with the composite tool.`, 'info');
      }
      break;
    case 'curing':
      sim.curingDone = true;
      sim.stageInteractionDone[sim.stageIndex] = true;
      triggerCuringEffect();
      setFeedback('Curing complete: blue light polymerized the composite. Click "Complete Curing" to continue.', 'success');
      break;
    case 'finishing':
      sim.finishingDone = true;
      sim.stageInteractionDone[sim.stageIndex] = true;
      // Visual polish: brighten filling slightly
      fillingParts.forEach((m) => { m.material.roughness = 0.18; m.material.metalness = 0.06; m.material.needsUpdate = true; });
      pulseCavityHighlight(0xffffff);
      setFeedback('Finishing complete: restoration polished. Click "Finish Restoration" to continue.', 'success');
      break;
  }
  updateUI();
}

function pulseCavityHighlight(colorHex) {
  const targets = [...cavityParts, ...fillingParts, preparedCavity].filter(Boolean);
  targets.forEach((m) => {
    if (!m.material) return;
    m.material.emissive = new THREE.Color(colorHex);
    m.material.emissiveIntensity = 0.35;
  });
  setTimeout(() => {
    targets.forEach((m) => {
      if (!m.material) return;
      if (!sim.curingAnim) { m.material.emissive.setHex(0x000000); m.material.emissiveIntensity = 0; }
    });
  }, 600);
}

function selectJawMolar() {
  if (sim.jawSelected) return;
  sim.jawSelected = true;
  jawHint.classList.add('hidden');
  if (toothLabel) toothLabel.classList.add('hidden');
  if (startTreatmentBtn) {
    startTreatmentBtn.disabled = true;
    startTreatmentBtn.textContent = 'Treatment Started';
  }
  if (transitionOverlay) transitionOverlay.classList.remove('hidden');
  statusDot.classList.remove('error');
  statusDot.classList.add('ready');
  statusText.textContent = 'Opening treatment...';
  modeHint.innerHTML = '<strong>Mode:</strong> Close-up treatment';
  setFeedback('Target molar selected. Opening close-up treatment view...', 'success');
  transitionToTreatment();
}

function transitionToTreatment() {
  // Hide overview objects
  if (jawObject) jawObject.visible = false;
  if (targetMarker) targetMarker.visible = false;
  if (overviewMolar) overviewMolar.visible = false;
  if (overviewAirotor) overviewAirotor.visible = false;

  // Show treatment
  if (treatmentGroup) {
    treatmentGroup.visible = true;
    sim.mode = 'treatment';
    frameTreatmentView(true);
    updateCavityVisuals();
    updateUI();
    return;
  }

  if (!overviewMolar) {
    if (transitionOverlay) transitionOverlay.classList.add('hidden');
    setFeedback('Molar model could not be loaded, so close-up treatment is unavailable. Check model paths and reload.', 'error');
    statusDot.classList.add('error');
    statusText.textContent = 'Model error';
    return;
  }

  setFeedback('Preparing close-up treatment view...', 'info');
  let tries = 0;
  const wait = setInterval(() => {
    tries += 1;
    if (treatmentGroup) {
      clearInterval(wait);
      treatmentGroup.visible = true;
      sim.mode = 'treatment';
      frameTreatmentView(true);
      updateCavityVisuals();
      updateUI();
    } else if (tries > 50) {
      clearInterval(wait);
      if (transitionOverlay) transitionOverlay.classList.add('hidden');
      setFeedback('Treatment view could not be initialized. Please reload the simulator.', 'error');
      statusText.textContent = 'Transition error';
    }
  }, 100);
}

function buildTreatmentScene() {
  if (treatmentGroup) return;
  treatmentGroup = new THREE.Group();
  treatmentGroup.name = 'treatmentGroup';
  treatmentGroup.visible = false;
  scene.add(treatmentGroup);

  // Clone molar OBJ and prepare materials (original model not modified).
  const molarModel = overviewMolar.clone(true);
  molarModel.visible = true;
  molarModel.position.set(0, 0, 0);
  molarModel.rotation.set(0, 0, 0);
  molarModel.scale.setScalar(1);
  molarModel.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
      child.material = new THREE.MeshStandardMaterial({
        color: 0xfffff0, // ivory enamel
        roughness: 0.35,
        metalness: 0.03,
      });
    }
  });

  // Center/scale raw model so orientation is applied predictably.
  centerAndScale(molarModel, 2.6);
  molarModel.updateMatrixWorld(true);

  // Inspect geometry to determine orientation from actual bounding box.
  const rawBox = new THREE.Box3().setFromObject(molarModel);
  const rawSize = new THREE.Vector3();
  const rawCenter = new THREE.Vector3();
  rawBox.getSize(rawSize);
  rawBox.getCenter(rawCenter);

  // Keep molar inside a parent group; apply orientation to the parent group.
  const molarGroup = new THREE.Group();
  molarGroup.name = 'molarGroup';
  molarGroup.add(molarModel);

  // Geometry inspection (from OBJ): longest axis is Z.
  // High-Z end has wider cross-section => crown/chewing surface.
  // Low-Z end is narrower => roots.
  // To place crown at TOP (+Y) and roots DOWN (-Y): rotate -90° around X (+Z -> +Y).
  molarGroup.rotation.x = -Math.PI / 2;
  molarGroup.updateMatrixWorld(true);

  // Center the oriented group and place it naturally in view.
  let orientedBox = new THREE.Box3().setFromObject(molarGroup);
  const orientedCenter = new THREE.Vector3();
  orientedBox.getCenter(orientedCenter);
  molarGroup.position.sub(orientedCenter);
  molarGroup.updateMatrixWorld(true);

  orientedBox = new THREE.Box3().setFromObject(molarGroup);
  molarGroup.position.y -= orientedBox.min.y; // roots at bottom of group bounds
  molarGroup.position.y += -1.1;              // lift into treatment view
  molarGroup.updateMatrixWorld(true);

  // Verification log (orientation before cavity placement).
  const verifyBox = new THREE.Box3().setFromObject(molarGroup);
  const verifySize = new THREE.Vector3();
  verifyBox.getSize(verifySize);
  console.info('[MolarOrientation] rawSize=', rawSize.toArray(), 'orientedSize=', verifySize.toArray(), 'orientedMinY=', verifyBox.min.y, 'orientedMaxY=', verifyBox.max.y);

  treatmentMolar = molarGroup;
  treatmentGroup.add(treatmentMolar);

  // Temporarily verify molar orientation without cavity meshes by keeping them hidden initially.
  buildCavityMeshes();
  buildFillingMeshes();
  cavityGroup.visible = false;
  fillingGroup.visible = false;
  updateCavityVisuals();

  // Enable cavity/filling after orientation is established.
  cavityGroup.visible = true;
  fillingGroup.visible = true;

  buildTreatmentAirotor();
  buildCuringLight();
  buildInstrument3DTools();
  buildRubberDam();
}

function getMolarTopCenter() {
  if (!treatmentMolar) return new THREE.Vector3(0, 0.8, 0);
  const box = new THREE.Box3().setFromObject(treatmentMolar);
  const c = new THREE.Vector3();
  box.getCenter(c);

  // Raycast down onto molar surface to place cavity directly on crown.
  const molarMeshes = [];
  treatmentMolar.traverse((child) => {
    if (!child.isMesh) return;
    if (cavityGroup && cavityGroup.getObjectById(child.id)) return;
    if (fillingGroup && fillingGroup.getObjectById(child.id)) return;
    molarMeshes.push(child);
  });

  const rayOrigin = new THREE.Vector3(c.x, box.max.y + 1, c.z);
  const raycasterLocal = new THREE.Raycaster(rayOrigin, new THREE.Vector3(0, -1, 0));
  const hits = raycasterLocal.intersectObjects(molarMeshes, true);
  if (hits.length > 0) {
    return hits[0].point.clone();
  }

  c.y = box.max.y - 0.04;
  return c;
}

function worldToMolarLocal(worldVec) {
  const local = worldVec.clone();
  treatmentMolar.worldToLocal(local);
  return local;
}

function buildCavityMeshes() {
  cavityGroup = new THREE.Group();
  cavityGroup.name = 'cavityGroup';
  const topWorld = getMolarTopCenter();
  const molarScale = treatmentMolar.getWorldScale(new THREE.Vector3());
  const inv = new THREE.Vector3(1 / molarScale.x, 1 / molarScale.y, 1 / molarScale.z);

  // Irregular dark-brown cavity parts - separate meshes, attached to molar so they follow orientation.
  const defs = [
    { pos: [0, 0.02, 0], scale: [0.22, 0.08, 0.18], rot: [0.2, 0.4, 0.1] },
    { pos: [0.12, 0.01, 0.06], scale: [0.14, 0.07, 0.13], rot: [0.5, 0.2, 0.3] },
    { pos: [-0.11, 0.015, -0.04], scale: [0.13, 0.065, 0.12], rot: [0.1, 0.8, 0.2] },
    { pos: [0.02, 0.03, -0.1], scale: [0.10, 0.05, 0.11], rot: [0.4, 0.1, 0.5] },
  ];

  cavityParts = defs.map((d) => {
    const geo = new THREE.SphereGeometry(1, 18, 14);
    const mat = new THREE.MeshStandardMaterial({
      color: 0x4a2f1a,
      roughness: 0.95,
      metalness: 0.0,
      transparent: true,
      opacity: 1,
    });
    const mesh = new THREE.Mesh(geo, mat);
    const wp = new THREE.Vector3(topWorld.x + d.pos[0], topWorld.y + d.pos[1], topWorld.z + d.pos[2]);
    mesh.position.copy(worldToMolarLocal(wp));
    mesh.scale.set(d.scale[0] * inv.x, d.scale[1] * inv.y, d.scale[2] * inv.z);
    mesh.rotation.set(d.rot[0], d.rot[1], d.rot[2]);
    mesh.castShadow = true;
    cavityGroup.add(mesh);
    return mesh;
  });

  // Prepared cavity - dark, recessed hole revealed once all decay is removed.
  preparedCavity = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.20, 0.16, 28),
    new THREE.MeshStandardMaterial({
      color: 0x2a1f17, roughness: 0.98, metalness: 0.0, transparent: true, opacity: 0,
    })
  );
  // Centre below the enamel surface so the hole reads as recessed, not raised.
  const prepWp = new THREE.Vector3(topWorld.x, topWorld.y - 0.09, topWorld.z);
  preparedCavity.position.copy(worldToMolarLocal(prepWp));
  // Cylinder default axis is local Y; molarGroup local +Z maps to world +Y, so rotate to align.
  preparedCavity.rotation.x = Math.PI / 2;
  preparedCavity.scale.set(inv.x, inv.y, inv.z);
  preparedCavity.visible = false;
  cavityGroup.add(preparedCavity);

  // Margin rim marks the prepared cavity edge and follows the molar as a child.
  preparedCavityRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.018, 12, 40),
    new THREE.MeshStandardMaterial({
      color: 0x6b4a2d, roughness: 0.85, transparent: true, opacity: 0,
    })
  );
  preparedCavityRim.position.copy(worldToMolarLocal(
    new THREE.Vector3(topWorld.x, topWorld.y + 0.005, topWorld.z)
  ));
  // Torus axis is local Z, which already maps to world +Y on the oriented molar.
  preparedCavityRim.visible = false;
  cavityGroup.add(preparedCavityRim);

  treatmentMolar.add(cavityGroup);
}

function buildFillingMeshes() {
  fillingGroup = new THREE.Group();
  fillingGroup.name = 'fillingGroup';
  const topWorld = getMolarTopCenter();
  const molarScale = treatmentMolar.getWorldScale(new THREE.Vector3());
  const inv = new THREE.Vector3(1 / molarScale.x, 1 / molarScale.y, 1 / molarScale.z);

  const defs = [
    { pos: [0, 0.015, 0], scale: [0.24, 0.075, 0.20], rot: [0.1, 0.3, 0] },
    { pos: [0.11, 0.01, 0.05], scale: [0.13, 0.06, 0.12], rot: [0.3, 0.2, 0.2] },
    { pos: [-0.10, 0.012, -0.03], scale: [0.12, 0.055, 0.11], rot: [0.1, 0.7, 0.1] },
  ];

  fillingParts = defs.map((d) => {
    const mat = new THREE.MeshStandardMaterial({
      color: 0xf3eee4, // composite/tooth-like
      roughness: 0.28,
      metalness: 0.05,
      transparent: true,
      opacity: 0,
    });
    const mesh = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 16), mat);
    const wp = new THREE.Vector3(topWorld.x + d.pos[0], topWorld.y + d.pos[1], topWorld.z + d.pos[2]);
    mesh.position.copy(worldToMolarLocal(wp));
    mesh.scale.set(d.scale[0] * inv.x, d.scale[1] * inv.y, d.scale[2] * inv.z);
    mesh.rotation.set(d.rot[0], d.rot[1], d.rot[2]);
    mesh.visible = false;
    fillingGroup.add(mesh);
    return mesh;
  });
  treatmentMolar.add(fillingGroup);
}

function buildTreatmentAirotor() {
  if (!overviewAirotor) return;

  // Rig origin is the business end of the *imported* Airotor OBJ. Keeping the
  // tip at the origin lets us place it exactly on the cavity for every pass.
  const rig = new THREE.Group();
  rig.name = 'airotorDrillRig';

  const model = overviewAirotor.clone(true);
  model.position.set(0, 0, 0);
  model.rotation.set(0, 0, 0);
  model.scale.setScalar(1);
  centerAndScale(model, 1.55);
  rig.add(model);
  rig.updateMatrixWorld(true);

  // Find the lowest vertex of the real OBJ geometry - that is the bur end.
  const tipLocal = new THREE.Vector3(0, Infinity, 0);
  model.traverse((child) => {
    if (!child.isMesh || !child.geometry || !child.geometry.attributes.position) return;
    const positions = child.geometry.attributes.position;
    for (let i = 0; i < positions.count; i += 1) {
      const vertex = new THREE.Vector3().fromBufferAttribute(positions, i);
      child.localToWorld(vertex);
      rig.worldToLocal(vertex);
      if (vertex.y < tipLocal.y) tipLocal.copy(vertex);
    }
  });
  if (!Number.isFinite(tipLocal.y)) tipLocal.set(0, -0.7, 0);
  model.position.sub(tipLocal); // bur tip now sits at the rig origin
  rig.updateMatrixWorld(true);

  // Small spinning bur accent at the tip; the imported handpiece stays intact.
  drillBur = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.018, 0.14, 12),
    new THREE.MeshStandardMaterial({ color: 0xe8eef2, roughness: 0.18, metalness: 0.9 })
  );
  drillBur.position.y = 0.03;
  rig.add(drillBur);

  const top = getMolarTopCenter();
  const homePos = new THREE.Vector3(top.x + 1.45, top.y + 0.55, top.z + 0.35);
  const homeRot = new THREE.Euler(-0.06, 0.10, 0.16);
  const contactPos = new THREE.Vector3(top.x + 0.02, top.y + 0.05, top.z + 0.02);
  const contactRot = new THREE.Euler(-0.04, 0.0, 0.10);

  rig.position.copy(homePos);
  rig.rotation.copy(homeRot);
  rig.visible = false;
  rig.userData = {
    toolId: 'airotor',
    basePos: homePos.clone(),
    baseRot: homeRot.clone(),
    homePos: homePos.clone(),
    homeRot: homeRot.clone(),
    contactPos,
    contactRot,
    burModel: model,
  };

  treatmentAirotor = rig;
  treatmentGroup.add(rig);
}

function buildCuringLight() {
  activeToolGroup = new THREE.Group();
  activeToolGroup.visible = false;

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xdce6ec, roughness: 0.35, metalness: 0.2 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.9, 16), bodyMat);
  body.rotation.z = Math.PI / 2;
  activeToolGroup.add(body);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.25, 16), new THREE.MeshStandardMaterial({ color: 0xbfcad2, roughness: 0.3, metalness: 0.3 }));
  tip.rotation.z = Math.PI / 2;
  tip.position.x = 0.55;
  activeToolGroup.add(tip);

  curingLightCone = new THREE.Mesh(
    new THREE.ConeGeometry(0.35, 0.9, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0x66ccff, transparent: true, opacity: 0, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  curingLightCone.rotation.z = -Math.PI / 2;
  curingLightCone.position.x = 0.95;
  activeToolGroup.add(curingLightCone);

  curingLightMesh = new THREE.PointLight(0x66ccff, 0, 3, 2);
  curingLightMesh.position.x = 0.85;
  activeToolGroup.add(curingLightMesh);

  const top = getMolarTopCenter();
  activeToolGroup.position.set(top.x + 1.1, top.y + 0.7, top.z + 0.3);
  activeToolGroup.rotation.set(0.2, -0.3, -0.5);
  treatmentGroup.add(activeToolGroup);
}

function buildInstrument3DTools() {
  const top = getMolarTopCenter();

  const makeTool = (name, buildFn, pos, rot) => {
    const g = buildFn();
    g.visible = false;
    g.position.copy(pos);
    g.rotation.set(rot[0], rot[1], rot[2]);
    g.userData.basePos = g.position.clone();
    g.userData.baseRot = g.rotation.clone();
    g.userData.toolId = name;
    treatmentGroup.add(g);
    toolMeshes[name] = g;
    return g;
  };

  // Mouth mirror
  makeTool('mirror', () => {
    const g = new THREE.Group();
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.2, 12), new THREE.MeshStandardMaterial({ color: 0xb8c7d1, roughness: 0.25, metalness: 0.8 }));
    handle.rotation.z = Math.PI / 2;
    g.add(handle);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 12, 28), new THREE.MeshStandardMaterial({ color: 0xcfd8de, roughness: 0.2, metalness: 0.9 }));
    rim.position.x = 0.72;
    rim.rotation.y = Math.PI / 2;
    g.add(rim);
    const glass = new THREE.Mesh(new THREE.CircleGeometry(0.15, 24), new THREE.MeshStandardMaterial({ color: 0xe8f7ff, roughness: 0.05, metalness: 0.1, emissive: 0x9fdfff, emissiveIntensity: 0.15, side: THREE.DoubleSide }));
    glass.position.x = 0.72;
    glass.rotation.y = Math.PI / 2;
    g.add(glass);
    return g;
  }, new THREE.Vector3(top.x - 1.5, top.y + 0.8, top.z + 0.6), [0.4, 0.5, -0.2]);

  // Rubber dam
  makeTool('rubber-dam', () => {
    const g = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.025, 12, 32), new THREE.MeshStandardMaterial({ color: 0x5ca3d6, roughness: 0.5, metalness: 0.1 }));
    frame.rotation.y = Math.PI / 2;
    g.add(frame);
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.55), new THREE.MeshStandardMaterial({ color: 0x7ec8e3, transparent: true, opacity: 0.55, side: THREE.DoubleSide }));
    sheet.position.x = 0.02;
    sheet.rotation.y = Math.PI / 2;
    g.add(sheet);
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.8, 10), new THREE.MeshStandardMaterial({ color: 0xb8c7d1, roughness: 0.3, metalness: 0.6 }));
    handle.rotation.z = Math.PI / 2;
    handle.position.x = -0.55;
    g.add(handle);
    return g;
  }, new THREE.Vector3(top.x - 1.4, top.y + 0.9, top.z - 0.2), [0.2, 0.8, 0.1]);

  // Spoon excavator
  makeTool('excavator', () => {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 1.3, 12), new THREE.MeshStandardMaterial({ color: 0xaebcc6, roughness: 0.25, metalness: 0.85 }));
    shaft.rotation.z = Math.PI / 2;
    g.add(shaft);
    const spoon = new THREE.Mesh(new THREE.SphereGeometry(0.07, 14, 12, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xc7d3db, roughness: 0.2, metalness: 0.9, side: THREE.DoubleSide }));
    spoon.position.x = 0.72;
    spoon.rotation.z = -Math.PI / 2;
    g.add(spoon);
    return g;
  }, new THREE.Vector3(top.x + 1.5, top.y + 0.75, top.z - 0.4), [0.5, -0.6, 0.3]);

  // Composite placement tool
  makeTool('composite', () => {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 1.25, 12), new THREE.MeshStandardMaterial({ color: 0xb3c0ca, roughness: 0.28, metalness: 0.8 }));
    shaft.rotation.z = Math.PI / 2;
    g.add(shaft);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.03, 0.08), new THREE.MeshStandardMaterial({ color: 0xd8e2e8, roughness: 0.2, metalness: 0.7 }));
    tip.position.x = 0.72;
    g.add(tip);
    return g;
  }, new THREE.Vector3(top.x - 1.3, top.y + 0.7, top.z + 0.9), [0.3, 0.7, -0.3]);

  // Finishing/polishing tool
  makeTool('finishing', () => {
    const g = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 1.2, 12), new THREE.MeshStandardMaterial({ color: 0xb0bec8, roughness: 0.25, metalness: 0.82 }));
    shaft.rotation.z = Math.PI / 2;
    g.add(shaft);
    const head = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.1, 16), new THREE.MeshStandardMaterial({ color: 0xe1c16e, roughness: 0.45, metalness: 0.2 }));
    head.rotation.z = Math.PI / 2;
    head.position.x = 0.7;
    g.add(head);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 16), new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.6, metalness: 0.05 }));
    pad.rotation.z = Math.PI / 2;
    pad.position.x = 0.76;
    g.add(pad);
    return g;
  }, new THREE.Vector3(top.x + 1.4, top.y + 0.65, top.z + 0.2), [0.35, -0.5, 0.15]);

  // Register existing airotor and curing light
  if (treatmentAirotor) {
    treatmentAirotor.userData.basePos = treatmentAirotor.position.clone();
    treatmentAirotor.userData.baseRot = treatmentAirotor.rotation.clone();
    treatmentAirotor.userData.toolId = 'airotor';
    toolMeshes['airotor'] = treatmentAirotor;
  }
  if (activeToolGroup) {
    activeToolGroup.userData.basePos = activeToolGroup.position.clone();
    activeToolGroup.userData.baseRot = activeToolGroup.rotation.clone();
    activeToolGroup.userData.toolId = 'curing-light';
    toolMeshes['curing-light'] = activeToolGroup;
  }
}

function buildRubberDam() {
  const topWorld = getMolarTopCenter();
  topWorld.y += 0.15;
  rubberDamMesh = new THREE.Mesh(
    new THREE.TorusGeometry(0.55, 0.07, 16, 48),
    new THREE.MeshStandardMaterial({ color: 0x6bb7d6, roughness: 0.7, metalness: 0.0, transparent: true, opacity: 0.85 })
  );
  // Torus axis is along Z by default; molarGroup local +Z maps to world +Y, so it lies flat on crown.
  rubberDamMesh.position.copy(worldToMolarLocal(topWorld));
  rubberDamMesh.visible = false;
  treatmentMolar.add(rubberDamMesh);
}



function frameTreatmentView(animateCamera) {
  if (!treatmentMolar) return;
  const box = new THREE.Box3().setFromObject(treatmentMolar);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);
  const maxDim = Math.max(size.x, size.y, size.z, 1);
  const fov = THREE.MathUtils.degToRad(camera.fov);
  let distance = (maxDim / 2) / Math.tan(fov / 2);
  distance *= 2.2;
  const dir = new THREE.Vector3(0.25, 0.7, 1).normalize();
  const pos = center.clone().add(dir.multiplyScalar(distance));
  const target = center.clone();
  target.y += maxDim * 0.15;

  defaultView.position.copy(pos);
  defaultView.target.copy(target);

  if (!animateCamera) {
    camera.position.copy(pos);
    controls.target.copy(target);
    controls.update();
    if (transitionOverlay) transitionOverlay.classList.add('hidden');
    statusText.textContent = 'Treatment mode';
    return;
  }

  // Simple smooth transition
  const startPos = camera.position.clone();
  const startTarget = controls.target.clone();
  const duration = 900;
  const t0 = performance.now();
  function step(now) {
    const t = Math.min((now - t0) / duration, 1);
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
    camera.position.lerpVectors(startPos, pos, e);
    controls.target.lerpVectors(startTarget, target, e);
    controls.update();
    if (t < 1) {
      requestAnimationFrame(step);
    } else {
      if (transitionOverlay) transitionOverlay.classList.add('hidden');
      statusText.textContent = 'Treatment mode';
      setFeedback('Close-up treatment view ready. Select the mouth mirror to begin examination.', 'success');
    }
  }
  requestAnimationFrame(step);
}

function onInstrumentSelect(id) {
  if (completionOverlay && !completionOverlay.classList.contains('hidden')) return;
  if (!sim.jawSelected) {
    setFeedback('Select the highlighted molar in the jaw first.', 'info');
    return;
  }

  const stage = STAGES[sim.stageIndex];
  sim.selectedInstrument = id;

  document.querySelectorAll('.instrument-btn').forEach((btn) => {
    const selected = btn.dataset.instrument === id;
    btn.classList.toggle('selected', selected);
    btn.setAttribute('aria-checked', selected ? 'true' : 'false');
  });

  const inst = INSTRUMENTS.find((i) => i.id === id);
  const instName = inst ? inst.name : id;
  selectedInstrumentText.innerHTML = `Selected: <strong>${instName}</strong>`;

  if (stage && !sim.stageCompleted[sim.stageIndex]) {
    if (id === stage.instrument) {
      if (!sim.stageCorrectCredited) sim.stageCorrectCredited = Array(STAGES.length).fill(false);
      if (!sim.stageCorrectCredited[sim.stageIndex]) {
        sim.correctSelections += 1;
        sim.stageCorrectCredited[sim.stageIndex] = true;
      }
      flashInstrument(id, 'correct');
      setFeedback(`Correct instrument: ${instName}. Required for ${stage.name}. Click the cavity to perform the action.`, 'success');
    } else {
      sim.mistakes += 1;
      flashInstrument(id, 'wrong');
      setFeedback(`Wrong instrument: ${instName}. Required for ${stage.name}: ${instrumentName(stage.instrument)}. Please select the correct tool.`, 'error');
    }
  } else {
    setFeedback(`${instName} selected.`, 'info');
  }

  updateToolVisibility();
  updateUI();
}

function flashInstrument(id, type) {
  const btn = instrumentTray.querySelector(`[data-instrument="${id}"]`);
  if (!btn) return;
  const cls = type === 'correct' ? 'correct-flash' : 'wrong-flash';
  btn.classList.add(cls);
  setTimeout(() => btn.classList.remove(cls), 450);
}

function instrumentName(id) {
  return (INSTRUMENTS.find((i) => i.id === id) || {}).name || id;
}

function isCorrectInstrumentSelected() {
  const stage = STAGES[sim.stageIndex];
  return !!stage && sim.selectedInstrument === stage.instrument;
}

function onSliderInput() {
  const val = Number(actionSlider.value);
  sliderValue.textContent = `${val}%`;
  const stage = STAGES[sim.stageIndex];
  if (!stage) return;
  if (!isCorrectInstrumentSelected()) {
    // Revert slider to stored progress - visuals must not change without correct instrument.
    if (stage.id === 'decay-removal') actionSlider.value = String(sim.decayRemovalProgress);
    if (stage.id === 'filling') actionSlider.value = String(sim.fillingProgress);
    sliderValue.textContent = `${actionSlider.value}%`;
    setFeedback(`Select the ${instrumentName(stage.instrument)} before performing this step.`, 'error');
    return;
  }

  if (stage.id === 'decay-removal') {
    sim.decayRemovalProgress = val;
    updateCavityVisuals();
    if (val >= 100) {
      setFeedback('Decay removal visual complete. Click "Confirm Decay Removal" to proceed.', 'success');
    }
  } else if (stage.id === 'filling') {
    sim.fillingProgress = val;
    updateCavityVisuals();
    if (val >= 100) {
      setFeedback('Composite filling visual complete. Click "Confirm Filling" to proceed.', 'success');
    }
  }
  updateUI();
}

function onActionButton() {
  if (!sim.jawSelected) {
    setFeedback('Click the highlighted molar in the jaw to begin.', 'info');
    return;
  }
  const stage = STAGES[sim.stageIndex];
  if (!stage || sim.mode === 'complete') return;

  if (!sim.stageInteractionDone[sim.stageIndex]) {
    setFeedback(`Required interaction not completed. Select ${instrumentName(stage.instrument)} and click the cavity first.`, 'error');
    return;
  }

  sim.stageCompleted[sim.stageIndex] = true;

  const nextStage = STAGES[sim.stageIndex + 1];
  if (nextStage) {
    setFeedback(`${stage.name} complete. Next: ${nextStage.name}. Required instrument: ${instrumentName(nextStage.instrument)}.`, 'success');
  } else {
    setFeedback('Final stage complete. Restoration finished.', 'success');
  }

  advanceStage();
}

function advanceStage() {
  if (sim.stageIndex < STAGES.length - 1) {
    sim.stageIndex += 1;
    updateToolVisibility();
    updateUI();
  } else {
    completeSimulation();
  }
}

function updateCavityVisuals() {
  const decay = sim.decayRemovalProgress / 100;
  const fill = sim.fillingProgress / 100;
  const molarScale = treatmentMolar ? treatmentMolar.getWorldScale(new THREE.Vector3()) : new THREE.Vector3(1, 1, 1);
  const inv = new THREE.Vector3(1 / molarScale.x, 1 / molarScale.y, 1 / molarScale.z);

  const baseScales = [
    [0.22, 0.08, 0.18],
    [0.14, 0.07, 0.13],
    [0.13, 0.065, 0.12],
    [0.10, 0.05, 0.11],
  ];
  cavityParts.forEach((mesh, i) => {
    const thresholdStart = i * 0.2;
    const local = THREE.MathUtils.clamp((decay - thresholdStart) / 0.4, 0, 1);
    mesh.material.opacity = 1 - local;
    mesh.visible = mesh.material.opacity > 0.02;
    const b = baseScales[i] || [0.12, 0.06, 0.12];
    const s = 1 - local * 0.6;
    mesh.scale.set(b[0] * s * inv.x, b[1] * s * inv.y, b[2] * s * inv.z);
  });

  // Prepared cavity (dark recess) becomes visible as decay is cleared.
  if (preparedCavity) {
    const prep = THREE.MathUtils.clamp((decay - 0.6) / 0.4, 0, 1);
    preparedCavity.visible = prep > 0.01;
    preparedCavity.material.opacity = prep;
    preparedCavity.scale.set(inv.x, inv.y, inv.z);
  }
  if (preparedCavityRim) {
    const prep = THREE.MathUtils.clamp((decay - 0.6) / 0.4, 0, 1);
    preparedCavityRim.visible = prep > 0.01;
    preparedCavityRim.material.opacity = prep * 0.9;
  }

  // Filling appears as filling progresses, but only after decay removed
  const fillBases = [
    [0.24, 0.075, 0.20],
    [0.13, 0.06, 0.12],
    [0.12, 0.055, 0.11],
  ];
  fillingParts.forEach((mesh, i) => {
    const start = i * 0.2;
    const local = THREE.MathUtils.clamp((fill - start) / 0.4, 0, 1);
    mesh.visible = local > 0.01 && decay >= 0.99;
    mesh.material.opacity = local;
    const b = fillBases[i] || [0.12, 0.06, 0.12];
    const s = 0.6 + local * 0.4;
    mesh.scale.set(b[0] * s * inv.x, b[1] * s * inv.y, b[2] * s * inv.z);
  });
}

function updateToolVisibility() {
  const sel = sim.selectedInstrument;
  const inTreatment = sim.mode === 'treatment' || sim.mode === 'complete';

  Object.entries(toolMeshes).forEach(([id, obj]) => {
    obj.visible = inTreatment && sel === id;
  });

  // Reset curing light unless actively animating
  if (activeToolGroup && sel !== 'curing-light') {
    if (curingLightCone) curingLightCone.material.opacity = 0;
    if (curingLightMesh) curingLightMesh.intensity = 0;
  }
}

function triggerCuringEffect() {
  // Animation handled in animate loop via sim.curingAnim
  sim.curingAnim = { start: performance.now(), duration: 2200 };
}

function completeSimulation() {
  sim.mode = 'complete';
  updateCavityVisuals();
  updateToolVisibility();
  const progress = 100;
  const score = Math.max(0, Math.min(100, 100 + sim.correctSelections * 5 - sim.mistakes * 10));
  resultProgress.textContent = `${progress}%`;
  resultScore.textContent = String(score);
  resultCorrect.textContent = String(sim.correctSelections);
  resultMistakes.textContent = String(sim.mistakes);
  completionOverlay.classList.remove('hidden');
  statusDot.classList.add('ready');
  statusDot.classList.remove('error');
  statusText.textContent = 'Procedure complete';
  setFeedback('Restoration complete. Review your results or restart the simulation.', 'success');
  updateUI();
}

function restartSimulation() {
  sim.mode = 'treatment';
  sim.stageIndex = 0;
  sim.selectedInstrument = null;
  sim.correctSelections = 0;
  sim.mistakes = 0;
  sim.stageCompleted = Array(STAGES.length).fill(false);
  sim.stageInteractionDone = Array(STAGES.length).fill(false);
  sim.stageCorrectCredited = Array(STAGES.length).fill(false);
  sim.decayRemovalProgress = 0;
  sim.fillingProgress = 0;
  sim.curingDone = false;
  sim.cleaningDone = false;
  sim.isolationDone = false;
  sim.examinationDone = false;
  sim.finishingDone = false;
  sim.curingAnim = null;
  sim.toolAnim = null;
  sim.drill.engaged = false;
  sim.drill.count = 0;
  sim.drill.rotating = false;
  sim.drill.completed = false;
  sim.drillPulse = 0;
  sim.drillAnim = null;
  sim.jawSelected = true; // stay in treatment for quick restart

  document.querySelectorAll('.instrument-btn').forEach((btn) => {
    btn.classList.remove('selected', 'correct-flash', 'wrong-flash');
    btn.setAttribute('aria-checked', 'false');
  });
  selectedInstrumentText.innerHTML = 'Selected: <strong>None</strong>';
  actionSlider.value = 0;
  sliderValue.textContent = '0%';
  completionOverlay.classList.add('hidden');
  statusDot.classList.remove('error');
  statusDot.classList.add('ready');
  statusText.textContent = 'Treatment mode';

  if (rubberDamMesh) rubberDamMesh.visible = false;
  if (preparedCavity) { preparedCavity.material.color.setHex(0x2a1f17); preparedCavity.material.opacity = 0; preparedCavity.visible = false; preparedCavity.material.emissive?.setHex(0x000000); if (preparedCavity.material.emissiveIntensity !== undefined) preparedCavity.material.emissiveIntensity = 0; }
  if (preparedCavityRim) { preparedCavityRim.material.opacity = 0; preparedCavityRim.visible = false; }
  if (drillBur) { drillBur.rotation.set(0, 0, 0); drillBur.scale.setScalar(1); }
  cavityParts.forEach((m) => { m.visible = true; if (m.material.emissive) { m.material.emissive.setHex(0x000000); m.material.emissiveIntensity = 0; } });
  fillingParts.forEach((m) => { m.material.roughness = 0.28; m.material.metalness = 0.05; m.material.emissive.setHex(0x000000); m.material.emissiveIntensity = 0; m.material.needsUpdate = true; });
  Object.values(toolMeshes).forEach((t) => {
    if (!t) return;
    t.visible = false;
    if (t.userData.basePos) t.position.copy(t.userData.basePos);
    if (t.userData.baseRot) t.rotation.copy(t.userData.baseRot);
  });
  if (curingLightMesh) curingLightMesh.intensity = 0;
  if (curingLightCone) curingLightCone.material.opacity = 0;

  if (jawObject) jawObject.visible = false;
  if (targetMarker) targetMarker.visible = false;
  if (treatmentGroup) treatmentGroup.visible = true;
  updateCavityVisuals();
  updateToolVisibility();
  frameTreatmentView(true);
  setFeedback('Simulation restarted. Required instrument: Mouth mirror. Select it and click the cavity to examine.', 'info');
  updateUI();
}

function updateUI() {
  const stage = STAGES[sim.stageIndex] || STAGES[STAGES.length - 1];
  const total = STAGES.length;
  const completedCount = sim.stageCompleted.filter(Boolean).length;
  const progressPct = Math.round((completedCount / total) * 100);

  stageBadge.textContent = `Stage ${Math.min(sim.stageIndex + 1, total)}/${total}`;
  stageProgressFill.style.width = `${(completedCount / total) * 100}%`;
  stageName.textContent = stage.name;
  const requiredName = instrumentName(stage.instrument);
  stageInstruction.textContent = sim.jawSelected
    ? stage.instruction
    : 'Select the highlighted molar in the jaw to begin the close-up examination.';

  correctCountEl.textContent = String(sim.correctSelections);
  mistakeCountEl.textContent = String(sim.mistakes);
  progressCountEl.textContent = `${progressPct}%`;

  // Use cavity-click interactions; hide slider for reliability.
  sliderContainer.classList.add('hidden');
  actionSlider.disabled = true;

  const interactionDone = !!sim.stageInteractionDone[sim.stageIndex];
  actionBtn.disabled = !sim.jawSelected || sim.mode === 'complete' || !interactionDone || sim.stageCompleted[sim.stageIndex];

  if (!sim.jawSelected) {
    actionBtn.textContent = 'Select Molar First';
    actionDescription.textContent = 'Click the highlighted molar in the 3D jaw to enter treatment mode.';
  } else if (sim.mode === 'complete') {
    actionBtn.textContent = 'Procedure Complete';
    actionDescription.textContent = 'Review results or restart the simulation.';
  } else if (sim.stageCompleted[sim.stageIndex]) {
    actionBtn.textContent = 'Stage Complete';
    actionDescription.textContent = 'Proceeding to the next stage...';
  } else {
    actionBtn.textContent = stage.actionLabel;
    actionDescription.textContent = interactionDone
      ? `Required interaction complete. Click "${stage.actionLabel}" to continue.`
      : `Required instrument: ${requiredName}. Select it, then click the cavity to perform the stage action.`;
  }

  modeHint.innerHTML = `<strong>Mode:</strong> ${sim.mode === 'overview' ? 'Jaw selection' : sim.mode === 'complete' ? 'Complete' : 'Close-up treatment'}`;
  updateDrillUI();
}

function setFeedback(message, type) {
  feedbackText.textContent = message;
  feedbackBox.classList.remove('success', 'error', 'info');
  if (type) feedbackBox.classList.add(type);
}

function showFatalError(message) {
  loadingOverlay.classList.remove('hidden');
  loadingOverlay.innerHTML = `
    <div style="max-width:520px;padding:24px;text-align:center;">
      <div style="font-size:18px;font-weight:700;color:#9b3a3a;margin-bottom:8px;">Simulation Error</div>
      <div style="color:#5f7486;line-height:1.5;">${escapeHtml(message)}</div>
    </div>
  `;
  statusDot.classList.add('error');
  statusText.textContent = 'Error';
}

function escapeHtml(str) {
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function updateToothLabelPosition() {
  if (!toothLabel) return;
  const show = targetMarker && targetMarker.visible && sim.mode === 'overview' && !sim.jawSelected;
  if (!show) {
    toothLabel.classList.add('hidden');
    return;
  }

  // Position label above the marker beacon
  const anchor = targetMarker.position.clone();
  anchor.y += 1.15;
  anchor.project(camera);

  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  const x = (anchor.x * 0.5 + 0.5) * width;
  const y = (-anchor.y * 0.5 + 0.5) * height;

  // Hide if behind camera
  if (anchor.z > 1) {
    toothLabel.classList.add('hidden');
    return;
  }

  toothLabel.style.left = `${x}px`;
  toothLabel.style.top = `${y}px`;
  toothLabel.classList.remove('hidden');
}

function onResize() {
  if (!camera || !renderer) return;
  const width = viewport.clientWidth;
  const height = viewport.clientHeight;
  if (width === 0 || height === 0) return;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height);
}

function animate() {
  requestAnimationFrame(animate);
  const t = clock.getElapsedTime();
  if (controls) controls.update();

  // Pulse target marker
  if (targetMarker && targetMarker.visible) {
    const pulse = (Math.sin(t * 2.8) * 0.5 + 0.5);
    const s = 1 + pulse * 0.08;
    targetMarker.scale.setScalar(s);
    targetMarker.children.forEach((c) => {
      if (!c.material) return;
      if (c.geometry && c.geometry.type === 'TorusGeometry') {
        c.material.opacity = 0.75 + pulse * 0.25;
      }
      if (c.geometry && c.geometry.type === 'CircleGeometry') {
        c.material.opacity = 0.1 + pulse * 0.18;
      }
      if (c.geometry && c.geometry.type === 'CylinderGeometry') {
        c.material.opacity = 0.45 + pulse * 0.35;
      }
      if (c.geometry && c.geometry.type === 'SphereGeometry' && c.material.color && c.material.color.getHex() === 0xffffff) {
        c.scale.setScalar(0.8 + pulse * 0.6);
      }
    });
  }

  // Update "SELECT THIS TOOTH" label position
  updateToothLabelPosition();

  // Drill approach, spinning bur and vibration while at the cavity.
  if (sim.drillAnim && treatmentAirotor) {
    const a = sim.drillAnim;
    const elapsed = performance.now() - a.start;
    const p = Math.min(elapsed / a.duration, 1);
    const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
    treatmentAirotor.position.lerpVectors(a.fromPos, a.toPos, e);
    treatmentAirotor.rotation.set(
      THREE.MathUtils.lerp(a.fromRot.x, a.toRot.x, e),
      THREE.MathUtils.lerp(a.fromRot.y, a.toRot.y, e),
      THREE.MathUtils.lerp(a.fromRot.z, a.toRot.z, e)
    );
    if (p >= 1) {
      const cb = a.onDone;
      sim.drillAnim = null;
      if (cb) cb();
      updateDrillUI();
    }
  } else if (sim.drill.rotating && sim.drill.engaged && !sim.drill.completed && treatmentAirotor) {
    const contact = treatmentAirotor.userData.contactPos;
    const contactRot = treatmentAirotor.userData.contactRot;
    const now = performance.now();
    const tt = now * 0.001;
    const pulseBoost = Math.max(0, 1 - (now - sim.drillPulse) / 220);
    if (drillBur) {
      drillBur.rotation.y += 0.85;
      drillBur.scale.setScalar(1 + pulseBoost * 0.25);
    }
    // Keep the tip on the tooth; only micro-vibrate around the contact point.
    treatmentAirotor.position.set(
      contact.x + Math.sin(tt * 71) * (0.005 + pulseBoost * 0.006),
      contact.y + Math.sin(tt * 93) * 0.004,
      contact.z + Math.cos(tt * 67) * (0.005 + pulseBoost * 0.006)
    );
    treatmentAirotor.rotation.set(
      contactRot.x + Math.sin(tt * 55) * (0.008 + pulseBoost * 0.012),
      contactRot.y,
      contactRot.z + Math.cos(tt * 61) * (0.008 + pulseBoost * 0.012)
    );
  } else if (sim.drill.engaged && !sim.drill.completed && treatmentAirotor && !sim.toolAnim) {
    treatmentAirotor.position.copy(treatmentAirotor.userData.contactPos);
    treatmentAirotor.rotation.copy(treatmentAirotor.userData.contactRot);
  }

  // Curing light effect
  if (activeToolGroup && activeToolGroup.visible && sim.curingAnim) {
    const elapsed = performance.now() - sim.curingAnim.start;
    const d = sim.curingAnim.duration;
    const p = Math.min(elapsed / d, 1);
    const pulse = p < 1 ? (0.4 + Math.sin(elapsed * 0.02) * 0.15) : 0;
    if (curingLightCone) {
      curingLightCone.material.opacity = p < 1 ? 0.18 + pulse * 0.25 : 0;
    }
    if (curingLightMesh) {
      curingLightMesh.intensity = p < 1 ? 1.2 + pulse * 2.5 : 0;
    }
    // subtle blue tint on filling during curing
    if (p < 1) {
      fillingParts.forEach((m) => { if (m.visible) m.material.emissive.setHex(0x3aa7d8); m.material.emissiveIntensity = 0.15 + pulse * 0.25; });
    } else {
      fillingParts.forEach((m) => { m.material.emissive.setHex(0x000000); m.material.emissiveIntensity = 0; });
      sim.curingAnim = null;
    }
  } else if (fillingParts.length) {
    // ensure emissive reset
    if (!sim.curingAnim) fillingParts.forEach((m) => { if (m.material.emissiveIntensity) { m.material.emissive.setHex(0x000000); m.material.emissiveIntensity = 0; } });
  }

  // Tool approach animation (instrument touches cavity on click)
  if (sim.toolAnim) {
    const a = sim.toolAnim;
    const now = performance.now();
    const elapsed = now - a.start;
    const dur = a.duration;
    const p = Math.min(elapsed / dur, 1);
    const e = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;

    if (a.phase === 'in') {
      a.tool.position.lerpVectors(a.basePos, a.approach, e);
      if (p >= 1) {
        a.phase = 'hold';
        a.start = now;
        a.duration = 180;
        if (a.onDone) { const cb = a.onDone; a.onDone = null; cb(); }
      }
    } else if (a.phase === 'hold') {
      a.tool.position.copy(a.approach);
      if (p >= 1) {
        a.phase = 'out';
        a.start = now;
        a.duration = 400;
      }
    } else if (a.phase === 'out') {
      a.tool.position.lerpVectors(a.approach, a.basePos, e);
      if (p >= 1) {
        a.tool.position.copy(a.basePos);
        if (a.baseRot) a.tool.rotation.copy(a.baseRot);
        sim.toolAnim = null;
      }
    }
  }

  if (renderer && scene && camera) renderer.render(scene, camera);
}

