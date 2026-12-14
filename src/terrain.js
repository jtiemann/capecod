import * as THREE from 'three';
import { createSandTextures, createWeatheredWoodTexture, createGlowSpriteTexture } from './textures.js';

export const IMPALA_POS = new THREE.Vector3(-0.4, 0, -21.8);
export const IMPALA_ROT_Y = 0.28; // Angled slightly so headlights sweep down-right across the dune crest
export const TENT_POS = new THREE.Vector3(1.6, 0, 22.2);
export const TENT_ROT_Y = Math.PI + 0.12; // Doorway faces back up the dune toward the trail

// Winding coastal trail center X as a function of Z (-18 top -> +22 bottom)
export function getTrailCenterX(z) {
  if (z <= -18) return 0;
  if (z >= 22.5) return TENT_POS.x;
  const t = (z + 18) / 40.5; // 0 at top -> 1 at tent
  // Gentle natural S-curve weaving between dune shoulders
  return Math.sin(t * Math.PI * 2.0) * 3.8 + t * TENT_POS.x;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

// Deterministic continuous terrain height across the Cape Cod dunes
export function getTerrainHeight(x, z) {
  // 1. Base dune profile along Z:
  //    Upper turnout ridge (z < -17): y ~ 11.2
  //    Main dune slope (z: -17 to +17): smooth steep descent to y ~ 1.85
  //    Campsite hollow (z: +17 to +27): sheltered bowl y ~ 1.8
  //    Outer seaward dune ridge (z ~ +34): rises to y ~ 4.4
  //    Beach slope to Atlantic (z > 36): drops to sea level y = -0.8
  const descentT = smoothstep(-17.5, 17.5, z);
  let y = 11.2 - descentT * 9.35;

  // Seaward protective dune ridge beyond campsite
  const ridgeBell = Math.exp(-Math.pow((z - 34.5) / 5.8, 2));
  y += ridgeBell * 2.95;

  // Slope down to Atlantic ocean surf beyond outer ridge
  const beachDrop = smoothstep(35.0, 50.0, z);
  y -= beachDrop * 3.4;

  // 2. Sculpted organic coastal dune undulations (multi-frequency dunes)
  const duneUndulation =
    Math.sin(x * 0.085 + z * 0.055) * 1.45 +
    Math.cos(x * 0.14 - z * 0.09) * 0.85 +
    Math.sin(x * 0.23 + z * 0.18) * 0.32;

  // Lateral dune bowls: rise naturally to either side of the trail so the campsite sits in a hollow
  const trailX = getTrailCenterX(z);
  const distFromTrail = Math.abs(x - trailX);
  const canyonWall = smoothstep(3.5, 22.0, distFromTrail) * 3.4;

  // Suppress undulations on the flat upper parking turnout and tent pad
  const turnoutFlat = 1.0 - smoothstep(-28, -16.5, z) * 0.0; // handled below
  const inTurnout = smoothstep(-32, -26, z) * (1.0 - smoothstep(-19.5, -15.5, z)) * (1.0 - smoothstep(4.5, 11.5, Math.abs(x)));
  const distToTent = Math.hypot(x - TENT_POS.x, z - TENT_POS.z);
  const inTentPad = 1.0 - smoothstep(2.8, 6.8, distToTent);

  // Subtle carved depression along the worn sandy trail
  const trailGroove = (1.0 - smoothstep(0.0, 3.2, distFromTrail)) * smoothstep(-17, -14, z) * (1.0 - smoothstep(18, 22, z));

  const naturalNoiseFactor = (1.0 - inTurnout * 0.96) * (1.0 - inTentPad * 0.94);
  y += (duneUndulation + canyonWall * (1.0 - smoothstep(34, 46, z))) * naturalNoiseFactor;
  y -= trailGroove * 0.38;

  // Gentle back-slope behind the turnout (north/landward side)
  if (z < -26) {
    y -= smoothstep(-26, -48, z) * 3.5;
  }

  return y;
}

// Surface normal via central differences
export function getTerrainNormal(x, z, target = new THREE.Vector3()) {
  const eps = 0.25;
  const hL = getTerrainHeight(x - eps, z);
  const hR = getTerrainHeight(x + eps, z);
  const hD = getTerrainHeight(x, z - eps);
  const hU = getTerrainHeight(x, z + eps);
  return target.set(hL - hR, 2 * eps, hD - hU).normalize();
}

// 1.0 = firm damp packed sand / turnout, 0.35 = soft loose drift sand that bogs boots down
export function getSandFirmness(x, z) {
  if (z <= -16.5 && Math.abs(x) < 7.5) return 1.0; // Turnout
  if (Math.hypot(x - TENT_POS.x, z - TENT_POS.z) < 4.5) return 0.95; // Campsite pad

  const trailX = getTrailCenterX(z);
  const dist = Math.abs(x - trailX);
  const onTrail = 1.0 - smoothstep(1.4, 3.8, dist);

  // A couple of loose wind-drifted sand tongues encroaching across parts of the slope
  const driftPatch =
    Math.exp(-Math.pow((z + 5) / 3.5, 2) - Math.pow((x - (trailX + 1.8)) / 2.8, 2)) * 0.45 +
    Math.exp(-Math.pow((z - 8) / 3.8, 2) - Math.pow((x - (trailX - 1.9)) / 2.8, 2)) * 0.45;

  return Math.max(0.35, Math.min(1.0, 0.38 + onTrail * 0.62 - driftPatch));
}

export function buildCapeCodWorld(scene) {
  // Resolve exact ground heights for hero landmarks
  IMPALA_POS.y = getTerrainHeight(IMPALA_POS.x, IMPALA_POS.z);
  TENT_POS.y = getTerrainHeight(TENT_POS.x, TENT_POS.z);

  const worldGroup = new THREE.Group();
  scene.add(worldGroup);

  // 1. Sculpted Dune Terrain Mesh with vertex colors (packed wet trail vs pale loose sand)
  const width = 140;
  const depth = 120;
  const segX = 160;
  const segZ = 150;
  const terrainGeo = new THREE.PlaneGeometry(width, depth, segX, segZ);
  terrainGeo.rotateX(-Math.PI / 2);

  const pos = terrainGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cFirm = new THREE.Color('#6f6454');   // Darker rain-soaked packed trail/turnout sand
  const cLoose = new THREE.Color('#b6a58b');  // Lighter wind-drifted dry-ish dune crest sand
  const cWetBeach = new THREE.Color('#46423d'); // Dark wet surf-zone sand
  const tmpColor = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    // Shift Z so terrain spans -45 (behind car) to +75 (into ocean)
    const vz = pos.getZ(i) + 15;
    pos.setZ(i, vz);
    const vy = getTerrainHeight(vx, vz);
    pos.setY(i, vy);

    const firmness = getSandFirmness(vx, vz);
    tmpColor.copy(cLoose).lerp(cFirm, firmness * 0.85);
    if (vz > 39) {
      const beachMix = smoothstep(39, 46, vz);
      tmpColor.lerp(cWetBeach, beachMix);
    }
    // Subtle micro-variation
    const vMod = 0.94 + 0.12 * Math.sin(vx * 0.45 + vz * 0.37);
    colors[i * 3] = tmpColor.r * vMod;
    colors[i * 3 + 1] = tmpColor.g * vMod;
    colors[i * 3 + 2] = tmpColor.b * vMod;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const sandTex = createSandTextures();
  const terrainMat = new THREE.MeshStandardMaterial({
    map: sandTex.map,
    bumpMap: sandTex.bumpMap,
    bumpScale: 0.18,
    roughnessMap: sandTex.roughnessMap,
    roughness: 0.78,
    metalness: 0.04,
    vertexColors: true,
  });

  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  worldGroup.add(terrainMesh);

  // 2. Classic Cape Cod Wooden Snow-Fence along upper turnout edge + Leaning Trail Posts
  const woodTex = createWeatheredWoodTexture();
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodTex,
    roughness: 0.9,
    metalness: 0.02,
  });
  const reflectorMat = new THREE.MeshStandardMaterial({
    color: '#ffe29a',
    emissive: '#ffaa33',
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.3,
  });

  // Upper turnout snow fence (left & right wings leaving a 4.5m path opening at x=0)
  const fenceGroup = new THREE.Group();
  const buildFenceSegment = (startX, endX, zPos) => {
    const slatGeo = new THREE.BoxGeometry(0.08, 1.05, 0.025);
    const postGeo = new THREE.CylinderGeometry(0.055, 0.065, 1.35, 6);
    const dir = Math.sign(endX - startX);
    const len = Math.abs(endX - startX);
    const slatCount = Math.floor(len / 0.19);

    for (let i = 0; i <= slatCount; i++) {
      const fx = startX + dir * i * 0.19;
      const fz = zPos + Math.sin(fx * 0.25) * 0.4;
      const fy = getTerrainHeight(fx, fz);
      const slat = new THREE.Mesh(slatGeo, woodMat);
      slat.position.set(fx, fy + 0.48, fz);
      slat.rotation.z = (Math.sin(i * 1.7) * 0.07);
      slat.rotation.x = 0.06;
      slat.castShadow = true;
      slat.receiveShadow = true;
      fenceGroup.add(slat);

      if (i % 10 === 0) {
        const post = new THREE.Mesh(postGeo, woodMat);
        post.position.set(fx, fy + 0.56, fz - 0.04);
        post.castShadow = true;
        fenceGroup.add(post);
      }
    }
  };
  buildFenceSegment(-16, -2.5, -17.6);
  buildFenceSegment(2.6, 16, -17.6);
  worldGroup.add(fenceGroup);

  // Leaning trail guide posts with reflectors down the dune path
  const trailPostGeo = new THREE.CylinderGeometry(0.05, 0.065, 1.15, 7);
  const reflectorGeo = new THREE.BoxGeometry(0.11, 0.07, 0.11);
  for (let z = -15.5; z <= 17.5; z += 4.6) {
    const side = Math.round(z) % 2 === 0 ? -1 : 1;
    const cx = getTrailCenterX(z);
    const px = cx + side * 2.35;
    const py = getTerrainHeight(px, z);

    const postGroup = new THREE.Group();
    postGroup.position.set(px, py, z);
    postGroup.rotation.z = side * 0.12 + Math.sin(z) * 0.06;
    postGroup.rotation.x = 0.08;

    const post = new THREE.Mesh(trailPostGeo, woodMat);
    post.position.y = 0.45;
    post.castShadow = true;
    postGroup.add(post);

    const refl = new THREE.Mesh(reflectorGeo, reflectorMat);
    refl.position.y = 0.88;
    postGroup.add(refl);

    worldGroup.add(postGroup);
  }

  // 3. Instanced Whipping American Beachgrass (Ammophila) across the dunes
  const grassCount = 3400;
  // Slimmer, authentic tapering marram grass blades
  const bladeGeo = new THREE.PlaneGeometry(0.085, 0.88, 1, 5);
  bladeGeo.translate(0, 0.44, 0);
  const bPos = bladeGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const by = bPos.getY(i);
    const ratio = by / 0.88;
    // Taper to pointed tip and curve organically
    bPos.setX(i, bPos.getX(i) * (1.0 - ratio * 0.88));
    bPos.setZ(i, ratio * ratio * 0.24);
  }
  bladeGeo.computeVertexNormals();

  const grassMat = new THREE.MeshStandardMaterial({
    color: '#4f5e42',
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  // Custom vertex shader injection for real-time storm-wind bending!
  const grassUniforms = {
    uTime: { value: 0 },
    uWindStrength: { value: 0.5 },
    uWindDir: { value: new THREE.Vector2(0.85, -0.52) },
  };
  grassMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = grassUniforms.uTime;
    shader.uniforms.uWindStrength = grassUniforms.uWindStrength;
    shader.uniforms.uWindDir = grassUniforms.uWindDir;
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
         uniform float uTime;
         uniform float uWindStrength;
         uniform vec2 uWindDir;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float hFactor = clamp(position.y / 0.85, 0.0, 1.0);
         float bend = hFactor * hFactor;
         vec3 worldInst = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
         float flutter = sin(uTime * (4.5 + uWindStrength * 6.0) + worldInst.x * 0.7 + worldInst.z * 0.55) * 0.22
                       + sin(uTime * 11.0 + worldInst.x * 1.9) * 0.08 * uWindStrength;
         float push = (0.18 + uWindStrength * 0.58 + flutter) * bend;
         transformed.x += uWindDir.x * push;
         transformed.z += uWindDir.y * push;
         transformed.y -= abs(push) * 0.34 * bend;`
      );
  };

  const grassMesh = new THREE.InstancedMesh(bladeGeo, grassMat, grassCount);
  grassMesh.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const grassColor = new THREE.Color();
  let placed = 0;
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Place clusters naturally on dune shoulders, outer ridge, and fence edges (avoiding trail, turnout & tent)
  while (placed < grassCount) {
    const gx = (rand() - 0.5) * 86;
    const gz = -28 + rand() * 68;

    // Exclude parking turnout, worn trail, tent hollow, and wet ocean beach
    if (gz < -16.2 && Math.abs(gx) < 7.8) continue;
    if (Math.hypot(gx - TENT_POS.x, gz - TENT_POS.z) < 4.9) continue;
    const trailDist = Math.abs(gx - getTrailCenterX(gz));
    if (gz > -18 && gz < 24 && trailDist < 2.15) continue;
    if (gz > 38.5) continue;

    // Higher density on dune flanks & outer ridge
    const clumpSize = 4 + Math.floor(rand() * 7);
    for (let c = 0; c < clumpSize && placed < grassCount; c++) {
      const ox = gx + (rand() - 0.5) * 1.15;
      const oz = gz + (rand() - 0.5) * 1.15;
      const oy = getTerrainHeight(ox, oz);
      if (oy < 0.8) continue;

      dummy.position.set(ox, oy - 0.05, oz);
      dummy.rotation.set(
        (rand() - 0.5) * 0.25,
        rand() * Math.PI * 2,
        (rand() - 0.5) * 0.25
      );
      const scale = 0.65 + rand() * 0.78;
      dummy.scale.set(scale * (0.8 + rand() * 0.5), scale, scale);
      dummy.updateMatrix();
      grassMesh.setMatrixAt(placed, dummy.matrix);

      // Authentic coastal olive / straw-green variation
      grassColor.setHSL(0.2 + (rand() - 0.5) * 0.07, 0.22 + rand() * 0.14, 0.24 + rand() * 0.14);
      grassMesh.setColorAt(placed, grassColor);
      placed++;
    }
  }
  grassMesh.instanceMatrix.needsUpdate = true;
  if (grassMesh.instanceColor) grassMesh.instanceColor.needsUpdate = true;
  worldGroup.add(grassMesh);

  // 4. Churning Nighttime Atlantic Ocean beyond the outer dune ridge
  const oceanGeo = new THREE.PlaneGeometry(340, 220, 72, 48);
  oceanGeo.rotateX(-Math.PI / 2);
  const oceanUniforms = {
    uTime: { value: 0 },
    uStorm: { value: 0.6 },
    uLightning: { value: 0.0 },
  };
  const oceanMat = new THREE.ShaderMaterial({
    uniforms: oceanUniforms,
    vertexShader: `
      uniform float uTime;
      uniform float uStorm;
      varying float vWaveH;
      varying vec2 vUv;
      varying float vDist;
      void main() {
        vUv = uv;
        vec3 p = position;
        float w1 = sin(p.z * 0.19 - uTime * 2.4 + p.x * 0.04) * (0.55 + uStorm * 0.45);
        float w2 = sin(p.z * 0.41 - uTime * 3.6 - p.x * 0.11) * (0.28 + uStorm * 0.22);
        float w3 = cos(p.x * 0.26 + p.z * 0.22 + uTime * 2.1) * 0.18;
        p.y += w1 + w2 + w3;
        vWaveH = w1 + w2 + w3;
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        vDist = -mvPos.z;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uLightning;
      varying float vWaveH;
      varying vec2 vUv;
      varying float vDist;
      void main() {
        // Deep Atlantic slate-indigo night water
        vec3 deepCol = vec3(0.025, 0.045, 0.075);
        vec3 crestCol = vec3(0.11, 0.16, 0.21);
        vec3 foamCol = vec3(0.42, 0.48, 0.54);

        float crest = smoothstep(0.15, 0.85, vWaveH);
        float whitecap = smoothstep(0.55, 0.92, vWaveH + sin(vUv.x * 65.0 + uTime * 1.4) * 0.15);
        // Shore surf foam line near beach (low vUv.y)
        float surfBand = smoothstep(0.16, 0.03, vUv.y) * (0.55 + 0.45 * sin(vUv.x * 48.0 + uTime * 2.6));

        vec3 col = mix(deepCol, crestCol, crest);
        col = mix(col, foamCol, clamp(whitecap * 0.55 + surfBand * 0.72, 0.0, 0.85));

        // Dramatic silver-blue gleam during lightning flashes
        col += vec3(0.32, 0.42, 0.58) * uLightning * (0.25 + crest * 0.75 + whitecap * 0.6);

        // Distance coastal mist fog fade
        float fogF = smoothstep(35.0, 210.0, vDist);
        vec3 fogCol = vec3(0.035, 0.055, 0.088) + vec3(0.16, 0.21, 0.30) * uLightning;
        col = mix(col, fogCol, fogF);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
  oceanMesh.position.set(0, -0.35, 148);
  worldGroup.add(oceanMesh);

  // 5. Distant Cape Cod Lighthouse on a stormy headland (sweeping beam!)
  const lighthouseGroup = new THREE.Group();
  lighthouseGroup.position.set(-64, 5.5, 118);

  const towerMat = new THREE.MeshStandardMaterial({ color: '#c4c7c9', roughness: 0.85 });
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 2.5, 17, 12), towerMat);
  tower.position.y = 8.5;
  lighthouseGroup.add(tower);

  const lanternRoom = new THREE.Mesh(
    new THREE.CylinderGeometry(1.55, 1.55, 2.4, 10),
    new THREE.MeshBasicMaterial({ color: '#ffdf9e' })
  );
  lanternRoom.position.y = 18.0;
  lighthouseGroup.add(lanternRoom);

  const roofCap = new THREE.Mesh(
    new THREE.ConeGeometry(1.9, 2.2, 10),
    new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.6 })
  );
  roofCap.position.y = 20.2;
  lighthouseGroup.add(roofCap);

  // Rotating volumetric lighthouse sweep beam (smooth Fresnel + axial fade, zero hard cone edges)
  const beamPivot = new THREE.Group();
  beamPivot.position.y = 18.0;
  const beamGeo = new THREE.ConeGeometry(14.5, 125, 28, 1, true);
  beamGeo.translate(0, -62.5, 0);
  beamGeo.rotateX(Math.PI / 2);
  const beamMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color('#ffe5a8') },
      uOpacity: { value: 0.14 },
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
        float edge = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 2.2);
        float axial = smoothstep(0.0, 0.22, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
        gl_FragColor = vec4(uColor, edge * axial * uOpacity);
      }
    `,
  });
  const beam1 = new THREE.Mesh(beamGeo, beamMat);
  const beam2 = new THREE.Mesh(beamGeo, beamMat);
  beam2.rotation.y = Math.PI;
  beamPivot.add(beam1, beam2);

  const glowSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowSpriteTexture('rgba(255,236,185,1)', 'rgba(255,200,110,0)'),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  glowSprite.scale.set(11, 11, 1);
  beamPivot.add(glowSprite);
  lighthouseGroup.add(beamPivot);
  worldGroup.add(lighthouseGroup);

  // 6. Subtle footprint trail marks in damp sand along the main dune path
  // (also dynamically updated as Dad walks via addFootprint)
  const maxFootprints = 160;
  const fpGeo = new THREE.CircleGeometry(0.16, 8);
  fpGeo.rotateX(-Math.PI / 2);
  const fpMat = new THREE.MeshBasicMaterial({
    color: '#2d261d',
    transparent: true,
    opacity: 0.38,
    depthWrite: false,
  });
  const footprints = new THREE.InstancedMesh(fpGeo, fpMat, maxFootprints);
  footprints.count = 0;
  worldGroup.add(footprints);
  let fpIndex = 0;
  const fpDummy = new THREE.Object3D();
  const fpNorm = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 1, 0);

  function addFootprint(x, z, yaw, isLeft) {
    const sideOff = isLeft ? -0.15 : 0.15;
    const fx = x + Math.cos(yaw) * sideOff;
    const fz = z - Math.sin(yaw) * sideOff;
    const fy = getTerrainHeight(fx, fz);
    getTerrainNormal(fx, fz, fpNorm);

    fpDummy.position.set(fx, fy + 0.03, fz);
    fpDummy.quaternion.setFromUnitVectors(upVec, fpNorm);
    fpDummy.rotateY(yaw);
    fpDummy.scale.set(0.75, 1.0, 1.55);
    fpDummy.updateMatrix();

    footprints.setMatrixAt(fpIndex, fpDummy.matrix);
    fpIndex = (fpIndex + 1) % maxFootprints;
    footprints.count = Math.min(maxFootprints, footprints.count + 1);
    footprints.instanceMatrix.needsUpdate = true;
  }

  return {
    worldGroup,
    addFootprint,
    update(time, dt, windStrength, windDir2D, lightningIntensity) {
      grassUniforms.uTime.value = time;
      grassUniforms.uWindStrength.value = windStrength;
      grassUniforms.uWindDir.value.copy(windDir2D);

      oceanUniforms.uTime.value = time;
      oceanUniforms.uStorm.value = 0.5 + windStrength * 0.5;
      oceanUniforms.uLightning.value = lightningIntensity;

      beamPivot.rotation.y = time * 0.42;
    },
  };
}
