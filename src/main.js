import * as THREE from 'three';
import {
  buildCapeCodWorld,
  getTerrainHeight,
  getTerrainNormal,
  getSandFirmness,
  getTrailCenterX,
  IMPALA_POS,
  IMPALA_ROT_Y,
  TENT_POS,
  TENT_ROT_Y,
} from './terrain.js';
import { createStormWeather } from './weather.js';
import { buildBlueImpalaStationWagon } from './models/impala.js';
import { buildBeigeFamilyTent } from './models/tent.js';
import { createFamilyCast } from './models/characters.js';
import { StormAudioEngine } from './audio.js';

// =============================================================================
// 1. RENDERER, SCENE & CAMERA SETUP
// =============================================================================
const container = document.getElementById('canvas-container');
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.18;
container.appendChild(renderer.domElement);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 360);

// =============================================================================
// 2. AUDIO, WORLD, WEATHER, HERO MODELS & FAMILY
// =============================================================================
const audio = new StormAudioEngine();
const world = buildCapeCodWorld(scene);
const weather = createStormWeather(scene, (intensity, pan, delay) => {
  audio.playThunder(intensity, pan, delay);
});

const impala = buildBlueImpalaStationWagon(scene, IMPALA_POS, IMPALA_ROT_Y);
const tent = buildBeigeFamilyTent(scene, TENT_POS, TENT_ROT_Y, getTerrainHeight);
const family = createFamilyCast(scene);

// Soft Beacon Ring on ground to help players spot the active interaction target (tent doorway or car door/tailgate)
const beaconRing = new THREE.Mesh(
  new THREE.RingGeometry(0.65, 0.92, 28),
  new THREE.MeshBasicMaterial({
    color: '#ffca7a',
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false,
  })
);
beaconRing.rotation.x = -Math.PI / 2;
beaconRing.visible = false;
scene.add(beaconRing);

// =============================================================================
// 3. UI DOM REFERENCES
// =============================================================================
const ui = {
  introOverlay: document.getElementById('intro-overlay'),
  startBtn: document.getElementById('start-btn'),
  hud: document.getElementById('hud'),
  tripCounter: document.getElementById('trip-counter'),
  familyList: document.getElementById('family-list'),
  objectiveText: document.getElementById('objective-text'),
  gustWarning: document.getElementById('gust-warning'),
  gustText: document.getElementById('gust-text'),
  subtitleBox: document.getElementById('subtitle-box'),
  subtitleSpeaker: document.getElementById('subtitle-speaker'),
  subtitleText: document.getElementById('subtitle-text'),
  interactPrompt: document.getElementById('interact-prompt'),
  interactText: document.getElementById('interact-text'),
  footingFill: document.getElementById('footing-fill'),
  windFill: document.getElementById('wind-fill'),
  jonSleepRow: document.getElementById('jon-sleep-row'),
  camBtn: document.getElementById('cam-btn'),
  muteBtn: document.getElementById('mute-btn'),
  epilogueOverlay: document.getElementById('epilogue-overlay'),
  epilogueStats: document.getElementById('epilogue-stats'),
  inspectBtn: document.getElementById('inspect-btn'),
  replayBtn: document.getElementById('replay-btn'),
  replayBtn2: document.getElementById('replay-btn-2'),
  showCardBtn: document.getElementById('show-card-btn'),
  inspectControls: document.getElementById('inspect-controls'),
};

// =============================================================================
// 4. GAME STATE & RESCUE CHOREOGRAPHY
// =============================================================================
const RESCUE_SEQUENCE = [
  {
    id: 'mike',
    name: 'Mike',
    age: 9,
    trip: 1,
    stormLevel: 0.44,
    tentWear: 0.1,
    mode: 'follow', // Mike walks briskly behind Dad!
    carEntry: 'side',
    pickupLine: {
      speaker: 'Mom',
      text: "The gusts are tearing the tent stakes loose! Take Mike up to the blue Impala first while I bundle Ellen and the twins!",
    },
    pickupPrompt: 'Lead Mike (9) up to the Blue Impala',
    dropoffPrompt: 'Help Mike into the Impala middle seat',
    dropoffLine: {
      speaker: 'Mike',
      text: "It's warm in here! I'll keep watch from the window, Dad — hurry back for Ellen, Katy, and Jon!",
    },
  },
  {
    id: 'ellen',
    name: 'Ellen',
    age: 7,
    trip: 2,
    stormLevel: 0.60,
    tentWear: 0.35,
    mode: 'carry_awake', // Dad carries Ellen while Mom walks right beside shielding her!
    carEntry: 'side',
    momAssistsClimb: true,
    pickupLine: {
      speaker: 'Mom',
      text: "Ellen's shaking from the thunder — carry her up while I walk right beside you to block the wind!",
    },
    pickupPrompt: 'Lift Ellen (7) into your arms (Mom will shield her)',
    dropoffPrompt: 'Tuck Ellen into the Impala middle seat beside Mike',
    dropoffLine: {
      speaker: 'Mom',
      text: "Sleep tight beside Mike, sweetheart. Come on, let's get back down to the tent for Katy and Jon!",
    },
  },
  {
    id: 'katy',
    name: 'Katy',
    age: 3,
    trip: 3,
    stormLevel: 0.76,
    tentWear: 0.68,
    mode: 'carry_awake', // Dad carries Katy; Mom runs ahead to drop the station wagon tailgate!
    carEntry: 'tailgate',
    momRunsAheadToTailgate: true,
    pickupLine: {
      speaker: 'Mom',
      text: "A corner guy-line just snapped! Take Katy up carefully — I'll run ahead and drop the Impala's tailgate for the twins!",
    },
    pickupPrompt: 'Carry Katy (3) wrapped in her quilt',
    dropoffPrompt: 'Lay Katy gently on the quilt in the back of the Impala',
    dropoffLine: {
      speaker: 'Katy',
      text: "Daddy, the sky flashed so bright... *yawn* ...is Jon coming too?",
    },
  },
  {
    id: 'jon',
    name: 'Jon',
    age: 3,
    trip: 4,
    stormLevel: 0.95,
    tentWear: 0.96,
    mode: 'carry_asleep', // Famous deep sleeper! Mom carries lantern right beside Dad!
    carEntry: 'tailgate',
    momAssistsWithLantern: true,
    pickupLine: {
      speaker: 'Mom',
      text: "Easy now — Jon hasn't stirred an inch! Hold him steady on your shoulder. I've got the lantern and I'm right with you!",
    },
    pickupPrompt: 'Carefully lift fast-asleep Jon (3) & bring Mom up',
    dropoffPrompt: 'Place sleeping Jon in the back of the Impala beside Katy',
    dropoffLine: {
      speaker: 'Dad',
      text: "Tailgate's shut, everyone's warm under the blankets... and Jon didn't even wake up.",
    },
  },
];

