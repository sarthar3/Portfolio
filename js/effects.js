/**
 * effects.js — Custom Cursor + Sage & Sand Ambient & Interactive Water Ripple
 * Tharun R Portfolio
 */

(function () {
  'use strict';

  /* =====================================================
     1.  CUSTOM CURSOR
  ===================================================== */
  const cursor = document.getElementById('custom-cursor');
  const cursorDot = document.getElementById('cursor-dot');
  if (!cursor || !cursorDot) return;

  let mouseX = window.innerWidth / 2;
  let mouseY = window.innerHeight / 2;
  let cursorX = mouseX;
  let cursorY = mouseY;
  let dotX = mouseX;
  let dotY = mouseY;
  let isVisible = false;

  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    if (!isVisible) {
      cursor.style.opacity = '1';
      cursorDot.style.opacity = '1';
      isVisible = true;
    }
  });

  document.addEventListener('mouseleave', () => {
    cursor.style.opacity = '0';
    cursorDot.style.opacity = '0';
    isVisible = false;
  });

  // Magnetic / scale effects on interactive elements
  const interactiveEls = document.querySelectorAll(
    'a, button, .top-nav-link, .filter-btn, .project-card, .skill-cat, .highlight-card, .cert-card, .achieve-card, .timeline-card, .video-card, .deployed-item, [role="button"]'
  );

  interactiveEls.forEach((el) => {
    el.addEventListener('mouseenter', () => {
      cursor.classList.add('cursor-hover');
    });
    el.addEventListener('mouseleave', () => {
      cursor.classList.remove('cursor-hover');
    });
    el.addEventListener('mousedown', () => cursor.classList.add('cursor-click'));
    el.addEventListener('mouseup', () => cursor.classList.remove('cursor-click'));
  });

  // Smooth animation loop
  function animateCursor() {
    cursorX += (mouseX - cursorX) * 0.14;
    cursorY += (mouseY - cursorY) * 0.14;
    cursor.style.transform = `translate(${cursorX - 18}px, ${cursorY - 18}px)`;

    dotX += (mouseX - dotX) * 0.8;
    dotY += (mouseY - dotY) * 0.8;
    cursorDot.style.transform = `translate(${dotX - 3.5}px, ${dotY - 3.5}px)`;

    requestAnimationFrame(animateCursor);
  }
  animateCursor();

  /* =====================================================
     2.  SAGE & SAND WATER RIPPLE EFFECT (WebGL Canvas)
  ===================================================== */
  const canvas = document.getElementById('ripple-canvas');
  if (!canvas) return;

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');

  if (!gl) {
    setupCSSRipple();
    return;
  }

  const vsSource = `
    attribute vec2 a_position;
    varying vec2 v_uv;
    void main() {
      v_uv = (a_position + 1.0) * 0.5;
      gl_Position = vec4(a_position, 0.0, 1.0);
    }
  `;

  // Fragment shader — continuous ambient organic ripples + interactive ripples + Sage & Sand grading
  const fsSource = `
    precision highp float;
    varying vec2 v_uv;
    uniform float u_time;
    uniform float u_dark;
    uniform vec2 u_resolution;
    uniform vec2 u_ripples[16];
    uniform float u_rippleTimes[16];
    uniform int u_rippleCount;
    uniform sampler2D u_texture;

    void main() {
      vec2 uv = v_uv;

      // Big continuous ambient water wave animation
      float aspect = u_resolution.x / max(u_resolution.y, 1.0);
      vec2 p = vec2((uv.x - 0.5) * aspect, uv.y - 0.5);

      float wave1 = sin(length(p - vec2(-0.35, 0.25)) * 12.0 - u_time * 1.15);
      float wave2 = cos(length(p - vec2(0.38, -0.22)) * 10.0 - u_time * 0.90);
      float wave3 = sin((p.x * 5.0 + p.y * 4.0) + u_time * 0.65);

      vec2 ambientDisp = vec2(
        (wave1 + wave3 * 0.6) * 0.012,
        (wave2 - wave3 * 0.6) * 0.012
      );

      vec2 displacement = ambientDisp;
      float rippleHighlight = (wave1 * 0.5 + wave2 * 0.5) * 0.035;

      // Interactive pointer/click ripples
      for (int i = 0; i < 16; i++) {
        if (i >= u_rippleCount) break;
        float t = u_time - u_rippleTimes[i];
        if (t < 0.0 || t > 3.2) continue;
        vec2 center = u_ripples[i];
        float dist = length(uv - center);
        float speed = 0.55;
        float waveRadius = t * speed;
        float thickness = 0.095;
        float diff = dist - waveRadius;
        float wave = exp(-diff * diff / (thickness * thickness));
        float decay = exp(-t * 1.45);
        vec2 dir = (uv - center) / max(dist, 0.001);
        displacement += dir * wave * decay * 0.032;
        rippleHighlight += wave * decay * 0.16;
      }

      vec2 distortedUV = clamp(uv + displacement, 0.0, 1.0);
      vec4 texColor = texture2D(u_texture, distortedUV);

      // Preserve texture detail/bubbles while grading into Sage & Sand palette
      float lum = dot(texColor.rgb, vec3(0.299, 0.587, 0.114));
      float detail = (texColor.b - texColor.r) * 0.5 + (1.0 - lum) * 1.35;

      vec3 sand = vec3(0.957, 0.945, 0.918);      // #F4F1EA
      vec3 oat  = vec3(0.851, 0.796, 0.702);      // #D9CBB3
      vec3 sage = vec3(0.369, 0.478, 0.357);      // #5E7A5B
      vec3 moss = vec3(0.184, 0.227, 0.184);      // #2F3A2F

      // Organic sweeping gradient across viewport
      float swirl = 0.5 + 0.5 * sin(p.x * 2.2 + p.y * 1.8 + u_time * 0.25);
      vec3 lightBase = mix(sand, oat, clamp(detail * 0.55 + swirl * 0.32, 0.0, 0.85));
      lightBase = mix(lightBase, sage, clamp(detail * 0.42 + rippleHighlight, 0.0, 0.48));
      lightBase += vec3(0.08, 0.10, 0.07) * clamp(rippleHighlight, -0.1, 0.22);

      // Deep Moss dark mode palette
      vec3 darkBase = mix(vec3(0.078, 0.106, 0.078), moss, clamp(detail * 0.65 + swirl * 0.35, 0.0, 0.9));
      darkBase = mix(darkBase, sage, clamp(detail * 0.35 + rippleHighlight * 0.9, 0.0, 0.45));

      vec3 finalColor = mix(lightBase, darkBase, u_dark);
      gl_FragColor = vec4(finalColor, 1.0);
    }
  `;

  function compileShader(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.warn('Shader compile error:', gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  const vs = compileShader(gl.VERTEX_SHADER, vsSource);
  const fs = compileShader(gl.FRAGMENT_SHADER, fsSource);
  if (!vs || !fs) { setupCSSRipple(); return; }

  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    console.warn('Program link error:', gl.getProgramInfoLog(program));
    setupCSSRipple();
    return;
  }
  gl.useProgram(program);

  const quadBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
    -1, -1,  1, -1,  -1,  1,
    -1,  1,  1, -1,   1,  1,
  ]), gl.STATIC_DRAW);

  const aPosLoc = gl.getAttribLocation(program, 'a_position');
  gl.enableVertexAttribArray(aPosLoc);
  gl.vertexAttribPointer(aPosLoc, 2, gl.FLOAT, false, 0, 0);

  const uTime = gl.getUniformLocation(program, 'u_time');
  const uDark = gl.getUniformLocation(program, 'u_dark');
  const uRes = gl.getUniformLocation(program, 'u_resolution');
  const uRipples = gl.getUniformLocation(program, 'u_ripples');
  const uRippleTimes = gl.getUniformLocation(program, 'u_rippleTimes');
  const uRippleCount = gl.getUniformLocation(program, 'u_rippleCount');
  const uTexture = gl.getUniformLocation(program, 'u_texture');

  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE,
    new Uint8Array([244, 241, 234, 255]));

  const bgImg = new Image();
  bgImg.crossOrigin = 'anonymous';
  bgImg.src = canvas.dataset.bg || '';
  bgImg.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bgImg);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  };
  bgImg.onerror = () => {
    const fallbackCanvas = document.createElement('canvas');
    fallbackCanvas.width = 2;
    fallbackCanvas.height = 2;
    const fctx = fallbackCanvas.getContext('2d');
    const grd = fctx.createLinearGradient(0, 0, 2, 2);
    grd.addColorStop(0, '#F4F1EA');
    grd.addColorStop(1, '#D9CBB3');
    fctx.fillStyle = grd;
    fctx.fillRect(0, 0, 2, 2);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fallbackCanvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  };

  const MAX_RIPPLES = 16;
  const ripplePositions = new Float32Array(MAX_RIPPLES * 2);
  const rippleTimes = new Float32Array(MAX_RIPPLES);
  let rippleCount = 0;
  let rippleHead = 0;
  const startTime = performance.now();

  function addRipple(x, y) {
    const nx = x / window.innerWidth;
    const ny = 1.0 - y / window.innerHeight;
    const idx = rippleHead % MAX_RIPPLES;
    ripplePositions[idx * 2] = nx;
    ripplePositions[idx * 2 + 1] = ny;
    rippleTimes[idx] = (performance.now() - startTime) / 1000;
    rippleHead++;
    rippleCount = Math.min(rippleCount + 1, MAX_RIPPLES);
  }

  // Trigger periodic gentle ambient ripples + pointer/click ripples
  setInterval(() => {
    addRipple(
      window.innerWidth * (0.2 + Math.random() * 0.6),
      window.innerHeight * (0.2 + Math.random() * 0.6)
    );
  }, 2400);

  let lastMoveTime = 0;
  document.addEventListener('mousemove', (e) => {
    const now = Date.now();
    if (now - lastMoveTime > 75) {
      lastMoveTime = now;
      addRipple(e.clientX, e.clientY);
    }
  });
  document.addEventListener('click', (e) => {
    addRipple(e.clientX, e.clientY);
    setTimeout(() => addRipple(e.clientX + 2, e.clientY + 2), 60);
    setTimeout(() => addRipple(e.clientX - 2, e.clientY - 2), 120);
  });

  function renderFrame() {
    const elapsed = (performance.now() - startTime) / 1000;
    const isDark = document.documentElement.classList.contains('dark-mode') ? 1.0 : 0.0;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.uniform1f(uTime, elapsed);
    gl.uniform1f(uDark, isDark);
    gl.uniform2f(uRes, canvas.width, canvas.height);

    const flatPos = new Float32Array(MAX_RIPPLES * 2);
    const flatTimes = new Float32Array(MAX_RIPPLES);
    const count = Math.min(rippleCount, MAX_RIPPLES);
    for (let i = 0; i < MAX_RIPPLES; i++) {
      flatPos[i * 2] = ripplePositions[i * 2];
      flatPos[i * 2 + 1] = ripplePositions[i * 2 + 1];
      flatTimes[i] = rippleTimes[i];
    }

    gl.uniform2fv(uRipples, flatPos);
    gl.uniform1fv(uRippleTimes, flatTimes);
    gl.uniform1i(uRippleCount, count);

    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.uniform1i(uTexture, 0);

    gl.drawArrays(gl.TRIANGLES, 0, 6);
    requestAnimationFrame(renderFrame);
  }
  renderFrame();

  window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    gl.viewport(0, 0, canvas.width, canvas.height);
  });

  function setupCSSRipple() {
    document.addEventListener('click', (e) => {
      const ripple = document.createElement('div');
      ripple.className = 'css-ripple';
      ripple.style.left = e.clientX + 'px';
      ripple.style.top = e.clientY + 'px';
      document.body.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove());
    });
  }
})();
