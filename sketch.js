const bgController =
  window.bgController ||
  (window.bgController = {
    instance: null,
    active: true,
    setActive(nextActive) {
      this.active = Boolean(nextActive);
      const layer = document.getElementById("bg-layer");
      if (!this.instance) return;

      if (this.active) {
        if (layer) layer.style.display = "block";
        this.instance.loop();
      } else {
        if (layer) layer.style.display = "none";
        this.instance.noLoop();
      }
    },
  });

// --- 1. POZADÍ (WEBGL: hvězdy + zeměkoule + letadlo + 3 ptáci, jen v MENU) ---
const bgSketch = (p) => {
  const EARTH_TEXTURE_URL =
    "https://cdn.jsdelivr.net/npm/three-globe/example/img/earth-blue-marble.jpg";

  let worldTex = null;
  let globeAngle = 0;
  let stars2D = null;
  let overlay2D = null;

  const STAR_COUNT = 220;
  let stars = [];

  const birds = [
    { xOffset: 0.08, yRatio: 0.24, speed: 1.15, phase: 0.0 },
    { xOffset: 0.2, yRatio: 0.31, speed: 0.98, phase: 1.7 },
    { xOffset: 0.31, yRatio: 0.2, speed: 1.32, phase: 3.4 },
  ];

  const airplane = { x: -140, yRatio: 0.36, speed: 2.5 };

  function generateStars(w, h) {
    stars = [];
    const minDim = Math.min(w, h);
    const minSpacing = Math.max(10, minDim * 0.014);
    const maxAttempts = STAR_COUNT * 25;
    let attempts = 0;

    while (stars.length < STAR_COUNT && attempts < maxAttempts) {
      attempts++;
      const x = p.random(w);
      const y = p.random(h);

      const localSpacing =
        p.random() < 0.18 ? minSpacing * 0.45 : minSpacing * p.random(0.9, 2.4);
      let tooClose = false;
      for (let i = 0; i < stars.length; i++) {
        const dx = stars[i].x - x;
        const dy = stars[i].y - y;
        if (dx * dx + dy * dy < localSpacing * localSpacing) {
          tooClose = true;
          break;
        }
      }
      if (tooClose) continue;

      const sizeRoll = p.random();
      let size;
      if (sizeRoll < 0.65) {
        size = p.random(1.0, 2.2);
      } else if (sizeRoll < 0.92) {
        size = p.random(2.4, 4.2);
      } else {
        size = p.random(4.5, 6.8);
      }

      stars.push({
        x,
        y,
        size,
        alpha: p.random(110, 255),
        hasGlow: size >= 3.8,
        phase: p.random(p.TWO_PI),
        twinkleSpeed: p.random(0.0012, 0.0032),
      });
    }
  }

  function renderStarfield() {
    if (!stars2D) return;
    const g = stars2D;
    g.clear();
    g.background(6, 12, 24);
    g.noStroke();

    for (const s of stars) {
      if (s.hasGlow) {
        g.fill(185, 215, 255, s.alpha * 0.22);
        g.circle(s.x, s.y, s.size * 3.1);
      }
      g.fill(235, 244, 255, s.alpha);
      g.circle(s.x, s.y, s.size);
    }
  }

  function rebuildBuffers() {
    stars2D = p.createGraphics(p.width, p.height);
    stars2D.pixelDensity(1);
    generateStars(p.width, p.height);
    renderStarfield();

    overlay2D = p.createGraphics(p.width, p.height);
    overlay2D.pixelDensity(1);
  }

  function clearDepthBuffer() {
    if (typeof p.clearDepth === "function") {
      p.clearDepth();
    } else if (p.drawingContext && p.drawingContext.DEPTH_BUFFER_BIT !== undefined) {
      p.drawingContext.clear(p.drawingContext.DEPTH_BUFFER_BIT);
    }
  }

  p.setup = () => {
    const layer = document.getElementById("bg-layer");
    if (!layer) return;

    const c = p.createCanvas(p.windowWidth, p.windowHeight, p.WEBGL);
    c.parent("bg-layer");
    p.pixelDensity(1);
    p.noStroke();

    rebuildBuffers();

    p.loadImage(
      EARTH_TEXTURE_URL,
      (img) => {
        worldTex = img;
      },
      () => {
        worldTex = null;
      }
    );
  };

  p.windowResized = () => {
    if (!overlay2D) return;
    p.resizeCanvas(p.windowWidth, p.windowHeight);
    rebuildBuffers();
  };

  p.draw = () => {
    if (!bgController.active || !overlay2D || !stars2D) return;

    p.background(6, 12, 24);
    const t = p.millis() * 0.001;

    p.push();
    clearDepthBuffer();
    p.resetMatrix();
    p.translate(-p.width / 2, -p.height / 2);
    p.noLights();
    p.image(stars2D, 0, 0);
    p.noStroke();
    for (let i = 0; i < stars.length; i += 3) {
      const s = stars[i];
      const pulse = 0.72 + 0.28 * p.sin(t * 1000 * s.twinkleSpeed + s.phase);
      p.fill(235, 244, 255, s.alpha * pulse);
      p.circle(s.x, s.y, s.size);
    }
    p.pop();

    p.push();
    clearDepthBuffer();
    p.ambientLight(175);
    p.directionalLight(255, 250, 240, -0.7, 0.25, -1);

    const globeDiameter = p.min(p.width, p.height) * 0.6;
    p.rotateZ(p.radians(-23.5));
    globeAngle += 0.0032;
    p.rotateY(globeAngle);

    if (worldTex && worldTex.width > 0) {
      p.texture(worldTex);
    } else {
      p.fill(28, 108, 178);
    }
    p.sphere(globeDiameter * 0.5, 96, 64);
    p.pop();

    const g = overlay2D;
    g.clear();

    airplane.x += airplane.speed;
    if (airplane.x > p.width + 160) airplane.x = -160;
    const planeY = p.height * airplane.yRatio + p.sin(t * 1.3) * 10;
    drawAirplane(g, airplane.x, planeY);

    for (const b of birds) {
      const bx = ((t * 58 * b.speed + b.xOffset * p.width) % (p.width + 180)) - 90;
      const by = p.height * b.yRatio + p.sin(t * 3.1 + b.phase) * 14;
      const flap = p.sin(t * 9.5 + b.phase) * 9;
      drawBird(g, bx, by, flap);
    }

    p.push();
    clearDepthBuffer();
    p.resetMatrix();
    p.translate(-p.width / 2, -p.height / 2);
    p.noLights();
    p.image(overlay2D, 0, 0);
    p.pop();
  };

  function drawAirplane(g, x, y) {
    g.push();
    g.translate(x, y);
    g.noStroke();
    g.fill(246, 249, 253);
    g.ellipse(0, 0, 82, 16);
    g.triangle(-10, 0, 14, 0, -22, 28);
    g.triangle(-38, 0, -22, 0, -48, -20);
    g.fill(56, 163, 224);
    g.rect(-18, -3, 38, 5, 2);
    g.pop();
  }

  function drawBird(g, x, y, flap) {
    g.push();
    g.translate(x, y);
    g.stroke(240, 246, 255);
    g.strokeWeight(3.2);
    g.noFill();
    g.beginShape();
    g.vertex(-16, -flap * 0.5);
    g.quadraticVertex(-7, -11 - flap, 0, 0);
    g.quadraticVertex(7, -11 - flap, 16, -flap * 0.5);
    g.endShape();
    g.pop();
  }
};

bgController.instance = new p5(bgSketch);

// --- 1b. HUDBA NA POZADÍ (vlastní MP3 v menu i ve hře) ---
const bgMusic =
  window.bgMusic ||
  (window.bgMusic = {
    audio: null,
    enabled: true,
    volume: 0.35,
    src: "Assets/geoffharvey-woodland-caper-150607.mp3",
    listenersBound: false,
    onStateChange: null,

    ensureAudio() {
      if (this.audio) return this.audio;
      const el = new Audio(this.src);
      el.loop = true;
      el.preload = "auto";
      el.volume = this.enabled ? this.volume : 0;
      this.audio = el;
      return el;
    },

    syncUI() {
      const btn = document.getElementById("bg-music-toggle");
      if (btn) {
        btn.textContent = this.enabled ? "🔊" : "🔇";
        btn.setAttribute("aria-pressed", String(!this.enabled));
        btn.classList.toggle("is-muted", !this.enabled);
      }
      if (typeof this.onStateChange === "function") {
        this.onStateChange(this.enabled);
      }
    },

    async start() {
      if (!this.enabled) {
        this.syncUI();
        return;
      }
      const el = this.ensureAudio();
      el.volume = this.volume;
      try {
        await el.play();
      } catch (err) {
        // Prohlížeč může první play() blokovat do prvního gesta uživatele
      }
      this.syncUI();
    },

    setEnabled(nextEnabled) {
      this.enabled = Boolean(nextEnabled);
      const el = this.ensureAudio();
      if (this.enabled) {
        el.volume = this.volume;
        this.start();
      } else {
        el.volume = 0;
        el.pause();
        this.syncUI();
      }
    },

    toggle() {
      this.setEnabled(!this.enabled);
      return this.enabled;
    },

    bindMenuUnlock() {
      if (this.listenersBound) return;
      this.listenersBound = true;

      const unlock = async () => {
        if (!this.enabled) return;
        const el = this.ensureAudio();
        if (el.paused) {
          await this.start();
        }
        if (!el.paused) {
          document.removeEventListener("pointerdown", unlock);
          document.removeEventListener("keydown", unlock);
          window.removeEventListener("focus", unlock);
        }
      };

      document.addEventListener("pointerdown", unlock, { passive: true });
      document.addEventListener("keydown", unlock, { passive: true });
      window.addEventListener("focus", unlock, { passive: true });
    },
  });

bgMusic.ensureAudio();
bgMusic.bindMenuUnlock();
bgMusic.syncUI();
bgMusic.start();

