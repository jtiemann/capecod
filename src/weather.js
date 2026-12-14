import * as THREE from 'three';
import { createGlowSpriteTexture } from './textures.js';

export function createStormWeather(scene, onThunderCallback) {
  // Base stormy night lighting (carefully balanced so dunes, tent, and blue Impala read clearly with dramatic moody contrast)
  const hemiLight = new THREE.HemisphereLight('#334c70', '#181c22', 0.62);
  scene.add(hemiLight);

  // Faint cold moonlight breaking through storm clouds for silhouette & dune-ridge readability
  const moonLight = new THREE.DirectionalLight('#6b8ab8', 0.68);
  moonLight.position.set(-28, 42, 34);
  moonLight.castShadow = true;
  moonLight.shadow.mapSize.set(2048, 2048);
  moonLight.shadow.camera.near = 5;
  moonLight.shadow.camera.far = 120;
  moonLight.shadow.camera.left = -38;
  moonLight.shadow.camera.right = 38;
  moonLight.shadow.camera.top = 38;
  moonLight.shadow.camera.bottom = -38;
  moonLight.shadow.bias = -0.0005;
  scene.add(moonLight);

  // Dramatic Lightning Flash Light
  const lightningLight = new THREE.DirectionalLight('#cfe4ff', 0);
  lightningLight.position.set(25, 55, 65);
  scene.add(lightningLight);

  // Atmospheric coastal storm fog
  const baseFogColor = new THREE.Color('#0b131f');
  const flashFogColor = new THREE.Color('#354c6e');
  scene.fog = new THREE.FogExp2(baseFogColor.getHex(), 0.0175);
  scene.background = baseFogColor.clone();

  // 1. Stormy Sky Dome with procedural rolling dark clouds & sheet-lightning glow
  const skyUniforms = {
    uTime: { value: 0 },
    uLightning: { value: 0 },
    uFlashPos: { value: new THREE.Vector3(0.2, 0.35, 0.9) },
  };
  const skyMat = new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uLightning;
      uniform vec3 uFlashPos;
      varying vec3 vWorldDir;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = hash(i);
        float b = hash(i + vec2(1.0, 0.0));
        float c = hash(i + vec2(0.0, 1.0));
        float d = hash(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      float fbm(vec2 p) {
        float v = 0.0;
        float amp = 0.5;
        for (int i = 0; i < 4; i++) {
          v += amp * noise(p);
          p *= 2.05;
          amp *= 0.5;
        }
        return v;
      }

      void main() {
        vec3 d = normalize(vWorldDir);
        float h = max(d.y, 0.02);
        vec2 cloudUV = d.xz / (h + 0.25) * 1.4 + vec2(uTime * 0.045, -uTime * 0.022);
        float clouds = fbm(cloudUV);
        float clouds2 = fbm(cloudUV * 2.1 - vec2(uTime * 0.03, 0.0));

        vec3 horizonCol = vec3(0.05, 0.08, 0.13);
        vec3 zenithCol = vec3(0.015, 0.026, 0.048);
        vec3 baseSky = mix(horizonCol, zenithCol, pow(clamp(d.y, 0.0, 1.0), 0.65));

        // Cloud billows
        float cloudMask = smoothstep(0.35, 0.78, clouds * 0.65 + clouds2 * 0.35);
        vec3 cloudDark = vec3(0.022, 0.034, 0.055);
        vec3 cloudEdge = vec3(0.11, 0.15, 0.22);
        vec3 col = mix(baseSky, mix(cloudEdge, cloudDark, cloudMask), smoothstep(0.0, 0.35, d.y));

        // Sheet-lightning glow inside storm clouds
        float flashDot = max(0.0, dot(d, normalize(uFlashPos)));
        float sheet = pow(flashDot, 3.0) * (0.4 + 0.6 * (1.0 - cloudMask));
        col += vec3(0.45, 0.62, 0.92) * uLightning * (0.28 + sheet * 1.35);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const skyDome = new THREE.Mesh(new THREE.SphereGeometry(260, 24, 16), skyMat);
  scene.add(skyDome);

  // 2. Procedural 3D Forked Lightning Bolt over the Atlantic
  const boltMat = new THREE.LineBasicMaterial({
    color: '#e8f4ff',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const boltGroup = new THREE.Group();
  scene.add(boltGroup);
  let activeBoltLine = null;

  function buildForkedBolt(originX, originZ) {
    if (activeBoltLine) {
      boltGroup.remove(activeBoltLine);
      activeBoltLine.geometry.dispose();
    }
    const pts = [];
    let cx = originX;
    let cy = 72;
    let cz = originZ;
    const steps = 16;
    for (let i = 0; i < steps; i++) {
      const nx = cx + (Math.random() - 0.5) * 6.5;
      const ny = cy - 4.6;
      const nz = cz + (Math.random() - 0.5) * 4.0;
      pts.push(cx, cy, cz, nx, ny, nz);

      // Occasional side fork branch
      if (i > 2 && i < 11 && Math.random() < 0.38) {
        let bx = nx;
        let by = ny;
        let bz = nz;
        const dir = Math.random() < 0.5 ? -1 : 1;
        for (let b = 0; b < 4; b++) {
          const bnx = bx + dir * (2.0 + Math.random() * 2.5);
          const bny = by - (2.2 + Math.random() * 2.2);
          const bnz = bz + (Math.random() - 0.5) * 2.0;
          pts.push(bx, by, bz, bnx, bny, bnz);
          bx = bnx;
          by = bny;
          bz = bnz;
        }
      }
      cx = nx;
      cy = ny;
      cz = nz;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    activeBoltLine = new THREE.LineSegments(geo, boltMat);
    boltGroup.add(activeBoltLine);
  }

  // 3. High-Realism Slanted 3D Rain Streaks (3,200 streaks following player)
  const rainCount = 3200;
  const rainBoxW = 46;
  const rainBoxH = 26;
  const rainBoxD = 46;
  const rainPositions = new Float32Array(rainCount * 6); // 2 vertices per streak
  const rainDrops = new Float32Array(rainCount * 4);     // x, y, z, speed

  for (let i = 0; i < rainCount; i++) {
    rainDrops[i * 4] = (Math.random() - 0.5) * rainBoxW;
    rainDrops[i * 4 + 1] = Math.random() * rainBoxH;
    rainDrops[i * 4 + 2] = (Math.random() - 0.5) * rainBoxD;
    rainDrops[i * 4 + 3] = 17.5 + Math.random() * 8.5;
  }

  const rainGeo = new THREE.BufferGeometry();
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainMat = new THREE.LineBasicMaterial({
    color: '#9db7d6',
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const rainMesh = new THREE.LineSegments(rainGeo, rainMat);
  rainMesh.frustumCulled = false;
  scene.add(rainMesh);

  // 4. Low-lying Blowing Sand / Sea-Spray Drift Particles
  const sandCount = 420;
  const sandPos = new Float32Array(sandCount * 3);
  const sandSeeds = new Float32Array(sandCount * 3);
  for (let i = 0; i < sandCount; i++) {
    sandPos[i * 3] = (Math.random() - 0.5) * 44;
    sandPos[i * 3 + 1] = Math.random() * 3.5;
    sandPos[i * 3 + 2] = (Math.random() - 0.5) * 44;
    sandSeeds[i * 3] = 4.0 + Math.random() * 7.0;
    sandSeeds[i * 3 + 1] = Math.random() * Math.PI * 2;
    sandSeeds[i * 3 + 2] = 0.3 + Math.random() * 1.4;
  }
  const sandGeo = new THREE.BufferGeometry();
  sandGeo.setAttribute('position', new THREE.BufferAttribute(sandPos, 3));
  const sandMat = new THREE.PointsMaterial({
    color: '#d4cab6',
    map: createGlowSpriteTexture('rgba(225,215,195,0.9)', 'rgba(225,215,195,0)'),
    size: 0.24,
    transparent: true,
    opacity: 0.28,
    alphaTest: 0.01,
    depthWrite: false,
  });
  const sandDrift = new THREE.Points(sandGeo, sandMat);
  sandDrift.frustumCulled = false;
  scene.add(sandDrift);

  // Dynamic Wind Gust & Lightning State
  const windDir2D = new THREE.Vector2(0.88, -0.47).normalize(); // Strong Atlantic crosswind blowing across the dune!
  let baseStormLevel = 0.44;
  let windStrength = 0.44;

  // Gust timer state machine
  let gustPhase = 'calm'; // 'calm' | 'building' | 'peak' | 'easing'
  let gustTimer = 4.5;
  let gustEnvelope = 0.0;

  // Lightning timer state machine
  let nextLightningTimer = 4.5;
  let flashElapsed = 99;
  let flashDuration = 0.55;
  let lightningIntensity = 0;
  let forcedThunderPending = false;

  function triggerLightning(dramatic = false) {
    const bx = (Math.random() - 0.5) * 110;
    const bz = 88 + Math.random() * 55;
    buildForkedBolt(bx, bz);
    skyUniforms.uFlashPos.value.set(bx / 120, 0.38, 0.92).normalize();
    lightningLight.position.set(bx * 0.5, 55, 65);
    flashElapsed = 0;
    flashDuration = dramatic ? 0.82 : 0.52;
    const pan = Math.max(-0.85, Math.min(0.85, bx / 65));
    const delay = dramatic ? 0.32 : 0.55 + Math.random() * 1.3;
    if (onThunderCallback) {
      onThunderCallback(dramatic ? 1.0 : 0.65 + baseStormLevel * 0.35, pan, delay);
    }
  }

  return {
    windDir2D,
    setStormLevel(level) {
      baseStormLevel = Math.max(0.3, Math.min(1.0, level));
    },
    triggerLightning,
    getState() {
      return {
        windStrength,
        gustPhase,
        gustWarning: gustPhase === 'building' || gustPhase === 'peak',
        gustActive: gustPhase === 'peak' && gustEnvelope > 0.6,
        gustEnvelope,
        lightningIntensity,
        windDir2D,
      };
    },
    update(time, dt, focusPos, getGroundY) {
      skyUniforms.uTime.value = time;

      // 1. Update Wind Gust Cycle
      gustTimer -= dt;
      if (gustPhase === 'calm') {
        gustEnvelope = THREE.MathUtils.lerp(gustEnvelope, 0.0, dt * 1.6);
        if (gustTimer <= 0) {
          gustPhase = 'building';
          gustTimer = 2.1; // Clear 2.1s audible/visual warning before peak!
        }
      } else if (gustPhase === 'building') {
        gustEnvelope = THREE.MathUtils.lerp(gustEnvelope, 0.55, dt * 1.4);
        if (gustTimer <= 0) {
          gustPhase = 'peak';
          gustTimer = 2.6 + baseStormLevel * 1.6;
        }
      } else if (gustPhase === 'peak') {
        gustEnvelope = THREE.MathUtils.lerp(gustEnvelope, 1.0, dt * 3.5);
        if (gustTimer <= 0) {
          gustPhase = 'easing';
          gustTimer = 1.8;
        }
      } else if (gustPhase === 'easing') {
        gustEnvelope = THREE.MathUtils.lerp(gustEnvelope, 0.0, dt * 1.8);
        if (gustTimer <= 0) {
          gustPhase = 'calm';
          gustTimer = Math.max(4.5, 9.2 - baseStormLevel * 3.8) + Math.random() * 3.2;
        }
      }

      const microTurbulence = Math.sin(time * 3.1) * 0.05 + Math.cos(time * 7.4) * 0.03;
      windStrength = Math.max(
        0.2,
        Math.min(1.0, baseStormLevel * 0.52 + gustEnvelope * (0.42 + baseStormLevel * 0.22) + microTurbulence)
      );

      // Subtle wind direction shift
      const windAngle = -0.48 + Math.sin(time * 0.23) * 0.14;
      windDir2D.set(Math.cos(windAngle), Math.sin(windAngle)).normalize();

      // 2. Update Lightning Strobe & Sky Flash
      nextLightningTimer -= dt;
      if (nextLightningTimer <= 0) {
        triggerLightning(false);
        nextLightningTimer = Math.max(5.5, 13.5 - baseStormLevel * 6.5) + Math.random() * 6.0;
      }

      if (flashElapsed < flashDuration) {
        flashElapsed += dt;
        const p = flashElapsed / flashDuration;
        // Authentic double-stroke lightning envelope
        const pulse1 = Math.exp(-Math.pow((p - 0.08) / 0.06, 2));
        const pulse2 = Math.exp(-Math.pow((p - 0.34) / 0.11, 2)) * 1.15;
        const pulse3 = Math.exp(-Math.pow((p - 0.62) / 0.14, 2)) * 0.45;
        lightningIntensity = Math.min(1.0, pulse1 + pulse2 + pulse3);
      } else {
        lightningIntensity = THREE.MathUtils.lerp(lightningIntensity, 0, dt * 10);
      }

      skyUniforms.uLightning.value = lightningIntensity;
      lightningLight.intensity = lightningIntensity * 4.2;
      boltMat.opacity = lightningIntensity > 0.32 ? Math.min(1.0, lightningIntensity * 1.3) : 0;

      scene.fog.color.copy(baseFogColor).lerp(flashFogColor, lightningIntensity * 0.65);
      scene.background.copy(scene.fog.color);

      // 3. Update Slanted 3D Rain Streaks around focus position
      const wx = windDir2D.x * (5.5 + windStrength * 14.0);
      const wz = windDir2D.y * (5.5 + windStrength * 14.0);
      const streakLen = 0.052 + windStrength * 0.022;

      const fx = focusPos.x;
      const fy = focusPos.y;
      const fz = focusPos.z;

      const posAttr = rainGeo.attributes.position;
      const arr = posAttr.array;

      for (let i = 0; i < rainCount; i++) {
        const di = i * 4;
        const spd = rainDrops[di + 3] * (0.85 + baseStormLevel * 0.35);

        let rx = rainDrops[di] + wx * dt;
        let ry = rainDrops[di + 1] - spd * dt;
        let rz = rainDrops[di + 2] + wz * dt;

        // Wrap around player-centered rain volume
        if (ry < -3) {
          ry += rainBoxH;
          rx = (Math.random() - 0.5) * rainBoxW;
          rz = (Math.random() - 0.5) * rainBoxD;
        }
        if (rx > rainBoxW * 0.5) rx -= rainBoxW;
        if (rx < -rainBoxW * 0.5) rx += rainBoxW;
        if (rz > rainBoxD * 0.5) rz -= rainBoxD;
        if (rz < -rainBoxD * 0.5) rz += rainBoxD;

        rainDrops[di] = rx;
        rainDrops[di + 1] = ry;
        rainDrops[di + 2] = rz;

        const worldX = fx + rx;
        const worldY = fy - 2.0 + ry;
        const worldZ = fz + rz;

        const vi = i * 6;
        arr[vi] = worldX;
        arr[vi + 1] = worldY;
        arr[vi + 2] = worldZ;
        arr[vi + 3] = worldX - wx * streakLen;
        arr[vi + 4] = worldY + spd * streakLen;
        arr[vi + 5] = worldZ - wz * streakLen;
      }
      posAttr.needsUpdate = true;
      rainMat.opacity = 0.25 + baseStormLevel * 0.18 + lightningIntensity * 0.24;

      // 4. Update Low Blowing Sand Drift
      const sArr = sandGeo.attributes.position.array;
      for (let i = 0; i < sandCount; i++) {
        const si = i * 3;
        const spd = sandSeeds[si] * (0.45 + windStrength * 1.45);
        let sx = sArr[si] + windDir2D.x * spd * dt;
        let sz = sArr[si + 2] + windDir2D.y * spd * dt;

        if (sx - fx > 22) sx -= 44;
        if (sx - fx < -22) sx += 44;
        if (sz - fz > 22) sz -= 44;
        if (sz - fz < -22) sz += 44;

        const groundY = getGroundY(sx, sz);
        const hover = 0.15 + sandSeeds[si + 2] * (0.35 + windStrength * 0.85) + Math.sin(time * 4 + sandSeeds[si + 1]) * 0.18;

        sArr[si] = sx;
        sArr[si + 1] = groundY + hover;
        sArr[si + 2] = sz;
      }
      sandGeo.attributes.position.needsUpdate = true;
      sandMat.opacity = Math.max(0.05, windStrength * 0.34);
    },
  };
}
