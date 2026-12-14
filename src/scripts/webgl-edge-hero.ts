/**
 * WebGL Left/Right Edge-Flow Fluid Light Background for the Studio Hero.
 *
 * Contract & Safeguards:
 * - Zero external dependencies; raw WebGL1 fragment shader with domain-warped FBM fluid waves.
 * - Strict CSP compliance: zero inline style attributes and zero element.style mutations.
 * - Left & right outer edge masking keeps the central hero column solid (#F5F5F7 light / #000000 dark) for 100% contrast.
 * - Smooth bottom vertical fade merges seamlessly into the page background.
 * - DPR capped at 1.5; pauses rAF when scrolled out of view (IntersectionObserver) or tab hidden (document.hidden).
 * - Renders a single calm static frame when prefers-reduced-motion: reduce is active.
 * - Redraws a single frame on theme change or resize, and falls back to CSS radial gradients on WebGL unavailable or context loss.
 * - Cleans up all listeners, observers, animation frames, and GPU resources on teardown.
 */

const MAX_DPR = 1.5;
const STATIC_TIME_SECONDS = 14.5;

const VERTEX_SHADER = `
attribute vec2 a_pos;
void main() {
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision mediump float;

uniform vec2 u_res;
uniform float u_time;
uniform vec2 u_mouse;
uniform float u_dark;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p = rot * p * 2.02 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

void main() {
  vec2 uv = gl_FragCoord.xy / max(u_res, vec2(1.0));
  float aspect = u_res.x / max(u_res.y, 1.0);

  // Outer left/right edge mask: center column stays 100% solid theme canvas.
  float distFromCenter = abs(uv.x - 0.5) * 2.0;
  float innerClear = aspect < 1.0 ? 0.44 : 0.30;
  float outerFull = aspect < 1.0 ? 0.96 : 0.84;
  float edgeMask = smoothstep(innerClear, outerFull, distFromCenter);
  edgeMask = edgeMask * edgeMask * (3.0 - 2.0 * edgeMask);

  // Smooth fade into page background at bottom, and gentle softening at very top.
  float bottomFade = smoothstep(0.02, 0.44, uv.y);
  float topFade = smoothstep(1.0, 0.82, uv.y) * 0.25 + 0.75;
  float mask = edgeMask * bottomFade * topFade;

  // Base theme canvas colour (#F5F5F7 in light mode, #000000 in dark mode).
  vec3 lightBase = vec3(0.9608, 0.9608, 0.9686);
  vec3 darkBase = vec3(0.0, 0.0, 0.0);
  vec3 baseCol = mix(lightBase, darkBase, u_dark);

  if (mask <= 0.001) {
    gl_FragColor = vec4(baseCol, 1.0);
    return;
  }

  // Subtle mouse offset near the edges only.
  vec2 mouseShift = (u_mouse - 0.5) * vec2(0.32, 0.22) * edgeMask;

  // Silk-like domain-warped fluid coordinates flowing gently along left & right edges.
  float side = uv.x < 0.5 ? -1.0 : 1.0;
  vec2 flowUv = vec2(distFromCenter * 1.45, uv.y * 1.65) + mouseShift;
  float t = u_time * 0.11;

  vec2 q = vec2(
    fbm(flowUv + vec2(0.0, t * 0.9) + side * 1.3),
    fbm(flowUv + vec2(4.2, -t * 0.7) - side * 0.8)
  );

  vec2 r = vec2(
    fbm(flowUv + 1.85 * q + vec2(1.7, 9.2) + 0.45 * t),
    fbm(flowUv + 1.85 * q + vec2(8.3, 2.8) - 0.38 * t)
  );

  float f = fbm(flowUv + 1.6 * r);
  float ribbon = smoothstep(0.22, 0.85, f);
  float shimmer = smoothstep(0.35, 0.92, length(q));

  // Light palette: pale sky blue (#7BB8FF/#A8D4FF), soft aqua (#85CED1/#BCEBEE), ice silver (#DCE7F6), faint lavender (#D8D6FF).
  vec3 lSky = vec3(0.565, 0.768, 1.000);
  vec3 lAqua = vec3(0.640, 0.875, 0.895);
  vec3 lIce = vec3(0.863, 0.906, 0.965);
  vec3 lLav = vec3(0.847, 0.839, 1.000);

  vec3 lightFluid = mix(lIce, lSky, ribbon);
  lightFluid = mix(lightFluid, lAqua, smoothstep(0.25, 0.85, r.x) * 0.55);
  lightFluid = mix(lightFluid, lLav, smoothstep(0.4, 0.9, r.y) * 0.42);
  // Restrained, airy blend over #F5F5F7
  vec3 lightResult = mix(lightBase, lightFluid, mask * (0.34 + 0.24 * shimmer));

  // Dark palette: restrained low-luminance sapphire, cyan and indigo-lavender over #000000.
  vec3 dBlue = vec3(0.045, 0.215, 0.460);
  vec3 dAqua = vec3(0.045, 0.255, 0.320);
  vec3 dLav = vec3(0.140, 0.115, 0.310);

  vec3 darkFluid = mix(dBlue, dAqua, smoothstep(0.2, 0.85, r.x) * 0.6);
  darkFluid = mix(darkFluid, dLav, smoothstep(0.35, 0.9, r.y) * 0.48);
  vec3 darkResult = mix(darkBase, darkFluid * (0.55 + 0.55 * ribbon), mask * 0.46);

  vec3 col = mix(lightResult, darkResult, u_dark);
  gl_FragColor = vec4(col, 1.0);
}
`;