const state = {
  phase: 'intro', // 'intro' | 'playing' | 'tucking' | 'epilogue' | 'inspect'
  stepIdx: 0,     // 0..3 index into RESCUE_SEQUENCE
  subPhase: 'go_to_tent', // 'go_to_tent' | 'return_to_car'
  carryingChild: null,    // null | 'ellen' | 'katy' | 'jon'
  followingChild: null,   // null | 'mike'
  cameraMode: 'third',    // 'third' | 'first'
  elapsedSec: 0,
  gustsBraced: 0,
  lastBracedGustId: -1,
  gustCount: 0,
  jonThunderMomentFired: false,
  shelterFactor: 0.0,

  // Player (Dad) kinematic state
  dadPos: new THREE.Vector3(2.2, 0, -18.5),
  dadVel: new THREE.Vector3(),
  dadYaw: 0,          // 0 = looking +Z (down the dune toward tent)
  camYaw: 0,
  camPitch: -0.14,
  isBracing: false,
  stepDistAccum: 0,
  stepLeftFlag: false,

  // Mom AI position & role
  momPos: new THREE.Vector3(),
  momYaw: Math.PI,
  momRole: 'at_tent', // 'at_tent' | 'escort_dad' | 'at_tailgate' | 'in_car'

  // Tuck-in brief cinematic transition
  tuckTimer: 0,
  tuckCamPos: new THREE.Vector3(),
  tuckCamLook: new THREE.Vector3(),
  tuckFinishCallback: null,

  // Finale inspect orbit
  inspectYaw: 0.72,
  inspectPitch: 0.22,
  inspectDist: 7.4,
};

// Track status of every family member
const memberStatus = {
  mike: 'tent',
  ellen: 'tent',
  katy: 'tent',
  jon: 'tent',
  mom: 'tent',
};

// Subtitle timer
let subtitleTimeout = null;
function showSubtitle(speaker, text, durationMs = 5800) {
  ui.subtitleSpeaker.textContent = speaker;
  ui.subtitleText.textContent = text;
  ui.subtitleBox.classList.remove('hidden');
  if (subtitleTimeout) clearTimeout(subtitleTimeout);
  subtitleTimeout = setTimeout(() => {
    ui.subtitleBox.classList.add('hidden');
  }, durationMs);
}

function updateFamilyHUD() {
  const labels = {
    tent: 'In Beige Tent',
    following: 'Climbing With Dad',
    carried: 'In Dad’s Arms',
    carried_asleep: 'Fast Asleep 💤',
    escort: 'Shielding on Dune',
    tailgate: 'Holding Tailgate',
    safe: 'Asleep in Impala',
    safe_jon: 'Still Asleep! 💤',
    safe_mom: 'Safe in Impala',
  };

  Object.entries(memberStatus).forEach(([key, st]) => {
    const li = ui.familyList.querySelector(`li[data-member="${key}"]`);
    if (!li) return;
    li.classList.remove('with-dad', 'safe');
    const span = li.querySelector('.status');
    if (st === 'safe') {
      li.classList.add('safe');
      span.textContent = key === 'jon' ? labels.safe_jon : key === 'mom' ? labels.safe_mom : labels.safe;
    } else if (st === 'following' || st === 'carried' || st === 'carried_asleep' || st === 'escort' || st === 'tailgate') {
      li.classList.add('with-dad');
      span.textContent = labels[st];
    } else {
      span.textContent = key === 'jon' ? 'Fast Asleep (Tent)' : labels.tent;
    }
  });

  const tripNum = Math.min(4, state.stepIdx + 1);
  ui.tripCounter.textContent = `Trip ${tripNum} / 4`;
}

function setObjective(text) {
  ui.objectiveText.textContent = text;
}

// =============================================================================
// 5. PLACEMENT & RESET LOGIC
// =============================================================================
function placeMemberInTent(memberKey, idx) {
  const rig = family[memberKey];
  if (rig.root.parent !== scene) {
    scene.add(rig.root);
  }
  const wp = tent.getInteriorWaitingPos(idx);
  rig.root.position.copy(wp);
  rig.root.rotation.set(0, TENT_ROT_Y, 0);
  rig.root.visible = true;
}

function tuckMemberIntoImpala(memberKey) {
  const rig = family[memberKey];
  const slot = impala.getInteriorSlot(memberKey);
  impala.bodyRoot.add(rig.root);
  rig.root.position.copy(slot.pos);
  rig.root.rotation.set(0, slot.rotY, 0);
  rig.root.visible = true;
  rig.applyPose(slot.pose, 0.016, 0, 0, 0, 0);
  memberStatus[memberKey] = 'safe';
}

