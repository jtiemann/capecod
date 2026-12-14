import * as THREE from 'three';
import { createPlaidBlanketTexture, createStripedPajamaTexture, createGlowSpriteTexture } from '../textures.js';

function createHumanRig(spec) {
  const {
    height = 1.75,
    skinColor = '#dfba9a',
    hairColor = '#3a2719',
    coatColor = '#273847',
    coatMap = null,
    pantsColor = '#2f3d4f',
    bootColor = '#1c1c1e',
    blanketMap = null,
    hasHood = false,
    hasTeddy = false,
    eyesClosed = false,
    hairStyle = 'short', // 'short' | 'medium' | 'curly'
  } = spec;

  const scale = height / 1.75;
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.72 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });
  const coatMat = new THREE.MeshStandardMaterial({
    color: coatMap ? '#ffffff' : coatColor,
    map: coatMap,
    roughness: 0.58,
    metalness: 0.05,
  });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.85 });
  const bootMat = new THREE.MeshStandardMaterial({ color: bootColor, roughness: 0.45 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#1b1a19' });

  // Body pivot at pelvis (allows realistic stride lean, crouch, lying down)
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.92 * scale;
  root.add(pelvis);

  // Torso (tapered natural coat silhouette)
  const torsoGroup = new THREE.Group();
  pelvis.add(torsoGroup);

  const torso = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19 * scale, 0.22 * scale, 0.54 * scale, 12),
    coatMat
  );
  torso.position.y = 0.27 * scale;
  torso.scale.set(1.12, 1, 0.72);
  torso.castShadow = true;
  torsoGroup.add(torso);

  // Coat skirt / hem
  const coatHem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21 * scale, 0.24 * scale, 0.22 * scale, 12),
    coatMat
  );
  coatHem.position.y = -0.02 * scale;
  coatHem.scale.set(1.12, 1, 0.74);
  coatHem.castShadow = true;
  torsoGroup.add(coatHem);

  // Optional cozy blanket wrap around toddlers / Ellen
  let blanketWrap = null;
  if (blanketMap) {
    const bMat = new THREE.MeshStandardMaterial({ map: blanketMap, roughness: 0.92 });
    blanketWrap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24 * scale, 0.28 * scale, 0.68 * scale, 12),
      bMat
    );
    blanketWrap.position.y = 0.16 * scale;
    blanketWrap.scale.set(1.12, 1, 0.86);
    blanketWrap.castShadow = true;
    torsoGroup.add(blanketWrap);
  }

  // Head & Neck
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.58 * scale;
  torsoGroup.add(headGroup);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.062 * scale, 0.072 * scale, 0.10 * scale, 8), skinMat);
  neck.position.y = 0.03 * scale;
  headGroup.add(neck);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.135 * scale, 14, 12), skinMat);
  head.position.y = 0.17 * scale;
  head.scale.set(0.92, 1.05, 0.96);
  head.castShadow = true;
  headGroup.add(head);

  // Subtle nose & eyes (closed eyelids for fast-asleep Jon!)
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.02 * scale, 6, 6), skinMat);
  nose.position.set(0, 0.16 * scale, 0.125 * scale);
  headGroup.add(nose);

  [-0.044, 0.044].forEach((ex) => {
    if (eyesClosed) {
      const lid = new THREE.Mesh(new THREE.BoxGeometry(0.032 * scale, 0.009 * scale, 0.01 * scale), eyeMat);
      lid.position.set(ex * scale, 0.185 * scale, 0.122 * scale);
      headGroup.add(lid);
    } else {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014 * scale, 6, 6), eyeMat);
      eye.position.set(ex * scale, 0.185 * scale, 0.12 * scale);
      headGroup.add(eye);
    }
  });

  // Hair cap
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.143 * scale, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62),
    hairMat
  );
  hairCap.position.set(0, 0.185 * scale, -0.01 * scale);
  headGroup.add(hairCap);

  if (hairStyle === 'medium') {
    const sideHairL = new THREE.Mesh(new THREE.BoxGeometry(0.05 * scale, 0.20 * scale, 0.14 * scale), hairMat);
    sideHairL.position.set(-0.115 * scale, 0.11 * scale, -0.02 * scale);
    const sideHairR = sideHairL.clone();
    sideHairR.position.x = 0.115 * scale;
    const backHair = new THREE.Mesh(new THREE.BoxGeometry(0.22 * scale, 0.22 * scale, 0.07 * scale), hairMat);
    backHair.position.set(0, 0.10 * scale, -0.11 * scale);
    headGroup.add(sideHairL, sideHairR, backHair);
  } else if (hairStyle === 'curly') {
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.055 * scale, 8, 8), hairMat);
      puff.position.set(Math.cos(a) * 0.11 * scale, 0.21 * scale, Math.sin(a) * 0.10 * scale - 0.02 * scale);
      headGroup.add(puff);
    }
  }

  // Optional rain hood (for Mom & Ellen)
  if (hasHood) {
    const hood = new THREE.Mesh(
      new THREE.SphereGeometry(0.165 * scale, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.65),
      coatMat
    );
    hood.position.set(0, 0.18 * scale, -0.02 * scale);
    hood.rotation.x = -0.22;
    headGroup.add(hood);
  }

  // Arms (pivoted at shoulders)
  function buildArm(sideSign) {
    const shoulder = new THREE.Group();
    shoulder.position.set(sideSign * 0.24 * scale, 0.49 * scale, 0);
    torsoGroup.add(shoulder);

    const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.058 * scale, 0.052 * scale, 0.30 * scale, 8), coatMat);
    upper.position.y = -0.14 * scale;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.28 * scale;
    shoulder.add(elbow);

    const fore = new THREE.Mesh(new THREE.CylinderGeometry(0.05 * scale, 0.044 * scale, 0.27 * scale, 8), coatMat);
    fore.position.y = -0.12 * scale;
    fore.castShadow = true;
    elbow.add(fore);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.046 * scale, 8, 8), skinMat);
    hand.position.y = -0.27 * scale;
    elbow.add(hand);

    return { shoulder, elbow, hand };
  }

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Optional plush teddy bear held by 7-year-old Ellen!
  if (hasTeddy) {
    const bearMat = new THREE.MeshStandardMaterial({ color: '#8f5d38', roughness: 0.95 });
    const bear = new THREE.Group();
    bear.position.set(0.02 * scale, -0.25 * scale, 0.08 * scale);
    const bBody = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), bearMat);
    const bHead = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), bearMat);
    bHead.position.y = 0.11;
    const earL = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), bearMat);
    earL.position.set(-0.05, 0.16, 0);
    const earR = earL.clone();
    earR.position.x = 0.05;
    bear.add(bBody, bHead, earL, earR);
    leftArm.elbow.add(bear);
  }

  // Legs (pivoted at hips)
  function buildLeg(sideSign) {
    const hip = new THREE.Group();
    hip.position.set(sideSign * 0.105 * scale, 0.0, 0);
    pelvis.add(hip);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * scale, 0.062 * scale, 0.44 * scale, 8), pantsMat);
    thigh.position.y = -0.22 * scale;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.44 * scale;
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CylinderGeometry(0.058 * scale, 0.05 * scale, 0.42 * scale, 8), pantsMat);
    shin.position.y = -0.20 * scale;
    shin.castShadow = true;
    knee.add(shin);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11 * scale, 0.10 * scale, 0.22 * scale), bootMat);
    boot.position.set(0, -0.42 * scale, 0.04 * scale);
    boot.castShadow = true;
    knee.add(boot);

    return { hip, knee };
  }

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Carrying anchor on chest/shoulder (for Dad cradling Ellen, Katy, or Jon)
  const carryAnchor = new THREE.Group();
  carryAnchor.position.set(0.04 * scale, 0.28 * scale, 0.29 * scale);
  torsoGroup.add(carryAnchor);

  let walkCycle = 0;

  function applyPose(pose, dt, speed = 0, slopePitch = 0, windLean = 0, time = 0) {
    // Reset default base transform
    pelvis.position.y = 0.92 * scale;
    pelvis.rotation.set(0, 0, 0);
    torsoGroup.rotation.set(0, 0, 0);
    headGroup.rotation.set(0, 0, 0);

    if (pose === 'lying_sleep') {
      // Snuggled lying down horizontally on the Impala rear cargo bed!
      pelvis.position.y = 0.16 * scale;
      pelvis.rotation.set(-Math.PI / 2, 0, 0);
      leftLeg.hip.rotation.set(0.15, 0, 0.08);
      rightLeg.hip.rotation.set(0.22, 0, -0.06);
      leftLeg.knee.rotation.set(0.28, 0, 0);
      rightLeg.knee.rotation.set(0.32, 0, 0);
      leftArm.shoulder.rotation.set(-0.4, 0, -0.25);
      rightArm.shoulder.rotation.set(-0.35, 0, 0.25);
      leftArm.elbow.rotation.set(-0.85, 0, 0);
      rightArm.elbow.rotation.set(-0.9, 0, 0);
      // Soft peaceful slow sleeping breath!
      const breath = Math.sin(time * 1.65) * 0.035;
      torsoGroup.scale.set(1 + breath * 0.5, 1, 1 + breath);
      headGroup.rotation.set(0.12, 0.28, 0.16);
      return;
    }

    torsoGroup.scale.set(1, 1, 1);

    if (pose === 'seated_sleep' || pose === 'seated_awake') {
      pelvis.position.y = 0.12 * scale;
      leftLeg.hip.rotation.set(-1.35, 0, 0.05);
      rightLeg.hip.rotation.set(-1.35, 0, -0.05);
      leftLeg.knee.rotation.set(1.25, 0, 0);
      rightLeg.knee.rotation.set(1.25, 0, 0);
      leftArm.shoulder.rotation.set(-0.45, 0, 0.1);
      rightArm.shoulder.rotation.set(-0.45, 0, -0.1);
      leftArm.elbow.rotation.set(-0.9, 0, 0);
      rightArm.elbow.rotation.set(-0.9, 0, 0);
      if (pose === 'seated_sleep') {
        torsoGroup.rotation.z = 0.16;
        headGroup.rotation.set(0.25, 0.1, 0.22);
      } else {
        headGroup.rotation.set(0.02, Math.sin(time * 0.7) * 0.12, 0);
      }
      return;
    }

    if (pose === 'carried_asleep') {
      // Jon! Completely limp, head resting peacefully on Dad's shoulder, fast asleep!
      pelvis.position.y = 0.0;
      torsoGroup.rotation.set(0.18, 0, 0.12);
      headGroup.rotation.set(0.32, -0.28, 0.34); // Heavy sleepy head resting on Dad's shoulder!
      leftLeg.hip.rotation.set(-0.55, 0, 0.18);
      rightLeg.hip.rotation.set(-0.48, 0, -0.16);
      leftLeg.knee.rotation.set(0.75, 0, 0);
      rightLeg.knee.rotation.set(0.68, 0, 0);
      leftArm.shoulder.rotation.set(-0.8, 0, -0.3);
      rightArm.shoulder.rotation.set(-0.6, 0, 0.25);
      leftArm.elbow.rotation.set(-0.4, 0, 0);
      rightArm.elbow.rotation.set(-0.5, 0, 0);
      const breath = Math.sin(time * 1.5) * 0.04;
      torsoGroup.scale.set(1 + breath * 0.4, 1, 1 + breath);
      return;
    }

    if (pose === 'carried_awake') {
      // Katy / Ellen clinging gently around Dad's shoulder, glancing around at the storm!
      pelvis.position.y = 0.0;
      torsoGroup.rotation.set(0.12, 0, 0.04);
      headGroup.rotation.set(-0.04, Math.sin(time * 1.3) * 0.24, 0.06);
      leftLeg.hip.rotation.set(-0.75, 0, 0.22);
      rightLeg.hip.rotation.set(-0.75, 0, -0.22);
      leftLeg.knee.rotation.set(0.95, 0, 0);
      rightLeg.knee.rotation.set(0.95, 0, 0);
      leftArm.shoulder.rotation.set(-1.35, 0, -0.2);
      rightArm.shoulder.rotation.set(-1.35, 0, 0.2);
      leftArm.elbow.rotation.set(-0.7, 0, 0);
      rightArm.elbow.rotation.set(-0.7, 0, 0);
      return;
    }

    // Standing / Walking / Bracing / Carrying-Walk
    const isMoving = speed > 0.15;
    if (isMoving) {
      walkCycle += dt * (3.6 + speed * 1.35);
    } else {
      walkCycle = THREE.MathUtils.lerp(walkCycle, Math.round(walkCycle / Math.PI) * Math.PI, dt * 6);
    }

    const strideAmp = isMoving ? Math.min(0.62, speed * 0.16) : 0;
    const bob = isMoving ? Math.abs(Math.sin(walkCycle)) * 0.055 * scale : Math.sin(time * 2.1) * 0.008;
    const braceCrouch = pose === 'brace' ? 0.14 * scale : 0;

    pelvis.position.y = 0.92 * scale + bob - braceCrouch;
    torsoGroup.rotation.x =
      (pose === 'brace' ? 0.34 : 0.08 + Math.max(0, slopePitch) * 0.38) +
      (isMoving ? 0.06 : 0);
    torsoGroup.rotation.z = windLean * 0.16;

    // Legs stride
    const s = Math.sin(walkCycle);
    leftLeg.hip.rotation.x = s * strideAmp - (pose === 'brace' ? 0.35 : 0);
    rightLeg.hip.rotation.x = -s * strideAmp + (pose === 'brace' ? 0.22 : 0);
    leftLeg.knee.rotation.x = Math.max(0, -s) * strideAmp * 0.9 + (pose === 'brace' ? 0.42 : 0);
    rightLeg.knee.rotation.x = Math.max(0, s) * strideAmp * 0.9 + (pose === 'brace' ? 0.32 : 0);

    // Arms
    if (pose === 'carry_walk' || pose === 'carry_brace') {
      // Both arms wrapped securely forward cradling the child!
      leftArm.shoulder.rotation.set(-0.88, 0, 0.32);
      rightArm.shoulder.rotation.set(-0.88, 0, -0.32);
      leftArm.elbow.rotation.set(-1.12, 0.35, 0);
      rightArm.elbow.rotation.set(-1.12, -0.35, 0);
      headGroup.rotation.x = 0.14; // Looking protectively down/ahead
    } else if (pose === 'hold_flashlight') {
      leftArm.shoulder.rotation.set(-s * strideAmp * 0.7, 0, 0.08);
      leftArm.elbow.rotation.set(-0.35, 0, 0);
      // Right arm holds D-cell flashlight forward!
      rightArm.shoulder.rotation.set(-0.92, 0, -0.06);
      rightArm.elbow.rotation.set(-0.35, 0, 0);
    } else if (pose === 'shield_child') {
      // Mom leaning over / holding poncho & lantern to shield against rain!
      leftArm.shoulder.rotation.set(-1.15, 0, 0.25);
      leftArm.elbow.rotation.set(-0.55, 0, 0);
      rightArm.shoulder.rotation.set(-0.82, 0, -0.12);
      rightArm.elbow.rotation.set(-0.45, 0, 0);
    } else {
      leftArm.shoulder.rotation.set(-s * strideAmp * 0.75, 0, 0.08);
      rightArm.shoulder.rotation.set(s * strideAmp * 0.75, 0, -0.08);
      leftArm.elbow.rotation.set(-0.28, 0, 0);
      rightArm.elbow.rotation.set(-0.28, 0, 0);
    }
  }

  return {
    root,
    pelvis,
    torsoGroup,
    headGroup,
    leftArm,
    rightArm,
    carryAnchor,
    applyPose,
  };
}

