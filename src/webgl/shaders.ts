// Custom GLSL shaders for Ikjot Singh's WebGL Portfolio Engine

const SIMPLEX_NOISE_GLSL = /* glsl */ `
vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
vec4 permute(vec4 x) { return mod289(((x * 34.0) + 1.0) * x); }
vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }

float snoise(vec3 v) {
  const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
  const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

  vec3 i  = floor(v + dot(v, C.yyy));
  vec3 x0 = v - i + dot(i, C.xxx);

  vec3 g = step(x0.yzx, x0.xyz);
  vec3 l = 1.0 - g;
  vec3 i1 = min(g.xyz, l.zxy);
  vec3 i2 = max(g.xyz, l.zxy);

  vec3 x1 = x0 - i1 + C.xxx;
  vec3 x2 = x0 - i2 + C.yyy;
  vec3 x3 = x0 - D.yyy;

  i = mod289(i);
  vec4 p = permute(permute(permute(
             i.z + vec4(0.0, i1.z, i2.z, 1.0))
           + i.y + vec4(0.0, i1.y, i2.y, 1.0))
           + i.x + vec4(0.0, i1.x, i2.x, 1.0));

  float n_ = 0.142857142857;
  vec3 ns = n_ * D.wyz - D.xzx;

  vec4 j = p - 49.0 * floor(p * ns.z * ns.z);

  vec4 x_ = floor(j * ns.z);
  vec4 y_ = floor(j - 7.0 * x_);

  vec4 x = x_ * ns.x + ns.yyyy;
  vec4 y = y_ * ns.x + ns.yyyy;
  vec4 h = 1.0 - abs(x) - abs(y);

  vec4 b0 = vec4(x.xy, y.xy);
  vec4 b1 = vec4(x.zw, y.zw);

  vec4 s0 = floor(b0) * 2.0 + 1.0;
  vec4 s1 = floor(b1) * 2.0 + 1.0;
  vec4 sh = -step(h, vec4(0.0));

  vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
  vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;

  vec3 p0 = vec3(a0.xy, h.x);
  vec3 p1 = vec3(a0.zw, h.y);
  vec3 p2 = vec3(a1.xy, h.z);
  vec3 p3 = vec3(a1.zw, h.w);

  vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
  p0 *= norm.x;
  p1 *= norm.y;
  p2 *= norm.z;
  p3 *= norm.w;

  vec4 m = max(0.6 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
  m = m * m;
  return 42.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
}
`;

export const coreVertexShader = /* glsl */ `
uniform float uTime;
uniform float uScroll;
uniform vec2 uMouse;
uniform float uHoverIntensity;

varying vec3 vNormal;
varying vec3 vWorldPosition;
varying float vDisplacement;
varying vec2 vUv;

${SIMPLEX_NOISE_GLSL}

void main() {
  vUv = uv;
  vec3 pos = position;

  float freq = 1.25 + uScroll * 0.65;
  float n1 = snoise(pos * freq + vec3(uTime * 0.28, -uTime * 0.22, uTime * 0.18));
  float n2 = snoise(pos * (freq * 2.2) - vec3(uTime * 0.42, uTime * 0.31, -uTime * 0.25)) * 0.45;
  float wave = sin(pos.y * 3.5 + uTime * 1.4 + uMouse.x * 2.0) * 0.08;

  float displacement = (n1 + n2) * (0.26 + uHoverIntensity * 0.14) + wave;
  vDisplacement = displacement;

  vec3 displaced = pos + normal * displacement;
  vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
  vWorldPosition = worldPosition.xyz;
  vNormal = normalize(normalMatrix * normal);

  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
`;

export const coreFragmentShader = /* glsl */ `
uniform float uTime;
uniform float uScroll;
uniform vec3 uColorA;
uniform vec3 uColorB;
uniform vec3 uColorC;

varying vec3 vNormal;
varying vec3 vWorldPosition;
varying float vDisplacement;
varying vec2 vUv;

void main() {
  vec3 viewDir = normalize(cameraPosition - vWorldPosition);
  vec3 normal = normalize(vNormal);

  // Fresnel rim glow
  float fresnel = pow(1.0 - max(dot(viewDir, normal), 0.0), 2.6);

  // Energy bands from displacement + time
  float band = smoothstep(-0.25, 0.38, vDisplacement);
  float pulse = 0.5 + 0.5 * sin(vWorldPosition.y * 2.5 - uTime * 1.8 + vDisplacement * 6.0);

  vec3 baseColor = mix(vec3(0.03, 0.06, 0.14), uColorA * 0.65, band);
  baseColor = mix(baseColor, uColorB, fresnel * 0.85);
  baseColor += uColorC * pow(pulse, 4.0) * fresnel * 0.65;

  // Subtle holographic grid contour lines
  float contour = abs(fract(vDisplacement * 10.0 - uTime * 0.25) - 0.5);
  float line = 1.0 - smoothstep(0.0, 0.07, contour);
  baseColor += uColorA * line * 0.42;

  // Specular highlight
  vec3 lightDir = normalize(vec3(2.0, 3.0, 4.0));
  vec3 halfDir = normalize(lightDir + viewDir);
  float spec = pow(max(dot(normal, halfDir), 0.0), 32.0);
  baseColor += vec3(0.75, 0.92, 1.0) * spec * 0.55;

  float alpha = 0.92;
  gl_FragColor = vec4(baseColor, alpha);
}
`;

