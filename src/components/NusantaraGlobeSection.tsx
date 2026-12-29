import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import gsap from 'gsap';
import { useGSAP } from '@gsap/react';
import { Language } from '../types';
import { prefersReducedMotion } from './MotionSystem';

gsap.registerPlugin(useGSAP);

interface NusantaraGlobeSectionProps {
  lang?: Language;
  isDark?: boolean;
  onAction?: () => void;
}

const DEG2RAD = Math.PI / 180;

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function latLonToVec3(lat: number, lon: number, radius = 1.0): THREE.Vector3 {
  const phi = (lon + 180) * DEG2RAD;
  const theta = (90 - lat) * DEG2RAD;
  const x = -radius * Math.cos(phi) * Math.sin(theta);
  const y = radius * Math.cos(theta);
  const z = radius * Math.sin(phi) * Math.sin(theta);
  return new THREE.Vector3(x, y, z);
}

function lonToTargetRotY(lon: number): number {
  const phi = (lon + 180) * DEG2RAD;
  return Math.PI / 2 - phi;
}

function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createWorldMapTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const drawPolygon = (coords: Array<[number, number]>, fillColor: string, strokeWidth = 0) => {
      if (!coords || coords.length < 3) return;
      ctx.beginPath();
      for (let i = 0; i < coords.length; i++) {
        const [lon, lat] = coords[i];
        const x = ((lon + 180) / 360) * canvas.width;
        const y = ((90 - lat) / 180) * canvas.height;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fillStyle = fillColor;
      ctx.fill();
      if (strokeWidth > 0) {
        ctx.strokeStyle = fillColor;
        ctx.lineWidth = strokeWidth;
        ctx.lineJoin = 'round';
        ctx.stroke();
      }
    };

    const WORLD_COLOR = '#FF0000';
    const INDO_COLOR = '#FFFF00';

    // North America
    drawPolygon(
      [
        [-166, 65], [-162, 70], [-140, 70], [-125, 71], [-110, 69], [-95, 68],
        [-82, 64], [-78, 60], [-64, 59], [-55, 52], [-60, 46], [-70, 42],
        [-75, 35], [-81, 31], [-80, 25], [-82, 26], [-85, 30], [-90, 29],
        [-97, 26], [-96, 19], [-90, 21], [-87, 21], [-88, 16], [-83, 15],
        [-83, 10], [-78, 8], [-80, 7], [-85, 10], [-92, 14], [-105, 19],
        [-110, 24], [-114, 31], [-118, 34], [-124, 41], [-125, 49], [-135, 57],
        [-148, 60], [-161, 56], [-165, 61],
      ],
      WORLD_COLOR
    );

    // Greenland
    drawPolygon(
      [
        [-45, 60], [-36, 66], [-22, 72], [-18, 81], [-40, 83], [-60, 81], [-70, 76], [-54, 68], [-50, 62],
      ],
      WORLD_COLOR
    );

    // South America
    drawPolygon(
      [
        [-78, 9], [-72, 12], [-62, 10], [-50, 1], [-35, -6], [-38, -14],
        [-41, -22], [-49, -28], [-54, -35], [-64, -41], [-68, -54], [-73, -53],
        [-75, -45], [-71, -30], [-70, -18], [-81, -5], [-79, 2],
      ],
      WORLD_COLOR
    );

    // Africa
    drawPolygon(
      [
        [-17, 15], [-16, 21], [-10, 31], [-6, 36], [10, 37], [15, 32],
        [25, 32], [33, 31], [38, 22], [43, 12], [51, 11], [45, 2],
        [40, -6], [40, -15], [35, -24], [28, -33], [18, -34], [14, -22],
        [12, -12], [9, -2], [9, 4], [2, 6], [-8, 5], [-14, 10],
      ],
      WORLD_COLOR
    );

    // Madagascar
    drawPolygon(
      [[44, -25], [47, -25], [50, -15], [49, -12], [46, -16], [43, -21]],
      WORLD_COLOR
    );

    // Europe
    drawPolygon(
      [
        [-9, 37], [-9, 43], [-2, 43], [-4, 48], [2, 51], [8, 54],
        [10, 57], [12, 55], [19, 55], [24, 57], [28, 60], [21, 63],
        [26, 66], [18, 69], [29, 71], [40, 67], [55, 68], [60, 60],
        [50, 48], [40, 45], [30, 46], [28, 41], [23, 37], [19, 40],
        [15, 45], [13, 41], [16, 38], [12, 42], [8, 44], [3, 42], [-5, 36],
      ],
      WORLD_COLOR
    );

    // UK & Ireland
    drawPolygon([[-5, 50], [1, 51], [1, 53], [-2, 58], [-6, 57], [-5, 53]], WORLD_COLOR);

    // Eurasia / Asia Mainland
    drawPolygon(
      [
        [35, 36], [27, 38], [30, 42], [42, 42], [49, 40], [52, 46],
        [60, 56], [62, 68], [75, 72], [105, 76], [135, 72], [170, 68],
        [178, 65], [162, 58], [156, 51], [141, 54], [136, 44], [130, 41],
        [129, 35], [126, 35], [125, 39], [120, 40], [118, 38], [122, 31],
        [120, 24], [114, 22], [108, 21], [106, 18], [109, 13], [105, 9],
        [100, 13], [98, 16], [93, 21], [88, 22], [80, 14], [77, 8],
        [72, 20], [67, 25], [56, 26], [48, 30], [52, 24], [59, 22],
        [53, 16], [44, 13], [39, 21], [35, 29],
      ],
      WORLD_COLOR
    );

    // Malay Peninsula
    drawPolygon(
      [
        [98.5, 13.5], [100.5, 13.5], [101.2, 9.5], [102.3, 6.2],
        [103.5, 4.0], [104.2, 1.4], [103.6, 1.2], [102.2, 2.2],
        [101.0, 3.5], [100.2, 5.4], [99.6, 7.8], [98.4, 9.8],
      ],
      WORLD_COLOR,
      1.5
    );

    // Sri Lanka & Taiwan
    drawPolygon([[80, 9.8], [81.8, 7.5], [80.6, 6.0], [79.8, 7.5]], WORLD_COLOR);
    drawPolygon([[121.6, 25.2], [121.8, 23.0], [120.8, 22.0], [120.2, 23.5], [120.9, 25.0]], WORLD_COLOR, 1);

    // Japan
    drawPolygon(
      [
        [130.5, 31.5], [132.0, 33.5], [136.0, 34.5], [140.5, 35.8], [141.8, 40.5],
        [144.8, 43.8], [141.5, 45.2], [140.0, 42.0], [139.0, 38.0], [135.0, 35.8], [130.0, 33.5],
      ],
      WORLD_COLOR,
      1.5
    );

    // Philippines
    drawPolygon(
      [
        [120.0, 18.4], [122.3, 18.2], [122.6, 15.8], [124.0, 13.3],
        [122.5, 12.6], [121.0, 13.8], [119.8, 15.8],
      ],
      WORLD_COLOR,
      1.2
    );
    drawPolygon(
      [[122.0, 11.6], [125.5, 12.2], [125.6, 10.2], [123.0, 9.3], [122.2, 10.6]],
      WORLD_COLOR,
      1.0
    );
    drawPolygon(
      [[122.0, 7.2], [124.2, 8.6], [126.4, 9.4], [126.5, 6.8], [125.4, 5.6], [123.8, 6.6]],
      WORLD_COLOR,
      1.2
    );

    // Australia & Tasmania & New Zealand
    drawPolygon(
      [
        [114.0, -22.0], [122.2, -18.0], [129.0, -14.8], [131.0, -12.0],
        [136.8, -12.2], [135.8, -15.5], [140.8, -17.5], [142.5, -10.8],
        [145.5, -15.0], [149.5, -21.0], [153.5, -28.0], [150.0, -37.5],
        [144.0, -38.5], [138.0, -35.5], [131.0, -31.8], [122.0, -34.0],
        [115.0, -34.2], [113.5, -26.5],
      ],
      WORLD_COLOR,
      1.5
    );
    drawPolygon([[144.8, -40.8], [148.2, -41.0], [147.0, -43.5], [145.3, -42.5]], WORLD_COLOR, 1);
    drawPolygon([[173.0, -35.0], [178.0, -37.8], [175.5, -41.3], [173.5, -39.2]], WORLD_COLOR, 1.2);
    drawPolygon([[172.5, -41.2], [174.0, -42.0], [169.5, -46.5], [166.5, -46.0], [170.0, -43.0]], WORLD_COLOR, 1.2);

    // Antarctica
    drawPolygon(
      [
        [-180, -76], [-120, -74], [-60, -70], [0, -72], [60, -70],
        [120, -68], [180, -76], [180, -90], [-180, -90],
      ],
      WORLD_COLOR
    );

    // Borneo North (Malaysia / Brunei)
    drawPolygon(
      [
        [109.6, 1.8], [111.5, 2.8], [114.2, 4.4], [116.8, 6.8],
        [118.8, 5.6], [118.6, 4.2], [116.0, 4.1], [113.8, 1.8], [110.2, 0.9],
      ],
      WORLD_COLOR,
      1.5
    );

    // Papua New Guinea
    drawPolygon(
      [
        [141.0, -2.6], [144.5, -3.8], [147.6, -6.4], [150.6, -10.2],
        [149.2, -10.4], [146.5, -8.5], [143.5, -8.2], [141.0, -9.1],
      ],
      WORLD_COLOR,
      1.8
    );

    // DETAILED INDONESIA ARCHIPELAGO
    // 1. Sumatra
    drawPolygon(
      [
        [95.3, 5.5], [97.4, 5.2], [98.7, 3.6], [100.3, 2.3],
        [102.2, 1.6], [103.6, 0.2], [104.3, -1.2], [105.0, -2.2],
        [105.9, -4.2], [105.7, -5.9], [104.4, -5.8], [102.2, -3.8],
        [100.4, -1.0], [98.8, 1.7], [97.1, 3.2], [95.6, 4.6],
      ],
      INDO_COLOR,
      2.5
    );
    drawPolygon([[105.2, -1.6], [106.2, -1.8], [106.8, -2.9], [105.9, -3.0]], INDO_COLOR, 1.5);
    drawPolygon([[107.6, -2.6], [108.2, -2.7], [108.1, -3.2], [107.5, -3.1]], INDO_COLOR, 1.2);

    // 2. Java & Madura
    drawPolygon(
      [
        [105.4, -6.7], [106.0, -6.0], [106.8, -6.1], [108.5, -6.7],
        [110.4, -6.9], [111.1, -6.5], [112.7, -7.2], [114.4, -7.8],
        [114.3, -8.7], [112.5, -8.4], [110.3, -8.0], [108.2, -7.7], [106.4, -7.3],
      ],
      INDO_COLOR,
      2.5
    );
    drawPolygon([[112.7, -7.0], [114.1, -6.9], [114.0, -7.2], [112.8, -7.2]], INDO_COLOR, 1.2);

    // 3. Bali & Nusa Tenggara
    drawPolygon([[114.5, -8.1], [115.6, -8.3], [115.3, -8.8], [114.6, -8.4]], INDO_COLOR, 1.8);
    drawPolygon([[116.0, -8.3], [116.7, -8.4], [116.5, -8.9], [116.0, -8.8]], INDO_COLOR, 1.6);
    drawPolygon([[116.8, -8.5], [118.2, -8.2], [119.2, -8.6], [118.8, -8.9], [117.0, -9.0]], INDO_COLOR, 1.8);
    drawPolygon([[119.9, -8.5], [122.9, -8.2], [123.0, -8.7], [120.2, -8.9]], INDO_COLOR, 1.8);
    drawPolygon([[119.0, -9.4], [120.7, -9.6], [120.5, -10.2], [119.1, -9.8]], INDO_COLOR, 1.6);
    drawPolygon([[123.5, -10.2], [125.0, -9.2], [127.2, -8.4], [126.8, -9.1], [124.2, -10.3]], INDO_COLOR, 1.8);

    // 4. Kalimantan
    drawPolygon(
      [
        [108.9, 1.4], [110.2, 0.9], [113.8, 1.8], [116.0, 4.1],
        [117.9, 4.2], [118.9, 1.0], [117.6, -0.5], [116.4, -3.5],
        [114.6, -4.1], [112.0, -3.4], [110.2, -3.0], [109.1, -0.2],
      ],
      INDO_COLOR,
      2.5
    );

    // 5. Sulawesi
    drawPolygon(
      [
        [125.2, 1.6], [124.4, 0.6], [122.2, 0.4], [120.4, 0.4],
        [120.1, -0.9],
        [121.6, -0.8], [123.4, -0.7], [123.0, -1.6], [121.3, -1.8],
        [122.6, -3.9], [122.8, -4.8], [121.7, -4.9], [121.2, -3.5], [120.7, -2.7],
        [120.4, -3.4], [120.4, -5.5], [119.4, -5.6], [119.3, -4.2],
        [118.8, -2.6], [119.8, -0.8], [120.3, 0.9], [122.8, 1.1], [124.8, 1.8],
      ],
      INDO_COLOR,
      2.6
    );

    // 6. Maluku
    drawPolygon(
      [
        [128.0, 2.1], [128.6, 1.2], [128.1, 0.7], [128.9, 0.4],
        [128.0, 0.1], [128.3, -0.8], [127.8, -0.7], [127.5, 0.6], [127.7, 1.6],
      ],
      INDO_COLOR,
      1.8
    );
    drawPolygon([[128.0, -3.0], [130.8, -3.2], [130.7, -3.8], [128.2, -3.6]], INDO_COLOR, 1.6);
    drawPolygon([[126.1, -3.1], [127.1, -3.2], [127.0, -3.8], [126.1, -3.7]], INDO_COLOR, 1.4);

    // 7. Papua & Raja Ampat
    drawPolygon([[130.1, -0.1], [131.2, -0.2], [131.0, -0.6], [130.2, -0.5]], INDO_COLOR, 1.6);
    drawPolygon(
      [
        [131.1, -0.8], [134.0, -0.9], [134.3, -2.5], [136.0, -3.2],
        [137.8, -2.0], [141.0, -2.6], [141.0, -9.1], [139.0, -8.3],
        [137.4, -5.2], [134.8, -4.1], [132.4, -2.8], [131.2, -1.6],
      ],
      INDO_COLOR,
      2.6
    );
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.needsUpdate = true;
  return texture;
}

