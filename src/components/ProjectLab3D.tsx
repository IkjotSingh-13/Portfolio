import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Box, GitBranch, Play, RotateCcw, Shirt, Sparkles, Video, Wind } from 'lucide-react';

export type LabMode = 'cube' | 'wiki' | 'pipeline' | 'cloth';

interface ProjectLab3DProps {
  mode: LabMode;
  onModeChange: (mode: LabMode) => void;
}

interface MoveDef {
  axis: 'x' | 'y' | 'z';
  layer: -1 | 0 | 1;
  dir: 1 | -1;
  label: string;
}

const CUBE_MOVES: MoveDef[] = [
  { axis: 'x', layer: 1, dir: 1, label: 'R' },
  { axis: 'x', layer: 1, dir: -1, label: "R'" },
  { axis: 'x', layer: -1, dir: 1, label: 'L' },
  { axis: 'x', layer: -1, dir: -1, label: "L'" },
  { axis: 'y', layer: 1, dir: 1, label: 'U' },
  { axis: 'y', layer: 1, dir: -1, label: "U'" },
  { axis: 'y', layer: -1, dir: 1, label: 'D' },
  { axis: 'y', layer: -1, dir: -1, label: "D'" },
  { axis: 'z', layer: 1, dir: 1, label: 'F' },
  { axis: 'z', layer: 1, dir: -1, label: "F'" },
];

