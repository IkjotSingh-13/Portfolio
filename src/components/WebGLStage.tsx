import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';
import {
  auroraFragmentShader,
  auroraVertexShader,
  coreFragmentShader,
  coreVertexShader,
  particleFragmentShader,
  particleVertexShader,
  postProcessShader,
} from '../webgl/shaders';

export type WebGLQuality = 'ultra' | 'balanced';
export type ShaderTheme = 'cyan' | 'amber' | 'violet';

const THEME_PALETTES: Record<
  ShaderTheme,
  { colorA: string; colorB: string; colorC: string; ring1: string; ring2: string; ring3: string }
> = {
  cyan: {
    colorA: '#38BDF8',
    colorB: '#818CF8',
    colorC: '#F59E0B',
    ring1: '#38BDF8',
    ring2: '#818CF8',
    ring3: '#F59E0B',
  },
  amber: {
    colorA: '#F59E0B',
    colorB: '#FB7185',
    colorC: '#FDE047',
    ring1: '#F59E0B',
    ring2: '#F43F5E',
    ring3: '#38BDF8',
  },
  violet: {
    colorA: '#A855F7',
    colorB: '#2DD4BF',
    colorC: '#EC4899',
    ring1: '#A855F7',
    ring2: '#2DD4BF',
    ring3: '#F472B6',
  },
};

interface WebGLStageProps {
  quality: WebGLQuality;
  theme: ShaderTheme;
  onTelemetry?: (stats: { fps: number; particles: number; webgl2: boolean }) => void;
}

