import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { RotateCcw } from 'lucide-react';

// Pre-allocated math helpers outside render loop (zero per-frame allocations)
const _upVec = new THREE.Vector3(0, 1, 0);
const _targetQuat = new THREE.Quaternion();
const _vPos = new THREE.Vector3();
const _dummy = new THREE.Object3D();

function createPitchTexture(maxAniso: number): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const cx = size / 2;
  const cy = size / 2;

  // Mowed emerald grass rings / stripes clipped to circular pitch
  ctx.fillStyle = '#0A3B22';
  ctx.fillRect(0, 0, size, size);

  const stripeCount = 12;
  const stripeW = size / stripeCount;
  for (let i = 0; i < stripeCount; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#0E4E2D' : '#0B3E24';
    ctx.fillRect(i * stripeW, 0, stripeW + 1, size);
  }

  // Subtle turf grain
  for (let i = 0; i < 4500; i++) {
    const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
    const y = (Math.sin(i * 78.233) * 43758.5453) % 1;
    const px = Math.abs(x) * size;
    const py = Math.abs(y) * size;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(56, 189, 248, 0.035)' : 'rgba(255,255,255,0.035)';
    ctx.fillRect(px, py, 2, 2);
  }

  // Radial stadium spotlight falloff on pitch
  const radGrad = ctx.createRadialGradient(cx, cy, size * 0.05, cx, cy, size * 0.5);
  radGrad.addColorStop(0, 'rgba(34, 197, 94, 0.18)');
  radGrad.addColorStop(0.65, 'rgba(10, 49, 97, 0.08)');
  radGrad.addColorStop(1, 'rgba(4, 11, 23, 0.55)');
  ctx.fillStyle = radGrad;
  ctx.fillRect(0, 0, size, size);

  // Crisp chalk pitch markings
  ctx.strokeStyle = 'rgba(226, 242, 234, 0.82)';
  ctx.lineWidth = 6;

  // Outer pitch boundary circle
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.44, 0, Math.PI * 2);
  ctx.stroke();

  // Halfway line
  ctx.beginPath();
  ctx.moveTo(cx - size * 0.44, cy);
  ctx.lineTo(cx + size * 0.44, cy);
  ctx.stroke();

  // Center circle
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.16, 0, Math.PI * 2);
  ctx.stroke();

  // Center spot
  ctx.fillStyle = '#E2F2EA';
  ctx.beginPath();
  ctx.arc(cx, cy, 10, 0, Math.PI * 2);
  ctx.fill();

  // Penalty box hints top and bottom
  ctx.strokeRect(cx - size * 0.18, cy - size * 0.41, size * 0.36, size * 0.11);
  ctx.strokeRect(cx - size * 0.18, cy + size * 0.3, size * 0.36, size * 0.11);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = maxAniso;
  return texture;
}