export const ProjectLab3D: React.FC<ProjectLab3DProps> = ({ mode, onModeChange }) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const actionRef = useRef<{
    scrambleCube?: () => void;
    solveCube?: () => void;
    resetWiki?: () => void;
    pulsePipeline?: () => void;
  }>({});

  const [cubeMovesLog, setCubeMovesLog] = useState<string[]>(['R', 'U', "F'", 'L']);
  const [cubeStatus, setCubeStatus] = useState<'Solved' | 'Scrambled' | 'Solving...'>('Scrambled');
  const [wikiStats, setWikiStats] = useState({
    hops: 4,
    visited: 38,
    path: 'Python → Algorithm → Graph Theory → Shortest Path',
  });
  const [pipelineStage, setPipelineStage] = useState('Ready — Topic → Script → 3D Frames → Video');
  const [clothWireframe, setClothWireframe] = useState(false);
  const [clothWind, setClothWind] = useState(1.0);

  const clothWireframeRef = useRef(clothWireframe);
  const clothWindRef = useRef(clothWind);

  useEffect(() => {
    clothWireframeRef.current = clothWireframe;
  }, [clothWireframe]);

  useEffect(() => {
    clothWindRef.current = clothWind;
  }, [clothWind]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 520;
    const height = container.clientHeight || 380;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    camera.position.set(4.8, 3.8, 5.4);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.autoRotate = mode !== 'cube';
    controls.autoRotateSpeed = 0.85;

    const ambient = new THREE.AmbientLight(0xdbeafe, 1.35);
    scene.add(ambient);
    const dirLight1 = new THREE.DirectionalLight(0x38bdf8, 2.2);
    dirLight1.position.set(5, 8, 6);
    scene.add(dirLight1);
    const dirLight2 = new THREE.DirectionalLight(0x818cf8, 1.4);
    dirLight2.position.set(-6, -4, -5);
    scene.add(dirLight2);

    const disposables: Array<{ dispose: () => void }> = [];
    let rafId = 0;
    const clock = new THREE.Clock();

    // =========================================================================
    // MODE 1: 3D RUBIK'S CUBE SOLVER
    // =========================================================================
    if (mode === 'cube') {
      camera.position.set(4.6, 3.6, 4.9);
      const cubeRoot = new THREE.Group();
      scene.add(cubeRoot);

      const cubies: THREE.Mesh[] = [];
      const cubieGeo = new THREE.BoxGeometry(0.92, 0.92, 0.92);
      disposables.push(cubieGeo);

      const faceColors = {
        px: 0xef4444,
        nx: 0xf97316,
        py: 0xf8fafc,
        ny: 0xfacc15,
        pz: 0x22c55e,
        nz: 0x3b82f6,
        inner: 0x0f172a,
      };

      const makeMat = (hex: number) => {
        const m = new THREE.MeshStandardMaterial({
          color: hex,
          roughness: 0.25,
          metalness: 0.15,
          emissive: 0x000000,
          emissiveIntensity: 0.18,
        });
        disposables.push(m);
        return m;
      };

      for (let x = -1; x <= 1; x++) {
        for (let y = -1; y <= 1; y++) {
          for (let z = -1; z <= 1; z++) {
            const mats = [
              makeMat(x === 1 ? faceColors.px : faceColors.inner),
              makeMat(x === -1 ? faceColors.nx : faceColors.inner),
              makeMat(y === 1 ? faceColors.py : faceColors.inner),
              makeMat(y === -1 ? faceColors.ny : faceColors.inner),
              makeMat(z === 1 ? faceColors.pz : faceColors.inner),
              makeMat(z === -1 ? faceColors.nz : faceColors.inner),
            ];
            const cubie = new THREE.Mesh(cubieGeo, mats);
            cubie.position.set(x, y, z);
            cubeRoot.add(cubie);
            cubies.push(cubie);
          }
        }
      }

      const historyStack: MoveDef[] = [];
      const queue: Array<{ move: MoveDef; isSolve: boolean }> = [];
      let activeTurn: {
        move: MoveDef;
        pivot: THREE.Group;
        progress: number;
        speed: number;
        isSolve: boolean;
      } | null = null;

      const startNextMove = () => {
        if (activeTurn || queue.length === 0) return;
        const next = queue.shift()!;
        const pivot = new THREE.Group();
        cubeRoot.add(pivot);

        const targetCubies = cubies.filter(
          (c) => Math.round(c.position[next.move.axis]) === next.move.layer
        );
        targetCubies.forEach((c) => pivot.attach(c));

        activeTurn = {
          move: next.move,
          pivot,
          progress: 0,
          speed: next.isSolve ? 5.2 : 7.5,
          isSolve: next.isSolve,
        };
      };

      const enqueueScramble = (count = 6) => {
        if (activeTurn || queue.length > 0) return;
        for (let i = 0; i < count; i++) {
          const mv = CUBE_MOVES[Math.floor(Math.random() * CUBE_MOVES.length)];
          historyStack.push(mv);
          queue.push({ move: mv, isSolve: false });
        }
        setCubeMovesLog(historyStack.map((m) => m.label).slice(-10));
        setCubeStatus('Scrambled');
        startNextMove();
      };

      const enqueueSolve = () => {
        if (activeTurn || queue.length > 0) return;
        if (historyStack.length === 0) {
          setCubeStatus('Solved');
          return;
        }
        setCubeStatus('Solving...');
        const solveLabels: string[] = [];
        while (historyStack.length > 0) {
          const prev = historyStack.pop()!;
          const inverse: MoveDef = {
            axis: prev.axis,
            layer: prev.layer,
            dir: (prev.dir * -1) as 1 | -1,
            label: prev.label.endsWith("'") ? prev.label.slice(0, 1) : `${prev.label}'`,
          };
          solveLabels.push(inverse.label);
          queue.push({ move: inverse, isSolve: true });
        }
        setCubeMovesLog(solveLabels.slice(0, 10));
        startNextMove();
      };

      actionRef.current.scrambleCube = () => enqueueScramble(6);
      actionRef.current.solveCube = enqueueSolve;
      enqueueScramble(4);

      const animateCube = () => {
        rafId = requestAnimationFrame(animateCube);
        const dt = Math.min(clock.getDelta(), 0.05);

        if (activeTurn) {
          activeTurn.progress += dt * activeTurn.speed;
          const clamped = Math.min(activeTurn.progress, 1);
          const eased = 1 - Math.pow(1 - clamped, 3);
          activeTurn.pivot.rotation[activeTurn.move.axis] =
            eased * (Math.PI / 2) * activeTurn.move.dir;

          if (clamped >= 1) {
            const children = [...activeTurn.pivot.children];
            children.forEach((child) => {
              cubeRoot.attach(child);
              child.position.set(
                Math.round(child.position.x),
                Math.round(child.position.y),
                Math.round(child.position.z)
              );
            });
            cubeRoot.remove(activeTurn.pivot);
            const wasSolve = activeTurn.isSolve;
            activeTurn = null;
            if (queue.length > 0) {
              startNextMove();
            } else if (wasSolve && historyStack.length === 0) {
              setCubeStatus('Solved');
            }
          }
        } else {
          cubeRoot.rotation.y += dt * 0.28;
        }

        controls.update();
        renderer.render(scene, camera);
      };
      animateCube();
    }

    // =========================================================================
    // MODE 2: WIKIPEDIA 3D GRAPH PATH OPTIMIZER
    // =========================================================================
    if (mode === 'wiki') {
      camera.position.set(0, 2.5, 8.2);
      const graphGroup = new THREE.Group();
      scene.add(graphGroup);

      const pathTopics = [
        ['Python', 'Algorithm', 'Graph Theory', 'Shortest Path'],
        ['Alan Turing', 'Computer Science', 'Artificial Intelligence', 'Neural Network'],
        ['Chitkara Univ', 'Engineering', 'Computer Vision', 'OpenCV'],
      ];

      let pulseMesh: THREE.Mesh;
      let pathCurve: THREE.CatmullRomCurve3;
      let progress = 0;

      const buildGraph = (variantIdx = 0) => {
        while (graphGroup.children.length > 0) {
          graphGroup.remove(graphGroup.children[0]);
        }

        const totalNodes = 26;
        const nodes: THREE.Vector3[] = [];
        for (let i = 0; i < totalNodes; i++) {
          const phi = Math.acos(1 - (2 * (i + 0.5)) / totalNodes);
          const theta = Math.PI * (1 + Math.sqrt(5)) * i + variantIdx * 0.7;
          const r = 2.1 + (i % 3) * 0.65;
          nodes.push(
            new THREE.Vector3(
              r * Math.sin(phi) * Math.cos(theta),
              r * Math.cos(phi) * 0.85,
              r * Math.sin(phi) * Math.sin(theta)
            )
          );
        }

        const pathIndices = [0, 6, 13, 21];
        const pathSet = new Set(pathIndices);

        const bgPositions: number[] = [];
        for (let i = 0; i < totalNodes; i++) {
          for (let j = i + 1; j < totalNodes; j++) {
            if (nodes[i].distanceTo(nodes[j]) < 2.35) {
              bgPositions.push(
                nodes[i].x,
                nodes[i].y,
                nodes[i].z,
                nodes[j].x,
                nodes[j].y,
                nodes[j].z
              );
            }
          }
        }

        const edgeGeo = new THREE.BufferGeometry();
        edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(bgPositions, 3));
        const edgeMat = new THREE.LineBasicMaterial({
          color: 0x334155,
          transparent: true,
          opacity: 0.48,
        });
        disposables.push(edgeGeo, edgeMat);
        graphGroup.add(new THREE.LineSegments(edgeGeo, edgeMat));

        const nodeGeo = new THREE.SphereGeometry(0.11, 16, 16);
        const pathGeo = new THREE.SphereGeometry(0.19, 20, 20);
        disposables.push(nodeGeo, pathGeo);

        nodes.forEach((pos, idx) => {
          const isStart = idx === pathIndices[0];
          const isEnd = idx === pathIndices[pathIndices.length - 1];
          const isOnPath = pathSet.has(idx);

          const color = isStart
            ? 0xf59e0b
            : isEnd
              ? 0x2dd4bf
              : isOnPath
                ? 0x38bdf8
                : 0x64748b;

          const mat = new THREE.MeshStandardMaterial({
            color,
            emissive: color,
            emissiveIntensity: isOnPath ? 0.9 : 0.2,
            roughness: 0.2,
          });
          disposables.push(mat);
          const mesh = new THREE.Mesh(isOnPath ? pathGeo : nodeGeo, mat);
          mesh.position.copy(pos);
          graphGroup.add(mesh);
        });

        const curvePts = pathIndices.map((idx) => nodes[idx]);
        pathCurve = new THREE.CatmullRomCurve3(curvePts);
        const tubeGeo = new THREE.TubeGeometry(pathCurve, 48, 0.045, 8, false);
        const tubeMat = new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.85,
        });
        disposables.push(tubeGeo, tubeMat);
        graphGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

        const pulseGeo = new THREE.SphereGeometry(0.15, 16, 16);
        const pulseMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
        disposables.push(pulseGeo, pulseMat);
        pulseMesh = new THREE.Mesh(pulseGeo, pulseMat);
        graphGroup.add(pulseMesh);

        progress = 0;
        const topics = pathTopics[variantIdx % pathTopics.length];
        setWikiStats({
          hops: pathIndices.length - 1,
          visited: 28 + variantIdx * 9,
          path: topics.join(' → '),
        });
      };

      let variant = 0;
      buildGraph(0);
      actionRef.current.resetWiki = () => {
        variant += 1;
        buildGraph(variant);
      };

      const animateWiki = () => {
        rafId = requestAnimationFrame(animateWiki);
        const dt = Math.min(clock.getDelta(), 0.05);
        progress = (progress + dt * 0.35) % 1;
        if (pathCurve && pulseMesh) {
          pulseMesh.position.copy(pathCurve.getPointAt(progress));
        }
        controls.update();
        renderer.render(scene, camera);
      };
      animateWiki();
    }

    // =========================================================================
    // MODE 3: AUTOMATED EDUCATIONAL VIDEO GENERATION PIPELINE
    // =========================================================================
    if (mode === 'pipeline') {
      camera.position.set(0, 2.1, 7.6);
      const pipeGroup = new THREE.Group();
      scene.add(pipeGroup);

      const stageConfigs = [
        { x: -2.7, color: 0x38bdf8 },
        { x: -0.9, color: 0x818cf8 },
        { x: 0.9, color: 0xf59e0b },
        { x: 2.7, color: 0x2dd4bf },
      ];

      const stageMeshes: THREE.Mesh[] = [];
      stageConfigs.forEach((cfg, idx) => {
        const geo =
          idx === 0
            ? new THREE.OctahedronGeometry(0.55, 0)
            : idx === 1
              ? new THREE.IcosahedronGeometry(0.55, 1)
              : idx === 2
                ? new THREE.TorusKnotGeometry(0.38, 0.12, 64, 10)
                : new THREE.BoxGeometry(0.82, 0.62, 0.52);

        const mat = new THREE.MeshStandardMaterial({
          color: cfg.color,
          emissive: cfg.color,
          emissiveIntensity: 0.38,
          roughness: 0.2,
          metalness: 0.5,
          wireframe: idx === 1,
        });
        disposables.push(geo, mat);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(cfg.x, 0, 0);
        pipeGroup.add(mesh);
        stageMeshes.push(mesh);
      });

      const spineCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-2.7, 0, 0),
        new THREE.Vector3(-1.8, 0.45, 0.4),
        new THREE.Vector3(-0.9, 0, 0),
        new THREE.Vector3(0, -0.45, -0.4),
        new THREE.Vector3(0.9, 0, 0),
        new THREE.Vector3(1.8, 0.4, 0.3),
        new THREE.Vector3(2.7, 0, 0),
      ]);
      const spineGeo = new THREE.TubeGeometry(spineCurve, 80, 0.035, 8, false);
      const spineMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.45,
      });
      disposables.push(spineGeo, spineMat);
      pipeGroup.add(new THREE.Mesh(spineGeo, spineMat));

      const packetCount = 14;
      const packetGeo = new THREE.SphereGeometry(0.085, 12, 12);
      const packetMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc });
      disposables.push(packetGeo, packetMat);
      const packets = Array.from({ length: packetCount }, (_, i) => {
        const m = new THREE.Mesh(packetGeo, packetMat);
        pipeGroup.add(m);
        return { mesh: m, offset: i / packetCount };
      });

      let boostSpeed = 0;
      actionRef.current.pulsePipeline = () => {
        boostSpeed = 1.6;
        setPipelineStage('Generating Script → Synthesizing Visuals → Rendering MP4...');
        setTimeout(() => {
          setPipelineStage('Pipeline Complete — Video Output Ready');
        }, 1800);
      };

      const animatePipe = () => {
        rafId = requestAnimationFrame(animatePipe);
        const dt = Math.min(clock.getDelta(), 0.05);
        const t = clock.getElapsedTime();
        boostSpeed = Math.max(0, boostSpeed - dt * 0.9);

        stageMeshes.forEach((m, i) => {
          m.rotation.y += dt * (0.65 + i * 0.2 + boostSpeed);
          m.rotation.x = Math.sin(t + i) * 0.25;
        });

        packets.forEach((p) => {
          p.offset = (p.offset + dt * (0.22 + boostSpeed * 0.35)) % 1;
          p.mesh.position.copy(spineCurve.getPointAt(p.offset));
        });

        controls.update();
        renderer.render(scene, camera);
      };
      animatePipe();
    }

    // =========================================================================
    // MODE 4: VIRTUAL TRY-ON 3D CLOTH SIMULATION SHADER
    // =========================================================================
    if (mode === 'cloth') {
      camera.position.set(0, 1.4, 5.4);
      const clothGroup = new THREE.Group();
      scene.add(clothGroup);

      // Stylized mannequin torso guide wireframe
      const torsoGeo = new THREE.CylinderGeometry(0.68, 0.56, 2.3, 24, 8, true);
      const torsoMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.14,
      });
      disposables.push(torsoGeo, torsoMat);
      const torso = new THREE.Mesh(torsoGeo, torsoMat);
      clothGroup.add(torso);

      // Draped cloth cylinder/cape shader surface
      const clothGeo = new THREE.CylinderGeometry(0.84, 1.25, 2.45, 48, 36, true);
      const clothMat = new THREE.ShaderMaterial({
        side: THREE.DoubleSide,
        transparent: true,
        wireframe: clothWireframeRef.current,
        uniforms: {
          uTime: { value: 0 },
          uWind: { value: clothWindRef.current },
        },
        vertexShader: /* glsl */ `
          uniform float uTime;
          uniform float uWind;
          varying vec2 vUv;
          varying float vFold;
          void main() {
            vUv = uv;
            vec3 pos = position;
            float drape = 1.0 - uv.y; // anchored near shoulders (uv.y = 1)
            float wave1 = sin(pos.x * 4.2 + uTime * 2.4) * 0.14 * drape * uWind;
            float wave2 = cos(pos.z * 3.8 - uTime * 1.9 + uv.y * 5.0) * 0.11 * drape * uWind;
            float flutter = sin(uv.x * 18.0 + uTime * 3.2) * 0.045 * drape * uWind;
            pos += normal * (wave1 + wave2 + flutter);
            vFold = wave1 + wave2;
            gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
          }
        `,
        fragmentShader: /* glsl */ `
          varying vec2 vUv;
          varying float vFold;
          void main() {
            vec3 teal = vec3(0.17, 0.83, 0.75);
            vec3 indigo = vec3(0.50, 0.55, 0.97);
            vec3 col = mix(indigo, teal, vUv.y * 0.8 + vFold * 1.6);
            float seam = 1.0 - smoothstep(0.0, 0.03, abs(fract(vUv.x * 12.0) - 0.5));
            col += vec3(0.4, 0.9, 1.0) * seam * 0.22;
            gl_FragColor = vec4(col, 0.88);
          }
        `,
      });
      disposables.push(clothGeo, clothMat);
      const clothMesh = new THREE.Mesh(clothGeo, clothMat);
      clothGroup.add(clothMesh);

      const animateCloth = () => {
        rafId = requestAnimationFrame(animateCloth);
        clothMat.uniforms.uTime.value = clock.getElapsedTime();
        clothMat.uniforms.uWind.value = clothWindRef.current;
        clothMat.wireframe = clothWireframeRef.current;
        controls.update();
        renderer.render(scene, camera);
      };
      animateCloth();
    }

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 520;
      const h = container.clientHeight || 380;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, [mode]);

  return (
    <div className="glass-panel rounded-3xl p-4 sm:p-6 relative overflow-hidden">
      {/* Top Mode Switcher Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-2.5 w-2.5 rounded-full bg-cyan-400 animate-pulse" />
          <span className="font-mono text-xs uppercase tracking-widest text-cyan-300">
            Interactive WebGL 3D Lab
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-slate-950/70 p-1 rounded-xl border border-slate-800/80">
          <button
            type="button"
            onClick={() => onModeChange('cube')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
              mode === 'cube'
                ? 'bg-amber-500/20 text-amber-300 border border-amber-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            Rubik&apos;s Solver
          </button>
          <button
            type="button"
            onClick={() => onModeChange('wiki')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
              mode === 'wiki'
                ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <GitBranch className="w-3.5 h-3.5" />
            Wiki Path Graph
          </button>
          <button
            type="button"
            onClick={() => onModeChange('pipeline')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
              mode === 'pipeline'
                ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Video className="w-3.5 h-3.5" />
            Video Pipeline
          </button>
          <button
            type="button"
            onClick={() => onModeChange('cloth')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
              mode === 'cloth'
                ? 'bg-teal-500/20 text-teal-300 border border-teal-400/40'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Shirt className="w-3.5 h-3.5" />
            Try-On Mesh
          </button>
        </div>
      </div>

      {/* 3D Canvas Viewport */}
      <div className="relative rounded-2xl bg-slate-950/70 border border-slate-800/70 overflow-hidden">
        <div
          ref={mountRef}
          className="w-full h-[320px] sm:h-[370px] cursor-grab active:cursor-grabbing"
          aria-label="Interactive 3D WebGL project demonstration"
        />
        <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 rounded-md bg-slate-950/75 border border-slate-800/80 font-mono text-[11px] text-slate-400">
          Drag to orbit 360°
        </div>
      </div>

      {/* Controls & Telemetry Footer */}
      <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {mode === 'cube' && (
          <>
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs">
                <span className="font-mono text-amber-300">State: {cubeStatus}</span>
                <span className="text-slate-600">|</span>
                <span className="font-mono text-slate-400 truncate max-w-[260px]">
                  Moves: {cubeMovesLog.join(' ')}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Simulates the algorithmic solver engine from my Vision-Based Rubik&apos;s Cube Solver.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => actionRef.current.scrambleCube?.()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800/80 hover:bg-slate-700/80 text-xs font-medium text-slate-200 border border-slate-700 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Scramble
              </button>
              <button
                type="button"
                onClick={() => actionRef.current.solveCube?.()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-xs font-semibold text-amber-200 border border-amber-400/40 transition cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Auto-Solve
              </button>
            </div>
          </>
        )}

        {mode === 'wiki' && (
          <>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
                <span className="text-indigo-300">{wikiStats.hops} Hops</span>
                <span className="text-slate-600">|</span>
                <span className="text-cyan-300">{wikiStats.path}</span>
              </div>
              <p className="text-xs text-slate-400">
                3D directed link topology showing shortest-path traversal between Wikipedia articles.
              </p>
            </div>
            <button
              type="button"
              onClick={() => actionRef.current.resetWiki?.()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 text-xs font-semibold text-indigo-200 border border-indigo-400/40 transition shrink-0 cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Find New Path
            </button>
          </>
        )}

        {mode === 'pipeline' && (
          <>
            <div className="space-y-1">
              <div className="text-xs font-mono text-cyan-300">{pipelineStage}</div>
              <p className="text-xs text-slate-400">
                Data packets flowing across automated topic ingestion, scripting, scene generation &amp; video rendering.
              </p>
            </div>
            <button
              type="button"
              onClick={() => actionRef.current.pulsePipeline?.()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 text-xs font-semibold text-cyan-200 border border-cyan-400/40 transition shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Run Pipeline Pulse
            </button>
          </>
        )}

        {mode === 'cloth' && (
          <>
            <div className="space-y-1">
              <div className="text-xs font-mono text-teal-300">
                GLSL Garment Mesh • Wind {clothWind.toFixed(1)}x • {clothWireframe ? 'Wireframe Topology' : 'Shaded Drape'}
              </div>
              <p className="text-xs text-slate-400">
                Real-time vertex-draped garment simulation inspired by my Virtual Clothing Try-On &amp; 3D Modelling work.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <label className="inline-flex items-center gap-1.5 text-xs font-mono text-slate-300 bg-slate-900/80 px-3 py-1.5 rounded-xl border border-slate-800">
                <Wind className="w-3.5 h-3.5 text-teal-400" />
                <input
                  type="range"
                  min={0.2}
                  max={2.2}
                  step={0.1}
                  value={clothWind}
                  onChange={(e) => setClothWind(parseFloat(e.target.value))}
                  className="w-20 accent-teal-400 cursor-pointer"
                  aria-label="Cloth wind speed"
                />
              </label>
              <button
                type="button"
                onClick={() => setClothWireframe((w) => !w)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-500/20 hover:bg-teal-500/30 text-xs font-semibold text-teal-200 border border-teal-400/40 transition cursor-pointer"
              >
                {clothWireframe ? 'Shaded View' : 'Mesh Wireframe'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