export const WebGLStage: React.FC<WebGLStageProps> = ({
  quality,
  theme,
  onTelemetry,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const qualityRef = useRef<WebGLQuality>(quality);
  const themeRef = useRef<ShaderTheme>(theme);

  useEffect(() => {
    qualityRef.current = quality;
  }, [quality]);

  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isUltra = quality === 'ultra';
    const particleCount = isUltra ? 2200 : 1100;
    // Cap DPR cleanly for crisp visuals + locked high FPS
    const dpr = Math.min(window.devicePixelRatio || 1, isUltra ? 1.5 : 1.25);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      46,
      window.innerWidth / Math.max(window.innerHeight, 1),
      0.1,
      100
    );
    camera.position.set(0, 0, 9.4);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isUltra, // composer handles AA/smoothing; saves GPU fillrate
        powerPreference: 'high-performance',
        alpha: false,
        stencil: false,
      });
    } catch {
      return;
    }

    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(dpr);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.appendChild(renderer.domElement);

    const isWebGL2 = renderer.capabilities.isWebGL2;
    const initialPalette = THEME_PALETTES[themeRef.current];

    // 1. Fast Analytical Aurora Backdrop
    const auroraGeo = new THREE.PlaneGeometry(2, 2);
    const auroraMat = new THREE.ShaderMaterial({
      vertexShader: auroraVertexShader,
      fragmentShader: auroraFragmentShader,
      depthWrite: false,
      depthTest: false,
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uResolution: { value: new THREE.Vector2(window.innerWidth, window.innerHeight) },
        uGlowA: { value: new THREE.Color(initialPalette.colorA) },
        uGlowB: { value: new THREE.Color(initialPalette.colorB) },
      },
    });
    const auroraMesh = new THREE.Mesh(auroraGeo, auroraMat);
    auroraMesh.frustumCulled = false;
    auroraMesh.renderOrder = -10;
    scene.add(auroraMesh);

    // 2. Hero Centerpiece Rig (optimized vertex count for 60+ FPS)
    const rigGroup = new THREE.Group();
    rigGroup.position.set(0.2, 0.15, 0);
    scene.add(rigGroup);

    const coreGeo = new THREE.IcosahedronGeometry(1.55, isUltra ? 22 : 16);
    const coreMat = new THREE.ShaderMaterial({
      vertexShader: coreVertexShader,
      fragmentShader: coreFragmentShader,
      transparent: true,
      uniforms: {
        uTime: { value: 0 },
        uScroll: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
        uHoverIntensity: { value: 0 },
        uColorA: { value: new THREE.Color(initialPalette.colorA) },
        uColorB: { value: new THREE.Color(initialPalette.colorB) },
        uColorC: { value: new THREE.Color(initialPalette.colorC) },
      },
    });
    const coreMesh = new THREE.Mesh(coreGeo, coreMat);
    rigGroup.add(coreMesh);

    const wireGeo = new THREE.IcosahedronGeometry(2.28, 2);
    const wireMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialPalette.colorA),
      wireframe: true,
      transparent: true,
      opacity: 0.12,
      blending: THREE.AdditiveBlending,
    });
    const wireMesh = new THREE.Mesh(wireGeo, wireMat);
    rigGroup.add(wireMesh);

    const ring1Geo = new THREE.TorusGeometry(2.72, 0.013, 12, 96);
    const ring1Mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialPalette.ring1),
      transparent: true,
      opacity: 0.42,
      blending: THREE.AdditiveBlending,
    });
    const ring1 = new THREE.Mesh(ring1Geo, ring1Mat);
    ring1.rotation.set(Math.PI * 0.36, 0.25, 0);
    rigGroup.add(ring1);

    const ring2Geo = new THREE.TorusGeometry(3.18, 0.009, 12, 96);
    const ring2Mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialPalette.ring2),
      transparent: true,
      opacity: 0.28,
      blending: THREE.AdditiveBlending,
    });
    const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
    ring2.rotation.set(-Math.PI * 0.28, -0.4, 0.3);
    rigGroup.add(ring2);

    const ring3Geo = new THREE.TorusGeometry(3.58, 0.008, 10, 96);
    const ring3Mat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(initialPalette.ring3),
      transparent: true,
      opacity: 0.2,
      blending: THREE.AdditiveBlending,
    });
    const ring3 = new THREE.Mesh(ring3Geo, ring3Mat);
    ring3.rotation.set(Math.PI * 0.48, 0.7, -0.2);
    rigGroup.add(ring3);

    const nodeCount = 24;
    const nodeGeo = new THREE.OctahedronGeometry(0.06, 0);
    const nodeMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color('#E0F2FE'),
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });
    const nodesInstanced = new THREE.InstancedMesh(nodeGeo, nodeMat, nodeCount);
    const nodeSeeds = Array.from({ length: nodeCount }, (_, i) => ({
      radius: 2.45 + (i % 4) * 0.42,
      speed: 0.22 + (i % 5) * 0.07,
      phase: (i / nodeCount) * Math.PI * 2,
      tilt: ((i % 7) - 3) * 0.22,
    }));
    rigGroup.add(nodesInstanced);

    // 3. Scroll-Along 3D Perspective Corridor Rings (glides smoothly with scroll!)
    const corridorGroup = new THREE.Group();
    scene.add(corridorGroup);
    const corridorCount = 10;
    const corridorRingGeo = new THREE.RingGeometry(4.4, 4.43, 64);
    const corridorRings: THREE.Mesh[] = [];
    const corridorMats: THREE.MeshBasicMaterial[] = [];

    for (let i = 0; i < corridorCount; i++) {
      const m = new THREE.MeshBasicMaterial({
        color: new THREE.Color(initialPalette.colorA),
        transparent: true,
        opacity: 0.09,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(corridorRingGeo, m);
      corridorGroup.add(mesh);
      corridorRings.push(mesh);
      corridorMats.push(m);
    }

    // 4. Curl-Vortex Neural Particle Field
    const pGeo = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const scales = new Float32Array(particleCount);
    const randoms = new Float32Array(particleCount);
    const colors = new Float32Array(particleCount * 3);

    const palette = [
      new THREE.Color('#38BDF8'),
      new THREE.Color('#818CF8'),
      new THREE.Color('#2DD4BF'),
      new THREE.Color('#F59E0B'),
    ];

    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;
      const r = 3.2 + Math.random() * 13.5;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i3 + 1] = (Math.random() - 0.5) * 22.0;
      positions[i3 + 2] = r * Math.cos(phi) - 3.5;

      scales[i] = 0.6 + Math.random() * 2.0;
      randoms[i] = Math.random();

      const c = palette[Math.random() > 0.92 ? 3 : Math.floor(Math.random() * 3)];
      colors[i3] = c.r;
      colors[i3 + 1] = c.g;
      colors[i3 + 2] = c.b;
    }

    pGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    pGeo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    pGeo.setAttribute('aRandom', new THREE.BufferAttribute(randoms, 1));
    pGeo.setAttribute('aColor', new THREE.BufferAttribute(colors, 3));

    const pMat = new THREE.ShaderMaterial({
      vertexShader: particleVertexShader,
      fragmentShader: particleFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: dpr },
        uScroll: { value: 0 },
        uMouse: { value: new THREE.Vector2(0, 0) },
      },
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    // 5. Half-Resolution Bloom Post-Processing (smooth 60+ FPS)
    let composer: EffectComposer | null = null;
    let bloomPass: UnrealBloomPass | null = null;
    let vignettePass: ShaderPass | null = null;

    if (isUltra) {
      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));

      // Half-resolution bloom significantly boosts FPS while keeping silky glow
      bloomPass = new UnrealBloomPass(
        new THREE.Vector2(
          Math.max(1, Math.floor(window.innerWidth / 2)),
          Math.max(1, Math.floor(window.innerHeight / 2))
        ),
        0.44,
        0.5,
        0.24
      );
      composer.addPass(bloomPass);

      vignettePass = new ShaderPass(postProcessShader);
      composer.addPass(vignettePass);
    }

    const targetMouse = new THREE.Vector2(0, 0);
    const smoothMouse = new THREE.Vector2(0, 0);
    let targetScroll = 0;
    let smoothScroll = 0;
    let scrollVelocity = 0;
    let clickPulse = 0;

    const handlePointerMove = (e: PointerEvent) => {
      targetMouse.x = (e.clientX / window.innerWidth) * 2 - 1;
      targetMouse.y = -(e.clientY / window.innerHeight) * 2 + 1;
    };

    const handlePointerDown = () => {
      clickPulse = 1.05;
    };

    const handleScroll = () => {
      const maxScroll = Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        1
      );
      targetScroll = window.scrollY / maxScroll;
    };

    const handleResize = () => {
      const w = window.innerWidth;
      const h = Math.max(window.innerHeight, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      auroraMat.uniforms.uResolution.value.set(w, h);
      composer?.setSize(w, h);
      bloomPass?.setSize(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);
    handleScroll();

    const targetColorA = new THREE.Color();
    const targetColorB = new THREE.Color();
    const targetColorC = new THREE.Color();

    let rafId = 0;
    const clock = new THREE.Clock();
    const dummy = new THREE.Object3D();
    let frameCount = 0;
    let fpsAccumulator = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      frameCount++;
      fpsAccumulator += delta;
      if (fpsAccumulator >= 0.75 && onTelemetry) {
        onTelemetry({
          fps: Math.round(frameCount / fpsAccumulator),
          particles: particleCount,
          webgl2: isWebGL2,
        });
        frameCount = 0;
        fpsAccumulator = 0;
      }

      const motionFactor = prefersReducedMotion ? 0.15 : 1.0;

      const activePal = THEME_PALETTES[themeRef.current];
      targetColorA.set(activePal.colorA);
      targetColorB.set(activePal.colorB);
      targetColorC.set(activePal.colorC);

      coreMat.uniforms.uColorA.value.lerp(targetColorA, 0.06);
      coreMat.uniforms.uColorB.value.lerp(targetColorB, 0.06);
      coreMat.uniforms.uColorC.value.lerp(targetColorC, 0.06);
      auroraMat.uniforms.uGlowA.value.lerp(targetColorA, 0.05);
      auroraMat.uniforms.uGlowB.value.lerp(targetColorB, 0.05);
      wireMat.color.lerp(targetColorA, 0.06);
      ring1Mat.color.lerp(targetColorA, 0.06);
      ring2Mat.color.lerp(targetColorB, 0.06);
      ring3Mat.color.lerp(targetColorC, 0.06);
      for (let i = 0; i < corridorCount; i++) {
        corridorMats[i].color.lerp(i % 2 === 0 ? targetColorA : targetColorB, 0.06);
      }

      clickPulse = Math.max(0, clickPulse - delta * 2.2);

      smoothMouse.lerp(targetMouse, 0.08);
      const prevScroll = smoothScroll;
      smoothScroll += (targetScroll - smoothScroll) * 0.09;
      scrollVelocity = (smoothScroll - prevScroll) * 35;

      const t = elapsed * motionFactor;
      auroraMat.uniforms.uTime.value = t;
      auroraMat.uniforms.uScroll.value = smoothScroll;
      auroraMat.uniforms.uMouse.value.copy(smoothMouse);

      coreMat.uniforms.uTime.value = t;
      coreMat.uniforms.uScroll.value = smoothScroll;
      coreMat.uniforms.uMouse.value.copy(smoothMouse);
      coreMat.uniforms.uHoverIntensity.value = Math.min(
        smoothMouse.length() * 0.75 + clickPulse + Math.abs(scrollVelocity) * 0.8,
        1.75
      );

      pMat.uniforms.uTime.value = t;
      pMat.uniforms.uScroll.value = smoothScroll;
      pMat.uniforms.uMouse.value.copy(smoothMouse);

      if (vignettePass) {
        vignettePass.uniforms.uTime.value = t;
      }

      // Expressive Scroll-Along 3D Choreography
      const isDesktop = window.innerWidth >= 1024;
      const baseRigX = isDesktop ? 0.35 : 0;
      const scrollWaveX = Math.sin(smoothScroll * Math.PI * 2.4) * (isDesktop ? 3.2 : 0.75);
      const scrollWaveY = Math.cos(smoothScroll * Math.PI * 2.0) * 0.75 - 0.15;
      const scrollScale = 1.0 - Math.sin(smoothScroll * Math.PI) * 0.25 + clickPulse * 0.05;

      rigGroup.position.x = baseRigX + scrollWaveX + smoothMouse.x * 0.35;
      rigGroup.position.y = scrollWaveY + smoothMouse.y * 0.25;
      rigGroup.position.z = -smoothScroll * 2.2;
      rigGroup.scale.setScalar(scrollScale);

      rigGroup.rotation.y = t * 0.16 + smoothMouse.x * 0.4 + smoothScroll * Math.PI * 2.4;
      rigGroup.rotation.x = Math.sin(t * 0.2) * 0.14 - smoothMouse.y * 0.3 + scrollVelocity * 0.45;
      rigGroup.rotation.z = smoothScroll * 0.65;

      wireMesh.rotation.y = -t * 0.12 - smoothScroll * 1.4;
      wireMesh.rotation.z = t * 0.08;

      ring1.rotation.z = t * 0.22 + smoothScroll * 2.0;
      ring2.rotation.z = -t * 0.17 - smoothScroll * 1.6;
      ring3.rotation.x = Math.PI * 0.48 + Math.sin(t * 0.3) * 0.2 + smoothScroll * 1.2;

      // Update Scroll-Along Perspective Corridor Rings
      const zSpan = 26;
      for (let i = 0; i < corridorCount; i++) {
        const ring = corridorRings[i];
        const baseZ = ((i / corridorCount) * zSpan + smoothScroll * zSpan * 2.2) % zSpan;
        const z = baseZ - 17; // spans from -17 to +9
        ring.position.z = z;
        ring.position.x = Math.sin(z * 0.2 + smoothScroll * 4.0) * 0.65;
        ring.position.y = Math.cos(z * 0.18 + smoothScroll * 3.0) * 0.4;
        ring.rotation.z = i * 0.3 + smoothScroll * 1.5;
        const depthFade = THREE.MathUtils.smoothstep(z, -17, -4) * (1.0 - THREE.MathUtils.smoothstep(z, 3, 9));
        corridorMats[i].opacity = depthFade * (0.1 + Math.min(Math.abs(scrollVelocity) * 0.25, 0.18));
      }

      // Orbiting Data Nodes
      for (let i = 0; i < nodeCount; i++) {
        const seed = nodeSeeds[i];
        const a = seed.phase + t * seed.speed + smoothScroll * 1.8;
        const x = Math.cos(a) * seed.radius;
        const z = Math.sin(a) * seed.radius;
        const y = Math.sin(a * 1.5 + seed.phase) * seed.tilt * 1.4;

        dummy.position.set(x, y, z);
        dummy.rotation.set(a, a * 0.7, 0);
        const s = 0.75 + 0.35 * Math.sin(t * 2.0 + seed.phase) + clickPulse * 0.22;
        dummy.scale.setScalar(s);
        dummy.updateMatrix();
        nodesInstanced.setMatrixAt(i, dummy.matrix);
      }
      nodesInstanced.instanceMatrix.needsUpdate = true;

      camera.position.x = smoothMouse.x * 0.38;
      camera.position.y = smoothMouse.y * 0.24 - smoothScroll * 0.3;
      camera.lookAt(0, 0, 0);

      if (composer && qualityRef.current === 'ultra') {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      composer?.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      wireGeo.dispose();
      wireMat.dispose();
      ring1Geo.dispose();
      ring1Mat.dispose();
      ring2Geo.dispose();
      ring2Mat.dispose();
      ring3Geo.dispose();
      ring3Mat.dispose();
      nodeGeo.dispose();
      nodeMat.dispose();
      corridorRingGeo.dispose();
      corridorMats.forEach((m) => m.dispose());
      pGeo.dispose();
      pMat.dispose();
      auroraGeo.dispose();
      auroraMat.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [quality, onTelemetry]);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-0 pointer-events-none"
      aria-hidden="true"
    />
  );
};