function createFootballLeatherTexture(maxAniso: number): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const w = 1024;
  const h = 512;

  const mapCanvas = document.createElement('canvas');
  mapCanvas.width = w;
  mapCanvas.height = h;
  const ctx = mapCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = w;
  roughCanvas.height = h;
  const rCtx = roughCanvas.getContext('2d')!;

  // Clean off-white / pearl synthetic leather base (never blinding pure #fff)
  ctx.fillStyle = '#DCE6F2';
  ctx.fillRect(0, 0, w, h);

  rCtx.fillStyle = '#686868';
  rCtx.fillRect(0, 0, w, h);

  // Subtle geometric panel grid & emerald/gold/navy tournament accents
  const cols = 10;
  const rows = 5;
  const cellW = w / cols;
  const cellH = h / rows;

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const px = (col + (row % 2 === 0 ? 0.5 : 0)) * cellW;
      const py = (row + 0.5) * cellH;
      const radius = Math.min(cellW, cellH) * 0.38;

      // Dynamic GRSEI signature stripe patterns across panels
      ctx.save();
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i + Math.PI / 6;
        const vx = px + Math.cos(angle) * radius;
        const vy = py + Math.sin(angle) * radius;
        if (i === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();

      if ((row + col) % 3 === 0) {
        ctx.fillStyle = '#0B254B';
      } else if ((row + col) % 3 === 1) {
        ctx.fillStyle = '#146B38';
      } else {
        ctx.fillStyle = '#CFDAE7';
      }
      ctx.fill();

      ctx.lineWidth = 5;
      ctx.strokeStyle = '#071429';
      ctx.stroke();

      // Gold micro-seam trim on accent panels
      if (row === 2) {
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#F59E0B';
        ctx.stroke();
      }
      ctx.restore();

      // Roughness groove on seam
      rCtx.save();
      rCtx.beginPath();
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI / 3) * i + Math.PI / 6;
        const vx = px + Math.cos(angle) * radius;
        const vy = py + Math.sin(angle) * radius;
        if (i === 0) rCtx.moveTo(vx, vy);
        else rCtx.lineTo(vx, vy);
      }
      rCtx.closePath();
      rCtx.lineWidth = 7;
      rCtx.strokeStyle = '#D8D8D8';
      rCtx.stroke();
      rCtx.restore();
    }
  }

  // Subtle leather pebble grain
  for (let i = 0; i < 6000; i++) {
    const gx = Math.abs((Math.sin(i * 45.21) * 91823.1) % 1) * w;
    const gy = Math.abs((Math.sin(i * 19.77) * 51823.9) % 1) * h;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(6,17,36,0.06)';
    ctx.fillRect(gx, gy, 2, 2);
  }

  const map = new THREE.CanvasTexture(mapCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.ClampToEdgeWrapping;
  map.anisotropy = maxAniso;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.ClampToEdgeWrapping;
  roughnessMap.anisotropy = maxAniso;

  return { map, roughnessMap };
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(
    size / 2,
    size / 2,
    size * 0.05,
    size / 2,
    size / 2,
    size * 0.48
  );
  grad.addColorStop(0, 'rgba(2, 6, 16, 0.82)');
  grad.addColorStop(0.5, 'rgba(2, 6, 16, 0.42)');
  grad.addColorStop(1, 'rgba(2, 6, 16, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function HeroFootball3D() {
  const mountRef = useRef<HTMLDivElement>(null);
  const resetTriggerRef = useRef<(() => void) | null>(null);
  const [dragging, setDragging] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)'
    ).matches;

    const isSoftwareGl = (() => {
      try {
        const probeCanvas = document.createElement('canvas');
        const gl = probeCanvas.getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const width = Math.max(container.clientWidth, 300);
    const height = Math.max(container.clientHeight, 320);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x050d1c);
    scene.fog = new THREE.FogExp2(0x050d1c, 0.045);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);
    camera.position.set(0, 1.85, 6.25);
    camera.lookAt(0, 0.15, 0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(width, height, false);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'pan-y';
    container.appendChild(renderer.domElement);

    // Mandatory Studio Environment Reflection on every device
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const disposables: Array<{ dispose: () => void }> = [envTarget];

    // 3-Point Stadium Floodlight Rig (Warm Key + Cool Hemisphere Fill + Cerulean Rim)
    const hemiLight = new THREE.HemisphereLight(0x7dd3fc, 0x051120, 0.95);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff1d6, 2.5);
    keyLight.position.set(4.5, 6.5, 4.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -3.2;
    keyLight.shadow.camera.right = 3.2;
    keyLight.shadow.camera.top = 3.2;
    keyLight.shadow.camera.bottom = -3.2;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.55);
    rimLight.position.set(-4.5, 2.8, -4.0);
    scene.add(rimLight);

    const pitchUplight = new THREE.PointLight(0x22c55e, 1.8, 7.5);
    pitchUplight.position.set(0, -0.75, 0.8);
    scene.add(pitchUplight);

    // Root Stadium Assembly
    const stadiumGroup = new THREE.Group();
    scene.add(stadiumGroup);

    // --- 1. Floodlit Turf Pitch Plinth (Grounded bottom-center) ---
    const pitchRadius = 2.08;
    const plinthGeo = new THREE.CylinderGeometry(pitchRadius, pitchRadius + 0.14, 0.24, 64);
    const plinthMat = new THREE.MeshStandardMaterial({
      color: 0x09162b,
      metalness: 0.72,
      roughness: 0.34,
    });
    const plinthMesh = new THREE.Mesh(plinthGeo, plinthMat);
    plinthMesh.position.y = -1.28;
    plinthMesh.receiveShadow = true;
    stadiumGroup.add(plinthMesh);
    disposables.push(plinthGeo, plinthMat);

    // Turf surface disc (Y offset safely above plinth top to prevent Z-fighting)
    const pitchTex = createPitchTexture(maxAniso);
    const turfGeo = new THREE.CircleGeometry(pitchRadius - 0.06, 64);
    turfGeo.rotateX(-Math.PI / 2);
    const turfMat = new THREE.MeshStandardMaterial({
      map: pitchTex,
      roughness: 0.85,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const turfMesh = new THREE.Mesh(turfGeo, turfMat);
    turfMesh.position.y = -1.14;
    turfMesh.receiveShadow = true;
    stadiumGroup.add(turfMesh);
    disposables.push(pitchTex, turfGeo, turfMat);

    // Brushed Gold Pitch Rim
    const rimGeo = new THREE.TorusGeometry(pitchRadius - 0.02, 0.045, 20, 72);
    rimGeo.rotateX(Math.PI / 2);
    const goldMetalMat = new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      metalness: 0.94,
      roughness: 0.18,
      anisotropy: 0.75,
      clearcoat: 0.35,
    });
    const rimMesh = new THREE.Mesh(rimGeo, goldMetalMat);
    rimMesh.position.y = -1.145;
    stadiumGroup.add(rimMesh);
    disposables.push(rimGeo, goldMetalMat);

    // Soft Radial Contact Shadow Plane
    const shadowTex = createContactShadowTexture();
    const shadowPlaneGeo = new THREE.PlaneGeometry(2.35, 2.35);
    shadowPlaneGeo.rotateX(-Math.PI / 2);
    const shadowPlaneMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.65,
    });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.position.y = -1.115;
    stadiumGroup.add(shadowPlane);
    disposables.push(shadowTex, shadowPlaneGeo, shadowPlaneMat);

    // --- 2. Four Stadium Floodlight Towers Seated Flush on Plinth Rim ---
    const towerPoleGeo = new THREE.CylinderGeometry(0.032, 0.045, 0.92, 12);
    const towerHeadGeo = new THREE.BoxGeometry(0.24, 0.11, 0.08);
    const towerMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      metalness: 0.85,
      roughness: 0.28,
    });
    const floodBulbMat = new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfde68a,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    });
    disposables.push(towerPoleGeo, towerHeadGeo, towerMat, floodBulbMat);

    const towerAngles = [Math.PI * 0.25, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
    towerAngles.forEach((angle) => {
      const tower = new THREE.Group();
      const dist = pitchRadius - 0.04;
      tower.position.set(Math.cos(angle) * dist, -1.15, Math.sin(angle) * dist);
      tower.lookAt(0, -1.15, 0);

      const pole = new THREE.Mesh(towerPoleGeo, towerMat);
      pole.position.y = 0.46;
      tower.add(pole);

      const head = new THREE.Mesh(towerHeadGeo, towerMat);
      head.position.set(0, 0.94, 0.05);
      head.rotation.x = 0.35;
      tower.add(head);

      const lens = new THREE.Mesh(
        new THREE.PlaneGeometry(0.19, 0.075),
        floodBulbMat
      );
      lens.position.set(0, 0.935, 0.095);
      lens.rotation.x = 0.35;
      tower.add(lens);
      disposables.push(lens.geometry);

      stadiumGroup.add(tower);
    });

    // --- 3. Composite Multi-Part Hero 3D Football ---
    const ballPivot = new THREE.Group();
    ballPivot.position.y = 0.34;
    stadiumGroup.add(ballPivot);

    const ballTextures = createFootballLeatherTexture(maxAniso);
    const ballCoreGeo = new THREE.SphereGeometry(1.02, 48, 36);
    const ballCoreMat = new THREE.MeshPhysicalMaterial({
      map: ballTextures.map,
      roughnessMap: ballTextures.roughnessMap,
      roughness: 0.44,
      metalness: 0.06,
      clearcoat: 0.38,
      clearcoatRoughness: 0.28,
    });
    const ballCore = new THREE.Mesh(ballCoreGeo, ballCoreMat);
    ballCore.castShadow = !isSoftwareGl;
    ballCore.receiveShadow = true;
    ballPivot.add(ballCore);
    disposables.push(
      ballTextures.map,
      ballTextures.roughnessMap,
      ballCoreGeo,
      ballCoreMat
    );

    // 12 Sculpted 3D Pentagon Medallion Plates positioned at icosahedron vertices for genuine tactile geometry
    const ico = new THREE.IcosahedronGeometry(1.015, 0);
    const posAttr = ico.getAttribute('position');
    const uniqueVerts: THREE.Vector3[] = [];
    for (let i = 0; i < posAttr.count; i++) {
      _vPos.fromBufferAttribute(posAttr, i);
      if (!uniqueVerts.some((v) => v.distanceToSquared(_vPos) < 0.001)) {
        uniqueVerts.push(_vPos.clone());
      }
    }
    ico.dispose();

    const pentagonGeo = new THREE.CylinderGeometry(0.245, 0.265, 0.042, 5);
    const pentagonMatNavy = new THREE.MeshStandardMaterial({
      color: 0x091d3e,
      roughness: 0.66,
      metalness: 0.14,
    });
    const pentagonMatEmerald = new THREE.MeshStandardMaterial({
      color: 0x15803d,
      roughness: 0.56,
      metalness: 0.18,
    });
    const pentagonRimGeo = new THREE.TorusGeometry(0.245, 0.014, 10, 5);
    pentagonRimGeo.rotateX(Math.PI / 2);
    disposables.push(
      pentagonGeo,
      pentagonMatNavy,
      pentagonMatEmerald,
      pentagonRimGeo
    );

    uniqueVerts.forEach((vertex, idx) => {
      const capGroup = new THREE.Group();
      const normalDir = vertex.clone().normalize();
      capGroup.position.copy(normalDir).multiplyScalar(1.006);
      _targetQuat.setFromUnitVectors(_upVec, normalDir);
      capGroup.quaternion.copy(_targetQuat);

      const plate = new THREE.Mesh(
        pentagonGeo,
        idx % 3 === 0 ? pentagonMatEmerald : pentagonMatNavy
      );
      plate.castShadow = !isSoftwareGl;
      capGroup.add(plate);

      if (idx % 2 === 0) {
        const trim = new THREE.Mesh(pentagonRimGeo, goldMetalMat);
        trim.position.y = 0.015;
        capGroup.add(trim);
      }

      ballPivot.add(capGroup);
    });

    // --- 4. Dual Tilted Orbital Solidarity Rings ---
    const orbitGroup = new THREE.Group();
    orbitGroup.position.y = 0.34;
    stadiumGroup.add(orbitGroup);

    const outerRingGeo = new THREE.TorusGeometry(1.56, 0.022, 16, 96);
    const outerRing = new THREE.Mesh(outerRingGeo, goldMetalMat);
    outerRing.rotation.set(Math.PI * 0.38, Math.PI * 0.12, 0);
    orbitGroup.add(outerRing);

    const innerRingGeo = new THREE.TorusGeometry(1.38, 0.016, 16, 84);
    const ceruleanMetalMat = new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      metalness: 0.88,
      roughness: 0.2,
      emissive: 0x0284c7,
      emissiveIntensity: 0.25,
    });
    const innerRing = new THREE.Mesh(innerRingGeo, ceruleanMetalMat);
    innerRing.rotation.set(-Math.PI * 0.32, Math.PI * 0.22, 0);
    orbitGroup.add(innerRing);
    disposables.push(outerRingGeo, innerRingGeo, ceruleanMetalMat);

    // --- 5. Stadium Light Motes via InstancedMesh (>20 repeated elements) ---
    const moteCount = 28;
    const moteGeo = new THREE.OctahedronGeometry(0.028, 0);
    const moteMat = new THREE.MeshBasicMaterial({
      color: 0xfde68a,
      transparent: true,
      opacity: 0.65,
    });
    const motes = new THREE.InstancedMesh(moteGeo, moteMat, moteCount);
    const moteOrbitData: Array<{
      radius: number;
      speed: number;
      phase: number;
      yBase: number;
      scale: number;
    }> = [];
    for (let i = 0; i < moteCount; i++) {
      const r = 1.65 + ((i * 37) % 100) * 0.011;
      const phase = (i / moteCount) * Math.PI * 2;
      const yBase = -0.8 + ((i * 53) % 100) * 0.022;
      const sc = 0.75 + ((i * 19) % 10) * 0.05;
      moteOrbitData.push({
        radius: r,
        speed: 0.16 + (i % 5) * 0.04,
        phase,
        yBase,
        scale: sc,
      });
      _dummy.position.set(Math.cos(phase) * r, yBase, Math.sin(phase) * r);
      _dummy.scale.setScalar(sc);
      _dummy.updateMatrix();
      motes.setMatrixAt(i, _dummy.matrix);
    }
    motes.instanceMatrix.needsUpdate = true;
    motes.computeBoundingSphere();
    motes.frustumCulled = false;
    stadiumGroup.add(motes);
    disposables.push(moteGeo, moteMat);

    // Pre-warm shaders once on real GPUs
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Pointer Interaction State (Smooth exponential damping via THREE.MathUtils.damp)
    let targetRotX = 0.18;
    let targetRotY = -0.35;
    let currentRotX = targetRotX;
    let currentRotY = targetRotY;
    let pointerDown = false;
    let lastPtrX = 0;
    let lastPtrY = 0;
    let autoSpinAngle = 0;

    resetTriggerRef.current = () => {
      targetRotX = 0.18;
      targetRotY = -0.35;
      autoSpinAngle = 0;
      if (prefersReducedMotion) requestStaticRender();
    };

    const onPointerDown = (e: PointerEvent) => {
      pointerDown = true;
      lastPtrX = e.clientX;
      lastPtrY = e.clientY;
      setDragging(true);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (pointerDown) {
        const dx = e.clientX - lastPtrX;
        const dy = e.clientY - lastPtrY;
        lastPtrX = e.clientX;
        lastPtrY = e.clientY;
        targetRotY += dx * 0.0085;
        targetRotX = THREE.MathUtils.clamp(targetRotX + dy * 0.006, -0.55, 0.7);
        if (prefersReducedMotion) requestStaticRender();
      } else {
        const rect = renderer.domElement.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / Math.max(rect.width, 1) - 0.5) * 2;
        const ny = ((e.clientY - rect.top) / Math.max(rect.height, 1) - 0.5) * 2;
        targetRotX = THREE.MathUtils.clamp(0.18 + ny * 0.14, -0.4, 0.55);
        if (!prefersReducedMotion) {
          targetRotY += nx * 0.003;
        }
      }
    };
    const onPointerUp = () => {
      pointerDown = false;
      setDragging(false);
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    // Resize Observer
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 280);
        const h = Math.max(entry.contentRect.height, 300);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        if (prefersReducedMotion) requestStaticRender();
      }
    });
    resizeObserver.observe(container);

    // Frame Loop & Software-GL Pacing
    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsedTotal = 0;
    let renderBusy = false;
    let renderDirty = false;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (!gl || typeof gl.fenceSync !== 'function') {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestStaticRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        ballPivot.rotation.set(targetRotX, targetRotY, 0);
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty) requestStaticRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const delta = Math.min((now - lastTime) / 1000, 0.1);
      lastTime = now;
      elapsedTotal += delta;

      if (!pointerDown) {
        autoSpinAngle += delta * 0.42;
      }

      currentRotX = THREE.MathUtils.damp(currentRotX, targetRotX, 6.5, delta);
      currentRotY = THREE.MathUtils.damp(
        currentRotY,
        targetRotY + autoSpinAngle,
        6.5,
        delta
      );

      // Smooth levitation & rotation
      const floatOffset = Math.sin(elapsedTotal * 1.45) * 0.08;
      ballPivot.position.y = 0.34 + floatOffset;
      ballPivot.rotation.set(currentRotX, currentRotY, Math.sin(elapsedTotal * 0.6) * 0.06);

      // Gentle shadow breathing matching float height
      const shadowScale = 1 - floatOffset * 0.65;
      shadowPlane.scale.set(shadowScale, 1, shadowScale);

      // Orbital solidarity rings
      orbitGroup.position.y = ballPivot.position.y;
      outerRing.rotation.z = elapsedTotal * 0.25;
      innerRing.rotation.z = -elapsedTotal * 0.34;

      // Update stadium light motes
      for (let i = 0; i < moteCount; i++) {
        const d = moteOrbitData[i];
        const a = d.phase + elapsedTotal * d.speed;
        _dummy.position.set(
          Math.cos(a) * d.radius,
          d.yBase + Math.sin(elapsedTotal * 1.2 + d.phase) * 0.09,
          Math.sin(a) * d.radius
        );
        _dummy.rotation.set(elapsedTotal * 0.7, a, 0);
        _dummy.scale.setScalar(d.scale);
        _dummy.updateMatrix();
        motes.setMatrixAt(i, _dummy.matrix);
      }
      motes.instanceMatrix.needsUpdate = true;

      renderer.render(scene, camera);

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    }

    if (prefersReducedMotion) {
      requestStaticRender();
    } else {
      tick();
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      domEl.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-[360px] sm:h-[430px] lg:h-[490px] rounded-2xl overflow-hidden border border-white/12 bg-[#050D1C] shadow-[0_24px_70px_-15px_rgba(0,114,206,0.35)] select-none">
      {/* Isolated WebGL mount container */}
      <div
        ref={mountRef}
        className={`w-full h-full ${dragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        aria-label="Interactive 3D GRSEI Championship Football and Floodlit Pitch"
        role="img"
      />

      {/* Minimal Top-Left Stadium Label (solid rgba, zero backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-3.5 left-3.5 px-3 py-1.5 rounded-lg bg-[#040914]/90 border border-white/15">
        <p className="font-mono text-[11px] font-medium tracking-wider uppercase text-[#F59E0B]">
          Giharo 3D Pitch · Interactive
        </p>
      </div>

      {/* Bottom Compact Controls Bar (zero center occlusion) */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-3 px-3.5 py-1.5 rounded-lg bg-[#040914]/90 border border-white/15 text-[11px] text-slate-300 whitespace-nowrap">
        <span>Drag to rotate match ball</span>
        <span className="text-white/25" aria-hidden="true">
          |
        </span>
        <button
          type="button"
          onClick={() => resetTriggerRef.current?.()}
          className="inline-flex items-center gap-1 font-medium text-[#38BDF8] hover:text-white transition-colors"
        >
          <RotateCcw className="w-3 h-3" aria-hidden="true" />
          <span>Reset</span>
        </button>
      </div>
    </div>
  );
}
