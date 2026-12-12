// sequence-reel.js — 120-Frame Optical Flipbook Canvas (Apple / Streets of Punk Pattern)
// Quantized frame repainting · Center-60% mobile-safe framing · Real middle-frame <img> fallback behind canvas

const PLATES = [
  {
    src: '/images/lasttower.png',
    title: '01. Last Tower',
    desc: 'Mossy alley walls and a solitary relay spire rising under plum-violet night sky.',
  },
  {
    src: '/images/mindspace.png',
    title: '02. Mindspace',
    desc: 'Swirling violet haze colliding with fractured monochrome static along a fault line.',
  },
  {
    src: '/images/Dawning%20sunset.png',
    title: '03. Dawning Sunset',
    desc: 'A solitary vessel adrift beneath muted ochre twilight and coastal cliffs.',
  },
  {
    src: '/images/Murmuration.png',
    title: '04. Murmuration',
    desc: 'Drifting flocks suspended in slanting rain above coastal grass.',
  },
  {
    src: '/images/ever%20lasting%20paradise%202.png',
    title: '05. Everlasting Paradise',
    desc: 'An overturned rowboat, flooded canopy trees, and two distant figures walking the shore.',
  },
];

export const FRAME_COUNT = 120;

export function createSequenceReel({ canvas, titleEl, descEl, counterEl, sliderEl }) {
  if (!canvas) return { setProgress: () => {}, destroy: () => {} };
  const ctx = canvas.getContext('2d');
  if (!ctx) return { setProgress: () => {}, destroy: () => {} };

  const images = PLATES.map((p) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = p.src;
    return img;
  });

  let w = 1280;
  let h = 720;
  let lastDrawnFrame = -1;
  let currentFrame = 0;

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = Math.max(320, Math.round(rect.width * dpr));
    h = Math.max(200, Math.round(rect.height * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    draw(currentFrame, true);
  }

  function drawCover(img, zoom, offsetX, offsetY, alpha) {
    if (!img || !img.complete || !img.naturalWidth) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    const cRatio = w / h;
    const iRatio = img.naturalWidth / img.naturalHeight;
    let dw = w;
    let dh = h;
    if (iRatio > cRatio) {
      dh = h * zoom;
      dw = dh * iRatio;
    } else {
      dw = w * zoom;
      dh = dw / iRatio;
    }
    // Keep subject anchored within the center 60% safe frame for portrait phones
    const x = (w - dw) * 0.5 + offsetX;
    const y = (h - dh) * 0.5 + offsetY;
    ctx.drawImage(img, x, y, dw, dh);
    ctx.restore();
  }

  function draw(frameIndex, force = false) {
    const clamped = Math.max(0, Math.min(FRAME_COUNT - 1, Math.floor(frameIndex)));
    if (clamped === lastDrawnFrame && !force) return;
    lastDrawnFrame = clamped;
    currentFrame = clamped;

    const p = clamped / (FRAME_COUNT - 1);
    const segments = PLATES.length - 1;
    const scaled = p * segments;
    const idxA = Math.min(segments - 1, Math.floor(scaled));
    const idxB = Math.min(PLATES.length - 1, idxA + 1);
    const t = scaled - idxA;
    const smoothT = t * t * (3 - 2 * t);

    ctx.fillStyle = '#050507';
    ctx.fillRect(0, 0, w, h);

    const zoomA = 1.03 + t * 0.13;
    const zoomB = 1.16 - t * 0.13;
    const driftX = Math.sin(p * Math.PI * 2) * w * 0.014;
    const driftY = (p - 0.5) * -h * 0.025;

    drawCover(images[idxA], zoomA, driftX, driftY, 1 - smoothT);
    drawCover(images[idxB], zoomB, -driftX * 0.6, driftY * 0.7, smoothT);

    // Subtle iris opening across initial frames
    if (clamped < 12) {
      const k = clamped / 12;
      const rad = Math.hypot(w, h) * (0.24 + k * 0.5);
      const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, rad * 0.4, w * 0.5, h * 0.5, rad);
      grad.addColorStop(0, 'rgba(5,5,7,0)');
      grad.addColorStop(1, `rgba(5,5,7,${(1 - k) * 0.88})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);
    }

    // Readability scrim at lower edge
    const scrim = ctx.createLinearGradient(0, h * 0.55, 0, h);
    scrim.addColorStop(0, 'rgba(7,7,9,0)');
    scrim.addColorStop(1, 'rgba(7,7,9,0.86)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, h * 0.55, w, h * 0.45);

    const activePlate = PLATES[Math.min(PLATES.length - 1, Math.floor(p * PLATES.length))];
    if (titleEl && titleEl.textContent !== activePlate.title) {
      titleEl.textContent = activePlate.title;
    }
    if (descEl && descEl.textContent !== activePlate.desc) {
      descEl.textContent = activePlate.desc;
    }
    if (counterEl) {
      counterEl.textContent = `Frame ${String(clamped + 1).padStart(3, '0')} / ${FRAME_COUNT}`;
    }
    if (sliderEl && document.activeElement !== sliderEl) {
      sliderEl.value = String(clamped);
    }
  }

  images.forEach((img) => {
    img.addEventListener('load', () => draw(currentFrame, true));
  });

  if (sliderEl) {
    sliderEl.max = String(FRAME_COUNT - 1);
    sliderEl.addEventListener('input', (e) => {
      draw(Number(e.target.value), true);
    });
  }

  window.addEventListener('resize', resize, { passive: true });
  resize();

  return {
    setProgress(progress) {
      const clampedP = Math.max(0, Math.min(1, progress));
      draw(Math.min(FRAME_COUNT - 1, Math.floor(clampedP * FRAME_COUNT)));
    },
    destroy() {
      window.removeEventListener('resize', resize);
    },
  };
}