export function createFamilyCast(scene) {
  const plaidKaty = createPlaidBlanketTexture('#a8465a', '#f2dec2', '#473147');
  const plaidJon = createPlaidBlanketTexture('#2d547a', '#e8d49b', '#263a4f');
  const plaidEllen = createPlaidBlanketTexture('#c78b30', '#f5ead0', '#5e4326');
  const stripedPjs = createStripedPajamaTexture();
  const flannelMike = createPlaidBlanketTexture('#9c2c2c', '#d4b483', '#1f2e42');

  // 1. DAD (Player)
  const dad = createHumanRig({
    height: 1.82,
    skinColor: '#dcb391',
    hairColor: '#2d2016',
    coatColor: '#233540', // Weathered dark coastal rain jacket
    pantsColor: '#293545',
    bootColor: '#1a1715',
    hairStyle: 'short',
  });
  scene.add(dad.root);

  // Vintage Chrome D-Cell Flashlight in Dad's right hand (also shifts to chest clip when carrying!)
  const flashlightGroup = new THREE.Group();
  const flashBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.026, 0.24, 10),
    new THREE.MeshStandardMaterial({ color: '#bfc7cc', metalness: 0.85, roughness: 0.25 })
  );
  flashBody.rotation.x = Math.PI / 2;
  const flashLens = new THREE.Mesh(
    new THREE.CircleGeometry(0.032, 10),
    new THREE.MeshBasicMaterial({ color: '#fff3c4' })
  );
  flashLens.position.z = 0.122;
  flashlightGroup.add(flashBody, flashLens);
  flashlightGroup.position.set(0, -0.27, 0.06);
  dad.rightArm.elbow.add(flashlightGroup);

  // Dad's real SpotLight beam (parented to scene so aim stays buttery-smooth with camera!)
  const flashLight = new THREE.SpotLight('#fff0cc', 28, 42, Math.PI / 4.4, 0.58, 1.3);
  flashLight.castShadow = true;
  flashLight.shadow.mapSize.set(1024, 1024);
  flashLight.shadow.bias = -0.0008;
  const flashTarget = new THREE.Object3D();
  scene.add(flashLight, flashTarget);
  flashLight.target = flashTarget;

  // Soft volumetric flashlight mist cone (smooth Fresnel edge & distance fade — zero hard rim!)
  const fConeGeo = new THREE.ConeGeometry(1.9, 11.5, 32, 1, true);
  fConeGeo.translate(0, -5.75, 0);
  fConeGeo.rotateX(-Math.PI / 2);
  const fConeMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color('#ffecc4') },
      uOpacity: { value: 0.095 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vViewDir;
      void main() {
        float edge = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 2.5);
        float axial = smoothstep(0.0, 0.9, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        gl_FragColor = vec4(uColor, edge * axial * uOpacity);
      }
    `,
  });
  const flashCone = new THREE.Mesh(fConeGeo, fConeMat);
  scene.add(flashCone);

  dad.flashlight = { light: flashLight, target: flashTarget, cone: flashCone, enabled: true };

  // 2. MOM (Cooperative Partner in classic yellow-ochre rain slicker)
  const mom = createHumanRig({
    height: 1.66,
    skinColor: '#e4be9e',
    hairColor: '#4e2e1d',
    coatColor: '#c9942a', // Classic warm yellow New England rain slicker!
    pantsColor: '#2c3a4d',
    bootColor: '#2b241c',
    hasHood: true,
    hairStyle: 'medium',
  });
  scene.add(mom.root);

  // Mom's warm hand lantern (lights up when she joins Dad on the final climbs!)
  const momLanternLight = new THREE.PointLight('#ffb152', 0, 12, 1.6);
  momLanternLight.position.set(0.28, 1.15, 0.25);
  mom.root.add(momLanternLight);

  const momLanternMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(0.075, 0.085, 0.22, 10),
    new THREE.MeshBasicMaterial({ color: '#ffe5a3' })
  );
  momLanternMesh.position.set(0, -0.32, 0.06);
  momLanternMesh.visible = false;
  mom.rightArm.elbow.add(momLanternMesh);
  mom.setHoldingLantern = (holding) => {
    momLanternMesh.visible = holding;
    momLanternLight.intensity = holding ? 7.5 : 0;
  };

  // 3. MIKE (Age 9 — brave older brother in red plaid flannel jacket)
  const mike = createHumanRig({
    height: 1.34,
    skinColor: '#e0b896',
    hairColor: '#3d2818',
    coatMap: flannelMike,
    pantsColor: '#2d3e56',
    bootColor: '#c8c4b8', // Sneakers!
    hairStyle: 'short',
  });
  scene.add(mike.root);

  // 4. ELLEN (Age 7 — clutching her little teddy bear, wrapped in warm blanket/poncho)
  const ellen = createHumanRig({
    height: 1.20,
    skinColor: '#e6bfa0',
    hairColor: '#5c3820',
    coatColor: '#d9a441',
    blanketMap: plaidEllen,
    pantsColor: '#6d8ca8',
    bootColor: '#47362b',
    hasHood: true,
    hasTeddy: true,
    hairStyle: 'medium',
  });
  scene.add(ellen.root);

  // 5. KATY (Age 3, Twin — curly hair, rose pajamas & cozy plaid quilt)
  const katy = createHumanRig({
    height: 0.92,
    skinColor: '#ebc6a8',
    hairColor: '#664024',
    coatColor: '#d699a3',
    blanketMap: plaidKaty,
    pantsColor: '#d699a3',
    bootColor: '#e0d5c8',
    hairStyle: 'curly',
  });
  scene.add(katy.root);

  // 6. JON (Age 3, Twin — striped pajamas, cozy quilt, EYES CLOSED — FAST ASLEEP!)
  const jon = createHumanRig({
    height: 0.92,
    skinColor: '#ebc6a8',
    hairColor: '#6e4e2e',
    coatMap: stripedPjs,
    blanketMap: plaidJon,
    pantsColor: '#7699bd',
    bootColor: '#dbe5ef',
    eyesClosed: true,
    hairStyle: 'short',
  });
  scene.add(jon.root);

  // Floating subtle warm "z z" sprite above Jon when sleeping (subtle & charming, toggleable!)
  const zCanvas = document.createElement('canvas');
  zCanvas.width = 128;
  zCanvas.height = 128;
  const zCtx = zCanvas.getContext('2d');
  zCtx.font = 'bold 54px Georgia, serif';
  zCtx.fillStyle = 'rgba(255, 236, 185, 0.9)';
  zCtx.textAlign = 'center';
  zCtx.fillText('z', 54, 72);
  zCtx.font = 'bold 34px Georgia, serif';
  zCtx.fillText('z', 86, 46);
  const zTex = new THREE.CanvasTexture(zCanvas);
  const jonSleepSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: zTex, transparent: true, opacity: 0.0, depthTest: false })
  );
  jonSleepSprite.scale.set(0.42, 0.42, 1);
  jonSleepSprite.position.set(0.18, 0.85, 0.0);
  jon.headGroup.add(jonSleepSprite);
  jon.sleepSprite = jonSleepSprite;

  return { dad, mom, mike, ellen, katy, jon };
}
