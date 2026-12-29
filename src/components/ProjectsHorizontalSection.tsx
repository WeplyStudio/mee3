import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Language, Project } from '../types';
import { ProjectMockup } from './ProjectMockup';

interface ProjectsHorizontalSectionProps {
  projects: Project[];
  lang: Language;
  label: string;
  isDark?: boolean;
  onSelectProject: (project: Project) => void;
  onViewAllProjects?: () => void;
}

interface NormalizedProjectItem {
  project: Project;
  displayTitle: string;
  imageSrc: string;
  fallbackBg: string;
  fallbackFg: string;
}

const STEP = 0.8; // Scroll distance per project (multiplier of viewport height)
const BEND = 0.42; // Concave upward edge bend strength
const RGB = 0.008; // Edge chromatic aberration base strength

const PROJECT_IMAGE_FALLBACK: Record<string, string> = {
  zylo: '/zylo.webp',
  trufin: '/trufin.webp',
  krigstudio: '/krigstudio.webp',
  waynx: '/waynx.webp',
  prolab: '/prolab.webp',
  scotchy: '/scotchy.webp',
};

const FALLBACK_PALETTES: Record<string, { bg: string; fg: string }> = {
  zylo: { bg: '#0b0f1f', fg: '#ffffff' },
  trufin: { bg: '#0d1914', fg: '#e7f8ef' },
  krigstudio: { bg: '#181714', fg: '#f8f5ec' },
  waynx: { bg: '#efeae0', fg: '#1d1b17' },
  prolab: { bg: '#141414', fg: '#ffffff' },
  scotchy: { bg: '#3a2418', fg: '#f7ecdc' },
};

const COPY_BY_LANG: Record<
  Language,
  {
    works: string;
    viewAll: string;
    details: string;
    openProjectAria: (name: string) => string;
    prevAria: string;
    nextAria: string;
    jumpAria: (index: number, name: string) => string;
  }
> = {
  en: {
    works: 'Works',
    viewAll: 'View all works',
    details: 'project details',
    openProjectAria: (name) => `Open project ${name}`,
    prevAria: 'Previous project',
    nextAria: 'Next project',
    jumpAria: (index, name) => `Go to project ${index}: ${name}`,
  },
  id: {
    works: 'Works',
    viewAll: 'View all works',
    details: 'project details',
    openProjectAria: (name) => `Buka proyek ${name}`,
    prevAria: 'Proyek sebelumnya',
    nextAria: 'Proyek berikutnya',
    jumpAria: (index, name) => `Loncat ke proyek ${index}: ${name}`,
  },
  de: {
    works: 'Arbeiten',
    viewAll: 'Alle Arbeiten',
    details: 'project details',
    openProjectAria: (name) => `Projekt ${name} öffnen`,
    prevAria: 'Vorheriges Projekt',
    nextAria: 'Nächstes Projekt',
    jumpAria: (index, name) => `Zu Projekt ${index}: ${name}`,
  },
  ja: {
    works: '制作実績',
    viewAll: 'すべての作品',
    details: 'project details',
    openProjectAria: (name) => `${name}を開く`,
    prevAria: '前のプロジェクト',
    nextAria: '次のプロジェクト',
    jumpAria: (index, name) => `プロジェクト ${index}: ${name} へ移動`,
  },
};

const pad2 = (n: number) => String(n).padStart(2, '0');

function getDisplayTitle(project: Project): string {
  const short = project.title.split('|')[0]?.trim();
  return short || project.id;
}

function createFallbackPanelCanvas(item: NormalizedProjectItem): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 800;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.fillStyle = item.fallbackBg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = item.fallbackFg;
  ctx.font = '600 36px Outfit, system-ui, sans-serif';
  ctx.fillText(item.displayTitle, 64, 82);

  ctx.globalAlpha = 0.16;
  ctx.fillRect(0, 120, canvas.width, 2);
  ctx.globalAlpha = 1;

  ctx.font = '500 84px Outfit, system-ui, sans-serif';
  ctx.fillText(item.displayTitle, 64, 340);

  ctx.globalAlpha = 0.72;
  ctx.font = '300 28px Outfit, system-ui, sans-serif';
  ctx.fillText(item.project.category.slice(0, 42), 64, 410);
  ctx.globalAlpha = 1;

  ctx.fillStyle = '#1273de';
  ctx.fillRect(64, 640, 220, 62);
  ctx.fillStyle = '#ffffff';
  ctx.font = '500 22px Outfit, system-ui, sans-serif';
  ctx.fillText('view case', 112, 678);

  return canvas;
}

