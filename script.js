(() => {
  const canvas = document.getElementById("scroll-canvas");
  const viewport = document.querySelector(".sticky-viewport");
  const track = document.querySelector(".scroll-track");
  const framePaths = window.SCROLL_FRAMES || [];

  if (!canvas || !viewport || !track || framePaths.length === 0) return;

  const ctx = canvas.getContext("2d", { alpha: false });
  if (!ctx) return;

  const TOTAL_FRAMES = framePaths.length;
  const SMOOTHING_SPEED = 12;
  const INITIAL_BURST = Math.min(8, TOTAL_FRAMES);
  const MAX_CONCURRENCY = 6;

  const images = new Array(TOTAL_FRAMES);
  const states = new Uint8Array(TOTAL_FRAMES); // 0 = idle, 1 = loading, 2 = loaded, 3 = error
  let targetFrame = 0;
  let currentFrame = 0;
  let lastDrawnIndex = -1;
  let lastTimestamp = performance.now();
  let activeLoads = 0;
  let nextQueueIndex = INITIAL_BURST;
  let resizeTimer = 0;

  function getPxPerFrame() {
    return Math.max(18, Math.min(42, Math.round(window.innerHeight * 0.04)));
  }

  function updateTrackHeight() {
    // End at the copyright footer instead of leaving excess blank scrolling.
    // The full original frame sequence still maps from page start to page end.
    const content = track.querySelector(".scroll-content");
    const contentHeight = content ? Math.ceil(content.getBoundingClientRect().height) : window.innerHeight;
    track.style.minHeight = `${Math.max(window.innerHeight, contentHeight)}px`;
  }

  function resizeCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.round(viewport.clientWidth * dpr));
    const height = Math.max(1, Math.round(viewport.clientHeight * dpr));

    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      return true;
    }
    return false;
  }

  function getScrollProgress() {
    const maxScroll = track.offsetHeight - window.innerHeight;
    if (maxScroll <= 0) return 0;
    return Math.min(1, Math.max(0, window.scrollY / maxScroll));
  }

  function updateTarget() {
    targetFrame = getScrollProgress() * (TOTAL_FRAMES - 1);
  }

  function isLoaded(index) {
    const img = images[index];
    return states[index] === 2 && img && img.complete && img.naturalWidth > 0;
  }

  function findNearestLoaded(index) {
    if (isLoaded(index)) return index;
    for (let offset = 1; offset < TOTAL_FRAMES; offset++) {
      const forward = index + offset;
      if (forward < TOTAL_FRAMES && isLoaded(forward)) return forward;
      const backward = index - offset;
      if (backward >= 0 && isLoaded(backward)) return backward;
    }
    return -1;
  }

  function drawFrame(index, forceRedraw = false) {
    const readyIndex = findNearestLoaded(index);
    if (readyIndex === -1) return false;
    if (!forceRedraw && readyIndex === lastDrawnIndex) return true;

    const img = images[readyIndex];
    const cw = canvas.width;
    const ch = canvas.height;
    const iw = img.naturalWidth;
    const ih = img.naturalHeight;

    const isNarrowScreen = window.matchMedia("(max-width: 600px), (orientation: portrait) and (max-width: 900px)").matches;
    const scale = isNarrowScreen
      ? Math.max(cw / iw, ch / ih)
      : Math.min(cw / iw, ch / ih);
    const drawWidth = Math.round(iw * scale);
    const drawHeight = Math.round(ih * scale);
    // The source sequence places the subject slightly left of center.
    const focusX = isNarrowScreen ? 0.42 : 0.5;
    const offsetX = Math.round((cw - drawWidth) * focusX);
    const offsetY = Math.round((ch - drawHeight) / 2);

    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, offsetX, offsetY, drawWidth, drawHeight);
    lastDrawnIndex = readyIndex;
    return readyIndex === index;
  }

  function loadFrame(index) {
    if (index < 0 || index >= TOTAL_FRAMES || states[index] !== 0) return;

    states[index] = 1;
    activeLoads++;

    const img = new Image();
    img.decoding = "async";

    const finalize = (success) => {
      states[index] = success ? 2 : 3;
      activeLoads--;

      if (success) {
        const desired = Math.min(TOTAL_FRAMES - 1, Math.max(0, Math.round(currentFrame)));
        if (lastDrawnIndex === -1 || index === desired) {
          drawFrame(desired, true);
        }
      }

      pumpQueue();
    };

    img.addEventListener("load", () => finalize(true), { once: true });
    img.addEventListener("error", () => finalize(false), { once: true });
    img.src = framePaths[index];
    images[index] = img;
  }

  function pickNextIndex() {
    const desired = Math.min(TOTAL_FRAMES - 1, Math.max(0, Math.round(targetFrame)));
    for (let offset = 0; offset <= 4; offset++) {
      const f = desired + offset;
      if (f < TOTAL_FRAMES && states[f] === 0) return f;
      const b = desired - offset;
      if (b >= 0 && states[b] === 0) return b;
    }

    while (nextQueueIndex < TOTAL_FRAMES) {
      const candidate = nextQueueIndex++;
      if (states[candidate] === 0) return candidate;
    }

    return -1;
  }

  function pumpQueue() {
    while (activeLoads < MAX_CONCURRENCY) {
      const next = pickNextIndex();
      if (next === -1) break;
      loadFrame(next);
    }
  }

  function startProgressiveLoad() {
    for (let i = 0; i < INITIAL_BURST; i++) {
      loadFrame(i);
    }
    pumpQueue();
  }

  function handleResize() {
    updateTrackHeight();
    updateTarget();
    const resized = resizeCanvas();
    if (resized) {
      const idx = Math.min(TOTAL_FRAMES - 1, Math.max(0, Math.round(currentFrame)));
      drawFrame(idx, true);
    }
  }

  function tick(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
    lastTimestamp = now;

    const alpha = 1 - Math.exp(-SMOOTHING_SPEED * dt);
    currentFrame += (targetFrame - currentFrame) * alpha;

    const idx = Math.min(TOTAL_FRAMES - 1, Math.max(0, Math.round(currentFrame)));
    if (idx !== lastDrawnIndex) {
      drawFrame(idx);
    }

    requestAnimationFrame(tick);
  }

  updateTrackHeight();
  resizeCanvas();
  updateTarget();
  currentFrame = targetFrame;
  startProgressiveLoad();

  window.addEventListener("scroll", () => {
    updateTarget();
    pumpQueue();
  }, { passive: true });

  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    handleResize();
    resizeTimer = setTimeout(handleResize, 120);
  }, { passive: true });

  window.addEventListener("orientationchange", () => {
    setTimeout(handleResize, 150);
  }, { passive: true });

  requestAnimationFrame(tick);
})();
