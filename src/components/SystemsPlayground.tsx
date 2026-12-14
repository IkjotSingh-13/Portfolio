import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  Activity,
  Code,
  Cpu,
  Eraser,
  Eye,
  Play,
  Route,
  Shuffle,
  Sliders,
  Upload,
} from 'lucide-react';

export type SandboxMode = 'cvlab' | 'raymarch' | 'astar';

const RAYMARCH_FRAGMENT = /* glsl */ `
precision highp float;

uniform float uTime;
uniform vec2 uResolution;
uniform vec2 uOrbit;
uniform float uSteps;
uniform float uMorph;
uniform float uWarp;

varying vec2 vUv;

float smin(float a, float b, float k) {
  float h = clamp(0.5 + 0.5 * (b - a) / max(k, 0.001), 0.0, 1.0);
  return mix(b, a, h) - k * h * (1.0 - h);
}

mat2 rot(float a) {
  float s = sin(a), c = cos(a);
  return mat2(c, -s, s, c);
}

float sdTorus(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}

float sdOctahedron(vec3 p, float s) {
  p = abs(p);
  return (p.x + p.y + p.z - s) * 0.57735027;
}

float mapScene(vec3 p) {
  vec3 q = p;
  q.xz *= rot(uTime * 0.45);
  q.xy *= rot(uTime * 0.25);

  float dTorus = sdTorus(q, vec2(1.05, 0.26));
  float dOct = sdOctahedron(q, 0.72);
  float core = mix(dTorus, dOct, 0.5 + 0.5 * sin(uTime * 0.7) * 0.45);

  for (int i = 0; i < 3; i++) {
    float fi = float(i) * 2.094395;
    vec3 orbPos = vec3(
      cos(uTime * 0.9 + fi) * 1.25,
      sin(uTime * 1.2 + fi * 1.3) * 0.55,
      sin(uTime * 0.9 + fi) * 1.25
    );
    float dBall = length(p - orbPos) - 0.24;
    core = smin(core, dBall, uMorph * 0.65);
  }

  float disp = sin(p.x * uWarp * 2.2 + uTime) * cos(p.y * uWarp * 2.2 - uTime) * sin(p.z * uWarp * 2.2) * 0.045;
  return core + disp;
}

vec3 calcNormal(vec3 p) {
  vec2 e = vec2(0.0018, 0.0);
  return normalize(vec3(
    mapScene(p + e.xyy) - mapScene(p - e.xyy),
    mapScene(p + e.yxy) - mapScene(p - e.yxy),
    mapScene(p + e.yyx) - mapScene(p - e.yyx)
  ));
}

float calcAO(vec3 pos, vec3 nor) {
  float occ = 0.0;
  float sca = 1.0;
  for (int i = 0; i < 4; i++) {
    float h = 0.03 + 0.14 * float(i);
    float d = mapScene(pos + h * nor);
    occ += (h - d) * sca;
    sca *= 0.75;
  }
  return clamp(1.0 - 2.4 * occ, 0.0, 1.0);
}

void main() {
  vec2 uv = (vUv - 0.5) * vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);

  float yaw = uOrbit.x * 2.2;
  float pitch = clamp(uOrbit.y * 1.1, -0.9, 0.9);
  vec3 ro = vec3(sin(yaw) * cos(pitch), sin(pitch), cos(yaw) * cos(pitch)) * 3.4;
  vec3 ta = vec3(0.0);
  vec3 ww = normalize(ta - ro);
  vec3 uu = normalize(cross(ww, vec3(0.0, 1.0, 0.0)));
  vec3 vv = cross(uu, ww);
  vec3 rd = normalize(uv.x * uu + uv.y * vv + 1.55 * ww);

  float t = 0.0;
  float hit = 0.0;
  float stepsTaken = 0.0;

  for (int i = 0; i < 72; i++) {
    if (float(i) >= uSteps) break;
    vec3 pos = ro + rd * t;
    float d = mapScene(pos);
    stepsTaken = float(i);
    if (d < 0.0018) {
      hit = 1.0;
      break;
    }
    if (t > 9.0) break;
    t += d * 0.85;
  }

  vec3 bg = mix(vec3(0.012, 0.02, 0.05), vec3(0.03, 0.06, 0.14), clamp(vUv.y, 0.0, 1.0));
  vec3 col = bg;

  float halo = stepsTaken / max(uSteps, 1.0);
  col += vec3(0.14, 0.52, 0.92) * pow(halo, 2.2) * 0.42;

  if (hit > 0.5) {
    vec3 pos = ro + rd * t;
    vec3 nor = calcNormal(pos);
    float ao = calcAO(pos, nor);
    vec3 viewDir = -rd;

    vec3 keyLight = normalize(vec3(2.2, 3.0, 2.0));
    vec3 fillLight = normalize(vec3(-2.5, -1.0, -2.0));

    float diff = max(dot(nor, keyLight), 0.0);
    float fill = max(dot(nor, fillLight), 0.0);
    float fresnel = pow(1.0 - max(dot(nor, viewDir), 0.0), 3.0);
    vec3 halfVec = normalize(keyLight + viewDir);
    float spec = pow(max(dot(nor, halfVec), 0.0), 42.0);

    vec3 matCol = mix(vec3(0.05, 0.14, 0.28), vec3(0.22, 0.74, 0.97), 0.5 + 0.5 * nor.y);
    col = matCol * (0.22 + diff * 0.85) * ao;
    col += vec3(0.50, 0.55, 0.97) * fill * 0.35 * ao;
    col += vec3(0.22, 0.88, 0.98) * fresnel * 0.95;
    col += vec3(0.95, 0.72, 0.25) * spec * 0.85;
  }

  col = col / (col + vec3(0.85));
  col = pow(col, vec3(0.92));

  gl_FragColor = vec4(col, 1.0);
}
`;