interface GlResources {
  gl: WebGLRenderingContext;
  program: WebGLProgram;
  buffer: WebGLBuffer;
  vertShader: WebGLShader;
  fragShader: WebGLShader;
  uRes: WebGLUniformLocation | null;
  uTime: WebGLUniformLocation | null;
  uMouse: WebGLUniformLocation | null;
  uDark: WebGLUniformLocation | null;
}

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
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

function createGlResources(canvas: HTMLCanvasElement): GlResources | null {
  let gl: WebGLRenderingContext | null = null;
  try {
    gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
      preserveDrawingBuffer: false,
    });
  } catch {
    return null;
  }
  if (!gl) return null;

  const vertShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (!vertShader || !fragShader) {
    if (vertShader) gl.deleteShader(vertShader);
    if (fragShader) gl.deleteShader(fragShader);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vertShader);
    gl.deleteShader(fragShader);
    return null;
  }

  gl.attachShader(program, vertShader);
  gl.attachShader(program, fragShader);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    gl.deleteShader(vertShader);
    gl.deleteShader(fragShader);
    return null;
  }

  const buffer = gl.createBuffer();
  if (!buffer) {
    gl.deleteProgram(program);
    gl.deleteShader(vertShader);
    gl.deleteShader(fragShader);
    return null;
  }

  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);

  const aPos = gl.getAttribLocation(program, 'a_pos');
  if (aPos < 0) {
    gl.deleteBuffer(buffer);
    gl.deleteProgram(program);
    gl.deleteShader(vertShader);
    gl.deleteShader(fragShader);
    return null;
  }
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  return {
    gl,
    program,
    buffer,
    vertShader,
    fragShader,
    uRes: gl.getUniformLocation(program, 'u_res'),
    uTime: gl.getUniformLocation(program, 'u_time'),
    uMouse: gl.getUniformLocation(program, 'u_mouse'),
    uDark: gl.getUniformLocation(program, 'u_dark'),
  };
}

function disposeGlResources(res: GlResources | null): void {
  if (!res) return;
  const { gl, buffer, program, vertShader, fragShader } = res;
  try {
    if (!gl.isContextLost()) {
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vertShader);
      gl.deleteShader(fragShader);
    }
  } catch {
    // Ignore context teardown errors.
  }
}