function compileShader(
  gl: WebGLRenderingContext,
  type: number,
  source: string
): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export const ProjectsHorizontalSection: React.FC<ProjectsHorizontalSectionProps> = ({
  projects,
  lang,
  label,
  isDark = false,
  onSelectProject,
  onViewAllProjects,
}) => {
  const copy = COPY_BY_LANG[lang] || COPY_BY_LANG.en;

  const items = useMemo<NormalizedProjectItem[]>(
    () =>
      projects.map((project) => {
        const pal = FALLBACK_PALETTES[project.id] || { bg: '#141414', fg: '#ffffff' };
        return {
          project,
          displayTitle: getDisplayTitle(project),
          imageSrc: project.imageUrl || PROJECT_IMAGE_FALLBACK[project.imageType] || PROJECT_IMAGE_FALLBACK[project.id] || '',
          fallbackBg: pal.bg,
          fallbackFg: pal.fg,
        };
      }),
    [projects]
  );

  const total = items.length;

  const sectionRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const titlesRef = useRef<HTMLDivElement | null>(null);
  const hitRef = useRef<HTMLButtonElement | null>(null);
  const prevHitRef = useRef<HTMLButtonElement | null>(null);
  const nextHitRef = useRef<HTMLButtonElement | null>(null);
  const progRef = useRef<HTMLDivElement | null>(null);
  const odoRef = useRef<HTMLDivElement | null>(null);
  const yearOdoRef = useRef<HTMLDivElement | null>(null);
  const textRef = useRef<HTMLDivElement | null>(null);
  const catRef = useRef<HTMLDivElement | null>(null);
  const descRef = useRef<HTMLParagraphElement | null>(null);
  const placeRef = useRef<HTMLDivElement | null>(null);

  const [isStatic, setIsStatic] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);

  const isDarkRef = useRef(isDark);
  isDarkRef.current = isDark;

  const activeIndexRef = useRef(0);
  const hoverCenterRef = useRef(false);
  const pointerRef = useRef({ tx: 0, ty: 0, x: 0, y: 0 });
  const scrollToIndexRef = useRef<(index: number) => void>(() => {});

  const safeActiveIndex = total > 0 ? Math.max(0, Math.min(total - 1, activeIndex)) : 0;
  const activeItem = items[safeActiveIndex] || items[0];

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    if (!section || !canvas || total === 0) return;

    const mqStatic = window.matchMedia('(max-width: 767px), (prefers-reduced-motion: reduce)');
    if (mqStatic.matches) {
      setIsStatic(true);
      section.style.height = 'auto';
      return;
    }

    const gl = canvas.getContext('webgl', {
      premultipliedAlpha: true,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });

    if (!gl) {
      setIsStatic(true);
      section.style.height = 'auto';
      return;
    }

    setIsStatic(false);

    // Upgraded vertex shader: smoother concave wall + subtle hover elevation & pointer parallax
    const vertexSource = `
      attribute vec2 p;
      uniform vec4 rect;
      uniform float bend;
      uniform float hoverBoost;
      varying vec2 uv;
      varying float sx;
      void main() {
        uv = p;
        float x = rect.x + (p.x - 0.5) * rect.z;
        float y = rect.y + (0.5 - p.y) * rect.w;
        float t = clamp((abs(x) - 0.55) / 0.45, 0.0, 1.65);
        if (p.y < 0.5) {
          float lift = (1.0 - p.y * 2.0);
          y += bend * pow(t, 2.2) * lift;
        } else {
          float drop = (p.y - 0.5) * 2.0;
          y -= 0.072 * x * x * x * x * drop;
        }
        // Subtle tactile breathing lift on hovered center card
        y += hoverBoost * (0.5 - abs(p.y - 0.5)) * 0.008;
        sx = x;
        gl_Position = vec4(x, y, 0.0, 1.0);
      }
    `;

    // Upgraded fragment shader: smooth anti-aliased rounded corners, cover framing, edge ripple,
    // edge-only RGB split scaled by scroll velocity, subtle hover zoom, and adaptive light/dark rim
    const fragmentSource = `
      precision mediump float;
      uniform sampler2D tex;
      uniform float split;
      uniform float dim;
      uniform float cover;
      uniform float zoom;
      uniform vec2 parallax;
      uniform vec3 rimColor;
      uniform float aspect;
      uniform float darkMode;
      varying vec2 uv;
      varying float sx;

      float roundedRectSDF(vec2 pos, vec2 halfSize, float radius) {
        vec2 q = abs(pos) - halfSize + radius;
        return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - radius;
      }

      void main() {
        vec2 t = uv;
        // Aspect-preserving cover crop
        if (cover > 1.0) {
          t.x = (t.x - 0.5) / cover + 0.5;
        } else {
          t.y = (t.y - 0.5) * cover + 0.5;
        }

        // Subtle hover zoom & pointer parallax inside frame
        t = (t - 0.5) / zoom + 0.5;
        t += parallax * 0.014;
        t = clamp(t, 0.002, 0.998);

        float edge = smoothstep(0.66, 1.0, abs(sx));
        t.x += sin(t.y * 38.0 + sx * 9.0) * edge * edge * 0.0055;

        float e = edge * split * sign(sx);
        vec3 col = vec3(
          texture2D(tex, clamp(t + vec2(e, 0.0), 0.002, 0.998)).r,
          texture2D(tex, t).g,
          texture2D(tex, clamp(t - vec2(e, 0.0), 0.002, 0.998)).b
        );

        // Soft dimming toward neutral shadow (slightly deeper in dark mode for crisp separation)
        float dimMix = dim * (darkMode > 0.5 ? 1.15 : 0.95);
        col *= max(0.0, 1.0 - dimMix);

        // Subtle cobalt rim glow only along curved outer horizontal edges
        float rim = smoothstep(0.032, 0.0, min(uv.y, 1.0 - uv.y)) * smoothstep(0.56, 1.0, abs(sx));
        col = mix(col, rimColor, rim * (darkMode > 0.5 ? 0.9 : 0.72));

        // Ultra-crisp subtle rounded corners in physical aspect space
        vec2 pLocal = (uv - 0.5) * vec2(aspect, 1.0);
        float d = roundedRectSDF(pLocal, vec2(aspect * 0.5, 0.5), 0.014);
        float alpha = 1.0 - smoothstep(-0.0025, 0.0025, d);

        gl_FragColor = vec4(col * alpha, alpha);
      }
    `;

    const vs = compileShader(gl, gl.VERTEX_SHADER, vertexSource);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
    if (!vs || !fs) {
      if (vs) gl.deleteShader(vs);
      if (fs) gl.deleteShader(fs);
      setIsStatic(true);
      section.style.height = 'auto';
      return;
    }

    const program = gl.createProgram();
    if (!program) {
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setIsStatic(true);
      section.style.height = 'auto';
      return;
    }

    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);

    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      setIsStatic(true);
      section.style.height = 'auto';
      return;
    }

    gl.useProgram(program);

    // Upgraded subdivided mesh: 48 columns x 8 rows for silky smooth concave curvature
    const segX = 48;
    const segY = 8;
    const verts: number[] = [];
    for (let j = 0; j < segY; j++) {
      const y0 = j / segY;
      const y1 = (j + 1) / segY;
      for (let i = 0; i < segX; i++) {
        const x0 = i / segX;
        const x1 = (i + 1) / segX;
        verts.push(
          x0, y0,
          x1, y0,
          x0, y1,
          x0, y1,
          x1, y0,
          x1, y1
        );
      }
    }
    const vertCount = segX * segY * 6;

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);

    const loc = gl.getAttribLocation(program, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const getU = (name: string) => gl.getUniformLocation(program, name);
    const uRect = getU('rect');
    const uBend = getU('bend');
    const uSplit = getU('split');
    const uDim = getU('dim');
    const uCover = getU('cover');
    const uZoom = getU('zoom');
    const uParallax = getU('parallax');
    const uHoverBoost = getU('hoverBoost');
    const uRimColor = getU('rimColor');
    const uAspect = getU('aspect');
    const uDarkMode = getU('darkMode');

    let disposed = false;

    const textures = items.map((item) => {
      const tex = gl.createTexture();
      const record = { tex, ratio: 4 / 3 };
      if (!tex) return record;

      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array([228, 228, 231, 255])
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

      const uploadFallback = () => {
        if (disposed || !tex) return;
        const fallbackCanvas = createFallbackPanelCanvas(item);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fallbackCanvas);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        record.ratio = fallbackCanvas.width / fallbackCanvas.height;
      };

      if (!item.imageSrc) {
        uploadFallback();
        return record;
      }

      const img = new Image();
      if (/^https?:/.test(item.imageSrc)) {
        img.crossOrigin = 'anonymous';
      }
      img.onload = () => {
        if (disposed || !tex) return;
        gl.bindTexture(gl.TEXTURE_2D, tex);
        try {
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          record.ratio = img.naturalWidth > 0 && img.naturalHeight > 0
            ? img.naturalWidth / img.naturalHeight
            : 4 / 3;
        } catch {
          uploadFallback();
        }
      };
      img.onerror = uploadFallback;
      img.src = item.imageSrc;

      return record;
    });

    let W = canvas.clientWidth || window.innerWidth;
    let H = canvas.clientHeight || window.innerHeight;
    let current = 0;
    let target = 0;
    let smoothSpeed = 0;
    let hoverAmount = 0;
    let localActive = -1;
    let textTimer: number | undefined;
    let snapTimer: number | undefined;
    let rafId = 0;
    let lastTime = performance.now();

    const getRange = () => Math.max(1, section.offsetHeight - window.innerHeight);

    const readScroll = () => {
      const top = section.getBoundingClientRect().top;
      const progress = Math.min(1, Math.max(0, -top / getRange()));
      target = total > 1 ? progress * (total - 1) : 0;
    };

    const scrollToIndex = (index: number) => {
      const clamped = Math.max(0, Math.min(total - 1, index));
      const sectionTop = section.getBoundingClientRect().top + window.scrollY;
      const destY = total > 1 ? sectionTop + (clamped / (total - 1)) * getRange() : sectionTop;
      window.scrollTo({ top: destY, behavior: 'smooth' });
    };
    scrollToIndexRef.current = scrollToIndex;

    const resize = () => {
      if (mqStatic.matches) {
        setIsStatic(true);
        section.style.height = 'auto';
        return;
      }
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = canvas.clientWidth || window.innerWidth;
      H = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.max(1, Math.round(W * dpr));
      canvas.height = Math.max(1, Math.round(H * dpr));
      gl.viewport(0, 0, canvas.width, canvas.height);
      section.style.height = `${Math.round(window.innerHeight * (1 + STEP * Math.max(0, total - 1)))}px`;
      readScroll();
    };

    const snapToNearest = () => {
      const scrolled = -section.getBoundingClientRect().top;
      const range = getRange();
      if (scrolled <= 0 || scrolled >= range || total <= 1) return;
      const nearestIndex = Math.round(target);
      const sectionTop = section.getBoundingClientRect().top + window.scrollY;
      const snapY = sectionTop + (nearestIndex / (total - 1)) * range;
      if (Math.abs(snapY - window.scrollY) > 3) {
        window.scrollTo({ top: snapY, behavior: 'smooth' });
      }
    };

    const onScroll = () => {
      readScroll();
      if (snapTimer) window.clearTimeout(snapTimer);
      snapTimer = window.setTimeout(snapToNearest, 220);
    };

    const onPointerMove = (e: PointerEvent) => {
      const stage = stageRef.current;
      if (!stage) return;
      const rect = stage.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      pointerRef.current.tx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      pointerRef.current.ty = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };

    const onPointerLeave = () => {
      pointerRef.current.tx = 0;
      pointerRef.current.ty = 0;
      hoverCenterRef.current = false;
    };

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setIsStatic(true);
      section.style.height = 'auto';
    };

    const setActiveDOM = (idx: number) => {
      const isFirst = localActive < 0;
      localActive = idx;
      activeIndexRef.current = idx;
      setActiveIndex(idx);

      const titlesEl = titlesRef.current;
      if (titlesEl) {
        const children = Array.from(titlesEl.children) as HTMLElement[];
        children.forEach((h, k) => {
          if (k === idx) {
            h.style.transform = 'translateY(0%)';
            h.style.opacity = '1';
          } else if (k < idx) {
            h.style.transform = 'translateY(-108%)';
            h.style.opacity = '0.25';
          } else {
            h.style.transform = 'translateY(108%)';
            h.style.opacity = '0.25';
          }
        });
      }

      if (odoRef.current) {
        odoRef.current.style.transform = `translateY(${-1.3 * idx}em)`;
      }
      if (yearOdoRef.current) {
        yearOdoRef.current.style.transform = `translateY(${-1.08 * idx}em)`;
      }

      const item = items[idx];
      if (!item) return;

      const fillText = () => {
        if (catRef.current) catRef.current.textContent = item.project.category;
        if (descRef.current) descRef.current.textContent = item.project.description;
        if (placeRef.current) placeRef.current.textContent = item.project.client || 'Indonesia';
        if (textRef.current) {
          textRef.current.style.opacity = '1';
          textRef.current.style.filter = 'blur(0px)';
        }
      };

      if (textTimer) window.clearTimeout(textTimer);
      if (isFirst) {
        fillText();
      } else {
        if (textRef.current) {
          textRef.current.style.opacity = '0';
          textRef.current.style.filter = 'blur(8px)';
        }
        textTimer = window.setTimeout(fillText, 240);
      }
    };

    const renderFrame = (now: number) => {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const prev = current;
      const easeK = 1 - Math.exp(-7.2 * dt);
      current += (target - current) * easeK;

      const rawSpeed = Math.min(1, Math.abs(current - prev) / dt / 2.8);
      smoothSpeed += (rawSpeed - smoothSpeed) * (1 - Math.exp(-10 * dt));

      const hoverTarget = hoverCenterRef.current ? 1 : 0;
      hoverAmount += (hoverTarget - hoverAmount) * (1 - Math.exp(-9 * dt));

      const ptr = pointerRef.current;
      const pEase = 1 - Math.exp(-6 * dt);
      ptr.x += (ptr.tx - ptr.x) * pEase;
      ptr.y += (ptr.ty - ptr.y) * pEase;

      const nearest = Math.max(0, Math.min(total - 1, Math.round(current)));
      if (nearest !== localActive) {
        setActiveDOM(nearest);
      }

      if (progRef.current) {
        const frac = total > 1 ? current / (total - 1) : 1;
        progRef.current.style.transform = `scaleX(${Math.max(0, Math.min(1, frac))})`;
      }

      const w = 0.39;
      const h = Math.min(0.45, (w * W) / 1.56 / Math.max(1, H));
      const gap = 0.029;
      const cy = 0.463;
      const dark = isDarkRef.current;

      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);

      const planeAspect = (w * W) / Math.max(1, h * H);
      gl.uniform1f(uAspect, planeAspect);
      gl.uniform1f(uDarkMode, dark ? 1.0 : 0.0);
      if (dark) {
        gl.uniform3f(uRimColor, 0.29, 0.61, 1.0); // #4a9cff luminous cobalt in dark mode
      } else {
        gl.uniform3f(uRimColor, 0.071, 0.451, 0.871); // #1273de signature cobalt in light mode
      }

      items.forEach((_, i) => {
        const off = i - current;
        const x = off * (w + gap) * 2;
        if (Math.abs(x) > 2.45) return;

        const t = textures[i];
        if (!t.tex) return;

        const focusWeight = Math.max(0, 1 - Math.abs(off) * 1.4);
        const dimStrength = Math.min(1, Math.abs(off)) * (dark ? 0.42 : 0.34);

        gl.bindTexture(gl.TEXTURE_2D, t.tex);
        gl.uniform4f(uRect, x, 1 - 2 * cy, w * 2, h * 2);
        gl.uniform1f(uBend, BEND + smoothSpeed * 0.11);
        gl.uniform1f(uSplit, RGB + smoothSpeed * 0.013);
        gl.uniform1f(uDim, dimStrength);
        gl.uniform1f(uCover, t.ratio / Math.max(0.01, planeAspect));
        gl.uniform1f(uZoom, 1.0 + hoverAmount * 0.035 * focusWeight);
        gl.uniform1f(uHoverBoost, hoverAmount * focusWeight);
        gl.uniform2f(uParallax, ptr.x * (0.45 + 0.55 * focusWeight), ptr.y * (0.45 + 0.55 * focusWeight));
        gl.drawArrays(gl.TRIANGLES, 0, vertCount);
      });

      // Align giant background display title so its bottom ~25% tucks cleanly behind center plane
      if (titlesRef.current) {
        titlesRef.current.style.top = `calc(${(cy - h / 2) * 100}% - 0.88em)`;
        titlesRef.current.style.transform = `translate3d(${(-ptr.x * 10).toFixed(2)}px, ${(-ptr.y * 5).toFixed(2)}px, 0)`;
      }

      // Synchronize center + left/right clickable hit overlays
      const topPct = (cy - h / 2) * 100;
      const heightPct = h * 100;
      const centerLeftPct = (1 - w) * 50;

      if (hitRef.current) {
        hitRef.current.style.left = `${centerLeftPct}%`;
        hitRef.current.style.width = `${w * 100}%`;
        hitRef.current.style.top = `${topPct}%`;
        hitRef.current.style.height = `${heightPct}%`;
      }
      if (prevHitRef.current) {
        prevHitRef.current.style.left = '0%';
        prevHitRef.current.style.width = `${Math.max(0, centerLeftPct - gap * 100 * 0.5)}%`;
        prevHitRef.current.style.top = `${topPct}%`;
        prevHitRef.current.style.height = `${heightPct}%`;
        prevHitRef.current.style.pointerEvents = nearest > 0 ? 'auto' : 'none';
      }
      if (nextHitRef.current) {
        const rightStart = centerLeftPct + w * 100 + gap * 100 * 0.5;
        nextHitRef.current.style.left = `${rightStart}%`;
        nextHitRef.current.style.width = `${Math.max(0, 100 - rightStart)}%`;
        nextHitRef.current.style.top = `${topPct}%`;
        nextHitRef.current.style.height = `${heightPct}%`;
        nextHitRef.current.style.pointerEvents = nearest < total - 1 ? 'auto' : 'none';
      }

      rafId = window.requestAnimationFrame(renderFrame);
    };

    const stageEl = stageRef.current;
    canvas.addEventListener('webglcontextlost', onContextLost);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', resize);
    stageEl?.addEventListener('pointermove', onPointerMove, { passive: true });
    stageEl?.addEventListener('pointerleave', onPointerLeave, { passive: true });

    resize();
    current = target;
    setActiveDOM(Math.max(0, Math.min(total - 1, Math.round(target))));
    rafId = window.requestAnimationFrame(renderFrame);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      if (textTimer) window.clearTimeout(textTimer);
      if (snapTimer) window.clearTimeout(snapTimer);
      canvas.removeEventListener('webglcontextlost', onContextLost);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', resize);
      stageEl?.removeEventListener('pointermove', onPointerMove);
      stageEl?.removeEventListener('pointerleave', onPointerLeave);

      textures.forEach((t) => {
        if (t.tex) gl.deleteTexture(t.tex);
      });
      if (buffer) gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [items, total]);

  const handleStageKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (isStatic || total <= 1) return;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      scrollToIndexRef.current(activeIndexRef.current + 1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      scrollToIndexRef.current(activeIndexRef.current - 1);
    }
  };

  if (!activeItem) return null;

  const cleanLabel = label.replace(/^\[|\]$/g, '').trim() || copy.works;

  return (
    <section
      ref={sectionRef}
      id="projects"
      aria-label={cleanLabel}
      onKeyDown={handleStageKeyDown}
      className="relative mt-16 sm:mt-24 md:mt-32 mb-0 bg-white dark:bg-[#09090b] text-[#111111] dark:text-zinc-100 transition-colors duration-200 [--works-accent:#1273de] dark:[--works-accent:#4a9cff]"
    >
      {/* ================================================================= */}
      {/* DESKTOP WEBGL STICKY SHOWCASE                                     */}
      {/* ================================================================= */}
      {!isStatic && (
        <div
          ref={stageRef}
          className="sticky top-0 h-[100svh] min-h-[540px] overflow-hidden bg-white dark:bg-[#09090b] transition-colors duration-200"
        >
          {/* TOP BAR */}
          <div className="absolute inset-x-[2.2vw] top-[18px] sm:top-[22px] z-30 flex items-center text-[clamp(14px,1.25vw,22px)]">
            <span className="font-normal tracking-tight text-[#111111] dark:text-zinc-100">
              {copy.works}
            </span>

            {onViewAllProjects ? (
              <button
                type="button"
                onClick={onViewAllProjects}
                className="editorial-link ml-[4.5vw] inline-flex items-center gap-1.5 text-[0.78em] text-zinc-600 dark:text-zinc-400 hover:text-[var(--works-accent)] transition-colors cursor-pointer"
              >
                <span>{copy.viewAll}</span>
                <ArrowRight className="w-[0.95em] h-[0.95em]" aria-hidden="true" />
              </button>
            ) : (
              <a
                href="/projects"
                className="editorial-link ml-[4.5vw] inline-flex items-center gap-1.5 text-[0.78em] text-zinc-600 dark:text-zinc-400 hover:text-[var(--works-accent)] transition-colors"
              >
                <span>{copy.viewAll}</span>
                <ArrowRight className="w-[0.95em] h-[0.95em]" aria-hidden="true" />
              </a>
            )}

            <span
              aria-live="polite"
              className="ml-auto flex items-center gap-[0.35em] leading-[1.3em] tabular-nums text-[0.92em] text-[#111111] dark:text-zinc-100"
            >
              <span className="h-[1.3em] overflow-hidden inline-block">
                <div
                  ref={odoRef}
                  className="transition-transform duration-[800ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
                >
                  {items.map((_, i) => (
                    <span key={i} className="block h-[1.3em]">
                      {pad2(i + 1)}
                    </span>
                  ))}
                </div>
              </span>
              <span className="text-zinc-400 dark:text-zinc-500">—</span>
              <span>{pad2(total)}</span>
            </span>
          </div>

          {/* OVERSIZED DISPLAY TITLES BEHIND CANVAS */}
          <div
            ref={titlesRef}
            aria-hidden="true"
            className="absolute inset-x-0 z-0 h-[1.2em] overflow-hidden text-[min(11vw,20vh)] font-medium tracking-[-0.035em] leading-[1.2] text-center whitespace-nowrap text-[var(--works-accent)] pointer-events-none select-none will-change-transform"
          >
            {items.map((item, idx) => (
              <h2
                key={item.project.id}
                className="absolute inset-0 font-display lowercase transition-[transform,opacity] duration-[900ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
                style={{
                  transform: idx === 0 ? 'translateY(0%)' : 'translateY(108%)',
                  opacity: idx === 0 ? 1 : 0.25,
                }}
              >
                {item.displayTitle}
              </h2>
            ))}
          </div>

          {/* TRANSPARENT WEBGL CURVED GALLERY CANVAS */}
          <canvas
            ref={canvasRef}
            className="absolute inset-0 z-10 w-full h-full pointer-events-none"
          />

          {/* INTERACTIVE HIT ZONES (LEFT PEEK, CENTER ACTIVE, RIGHT PEEK) */}
          <button
            ref={prevHitRef}
            type="button"
            tabIndex={-1}
            aria-label={copy.prevAria}
            onClick={() => scrollToIndexRef.current(activeIndexRef.current - 1)}
            className="absolute z-20 cursor-pointer bg-transparent border-0"
          />
          <button
            ref={hitRef}
            type="button"
            aria-label={copy.openProjectAria(activeItem.displayTitle)}
            onClick={() => onSelectProject(activeItem.project)}
            onPointerEnter={() => {
              hoverCenterRef.current = true;
            }}
            onPointerLeave={() => {
              hoverCenterRef.current = false;
            }}
            className="absolute z-20 cursor-pointer bg-transparent border-0 rounded-md focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--works-accent)]"
          />
          <button
            ref={nextHitRef}
            type="button"
            tabIndex={-1}
            aria-label={copy.nextAria}
            onClick={() => scrollToIndexRef.current(activeIndexRef.current + 1)}
            className="absolute z-20 cursor-pointer bg-transparent border-0"
          />

          {/* BOTTOM METADATA + STATIONARY CTA */}
          <div className="absolute inset-x-[2.5vw] top-[73.5%] z-30">
            <div
              ref={textRef}
              className="grid grid-cols-[1fr_14vw] items-start gap-6 transition-[opacity,filter] duration-300 ease-out will-change-[opacity,filter]"
            >
              <div className="min-w-0">
                <div
                  ref={catRef}
                  className="text-[clamp(12px,0.9vw,17px)] font-medium tracking-tight text-[#111111] dark:text-zinc-100 lowercase mb-[1.4vh]"
                >
                  {activeItem.project.category}
                </div>
                <p
                  ref={descRef}
                  className="text-[clamp(14px,1.15vw,22px)] font-light leading-[1.28] text-zinc-700 dark:text-zinc-300 max-w-[40vw] min-h-[2.56em] line-clamp-2"
                >
                  {activeItem.project.description}
                </p>
              </div>

              <div className="text-left">
                {/* Odometer rolling year */}
                <div className="h-[1.08em] overflow-hidden text-[clamp(28px,2.9vw,54px)] font-story-heavy leading-[1.08] tracking-[-0.02em] text-[var(--works-accent)] tabular-nums">
                  <div
                    ref={yearOdoRef}
                    className="transition-transform duration-[850ms] ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform"
                  >
                    {items.map((item) => (
                      <span key={item.project.id} className="block h-[1.08em]">
                        {item.project.year}
                      </span>
                    ))}
                  </div>
                </div>
                <div
                  ref={placeRef}
                  className="text-[clamp(11px,0.75vw,14px)] text-zinc-500 dark:text-zinc-400 mt-[1.1vh] lowercase truncate"
                >
                  {activeItem.project.client || 'Indonesia'}
                </div>
              </div>
            </div>

            <div className="mt-[3.2vh] flex items-center justify-between gap-4">
              <button
                type="button"
                onClick={() => onSelectProject(activeItem.project)}
                className="group inline-flex items-center gap-2 bg-[var(--works-accent)] hover:brightness-110 active:scale-[0.98] text-white px-[0.85em] py-[0.55em] rounded-[4px] text-[clamp(11px,0.82vw,14px)] font-medium uppercase tracking-[0.04em] transition-all duration-200 cursor-pointer shadow-sm"
              >
                <span>{copy.details}</span>
                <ArrowRight
                  className="w-[1em] h-[1em] transition-transform duration-300 group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </button>

              {/* Quiet direct jump indicators */}
              <div className="flex items-center gap-1.5" role="tablist" aria-label={cleanLabel}>
                {items.map((item, idx) => {
                  const isCurrent = idx === safeActiveIndex;
                  return (
                    <button
                      key={item.project.id}
                      type="button"
                      role="tab"
                      aria-selected={isCurrent}
                      aria-label={copy.jumpAria(idx + 1, item.displayTitle)}
                      onClick={() => scrollToIndexRef.current(idx)}
                      className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                        isCurrent
                          ? 'w-6 bg-[var(--works-accent)]'
                          : 'w-1.5 bg-zinc-300 dark:bg-zinc-700 hover:bg-zinc-500 dark:hover:bg-zinc-500'
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* BOTTOM THIN PROGRESS LINE */}
          <div
            role="progressbar"
            aria-valuenow={safeActiveIndex + 1}
            aria-valuemin={1}
            aria-valuemax={total}
            aria-label={cleanLabel}
            className="absolute inset-x-[2.2vw] bottom-[2.4vh] z-30 h-[1px] bg-zinc-200 dark:bg-zinc-800"
          >
            <div
              ref={progRef}
              className="h-full w-full bg-[var(--works-accent)] origin-left will-change-transform"
              style={{ transform: 'scaleX(0)' }}
            />
          </div>
        </div>
      )}

      {/* ================================================================= */}
      {/* STATIC FALLBACK (Mobile, Reduced Motion, or WebGL Unavailable)    */}
      {/* ================================================================= */}
      {isStatic && (
        <div className="px-[5vw] py-12 bg-white dark:bg-[#09090b]">
          <header className="flex items-center justify-between gap-4 pb-8 mb-8 border-b border-zinc-200/80 dark:border-zinc-800/80">
            <div className="flex items-center gap-4">
              <h2 className="text-sm font-medium text-[#111111] dark:text-zinc-100">
                {copy.works}
              </h2>
              {onViewAllProjects ? (
                <button
                  type="button"
                  onClick={onViewAllProjects}
                  className="editorial-link inline-flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400 cursor-pointer"
                >
                  <span>{copy.viewAll}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              ) : (
                <a
                  href="/projects"
                  className="editorial-link inline-flex items-center gap-1 text-xs text-zinc-500 dark:text-zinc-400"
                >
                  <span>{copy.viewAll}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
            <span className="text-xs tabular-nums text-zinc-500 dark:text-zinc-400">
              {pad2(1)} — {pad2(total)}
            </span>
          </header>

          <div className="grid gap-10 grid-cols-1 sm:grid-cols-2">
            {items.map((item, idx) => (
              <article key={item.project.id} className="group flex flex-col">
                <button
                  type="button"
                  onClick={() => onSelectProject(item.project)}
                  aria-label={copy.openProjectAria(item.displayTitle)}
                  className="block w-full aspect-[4/3] overflow-hidden rounded-[4px] bg-[#090a0f] mb-3.5 cursor-pointer"
                >
                  <ProjectMockup
                    type={item.project.imageType}
                    imageUrl={item.project.imageUrl}
                    variant="card"
                    className="w-full h-full"
                  />
                </button>

                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-xl font-medium tracking-[-0.025em] text-[var(--works-accent)] lowercase">
                    {item.displayTitle}
                  </h3>
                  <span className="text-xs tabular-nums text-zinc-400 dark:text-zinc-500 shrink-0">
                    {item.project.year} · {pad2(idx + 1)}
                  </span>
                </div>

                <div className="text-[11px] font-medium text-zinc-500 dark:text-zinc-400 lowercase mt-0.5">
                  {item.project.category}
                </div>

                <p className="text-[13.5px] font-light text-zinc-600 dark:text-zinc-400 leading-relaxed mt-2 line-clamp-2">
                  {item.project.description}
                </p>

                <div className="mt-4">
                  <button
                    type="button"
                    onClick={() => onSelectProject(item.project)}
                    className="inline-flex items-center gap-2 bg-[var(--works-accent)] hover:brightness-110 text-white px-3 py-1.5 rounded-[4px] text-[11px] font-medium uppercase tracking-[0.04em] transition-all cursor-pointer"
                  >
                    <span>{copy.details}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}
    </section>
  );
};
