import * as THREE from 'three';
import { createPlaidBlanketTexture, createGlowSpriteTexture, createRaindropCarTexture } from '../textures.js';

export function buildBlueImpalaStationWagon(scene, position, rotationY) {
  const root = new THREE.Group();
  root.position.copy(position);
  root.rotation.y = rotationY;
  scene.add(root);

  // Subtle chassis bounce group (responds to idling V8 engine & climbing in!)
  const bodyRoot = new THREE.Group();
  root.add(bodyRoot);

  // Materials — Classic Late-60s / Early-70s Chevrolet Impala Marina Blue Metallic
  const rainBump = createRaindropCarTexture();
  const bluePaintMat = new THREE.MeshPhysicalMaterial({
    color: '#255c99',        // Classic Marina / Dusk Blue
    metalness: 0.58,
    roughness: 0.24,
    clearcoat: 1.0,
    clearcoatRoughness: 0.14,
    bumpMap: rainBump,
    bumpScale: 0.008,
  });

  const roofPaintMat = new THREE.MeshPhysicalMaterial({
    color: '#205188',
    metalness: 0.52,
    roughness: 0.26,
    clearcoat: 0.95,
    clearcoatRoughness: 0.16,
  });

  const chromeMat = new THREE.MeshStandardMaterial({
    color: '#e5ecf2',
    metalness: 0.94,
    roughness: 0.14,
  });

  const darkTrimMat = new THREE.MeshStandardMaterial({
    color: '#1b1f24',
    roughness: 0.72,
    metalness: 0.2,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: '#16181a',
    roughness: 0.88,
  });

  const whitewallMat = new THREE.MeshStandardMaterial({
    color: '#d8dad5',
    roughness: 0.65,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#88a8c4',
    transparent: true,
    opacity: 0.34,
    roughness: 0.08,
    metalness: 0.1,
    transmission: 0.35,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
  });

  const interiorVinylMat = new THREE.MeshStandardMaterial({
    color: '#344c69', // Vintage blue vinyl bench upholstery
    roughness: 0.68,
    metalness: 0.05,
  });

  const carpetMat = new THREE.MeshStandardMaterial({
    color: '#233142',
    roughness: 0.95,
  });

  const blanketPlaidTex = createPlaidBlanketTexture('#8a2b2b', '#e2c58a', '#23384d');
  const blanketMat = new THREE.MeshStandardMaterial({
    map: blanketPlaidTex,
    roughness: 0.92,
  });

  const pillowMat = new THREE.MeshStandardMaterial({
    color: '#e8e0cf',
    roughness: 0.88,
  });

  // =========================================================================
  // 1. LOWER BODY & CLASSIC LONG-ROOF IMPALA SILHOUETTE
  //    Local +Z = Front hood (2.68m), Local -Z = Rear tailgate (-2.68m)
  //    Width = 2.02m (X: -1.01 to +1.01)
  // =========================================================================

  // Undercarriage / Floor pan
  const floorPan = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.14, 5.18), darkTrimMat);
  floorPan.position.set(0, 0.42, 0);
  floorPan.castShadow = true;
  bodyRoot.add(floorPan);

  // Front Hood & Engine Bay (Z: +1.05 to +2.64)
  const frontBlock = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.54, 1.62), bluePaintMat);
  frontBlock.position.set(0, 0.76, 1.84);
  frontBlock.castShadow = true;
  frontBlock.receiveShadow = true;
  bodyRoot.add(frontBlock);

  // Subtle sculpted hood bulge
  const hoodCrest = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.08, 1.48), bluePaintMat);
  hoodCrest.position.set(0, 1.05, 1.82);
  bodyRoot.add(hoodCrest);

  // Left Side Body Panel (Driver side X = -0.97, full length)
  const leftBody = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 3.64), bluePaintMat);
  leftBody.position.set(-0.95, 0.76, -0.78);
  leftBody.castShadow = true;
  leftBody.receiveShadow = true;
  bodyRoot.add(leftBody);

  // Right Side Body Panel — Split around passenger middle door (Z: -0.78 to +0.26) so door opens!
  const rightRearQuarter = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 1.86), bluePaintMat);
  rightRearQuarter.position.set(0.95, 0.76, -1.68);
  rightRearQuarter.castShadow = true;
  bodyRoot.add(rightRearQuarter);

  const rightFrontDoor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.86), bluePaintMat);
  rightFrontDoor.position.set(0.95, 0.76, 0.65);
  rightFrontDoor.castShadow = true;
  bodyRoot.add(rightFrontDoor);

  // Animated Passenger Middle Door (X = +0.95, Z: -0.75 to +0.22, hinged at front edge Z = +0.22)
  const sideDoorPivot = new THREE.Group();
  sideDoorPivot.position.set(0.96, 0.48, 0.22);
  bodyRoot.add(sideDoorPivot);

  const sideDoorLower = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.96), bluePaintMat);
  sideDoorLower.position.set(0, 0.28, -0.48);
  sideDoorLower.castShadow = true;
  sideDoorPivot.add(sideDoorLower);

  const sideDoorTrim = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.04, 0.95), chromeMat);
  sideDoorTrim.position.set(0.01, 0.36, -0.48);
  sideDoorPivot.add(sideDoorTrim);

  const sideDoorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.14), chromeMat);
  sideDoorHandle.position.set(0.06, 0.46, -0.82);
  sideDoorPivot.add(sideDoorHandle);

  const sideDoorWindow = new THREE.Mesh(new THREE.PlaneGeometry(0.88, 0.46), glassMat);
  sideDoorWindow.rotation.y = Math.PI / 2;
  sideDoorWindow.position.set(0.01, 0.81, -0.48);
  sideDoorPivot.add(sideDoorWindow);

  const sideDoorTopFrame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.96), chromeMat);
  sideDoorTopFrame.position.set(0, 1.05, -0.48);
  sideDoorPivot.add(sideDoorTopFrame);

  // Classic Chrome Beltline Spear Trim along sides
  const leftTrim = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.045, 5.15), chromeMat);
  leftTrim.position.set(-1.015, 0.84, 0.0);
  bodyRoot.add(leftTrim);

  const rightTrimRear = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.045, 1.85), chromeMat);
  rightTrimRear.position.set(1.015, 0.84, -1.68);
  bodyRoot.add(rightTrimRear);

  const rightTrimFront = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.045, 2.38), chromeMat);
  rightTrimFront.position.set(1.015, 0.84, 1.42);
  bodyRoot.add(rightTrimFront);

  // =========================================================================
  // 2. LONG-ROOF GREENHOUSE, PILLARS, ROOF RACK & WINDOWS
  // =========================================================================
  const roofPanel = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.09, 3.36), roofPaintMat);
  roofPanel.position.set(0, 1.61, -0.86);
  roofPanel.castShadow = true;
  roofPanel.receiveShadow = true;
  bodyRoot.add(roofPanel);

  // Roof Chrome Luggage Rack (Iconic 1960s/70s Station Wagon detail!)
  const rackRailGeo = new THREE.CylinderGeometry(0.018, 0.018, 2.25, 8);
  rackRailGeo.rotateX(Math.PI / 2);
  [-0.72, 0.72].forEach((rx) => {
    const rail = new THREE.Mesh(rackRailGeo, chromeMat);
    rail.position.set(rx, 1.73, -1.18);
    bodyRoot.add(rail);
    [-2.25, -1.18, -0.1].forEach((rz) => {
      const stanchion = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.1, 6), chromeMat);
      stanchion.position.set(rx, 1.68, rz);
      bodyRoot.add(stanchion);
    });
  });
  [-2.2, -0.2].forEach((rz) => {
    const crossBar = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.025, 0.035), chromeMat);
    crossBar.position.set(0, 1.72, rz);
    bodyRoot.add(crossBar);
  });

  // Pillars (A, B, C, D pillars on both sides)
  const addPillar = (x, z, tiltX = 0, w = 0.07) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w, 0.62, 0.08), bluePaintMat);
    p.position.set(x, 1.32, z);
    p.rotation.x = tiltX;
    p.rotation.z = x > 0 ? 0.14 : -0.14;
    p.castShadow = true;
    bodyRoot.add(p);
  };
  [-0.9, 0.9].forEach((sx) => {
    addPillar(sx, 0.94, -0.34, 0.07);  // A-pillar (slanted windshield)
    addPillar(sx, 0.24, 0.0, 0.07);    // B-pillar
    addPillar(sx, -0.78, 0.0, 0.08);   // C-pillar
    addPillar(sx, -2.48, 0.16, 0.11);  // D-pillar (classic wagon rear pillar)
  });

  // Slanted Front Windshield
  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 0.68), glassMat);
  windshield.position.set(0, 1.32, 0.98);
  windshield.rotation.x = -0.38;
  bodyRoot.add(windshield);

  // Side Glass Windows (clear enough to see warm lit kids inside!)
  const addSideWindow = (x, z, len) => {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.48), glassMat);
    win.rotation.y = Math.PI / 2;
    win.position.set(x, 1.31, z);
    bodyRoot.add(win);
  };
  addSideWindow(-0.92, 0.56, 0.72);
  addSideWindow(-0.92, -0.27, 0.95);
  addSideWindow(-0.92, -1.62, 1.56);
  addSideWindow(0.92, 0.56, 0.72);
  addSideWindow(0.92, -1.62, 1.56);

  // Animated Sweeping Windshield Wipers
  const wiperPivots = [];
  [-0.42, 0.34].forEach((wx) => {
    const wp = new THREE.Group();
    wp.position.set(wx, 1.06, 1.12);
    wp.rotation.x = -0.38;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.42, 0.015), darkTrimMat);
    arm.position.y = 0.21;
    wp.add(arm);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.32, 0.025), darkTrimMat);
    blade.position.set(0.03, 0.26, -0.01);
    wp.add(blade);
    bodyRoot.add(wp);
    wiperPivots.push(wp);
  });

  // =========================================================================
  // 3. DROP-DOWN REAR TAILGATE (Classic Impala Station Wagon Cargo Entrance!)
  // =========================================================================
  const tailgatePivot = new THREE.Group();
  tailgatePivot.position.set(0, 0.50, -2.58);
  bodyRoot.add(tailgatePivot);

  const tailgateLower = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.54, 0.12), bluePaintMat);
  tailgateLower.position.set(0, 0.27, 0);
  tailgateLower.castShadow = true;
  tailgatePivot.add(tailgateLower);

  // Chrome "IMPALA" tailgate trim strip
  const tgChrome = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.07, 0.14), chromeMat);
  tgChrome.position.set(0, 0.45, -0.01);
  tailgatePivot.add(tgChrome);

  // Rear license plate (Massachusetts classic vintage look!)
  const plateMat = new THREE.MeshStandardMaterial({ color: '#e6e8dc', roughness: 0.4 });
  const licensePlate = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.02), plateMat);
  licensePlate.position.set(0, 0.24, -0.07);
  tailgatePivot.add(licensePlate);

  // Retractable rear wagon glass (slides down into tailgate when opening!)
  const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.66, 0.50), glassMat);
  rearGlass.position.set(0, 0.80, 0.02);
  tailgatePivot.add(rearGlass);

  // =========================================================================
  // 4. FRONT GRILLE, CHROME BUMPERS, QUAD HEADLIGHTS & CLASSIC TAILLIGHTS
  // =========================================================================
  // Chrome Bumpers
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.18, 0.22), chromeMat);
  frontBumper.position.set(0, 0.52, 2.71);
  frontBumper.castShadow = true;
  bodyRoot.add(frontBumper);

  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.18, 0.22), chromeMat);
  rearBumper.position.set(0, 0.48, -2.72);
  rearBumper.castShadow = true;
  bodyRoot.add(rearBumper);

  // Front Grille
  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.26, 0.08), darkTrimMat);
  grille.position.set(0, 0.78, 2.64);
  bodyRoot.add(grille);

  const grilleBar = new THREE.Mesh(new THREE.BoxGeometry(1.90, 0.04, 0.10), chromeMat);
  grilleBar.position.set(0, 0.78, 2.66);
  bodyRoot.add(grilleBar);

  // Quad Round Headlights (Iconic Chevrolet Impala!)
  const headlightMat = new THREE.MeshBasicMaterial({ color: '#fff3cf' });
  const headlightGlowTex = createGlowSpriteTexture('rgba(255,244,205,1)', 'rgba(255,215,130,0)');
  const hlPositions = [-0.78, -0.56, 0.56, 0.78];
  hlPositions.forEach((hx) => {
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 14), headlightMat);
    lamp.rotation.x = Math.PI / 2;
    lamp.position.set(hx, 0.79, 2.66);
    bodyRoot.add(lamp);

    const bezel = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.015, 8, 16), chromeMat);
    bezel.position.set(hx, 0.79, 2.69);
    bodyRoot.add(bezel);
  });

  // Real Headlight SpotLights + Volumetric Fog Cones cutting through the rain!
  const leftHeadlight = new THREE.SpotLight('#ffebc2', 26, 48, Math.PI / 4.2, 0.62, 1.35);
  leftHeadlight.position.set(-0.67, 0.82, 2.75);
  const leftTarget = new THREE.Object3D();
  leftTarget.position.set(-1.6, -2.2, 24);
  bodyRoot.add(leftTarget);
  leftHeadlight.target = leftTarget;
  bodyRoot.add(leftHeadlight);

  const rightHeadlight = new THREE.SpotLight('#ffebc2', 26, 48, Math.PI / 4.2, 0.62, 1.35);
  rightHeadlight.position.set(0.67, 0.82, 2.75);
  const rightTarget = new THREE.Object3D();
  rightTarget.position.set(1.6, -2.2, 24);
  bodyRoot.add(rightTarget);
  rightHeadlight.target = rightTarget;
  bodyRoot.add(rightHeadlight);

  // Volumetric headlight cones (smooth Fresnel + distance-faded rain-mist beams — zero faceted edges!)
  const coneGeo = new THREE.ConeGeometry(2.75, 16.0, 32, 1, true);
  coneGeo.translate(0, -8.0, 0);
  coneGeo.rotateX(-Math.PI / 2);
  const coneMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color('#ffe8b5') },
      uOpacity: { value: 0.11 },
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
        float edge = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 2.4);
        float axial = smoothstep(0.0, 0.92, vUv.y) * smoothstep(1.0, 0.72, vUv.y);
        gl_FragColor = vec4(uColor, edge * axial * uOpacity);
      }
    `,
  });
  [-0.67, 0.67].forEach((hx) => {
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(hx, 0.80, 2.72);
    cone.rotation.x = 0.09;
    bodyRoot.add(cone);

    const halo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: headlightGlowTex,
        transparent: true,
        opacity: 0.55,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    halo.position.set(hx, 0.79, 2.74);
    halo.scale.set(0.85, 0.85, 1);
    bodyRoot.add(halo);
  });

  // Glowing Red Taillights + Warm Red Tail Glow
  const tailMat = new THREE.MeshBasicMaterial({ color: '#ff2820' });
  const redGlowTex = createGlowSpriteTexture('rgba(255,55,40,1)', 'rgba(255,20,10,0)');
  [-0.84, 0.84].forEach((tx) => {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.08), tailMat);
    tail.position.set(tx, 0.78, -2.62);
    bodyRoot.add(tail);

    const rHalo = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: redGlowTex,
        transparent: true,
        opacity: 0.42,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    rHalo.position.set(tx, 0.78, -2.72);
    rHalo.scale.set(0.75, 0.75, 1);
    bodyRoot.add(rHalo);
  });

  const rearRedLight = new THREE.PointLight('#ff3020', 2.4, 7.5, 1.8);
  rearRedLight.position.set(0, 0.75, -3.15);
  bodyRoot.add(rearRedLight);

  // =========================================================================
  // 5. FOUR WHEELS WITH WHITEWALLS & CHROME HUBCAPS
  // =========================================================================
  const wheelCoords = [
    [-0.96, 0.39, 1.68],
    [0.96, 0.39, 1.68],
    [-0.96, 0.39, -1.56],
    [0.96, 0.39, -1.56],
  ];
  wheelCoords.forEach(([wx, wy, wz]) => {
    const wGroup = new THREE.Group();
    wGroup.position.set(wx, wy, wz);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.24, 22), tireMat);
    tire.rotation.z = Math.PI / 2;
    tire.castShadow = true;
    wGroup.add(tire);

    const sideSign = Math.sign(wx);
    const whitewall = new THREE.Mesh(new THREE.RingGeometry(0.21, 0.28, 22), whitewallMat);
    whitewall.rotation.y = sideSign > 0 ? Math.PI / 2 : -Math.PI / 2;
    whitewall.position.x = sideSign * 0.123;
    wGroup.add(whitewall);

    const hubcap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.20, 0.04, 18), chromeMat);
    hubcap.rotation.z = Math.PI / 2;
    hubcap.position.x = sideSign * 0.125;
    wGroup.add(hubcap);

    root.add(wGroup);
  });

  // =========================================================================
  // 6. COZY INTERIOR — FRONT BENCH, MIDDLE BENCH & FOLDED REAR CARGO DECK
  //    (Where Mike & Ellen sit/curl up, and Katy & Jon sleep on the quilt!)
  // =========================================================================
  // Interior Floor Carpet
  const interiorFloor = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.05, 3.4), carpetMat);
  interiorFloor.position.set(0, 0.51, -0.78);
  bodyRoot.add(interiorFloor);

  // Dashboard & Steering Wheel
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.28, 0.36), darkTrimMat);
  dash.position.set(0, 0.96, 0.88);
  bodyRoot.add(dash);

  // Subtle green-amber glowing vintage instrument cluster
  const gauges = new THREE.Mesh(
    new THREE.PlaneGeometry(0.45, 0.11),
    new THREE.MeshBasicMaterial({ color: '#6be6a8' })
  );
  gauges.position.set(-0.44, 0.98, 0.69);
  gauges.rotation.y = Math.PI;
  bodyRoot.add(gauges);

  const steeringWheel = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.02, 8, 18), darkTrimMat);
  steeringWheel.position.set(-0.45, 1.04, 0.58);
  steeringWheel.rotation.x = 0.35;
  bodyRoot.add(steeringWheel);

  // Front Bench Seat (Mom & Dad)
  const frontCushion = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.20, 0.54), interiorVinylMat);
  frontCushion.position.set(0, 0.64, 0.32);
  bodyRoot.add(frontCushion);
  const frontBack = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.52, 0.16), interiorVinylMat);
  frontBack.position.set(0, 0.94, 0.08);
  frontBack.rotation.x = -0.14;
  bodyRoot.add(frontBack);

  // Middle Bench Seat (Mike & Ellen curl up here!)
  const midCushion = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.20, 0.54), interiorVinylMat);
  midCushion.position.set(0, 0.64, -0.52);
  bodyRoot.add(midCushion);
  const midBack = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.50, 0.16), interiorVinylMat);
  midBack.position.set(0, 0.92, -0.78);
  midBack.rotation.x = -0.14;
  bodyRoot.add(midBack);

  // Rear Cargo Sleeping Bed (Folded flat deck with thick quilted blanket & pillows for Katy & Jon!)
  const cargoDeck = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.14, 1.56), carpetMat);
  cargoDeck.position.set(0, 0.59, -1.68);
  bodyRoot.add(cargoDeck);

  const cargoQuilt = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 1.44), blanketMat);
  cargoQuilt.position.set(0, 0.69, -1.68);
  bodyRoot.add(cargoQuilt);

  // Two soft pillows at the forward end of the cargo bed for the twins!
  const pillowKaty = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.30), pillowMat);
  pillowKaty.position.set(-0.36, 0.76, -1.18);
  pillowKaty.rotation.y = 0.08;
  bodyRoot.add(pillowKaty);

  const pillowJon = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.30), pillowMat);
  pillowJon.position.set(0.36, 0.76, -1.18);
  pillowJon.rotation.y = -0.06;
  bodyRoot.add(pillowJon);

  // Warm Golden Interior Dome Light (makes the station wagon feel like a true sanctuary in the storm!)
  const domeFixture = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 10, 8),
    new THREE.MeshBasicMaterial({ color: '#ffdfa0' })
  );
  domeFixture.scale.set(1.2, 0.45, 1.8);
  domeFixture.position.set(0, 1.54, -0.95);
  bodyRoot.add(domeFixture);

  const domeLight = new THREE.PointLight('#ffbf69', 3.4, 7.5, 1.6);
  domeLight.position.set(0, 1.45, -1.0);
  bodyRoot.add(domeLight);

  // Subtle warm tail-deck light when tailgate opens so player sees Katy & Jon clearly
  const cargoLight = new THREE.PointLight('#ffca7a', 1.2, 5.2, 1.7);
  cargoLight.position.set(0, 1.42, -2.05);
  bodyRoot.add(cargoLight);

  // Interactive Door & Tailgate State
  let targetSideDoorOpen = 0; // 0..1
  let currentSideDoorOpen = 0;
  let targetTailgateOpen = 0; // 0..1
  let currentTailgateOpen = 0;

  // Helper to get world positions for gameplay triggers & camera framing
  const localToWorld = (lx, ly, lz) => {
    const v = new THREE.Vector3(lx, ly, lz);
    root.updateMatrixWorld(true);
    return v.applyMatrix4(root.matrixWorld);
  };

  return {
    root,
    bodyRoot,
    setSideDoorOpen(open) {
      targetSideDoorOpen = open ? 1 : 0;
    },
    setTailgateOpen(open) {
      targetTailgateOpen = open ? 1 : 0;
    },
    getSideDoorWorldPos() {
      return localToWorld(1.75, 0, -0.35);
    },
    getTailgateWorldPos() {
      return localToWorld(0, 0, -3.55);
    },
    getInteriorSlot(slotName) {
      // Returns local position & rotation inside bodyRoot for tucked-in family members
      switch (slotName) {
        case 'mike':
          return { pos: new THREE.Vector3(-0.42, 0.78, -0.52), rotY: 0.15, pose: 'seated_sleep' };
        case 'ellen':
          return { pos: new THREE.Vector3(0.42, 0.78, -0.52), rotY: -0.25, pose: 'seated_sleep' };
        case 'katy':
          return { pos: new THREE.Vector3(-0.36, 0.77, -1.66), rotY: 0.08, pose: 'lying_sleep' };
        case 'jon':
          return { pos: new THREE.Vector3(0.36, 0.77, -1.66), rotY: -0.06, pose: 'lying_sleep' };
        case 'mom':
          return { pos: new THREE.Vector3(0.44, 0.76, 0.34), rotY: 0.0, pose: 'seated_awake' };
        case 'dad':
          return { pos: new THREE.Vector3(-0.44, 0.76, 0.34), rotY: 0.0, pose: 'seated_awake' };
        default:
          return { pos: new THREE.Vector3(0, 0.78, -1.5), rotY: 0, pose: 'lying_sleep' };
      }
    },
    getWorldCenter() {
      return localToWorld(0, 1.0, -0.4);
    },
    update(time, dt, windStrength) {
      // Gentle V8 idle vibration + subtle wind rocking on suspension
      bodyRoot.position.y = Math.sin(time * 24) * 0.0025;
      bodyRoot.rotation.z = Math.sin(time * 1.9) * 0.008 * windStrength;

      // Sweeping windshield wipers (faster when storm intensifies!)
      const wiperSpeed = 3.2 + windStrength * 2.4;
      const sweep = Math.sin(time * wiperSpeed) * 0.55 - 0.15;
      wiperPivots.forEach((wp) => {
        wp.rotation.z = sweep;
      });

      // Smooth passenger door animation
      currentSideDoorOpen = THREE.MathUtils.lerp(currentSideDoorOpen, targetSideDoorOpen, dt * 4.2);
      sideDoorPivot.rotation.y = currentSideDoorOpen * 1.18;

      // Smooth classic station wagon tailgate drop-down & glass slide
      currentTailgateOpen = THREE.MathUtils.lerp(currentTailgateOpen, targetTailgateOpen, dt * 3.8);
      tailgatePivot.rotation.x = -currentTailgateOpen * (Math.PI * 0.48);
      rearGlass.position.y = 0.80 - currentTailgateOpen * 0.56;
      rearGlass.visible = currentTailgateOpen < 0.82;

      // Warm dome light brightens invitingly when doors/tailgate are open
      const openBoost = Math.max(currentSideDoorOpen, currentTailgateOpen);
      domeLight.intensity = 2.8 + openBoost * 2.6;
      cargoLight.intensity = 1.0 + currentTailgateOpen * 3.2;
    },
  };
}