const END_COPY: Record<
  Language,
  {
    label: string;
    description: string;
    cta: string;
  }
> = {
  en: {
    label: '[built to move]',
    description:
      'Rooted in Indonesia and collaborating across time zones. With every team I work with, I find the clear way through and craft digital products that carry ideas forward.',
    cta: 'How I design',
  },
  id: {
    label: '[dibangun untuk melaju]',
    description:
      'Berakar di Indonesia dan berkolaborasi lintas zona waktu. Bersama setiap tim yang saya dampingi, saya menemukan arah paling jernih dan merancang produk digital yang membawa ide ke depan.',
    cta: 'Cara saya mendesain',
  },
  de: {
    label: '[gebaut für bewegung]',
    description:
      'Verwurzelt in Indonesien und in Zusammenarbeit über Zeitzonen hinweg. Mit jedem Team finde ich den klaren Weg und gestalte digitale Produkte, die Ideen voranbringen.',
    cta: 'Wie ich gestalte',
  },
  ja: {
    label: '[動き続けるデザイン]',
    description:
      'インドネシアを拠点に、時差を越えて世界中のチームと協働しています。複雑な課題を整理し、アイデアを前へ運ぶ明快なデジタルプロダクトをかたちにします。',
    cta: 'デザインのアプローチ',
  },
};