function isDarkThemeActive(): boolean {
  const root = document.documentElement;
  if (root.dataset.currentTheme === 'dark') return true;
  if (root.dataset.currentTheme === 'light') return false;
  if (root.dataset.theme === 'dark') return true;
  if (root.dataset.theme === 'light') return false;
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
}

export function mountWebGLEdgeHero(root: HTMLElement): () => void {
  const canvas = root.querySelector<HTMLCanvasElement>('[data-webgl-canvas]');
  if (!canvas) return () => {};

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointerQuery = window.matchMedia('(pointer: fine)');

  let resources: GlResources | null = null;
  let rafId = 0;
  let destroyed = false;
  let inViewport = true;
  let contextLost = false;

  let startTimestamp = performance.now();
  let lastElapsed = STATIC_TIME_SECONDS;
  let mouseX = 0.5;
  let mouseY = 0.5;
  let targetMouseX = 0.5;
  let targetMouseY = 0.5;

  const setFallback = () => {
    root.dataset.webgl = 'fallback';
  };

  const setReady = () => {
    root.dataset.webgl = 'ready';
  };

  const syncSize = (): boolean => {
    const rect = root.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
    const width = Math.max(1, Math.round(rect.width * dpr));
    const height = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    return rect.width > 0 && rect.height > 0;
  };

  const drawFrame = (timeSeconds: number) => {
    if (destroyed || contextLost || !resources) return;
    if (!syncSize()) return;
    const { gl, program, uRes, uTime, uMouse, uDark } = resources;
    if (gl.isContextLost()) return;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.useProgram(program);
    if (uRes) gl.uniform2f(uRes, canvas.width, canvas.height);
    if (uTime) gl.uniform1f(uTime, timeSeconds);
    if (uMouse) gl.uniform2f(uMouse, mouseX, mouseY);
    if (uDark) gl.uniform1f(uDark, isDarkThemeActive() ? 1.0 : 0.0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const stopLoop = () => {
    if (rafId !== 0) {
      window.cancelAnimationFrame(rafId);
      rafId = 0;
    }
  };

  const isMotionReduced = () =>
    reducedMotionQuery.matches || document.documentElement.dataset.motion === 'reduce';

  const shouldAnimate = () =>
    !destroyed &&
    !contextLost &&
    resources !== null &&
    inViewport &&
    !document.hidden &&
    !isMotionReduced();

  const tick = (now: number) => {
    rafId = 0;
    if (!shouldAnimate()) return;
    mouseX += (targetMouseX - mouseX) * 0.045;
    mouseY += (targetMouseY - mouseY) * 0.045;
    lastElapsed = STATIC_TIME_SECONDS + (now - startTimestamp) * 0.001;
    drawFrame(lastElapsed);
    rafId = window.requestAnimationFrame(tick);
  };

  const syncPlayback = (redrawSingleFrame = false) => {
    if (destroyed || contextLost || !resources) return;
    if (shouldAnimate()) {
      if (rafId === 0) {
        startTimestamp = performance.now() - (lastElapsed - STATIC_TIME_SECONDS) * 1000;
        rafId = window.requestAnimationFrame(tick);
      }
    } else {
      stopLoop();
      if (redrawSingleFrame) {
        drawFrame(isMotionReduced() ? STATIC_TIME_SECONDS : lastElapsed);
      }
    }
  };

  // Initialize WebGL1 resources
  resources = createGlResources(canvas);
  if (!resources) {
    setFallback();
    return () => {};
  }

  setReady();
  drawFrame(STATIC_TIME_SECONDS);

  // ---------- Observers & Listeners ----------
  const intersectionObserver =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries) => {
            for (const entry of entries) {
              inViewport = entry.isIntersecting;
            }
            syncPlayback(inViewport);
          },
          { threshold: 0.01 },
        )
      : null;
  intersectionObserver?.observe(root);

  const resizeObserver =
    'ResizeObserver' in window
      ? new ResizeObserver(() => {
          if (!resources || contextLost) return;
          drawFrame(reducedMotionQuery.matches ? STATIC_TIME_SECONDS : lastElapsed);
        })
      : null;
  resizeObserver?.observe(root);

  const themeObserver = new MutationObserver(() => {
    drawFrame(reducedMotionQuery.matches ? STATIC_TIME_SECONDS : lastElapsed);
  });
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme', 'data-current-theme'],
  });

  const onThemeEvent = () => {
    drawFrame(reducedMotionQuery.matches ? STATIC_TIME_SECONDS : lastElapsed);
  };

  const onVisibilityChange = () => {
    syncPlayback(!document.hidden);
  };

  const onReducedMotionChange = () => {
    if (reducedMotionQuery.matches) {
      mouseX = 0.5;
      mouseY = 0.5;
      targetMouseX = 0.5;
      targetMouseY = 0.5;
    }
    syncPlayback(true);
  };

  const heroSection = root.closest('section') ?? root;
  const onPointerMove = (event: PointerEvent) => {
    if (!finePointerQuery.matches || reducedMotionQuery.matches) return;
    const rect = heroSection.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = (event.clientX - rect.left) / rect.width;
    const ny = 1.0 - (event.clientY - rect.top) / rect.height;
    targetMouseX = Math.min(1, Math.max(0, nx));
    targetMouseY = Math.min(1, Math.max(0, ny));
  };

  const onPointerLeave = () => {
    targetMouseX = 0.5;
    targetMouseY = 0.5;
  };

  const onContextLost = (event: Event) => {
    event.preventDefault();
    contextLost = true;
    stopLoop();
    setFallback();
  };

  const onContextRestored = () => {
    if (destroyed) return;
    disposeGlResources(resources);
    resources = createGlResources(canvas);
    if (!resources) {
      contextLost = true;
      setFallback();
      return;
    }
    contextLost = false;
    setReady();
    drawFrame(reducedMotionQuery.matches ? STATIC_TIME_SECONDS : lastElapsed);
    syncPlayback(false);
  };

  document.addEventListener('pm:theme-change', onThemeEvent);
  document.addEventListener('pm:appearance-change', onReducedMotionChange);
  document.addEventListener('visibilitychange', onVisibilityChange);
  reducedMotionQuery.addEventListener('change', onReducedMotionChange);
  heroSection.addEventListener('pointermove', onPointerMove, { passive: true });
  heroSection.addEventListener('pointerleave', onPointerLeave, { passive: true });
  canvas.addEventListener('webglcontextlost', onContextLost);
  canvas.addEventListener('webglcontextrestored', onContextRestored);

  syncPlayback(true);

  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    stopLoop();
    intersectionObserver?.disconnect();
    resizeObserver?.disconnect();
    themeObserver.disconnect();
    document.removeEventListener('pm:theme-change', onThemeEvent);
    document.removeEventListener('pm:appearance-change', onReducedMotionChange);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    reducedMotionQuery.removeEventListener('change', onReducedMotionChange);
    heroSection.removeEventListener('pointermove', onPointerMove);
    heroSection.removeEventListener('pointerleave', onPointerLeave);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    canvas.removeEventListener('webglcontextrestored', onContextRestored);
    disposeGlResources(resources);
    resources = null;
  };

  window.addEventListener('pagehide', destroy, { once: true });
  return destroy;
}

export function initWebGLEdgeHeroes(): void {
  document.querySelectorAll<HTMLElement>('[data-webgl-edge-hero]').forEach((root) => {
    if (root.dataset.webglMounted === 'true') return;
    root.dataset.webglMounted = 'true';
    mountWebGLEdgeHero(root);
  });
}