export const particleVertexShader = /* glsl */ `
uniform float uTime;
uniform float uPixelRatio;
uniform float uScroll;
uniform vec2 uMouse;

attribute float aScale;
attribute float aRandom;
attribute vec3 aColor;

varying vec3 vColor;
varying float vAlpha;

void main() {
  vColor = aColor;

  vec3 pos = position;

  // Organic orbital curl drift
  float angle = uTime * (0.14 + aRandom * 0.22) + aRandom * 6.2831;
  pos.x += sin(angle + pos.y * 0.35) * 0.55;
  pos.y += cos(angle * 0.85 + pos.z * 0.35) * 0.45;
  pos.z += sin(angle * 0.65 + pos.x * 0.35) * 0.55;

  // Mouse spatial repulsion/vortex in view-plane approximation
  vec2 mouseWorld = uMouse * vec2(7.5, 4.5);
  vec2 delta = pos.xy - mouseWorld;
  float dist = length(delta);
  float influence = smoothstep(3.6, 0.0, dist);
  vec2 swirl = vec2(-delta.y, delta.x) * 0.45 + normalize(delta + 0.0001) * 0.9;
  pos.xy += swirl * influence * 0.85;

  // Scroll parallax wave
  pos.y += uScroll * 4.5 * (0.4 + aRandom * 0.6);
  pos.y = mod(pos.y + 12.0, 24.0) - 12.0;

  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  gl_Position = projectionMatrix * mvPosition;

  float size = aScale * uPixelRatio * (1.0 + influence * 0.7);
  gl_PointSize = clamp(size * (160.0 / max(-mvPosition.z, 1.5)), 1.5, 22.0);

  vAlpha = smoothstep(26.0, 4.0, -mvPosition.z) * (0.45 + 0.55 * sin(uTime * 1.5 + aRandom * 10.0) * 0.35 + 0.35);
}
`;

export const particleFragmentShader = /* glsl */ `
varying vec3 vColor;
varying float vAlpha;

void main() {
  vec2 uv = gl_PointCoord - vec2(0.5);
  float d = length(uv);
  if (d > 0.5) discard;

  float glow = pow(1.0 - d * 2.0, 2.2);
  gl_FragColor = vec4(vColor, glow * vAlpha * 0.88);
}
`;

export const auroraVertexShader = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = vec4(position, 1.0);
}
`;

export const auroraFragmentShader = /* glsl */ `
uniform float uTime;
uniform float uScroll;
uniform vec2 uMouse;
uniform vec2 uResolution;
uniform vec3 uGlowA;
uniform vec3 uGlowB;

varying vec2 vUv;

void main() {
  vec2 aspect = vec2(uResolution.x / max(uResolution.y, 1.0), 1.0);
  vec2 p = (vUv - 0.5) * aspect - uMouse * 0.06;

  // Ultra-fast smooth fluid aurora waves (no heavy per-pixel 3D simplex)
  float wave1 = sin(p.x * 2.1 + uTime * 0.22 + uScroll * 3.5) * cos(p.y * 1.8 - uTime * 0.16);
  float wave2 = sin((p.x + p.y) * 2.6 - uTime * 0.18 - uScroll * 2.4);
  float flow = smoothstep(-0.6, 0.95, wave1 * 0.55 + wave2 * 0.45);

  vec3 deepBg = vec3(0.015, 0.025, 0.058); // #04060f
  vec3 glowA = uGlowA * 0.22;
  vec3 glowB = uGlowB * 0.19;

  vec3 col = deepBg;
  col = mix(col, glowB, flow * 0.58);
  col += glowA * smoothstep(0.15, 0.95, wave1) * 0.34;

  // Clean architectural vignette
  float vig = smoothstep(1.45, 0.22, length(p));
  col *= mix(0.45, 1.0, vig);

  gl_FragColor = vec4(col, 1.0);
}
`;

export const postProcessShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uAberration: { value: 0.0014 },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() {
      vUv = uv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uAberration;
    varying vec2 vUv;

    float rand(vec2 co) {
      return fract(sin(dot(co.xy, vec2(12.9898, 78.233))) * 43758.5453);
    }

    void main() {
      vec2 dir = vUv - vec2(0.5);
      float dist = length(dir);
      vec2 offset = dir * uAberration * (0.4 + dist * 1.8);

      float r = texture2D(tDiffuse, vUv + offset).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, vUv - offset).b;

      vec3 color = vec3(r, g, b);

      // Subtle film grain
      float grain = (rand(vUv + fract(uTime * 0.13)) - 0.5) * 0.018;
      color += grain;

      // Soft vignette
      float vignette = smoothstep(0.95, 0.3, dist);
      color *= mix(0.76, 1.0, vignette);

      gl_FragColor = vec4(color, 1.0);
    }
  `,
};