function resetGame(startImmediately = false) {
  state.stepIdx = 0;
  state.subPhase = 'go_to_tent';
  state.carryingChild = null;
  state.followingChild = null;
  state.elapsedSec = 0;
  state.gustsBraced = 0;
  state.lastBracedGustId = -1;
  state.jonThunderMomentFired = false;
  state.shelterFactor = 0;

  // Dad starts near the blue Impala at top of the dune looking down toward the glowing beige tent!
  const startX = 2.0;
  const startZ = -18.2;
  state.dadPos.set(startX, getTerrainHeight(startX, startZ), startZ);
  state.dadVel.set(0, 0, 0);
  state.dadYaw = 0.06;
  state.camYaw = 0.06;
  state.camPitch = -0.16;

  if (family.dad.root.parent !== scene) scene.add(family.dad.root);
  family.dad.root.position.copy(state.dadPos);
  family.dad.root.rotation.set(0, state.dadYaw, 0);
  family.dad.root.visible = true;
  family.dad.flashlight.enabled = true;

  // Place kids & Mom inside the beige tent
  ['mike', 'ellen', 'katy', 'jon', 'mom'].forEach((k, idx) => {
    memberStatus[k] = 'tent';
    placeMemberInTent(k, idx);
  });
  state.momPos.copy(tent.getInteriorWaitingPos(4));
  state.momRole = 'at_tent';
  family.mom.setHoldingLantern(false);
  family.jon.sleepSprite.material.opacity = 0.82;

  tent.setStormWear(0.08);
  tent.setLanternTaken(false);
  impala.setSideDoorOpen(false);
  impala.setTailgateOpen(false);
  weather.setStormLevel(0.44);

  ui.jonSleepRow.classList.add('hidden');
  ui.epilogueOverlay.classList.add('hidden');
  ui.inspectControls.classList.add('hidden');
  ui.interactPrompt.classList.add('hidden');
  ui.gustWarning.classList.add('hidden');

  updateFamilyHUD();
  setObjective('Climb down the dune to the beige family tent');

  if (startImmediately) {
    state.phase = 'playing';
    ui.introOverlay.classList.add('hidden');
    ui.hud.classList.remove('hidden');
    audio.init();
    showSubtitle(
      'Dad',
      "Headlights are on and the Impala's warmed up. Better get down the dune and bring everyone up before the tent gives way.",
      5200
    );
  }
}

resetGame(false);

// =============================================================================
// 6. INPUT HANDLING (WASD / ARROWS / MOUSE LOOK OR DRAG / SHIFT / E / F / V / M)
// =============================================================================
const keys = {};
let isDraggingMouse = false;
let lastMouseX = 0;
let lastMouseY = 0;