// ============================================================================
// REAL-TIME COMPUTER VISION & UNSUPERVISED K-MEANS ML ENGINE
// ============================================================================
type CVAlgorithm = 'kmeans' | 'sobel' | 'hsv';
type CVSample = 'cube' | 'portrait' | 'custom';

interface ClusterCentroid {
  r: number;
  g: number;
  b: number;
  share: number;
}

const CV_SIZE = 216;

function drawSyntheticCubeTarget(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#0f172a');
  bg.addColorStop(1, '#1e293b');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Cube body backing
  const pad = 26;
  const size = w - pad * 2;
  ctx.fillStyle = '#090d16';
  ctx.beginPath();
  ctx.roundRect(pad - 6, pad - 6, size + 12, size + 12, 14);
  ctx.fill();

  const colors = [
    ['#ef4444', '#facc15', '#3b82f6'],
    ['#22c55e', '#f8fafc', '#f97316'],
    ['#3b82f6', '#ef4444', '#22c55e'],
  ];

  const gap = 6;
  const tile = (size - gap * 2) / 3;
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      const x = pad + c * (tile + gap);
      const y = pad + r * (tile + gap);
      ctx.fillStyle = colors[r][c];
      ctx.beginPath();
      ctx.roundRect(x, y, tile, tile, 8);
      ctx.fill();

      // Subtle specular sheen simulating real camera capture
      const shine = ctx.createLinearGradient(x, y, x + tile, y + tile);
      shine.addColorStop(0, 'rgba(255,255,255,0.22)');
      shine.addColorStop(0.6, 'rgba(255,255,255,0.0)');
      shine.addColorStop(1, 'rgba(0,0,0,0.18)');
      ctx.fillStyle = shine;
      ctx.beginPath();
      ctx.roundRect(x, y, tile, tile, 8);
      ctx.fill();
    }
  }
}

function runKMeansSegmentation(
  src: ImageData,
  k: number
): { out: ImageData; centroids: ClusterCentroid[]; iters: number } {
  const data = src.data;
  const pixelCount = data.length / 4;
  const outData = new Uint8ClampedArray(data.length);

  // Deterministic K-Means++ style evenly spaced seed sampling across image
  const centroids: Array<[number, number, number]> = [];
  for (let i = 0; i < k; i++) {
    const idx = Math.floor(((i + 0.5) / k) * pixelCount) * 4;
    centroids.push([data[idx], data[idx + 1], data[idx + 2]]);
  }

  const assignments = new Uint8Array(pixelCount);
  const iters = 7;

  for (let iter = 0; iter < iters; iter++) {
    const sumR = new Float64Array(k);
    const sumG = new Float64Array(k);
    const sumB = new Float64Array(k);
    const counts = new Uint32Array(k);

    for (let p = 0; p < pixelCount; p++) {
      const i4 = p * 4;
      const r = data[i4];
      const g = data[i4 + 1];
      const b = data[i4 + 2];

      let bestCluster = 0;
      let bestDist = Infinity;
      for (let c = 0; c < k; c++) {
        const dr = r - centroids[c][0];
        const dg = g - centroids[c][1];
        const db = b - centroids[c][2];
        const dist = dr * dr + dg * dg + db * db;
        if (dist < bestDist) {
          bestDist = dist;
          bestCluster = c;
        }
      }
      assignments[p] = bestCluster;
      sumR[bestCluster] += r;
      sumG[bestCluster] += g;
      sumB[bestCluster] += b;
      counts[bestCluster]++;
    }

    for (let c = 0; c < k; c++) {
      if (counts[c] > 0) {
        centroids[c][0] = sumR[c] / counts[c];
        centroids[c][1] = sumG[c] / counts[c];
        centroids[c][2] = sumB[c] / counts[c];
      }
    }
  }

  const finalCounts = new Uint32Array(k);
  for (let p = 0; p < pixelCount; p++) {
    const c = assignments[p];
    finalCounts[c]++;
    const i4 = p * 4;
    outData[i4] = Math.round(centroids[c][0]);
    outData[i4 + 1] = Math.round(centroids[c][1]);
    outData[i4 + 2] = Math.round(centroids[c][2]);
    outData[i4 + 3] = 255;
  }

  const palette: ClusterCentroid[] = centroids
    .map((c, idx) => ({
      r: Math.round(c[0]),
      g: Math.round(c[1]),
      b: Math.round(c[2]),
      share: Math.round((finalCounts[idx] / pixelCount) * 100),
    }))
    .sort((a, b) => b.share - a.share);

  return {
    out: new ImageData(outData, src.width, src.height),
    centroids: palette,
    iters,
  };
}

