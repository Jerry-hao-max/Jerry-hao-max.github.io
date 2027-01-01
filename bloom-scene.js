const columns = 8;
const frameRate = 12;
const firstTime = 4 / 3;
const lastFrame = 67;
const clamp = value => Math.max(0, Math.min(1, value));

export async function loadFlower() {
  const atlas = new Image();
  atlas.src = new URL('./assets/chrysanthemum.webp', import.meta.url);
  await atlas.decode();
  const tile = atlas.naturalWidth / columns;
  if (!Number.isInteger(tile) || atlas.naturalHeight !== Math.ceil((lastFrame + 1) / columns) * tile) {
    throw new Error('Unexpected chrysanthemum atlas dimensions');
  }

  return function paintFlower(ctx, time, cx, cy, diameter, elapsed) {
    if (time < firstTime || time >= 6.94) return;
    // During the narrative hold, sample surrounding Blender poses and keep breathing on wall time.
    const hold = time >= 3.14 && time <= 3.55
      ? Math.min(1, (time - 3.14) / .12, (3.55 - time) / .13)
      : 0;
    const breath = Math.sin(elapsed * Math.PI * 1.3);
    const poseTime = time + Math.max(0, hold) * .105 * breath;
    const sample = Math.max(0, Math.min(lastFrame, (poseTime - firstTime) * frameRate));
    const index = Math.floor(sample);
    const blend = sample - index;
    const opacity = clamp((time - firstTime) / .22) * (1 - clamp((time - 6.66) / .28));
    const size = diameter * (1 + .018 * breath * hold);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(.011 * breath * hold);
    ctx.globalCompositeOperation = 'lighter';
    function paint(frame, weight) {
      if (weight <= .005) return;
      ctx.globalAlpha = opacity * weight;
      ctx.drawImage(atlas, (frame % columns) * tile, Math.floor(frame / columns) * tile, tile, tile,
        -size / 2, -size / 2, size, size);
    }
    paint(index, 1 - blend);
    if (index < lastFrame) paint(index + 1, blend);
    ctx.restore();
  };
}
