import * as THREE from 'three';
import { createCanvasTentTextures, createPlaidBlanketTexture, createGlowSpriteTexture } from '../textures.js';

export function buildBeigeFamilyTent(scene, position, rotationY, getGroundY) {
  const root = new THREE.Group();
  root.position.copy(position);
  root.rotation.y = rotationY;
  scene.add(root);

  const canvasTex = createCanvasTentTextures();

  // Heavy Beige Cotton Canvas Material — slight warm emissive glow from interior lantern!
  const beigeCanvasMat = new THREE.MeshStandardMaterial({
    map: canvasTex.map,
    bumpMap: canvasTex.bumpMap,
    bumpScale: 0.04,
    color: '#dfd0b2',         // Classic warm beige canvas
    emissive: '#8f521a',      // Translucent warm lantern glow through beige canvas!
    emissiveIntensity: 0.28,
    roughness: 0.92,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: '#5b4b35',
    roughness: 0.95,
    side: THREE.DoubleSide,
  });

  const poleMat = new THREE.MeshStandardMaterial({
    color: '#9fa6ab',
    metalness: 0.72,
    roughness: 0.36,
  });

  const ropeMat = new THREE.LineBasicMaterial({ color: '#c4b89d' });

  // Tent dimensions: spacious classic family cabin tent (3.8m wide x 3.4m deep, wall 1.55m, peak 2.45m)
  const W = 3.8;
  const D = 3.4;
  const wallH = 1.52;
  const peakH = 2.48;
  const halfW = W / 2;
  const halfD = D / 2;

  // Dynamic billowing canvas panels (we store rest positions for real-time wind cloth flutter!)
  const billowMeshes = [];

  function makeBillowPanel(geo, mat, edgePinFn) {
    const pos = geo.attributes.position;
    const basePositions = new Float32Array(pos.array.length);
    basePositions.set(pos.array);
    const weights = new Float32Array(pos.count);
    for (let i = 0; i < pos.count; i++) {
      weights[i] = edgePinFn(pos.getX(i), pos.getY(i), pos.getZ(i));
    }
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    billowMeshes.push({ mesh, basePositions, weights });
    return mesh;
  }

  // Tent floor tarp (olive/brown waterproof groundsheet)
  const floorMesh = new THREE.Mesh(new THREE.BoxGeometry(W + 0.08, 0.06, D + 0.08), darkTrimMat);
  floorMesh.position.y = 0.03;
  floorMesh.receiveShadow = true;
  root.add(floorMesh);

  // Left & Right Canvas Side Walls
  [-1, 1].forEach((side) => {
    const sideGeo = new THREE.PlaneGeometry(D, wallH, 10, 6);
    const panel = makeBillowPanel(sideGeo, beigeCanvasMat, (x, y) => {
      const wx = 1 - Math.abs(x) / halfD;
      const wy = 1 - Math.abs(y) / (wallH * 0.5);
      return Math.max(0, wx * wy);
    });
    panel.position.set(side * halfW, wallH * 0.5, 0);
    panel.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
    root.add(panel);
  });

  // Back Canvas Wall + Rear Gable Triangle
  const backWallGeo = new THREE.PlaneGeometry(W, wallH, 10, 6);
  const backWall = makeBillowPanel(backWallGeo, beigeCanvasMat, (x, y) => {
    const wx = 1 - Math.abs(x) / halfW;
    const wy = 1 - Math.abs(y) / (wallH * 0.5);
    return Math.max(0, wx * wy);
  });
  backWall.position.set(0, wallH * 0.5, -halfD);
  backWall.rotation.y = Math.PI;
  root.add(backWall);

  // Back Gable
  const gableShape = new THREE.Shape();
  gableShape.moveTo(-halfW, 0);
  gableShape.lineTo(halfW, 0);
  gableShape.lineTo(0, peakH - wallH);
  gableShape.closePath();
  const backGable = new THREE.Mesh(new THREE.ShapeGeometry(gableShape), beigeCanvasMat);
  backGable.position.set(0, wallH, -halfD);
  backGable.rotation.y = Math.PI;
  root.add(backGable);

  // Front Gable (above open doorway)
  const frontGable = new THREE.Mesh(new THREE.ShapeGeometry(gableShape), beigeCanvasMat);
  frontGable.position.set(0, wallH, halfD);
  root.add(frontGable);

  // Front Wall Left & Right Panels flanking a wide inviting doorway (1.5m open center!)
  const frontSideW = (W - 1.55) * 0.5;
  [-1, 1].forEach((side) => {
    const fPanel = new THREE.Mesh(new THREE.PlaneGeometry(frontSideW, wallH), beigeCanvasMat);
    fPanel.position.set(side * (halfW - frontSideW * 0.5), wallH * 0.5, halfD);
    fPanel.castShadow = true;
    root.add(fPanel);

    // Rolled/flapping parted canvas doorway flaps!
    const flapGeo = new THREE.PlaneGeometry(0.68, wallH, 4, 6);
    flapGeo.translate(side * -0.34, 0, 0);
    const flap = makeBillowPanel(flapGeo, beigeCanvasMat, (x, y) => {
      return Math.min(1, Math.abs(x) / 0.65) * 0.85;
    });
    flap.position.set(side * 0.78, wallH * 0.5, halfD + 0.02);
    flap.rotation.y = side * -1.18;
    root.add(flap);
  });

  // Left & Right Sloped Beige Roof Panels (wide billowing canvas slopes!)
  const roofSlopeW = Math.hypot(halfW + 0.14, peakH - wallH);
  const roofAngle = Math.atan2(peakH - wallH, halfW);
  [-1, 1].forEach((side) => {
    const rGeo = new THREE.PlaneGeometry(roofSlopeW, D + 0.24, 10, 12);
    const roofPanel = makeBillowPanel(rGeo, beigeCanvasMat, (x, y) => {
      const wx = 1 - Math.abs(x) / (roofSlopeW * 0.5);
      const wy = 1 - Math.abs(y) / ((D + 0.24) * 0.5);
      return Math.max(0, Math.sin(wx * Math.PI * 0.5) * Math.sin(wy * Math.PI * 0.5));
    });
    roofPanel.position.set(side * (halfW * 0.5 + 0.04), (wallH + peakH) * 0.5, 0);
    roofPanel.rotation.x = -Math.PI / 2;
    roofPanel.rotation.y = side * roofAngle;
    root.add(roofPanel);
  });

  // Olive-brown ridge cap trim
  const ridgeTrim = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.07, D + 0.28), darkTrimMat);
  ridgeTrim.position.set(0, peakH + 0.02, 0);
  root.add(ridgeTrim);

  // Exterior & Corner Tent Poles
  const cornerCoords = [
    [-halfW, -halfD],
    [halfW, -halfD],
    [-halfW, halfD],
    [halfW, halfD],
  ];
  cornerCoords.forEach(([cx, cz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, wallH + 0.05, 8), poleMat);
    pole.position.set(cx, wallH * 0.5, cz);
    root.add(pole);
  });
  // Center ridge poles (front & back)
  [-halfD, halfD].forEach((rz) => {
    const rPole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, peakH + 0.08, 8), poleMat);
    rPole.position.set(0, peakH * 0.5, rz);
    root.add(rPole);
  });

  // Taut Guy Ropes & Wooden Stakes anchored into the dune sand
  const stakeMat = new THREE.MeshStandardMaterial({ color: '#5c4936', roughness: 0.9 });
  const guyLines = [];
  const guyAnchors = [
    [[-halfW, wallH, halfD], [-halfW - 1.15, 0.05, halfD + 0.9]],
    [[halfW, wallH, halfD], [halfW + 1.15, 0.05, halfD + 0.9]],
    [[-halfW, wallH, -halfD], [-halfW - 1.15, 0.05, -halfD - 0.9]],
    [[halfW, wallH, -halfD], [halfW + 1.15, 0.05, -halfD - 0.9]],
    [[-halfW, wallH, 0], [-halfW - 1.25, 0.05, 0]],
    [[halfW, wallH, 0], [halfW + 1.25, 0.05, 0]],
  ];
  guyAnchors.forEach(([topPt, botPt]) => {
    const gGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(...topPt),
      new THREE.Vector3(...botPt),
    ]);
    const line = new THREE.Line(gGeo, ropeMat);
    root.add(line);
    guyLines.push(line);

    const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.015, 0.34, 6), stakeMat);
    stake.position.set(botPt[0], 0.12, botPt[2]);
    stake.rotation.z = Math.sign(botPt[0]) * 0.28;
    root.add(stake);
  });

  // =========================================================================
  // INTERIOR SLEEPING BAGS & WARM BATTERY CAMP LANTERN
  // =========================================================================
  const bagColors = ['#3b5e4c', '#7a3b3b', '#3b5073', '#8c6e3b'];
  for (let i = 0; i < 4; i++) {
    const bx = -1.15 + i * 0.76;
    const bagMat = new THREE.MeshStandardMaterial({ color: bagColors[i], roughness: 0.9 });
    const bag = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 1.55), bagMat);
    bag.position.set(bx, 0.11, -0.42);
    root.add(bag);

    const pillow = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.11, 0.28),
      new THREE.MeshStandardMaterial({ color: '#ddd5c2', roughness: 0.85 })
    );
    pillow.position.set(bx, 0.19, -1.05);
    root.add(pillow);
  }

  // Vintage Camp Lantern resting near the tent center (casts unmistakable warm amber glow!)
  const lanternGroup = new THREE.Group();
  lanternGroup.position.set(0.35, 0.08, 0.45);
  const lanternBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.12, 0.13, 12),
    new THREE.MeshStandardMaterial({ color: '#9c2c24', roughness: 0.45, metalness: 0.3 })
  );
  lanternBase.position.y = 0.065;
  lanternGroup.add(lanternBase);

  const lanternGlass = new THREE.Mesh(
    new THREE.CylinderGeometry(0.085, 0.085, 0.16, 12),
    new THREE.MeshBasicMaterial({ color: '#ffe5a3' })
  );
  lanternGlass.position.y = 0.21;
  lanternGroup.add(lanternGlass);

  const lanternCap = new THREE.Mesh(
    new THREE.ConeGeometry(0.13, 0.08, 12),
    new THREE.MeshStandardMaterial({ color: '#26292c', roughness: 0.5 })
  );
  lanternCap.position.y = 0.32;
  lanternGroup.add(lanternCap);
  root.add(lanternGroup);

  // Warm Interior Lantern Light + Soft Beacon Glow visible from the top of the dune!
  const lanternLight = new THREE.PointLight('#ffaa4a', 11.5, 16.5, 1.55);
  lanternLight.position.set(0.1, 1.25, 0.45);
  lanternLight.castShadow = false;
  root.add(lanternLight);

  const doorwaySpillLight = new THREE.PointLight('#ff9e3d', 5.2, 10.5, 1.7);
  doorwaySpillLight.position.set(0, 1.15, halfD + 1.05);
  root.add(doorwaySpillLight);

  const lanternHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: createGlowSpriteTexture('rgba(255,205,120,0.85)', 'rgba(255,140,40,0)'),
      transparent: true,
      opacity: 0.55,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  lanternHalo.position.set(0, 1.15, halfD + 0.15);
  lanternHalo.scale.set(3.4, 2.8, 1);
  root.add(lanternHalo);

  // =========================================================================
  // CAMPSITE PROPS AROUND THE BEIGE TENT
  // =========================================================================
  // 1. Vintage Red & White Metal Picnic Cooler
  const cooler = new THREE.Group();
  cooler.position.set(-2.55, 0, 1.35);
  cooler.rotation.y = 0.4;
  const coolerBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.72, 0.44, 0.42),
    new THREE.MeshStandardMaterial({ color: '#a82c26', roughness: 0.35, metalness: 0.35 })
  );
  coolerBody.position.y = 0.22;
  coolerBody.castShadow = true;
  cooler.add(coolerBody);
  const coolerLid = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.08, 0.45),
    new THREE.MeshStandardMaterial({ color: '#dfe3e6', roughness: 0.35 })
  );
  coolerLid.position.y = 0.46;
  cooler.add(coolerLid);
  root.add(cooler);

  // 2. Knocked-over Vintage Folding Camp Chair (blown down by the squall!)
  const chair = new THREE.Group();
  chair.position.set(2.85, 0.22, 1.9);
  chair.rotation.set(1.25, -0.6, 0.35);
  const chairFrame = new THREE.Mesh(
    new THREE.BoxGeometry(0.58, 0.04, 0.54),
    new THREE.MeshStandardMaterial({ color: '#b5bec4', metalness: 0.7, roughness: 0.3 })
  );
  const chairWeb = new THREE.Mesh(
    new THREE.BoxGeometry(0.52, 0.05, 0.48),
    new THREE.MeshStandardMaterial({ color: '#3b7a6b', roughness: 0.85 })
  );
  const chairBack = new THREE.Mesh(
    new THREE.BoxGeometry(0.54, 0.56, 0.04),
    new THREE.MeshStandardMaterial({ color: '#3b7a6b', roughness: 0.85 })
  );
  chairBack.position.set(0, 0.28, -0.25);
  chair.add(chairFrame, chairWeb, chairBack);
  root.add(chair);

  // 3. Damp Stone Fire Ring in front-left of tent
  const ringCenter = new THREE.Vector3(-2.6, 0, 3.6);
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#585c60', roughness: 0.92 });
  for (let i = 0; i < 11; i++) {
    const a = (i / 11) * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18 + (i % 3) * 0.04, 0), stoneMat);
    stone.position.set(ringCenter.x + Math.cos(a) * 0.65, 0.08, ringCenter.z + Math.sin(a) * 0.65);
    stone.scale.set(1.1, 0.65, 1.0);
    root.add(stone);
  }
  const ash = new THREE.Mesh(
    new THREE.CircleGeometry(0.55, 12),
    new THREE.MeshStandardMaterial({ color: '#1b1a19', roughness: 1.0 })
  );
  ash.rotation.x = -Math.PI / 2;
  ash.position.set(ringCenter.x, 0.04, ringCenter.z);
  root.add(ash);

  // 4. Fluttering Striped Beach Towel on a short camp line
  const towelTex = createPlaidBlanketTexture('#d96846', '#f2e4c9', '#38688c');
  const towelGeo = new THREE.PlaneGeometry(0.75, 1.05, 6, 8);
  towelGeo.translate(0, -0.525, 0);
  const towelMat = new THREE.MeshStandardMaterial({
    map: towelTex,
    roughness: 0.9,
    side: THREE.DoubleSide,
  });
  const towel = makeBillowPanel(towelGeo, towelMat, (x, y) => Math.min(1, Math.abs(y) / 0.95));
  towel.position.set(2.9, 1.38, -0.6);
  root.add(towel);

  [-0.8, 0.8].forEach((ox) => {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 1.5, 6), stakeMat);
    p.position.set(2.9 + ox, 0.72, -0.6);
    root.add(p);
  });

  // Storm wear (0 = intact at start, 1 = guy-line popped & wind-battered on Trip 4!)
  let stormWear = 0;
  let lanternVisible = true;

  const localToWorld = (lx, ly, lz) => {
    const v = new THREE.Vector3(lx, ly, lz);
    root.updateMatrixWorld(true);
    return v.applyMatrix4(root.matrixWorld);
  };

  return {
    root,
    setStormWear(wear) {
      stormWear = Math.max(0, Math.min(1, wear));
      // Pop one front guy line loose once wear > 0.55!
      if (guyLines[0]) guyLines[0].visible = stormWear < 0.6;
    },
    setLanternTaken(taken) {
      lanternVisible = !taken;
      lanternGroup.visible = lanternVisible;
    },
    getDoorwayWorldPos() {
      return localToWorld(0, 0, halfD + 1.55);
    },
    getInteriorWaitingPos(idx) {
      const offsets = [
        [-0.75, 0.06, 0.35],
        [0.72, 0.06, 0.25],
        [-0.55, 0.06, -0.65],
        [0.55, 0.06, -0.65],
        [0.0, 0.06, 1.15],
      ];
      const o = offsets[idx % offsets.length];
      return localToWorld(o[0], o[1], o[2]);
    },
    update(time, dt, windStrength) {
      // Real-time wind buffeting & flapping of beige canvas panels!
      const gustAmp = 0.035 + windStrength * 0.14 + stormWear * 0.08;
      const freq = 5.5 + windStrength * 9.5;

      for (let b = 0; b < billowMeshes.length; b++) {
        const item = billowMeshes[b];
        const pos = item.mesh.geometry.attributes.position;
        const base = item.basePositions;
        const w = item.weights;
        for (let i = 0; i < pos.count; i++) {
          const wt = w[i];
          if (wt <= 0.001) continue;
          const bx = base[i * 3];
          const by = base[i * 3 + 1];
          const bz = base[i * 3 + 2];
          const wave =
            Math.sin(time * freq + bx * 2.2 + by * 1.8 + b) * gustAmp +
            Math.cos(time * (freq * 1.7) - bx * 3.1) * gustAmp * 0.35;
          pos.setZ(i, bz + wave * wt);
        }
        pos.needsUpdate = true;
      }

      // Subtle structural lean as storm wear mounts
      root.rotation.z = Math.sin(time * 3.8) * 0.022 * (windStrength + stormWear * 0.7) - stormWear * 0.065;

      // Cozy lantern flicker (dims once Mom carries the lantern out on the final trip!)
      const flicker = 0.92 + Math.sin(time * 13.7) * 0.05 + Math.cos(time * 23.1) * 0.03;
      const mult = lanternVisible ? 1.0 : 0.08;
      lanternLight.intensity = 11.2 * flicker * mult;
      doorwaySpillLight.intensity = 5.0 * flicker * mult;
      lanternHalo.material.opacity = 0.52 * flicker * mult;
      beigeCanvasMat.emissiveIntensity = 0.28 * flicker * mult;
    },
  };
}