function runSobelEdgeKernel(src: ImageData, threshold: number): ImageData {
  const { width, height, data } = src;
  const out = new Uint8ClampedArray(data.length);
  const gray = new Float32Array(width * height);

  for (let i = 0; i < width * height; i++) {
    const i4 = i * 4;
    gray[i] = 0.299 * data[i4] + 0.587 * data[i4 + 1] + 0.114 * data[i4 + 2];
  }

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      const gx =
        -gray[idx - width - 1] +
        gray[idx - width + 1] -
        2 * gray[idx - 1] +
        2 * gray[idx + 1] -
        gray[idx + width - 1] +
        gray[idx + width + 1];

      const gy =
        -gray[idx - width - 1] -
        2 * gray[idx - width] -
        gray[idx - width + 1] +
        gray[idx + width - 1] +
        2 * gray[idx + width] +
        gray[idx + width + 1];

      const mag = Math.sqrt(gx * gx + gy * gy);
      const val = mag >= threshold ? Math.min(255, mag) : 0;
      const i4 = idx * 4;
      // Electric cyan-indigo edge visualization
      out[i4] = Math.round(val * 0.22);
      out[i4 + 1] = Math.round(val * 0.85);
      out[i4 + 2] = Math.min(255, Math.round(val * 1.15));
      out[i4 + 3] = 255;
    }
  }

  return new ImageData(out, width, height);
}

function rgbToHue(r: number, g: number, b: number): { h: number; s: number; v: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }
  const s = max === 0 ? 0 : d / max;
  return { h, s, v: max };
}

function runHsvMask(src: ImageData, targetHue: number, tolerance: number): { out: ImageData; matchPct: number } {
  const { width, height, data } = src;
  const out = new Uint8ClampedArray(data.length);
  let matched = 0;
  const total = width * height;

  for (let i = 0; i < total; i++) {
    const i4 = i * 4;
    const r = data[i4];
    const g = data[i4 + 1];
    const b = data[i4 + 2];
    const { h, s, v } = rgbToHue(r, g, b);

    const diff = Math.min(Math.abs(h - targetHue), 360 - Math.abs(h - targetHue));
    const isMatch = diff <= tolerance && s > 0.22 && v > 0.16;

    if (isMatch) {
      matched++;
      out[i4] = r;
      out[i4 + 1] = g;
      out[i4 + 2] = b;
    } else {
      const lum = Math.round((0.299 * r + 0.587 * g + 0.114 * b) * 0.28);
      out[i4] = lum;
      out[i4 + 1] = lum;
      out[i4 + 2] = Math.min(255, lum + 10);
    }
    out[i4 + 3] = 255;
  }

  return {
    out: new ImageData(out, width, height),
    matchPct: Math.round((matched / total) * 100),
  };
}

// ============================================================================
// A* VS BFS PATHFINDING ARENA
// ============================================================================
const GRID_COLS = 26;
const GRID_ROWS = 13;
const START_CELL = { r: 6, c: 2 };
const END_CELL = { r: 6, c: 23 };

type AlgoType = 'astar' | 'bfs' | 'greedy';

interface SearchResult {
  visitedOrder: string[];
  path: string[];
  timeMs: number;
}

function runGridSearch(walls: Set<string>, algo: AlgoType): SearchResult {
  const t0 = performance.now();
  const key = (r: number, c: number) => `${r},${c}`;
  const startKey = key(START_CELL.r, START_CELL.c);
  const endKey = key(END_CELL.r, END_CELL.c);

  const open: Array<{ r: number; c: number; g: number; f: number }> = [
    {
      r: START_CELL.r,
      c: START_CELL.c,
      g: 0,
      f: Math.abs(START_CELL.r - END_CELL.r) + Math.abs(START_CELL.c - END_CELL.c),
    },
  ];
  const cameFrom = new Map<string, string>();
  const gScore = new Map<string, number>([[startKey, 0]]);
  const closed = new Set<string>();
  const visitedOrder: string[] = [];

  const dirs = [
    [0, 1],
    [1, 0],
    [0, -1],
    [-1, 0],
  ];

  while (open.length > 0) {
    if (algo !== 'bfs') {
      open.sort((a, b) => a.f - b.f);
    }
    const curr = open.shift()!;
    const cKey = key(curr.r, curr.c);
    if (closed.has(cKey)) continue;
    closed.add(cKey);
    visitedOrder.push(cKey);

    if (cKey === endKey) {
      const path: string[] = [];
      let trace: string | undefined = endKey;
      while (trace) {
        path.unshift(trace);
        trace = cameFrom.get(trace);
      }
      return { visitedOrder, path, timeMs: performance.now() - t0 };
    }

    for (const [dr, dc] of dirs) {
      const nr = curr.r + dr;
      const nc = curr.c + dc;
      if (nr < 0 || nr >= GRID_ROWS || nc < 0 || nc >= GRID_COLS) continue;
      const nKey = key(nr, nc);
      if (walls.has(nKey) || closed.has(nKey)) continue;

      const tentativeG = curr.g + 1;
      if (!gScore.has(nKey) || tentativeG < gScore.get(nKey)!) {
        cameFrom.set(nKey, cKey);
        gScore.set(nKey, tentativeG);
        const h = Math.abs(nr - END_CELL.r) + Math.abs(nc - END_CELL.c);
        const f = algo === 'astar' ? tentativeG + h : algo === 'greedy' ? h : tentativeG;
        open.push({ r: nr, c: nc, g: tentativeG, f });
      }
    }
  }

  return { visitedOrder, path: [], timeMs: performance.now() - t0 };
}

