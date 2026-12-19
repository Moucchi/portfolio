import { gsap } from 'gsap';

const cellWidth = 6;
const cellHeight = 10;
const reach = 0.17;
const driftPhases = 101;

interface Cursor {
  x: number;
  y: number;
  strength: number;
}

function createLayer(image: HTMLImageElement, canvas: HTMLCanvasElement) {
  const { naturalWidth: width, naturalHeight: height } = image;
  if (!width || !height) return;
  const source = document.createElement('canvas');
  const ink = source.getContext('2d');
  const ctx = canvas.getContext('2d');
  if (!ink || !ctx) return;

  source.width = width;
  source.height = height;
  ink.drawImage(image, 0, 0, width, height);
  const size = Math.max(width, height);
  const radius = size * reach;
  canvas.width = canvas.height = Math.round(size * 1.2);
  const left = Math.round((canvas.width - width) / 2);
  const top = Math.round((canvas.height - height) / 2);
  const driftX = new Float32Array(driftPhases);
  const driftY = new Float32Array(driftPhases);

  return (cursor: Cursor, seconds: number) => {
    const cx = (cursor.x - 0.5) * size + width / 2;
    const cy = (cursor.y - 0.5) * size + height / 2;
    const x0 = Math.max(0, Math.floor((cx - radius) / cellWidth) * cellWidth);
    const x1 = Math.min(width, Math.ceil((cx + radius) / cellWidth) * cellWidth);
    const y0 = Math.max(0, Math.floor((cy - radius) / cellHeight) * cellHeight);
    const y1 = Math.min(height, Math.ceil((cy + radius) / cellHeight) * cellHeight);

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(source, left, top);
    if (x0 >= x1 || y0 >= y1) return;
    for (let i = 0; i < driftPhases; i++) {
      const phase = i * 2.4;
      driftX[i] = Math.sin(phase + seconds * (1.6 + (i % 9) * 0.23));
      driftY[i] = Math.cos(phase + seconds * (2.1 + (i % 7) * 0.28));
    }
    ctx.clearRect(left + x0, top + y0, x1 - x0, y1 - y0);
    for (let y = y0; y < y1; y += cellHeight) {
      for (let x = x0; x < x1; x += cellWidth) {
        const dx = x + cellWidth / 2 - cx;
        const dy = y + cellHeight / 2 - cy;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const falloff = Math.max(0, 1 - distance / radius);
        const seed = (x * 31 + y * 17 + x * y) % driftPhases;
        const spread = (seed - 50) / 70;
        const force = radius * falloff ** 2 * cursor.strength;
        const push = (force * (0.12 + (seed % 19) / 24)) / Math.max(1, distance);
        const drift = force * 0.26;
        const destX =
          left + x + Math.round((dx - dy * spread) * push + (driftX[seed] ?? 0) * drift);
        const destY = top + y + Math.round((dy + dx * spread) * push + (driftY[seed] ?? 0) * drift);
        ctx.drawImage(source, x, y, cellWidth, cellHeight, destX, destY, cellWidth, cellHeight);
      }
    }
  };
}

export function watchScatter(
  host: HTMLElement,
  image: HTMLImageElement,
  canvas: HTMLCanvasElement,
  motion: MediaQueryList,
): () => void {
  const events = new AbortController();
  const options = { passive: true, signal: events.signal };
  const cursor: Cursor = { x: 0, y: 0, strength: 0 };
  const target = { ...cursor };
  let draw: ReturnType<typeof createLayer>;
  let lastPaint = -Infinity;

  function reset() {
    if (!draw) return;
    gsap.ticker.remove(frame);
    host.classList.remove('scattering');
    draw = undefined;
    lastPaint = -Infinity;
    canvas.width = canvas.height = 0;
    cursor.strength = target.strength = 0;
  }

  function frame(time: number, delta: number) {
    if (!draw) return;
    const blend = 1 - Math.exp(-delta / (target.strength ? 48 : 85));
    cursor.x += (target.x - cursor.x) * blend;
    cursor.y += (target.y - cursor.y) * blend;
    cursor.strength += (target.strength - cursor.strength) * blend;
    if (!target.strength && cursor.strength < 0.001) return reset();
    const hovering =
      Math.max(
        Math.abs(target.x - cursor.x),
        Math.abs(target.y - cursor.y),
        Math.abs(target.strength - cursor.strength),
      ) < 0.001;
    if (hovering && time - lastPaint < 0.032) return;
    draw(cursor, time);
    if (lastPaint === -Infinity) host.classList.add('scattering');
    lastPaint = time;
  }

  function aim(event: PointerEvent) {
    if (motion.matches || event.pointerType === 'touch' || !image.complete) return;
    const bounds = host.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const x = (event.clientX - bounds.left) / bounds.width;
    const y = (event.clientY - bounds.top) / bounds.height;
    const size = Math.max(image.naturalWidth, image.naturalHeight);
    if (
      !size ||
      Math.abs(x - 0.5) > image.naturalWidth / (2 * size) + reach ||
      Math.abs(y - 0.5) > image.naturalHeight / (2 * size) + reach
    )
      return leave();
    target.x = x;
    target.y = y;
    target.strength = 1;
    if (draw) return;
    draw = createLayer(image, canvas);
    if (!draw) return;
    cursor.x = x;
    cursor.y = y;
    gsap.ticker.add(frame);
  }

  function leave() {
    target.strength = 0;
  }

  host.addEventListener('pointerenter', aim, options);
  host.addEventListener('pointermove', aim, options);
  host.addEventListener('pointerleave', leave, options);
  host.addEventListener('pointercancel', leave, options);
  motion.addEventListener('change', reset, options);
  image.addEventListener('load', reset, options);
  document.addEventListener('visibilitychange', reset, options);
  window.addEventListener('resize', reset, options);
  window.addEventListener('blur', reset, options);
  return () => {
    events.abort();
    reset();
  };
}