// --- 2. KVÍZ (2D 800x600) ---
const gameSketch = (p) => {
  let currentScreen = "MENU";
  let currentGameMode = 1;
  let scoreSubmittedForRun = false;
  let countriesData = [];
  let gameCountries = [];
  let roundResults = [];
  let currentIndex = 0;
  let score = 0;
  let options = [];
  let selectedOption = null;
  let isAnswered = false;
  let buttonClickLock = false;
  let flagImages = {};
  let silhouetteCache = {};
  let bgParticles = [];
  let greetingBubbles = [];

  let singleFlagUnfurl = {
    active: false,
    code: null,
    startMs: 0,
    durationMs: 2800,
  };

  let singleCityReveal = {
    active: false,
    item: null,
    startMs: 0,
    durationMs: 3000,
  };

  // Stav pro efekty 3. minihry (pozdravy): neprůhledné bubliny s rozestupy + razítko
  let isSpeakingHello = false;
  let lastAnswerStamp = {
    active: false,
    correct: false,
    startMs: 0,
    angle: -0.18,
  };

  let masterySummary = {
    status: "idle",
    gainedStars: 0,
    savedStars: 0,
    masteryScore: null,
    masteredItems: null,
    totalItems: 150,
  };

  function initGreetingBubbles() {
    const samples = [
      "Hi!",
      "Hola",
      "Bonjour",
      "Ciao",
      "Hej",
      "Olá",
      "Jambo",
      "Ahoj",
    ];
    const lanesX = [75, 295, 515, 725];

    greetingBubbles = samples.map((text, idx) => {
      const col = idx % lanesX.length;
      const row = Math.floor(idx / lanesX.length);
      return {
        text,
        baseX: lanesX[col],
        x: lanesX[col],
        y: 135 + row * 285 + (col % 2) * 55,
        rx: Math.max(32, text.length * 5.8 + 16),
        ry: 22,
        tilt: ((idx % 3) - 1) * 0.05,
        speed: 0.22 + (idx % 2) * 0.06,
        driftPhase: idx * 1.15,
      };
    });
  }

  function findNonOverlappingX(bubble, candidateY) {
    const lanesX = [75, 295, 515, 725];
    let bestX = bubble.baseX;
    let bestDist = -1;

    for (const lx of lanesX) {
      let minDist = Infinity;
      for (const other of greetingBubbles) {
        if (other === bubble) continue;
        const dx = other.x - lx;
        const dy = other.y - candidateY;
        const d = Math.hypot(dx, dy);
        if (d < minDist) minDist = d;
      }
      if (minDist > bestDist) {
        bestDist = minDist;
        bestX = lx;
      }
    }
    return bestX;
  }

  function drawHandDrawnSpeechBubble(ctx, text, cx, cy, rx, ry, tilt) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    ctx.globalAlpha = 1;

    ctx.beginPath();
    ctx.moveTo(-rx, -ry * 0.12);
    ctx.bezierCurveTo(-rx * 0.96, -ry * 1.12, rx * 0.25, -ry * 1.24, rx * 0.86, -ry * 0.56);
    ctx.bezierCurveTo(rx * 1.14, -ry * 0.12, rx * 1.02, ry * 0.62, rx * 0.58, ry * 0.78);
    ctx.lineTo(rx * 0.72, ry * 1.48);
    ctx.lineTo(rx * 0.26, ry * 0.92);
    ctx.bezierCurveTo(-rx * 0.45, ry * 1.06, -rx * 1.04, ry * 0.66, -rx, -ry * 0.12);
    ctx.closePath();

    ctx.fillStyle = "#fcfbf7";
    ctx.fill();

    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#212123";
    ctx.stroke();

    ctx.fillStyle = "#212123";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "700 13px 'Comic Sans MS', 'Trebuchet MS', sans-serif";
    ctx.fillText(text, -rx * 0.04, ry * 0.05);

    ctx.restore();
  }

  function drawGreetingBubbles() {
    const ctx = p.drawingContext;
    const t = p.millis() * 0.001;

    for (const b of greetingBubbles) {
      b.y -= b.speed * (isSpeakingHello ? 1.45 : 1.0);
      if (b.y < -65) {
        b.y = p.height + 65;
        b.baseX = findNonOverlappingX(b, b.y);
      }

      const bx = b.baseX + Math.sin(t * 0.9 + b.driftPhase) * 6;
      b.x = bx;
      const swayTilt = b.tilt + Math.sin(t * 1.4 + b.driftPhase) * 0.03;

      drawHandDrawnSpeechBubble(ctx, b.text, bx, b.y, b.rx, b.ry, swayTilt);
    }
  }

  function syncMenuOverlay() {
    const isMenu = currentScreen === "MENU";
    const menuBox = document.getElementById("menu-box");
    const authBox = document.getElementById("auth-box");
    if (menuBox) menuBox.style.display = isMenu ? "flex" : "none";
    if (authBox) authBox.style.display = isMenu ? "flex" : "none";
    bgMusic.syncUI();
  }

  function setScreen(nextScreen) {
    currentScreen = nextScreen;
    bgController.setActive(currentScreen === "MENU");
    syncMenuOverlay();
    if (currentScreen === "MENU" && bgMusic.enabled) {
      bgMusic.start();
    }
  }

  function triggerSingleFlagUnfurl(code) {
    if (!code) return;
    singleFlagUnfurl = {
      active: true,
      code,
      startMs: p.millis(),
      durationMs: 2800,
    };
  }

  function triggerCityFogReveal(item) {
    if (!item) return;
    singleCityReveal = {
      active: true,
      item,
      startMs: p.millis(),
      durationMs: 3000,
    };
  }

  function smoothStep(edge0, edge1, x) {
    const k = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return k * k * (3 - 2 * k);
  }

  function drawRoundedPillRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + w - radius, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
    ctx.lineTo(x + w, y + h - radius);
    ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
    ctx.lineTo(x + radius, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  function computeUnfurlState(rawT) {
    const t = Math.max(0, Math.min(1, rawT));
    const windUp = smoothStep(0, 0.16, t);
    const pull = smoothStep(0.1, 0.62, t);
    const settle = smoothStep(0.58, 0.84, t);

    const unfurl = 0.02 * windUp + 0.99 * pull - 0.01 * settle;
    const waveEnv = smoothStep(0, 0.18, t) * (1 - smoothStep(0.65, 1.0, t));
    const waveAmp = 15 * waveEnv;

    const handIn = smoothStep(0, 0.14, t);
    const handOut = 1 - smoothStep(0.56, 0.78, t);
    const handRelease = handIn * handOut;
    const fadeOut = 1 - smoothStep(0.78, 1.0, t);

    return {
      t,
      unfurl: Math.max(0.015, Math.min(1, unfurl)),
      fadeOut,
      handRelease,
      waveAmp,
      windUp,
    };
  }

  function drawHand(x, y, side, alpha, tilt) {
    if (alpha <= 0.02) return;
    p.push();
    p.translate(x, y);
    p.rotate(tilt);
    p.scale(side, 1);

    p.noStroke();
    p.fill(2, 6, 23, 95 * alpha);
    p.ellipse(4, 8, 56, 36);

    p.fill(51, 65, 85, 235 * alpha);
    p.rect(-58, -14, 34, 28, 6);

    p.fill(236, 194, 162, 250 * alpha);
    p.stroke(140, 96, 68, 220 * alpha);
    p.strokeWeight(1.5);
    p.beginShape();
    p.vertex(-26, -15);
    p.quadraticVertex(4, -20, 18, -11);
    p.vertex(20, 12);
    p.quadraticVertex(2, 21, -26, 15);
    p.endShape(p.CLOSE);

    p.fill(224, 178, 144, 250 * alpha);
    for (let i = -1; i <= 2; i++) {
      const fy = i * 7.5;
      p.rect(10, fy - 4, 16, 7.5, 3.5);
    }

    p.fill(242, 203, 173, 250 * alpha);
    p.ellipse(-2, -16, 22, 10);

    p.pop();
  }

  function drawClothFlagStrips(img, x, y, w, h, revealRatio, timeSec, waveAmp, alpha) {
    const slices = 44;
    const activeW = Math.max(10, w * revealRatio);
    const sliceW = activeW / slices;

    p.push();
    for (let i = 0; i < slices; i++) {
      const u0 = i / slices;
      const sx = x + u0 * activeW;
      const dx = sliceW + 0.6;

      const edgeWeight = 0.35 + 0.65 * u0;
      const phase = u0 * 4.8 - timeSec * 4.6;
      const primaryWave = Math.sin(phase) * waveAmp * edgeWeight;
      const secondaryWave = Math.cos(phase * 1.65 + 0.8) * (waveAmp * 0.25) * edgeWeight;
      const edgeLift = Math.pow(u0, 1.5) * (1 - revealRatio) * -8;
      const dy = y + primaryWave + secondaryWave + edgeLift;

      const foldCos = Math.cos(phase * 0.85);
      const dh = h * (1 + foldCos * 0.02 * (waveAmp / 15));

      const srcX = u0 * revealRatio * img.width;
      const srcW = Math.max(1, (sliceW / w) * img.width);

      p.tint(255, 255 * alpha);
      p.image(img, sx, dy, dx, dh, srcX, 0, srcW, img.height);

      const shade = Math.sin(phase);
      p.noStroke();
      if (shade >= 0) {
        p.fill(255, 252, 245, shade * 36 * alpha);
      } else {
        p.fill(8, 15, 30, -shade * 60 * alpha);
      }
      p.rect(sx, dy, dx, dh);
    }

    if (revealRatio < 0.995) {
      const rollX = x + activeW;
      const rollRadius = Math.max(5, Math.min(18, (1 - revealRatio) * 22 + 5));
      const rollY = y + h * 0.5 + Math.sin(timeSec * 4.6 - 4) * (waveAmp * 0.32);

      p.noStroke();
      p.fill(15, 23, 42, 145 * alpha);
      p.ellipse(rollX + 3, rollY + 6, rollRadius * 1.35, h * 0.96);

      p.fill(203, 213, 225, 220 * alpha);
      p.ellipse(rollX, rollY, rollRadius * 1.25, h * 0.94);

      p.fill(248, 250, 252, 120 * alpha);
      p.ellipse(rollX - rollRadius * 0.25, rollY, rollRadius * 0.45, h * 0.88);
    }

    p.noTint();
    p.pop();
  }

  function drawFullscreenFlagUnfurl() {
    if (!singleFlagUnfurl.active || currentGameMode !== 1) return;

    const img = flagImages[singleFlagUnfurl.code];
    if (!img) return;

    const rawT = (p.millis() - singleFlagUnfurl.startMs) / singleFlagUnfurl.durationMs;
    if (rawT >= 1) {
      singleFlagUnfurl.active = false;
      return;
    }

    const { unfurl, fadeOut, handRelease, waveAmp, windUp } = computeUnfurlState(rawT);
    const timeSec = p.millis() * 0.001;

    const marginX = 56;
    const marginY = 92;
    const fullW = p.width - marginX * 2;
    const fullH = p.height - marginY * 2;

    p.push();
    p.noStroke();
    p.fill(2, 6, 23, 165 * fadeOut);
    p.rect(0, 0, p.width, p.height);

    p.stroke(148, 163, 184, 90 * fadeOut);
    p.strokeWeight(2);
    p.noFill();
    p.rect(marginX, marginY, fullW, fullH, 16);

    drawClothFlagStrips(img, marginX, marginY, fullW, fullH, unfurl, timeSec, waveAmp, fadeOut);

    const handAlpha = fadeOut * handRelease;
    const frontX = marginX + fullW * unfurl;
    const liftOffset = (1 - windUp) * 14;
    const midY = marginY + fullH * 0.5 + liftOffset + Math.sin(timeSec * 3.2) * 10;
    drawHand(marginX - 4, marginY + fullH * 0.48 + liftOffset * 0.5, 1, handAlpha * 0.72, -0.06);
    drawHand(frontX + 8, midY, -1, handAlpha, Math.sin(timeSec * 4.8) * 0.12);
    p.pop();
  }

  function drawSilhouetteWindowLights(ctx, item, x, y, w, h, revealProgress, alpha) {
    if (revealProgress <= 0.2 || alpha <= 0.02) return;

    const seedKey = `${item?.code || ""}:${item?.capital || item?.name || "City"}`;
    let state = hashString(seedKey) || 1;
    const rand = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };

    const palette = [
      [254, 240, 138], // teplá žlutá
      [251, 146, 168], // jahodová / korálová
      [103, 232, 249], // tyrkysová
      [196, 181, 253], // levandulová
      [134, 239, 172], // mátová
      [253, 186, 116], // mandarinková
    ];

    const lightFactor = smoothStep(0.2, 0.85, revealProgress) * alpha;
    const timeSec = p.millis() * 0.001;
    const groundY = y + h * 0.9;

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    const count = 32;
    for (let i = 0; i < count; i++) {
      const u = 0.16 + rand() * 0.68;
      const bandRoll = rand();
      const rowOffset = bandRoll < 0.65 ? 10 + rand() * 22 : 30 + rand() * 26;
      const wx = x + w * u;
      const wy = groundY - rowOffset;
      const ww = rand() < 0.35 ? 5.5 : 4.5;
      const wh = rand() < 0.4 ? 6.5 : 4.5;

      const phase = rand() * Math.PI * 2;
      const speed = 1.3 + rand() * 2.1;
      const flicker = 0.65 + 0.35 * Math.sin(timeSec * speed + phase);
      const threshold = (i / count) * 0.6;
      const cellReveal = smoothStep(threshold, threshold + 0.28, revealProgress);
      const a = lightFactor * cellReveal * flicker;
      if (a <= 0.03) continue;

      const [r, g, b] = palette[Math.floor(rand() * palette.length)];

      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.32 * a})`;
      ctx.fillRect(wx - 3.5, wy - 3.5, ww + 7, wh + 7);

      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${0.96 * a})`;
      ctx.fillRect(wx, wy, ww, wh);
    }

    ctx.restore();
  }

  function drawMistWisp(ctx, cx, cy, rx, ry, alpha, colorRgb) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(rx, ry);
    const grad = ctx.createRadialGradient(0, 0, 0.05, 0, 0, 1);
    grad.addColorStop(0, `rgba(${colorRgb}, ${alpha})`);
    grad.addColorStop(0.55, `rgba(${colorRgb}, ${alpha * 0.48})`);
    grad.addColorStop(1, `rgba(${colorRgb}, 0)`);
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, 1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFullscreenCityReveal() {
    if (!singleCityReveal.active || currentGameMode !== 2 || !singleCityReveal.item) return;

    const rawT = (p.millis() - singleCityReveal.startMs) / singleCityReveal.durationMs;
    if (rawT >= 1) {
      singleCityReveal.active = false;
      return;
    }

    const item = singleCityReveal.item;
    const capital = item.capital || item.name || "City";
    const code = item.code || "";
    const bufW = 460;
    const bufH = 106;
    const cacheKey = `v7-reveal:${code}:${capital}:${bufW}x${bufH}`;
    const silBuf =
      silhouetteCache[cacheKey] ||
      (silhouetteCache[cacheKey] = createSkylineGraphics(cacheKey, capital, code, bufW, bufH));

    const fogIn = smoothStep(0.0, 0.12, rawT);
    const emerge = smoothStep(0.14, 0.78, rawT);
    const fadeOut = 1 - smoothStep(0.84, 1.0, rawT);
    const veilAlpha = Math.min(fogIn, fadeOut);
    const timeSec = p.millis() * 0.001;

    const silW = Math.min(p.width - 80, 650);
    const silH = silW * (bufH / bufW);
    const silX = p.width * 0.5 - silW * 0.5;
    const silY = p.height * 0.56 - silH * 0.5 + (1 - emerge) * 28;

    p.push();
    const ctx = p.drawingContext;

    const bgGrad = ctx.createLinearGradient(0, 0, 0, p.height);
    bgGrad.addColorStop(0.0, `rgba(186, 230, 253, ${veilAlpha})`);
    bgGrad.addColorStop(0.36, `rgba(254, 215, 170, ${veilAlpha})`);
    bgGrad.addColorStop(0.7, `rgba(221, 214, 254, ${veilAlpha})`);
    bgGrad.addColorStop(1.0, `rgba(125, 211, 252, ${veilAlpha})`);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, p.width, p.height);

    drawMistWisp(
      ctx,
      p.width * 0.5,
      p.height * 0.42,
      Math.max(240, p.width * 0.36),
      210,
      0.42 * veilAlpha * (0.5 + 0.5 * emerge),
      "254, 249, 195"
    );

    const driftA = Math.sin(timeSec * 0.28) * 48;
    const driftB = Math.cos(timeSec * 0.22) * 56;
    drawMistWisp(
      ctx,
      p.width * 0.5 + driftA,
      p.height * 0.18,
      p.width * 0.65,
      130,
      0.5 * veilAlpha,
      "255, 255, 255"
    );
    drawMistWisp(
      ctx,
      p.width * 0.28 + driftB,
      p.height * 0.46,
      290,
      120,
      0.38 * veilAlpha,
      "251, 207, 232"
    );
    drawMistWisp(
      ctx,
      p.width * 0.74 - driftB,
      p.height * 0.44,
      310,
      125,
      0.38 * veilAlpha,
      "167, 243, 208"
    );

    if (silBuf) {
      const silAlpha = veilAlpha * (0.35 + 0.65 * emerge);
      const blurPx = (1 - emerge) * 6.0 + 0.8;

      ctx.save();
      ctx.filter = `blur(${blurPx.toFixed(1)}px)`;
      p.push();
      p.tint(67, 56, 202, 255 * silAlpha);
      p.image(silBuf, silX, silY, silW, silH);
      p.noTint();
      p.pop();
      ctx.restore();

      drawSilhouetteWindowLights(ctx, item, silX, silY, silW, silH, emerge, veilAlpha * 0.85);
    }

    const mistStrength = (1 - emerge * 0.55) * veilAlpha;
    const spread = emerge * 110;
    drawMistWisp(
      ctx,
      p.width * 0.56 + Math.sin(timeSec * 0.4) * 32,
      p.height * 0.76,
      p.width * 0.44,
      125,
      0.55 * veilAlpha,
      "224, 242, 254"
    );
    drawMistWisp(
      ctx,
      p.width * 0.32 - spread * 0.5,
      p.height * 0.67,
      250,
      95,
      0.48 * mistStrength,
      "255, 241, 242"
    );
    drawMistWisp(
      ctx,
      p.width * 0.72 + spread * 0.5,
      p.height * 0.64,
      270,
      100,
      0.48 * mistStrength,
      "240, 253, 250"
    );
    drawMistWisp(ctx, p.width * 0.5, p.height * 0.92, p.width * 0.72, 110, 0.62 * veilAlpha, "186, 230, 253");

    const topMistGrad = ctx.createLinearGradient(0, 0, 0, p.height * 0.38);
    topMistGrad.addColorStop(0, `rgba(255, 255, 255, ${0.65 * veilAlpha})`);
    topMistGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
    ctx.fillStyle = topMistGrad;
    ctx.fillRect(0, 0, p.width, p.height * 0.38);

    ctx.fillStyle = `rgba(255, 255, 255, ${0.82 * veilAlpha})`;
    drawRoundedPillRect(ctx, p.width * 0.5 - 155, 24, 310, 40, 20);
    ctx.fill();

    p.fill(30, 41, 59, 245 * veilAlpha);
    p.textAlign(p.CENTER, p.CENTER);
    p.textStyle(p.BOLD);
    p.textSize(17);
    p.text("City emerging from the mist...", p.width * 0.5, 44);

    p.pop();
  }

  function drawGreetingPassportStamp(item, cardRightX, cardTopY) {
    if (!lastAnswerStamp.active || currentGameMode !== 3 || !item) return;

    const elapsed = (p.millis() - lastAnswerStamp.startMs) / 260;
    const progress = Math.max(0, Math.min(1, elapsed));
    const easeOut = 1 - Math.pow(1 - progress, 3);
    const scale = 1.65 - 0.65 * easeOut;
    const alpha = 235 * Math.min(1, progress * 1.6);

    const stampColor = lastAnswerStamp.correct
      ? p.color(52, 211, 153, alpha)
      : p.color(248, 113, 113, alpha);
    const bgTint = lastAnswerStamp.correct
      ? p.color(6, 78, 59, 135 * easeOut)
      : p.color(127, 29, 29, 135 * easeOut);

    const stampX = cardRightX - 78;
    const stampY = cardTopY + 74;

    p.push();
    p.translate(stampX, stampY);
    p.rotate(lastAnswerStamp.angle);
    p.scale(scale);

    p.fill(bgTint);
    p.stroke(stampColor);
    p.strokeWeight(3);
    p.rect(-56, -34, 112, 68, 8);

    p.noFill();
    p.strokeWeight(1.2);
    p.rect(-50, -28, 100, 56, 5);

    p.noStroke();
    p.fill(stampColor);
    p.textAlign(p.CENTER, p.CENTER);
    p.textStyle(p.BOLD);

    p.textSize(10);
    p.text(lastAnswerStamp.correct ? "✓ VERIFIED" : "✗ MISSED", 0, -16);

    p.textSize(22);
    p.text((item.code || "XX").toUpperCase(), 0, 2);

    p.textSize(10);
    p.textStyle(p.NORMAL);
    p.text((item.lang || "").toUpperCase(), 0, 19);

    p.pop();
  }

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function drawArch(ctx, x, groundY, w, h, archW, archH, fillStyle, bg) {
    ctx.fillStyle = fillStyle;
    ctx.fillRect(x, groundY - h, w, h);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(x + w * 0.5, groundY, archW * 0.5, Math.PI, 0);
    ctx.lineTo(x + w * 0.5 + archW * 0.5, groundY - archH);
    ctx.fillRect(x + w * 0.5 - archW * 0.5, groundY - archH, archW, archH);
    ctx.fill();
  }

  function drawDome(ctx, cx, groundY, r, h, fillStyle, bg, spireH = 10) {
    const safeSpire = Math.min(spireH, Math.max(4, groundY - h - r - 6));
    ctx.fillStyle = fillStyle;
    ctx.fillRect(cx - r * 0.92, groundY - h, r * 1.84, h);
    ctx.beginPath();
    ctx.arc(cx, groundY - h, r, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(cx - 4, groundY - h - r - safeSpire, 8, safeSpire + 2);
    ctx.fillStyle = bg;
    ctx.fillRect(cx - r * 0.55, groundY - h * 0.65, r * 1.1, h * 0.65);
  }

  function drawSpireTower(ctx, cx, groundY, w, h, spireH, fillStyle) {
    const maxTotal = Math.max(24, groundY - 6);
    const ratio = h + spireH > maxTotal ? maxTotal / (h + spireH) : 1;
    const sh = h * ratio;
    const ss = spireH * ratio;

    ctx.fillStyle = fillStyle;
    ctx.fillRect(cx - w * 0.5, groundY - sh, w, sh);
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.68, groundY - sh);
    ctx.lineTo(cx, groundY - sh - ss);
    ctx.lineTo(cx + w * 0.68, groundY - sh);
    ctx.closePath();
    ctx.fill();
  }

  function drawCharlesBridge(ctx, x, groundY, w, fillStyle, bg) {
    const deckY = groundY - 22;
    ctx.fillStyle = fillStyle;
    ctx.fillRect(x, deckY, w, 22);

    const arches = 3;
    const span = w / arches;
    ctx.fillStyle = bg;
    for (let i = 0; i < arches; i++) {
      const ax = x + span * (i + 0.5);
      ctx.beginPath();
      ctx.arc(ax, groundY, span * 0.34, Math.PI, 0);
      ctx.fill();
    }

    const tx = x + w * 0.22;
    ctx.fillStyle = fillStyle;
    ctx.fillRect(tx - 11, deckY - 34, 22, 34);
    ctx.beginPath();
    ctx.moveTo(tx - 15, deckY - 34);
    ctx.lineTo(tx, deckY - 56);
    ctx.lineTo(tx + 15, deckY - 34);
    ctx.closePath();
    ctx.fill();
  }

  function drawEiffelSilhouette(ctx, cx, groundY, fillStyle, bg) {
    ctx.fillStyle = fillStyle;
    ctx.beginPath();
    ctx.moveTo(cx - 38, groundY);
    ctx.quadraticCurveTo(cx - 18, groundY - 38, cx - 6, groundY - 68);
    ctx.lineTo(cx - 4, groundY - 76);
    ctx.lineTo(cx + 4, groundY - 76);
    ctx.lineTo(cx + 6, groundY - 68);
    ctx.quadraticCurveTo(cx + 18, groundY - 38, cx + 38, groundY);
    ctx.lineTo(cx + 17, groundY);
    ctx.quadraticCurveTo(cx, groundY - 24, cx - 17, groundY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(cx - 13, groundY - 24);
    ctx.quadraticCurveTo(cx, groundY - 36, cx + 13, groundY - 24);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(cx - 8, groundY - 54, 16, 8);

    ctx.strokeStyle = fillStyle;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(cx, groundY - 76);
    ctx.lineTo(cx, Math.max(6, groundY - 88));
    ctx.stroke();
  }

  function drawPagoda(ctx, cx, groundY, fillStyle, bg) {
    let topY = groundY;
    for (let tier = 0; tier < 4; tier++) {
      const tw = 96 - tier * 18;
      const th = 13;
      const y = groundY - 13 - tier * 16;
      ctx.fillStyle = fillStyle;
      ctx.fillRect(cx - tw * 0.5, y, tw, th);
      ctx.beginPath();
      ctx.moveTo(cx - tw * 0.65, y);
      ctx.quadraticCurveTo(cx, y - 8, cx + tw * 0.65, y);
      ctx.closePath();
      ctx.fill();
      topY = Math.min(topY, y - 6);
    }
    drawSpireTower(ctx, cx, topY, 8, 8, 10, fillStyle);
    ctx.fillStyle = bg;
    ctx.fillRect(cx - 8, groundY - 13, 16, 13);
  }

  function drawWindmill(ctx, cx, groundY, fillStyle) {
    ctx.fillStyle = fillStyle;
    ctx.beginPath();
    ctx.moveTo(cx - 24, groundY);
    ctx.lineTo(cx - 11, groundY - 54);
    ctx.lineTo(cx + 11, groundY - 54);
    ctx.lineTo(cx + 24, groundY);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(cx - 13, groundY - 54);
    ctx.lineTo(cx, groundY - 66);
    ctx.lineTo(cx + 13, groundY - 54);
    ctx.closePath();
    ctx.fill();

    const hubY = groundY - 50;
    ctx.save();
    ctx.translate(cx, hubY);
    ctx.rotate(-0.22);
    ctx.strokeStyle = fillStyle;
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI * 0.5);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -30);
      ctx.stroke();
      ctx.fillRect(0, -29, 7, 19);
    }
    ctx.restore();
  }

  function drawMountFuji(ctx, cx, groundY, fillStyle, bg) {
    ctx.fillStyle = fillStyle;
    ctx.beginPath();
    ctx.moveTo(cx - 118, groundY);
    ctx.bezierCurveTo(cx - 68, groundY - 6, cx - 40, groundY - 50, cx - 18, groundY - 68);
    ctx.lineTo(cx + 18, groundY - 68);
    ctx.bezierCurveTo(cx + 40, groundY - 50, cx + 68, groundY - 6, cx + 118, groundY);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.moveTo(cx - 15, groundY - 68);
    ctx.lineTo(cx - 6, groundY - 54);
    ctx.lineTo(cx, groundY - 60);
    ctx.lineTo(cx + 7, groundY - 53);
    ctx.lineTo(cx + 15, groundY - 68);
    ctx.closePath();
    ctx.fill();
  }

  function drawMountain(ctx, cx, groundY, baseW, h, fillStyle) {
    const safeH = Math.min(h, Math.max(24, groundY - 8));
    const halfW = baseW * 0.5;
    const peakX = cx - halfW * 0.12;
    const shoulderX = cx + halfW * 0.44;
    const shoulderH = safeH * 0.64;

    ctx.fillStyle = fillStyle;
    ctx.beginPath();
    ctx.moveTo(cx - halfW, groundY);
    ctx.quadraticCurveTo(cx - halfW * 0.58, groundY - safeH * 0.22, peakX - halfW * 0.16, groundY - safeH * 0.82);
    ctx.lineTo(peakX, groundY - safeH);
    ctx.lineTo(peakX + halfW * 0.11, groundY - safeH * 0.72);
    ctx.lineTo(shoulderX - halfW * 0.12, groundY - shoulderH);
    ctx.lineTo(shoulderX, groundY - shoulderH * 1.06);
    ctx.quadraticCurveTo(cx + halfW * 0.78, groundY - shoulderH * 0.42, cx + halfW, groundY);
    ctx.closePath();
    ctx.fill();
  }

  function drawPyramid(ctx, cx, groundY, baseW, h, fillStyle) {
    const safeH = Math.min(h, Math.max(24, groundY - 8));
    ctx.fillStyle = fillStyle;
    ctx.beginPath();
    ctx.moveTo(cx - baseW * 0.5, groundY);
    ctx.lineTo(cx, groundY - safeH);
    ctx.lineTo(cx + baseW * 0.5, groundY);
    ctx.closePath();
    ctx.fill();
  }

  function drawLighthouse(ctx, cx, groundY, h, fillStyle) {
    const safeH = Math.min(h, Math.max(28, groundY - 18));
    ctx.fillStyle = fillStyle;
    ctx.beginPath();
    ctx.moveTo(cx - 12, groundY);
    ctx.lineTo(cx - 7, groundY - safeH);
    ctx.lineTo(cx + 7, groundY - safeH);
    ctx.lineTo(cx + 12, groundY);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(cx - 11, groundY - safeH - 7, 22, 7);
    drawSpireTower(ctx, cx, groundY - safeH - 7, 10, 4, 8, fillStyle);
  }

  function drawMinaretMosque(ctx, cx, groundY, fillStyle, bg) {
    drawDome(ctx, cx, groundY, 34, 24, fillStyle, bg, 10);
    drawSpireTower(ctx, cx - 64, groundY, 9, 58, 12, fillStyle);
    drawSpireTower(ctx, cx + 64, groundY, 9, 50, 10, fillStyle);
  }

  function drawSkyscraperCluster(ctx, cx, groundY, heights, widths, fillStyle) {
    let cursor = cx - widths.reduce((a, b) => a + b, 0) * 0.5;
    const maxTowerH = Math.max(24, groundY - 18);
    for (let i = 0; i < heights.length; i++) {
      const w = widths[i];
      const h = Math.min(heights[i], maxTowerH);
      ctx.fillStyle = fillStyle;
      ctx.fillRect(cursor, groundY - h, w, h);
      if (i % 2 === 1) {
        const antH = Math.min(12, Math.max(4, groundY - h - 6));
        ctx.fillRect(cursor + w * 0.5 - 1.5, groundY - h - antH, 3, antH);
      }
      cursor += w + 4;
    }
  }

  function drawSignatureLandmarks(ctx, capital, code, w, groundY, fillStyle, bg) {
    const cx = w * 0.5;

    switch (capital) {
      case "Prague": {
        drawCharlesBridge(ctx, cx - 158, groundY, 128, fillStyle, bg);
        ctx.fillStyle = fillStyle;
        ctx.fillRect(cx - 24, groundY - 28, 176, 28);
        ctx.fillRect(cx + 22, groundY - 42, 76, 14);
        drawSpireTower(ctx, cx + 44, groundY - 42, 13, 24, 14, fillStyle);
        drawSpireTower(ctx, cx + 74, groundY - 42, 13, 24, 14, fillStyle);
        drawDome(ctx, cx + 124, groundY - 28, 15, 10, fillStyle, bg, 6);
        return [[cx - 162, cx + 154]];
      }
      case "Berlin":
        drawArch(ctx, cx - 115, groundY, 68, 40, 14, 22, fillStyle, bg);
        ctx.fillStyle = fillStyle;
        ctx.fillRect(cx + 58, groundY - 76, 6, 76);
        ctx.beginPath();
        ctx.arc(cx + 61, groundY - 62, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillRect(cx + 60, groundY - 86, 2, 10);
        return [[cx - 118, cx + 76]];
      case "Paris":
        drawArch(ctx, cx - 145, groundY, 52, 38, 18, 20, fillStyle, bg);
        drawEiffelSilhouette(ctx, cx + 2, groundY, fillStyle, bg);
        drawDome(ctx, cx + 124, groundY, 22, 22, fillStyle, bg, 10);
        return [[cx - 148, cx + 148]];
      case "Rome":
        ctx.fillStyle = fillStyle;
        ctx.beginPath();
        ctx.arc(cx - 88, groundY, 64, Math.PI, 0);
        ctx.fill();
        ctx.fillStyle = bg;
        ctx.fillRect(cx - 140, groundY - 26, 8, 26);
        ctx.fillRect(cx - 124, groundY - 26, 8, 26);
        ctx.fillRect(cx - 108, groundY - 26, 8, 26);
        ctx.fillRect(cx - 92, groundY - 26, 8, 26);
        ctx.fillRect(cx - 76, groundY - 26, 8, 26);
        ctx.fillRect(cx - 60, groundY - 26, 8, 26);
        ctx.fillRect(cx - 44, groundY - 26, 8, 26);
        drawDome(ctx, cx + 44, groundY, 30, 24, fillStyle, bg, 10);
        ctx.save();
        ctx.translate(cx + 114, groundY);
        ctx.rotate(0.11);
        ctx.fillStyle = fillStyle;
        ctx.fillRect(-10, -64, 20, 64);
        ctx.restore();
        return [[cx - 156, cx + 134]];
      case "Madrid":
        drawDome(ctx, cx - 72, groundY, 30, 28, fillStyle, bg, 10);
        ctx.save();
        ctx.translate(cx + 42, groundY);
        ctx.rotate(-0.14);
        ctx.fillStyle = fillStyle;
        ctx.fillRect(-10, -72, 20, 72);
        ctx.restore();
        ctx.save();
        ctx.translate(cx + 96, groundY);
        ctx.rotate(0.14);
        ctx.fillStyle = fillStyle;
        ctx.fillRect(-10, -72, 20, 72);
        ctx.restore();
        return [[cx - 104, cx + 122]];
      case "Warsaw":
        ctx.fillStyle = fillStyle;
        ctx.fillRect(cx - 56, groundY - 34, 112, 34);
        ctx.fillRect(cx - 32, groundY - 58, 64, 24);
        drawSpireTower(ctx, cx, groundY - 58, 20, 18, 14, fillStyle);
        return [[cx - 60, cx + 60]];
      case "Kyiv":
        drawDome(ctx, cx, groundY, 30, 28, fillStyle, bg, 12);
        drawDome(ctx, cx - 76, groundY, 18, 22, fillStyle, bg, 10);
        drawDome(ctx, cx + 76, groundY, 18, 22, fillStyle, bg, 10);
        return [[cx - 98, cx + 98]];
      case "Athens":
        ctx.fillStyle = fillStyle;
        ctx.fillRect(cx - 98, groundY - 36, 196, 36);
        ctx.beginPath();
        ctx.moveTo(cx - 108, groundY - 36);
        ctx.lineTo(cx, groundY - 66);
        ctx.lineTo(cx + 108, groundY - 36);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = bg;
        ctx.fillRect(cx - 84, groundY - 30, 8, 30);
        ctx.fillRect(cx - 61, groundY - 30, 8, 30);
        ctx.fillRect(cx - 38, groundY - 30, 8, 30);
        ctx.fillRect(cx - 15, groundY - 30, 8, 30);
        ctx.fillRect(cx + 8, groundY - 30, 8, 30);
        ctx.fillRect(cx + 31, groundY - 30, 8, 30);
        ctx.fillRect(cx + 54, groundY - 30, 8, 30);
        ctx.fillRect(cx + 77, groundY - 30, 8, 30);
        return [[cx - 110, cx + 110]];
      case "Stockholm":
        drawSpireTower(ctx, cx - 74, groundY, 32, 64, 16, fillStyle);
        drawArch(ctx, cx + 14, groundY, 116, 22, 24, 10, fillStyle, bg);
        return [[cx - 94, cx + 134]];
      case "Amsterdam": {
        drawWindmill(ctx, cx - 86, groundY, fillStyle);

        ctx.fillStyle = fillStyle;
        ctx.fillRect(cx + 12, groundY - 36, 28, 36);
        ctx.beginPath();
        ctx.moveTo(cx + 10, groundY - 36);
        ctx.lineTo(cx + 26, groundY - 54);
        ctx.lineTo(cx + 42, groundY - 36);
        ctx.closePath();
        ctx.fill();

        ctx.fillRect(cx + 50, groundY - 36, 28, 36);
        ctx.beginPath();
        ctx.moveTo(cx + 48, groundY - 36);
        ctx.lineTo(cx + 64, groundY - 54);
        ctx.lineTo(cx + 80, groundY - 36);
        ctx.closePath();
        ctx.fill();

        ctx.fillRect(cx + 88, groundY - 36, 28, 36);
        ctx.beginPath();
        ctx.moveTo(cx + 86, groundY - 36);
        ctx.lineTo(cx + 102, groundY - 54);
        ctx.lineTo(cx + 118, groundY - 36);
        ctx.closePath();
        ctx.fill();

        return [[cx - 122, cx + 128]];
      }
      case "Tokyo":
        drawMountFuji(ctx, cx - 52, groundY, fillStyle, bg);
        drawSpireTower(ctx, cx + 96, groundY, 16, 68, 16, fillStyle);
        return [[cx - 170, cx + 116]];
      case "Beijing":
        drawPagoda(ctx, cx - 44, groundY, fillStyle, bg);
        drawArch(ctx, cx + 52, groundY, 72, 42, 28, 20, fillStyle, bg);
        return [[cx - 102, cx + 128]];
      case "New Delhi":
        drawArch(ctx, cx - 105, groundY, 64, 52, 24, 24, fillStyle, bg);
        drawPyramid(ctx, cx + 76, groundY, 88, 62, fillStyle);
        return [[cx - 108, cx + 124]];
      case "Seoul":
        drawSkyscraperCluster(ctx, cx - 36, groundY, [74, 58, 78, 52], [24, 22, 26, 20], fillStyle);
        drawSpireTower(ctx, cx + 112, groundY, 12, 60, 14, fillStyle);
        return [[cx - 98, cx + 126]];
      case "Hanoi":
        drawPagoda(ctx, cx - 20, groundY, fillStyle, bg);
        drawSpireTower(ctx, cx + 96, groundY, 14, 54, 14, fillStyle);
        return [[cx - 78, cx + 114]];
      case "Bangkok":
        drawSpireTower(ctx, cx, groundY, 34, 56, 24, fillStyle);
        drawSpireTower(ctx, cx - 64, groundY, 18, 42, 16, fillStyle);
        drawSpireTower(ctx, cx + 64, groundY, 18, 42, 16, fillStyle);
        return [[cx - 82, cx + 82]];
      case "Ankara":
        drawDome(ctx, cx, groundY, 34, 30, fillStyle, bg, 12);
        drawSpireTower(ctx, cx - 76, groundY, 8, 64, 12, fillStyle);
        drawSpireTower(ctx, cx + 76, groundY, 8, 64, 12, fillStyle);
        return [[cx - 86, cx + 86]];
      case "Jerusalem":
        drawDome(ctx, cx, groundY, 34, 24, fillStyle, bg, 12);
        ctx.fillStyle = fillStyle;
        ctx.fillRect(cx - 110, groundY - 24, 220, 24);
        return [[cx - 114, cx + 114]];
      case "Jakarta":
        drawSpireTower(ctx, cx, groundY, 22, 64, 18, fillStyle);
        drawSkyscraperCluster(ctx, cx - 96, groundY, [48, 62], [24, 24], fillStyle);
        return [[cx - 128, cx + 22]];
      case "Riyadh":
        drawSkyscraperCluster(ctx, cx, groundY, [72, 56, 68, 52], [28, 22, 26, 22], fillStyle);
        return [[cx - 66, cx + 66]];
      case "Cairo":
        drawPyramid(ctx, cx - 56, groundY, 152, 76, fillStyle);
        drawPyramid(ctx, cx + 64, groundY, 118, 54, fillStyle);
        return [[cx - 134, cx + 126]];
      case "Abuja":
        drawDome(ctx, cx - 22, groundY, 34, 24, fillStyle, bg, 10);
        drawArch(ctx, cx + 72, groundY, 64, 48, 26, 22, fillStyle, bg);
        return [[cx - 62, cx + 108]];
      case "Pretoria":
        ctx.fillStyle = fillStyle;
        ctx.fillRect(cx - 112, groundY - 30, 224, 30);
        drawDome(ctx, cx - 52, groundY - 30, 18, 12, fillStyle, bg, 8);
        drawDome(ctx, cx + 52, groundY - 30, 18, 12, fillStyle, bg, 8);
        return [[cx - 116, cx + 116]];
      case "Nairobi":
        drawSkyscraperCluster(ctx, cx, groundY, [54, 74, 58, 48], [24, 28, 24, 22], fillStyle);
        return [[cx - 64, cx + 64]];
      case "Rabat":
        drawSpireTower(ctx, cx - 44, groundY, 28, 66, 8, fillStyle);
        drawArch(ctx, cx + 24, groundY, 84, 36, 24, 16, fillStyle, bg);
        return [[cx - 64, cx + 112]];
      case "Addis Ababa":
        drawDome(ctx, cx - 48, groundY, 28, 22, fillStyle, bg, 10);
        drawSpireTower(ctx, cx + 56, groundY, 18, 62, 14, fillStyle);
        return [[cx - 82, cx + 74]];
      case "Accra":
        drawArch(ctx, cx - 26, groundY, 112, 48, 44, 24, fillStyle, bg);
        drawLighthouse(ctx, cx - 96, groundY, 54, fillStyle);
        return [[cx - 112, cx + 90]];
      case "Algiers":
        drawMinaretMosque(ctx, cx, groundY, fillStyle, bg);
        return [[cx - 76, cx + 76]];
      case "Dakar":
        drawSpireTower(ctx, cx - 28, groundY, 24, 66, 14, fillStyle);
        drawDome(ctx, cx + 48, groundY, 30, 22, fillStyle, bg, 10);
        return [[cx - 46, cx + 82]];
      case "Antananarivo":
        ctx.fillStyle = fillStyle;
        ctx.fillRect(cx - 74, groundY - 46, 148, 46);
        drawSpireTower(ctx, cx - 64, groundY - 46, 18, 20, 14, fillStyle);
        drawSpireTower(ctx, cx + 64, groundY - 46, 18, 20, 14, fillStyle);
        return [[cx - 78, cx + 78]];
      case "Washington D.C.":
        drawDome(ctx, cx - 36, groundY, 34, 28, fillStyle, bg, 10);
        drawSpireTower(ctx, cx + 78, groundY, 12, 72, 14, fillStyle);
        return [[cx - 76, cx + 92]];
      case "Ottawa":
        ctx.fillStyle = fillStyle;
        ctx.fillRect(cx - 118, groundY - 36, 236, 36);
        drawSpireTower(ctx, cx, groundY - 36, 20, 34, 16, fillStyle);
        return [[cx - 120, cx + 120]];
      case "Mexico City":
        drawSpireTower(ctx, cx, groundY, 20, 70, 14, fillStyle);
        drawArch(ctx, cx - 104, groundY, 64, 38, 24, 18, fillStyle, bg);
        return [[cx - 108, cx + 24]];
      case "Brasília":
        ctx.fillStyle = fillStyle;
        ctx.beginPath();
        ctx.moveTo(cx - 56, groundY);
        ctx.quadraticCurveTo(cx - 16, groundY - 60, cx, groundY - 74);
        ctx.quadraticCurveTo(cx + 16, groundY - 60, cx + 56, groundY);
        ctx.closePath();
        ctx.fill();
        return [[cx - 60, cx + 60]];
      case "Buenos Aires":
        drawSpireTower(ctx, cx, groundY, 18, 70, 16, fillStyle);
        return [[cx - 18, cx + 18]];
      case "Bogotá":
        drawSkyscraperCluster(ctx, cx - 36, groundY, [70, 56, 64], [22, 22, 22], fillStyle);
        drawMountain(ctx, cx + 88, groundY, 104, 56, fillStyle);
        return [[cx - 78, cx + 140]];
      case "Lima":
        drawMountain(ctx, cx - 52, groundY, 148, 54, fillStyle);
        drawSpireTower(ctx, cx + 64, groundY, 22, 66, 14, fillStyle);
        return [[cx - 126, cx + 78]];
      case "Santiago":
        drawSpireTower(ctx, cx, groundY, 28, 72, 14, fillStyle);
        drawMountain(ctx, cx - 98, groundY, 124, 56, fillStyle);
        return [[cx - 160, cx + 18]];
      case "Havana":
        drawDome(ctx, cx - 26, groundY, 32, 24, fillStyle, bg, 10);
        ctx.fillStyle = fillStyle;
        ctx.fillRect(cx - 118, groundY - 26, 184, 26);
        ctx.fillStyle = bg;
        ctx.fillRect(cx - 108, groundY - 20, 6, 20);
        ctx.fillRect(cx - 92, groundY - 20, 6, 20);
        ctx.fillRect(cx - 76, groundY - 20, 6, 20);
        ctx.fillRect(cx - 60, groundY - 20, 6, 20);
        ctx.fillRect(cx - 44, groundY - 20, 6, 20);
        ctx.fillRect(cx - 28, groundY - 20, 6, 20);
        ctx.fillRect(cx - 12, groundY - 20, 6, 20);
        drawLighthouse(ctx, cx + 104, groundY, 54, fillStyle);
        return [[cx - 122, cx + 120]];
      case "Kingston":
        drawLighthouse(ctx, cx - 64, groundY, 60, fillStyle);
        drawDome(ctx, cx + 36, groundY, 28, 22, fillStyle, bg, 10);
        return [[cx - 82, cx + 68]];
      case "Canberra":
        drawDome(ctx, cx, groundY, 42, 24, fillStyle, bg, 14);
        return [[cx - 48, cx + 48]];
      case "Wellington":
        drawSpireTower(ctx, cx - 34, groundY, 18, 68, 14, fillStyle);
        drawArch(ctx, cx + 28, groundY, 86, 34, 26, 16, fillStyle, bg);
        return [[cx - 48, cx + 118]];
      case "Suva":
        drawSpireTower(ctx, cx, groundY, 24, 58, 18, fillStyle);
        return [[cx - 16, cx + 16]];
      case "Apia":
        drawDome(ctx, cx - 28, groundY, 26, 20, fillStyle, bg, 10);
        drawLighthouse(ctx, cx + 56, groundY, 52, fillStyle);
        return [[cx - 58, cx + 72]];
      case "Nuku'alofa":
        ctx.fillStyle = fillStyle;
        ctx.fillRect(cx - 54, groundY - 38, 108, 38);
        drawSpireTower(ctx, cx, groundY - 38, 24, 20, 16, fillStyle);
        return [[cx - 58, cx + 58]];
      case "Port Vila":
        drawArch(ctx, cx - 44, groundY, 88, 42, 34, 20, fillStyle, bg);
        return [[cx - 48, cx + 48]];
      case "Port Moresby":
        drawSkyscraperCluster(ctx, cx, groundY, [52, 70, 46], [26, 28, 24], fillStyle);
        return [[cx - 48, cx + 48]];
      case "Ngerulmud":
        drawDome(ctx, cx, groundY, 36, 26, fillStyle, bg, 12);
        return [[cx - 40, cx + 40]];
      case "Honiara":
        drawMountain(ctx, cx, groundY, 168, 62, fillStyle);
        return [[cx - 84, cx + 84]];
      case "Palikir":
        drawPagoda(ctx, cx, groundY, fillStyle, bg);
        return [[cx - 54, cx + 54]];
      default:
        drawDome(ctx, cx, groundY, 28, 22, fillStyle, bg, 10);
        return [[cx - 32, cx + 32]];
    }
  }

  function isOverReservedSpan(x0, x1, reservedSpans) {
    return reservedSpans.some(([rx0, rx1]) => x0 < rx1 && x1 > rx0);
  }

  function createSkylineGraphics(seedKey, capital, code, w, h) {
    const g = p.createGraphics(w, h);
    g.pixelDensity(1);
    g.clear();

    const ctx = g.drawingContext;
    const seed = hashString(seedKey);
    let state = seed || 1;
    const rand = () => {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      return state / 4294967296;
    };

    const baseH = Math.max(8, Math.round(h * 0.1));
    const groundY = h - baseH;
    const marginX = Math.round(w * 0.04);
    const targetEnd = w - marginX;
    const fillStyle = "#e2e8f0";
    const bg = "#091020";

    ctx.fillStyle = fillStyle;
    ctx.fillRect(marginX - 2, groundY, targetEnd - marginX + 4, baseH);

    const reservedSpans = drawSignatureLandmarks(ctx, capital, code, w, groundY, fillStyle, bg);

    let cursorX = marginX;
    while (cursorX < targetEnd - 4) {
      const segW = Math.min(targetEnd - cursorX, Math.max(16, rand() * 26 + 12));
      const x0 = cursorX;
      const x1 = cursorX + segW;

      if (isOverReservedSpan(x0, x1, reservedSpans)) {
        cursorX += segW;
        continue;
      }

      const topY = groundY - (10 + rand() * 18);
      ctx.fillStyle = fillStyle;
      ctx.fillRect(x0, topY, segW, groundY - topY);

      cursorX += segW - 1;
    }

    return g;
  }

  function getCapitalSilhouetteBuffer(item, w, h) {
    const capital = item?.capital || item?.name || "City";
    const code = item?.code || "";
    const key = `v7:${code}:${capital}:${w}x${h}`;
    if (silhouetteCache[key]) return silhouetteCache[key];

    try {
      const buf = createSkylineGraphics(key, capital, code, w, h);
      silhouetteCache[key] = buf;
      return buf;
    } catch (err) {
      console.error("Silhouette render failed for", capital, err);
      return null;
    }
  }

  function drawCapitalSilhouette(item, x, y, w, h) {
    const rw = Math.max(1, Math.round(w));
    const rh = Math.max(1, Math.round(h));

    p.push();
    p.drawingContext.save();
    drawRoundedPillRect(p.drawingContext, x, y, w, h, 10);
    p.drawingContext.clip();

    p.fill(9, 16, 32);
    p.noStroke();
    p.rect(x, y, w, h);

    const safeItem = item || { name: "Capital", capital: "City", code: "xx" };
    const buf = getCapitalSilhouetteBuffer(safeItem, rw, rh);
    if (buf) {
      p.image(buf, x, y, w, h);
    }

    p.drawingContext.restore();

    p.noFill();
    p.stroke(100, 116, 139, 180);
    p.strokeWeight(1.5);
    p.rect(x, y, w, h, 10);
    p.pop();
  }

  function pickSmartCountries(mode, masteryMap) {
    const nowMs = Date.now();
    const scored = countriesData.map((country) => {
      const info = masteryMap?.[country.code];
      const stars = info ? info.stars : 0;
      const decayLoss = info ? info.decayLoss : 0;
      const lastMs = info?.lastCorrectAt ? Date.parse(info.lastCorrectAt) : 0;
      const daysSince = lastMs ? (nowMs - lastMs) / (1000 * 60 * 60 * 24) : 999;

      let priority = 0;
      if (decayLoss > 0) priority += 120 + decayLoss * 35;
      if (stars === 0) priority += 80;
      else if (stars === 1) priority += 50;
      else if (stars === 2) priority += 20;

      priority += Math.min(30, daysSince * 0.6);
      priority += p.random(0, 18);

      return { country, priority };
    });

    scored.sort((a, b) => b.priority - a.priority);
    return scored.slice(0, 10).map((entry) => entry.country);
  }

  async function startGame(mode) {
    if (!countriesData.length) initCountriesData();
    currentGameMode = mode;
    score = 0;
    currentIndex = 0;
    scoreSubmittedForRun = false;
    roundResults = [];
    masterySummary = {
      status: "idle",
      gainedStars: 0,
      savedStars: 0,
      masteryScore: null,
      masteredItems: null,
      totalItems: 150,
    };

    await bgMusic.start();

    const client = window.leaderboardClient;
    client?.loadLeaderboard(mode);

    const masteryMap = client?.getModeMastery ? await client.getModeMastery(mode) : {};
    gameCountries = pickSmartCountries(mode, masteryMap);

    loadQuestion();
    setScreen("GAME");
  }

  window.startQuizMode = (mode) => {
    const menuBox = document.getElementById("menu-box");
    const authBox = document.getElementById("auth-box");
    if (menuBox) menuBox.style.display = "none";
    if (authBox) authBox.style.display = "none";
    startGame(mode);
  };

  async function enterSummary() {
    setScreen("SUMMARY");
    if (scoreSubmittedForRun) return;
    scoreSubmittedForRun = true;

    const client = window.leaderboardClient;
    if (!client) return;

    masterySummary.status = "saving";
    try {
      const res = await client.submitMasteryRound(
        currentGameMode,
        roundResults,
        score,
        gameCountries.length
      );
      if (res) {
        masterySummary = {
          status: "done",
          gainedStars: res.gainedStars,
          savedStars: res.savedStars,
          masteryScore: res.masteryScore,
          masteredItems: res.masteredItems,
          totalItems: res.totalItems,
        };
      } else {
        masterySummary.status = "done";
      }
    } catch (err) {
      console.error("Failed to submit quiz mastery:", err);
      masterySummary.status = "done";
    }
  }

  p.setup = () => {
    const layer = document.getElementById("game-layer");
    if (!layer) return;

    const c = p.createCanvas(800, 600);
    c.parent("game-layer");
    initCountriesData();
    initGreetingBubbles();

    for (let i = 0; i < 40; i++) {
      bgParticles.push({
        x: p.random(p.width),
        y: p.random(p.height),
        size: p.random(2, 6),
        speed: p.random(0.2, 0.8),
        alpha: p.random(50, 150),
      });
    }

    bgController.setActive(currentScreen === "MENU");
    syncMenuOverlay();
    loadAllFlags();
    bgMusic.start();
  };

  function loadAllFlags() {
    for (const country of countriesData) {
      const url = `https://flagcdn.com/w320/${country.code}.png`;
      p.loadImage(
        url,
        (img) => {
          flagImages[country.code] = img;
          const activeItem = gameCountries[currentIndex];
          if (
            currentScreen === "GAME" &&
            currentGameMode === 1 &&
            activeItem?.code === country.code
          ) {
            triggerSingleFlagUnfurl(country.code);
          }
        },
        () => {
          console.log(`Failed to load flag for ${country.name}`);
        }
      );
    }
  }

  p.draw = () => {
    if (currentScreen === "MENU") {
      p.clear();
    } else if (currentScreen === "GAME") {
      drawBackground();
      drawGame();
      drawFullscreenFlagUnfurl();
      drawFullscreenCityReveal();
    } else if (currentScreen === "SUMMARY") {
      drawBackground();
      drawSummary();
    }
  };

  function drawBackground() {
    if (currentScreen === "GAME") {
      if (currentGameMode === 1) {
        p.background(15, 39, 86);
      } else if (currentGameMode === 2) {
        p.background(15, 68, 49);
      } else if (currentGameMode === 3) {
        p.background(98, 76, 14);
      } else {
        p.background(15, 23, 42);
      }
    } else {
      p.background(15, 23, 42);
    }

    p.noStroke();
    if (currentScreen === "GAME" && currentGameMode === 1) {
      p.fill(30, 78, 158, 155);
      p.ellipse(p.width * 0.2, p.height * 0.3, 400, 400);
      p.fill(56, 132, 224, 85);
      p.ellipse(p.width * 0.8, p.height * 0.7, 500, 500);
    } else if (currentScreen === "GAME" && currentGameMode === 2) {
      p.fill(26, 112, 79, 155);
      p.ellipse(p.width * 0.2, p.height * 0.3, 400, 400);
      p.fill(52, 168, 118, 85);
      p.ellipse(p.width * 0.8, p.height * 0.7, 500, 500);
    } else if (currentScreen === "GAME" && currentGameMode === 3) {
      p.fill(158, 122, 22, 155);
      p.ellipse(p.width * 0.2, p.height * 0.3, 400, 400);
      p.fill(225, 179, 44, 85);
      p.ellipse(p.width * 0.8, p.height * 0.7, 500, 500);
      drawGreetingBubbles();
    } else {
      p.fill(30, 41, 59, 150);
      p.ellipse(p.width * 0.2, p.height * 0.3, 400, 400);
      p.fill(51, 65, 85, 80);
      p.ellipse(p.width * 0.8, p.height * 0.7, 500, 500);
    }

    for (const pt of bgParticles) {
      p.fill(255, 255, 255, pt.alpha);
      p.ellipse(pt.x, pt.y, pt.size);
      pt.y -= pt.speed;
      if (pt.y < 0) pt.y = p.height;
    }
  }

  function drawGame() {
    const item = gameCountries[currentIndex];
    if (!item) return;

    p.fill(30, 41, 59, 230);
    p.stroke(51, 65, 85);
    p.strokeWeight(2);
    p.rect(20, 15, p.width - 40, 55, 12);

    drawCustomButton(
      "⬅ Menu",
      35,
      25,
      90,
      35,
      p.color(71, 85, 105),
      p.color(100, 116, 139),
      () => setScreen("MENU")
    );

    p.fill(255);
    p.noStroke();
    p.textSize(15);
    p.textStyle(p.BOLD);
    p.textAlign(p.LEFT, p.CENTER);
    p.text(`Question ${currentIndex + 1} / ${gameCountries.length}`, 140, 42);

    drawCustomButton(
      bgMusic.enabled ? "🔊" : "🔇",
      p.width - 185,
      25,
      46,
      35,
      bgMusic.enabled ? p.color(30, 64, 175) : p.color(71, 85, 105),
      bgMusic.enabled ? p.color(37, 99, 235) : p.color(100, 116, 139),
      () => bgMusic.toggle()
    );

    p.textAlign(p.RIGHT, p.CENTER);
    p.fill(52, 211, 153);
    p.text(`Score: ${score}`, p.width - 38, 42);

    const cardX = p.width / 2 - 260;
    const cardY = currentGameMode === 2 ? 82 : 90;
    const cardW = 520;
    const cardH = currentGameMode === 2 ? 178 : 160;
    p.fill(30, 41, 59, 200);
    p.stroke(51, 65, 85);
    p.strokeWeight(2);
    p.rect(cardX, cardY, cardW, cardH, 16);

    p.textAlign(p.CENTER, p.CENTER);
    p.textSize(20);
    p.fill(255);
    p.textStyle(p.BOLD);

    if (currentGameMode === 1) {
      p.text("Which country does this flag belong to?", p.width / 2, 115);
      drawRealFlag(item, p.width / 2 - 100, 135, 200, 105);
    } else if (currentGameMode === 2) {
      p.textSize(17);
      p.text("What is the capital city of:", p.width / 2, 102);
      p.textSize(22);
      p.fill(56, 189, 248);
      p.text(`${item.name}`, p.width / 2, 128);
      drawCapitalSilhouette(item, p.width / 2 - 230, 146, 460, 106);
    } else if (currentGameMode === 3) {
      p.text("How do you say 'Hello' in:", p.width / 2, 120);
      p.textSize(26);
      p.fill(244, 114, 182);
      p.text(`${item.name} (${item.lang})?`, p.width / 2, 175);

      if (isAnswered) {
        drawGreetingPassportStamp(item, cardX + cardW, cardY);
      }
    }

    const startY = 275;
    for (let i = 0; i < options.length; i++) {
      const btnX = p.width / 2 - 210;
      const btnY = startY + i * 58;
      const btnW = 420;
      const btnH = 48;

      let btnColor = p.color(45, 55, 72);
      let hoverColor = p.color(74, 85, 104);
      const textColor = p.color(255);

      if (isAnswered) {
        if (options[i] === getCorrectAnswer(item)) {
          btnColor = p.color(16, 185, 129);
          hoverColor = p.color(16, 185, 129);
        } else if (i === selectedOption) {
          btnColor = p.color(239, 68, 68);
          hoverColor = p.color(239, 68, 68);
        } else {
          btnColor = p.color(30, 41, 59, 100);
          hoverColor = p.color(30, 41, 59, 100);
        }
      }

      drawAnswerButton(
        options[i],
        btnX,
        btnY,
        btnW,
        btnH,
        btnColor,
        hoverColor,
        textColor,
        () => selectAnswer(i)
      );
    }

    if (isAnswered && currentGameMode === 3) {
      drawActionButton(
        "🔊 Repeat Audio",
        p.width / 2 - 190,
        532,
        200,
        45,
        p.color(236, 72, 153),
        p.color(244, 114, 182),
        () => speakText(item.hello, item.langCode)
      );
    }

    if (isAnswered) {
      const nextBtnX = currentGameMode === 3 ? p.width / 2 + 20 : p.width / 2 - 85;
      drawActionButton(
        "Next Question ➔",
        nextBtnX,
        532,
        170,
        45,
        p.color(14, 165, 233),
        p.color(56, 189, 248),
        nextQuestion
      );
    }
  }

  function drawSummary() {
    p.textAlign(p.CENTER, p.CENTER);
    p.fill(30, 41, 59, 230);
    p.stroke(51, 65, 85);
    p.strokeWeight(2);
    p.rect(p.width / 2 - 235, 105, 470, 390, 20);

    p.fill(255);
    p.textSize(30);
    p.textStyle(p.BOLD);
    p.text("🎉 Game Over! 🎉", p.width / 2, 152);

    p.textSize(21);
    p.fill(226, 232, 240);
    p.text(`Final Score: ${score} / ${gameCountries.length}`, p.width / 2, 202);

    const percentage = Math.round((score / gameCountries.length) * 100);
    p.textSize(18);
    p.fill(52, 211, 153);
    p.text(`Accuracy: ${percentage}%`, p.width / 2, 236);

    p.fill(15, 23, 42, 210);
    p.stroke(71, 85, 105);
    p.strokeWeight(1.5);
    p.rect(p.width / 2 - 195, 265, 390, 112, 14);

    p.noStroke();
    if (masterySummary.status === "saving") {
      p.fill(148, 163, 184);
      p.textSize(16);
      p.text("Ukládám mistrovství...", p.width / 2, 321);
    } else {
      p.fill(250, 204, 21);
      p.textSize(20);
      p.text(`+${masterySummary.gainedStars} ★ earned`, p.width / 2 - 95, 302);

      p.fill(56, 189, 248);
      p.text(`🛡 ${masterySummary.savedStars} ★ saved`, p.width / 2 + 95, 302);

      p.fill(203, 213, 225);
      p.textSize(15);
      if (masterySummary.masteryScore !== null) {
        p.text(
          `Mastery: ${masterySummary.masteryScore} / 450 ★  (${masterySummary.masteredItems}/${masterySummary.totalItems} earned)`,
          p.width / 2,
          345
        );
      } else {
        p.text("Log in to save your mastery", p.width / 2, 345);
      }
    }

    drawActionButton(
      "Back to Main Menu",
      p.width / 2 - 130,
      415,
      260,
      50,
      p.color(56, 189, 248),
      p.color(129, 140, 248),
      () => setScreen("MENU")
    );
  }

  function loadQuestion() {
    isAnswered = false;
    selectedOption = null;
    isSpeakingHello = false;
    lastAnswerStamp.active = false;
    const current = gameCountries[currentIndex];
    const correct = getCorrectAnswer(current);

    if (currentGameMode === 1 && current?.code) {
      triggerSingleFlagUnfurl(current.code);
    } else if (currentGameMode === 2 && current) {
      triggerCityFogReveal(current);
    }

    let pool = countriesData
      .map((c) => getCorrectAnswer(c))
      .filter((ans) => ans !== correct);
    pool = p.shuffle(pool);
    options = p.shuffle([correct, pool[0], pool[1], pool[2]]);
  }

  function getCorrectAnswer(country) {
    if (currentGameMode === 1) return country.name;
    if (currentGameMode === 2) return country.capital;
    return country.hello;
  }

  function selectAnswer(index) {
    if (isAnswered) return;
    selectedOption = index;
    isAnswered = true;
    const current = gameCountries[currentIndex];
    const isCorrect = options[index] === getCorrectAnswer(current);
    if (isCorrect) score++;
    roundResults.push({ code: current.code, correct: isCorrect });
    if (currentGameMode === 3) {
      lastAnswerStamp = {
        active: true,
        correct: isCorrect,
        startMs: p.millis(),
        angle: p.random(-0.22, -0.09),
      };
      speakText(current.hello, current.langCode);
    }
  }

  function nextQuestion() {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    isSpeakingHello = false;
    currentIndex++;
    if (currentIndex < gameCountries.length) loadQuestion();
    else enterSummary();
  }

  function speakText(text, langCode) {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = langCode || "en-US";
      isSpeakingHello = true;
      utterance.onend = () => {
        isSpeakingHello = false;
      };
      utterance.onerror = () => {
        isSpeakingHello = false;
      };
      window.speechSynthesis.speak(utterance);
    }
  }

  function isHover(x, y, w, h) {
    return p.mouseX > x && p.mouseX < x + w && p.mouseY > y && p.mouseY < y + h;
  }

  function drawCustomButton(label, x, y, w, h, baseColor, hoverColor, onClick) {
    const hover = isHover(x, y, w, h);
    p.noStroke();
    p.fill(hover ? hoverColor : baseColor);
    p.rect(x, y, w, h, 10);

    p.fill(255);
    p.textSize(14);
    p.textStyle(p.BOLD);
    p.textAlign(p.CENTER, p.CENTER);
    p.text(label, x + w / 2, y + h / 2);

    if (hover && p.mouseIsPressed && !buttonClickLock) {
      buttonClickLock = true;
      bgMusic.start();
      onClick();
    }
  }

  function drawAnswerButton(label, x, y, w, h, baseColor, hoverColor, textColor, onClick) {
    const hover = isHover(x, y, w, h);
    p.stroke(51, 65, 85);
    p.strokeWeight(1.5);
    p.fill(hover && !isAnswered ? hoverColor : baseColor);
    p.rect(x, y, w, h, 12);

    p.noStroke();
    p.fill(textColor);
    p.textSize(16);
    p.textStyle(p.BOLD);
    p.textAlign(p.CENTER, p.CENTER);
    p.text(label, x + w / 2, y + h / 2);

    if (hover && p.mouseIsPressed && !buttonClickLock && !isAnswered) {
      buttonClickLock = true;
      bgMusic.start();
      onClick();
    }
  }

  function drawActionButton(label, x, y, w, h, baseColor, hoverColor, onClick) {
    const hover = isHover(x, y, w, h);
    p.noStroke();
    p.fill(hover ? hoverColor : baseColor);
    p.rect(x, y, w, h, 12);

    p.fill(15, 23, 42);
    p.textSize(16);
    p.textStyle(p.BOLD);
    p.textAlign(p.CENTER, p.CENTER);
    p.text(label, x + w / 2, y + h / 2);

    if (hover && p.mouseIsPressed && !buttonClickLock) {
      buttonClickLock = true;
      bgMusic.start();
      onClick();
    }
  }

  p.mouseReleased = () => {
    buttonClickLock = false;
  };

  function drawRealFlag(c, x, y, w, h) {
    p.push();
    p.stroke(51, 65, 85);
    p.strokeWeight(2);
    p.fill(255);
    p.rect(x, y, w, h, 8);

    const img = flagImages[c.code];
    if (img) {
      const innerX = x + 3;
      const innerY = y + 3;
      const innerW = w - 6;
      const innerH = h - 6;

      let progress = 1;
      let waveAmp = 0;
      if (singleFlagUnfurl.active && singleFlagUnfurl.code === c.code) {
        const rawT = (p.millis() - singleFlagUnfurl.startMs) / singleFlagUnfurl.durationMs;
        if (rawT >= 1) {
          singleFlagUnfurl.active = false;
          progress = 1;
        } else {
          const state = computeUnfurlState(rawT);
          progress = state.unfurl;
          waveAmp = state.waveAmp * 0.25;
        }
      }

      p.drawingContext.save();
      drawRoundedPillRect(p.drawingContext, innerX, innerY, innerW, innerH, 6);
      p.drawingContext.clip();

      drawClothFlagStrips(img, innerX, innerY, innerW, innerH, progress, p.millis() * 0.001, waveAmp, 1);

      p.drawingContext.restore();
    } else {
      p.noStroke();
      p.fill(148, 163, 184);
      p.textSize(14);
      p.textStyle(p.NORMAL);
      p.textAlign(p.CENTER, p.CENTER);
      p.text("Loading flag...", x + w / 2, y + h / 2);
    }
    p.pop();
  }

  function initCountriesData() {
    countriesData = [
      { name: "Czech Republic", capital: "Prague", hello: "Dobrý den", lang: "Czech", langCode: "cs-CZ", code: "cz" },
      { name: "Germany", capital: "Berlin", hello: "Guten Tag", lang: "German", langCode: "de-DE", code: "de" },
      { name: "France", capital: "Paris", hello: "Bonjour", lang: "French", langCode: "fr-FR", code: "fr" },
      { name: "Italy", capital: "Rome", hello: "Buongiorno", lang: "Italian", langCode: "it-IT", code: "it" },
      { name: "Spain", capital: "Madrid", hello: "Hola", lang: "Spanish", langCode: "es-ES", code: "es" },
      { name: "Poland", capital: "Warsaw", hello: "Dzień dobry", lang: "Polish", langCode: "pl-PL", code: "pl" },
      { name: "Ukraine", capital: "Kyiv", hello: "Dobryj den", lang: "Ukrainian", langCode: "uk-UA", code: "ua" },
      { name: "Greece", capital: "Athens", hello: "Yassas", lang: "Greek", langCode: "el-GR", code: "gr" },
      { name: "Sweden", capital: "Stockholm", hello: "Hej", lang: "Swedish", langCode: "sv-SE", code: "se" },
      { name: "Netherlands", capital: "Amsterdam", hello: "Goedendag", lang: "Dutch", langCode: "nl-NL", code: "nl" },
      { name: "Japan", capital: "Tokyo", hello: "Konnichiwa", lang: "Japanese", langCode: "ja-JP", code: "jp" },
      { name: "China", capital: "Beijing", hello: "Nǐ hǎo", lang: "Mandarin", langCode: "zh-CN", code: "cn" },
      { name: "India", capital: "New Delhi", hello: "Namaste", lang: "Hindi", langCode: "hi-IN", code: "in" },
      { name: "South Korea", capital: "Seoul", hello: "Annyeonghaseyo", lang: "Korean", langCode: "ko-KR", code: "kr" },
      { name: "Vietnam", capital: "Hanoi", hello: "Xin chào", lang: "Vietnamese", langCode: "vi-VN", code: "vn" },
      { name: "Thailand", capital: "Bangkok", hello: "Sawatdee", lang: "Thai", langCode: "th-TH", code: "th" },
      { name: "Turkey", capital: "Ankara", hello: "Merhaba", lang: "Turkish", langCode: "tr-TR", code: "tr" },
      { name: "Israel", capital: "Jerusalem", hello: "Shalom", lang: "Hebrew", langCode: "he-IL", code: "il" },
      { name: "Indonesia", capital: "Jakarta", hello: "Selamat siang", lang: "Indonesian", langCode: "id-ID", code: "id" },
      { name: "Saudi Arabia", capital: "Riyadh", hello: "Marhaban", lang: "Arabic", langCode: "ar-SA", code: "sa" },
      { name: "Egypt", capital: "Cairo", hello: "Marhaban", lang: "Arabic", langCode: "ar-EG", code: "eg" },
      { name: "Nigeria", capital: "Abuja", hello: "E kaaro", lang: "Yoruba", langCode: "en-NG", code: "ng" },
      { name: "South Africa", capital: "Pretoria", hello: "Sawubona", lang: "Zulu", langCode: "en-ZA", code: "za" },
      { name: "Kenya", capital: "Nairobi", hello: "Jambo", lang: "Swahili", langCode: "sw-KE", code: "ke" },
      { name: "Morocco", capital: "Rabat", hello: "Salam alaikum", lang: "Arabic", langCode: "ar-MA", code: "ma" },
      { name: "Ethiopia", capital: "Addis Ababa", hello: "Tadiyas", lang: "Amharic", langCode: "am-ET", code: "et" },
      { name: "Ghana", capital: "Accra", hello: "Ete sen", lang: "Twi", langCode: "en-GH", code: "gh" },
      { name: "Algeria", capital: "Algiers", hello: "Marhaban", lang: "Arabic", langCode: "ar-DZ", code: "dz" },
      { name: "Senegal", capital: "Dakar", hello: "Nga def", lang: "Wolof", langCode: "fr-SN", code: "sn" },
      { name: "Madagascar", capital: "Antananarivo", hello: "Manahoana", lang: "Malagasy", langCode: "mg-MG", code: "mg" },
      { name: "United States", capital: "Washington D.C.", hello: "Hello", lang: "English", langCode: "en-US", code: "us" },
      { name: "Canada", capital: "Ottawa", hello: "Hello", lang: "English", langCode: "en-CA", code: "ca" },
      { name: "Mexico", capital: "Mexico City", hello: "Hola", lang: "Spanish", langCode: "es-MX", code: "mx" },
      { name: "Brazil", capital: "Brasília", hello: "Olá", lang: "Portuguese", langCode: "pt-BR", code: "br" },
      { name: "Argentina", capital: "Buenos Aires", hello: "Hola", lang: "Spanish", langCode: "es-AR", code: "ar" },
      { name: "Colombia", capital: "Bogotá", hello: "Hola", lang: "Spanish", langCode: "es-CO", code: "co" },
      { name: "Peru", capital: "Lima", hello: "Hola", lang: "Spanish", langCode: "es-PE", code: "pe" },
      { name: "Chile", capital: "Santiago", hello: "Hola", lang: "Spanish", langCode: "es-CL", code: "cl" },
      { name: "Cuba", capital: "Havana", hello: "Hola", lang: "Spanish", langCode: "es-CU", code: "cu" },
      { name: "Jamaica", capital: "Kingston", hello: "Wah gwaan", lang: "Patois", langCode: "en-JM", code: "jm" },
      { name: "Australia", capital: "Canberra", hello: "G'day", lang: "English", langCode: "en-AU", code: "au" },
      { name: "New Zealand", capital: "Wellington", hello: "Kia ora", lang: "Māori", langCode: "mi-NZ", code: "nz" },
      { name: "Fiji", capital: "Suva", hello: "Bula", lang: "Fijian", langCode: "en-FJ", code: "fj" },
      { name: "Samoa", capital: "Apia", hello: "Talofa", lang: "Samoan", langCode: "sm-WS", code: "ws" },
      { name: "Tonga", capital: "Nuku'alofa", hello: "Malo e lelei", lang: "Tongan", langCode: "en-TO", code: "to" },
      { name: "Vanuatu", capital: "Port Vila", hello: "Halo", lang: "Bislama", langCode: "en-VU", code: "vu" },
      { name: "Papua New Guinea", capital: "Port Moresby", hello: "Avuxeni", lang: "Tok Pisin", langCode: "en-PG", code: "pg" },
      { name: "Palau", capital: "Ngerulmud", hello: "Alii", lang: "Palauan", langCode: "en-PW", code: "pw" },
      { name: "Solomon Islands", capital: "Honiara", hello: "Halo", lang: "Pijin", langCode: "en-SB", code: "sb" },
      { name: "Micronesia", capital: "Palikir", hello: "Kaselehlie", lang: "Pohnpeian", langCode: "en-FM", code: "fm" },
    ];
  }
};

new p5(gameSketch);