interface SystemsPlaygroundProps {
  mode: SandboxMode;
  onModeChange: (mode: SandboxMode) => void;
}

export const SystemsPlayground: React.FC<SystemsPlaygroundProps> = ({
  mode,
  onModeChange,
}) => {
  // CV & ML Lab state
  const srcCanvasRef = useRef<HTMLCanvasElement>(null);
  const outCanvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [cvAlgo, setCvAlgo] = useState<CVAlgorithm>('kmeans');
  const [cvSample, setCvSample] = useState<CVSample>('cube');
  const [kClusters, setKClusters] = useState(6);
  const [sobelThresh, setSobelThresh] = useState(55);
  const [targetHue, setTargetHue] = useState(215);
  const [hueTol, setHueTol] = useState(28);
  const [customImgUrl, setCustomImgUrl] = useState<string | null>(null);
  const [cvMetrics, setCvMetrics] = useState({ ms: '4.2', detail: '6 learned RGB centroids' });
  const [centroids, setCentroids] = useState<ClusterCentroid[]>([]);

  // Raymarcher state
  const rayMountRef = useRef<HTMLDivElement>(null);
  const [raySteps, setRaySteps] = useState(48);
  const [rayMorph, setRayMorph] = useState(0.55);
  const [rayWarp, setRayWarp] = useState(1.2);
  const [showKernelCode, setShowKernelCode] = useState(false);
  const [gpuMs, setGpuMs] = useState('1.4');

  const rayParamsRef = useRef({ steps: raySteps, morph: rayMorph, warp: rayWarp });
  useEffect(() => {
    rayParamsRef.current = { steps: raySteps, morph: rayMorph, warp: rayWarp };
  }, [raySteps, rayMorph, rayWarp]);

  // A* Race state
  const [walls, setWalls] = useState<Set<string>>(() => {
    const initial = new Set<string>();
    for (let r = 2; r <= 10; r++) {
      if (r !== 6) initial.add(`${r},9`);
      if (r !== 3 && r !== 9) initial.add(`${r},16`);
    }
    return initial;
  });
  const [activeAlgo, setActiveAlgo] = useState<AlgoType>('astar');
  const [isPainting, setIsPainting] = useState(false);
  const [visitedCells, setVisitedCells] = useState<Set<string>>(new Set());
  const [pathCells, setPathCells] = useState<Set<string>>(new Set());
  const [algoStats, setAlgoStats] = useState<{
    algo: AlgoType;
    explored: number;
    pathLen: number;
    timeMs: string;
  }>({ algo: 'astar', explored: 0, pathLen: 0, timeMs: '0.00' });
  const raceTimerRef = useRef<number | null>(null);

  // =========================================================================
  // EFFECT 1: CV & UNSUPERVISED K-MEANS PIPELINE
  // =========================================================================
  useEffect(() => {
    if (mode !== 'cvlab') return;
    const srcCanvas = srcCanvasRef.current;
    const outCanvas = outCanvasRef.current;
    if (!srcCanvas || !outCanvas) return;
    const sCtx = srcCanvas.getContext('2d', { willReadFrequently: true });
    const oCtx = outCanvas.getContext('2d');
    if (!sCtx || !oCtx) return;

    const processCurrentCanvas = () => {
      const t0 = performance.now();
      const srcData = sCtx.getImageData(0, 0, CV_SIZE, CV_SIZE);

      if (cvAlgo === 'kmeans') {
        const res = runKMeansSegmentation(srcData, kClusters);
        oCtx.putImageData(res.out, 0, 0);
        setCentroids(res.centroids);
        setCvMetrics({
          ms: (performance.now() - t0).toFixed(1),
          detail: `${kClusters} centroids converged in ${res.iters} iters`,
        });
      } else if (cvAlgo === 'sobel') {
        const outData = runSobelEdgeKernel(srcData, sobelThresh);
        oCtx.putImageData(outData, 0, 0);
        setCentroids([]);
        setCvMetrics({
          ms: (performance.now() - t0).toFixed(1),
          detail: `3×3 Gx/Gy convolution • threshold ≥ ${sobelThresh}`,
        });
      } else {
        const res = runHsvMask(srcData, targetHue, hueTol);
        oCtx.putImageData(res.out, 0, 0);
        setCentroids([]);
        setCvMetrics({
          ms: (performance.now() - t0).toFixed(1),
          detail: `${res.matchPct}% pixels matched within Hue ${targetHue}° ±${hueTol}°`,
        });
      }
    };

    if (cvSample === 'cube') {
      drawSyntheticCubeTarget(sCtx, CV_SIZE, CV_SIZE);
      processCurrentCanvas();
      return;
    }

    const imgUrl =
      cvSample === 'portrait'
        ? `${import.meta.env.BASE_URL}images/ikjot-portrait.jpg`
        : customImgUrl;

    if (!imgUrl) return;

    let cancelled = false;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      if (cancelled) return;
      sCtx.clearRect(0, 0, CV_SIZE, CV_SIZE);
      const scale = Math.max(CV_SIZE / img.width, CV_SIZE / img.height);
      const dw = img.width * scale;
      const dh = img.height * scale;
      const dx = (CV_SIZE - dw) / 2;
      const dy = cvSample === 'portrait' ? 0 : (CV_SIZE - dh) / 2;
      sCtx.drawImage(img, dx, dy, dw, dh);
      processCurrentCanvas();
    };
    img.src = imgUrl;

    return () => {
      cancelled = true;
    };
  }, [mode, cvAlgo, cvSample, kClusters, sobelThresh, targetHue, hueTol, customImgUrl]);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCustomImgUrl(reader.result);
        setCvSample('custom');
      }
    };
    reader.readAsDataURL(file);
  };

  // =========================================================================
  // EFFECT 2: GLSL SDF RAYMARCHER KERNEL
  // =========================================================================
  useEffect(() => {
    if (mode !== 'raymarch') return;
    const container = rayMountRef.current;
    if (!container) return;

    const w = container.clientWidth || 640;
    const h = container.clientHeight || 360;

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    } catch {
      return;
    }
    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.35));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const uniforms = {
      uTime: { value: 0 },
      uResolution: { value: new THREE.Vector2(w, h) },
      uOrbit: { value: new THREE.Vector2(0.3, 0.25) },
      uSteps: { value: rayParamsRef.current.steps },
      uMorph: { value: rayParamsRef.current.morph },
      uWarp: { value: rayParamsRef.current.warp },
    };

    const geo = new THREE.PlaneGeometry(2, 2);
    const mat = new THREE.ShaderMaterial({
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() { vUv = uv; gl_Position = vec4(position, 1.0); }
      `,
      fragmentShader: RAYMARCH_FRAGMENT,
      uniforms,
    });
    scene.add(new THREE.Mesh(geo, mat));

    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    const targetOrbit = new THREE.Vector2(0.35, 0.22);

    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      targetOrbit.x -= (e.clientX - lastX) * 0.008;
      targetOrbit.y = Math.max(-0.85, Math.min(0.85, targetOrbit.y + (e.clientY - lastY) * 0.006));
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onUp = () => {
      dragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onDown);
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);

    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth || 640;
      const nh = container.clientHeight || 360;
      renderer.setSize(nw, nh);
      uniforms.uResolution.value.set(nw, nh);
    };
    window.addEventListener('resize', onResize);

    let rafId = 0;
    const clock = new THREE.Clock();
    let frameCounter = 0;

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      const t0 = performance.now();
      if (!dragging) {
        targetOrbit.x += 0.0022;
      }
      uniforms.uTime.value = clock.getElapsedTime();
      uniforms.uOrbit.value.lerp(targetOrbit, 0.1);
      uniforms.uSteps.value = rayParamsRef.current.steps;
      uniforms.uMorph.value = rayParamsRef.current.morph;
      uniforms.uWarp.value = rayParamsRef.current.warp;

      renderer.render(scene, camera);
      const dtMs = performance.now() - t0;
      frameCounter++;
      if (frameCounter % 20 === 0) {
        setGpuMs(Math.max(0.2, dtMs).toFixed(1));
      }
    };
    tick();

    return () => {
      cancelAnimationFrame(rafId);
      dom.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('resize', onResize);
      geo.dispose();
      mat.dispose();
      renderer.dispose();
    };
  }, [mode]);

  // =========================================================================
  // A* PATHFINDING ACTIONS
  // =========================================================================
  const clearRaceTimer = () => {
    if (raceTimerRef.current !== null) {
      window.clearInterval(raceTimerRef.current);
      raceTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => clearRaceTimer();
  }, []);

  const triggerSearch = (algo: AlgoType = activeAlgo) => {
    clearRaceTimer();
    setActiveAlgo(algo);
    setVisitedCells(new Set());
    setPathCells(new Set());

    const res = runGridSearch(walls, algo);
    setAlgoStats({
      algo,
      explored: res.visitedOrder.length,
      pathLen: res.path.length > 0 ? res.path.length - 1 : 0,
      timeMs: res.timeMs.toFixed(2),
    });

    let i = 0;
    const visitedAcc = new Set<string>();
    raceTimerRef.current = window.setInterval(() => {
      const batch = 4;
      for (let b = 0; b < batch && i < res.visitedOrder.length; b++) {
        visitedAcc.add(res.visitedOrder[i]);
        i++;
      }
      setVisitedCells(new Set(visitedAcc));
      if (i >= res.visitedOrder.length) {
        clearRaceTimer();
        setPathCells(new Set(res.path));
      }
    }, 18);
  };

  const generateMaze = () => {
    clearRaceTimer();
    setVisitedCells(new Set());
    setPathCells(new Set());
    const next = new Set<string>();
    for (let r = 0; r < GRID_ROWS; r++) {
      for (let c = 0; c < GRID_COLS; c++) {
        if ((r === START_CELL.r && c === START_CELL.c) || (r === END_CELL.r && c === END_CELL.c)) {
          continue;
        }
        if (Math.random() < 0.27) next.add(`${r},${c}`);
      }
    }
    setWalls(next);
  };

  const toggleWall = (r: number, c: number) => {
    if ((r === START_CELL.r && c === START_CELL.c) || (r === END_CELL.r && c === END_CELL.c)) return;
    const k = `${r},${c}`;
    setWalls((prev) => {
      const next = new Set(prev);
      if (next.has(k)) next.delete(k);
      else next.add(k);
      return next;
    });
  };

  return (
    <div
      className="glass-panel rounded-3xl p-5 sm:p-6 relative overflow-hidden"
      onPointerUp={() => setIsPainting(false)}
    >
      {/* Understated Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-5 pb-4 border-b border-slate-800/80">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-slate-400">
            Interactive Prototypes
          </div>
          <p className="text-xs sm:text-sm text-slate-300 mt-1">
            {mode === 'cvlab' &&
              'Real-time K-Means unsupervised clustering, 3×3 Sobel convolution & HSV masking — inspired by my Computer Vision & Rubik’s Solver work.'}
            {mode === 'raymarch' &&
              'Procedural GLSL surface blending — extending my Blender & 3D modelling work to real-time web shaders.'}
            {mode === 'astar' &&
              'Interactive A*, BFS & Greedy graph traversal — the search logic behind my Wikipedia Path Optimizer.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-slate-950/75 p-1 rounded-xl border border-slate-800/80 self-start md:self-auto shrink-0">
          <button
            type="button"
            onClick={() => onModeChange('cvlab')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
              mode === 'cvlab'
                ? 'bg-amber-500/15 text-amber-200 border border-amber-400/35'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Vision &amp; ML
          </button>
          <button
            type="button"
            onClick={() => onModeChange('raymarch')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
              mode === 'raymarch'
                ? 'bg-cyan-500/15 text-cyan-200 border border-cyan-400/35'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Cpu className="w-3.5 h-3.5" />
            3D Shader
          </button>
          <button
            type="button"
            onClick={() => onModeChange('astar')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
              mode === 'astar'
                ? 'bg-indigo-500/15 text-indigo-200 border border-indigo-400/35'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Route className="w-3.5 h-3.5" />
            Path Search
          </button>
        </div>
      </div>

      {/* ================================================================== */}
      {/* MODE 1: COMPUTER VISION & UNSUPERVISED K-MEANS ML LAB              */}
      {/* ================================================================== */}
      {mode === 'cvlab' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            {/* Side-by-side Source & ML/CV Output */}
            <div className="lg:col-span-7 grid grid-cols-2 gap-3 rounded-2xl bg-slate-950 border border-slate-800/80 p-3 sm:p-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  <span>Input Tensor ({CV_SIZE}×{CV_SIZE})</span>
                  <span>RGB</span>
                </div>
                <canvas
                  ref={srcCanvasRef}
                  width={CV_SIZE}
                  height={CV_SIZE}
                  className="w-full aspect-square rounded-xl border border-slate-800 bg-slate-900"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-amber-300">
                  <span>{cvAlgo === 'kmeans' ? 'K-Means Output' : cvAlgo === 'sobel' ? 'Sobel Gradient' : 'HSV Mask'}</span>
                  <span>{cvMetrics.ms} ms</span>
                </div>
                <canvas
                  ref={outCanvasRef}
                  width={CV_SIZE}
                  height={CV_SIZE}
                  className="w-full aspect-square rounded-xl border border-slate-800 bg-slate-900"
                />
              </div>
            </div>

            {/* Right Controls & Learned Centroids / Kernel Matrix */}
            <div className="lg:col-span-5 rounded-2xl bg-slate-950/80 border border-slate-800/80 p-4 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  Pipeline Stage &amp; Telemetry
                </div>

                {/* Algorithm Selector */}
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'kmeans', label: 'K-Means ML' },
                      { id: 'sobel', label: 'Sobel Edge' },
                      { id: 'hsv', label: 'HSV Mask' },
                    ] as Array<{ id: CVAlgorithm; label: string }>
                  ).map((alg) => (
                    <button
                      key={alg.id}
                      type="button"
                      onClick={() => setCvAlgo(alg.id)}
                      className={`px-2.5 py-2 rounded-xl text-xs font-mono transition cursor-pointer ${
                        cvAlgo === alg.id
                          ? 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                          : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                      }`}
                    >
                      {alg.label}
                    </button>
                  ))}
                </div>

                <div className="px-3 py-2 rounded-xl bg-slate-900/70 border border-slate-800 font-mono text-[11px] text-cyan-200">
                  {cvMetrics.detail}
                </div>
              </div>

              {/* Algorithm-specific Visual Output */}
              {cvAlgo === 'kmeans' && (
                <div className="space-y-2">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    Learned RGB Cluster Centroids
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {centroids.map((c, idx) => (
                      <div
                        key={idx}
                        className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900/90 border border-slate-800 font-mono text-[10px]"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-3 h-3 rounded-sm shrink-0 border border-white/20"
                            style={{ backgroundColor: `rgb(${c.r}, ${c.g}, ${c.b})` }}
                          />
                          <span className="text-slate-300 truncate">
                            [{c.r},{c.g},{c.b}]
                          </span>
                        </div>
                        <span className="text-amber-300 shrink-0">{c.share}%</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {cvAlgo === 'sobel' && (
                <div className="space-y-2">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    3×3 Convolution Kernels (√Gx² + Gy²)
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono text-[11px] text-slate-300">
                    <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-center leading-relaxed">
                      <div className="text-[10px] text-cyan-300 mb-1">Gx</div>
                      <div>-1 &nbsp;0 &nbsp;+1</div>
                      <div>-2 &nbsp;0 &nbsp;+2</div>
                      <div>-1 &nbsp;0 &nbsp;+1</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-center leading-relaxed">
                      <div className="text-[10px] text-indigo-300 mb-1">Gy</div>
                      <div>-1 -2 -1</div>
                      <div>&nbsp;0 &nbsp;0 &nbsp;0</div>
                      <div>+1 +2 +1</div>
                    </div>
                  </div>
                </div>
              )}

              {cvAlgo === 'hsv' && (
                <div className="space-y-2">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                    Hue Target Preview ({targetHue}°)
                  </div>
                  <div
                    className="h-6 rounded-xl border border-slate-700"
                    style={{
                      background:
                        'linear-gradient(to right, #ef4444, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ef4444)',
                    }}
                  />
                </div>
              )}
            </div>
          </div>

          {/* Bottom Sample & Parameter Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setCvSample('cube')}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono transition cursor-pointer ${
                  cvSample === 'cube'
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                    : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                }`}
              >
                Cube Face Target
              </button>
              <button
                type="button"
                onClick={() => setCvSample('portrait')}
                className={`px-3 py-1.5 rounded-xl text-xs font-mono transition cursor-pointer ${
                  cvSample === 'portrait'
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                    : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                }`}
              >
                Studio Portrait
              </button>

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono transition cursor-pointer ${
                  cvSample === 'custom'
                    ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                    : 'bg-slate-900 text-slate-300 border border-slate-800 hover:border-cyan-400/40'
                }`}
              >
                <Upload className="w-3.5 h-3.5 text-cyan-400" />
                Upload Image
              </button>
            </div>

            {/* Algorithm Parameter Sliders */}
            <div className="flex flex-wrap items-center gap-2">
              {cvAlgo === 'kmeans' && (
                <label className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs font-mono text-slate-300">
                  <span>K Clusters: {kClusters}</span>
                  <input
                    type="range"
                    min={3}
                    max={8}
                    step={1}
                    value={kClusters}
                    onChange={(e) => setKClusters(Number(e.target.value))}
                    className="w-20 accent-amber-400 cursor-pointer"
                  />
                </label>
              )}

              {cvAlgo === 'sobel' && (
                <label className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs font-mono text-slate-300">
                  <span>Edge Threshold: {sobelThresh}</span>
                  <input
                    type="range"
                    min={20}
                    max={160}
                    step={5}
                    value={sobelThresh}
                    onChange={(e) => setSobelThresh(Number(e.target.value))}
                    className="w-24 accent-cyan-400 cursor-pointer"
                  />
                </label>
              )}

              {cvAlgo === 'hsv' && (
                <>
                  <label className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs font-mono text-slate-300">
                    <span>Hue: {targetHue}°</span>
                    <input
                      type="range"
                      min={0}
                      max={359}
                      step={5}
                      value={targetHue}
                      onChange={(e) => setTargetHue(Number(e.target.value))}
                      className="w-20 accent-amber-400 cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-950/80 border border-slate-800 text-xs font-mono text-slate-300">
                    <span>Tol: ±{hueTol}°</span>
                    <input
                      type="range"
                      min={10}
                      max={65}
                      step={2}
                      value={hueTol}
                      onChange={(e) => setHueTol(Number(e.target.value))}
                      className="w-16 accent-amber-400 cursor-pointer"
                    />
                  </label>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODE 2: GLSL SDF RAYMARCHER KERNEL                                 */}
      {/* ================================================================== */}
      {mode === 'raymarch' && (
        <div className="space-y-4">
          <div className="relative rounded-2xl bg-slate-950 border border-slate-800/80 overflow-hidden">
            <div
              ref={rayMountRef}
              className="w-full h-[330px] sm:h-[370px] cursor-grab active:cursor-grabbing"
              aria-label="Real-time GLSL Signed Distance Field Raymarcher"
            />
            <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-2">
              <span className="px-2.5 py-1 rounded-md bg-slate-950/80 border border-slate-800 font-mono text-[11px] text-slate-300">
                GLSL SDF • {gpuMs} ms/frame
              </span>
              <span className="px-2.5 py-1 rounded-md bg-slate-950/80 border border-slate-800 font-mono text-[11px] text-slate-400">
                Drag to orbit
              </span>
            </div>

            {showKernelCode && (
              <div className="absolute inset-0 bg-slate-950/92 backdrop-blur-md p-4 overflow-y-auto font-mono text-[11px] text-cyan-200/90 leading-relaxed">
                <pre className="whitespace-pre-wrap">{RAYMARCH_FRAGMENT.trim()}</pre>
              </div>
            )}
          </div>

          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-xs font-mono text-slate-300">
                <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                <span>Steps: {raySteps}</span>
                <input
                  type="range"
                  min={20}
                  max={72}
                  step={4}
                  value={raySteps}
                  onChange={(e) => setRaySteps(Number(e.target.value))}
                  className="w-20 accent-cyan-400 cursor-pointer"
                />
              </label>

              <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-xs font-mono text-slate-300">
                <span>Smooth-Min: {rayMorph.toFixed(2)}</span>
                <input
                  type="range"
                  min={0.1}
                  max={1.0}
                  step={0.05}
                  value={rayMorph}
                  onChange={(e) => setRayMorph(Number(e.target.value))}
                  className="w-20 accent-cyan-400 cursor-pointer"
                />
              </label>

              <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-950/80 border border-slate-800 text-xs font-mono text-slate-300">
                <span>Warp: {rayWarp.toFixed(1)}</span>
                <input
                  type="range"
                  min={0.4}
                  max={2.6}
                  step={0.1}
                  value={rayWarp}
                  onChange={(e) => setRayWarp(Number(e.target.value))}
                  className="w-20 accent-cyan-400 cursor-pointer"
                />
              </label>
            </div>

            <button
              type="button"
              onClick={() => setShowKernelCode((s) => !s)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 border border-cyan-400/35 font-mono text-xs text-cyan-200 transition shrink-0 cursor-pointer"
            >
              <Code className="w-3.5 h-3.5" />
              {showKernelCode ? 'Hide GLSL Kernel' : 'Inspect GLSL Kernel'}
            </button>
          </div>
        </div>
      )}

      {/* ================================================================== */}
      {/* MODE 3: A* VS BFS PATHFINDING RACE ARENA                           */}
      {/* ================================================================== */}
      {mode === 'astar' && (
        <div className="space-y-4">
          <div className="rounded-2xl bg-slate-950 border border-slate-800/80 p-3 sm:p-4 overflow-x-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3 text-xs font-mono">
              <div className="flex items-center gap-3 text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-emerald-400" /> Start
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-rose-400" /> Target
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-slate-600" /> Wall (click/drag to draw)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-sm bg-amber-400" /> Shortest Path
                </span>
              </div>

              <div className="flex items-center gap-2 text-indigo-300">
                <Activity className="w-3.5 h-3.5" />
                <span>
                  {algoStats.algo.toUpperCase()}: {algoStats.explored} explored • {algoStats.pathLen} hops •{' '}
                  {algoStats.timeMs} ms
                </span>
              </div>
            </div>

            <div
              className="grid gap-1 select-none min-w-[520px]"
              style={{ gridTemplateColumns: `repeat(${GRID_COLS}, minmax(0, 1fr))` }}
            >
              {Array.from({ length: GRID_ROWS }, (_, r) =>
                Array.from({ length: GRID_COLS }, (_, c) => {
                  const k = `${r},${c}`;
                  const isStart = r === START_CELL.r && c === START_CELL.c;
                  const isEnd = r === END_CELL.r && c === END_CELL.c;
                  const isWall = walls.has(k);
                  const isPath = pathCells.has(k);
                  const isVisited = visitedCells.has(k);

                  return (
                    <button
                      key={k}
                      type="button"
                      onPointerDown={() => {
                        setIsPainting(true);
                        toggleWall(r, c);
                      }}
                      onPointerEnter={() => {
                        if (isPainting) toggleWall(r, c);
                      }}
                      aria-label={`Grid cell ${r},${c}`}
                      className={`aspect-square rounded-[4px] transition-colors duration-150 cursor-crosshair ${
                        isStart
                          ? 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.7)]'
                          : isEnd
                            ? 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.7)]'
                            : isWall
                              ? 'bg-slate-600'
                              : isPath
                                ? 'bg-amber-400 shadow-[0_0_8px_rgba(251,191,36,0.75)]'
                                : isVisited
                                  ? 'bg-indigo-500/45'
                                  : 'bg-slate-900/90 hover:bg-slate-800'
                      }`}
                    />
                  );
                })
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'astar', label: 'A* Heuristic' },
                  { id: 'bfs', label: 'BFS Optimal' },
                  { id: 'greedy', label: 'Greedy Best-First' },
                ] as Array<{ id: AlgoType; label: string }>
              ).map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => triggerSearch(a.id)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-mono transition cursor-pointer ${
                    activeAlgo === a.id
                      ? 'bg-indigo-500/25 text-indigo-200 border border-indigo-400/45'
                      : 'bg-slate-900 text-slate-400 border border-slate-800 hover:text-slate-200'
                  }`}
                >
                  {a.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={generateMaze}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" />
                Random Maze
              </button>
              <button
                type="button"
                onClick={() => {
                  clearRaceTimer();
                  setWalls(new Set());
                  setVisitedCells(new Set());
                  setPathCells(new Set());
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-medium text-slate-200 cursor-pointer"
              >
                <Eraser className="w-3.5 h-3.5" />
                Clear
              </button>
              <button
                type="button"
                onClick={() => triggerSearch(activeAlgo)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/40 text-xs font-semibold text-indigo-200 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5" />
                Run Search
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