window.addEventListener('keydown', (e) => {
  const code = e.code;
  keys[code] = true;

  if (state.phase === 'playing') {
    if (code === 'KeyE' || code === 'Space') {
      tryInteract();
    } else if (code === 'KeyF') {
      family.dad.flashlight.enabled = !family.dad.flashlight.enabled;
    } else if (code === 'KeyV') {
      toggleCameraMode();
    } else if (code === 'KeyM') {
      toggleAudioMute();
    }
  } else if (code === 'KeyM') {
    toggleAudioMute();
  }
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

renderer.domElement.addEventListener('mousedown', (e) => {
  isDraggingMouse = true;
  lastMouseX = e.clientX;
  lastMouseY = e.clientY;
});

window.addEventListener('mouseup', () => {
  isDraggingMouse = false;
});

window.addEventListener('mousemove', (e) => {
  let dx = 0;
  let dy = 0;
  if (document.pointerLockElement === renderer.domElement) {
    dx = e.movementX;
    dy = e.movementY;
  } else if (isDraggingMouse) {
    dx = e.clientX - lastMouseX;
    dy = e.clientY - lastMouseY;
    lastMouseX = e.clientX;
    lastMouseY = e.clientY;
  } else {
    return;
  }

  if (state.phase === 'playing') {
    state.camYaw -= dx * 0.0032;
    state.camPitch = Math.max(-0.62, Math.min(0.45, state.camPitch - dy * 0.0026));
  } else if (state.phase === 'inspect') {
    state.inspectYaw -= dx * 0.005;
    state.inspectPitch = Math.max(0.06, Math.min(0.72, state.inspectPitch + dy * 0.004));
  }
});

// Double-click canvas for optional pointer lock mouse-look (drag always works too!)
renderer.domElement.addEventListener('dblclick', () => {
  if (state.phase === 'playing' && renderer.domElement.requestPointerLock) {
    renderer.domElement.requestPointerLock();
  }
});

function toggleCameraMode() {
  state.cameraMode = state.cameraMode === 'third' ? 'first' : 'third';
  ui.camBtn.textContent = state.cameraMode === 'third' ? 'View: 3rd Person' : 'View: 1st Person';
}

function toggleAudioMute() {
  const muted = audio.toggleMute();
  ui.muteBtn.textContent = muted ? 'Audio: Muted' : 'Audio: On';
}

ui.camBtn.addEventListener('click', toggleCameraMode);
ui.muteBtn.addEventListener('click', toggleAudioMute);
ui.startBtn.addEventListener('click', () => resetGame(true));
ui.replayBtn.addEventListener('click', () => resetGame(true));
ui.replayBtn2.addEventListener('click', () => resetGame(true));

ui.inspectBtn.addEventListener('click', () => {
  state.phase = 'inspect';
  ui.epilogueOverlay.classList.add('hidden');
  ui.inspectControls.classList.remove('hidden');
});

ui.showCardBtn.addEventListener('click', () => {
  state.phase = 'epilogue';
  ui.inspectControls.classList.add('hidden');
  ui.epilogueOverlay.classList.remove('hidden');
});

// =============================================================================
// 7. INTERACTION & RESCUE STEP TRANSITIONS
// =============================================================================
function getActiveTargetWorldPos() {
  const step = RESCUE_SEQUENCE[state.stepIdx];
  if (!step) return null;
  if (state.subPhase === 'go_to_tent') {
    return tent.getDoorwayWorldPos();
  }
  return step.carEntry === 'tailgate' ? impala.getTailgateWorldPos() : impala.getSideDoorWorldPos();
}

function tryInteract() {
  const step = RESCUE_SEQUENCE[state.stepIdx];
  if (!step) return;
  const targetPos = getActiveTargetWorldPos();
  if (!targetPos) return;

  const dist = Math.hypot(state.dadPos.x - targetPos.x, state.dadPos.z - targetPos.z);
  if (dist > 3.6) return;

  if (state.subPhase === 'go_to_tent') {
    // PICK UP / LEAD THE NEXT CHILD AT THE BEIGE TENT!
    state.subPhase = 'return_to_car';
    weather.setStormLevel(step.stormLevel);
    tent.setStormWear(step.tentWear);

    if (step.mode === 'follow') {
      state.followingChild = step.id;
      memberStatus[step.id] = 'following';
      // Position Mike just outside tent doorway ready to follow Dad!
      const door = tent.getDoorwayWorldPos();
      family.mike.root.position.set(door.x - 0.5, getTerrainHeight(door.x - 0.5, door.z + 0.6), door.z + 0.6);
    } else {
      state.carryingChild = step.id;
      memberStatus[step.id] = step.mode === 'carry_asleep' ? 'carried_asleep' : 'carried';
      // Attach child securely into Dad's carryAnchor!
      const childRig = family[step.id];
      family.dad.carryAnchor.add(childRig.root);
      childRig.root.position.set(0, -0.22, 0.08);
      childRig.root.rotation.set(0, Math.PI, 0);
      childRig.applyPose(step.mode === 'carry_asleep' ? 'carried_asleep' : 'carried_awake', 0.016, 0, 0, 0, 0);
    }

    // Mom's cooperative assistance for this trip!
    if (step.momAssistsClimb) {
      state.momRole = 'escort_dad';
      memberStatus.mom = 'escort';
      state.momPos.copy(tent.getDoorwayWorldPos()).add(new THREE.Vector3(1.1, 0, 0.4));
    } else if (step.momRunsAheadToTailgate) {
      state.momRole = 'at_tailgate';
      memberStatus.mom = 'tailgate';
      impala.setTailgateOpen(true);
      audio.playCarLatch(false);
    } else if (step.momAssistsWithLantern) {
      state.momRole = 'escort_dad';
      memberStatus.mom = 'escort';
      tent.setLanternTaken(true);
      family.mom.setHoldingLantern(true);
      state.momPos.copy(tent.getDoorwayWorldPos()).add(new THREE.Vector3(1.0, 0, 0.5));
      impala.setTailgateOpen(true);
      ui.jonSleepRow.classList.remove('hidden');
    }

    if (step.carEntry === 'side') {
      impala.setSideDoorOpen(true);
      audio.playCarLatch(false);
    }

    showSubtitle(step.pickupLine.speaker, step.pickupLine.text, 6200);
    setObjective(
      step.id === 'jon'
        ? 'Carry fast-asleep Jon & guide Mom up to the back of the Blue Impala'
        : step.carEntry === 'tailgate'
          ? `Carry ${step.name} up the dune to the Impala’s open tailgate`
          : `Bring ${step.name} up the dune to the Blue Impala`
    );
    updateFamilyHUD();
  } else if (state.subPhase === 'return_to_car') {
    // TUCK CHILD SAFELY INTO THE BLUE IMPALA STATION WAGON!
    if (step.id === 'mike') {
      // Ensure Mike is reasonably close (snap gently if just a few meters behind)
      state.followingChild = null;
    } else {
      state.carryingChild = null;
    }

    tuckMemberIntoImpala(step.id);
    audio.playWarmChord(step.id === 'jon');
    showSubtitle(step.dropoffLine.speaker, step.dropoffLine.text, 5600);

    // Frame a warm 2.6s cinematic view peeking into the lit station wagon so player sees the child tucked in!
    const isTailgate = step.carEntry === 'tailgate';
    const viewLocal = isTailgate ? new THREE.Vector3(0.15, 1.55, -3.75) : new THREE.Vector3(2.35, 1.48, -0.55);
    const lookLocal = isTailgate ? new THREE.Vector3(0.0, 0.85, -1.55) : new THREE.Vector3(0.0, 0.92, -0.52);
    impala.root.updateMatrixWorld(true);
    state.tuckCamPos.copy(viewLocal).applyMatrix4(impala.root.matrixWorld);
    state.tuckCamLook.copy(lookLocal).applyMatrix4(impala.root.matrixWorld);

    state.phase = 'tucking';
    state.tuckTimer = step.id === 'jon' ? 3.5 : 2.5;
    ui.interactPrompt.classList.add('hidden');

    // Final trip: Mom & Dad climb into the blue Impala too!
    if (step.id === 'jon') {
      tuckMemberIntoImpala('mom');
      tuckMemberIntoImpala('dad');
      family.mom.setHoldingLantern(false);
      family.dad.flashlight.enabled = false;
      impala.setSideDoorOpen(false);
      state.tuckFinishCallback = () => {
        impala.setTailgateOpen(false);
        audio.playCarLatch(true);
        triggerEpilogue();
      };
    } else {
      // Prepare next trip!
      state.tuckFinishCallback = () => {
        if (isTailgate) {
          // Leave tailgate open only if next step is Jon? Actually closing it keeps Katy warm & dry!
          impala.setTailgateOpen(false);
        } else {
          impala.setSideDoorOpen(false);
        }
        audio.playCarLatch(true);

        state.stepIdx++;
        state.subPhase = 'go_to_tent';
        const nextStep = RESCUE_SEQUENCE[state.stepIdx];
        weather.setStormLevel(nextStep.stormLevel);
        tent.setStormWear(nextStep.tentWear);

        // Mom heads back to the beige tent to bundle the next child!
        state.momRole = 'at_tent';
        memberStatus.mom = 'tent';
        placeMemberInTent('mom', 4);
        state.momPos.copy(family.mom.root.position);

        state.phase = 'playing';
        updateFamilyHUD();
        setObjective(`Climb back down the dune for ${nextStep.name} (${nextStep.age})`);
      };
    }

    updateFamilyHUD();
  }
}

function triggerEpilogue() {
  state.phase = 'epilogue';
  ui.hud.classList.add('hidden');
  if (document.pointerLockElement) document.exitPointerLock();

  const mins = Math.floor(state.elapsedSec / 60);
  const secs = Math.floor(state.elapsedSec % 60);
  const timeStr = `${mins}:${secs.toString().padStart(2, '0')}`;

  ui.epilogueStats.innerHTML = `
    <div class="stat-chip"><div class="stat-val">5 / 5</div><div class="stat-lbl">Family Safe</div></div>
    <div class="stat-chip"><div class="stat-val">${timeStr}</div><div class="stat-lbl">Storm Rescue</div></div>
    <div class="stat-chip"><div class="stat-val">0</div><div class="stat-lbl">Jon Wakeups &#128164;</div></div>
  `;
  ui.epilogueOverlay.classList.remove('hidden');
}

// =============================================================================
// 8. MAIN SIMULATION UPDATE LOOP
// =============================================================================
const clock = new THREE.Clock();
const tmpForward = new THREE.Vector3();
const tmpRight = new THREE.Vector3();
const tmpMove = new THREE.Vector3();
const tmpNormal = new THREE.Vector3();
const camTargetPos = new THREE.Vector3();
const camLookTarget = new THREE.Vector3();

function updatePlayerAndAI(dt, time, wState) {
  state.elapsedSec += dt;

  // Arrow-key camera rotation support (for effortless keyboard-only play too!)
  if (keys['ArrowLeft']) state.camYaw += dt * 1.9;
  if (keys['ArrowRight']) state.camYaw -= dt * 1.9;

  // Movement vector relative to camera yaw
  const moveFwd = (keys['KeyW'] || keys['ArrowUp'] ? 1 : 0) - (keys['KeyS'] || keys['ArrowDown'] ? 1 : 0);
  const moveStrafe = (keys['KeyD'] ? 1 : 0) - (keys['KeyA'] ? 1 : 0);
  state.isBracing = Boolean(keys['ShiftLeft'] || keys['ShiftRight']);

  // Track gust bracing stat
  if (wState.gustActive && state.isBracing && state.lastBracedGustId !== state.gustCount) {
    state.gustsBraced++;
    state.lastBracedGustId = state.gustCount;
  }

  tmpForward.set(Math.sin(state.camYaw), 0, Math.cos(state.camYaw));
  tmpRight.set(-Math.cos(state.camYaw), 0, Math.sin(state.camYaw));
  tmpMove.set(0, 0, 0).addScaledVector(tmpForward, moveFwd).addScaledVector(tmpRight, moveStrafe);
  const hasInput = tmpMove.lengthSq() > 0.001;
  if (hasInput) tmpMove.normalize();

  // Sand firmness & Dune slope physics
  const firmness = getSandFirmness(state.dadPos.x, state.dadPos.z);
  getTerrainNormal(state.dadPos.x, state.dadPos.z, tmpNormal);

  // Slope dot product: negative when moving uphill (climbing up toward Impala), positive downhill
  const slopeDot = hasInput ? tmpMove.x * tmpNormal.x + tmpMove.z * tmpNormal.z : 0;
  const uphillPenalty = slopeDot < 0 ? Math.max(0.56, 1.0 + slopeDot * 1.25) : Math.min(1.22, 1.0 + slopeDot * 0.55);

  const carryPenalty = state.carryingChild ? 0.78 : 1.0;
  const sandPenalty = 0.62 + firmness * 0.38;
  const bracePenalty = state.isBracing ? 0.36 : 1.0;

  const baseSpeed = 4.65;
  const targetSpeed = baseSpeed * uphillPenalty * carryPenalty * sandPenalty * bracePenalty;

  // Crosswind push during strong gusts (reduced drastically if bracing OR sheltered by Mom!)
  const distToMom = state.momRole === 'escort_dad' ? state.dadPos.distanceTo(state.momPos) : 99;
  const momShieldBonus = distToMom < 3.2 ? 0.52 : 1.0;
  const exposedFactor = state.dadPos.z > -16.5 && state.dadPos.z < 19.5 ? 1.0 : 0.35;
  const gustPush = wState.gustActive
    ? (state.isBracing ? 0.25 : 2.35) * wState.gustEnvelope * exposedFactor * momShieldBonus
    : 0;

  const desiredVx = tmpMove.x * targetSpeed + wState.windDir2D.x * gustPush;
  const desiredVz = tmpMove.z * targetSpeed + wState.windDir2D.y * gustPush;

  state.dadVel.x = THREE.MathUtils.lerp(state.dadVel.x, desiredVx, dt * 8.0);
  state.dadVel.z = THREE.MathUtils.lerp(state.dadVel.z, desiredVz, dt * 8.0);

  // Apply movement & clamp safely within the Cape Cod dunes playable bowl
  let nextX = Math.max(-24, Math.min(24, state.dadPos.x + state.dadVel.x * dt));
  let nextZ = Math.max(-27.5, Math.min(31.5, state.dadPos.z + state.dadVel.z * dt));

  // Simple collision avoidance with Impala chassis & Tent footprint
  const toImpala = new THREE.Vector3(nextX - IMPALA_POS.x, 0, nextZ - IMPALA_POS.z);
  toImpala.applyAxisAngle(new THREE.Vector3(0, 1, 0), -IMPALA_ROT_Y);
  if (Math.abs(toImpala.x) < 1.38 && Math.abs(toImpala.z) < 2.95) {
    // Push smoothly out of car hull
    if (Math.abs(toImpala.x) / 1.38 > Math.abs(toImpala.z) / 2.95) {
      toImpala.x = Math.sign(toImpala.x || 1) * 1.38;
    } else {
      toImpala.z = Math.sign(toImpala.z || -1) * 2.95;
    }
    toImpala.applyAxisAngle(new THREE.Vector3(0, 1, 0), IMPALA_ROT_Y);
    nextX = IMPALA_POS.x + toImpala.x;
    nextZ = IMPALA_POS.z + toImpala.z;
  }

  // Tent interior solid walls (keep player right at doorway)
  const toTent = new THREE.Vector3(nextX - TENT_POS.x, 0, nextZ - TENT_POS.z);
  if (toTent.length() < 2.45) {
    toTent.normalize().multiplyScalar(2.45);
    nextX = TENT_POS.x + toTent.x;
    nextZ = TENT_POS.z + toTent.z;
  }

  state.dadPos.set(nextX, getTerrainHeight(nextX, nextZ), nextZ);
  family.dad.root.position.copy(state.dadPos);

  const horizSpeed = Math.hypot(state.dadVel.x, state.dadVel.z);
  if (hasInput && state.cameraMode === 'third') {
    const moveYaw = Math.atan2(tmpMove.x, tmpMove.z);
    let diff = moveYaw - state.dadYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    state.dadYaw += diff * Math.min(1, dt * 10);
  } else if (state.cameraMode === 'first') {
    state.dadYaw = state.camYaw;
  }
  family.dad.root.rotation.y = state.dadYaw;

  // Footsteps & wet sand footprints
  if (horizSpeed > 0.45) {
    state.stepDistAccum += horizSpeed * dt;
    if (state.stepDistAccum > 0.72) {
      state.stepDistAccum = 0;
      state.stepLeftFlag = !state.stepLeftFlag;
      audio.playFootstep(firmness);
      world.addFootprint(state.dadPos.x, state.dadPos.z, state.dadYaw, state.stepLeftFlag);
    }
  }

  // Pose Dad realistically
  const dadPose = state.carryingChild
    ? (state.isBracing ? 'carry_brace' : 'carry_walk')
    : state.isBracing
      ? 'brace'
      : 'hold_flashlight';
  family.dad.applyPose(dadPose, dt, horizSpeed, -slopeDot, wState.gustEnvelope * (state.isBracing ? 0.4 : 1.0), time);

  // Animate carried child (especially Jon's peaceful breathing & sleeping!)
  if (state.carryingChild) {
    const childRig = family[state.carryingChild];
    childRig.applyPose(
      state.carryingChild === 'jon' ? 'carried_asleep' : 'carried_awake',
      dt,
      horizSpeed,
      0,
      0,
      time
    );
  }

  // Signature dramatic lightning & thunderclap halfway up the dune while carrying Jon — AND JON DOESN'T WAKE UP!
  if (state.carryingChild === 'jon' && !state.jonThunderMomentFired && state.dadPos.z < 4.5) {
    state.jonThunderMomentFired = true;
    weather.triggerLightning(true);
    showSubtitle(
      'Dad',
      "Whoa — lightning right over the dunes! ...And Jon didn't even flinch. Sound asleep on my shoulder!",
      6000
    );
  }

  // Animate Mike (9) following Dad up the dune on Trip 1
  if (state.followingChild === 'mike') {
    const mPos = family.mike.root.position;
    const targetX = state.dadPos.x - Math.sin(state.dadYaw) * 1.65 + 0.4;
    const targetZ = state.dadPos.z - Math.cos(state.dadYaw) * 1.65;
    const dx = targetX - mPos.x;
    const dz = targetZ - mPos.z;
    const dist = Math.hypot(dx, dz);
    let mSpeed = 0;
    if (dist > 0.55) {
      mSpeed = Math.min(4.2, dist * 1.85);
      mPos.x += (dx / dist) * mSpeed * dt;
      mPos.z += (dz / dist) * mSpeed * dt;
      family.mike.root.rotation.y = Math.atan2(dx, dz);
    }
    mPos.y = getTerrainHeight(mPos.x, mPos.z);
    family.mike.applyPose(wState.gustActive ? 'brace' : 'walk', dt, mSpeed, 0.15, wState.gustEnvelope, time);
  }

  // Animate Mom's Cooperative AI!
  if (state.momRole === 'escort_dad') {
    // Mom stays lovingly right beside Dad to shield Ellen or light the path for Jon!
    const targetX = state.dadPos.x + Math.cos(state.dadYaw) * 1.45;
    const targetZ = state.dadPos.z - Math.sin(state.dadYaw) * 1.45 + 0.25;
    const dx = targetX - state.momPos.x;
    const dz = targetZ - state.momPos.z;
    const dist = Math.hypot(dx, dz);
    let momSpd = 0;
    if (dist > 0.45) {
      momSpd = Math.min(4.6, dist * 2.2);
      state.momPos.x += (dx / dist) * momSpd * dt;
      state.momPos.z += (dz / dist) * momSpd * dt;
      state.momYaw = Math.atan2(dx, dz);
    } else {
      state.momYaw = state.dadYaw;
    }
    state.momPos.y = getTerrainHeight(state.momPos.x, state.momPos.z);
    family.mom.root.position.copy(state.momPos);
    family.mom.root.rotation.y = state.momYaw;
    family.mom.applyPose('shield_child', dt, momSpd, 0.15, wState.gustEnvelope * 0.6, time);
  } else if (state.momRole === 'at_tailgate') {
    // Mom jogs up ahead to the Impala's open tailgate and waits to help tuck Katy in!
    const tg = impala.getTailgateWorldPos();
    const waitX = tg.x + 1.15;
    const waitZ = tg.z + 0.4;
    const dx = waitX - state.momPos.x;
    const dz = waitZ - state.momPos.z;
    const dist = Math.hypot(dx, dz);
    let momSpd = 0;
    if (dist > 0.35) {
      momSpd = Math.min(4.8, 3.8);
      state.momPos.x += (dx / dist) * momSpd * dt;
      state.momPos.z += (dz / dist) * momSpd * dt;
      state.momYaw = Math.atan2(dx, dz);
    } else {
      state.momYaw = Math.atan2(state.dadPos.x - state.momPos.x, state.dadPos.z - state.momPos.z);
    }
    state.momPos.y = getTerrainHeight(state.momPos.x, state.momPos.z);
    family.mom.root.position.copy(state.momPos);
    family.mom.root.rotation.y = state.momYaw;
    family.mom.applyPose('walk', dt, momSpd, 0.1, wState.gustEnvelope * 0.5, time);
  } else if (state.momRole === 'at_tent') {
    family.mom.applyPose('idle', dt, 0, 0, 0, time);
  }

  // Update Dad's Flashlight Beam & Volumetric Cone
  const fl = family.dad.flashlight;
  const beamOn = fl.enabled;
  fl.light.intensity = beamOn ? 32 : 0;
  fl.cone.visible = beamOn && state.cameraMode === 'third';

  const origin = new THREE.Vector3(state.dadPos.x, state.dadPos.y + 1.42, state.dadPos.z);
  const aimDir = new THREE.Vector3(
    Math.sin(state.camYaw) * Math.cos(state.camPitch),
    Math.sin(state.camPitch) - 0.08,
    Math.cos(state.camYaw) * Math.cos(state.camPitch)
  ).normalize();

  fl.light.position.copy(origin).addScaledVector(aimDir, 0.35);
  fl.target.position.copy(origin).addScaledVector(aimDir, 14.0);
  fl.cone.position.copy(fl.light.position);
  fl.cone.lookAt(fl.target.position);

  // Update Active Interaction Prompt & Beacon Ring
  const step = RESCUE_SEQUENCE[state.stepIdx];
  const targetPos = getActiveTargetWorldPos();
  if (step && targetPos) {
    beaconRing.visible = true;
    beaconRing.position.set(targetPos.x, getTerrainHeight(targetPos.x, targetPos.z) + 0.06, targetPos.z);
    const pulse = 0.92 + Math.sin(time * 4.0) * 0.14;
    beaconRing.scale.set(pulse, pulse, 1);

    const dist = Math.hypot(state.dadPos.x - targetPos.x, state.dadPos.z - targetPos.z);
    if (dist <= 3.55) {
      ui.interactText.textContent = state.subPhase === 'go_to_tent' ? step.pickupPrompt : step.dropoffPrompt;
      ui.interactPrompt.classList.remove('hidden');
    } else {
      ui.interactPrompt.classList.add('hidden');
    }
  } else {
    beaconRing.visible = false;
    ui.interactPrompt.classList.add('hidden');
  }

  // Telemetry HUD updates
  const footingPct = Math.round(Math.min(100, Math.max(15, (firmness * 0.72 + (state.isBracing ? 0.38 : 0.18)) * 100)));
  ui.footingFill.style.width = `${footingPct}%`;
  ui.windFill.style.width = `${Math.round(wState.windStrength * 100)}%`;

  if (wState.gustWarning && exposedFactor > 0.5) {
    ui.gustWarning.classList.remove('hidden');
    ui.gustText.textContent = state.isBracing
      ? 'BRACED STEADY AGAINST THE GALE!'
      : wState.gustActive
        ? 'FIERCE WIND GUST — HOLD [SHIFT] TO BRACE!'
        : 'GUST BUILDING — GET READY TO BRACE [SHIFT]';
  } else {
    ui.gustWarning.classList.add('hidden');
  }
}

let prevGustPhase = 'calm';

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(0.05, clock.getDelta());
  const time = clock.elapsedTime;

  const wState = weather.getState();
  if (wState.gustPhase === 'peak' && prevGustPhase !== 'peak') {
    state.gustCount++;
  }
  prevGustPhase = wState.gustPhase;

  // Update simulation by phase
  let focusPos = state.dadPos;
  if (state.phase === 'playing') {
    updatePlayerAndAI(dt, time, wState);
    // Shelter audio factor (slightly muffled near tent or car)
    const distCar = state.dadPos.distanceTo(IMPALA_POS);
    const distTent = state.dadPos.distanceTo(TENT_POS);
    state.shelterFactor = THREE.MathUtils.lerp(
      state.shelterFactor,
      distCar < 4.5 ? 0.25 : distTent < 4.5 ? 0.2 : 0.0,
      dt * 3
    );

    // Camera positioning (3rd Person Over-Shoulder vs 1st Person)
    if (state.cameraMode === 'third') {
      const camDist = 4.65;
      const camHeight = 2.35;
      camTargetPos.set(
        state.dadPos.x - Math.sin(state.camYaw) * camDist * Math.cos(state.camPitch),
        state.dadPos.y + camHeight - Math.sin(state.camPitch) * 2.1,
        state.dadPos.z - Math.cos(state.camYaw) * camDist * Math.cos(state.camPitch)
      );
      // Keep camera safely above the sand dune surface!
      const groundUnderCam = getTerrainHeight(camTargetPos.x, camTargetPos.z) + 0.65;
      if (camTargetPos.y < groundUnderCam) camTargetPos.y = groundUnderCam;

      camera.position.lerp(camTargetPos, Math.min(1, dt * 8.5));
      camLookTarget.set(
        state.dadPos.x + Math.sin(state.camYaw) * 6.5,
        state.dadPos.y + 1.55 + Math.sin(state.camPitch) * 4.5,
        state.dadPos.z + Math.cos(state.camYaw) * 6.5
      );
      camera.lookAt(camLookTarget);
      family.dad.root.visible = true;
    } else {
      // Immersive First-Person view
      camera.position.set(state.dadPos.x, state.dadPos.y + 1.66, state.dadPos.z);
      camLookTarget.set(
        state.dadPos.x + Math.sin(state.camYaw) * 8.0 * Math.cos(state.camPitch),
        state.dadPos.y + 1.66 + Math.sin(state.camPitch) * 8.0,
        state.dadPos.z + Math.cos(state.camYaw) * 8.0 * Math.cos(state.camPitch)
      );
      camera.lookAt(camLookTarget);
      family.dad.root.visible = false;
    }
  } else if (state.phase === 'intro') {
    // Dramatic live hero establishing shot: overlooking the blue Impala & down the dune toward the glowing beige tent!
    focusPos = IMPALA_POS;
    const sway = Math.sin(time * 0.24) * 1.4;
    camera.position.set(4.8 + sway, IMPALA_POS.y + 3.0, IMPALA_POS.z - 5.2);
    camera.lookAt(0.2, IMPALA_POS.y - 1.6, 5.5);
    family.dad.applyPose('hold_flashlight', dt, 0, 0, 0.2, time);
    family.dad.flashlight.light.intensity = 22;
    family.dad.flashlight.cone.visible = true;
    family.dad.flashlight.light.position.set(state.dadPos.x, state.dadPos.y + 1.45, state.dadPos.z + 0.3);
    family.dad.flashlight.target.position.set(1.6, TENT_POS.y + 1.0, TENT_POS.z);
    family.dad.flashlight.cone.position.copy(family.dad.flashlight.light.position);
    family.dad.flashlight.cone.lookAt(family.dad.flashlight.target.position);
  } else if (state.phase === 'tucking') {
    focusPos = IMPALA_POS;
    state.shelterFactor = THREE.MathUtils.lerp(state.shelterFactor, 0.72, dt * 3);
    camera.position.lerp(state.tuckCamPos, Math.min(1, dt * 4.5));
    camera.lookAt(state.tuckCamLook);
    state.tuckTimer -= dt;
    if (state.tuckTimer <= 0 && state.tuckFinishCallback) {
      const cb = state.tuckFinishCallback;
      state.tuckFinishCallback = null;
      cb();
    }
  } else if (state.phase === 'epilogue' || state.phase === 'inspect') {
    focusPos = IMPALA_POS;
    // Cozy muffled rain-on-roof storm audio!
    state.shelterFactor = THREE.MathUtils.lerp(state.shelterFactor, 0.92, dt * 2.0);
    const center = impala.getWorldCenter();
    if (state.phase === 'epilogue') {
      state.inspectYaw += dt * 0.14;
    }
    const r = state.inspectDist;
    const cx = center.x + Math.sin(state.inspectYaw) * Math.cos(state.inspectPitch) * r;
    const cy = Math.max(getTerrainHeight(cx, center.z) + 0.9, center.y + Math.sin(state.inspectPitch) * r);
    const cz = center.z + Math.cos(state.inspectYaw) * Math.cos(state.inspectPitch) * r;
    camera.position.lerp(new THREE.Vector3(cx, cy, cz), Math.min(1, dt * 4.0));
    camera.lookAt(center);
  }

  // Keep tucked-in children gently breathing & sleeping inside the Impala!
  ['mike', 'ellen', 'katy', 'jon', 'mom', 'dad'].forEach((k) => {
    if (memberStatus[k] === 'safe') {
      const slot = impala.getInteriorSlot(k);
      family[k].applyPose(slot.pose, dt, 0, 0, 0, time);
    }
  });

  // Subtle floating "z z" bob on sleeping Jon!
  if (family.jon.sleepSprite) {
    family.jon.sleepSprite.position.y = 0.62 + Math.sin(time * 2.2) * 0.08;
    family.jon.sleepSprite.material.opacity = 0.65 + Math.sin(time * 2.2) * 0.25;
  }

  // Update world, storm weather, hero models & procedural audio
  weather.update(time, dt, focusPos, getTerrainHeight);
  world.update(time, dt, wState.windStrength, wState.windDir2D, wState.lightningIntensity);
  impala.update(time, dt, wState.windStrength);
  tent.update(time, dt, wState.windStrength);

  const oceanProx = Math.max(0, Math.min(1, (focusPos.z + 18) / 42));
  audio.updateAtmosphere(time, wState.windStrength, state.shelterFactor, oceanProx);

  renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

animate();
