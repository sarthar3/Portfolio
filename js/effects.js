/**
 * effects.js — Custom Cursor + Water Ripple Effect
 * Tharun R Portfolio — Inspired by ShortLQ Dashboard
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
    'a, button, .nav-item, .project-card, .skill-cat, .highlight-card, [role="button"]'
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
    // Outer ring — smooth follow (lerp)
    cursorX += (mouseX - cursorX) * 0.12;
    cursorY += (mouseY - cursorY) * 0.12;
    cursor.style.transform = `translate(${cursorX - 20}px, ${cursorY - 20}px)`;

    // Inner dot — instant follow
    dotX += (mouseX - dotX) * 0.8;
    dotY += (mouseY - dotY) * 0.8;
    cursorDot.style.transform = `translate(${dotX - 4}px, ${dotY - 4}px)`;

    requestAnimationFrame(animateCursor);
  }
  animateCursor();

  /* =====================================================
     2.  WATER RIPPLE EFFECT (WebGL Canvas)
  ===================================================== */
  const canvas = document.getElementById('ripple-canvas');
  if (!canvas) return;

  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');

  if (!gl) {
    // Fallback — CSS ripple only
    setupCSSRipple();
    return;
  }

  // Vertex shader
  const vsSource = `
    attribute vec2 a_position;
    varying vec2 v_uv;
    void main() {
      v_uv = (a_position + 1.0) * 0.5;
      gl_Position = vec4(a_position, 0.0, 1.0);
    }
  `;

  // Fragment shader — displacement ripple
  const fsSource = `
    precision highp float;
    varying vec2 v_uv;
    uniform float u_time;
    uniform vec2 u_resolution;
    uniform vec2 u_ripples[16];
    uniform float u_rippleTimes[16];
    uniform int u_rippleCount;
    uniform sampler2D u_texture;

    float rippleWave(vec2 uv, vec2 center, float t) {
      float dist = length(uv - center);
      float speed = 0.6;
      float waveRadius = t * speed;
      float thickness = 0.12;
      float diff = abs(dist - waveRadius);
      float wave = smoothstep(thickness, 0.0, diff);
      float decay = exp(-t * 1.8);
      float fade = smoothstep(0.0, 0.05, dist);
      return wave * decay * fade;
    }

    void main() {
      vec2 uv = v_uv;
      vec2 displacement = vec2(0.0);

      for (int i = 0; i < 16; i++) {
        if (i >= u_rippleCount) break;
        float t = u_time - u_rippleTimes[i];
        if (t < 0.0 || t > 3.0) continue;
        vec2 center = u_ripples[i];
        float dist = length(uv - center);
        float speed = 0.6;
        float waveRadius = t * speed;
        float thickness = 0.1;
        float diff = dist - waveRadius;
        float wave = exp(-diff * diff / (thickness * thickness));
        float decay = exp(-t * 1.8);
        vec2 dir = (uv - center) / max(dist, 0.001);
        displacement += dir * wave * decay * 0.018;
      }

      vec2 distortedUV = uv + displacement;
      distortedUV = clamp(distortedUV, 0.0, 1.0);

      vec4 texColor = texture2D(u_texture, distortedUV);
      gl_FragColor = texColor;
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

  // Full-screen quad
  const quadBuffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, quadBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
    -1, -1,  1, -1,  -1,  1,
    -1,  1,  1, -1,   1,  1,
  ]), gl.STATIC_DRAW);

  const aPosLoc = gl.getAttribLocation(program, 'a_position');
  gl.enableVertexAttribArray(aPosLoc);
  gl.vertexAttribPointer(aPosLoc, 2, gl.FLOAT, false, 0, 0);

  // Uniforms
  const uTime = gl.getUniformLocation(program, 'u_time');
  const uRes = gl.getUniformLocation(program, 'u_resolution');
  const uRipples = gl.getUniformLocation(program, 'u_ripples');
  const uRippleTimes = gl.getUniformLocation(program, 'u_rippleTimes');
  const uRippleCount = gl.getUniformLocation(program, 'u_rippleCount');
  const uTexture = gl.getUniformLocation(program, 'u_texture');

  // Texture from background image
  const texture = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, texture);
  // Placeholder pixel while image loads (near-white for light mode)
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE,
    new Uint8Array([243, 246, 253, 255]));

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
    // Fill with gradient fallback if image fails
    const fallbackCanvas = document.createElement('canvas');
    fallbackCanvas.width = 2;
    fallbackCanvas.height = 2;
    const fctx = fallbackCanvas.getContext('2d');
    const grd = fctx.createLinearGradient(0, 0, 2, 2);
    grd.addColorStop(0, '#f3f6fd');
    grd.addColorStop(1, '#e8eeff');
    fctx.fillStyle = grd;
    fctx.fillRect(0, 0, 2, 2);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, fallbackCanvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  };

  // Ripple state
  const MAX_RIPPLES = 16;
  const ripplePositions = new Float32Array(MAX_RIPPLES * 2);
  const rippleTimes = new Float32Array(MAX_RIPPLES);
  let rippleCount = 0;
  let rippleHead = 0;
  let startTime = performance.now();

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

  // Trigger on click and on mouse move (throttled)
  let lastMoveTime = 0;
  document.addEventListener('mousemove', (e) => {
    const now = Date.now();
    if (now - lastMoveTime > 80) {
      lastMoveTime = now;
      addRipple(e.clientX, e.clientY);
    }
  });
  document.addEventListener('click', (e) => {
    // Burst of ripples on click
    addRipple(e.clientX, e.clientY);
    setTimeout(() => addRipple(e.clientX + 2, e.clientY + 2), 60);
    setTimeout(() => addRipple(e.clientX - 2, e.clientY - 2), 120);
  });

  function renderFrame() {
    const elapsed = (performance.now() - startTime) / 1000;

    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT);

    gl.uniform1f(uTime, elapsed);
    gl.uniform2f(uRes, canvas.width, canvas.height);

    // Build flat arrays for uniforms (only active ripples)
    const flatPos = new Float32Array(MAX_RIPPLES * 2);
    const flatTimes = new Float32Array(MAX_RIPPLES);
    const count = Math.min(rippleCount, MAX_RIPPLES);
    for (let i = 0; i < MAX_RIPPLES; i++) {
      const idx = i % MAX_RIPPLES;
      flatPos[i * 2] = ripplePositions[idx * 2];
      flatPos[i * 2 + 1] = ripplePositions[idx * 2 + 1];
      flatTimes[i] = rippleTimes[idx];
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

  // Handle resize
  window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    gl.viewport(0, 0, canvas.width, canvas.height);
  });

  /* =====================================================
     3.  CSS RIPPLE FALLBACK (no WebGL)
  ===================================================== */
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