export const NusantaraGlobeSection: React.FC<NusantaraGlobeSectionProps> = ({
  lang = 'en',
  isDark = false,
  onAction,
}) => {
  const copy = END_COPY[lang] || END_COPY.en;

  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const routeSvgRef = useRef<SVGSVGElement | null>(null);
  const routePathBgRef = useRef<SVGPathElement | null>(null);
  const routePathActiveRef = useRef<SVGPathElement | null>(null);
  const routeDotsRef = useRef<SVGGElement | null>(null);
  const travelerMarkerRef = useRef<HTMLDivElement | null>(null);
  const travelerSvgRef = useRef<SVGSVGElement | null>(null);
  const endOverlayRef = useRef<HTMLDivElement | null>(null);
  const shaderMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;

  const badgeJakartaRef = useRef<HTMLDivElement | null>(null);
  const badgeBaliRef = useRef<HTMLDivElement | null>(null);
  const badgeRajaAmpatRef = useRef<HTMLDivElement | null>(null);

  const handleCtaClick = () => {
    if (onAction) {
      onAction();
      return;
    }
    const projectsEl = document.getElementById('projects');
    if (projectsEl) {
      projectsEl.scrollIntoView({ behavior: 'smooth' });
    }
  };

  useEffect(() => {
    const sectionEl = sectionRef.current;
    const stageEl = stageRef.current;
    const canvas = canvasRef.current;
    const routeSvg = routeSvgRef.current;
    const routePathBg = routePathBgRef.current;
    const routePathActive = routePathActiveRef.current;
    const routeDotsGroup = routeDotsRef.current;
    const travelerMarker = travelerMarkerRef.current;
    const travelerSvg = travelerSvgRef.current;

    if (
      !sectionEl ||
      !stageEl ||
      !canvas ||
      !routeSvg ||
      !routePathBg ||
      !routePathActive ||
      !routeDotsGroup ||
      !travelerMarker ||
      !travelerSvg
    ) {
      return;
    }

    let destroyed = false;
    let frameId = 0;
    let isSectionInView = true;
    const isSoftwareGl = detectSoftwareWebGL();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: false,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      return;
    }

    renderer.setPixelRatio(1);
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 16 / 9, 0.1, 100);
    camera.position.set(0, 0, 3.2);

    const globeRoot = new THREE.Group();
    const globeTiltX = new THREE.Group();
    globeRoot.add(globeTiltX);
    scene.add(globeRoot);

    const mapTexture = createWorldMapTexture();

    const globeShaderMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: mapTexture },
        uLightDir: { value: new THREE.Vector3(0.45, 0.65, 0.85).normalize() },
        uScrollBgBlend: { value: 0.0 },
        uIsDark: { value: isDarkRef.current ? 1.0 : 0.0 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vNormalWorld;
        varying vec3 vViewDir;

        void main() {
          vUv = uv;
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vNormalWorld = normalize(mat3(modelMatrix) * normal);
          vViewDir = normalize(cameraPosition - worldPos.xyz);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: `
        uniform sampler2D uMap;
        uniform vec3 uLightDir;
        uniform float uScrollBgBlend;
        uniform float uIsDark;

        varying vec2 vUv;
        varying vec3 vNormalWorld;
        varying vec3 vViewDir;

        void main() {
          vec3 N = normalize(vNormalWorld);
          vec3 V = normalize(vViewDir);
          vec3 L = normalize(uLightDir);

          vec4 mapSample = texture2D(uMap, vUv);
          bool isLand = mapSample.r > 0.38;
          bool isIndo = mapSample.g > 0.38;

          float ndotl = dot(N, L);
          float ndotv = max(dot(N, V), 0.0);
          float rim = 1.0 - ndotv;

          vec3 deepBlack   = vec3(0.035, 0.035, 0.043);
          vec3 obsidian    = vec3(0.094, 0.094, 0.106);
          vec3 charcoal    = vec3(0.153, 0.153, 0.165);
          vec3 slateGray   = vec3(0.247, 0.247, 0.275);
          vec3 darkGray    = vec3(0.322, 0.322, 0.357);
          vec3 silverGray  = vec3(0.831, 0.831, 0.847);
          vec3 pureWhite   = vec3(1.000, 1.000, 1.000);

          vec3 finalColor;

          if (isLand) {
            if (isIndo) {
              finalColor = (ndotl > -0.22) ? pureWhite : silverGray;
            } else {
              if (ndotl > 0.24) {
                finalColor = pureWhite;
              } else if (ndotl > -0.14) {
                finalColor = silverGray;
              } else {
                finalColor = darkGray;
              }
            }
          } else {
            float shade = ndotl * 0.76 + (1.0 - rim) * 0.24;
            if (shade > 0.74) {
              finalColor = slateGray;
            } else if (shade > 0.44) {
              finalColor = charcoal;
            } else if (shade > 0.16) {
              finalColor = obsidian;
            } else {
              finalColor = deepBlack;
            }

            if (rim > 0.78) {
              vec3 rimEdge = mix(slateGray, silverGray, step(0.87, rim));
              if (uIsDark > 0.5) {
                rimEdge = mix(silverGray, pureWhite, smoothstep(0.84, 0.94, rim));
              }
              if (rim > 0.91 && uScrollBgBlend > 0.35) {
                rimEdge = mix(silverGray, pureWhite, smoothstep(0.35, 0.75, uScrollBgBlend));
              }
              finalColor = rimEdge;
            }
          }

          if (uScrollBgBlend < 0.5 && rim > 0.89 && isLand) {
            finalColor = mix(charcoal, finalColor, uScrollBgBlend * 2.0);
          }

          gl_FragColor = vec4(finalColor, 1.0);
        }
      `,
    });
    shaderMatRef.current = globeShaderMaterial;

    const GLOBE_RADIUS = 1.0;
    const globeGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 96, 64);
    const globeMesh = new THREE.Mesh(globeGeo, globeShaderMaterial);
    globeTiltX.add(globeMesh);

    // Indonesia Route Stops & Great-Circle Arcs
    const routeStops = [
      {
        id: 'jakarta',
        lat: -6.2,
        lon: 106.84,
        revealAt: 0.23,
        badgeEl: badgeJakartaRef.current,
        localPos: latLonToVec3(-6.2, 106.84, GLOBE_RADIUS * 1.006),
      },
      {
        id: 'bali',
        lat: -8.4,
        lon: 115.18,
        revealAt: 0.45,
        badgeEl: badgeBaliRef.current,
        localPos: latLonToVec3(-8.4, 115.18, GLOBE_RADIUS * 1.006),
      },
      {
        id: 'raja-ampat',
        lat: -0.5,
        lon: 130.5,
        revealAt: 0.72,
        badgeEl: badgeRajaAmpatRef.current,
        localPos: latLonToVec3(-0.5, 130.5, GLOBE_RADIUS * 1.006),
      },
    ];

    const buildArcPoints = (
      startVec: THREE.Vector3,
      endVec: THREE.Vector3,
      segments: number,
      maxAltitude: number
    ) => {
      const points: THREE.Vector3[] = [];
      const vStart = startVec.clone().normalize();
      const vEnd = endVec.clone().normalize();
      for (let i = 0; i <= segments; i++) {
        const t = i / segments;
        const interp = new THREE.Vector3().lerpVectors(vStart, vEnd, t).normalize();
        const lift = Math.sin(t * Math.PI) * maxAltitude;
        interp.multiplyScalar(GLOBE_RADIUS * (1.006 + lift));
        points.push(interp);
      }
      return points;
    };

    const leg1 = buildArcPoints(routeStops[0].localPos, routeStops[1].localPos, 32, 0.045);
    const leg2 = buildArcPoints(routeStops[1].localPos, routeStops[2].localPos, 44, 0.065);
    const fullRoutePointsLocal = leg1.concat(leg2.slice(1));

    const targetPixelHeight = 128;
    let stageW = Math.max(stageEl.clientWidth, window.innerWidth);
    let stageH = Math.max(stageEl.clientHeight, window.innerHeight);

    const readSectionProgress = (): number => {
      const rect = sectionEl.getBoundingClientRect();
      const totalScrollable = Math.max(1, rect.height - window.innerHeight);
      return clamp(-rect.top / totalScrollable, 0, 1);
    };

    const resizeRenderer = () => {
      if (destroyed) return;
      stageW = Math.max(stageEl.clientWidth, 1);
      stageH = Math.max(stageEl.clientHeight, 1);
      camera.aspect = stageW / stageH;
      camera.updateProjectionMatrix();

      const lowH = Math.max(48, targetPixelHeight);
      const lowW = Math.max(48, Math.round(lowH * (stageW / stageH)));
      renderer.setSize(lowW, lowH, false);
      routeSvg.setAttribute('viewBox', `0 0 ${stageW} ${stageH}`);
    };

    let targetProgress = readSectionProgress();
    let currentProgress = targetProgress;

    let mouseNormX = 0;
    let mouseNormY = 0;
    let smoothMouseX = 0;
    let smoothMouseY = 0;

    const handleMouseMove = (e: MouseEvent) => {
      mouseNormX = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1;
      mouseNormY = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1;
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    window.addEventListener('resize', resizeRenderer, { passive: true });

    // Pre-allocated vectors for zero-GC 3D->2D projection
    const tempWorldPos = new THREE.Vector3();
    const tempGlobeCenter = new THREE.Vector3();
    const tempNormal = new THREE.Vector3();
    const tempToCam = new THREE.Vector3();
    const tempNdc = new THREE.Vector3();

    const projectedPoints = fullRoutePointsLocal.map(() => ({
      x: 0,
      y: 0,
      facing: 0,
      visible: false,
      horizonFade: 0,
    }));

    const projectInto = (
      localVec: THREE.Vector3,
      out: { x: number; y: number; facing: number; visible: boolean; horizonFade: number }
    ) => {
      tempWorldPos.copy(localVec);
      globeMesh.localToWorld(tempWorldPos);

      globeRoot.getWorldPosition(tempGlobeCenter);
      tempNormal.subVectors(tempWorldPos, tempGlobeCenter).normalize();
      tempToCam.subVectors(camera.position, tempWorldPos).normalize();
      const facing = tempNormal.dot(tempToCam);

      tempNdc.copy(tempWorldPos).project(camera);
      out.x = (tempNdc.x * 0.5 + 0.5) * stageW;
      out.y = (-tempNdc.y * 0.5 + 0.5) * stageH;
      out.facing = facing;
      out.visible = facing > 0.02;
      out.horizonFade = smoothstep(0.02, 0.22, facing);
    };

    const stopProjScratch = { x: 0, y: 0, facing: 0, visible: false, horizonFade: 0 };

    const updateRouteAndBadges = (p: number) => {
      const routeVisibility = smoothstep(0.21, 0.27, p);

      if (routeVisibility <= 0.005) {
        routePathBg.setAttribute('d', '');
        routePathActive.setAttribute('d', '');
        routeDotsGroup.replaceChildren();
        travelerMarker.style.opacity = '0';
        routeStops.forEach((s) => {
          if (!s.badgeEl) return;
          s.badgeEl.style.opacity = '0';
          const inner = s.badgeEl.firstElementChild as HTMLElement | null;
          if (inner) inner.style.transform = 'translate(-50%, -105%) scale(0.75)';
        });
        return;
      }

      for (let i = 0; i < fullRoutePointsLocal.length; i++) {
        projectInto(fullRoutePointsLocal[i], projectedPoints[i]);
      }

      const buildSvgPath = (maxCount: number) => {
        let d = '';
        let drawing = false;
        const limit = Math.min(projectedPoints.length, maxCount);
        for (let i = 0; i < limit; i++) {
          const pt = projectedPoints[i];
          if (pt.visible) {
            d += (drawing ? ' L ' : ' M ') + pt.x.toFixed(1) + ' ' + pt.y.toFixed(1);
            drawing = true;
          } else {
            drawing = false;
          }
        }
        return d;
      };

      const leg1Frac = (leg1.length - 1) / (fullRoutePointsLocal.length - 1);
      let drawT = 0;
      if (p < 0.48) {
        drawT = smoothstep(0.24, 0.48, p) * leg1Frac;
      } else {
        drawT = leg1Frac + smoothstep(0.48, 0.76, p) * (1 - leg1Frac);
      }

      const exactIndex = drawT * (projectedPoints.length - 1);
      const activeCount = Math.max(2, Math.ceil(exactIndex) + 1);

      routePathBg.style.opacity = (routeVisibility * 0.8).toFixed(3);
      routePathActive.style.opacity = routeVisibility.toFixed(3);
      routePathBg.setAttribute('d', buildSvgPath(projectedPoints.length));
      routePathActive.setAttribute('d', buildSvgPath(activeCount));

      const tipIdx = clamp(Math.floor(exactIndex), 0, projectedPoints.length - 1);
      const nextIdx = clamp(tipIdx + 1, 0, projectedPoints.length - 1);
      const frac = exactIndex - tipIdx;

      const ptA = projectedPoints[tipIdx];
      const ptB = projectedPoints[nextIdx];

      if (ptA && ptB && ptA.visible && drawT > 0.008) {
        const tx = lerp(ptA.x, ptB.x, frac);
        const ty = lerp(ptA.y, ptB.y, frac);

        const prevIdx = clamp(tipIdx - 1, 0, projectedPoints.length - 1);
        const dx = ptB.x - projectedPoints[prevIdx].x;
        const dy = ptB.y - projectedPoints[prevIdx].y;
        const angleDeg = Math.atan2(dy, dx) * (180 / Math.PI);

        const markerAlpha = routeVisibility * ptA.horizonFade;
        travelerMarker.style.opacity = markerAlpha.toFixed(3);
        travelerMarker.style.transform = `translate3d(${(tx - 18).toFixed(1)}px, ${(ty - 18).toFixed(1)}px, 0)`;
        travelerSvg.style.transform = `rotate(${angleDeg.toFixed(1)}deg)`;
      } else {
        travelerMarker.style.opacity = '0';
      }

      const svgNs = 'http://www.w3.org/2000/svg';
      const dotCircles: SVGCircleElement[] = [];
      routeStops.forEach((stop) => {
        projectInto(stop.localPos, stopProjScratch);
        const isReached = p >= stop.revealAt;

        if (stopProjScratch.visible && isReached) {
          const alpha = stopProjScratch.horizonFade;
          const cxStr = stopProjScratch.x.toFixed(1);
          const cyStr = stopProjScratch.y.toFixed(1);

          const halo = document.createElementNS(svgNs, 'circle');
          halo.setAttribute('cx', cxStr);
          halo.setAttribute('cy', cyStr);
          halo.setAttribute('r', '6');
          halo.setAttribute('fill', `rgba(255,255,255,${(0.38 * alpha).toFixed(2)})`);

          const dot = document.createElementNS(svgNs, 'circle');
          dot.setAttribute('cx', cxStr);
          dot.setAttribute('cy', cyStr);
          dot.setAttribute('r', '3.6');
          dot.setAttribute('fill', '#FFFFFF');
          dot.setAttribute('stroke', '#09090B');
          dot.setAttribute('stroke-width', '1.2');
          dot.setAttribute('opacity', alpha.toFixed(2));

          dotCircles.push(halo, dot);

          if (stop.badgeEl) {
            stop.badgeEl.style.transform = `translate3d(${cxStr}px, ${cyStr}px, 0)`;
            stop.badgeEl.style.opacity = alpha.toFixed(3);
            const inner = stop.badgeEl.firstElementChild as HTMLElement | null;
            if (inner) inner.style.transform = 'translate(-50%, -138%) scale(1)';
          }
        } else if (stop.badgeEl) {
          stop.badgeEl.style.opacity = '0';
          const inner = stop.badgeEl.firstElementChild as HTMLElement | null;
          if (inner) inner.style.transform = 'translate(-50%, -105%) scale(0.75)';
        }
      });
      routeDotsGroup.replaceChildren(...dotCircles);
    };

    // Pause WebGL render loop when scrolled completely away from this section
    let io: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver(
        (entries) => {
          isSectionInView = entries[0]?.isIntersecting ?? true;
        },
        { rootMargin: '250px 0px 250px 0px', threshold: 0.01 }
      );
      io.observe(sectionEl);
    }

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (destroyed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (sync && status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    let lastTime = performance.now();
    let elapsedTime = 0;

    const renderFrame = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      elapsedTime += dt;

      targetProgress = readSectionProgress();
      currentProgress += (targetProgress - currentProgress) * 0.1;
      const p = currentProgress;

      smoothMouseX += (mouseNormX - smoothMouseX) * 0.06;
      smoothMouseY += (mouseNormY - smoothMouseY) * 0.06;

      // Keep light-background contrast crisp without changing page background
      globeShaderMaterial.uniforms.uScrollBgBlend.value = 0.0;

      // 4-Phase Camera Zoom & Vertical Choreography
      const isMobile = stageW < 768;
      const p1ToP2 = smoothstep(0.04, 0.32, p);
      const p2ToP3 = smoothstep(0.45, 0.74, p);
      const p3ToP4 = smoothstep(0.76, 0.96, p);

      const zPhase1 = isMobile ? 1.92 : 1.62;
      const zPhase2 = isMobile ? 2.55 : 2.08;
      const zPhase3 = isMobile ? 3.95 : 3.05;
      const zPhase4 = isMobile ? 5.45 : 4.85;

      let camZ = lerp(zPhase1, zPhase2, p1ToP2);
      camZ = lerp(camZ, zPhase3, p2ToP3);
      camZ = lerp(camZ, zPhase4, p3ToP4);
      camera.position.z = camZ;

      const yPhase1 = isMobile ? -0.84 : -0.80;
      const yPhase2 = isMobile ? -0.06 : -0.04;
      const yPhase3 = isMobile ? 0.06 : 0.04;
      const yPhase4 = isMobile ? 0.62 : 0.50;

      let globeY = lerp(yPhase1, yPhase2, p1ToP2);
      globeY = lerp(globeY, yPhase3, p2ToP3);
      globeY = lerp(globeY, yPhase4, p3ToP4);

      const floatBob = Math.sin(elapsedTime * 1.45) * 0.018 * p2ToP3;
      globeRoot.position.y = globeY + floatBob;

      // Continuous 3D Scroll-Driven Rotation
      let targetLon: number;
      if (p < 0.22) {
        targetLon = lerp(38.0, 108.0, smoothstep(0.0, 0.22, p));
      } else if (p < 0.48) {
        targetLon = lerp(108.0, 115.5, smoothstep(0.22, 0.48, p));
      } else if (p < 0.78) {
        targetLon = lerp(115.5, 125.5, smoothstep(0.48, 0.78, p));
      } else {
        targetLon = lerp(125.5, 118.5, smoothstep(0.78, 1.0, p));
      }

      let targetTiltX: number;
      if (p < 0.22) {
        targetTiltX = lerp(0.72, -0.06, smoothstep(0.0, 0.22, p));
      } else if (p < 0.48) {
        targetTiltX = lerp(-0.06, -0.11, smoothstep(0.22, 0.48, p));
      } else if (p < 0.78) {
        targetTiltX = lerp(-0.11, 0.14, smoothstep(0.48, 0.78, p));
      } else {
        targetTiltX = lerp(0.14, -0.07, smoothstep(0.78, 1.0, p));
      }

      const targetRollZ = Math.sin(p * Math.PI) * -0.08 * p2ToP3;

      globeMesh.rotation.y = lonToTargetRotY(targetLon) + smoothMouseX * 0.08;
      globeTiltX.rotation.x = targetTiltX + smoothMouseY * 0.06;
      globeRoot.rotation.z = targetRollZ;

      // End-of-Scroll Editorial Reveal (appears only after globe completes scroll)
      if (endOverlayRef.current) {
        const revealT = smoothstep(0.82, 0.96, p);
        endOverlayRef.current.style.opacity = revealT.toFixed(3);
        endOverlayRef.current.style.transform = `translate3d(0, ${((1 - revealT) * 24).toFixed(1)}px, 0)`;
        endOverlayRef.current.style.pointerEvents = revealT > 0.5 ? 'auto' : 'none';
      }

      renderer.render(scene, camera);
      scene.updateMatrixWorld(true);
      updateRouteAndBadges(p);
    };

    const tick = () => {
      if (destroyed) return;
      if (isSectionInView && document.visibilityState !== 'hidden') {
        renderFrame(performance.now());
        if (isSoftwareGl) {
          afterDraw(tick);
        } else {
          frameId = window.requestAnimationFrame(tick);
        }
      } else {
        lastTime = performance.now();
        frameId = window.setTimeout(tick, 180);
      }
    };

    resizeRenderer();
    renderFrame(performance.now());
    frameId = window.requestAnimationFrame(tick);

    return () => {
      destroyed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      io?.disconnect();
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', resizeRenderer);

      mapTexture.dispose();
      globeGeo.dispose();
      globeShaderMaterial.dispose();
      shaderMatRef.current = null;
      renderer.dispose();
    };
  }, []);

  useEffect(() => {
    if (shaderMatRef.current) {
      shaderMatRef.current.uniforms.uIsDark.value = isDark ? 1.0 : 0.0;
    }
  }, [isDark]);

  // Smooth GSAP canvas fade-in timeline on mount
  useGSAP(
    () => {
      const canvas = canvasRef.current;
      if (!canvas || prefersReducedMotion()) return;
      const tl = gsap.timeline();
      tl.fromTo(
        canvas,
        { opacity: 0 },
        {
          opacity: 1,
          duration: 1.0,
          ease: 'power3.out',
          clearProps: 'opacity',
        }
      );
      return () => {
        tl.kill();
      };
    },
    { scope: sectionRef }
  );

  return (
    <section
      ref={sectionRef}
      id="nusantara-globe"
      data-no-scroll-blur="true"
      className="relative w-full bg-transparent mt-0"
      style={{ height: '420vh' }}
    >
      {/* 100% LOCKED Sticky Viewport Stage while scrolling through this section */}
      <div
        ref={stageRef}
        className="sticky top-0 left-0 w-full h-screen overflow-hidden bg-transparent"
      >
        {/* Low-Res Pixelated Three.js WebGL Canvas */}
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full block z-10 pointer-events-none"
          style={{
            imageRendering: 'pixelated',
          }}
        />

        {/* High-Res Crisp Vector Route Overlay (SVG) */}
        <svg
          ref={routeSvgRef}
          className="absolute inset-0 w-full h-full z-20 pointer-events-none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <filter id="nusantara-route-shadow" x="-25%" y="-25%" width="150%" height="150%">
              <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#000000" floodOpacity="0.55" />
            </filter>
          </defs>
          <path
            ref={routePathBgRef}
            fill="none"
            stroke="rgba(228, 228, 231, 0.45)"
            strokeWidth="2.5"
            strokeDasharray="5 6"
            strokeLinecap="round"
          />
          <path
            ref={routePathActiveRef}
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
            filter="url(#nusantara-route-shadow)"
          />
          <g ref={routeDotsRef} />
        </svg>

        {/* Active Gliding Traveler Marker */}
        <div
          ref={travelerMarkerRef}
          className="absolute top-0 left-0 z-30 pointer-events-none opacity-0"
          style={{
            width: '36px',
            height: '36px',
            filter: 'drop-shadow(0 4px 10px rgba(0, 0, 0, 0.48))',
            willChange: 'transform, opacity',
          }}
        >
          <div className="w-full h-full flex items-center justify-center">
            <svg
              ref={travelerSvgRef}
              viewBox="0 0 36 36"
              className="w-8 h-8 text-white"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              focusable="false"
            >
              <circle cx="18" cy="18" r="15" fill="rgba(255,255,255,0.22)" />
              <path
                d="M28 18L11.5 10.2L15 18L11.5 25.8L28 18Z"
                fill="#FFFFFF"
                stroke="#09090B"
                strokeWidth="1.35"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>

        {/* Crisp HTML Floating Geo-Location Pill Badges (3D-Projected) */}
        <div className="absolute inset-0 z-30 pointer-events-none">
          {[
            { ref: badgeJakartaRef, name: 'Jakarta' },
            { ref: badgeBaliRef, name: 'Bali' },
            { ref: badgeRajaAmpatRef, name: 'Raja Ampat' },
          ].map((stop) => (
            <div
              key={stop.name}
              ref={stop.ref}
              className="absolute top-0 left-0 pointer-events-none opacity-0 transition-opacity duration-200"
              style={{ willChange: 'transform, opacity' }}
            >
              <div
                className="flex flex-col items-center transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]"
                style={{ transform: 'translate(-50%, -105%) scale(0.75)' }}
              >
                <div className="flex items-center gap-2 bg-white dark:bg-zinc-900 text-zinc-950 dark:text-zinc-100 px-3 py-1.5 rounded-lg shadow-[0_6px_20px_rgba(0,0,0,0.32)] border border-zinc-200 dark:border-zinc-700 whitespace-nowrap">
                  <svg
                    className="w-4 h-3 rounded-[2px] shadow-xs shrink-0 border border-zinc-200/80 dark:border-zinc-700/80"
                    viewBox="0 0 24 16"
                    aria-hidden="true"
                    focusable="false"
                  >
                    <rect width="24" height="8" fill="#DC2626" />
                    <rect y="8" width="24" height="8" fill="#FFFFFF" />
                  </svg>
                  <span className="text-xs sm:text-[13px] font-semibold tracking-tight">
                    {stop.name}
                  </span>
                </div>
                <div className="w-2 h-2 bg-white dark:bg-zinc-900 rotate-45 -mt-1 shadow-xs" />
              </div>
            </div>
          ))}
        </div>

        {/* End-of-Scroll Editorial Split (appears only after globe finishes scrolling) */}
        <div
          ref={endOverlayRef}
          className="absolute inset-x-0 bottom-0 z-40 px-6 sm:px-12 pb-6 sm:pb-10 md:pb-12 opacity-0 pointer-events-none"
          style={{
            transform: 'translate3d(0, 24px, 0)',
            willChange: 'transform, opacity',
          }}
        >
          <div className="max-w-7xl mx-auto flex flex-col md:flex-row md:items-start justify-between gap-6 md:gap-12">
            {/* Left: Portfolio Template Bracket Label */}
            <div className="shrink-0 flex items-center gap-2">
              <span className="text-[#0d8bf2] text-xs leading-none">✶</span>
              <div className="text-xs sm:text-[13px] font-mono-code text-zinc-500 dark:text-zinc-400 tracking-wider lowercase">
                {copy.label}
              </div>
            </div>

            {/* Right: Description + Osmo Dark/Lime CTA */}
            <div className="max-w-[440px] flex flex-col items-start gap-6">
              <p className="text-sm sm:text-[15.5px] leading-[1.55] font-normal text-zinc-600 dark:text-zinc-300">
                {copy.description}
              </p>

              <button
                type="button"
                onClick={handleCtaClick}
                className="inline-flex items-center gap-2.5 px-4 py-2 rounded-[7px] bg-[#1d1c1b] dark:bg-zinc-900 hover:bg-[#2c2b29] dark:hover:bg-zinc-800 dark:border dark:border-zinc-700 text-white text-xs font-medium tracking-tight lowercase transition-colors cursor-pointer active:scale-[0.98] whitespace-nowrap shadow-sm"
              >
                <span className="w-1.5 h-1.5 rounded-full bg-[#a3ff47] shrink-0" />
                <span>{copy.cta}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
