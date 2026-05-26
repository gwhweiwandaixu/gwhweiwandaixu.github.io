let offscreenCanvas = null;
let ctx = null;

export function initTextSampler() {
  offscreenCanvas = document.createElement('canvas');
  ctx = offscreenCanvas.getContext('2d');
}

export function sampleText(text, fontSize = 120) {
  if (!ctx) throw new Error('Call initTextSampler() first');

  // Use a larger canvas for better text resolution
  const charCount = text.length;
  const width = charCount * fontSize + fontSize;  // extra padding
  const height = fontSize * 1.4;

  offscreenCanvas.width = width;
  offscreenCanvas.height = height;

  // Black background
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, width, height);

  // White text centered — use system Chinese fonts
  ctx.fillStyle = '#ffffff';
  ctx.font = `bold ${fontSize}px "Microsoft YaHei", "SimHei", "PingFang SC", "Noto Sans SC", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, width / 2, height / 2);

  const imageData = ctx.getImageData(0, 0, width, height);
  const pixels = imageData.data;

  // Collect white pixels (R > 128, since both black bg and white text have alpha=255)
  const whitePixels = [];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (y * width + x) * 4;
      // Check red channel brightness — white text = 255, black bg = 0
      if (pixels[idx] > 128) {
        whitePixels.push({ x, y });
      }
    }
  }

  const targetCount = 8000;
  const totalWhite = whitePixels.length;

  // Map positions to 3D space centered on origin
  const scaleX = 10;
  const scaleY = scaleX * (height / width);

  const positions = new Float32Array(targetCount * 3);
  let pi = 0;

  if (totalWhite >= targetCount) {
    // Downsample: evenly pick targetCount pixels
    const stride = totalWhite / targetCount;
    for (let j = 0; j < targetCount; j++) {
      const idx = Math.floor(j * stride);
      const px = whitePixels[idx];
      positions[pi * 3]     = (px.x / width - 0.5) * scaleX;
      positions[pi * 3 + 1] = (0.5 - px.y / height) * scaleY;
      positions[pi * 3 + 2] = (Math.random() - 0.5) * 0.5;
      pi++;
    }
  } else {
    // Use all white pixels, then duplicate with slight offsets
    for (let j = 0; j < totalWhite; j++) {
      const px = whitePixels[j];
      positions[pi * 3]     = (px.x / width - 0.5) * scaleX;
      positions[pi * 3 + 1] = (0.5 - px.y / height) * scaleY;
      positions[pi * 3 + 2] = (Math.random() - 0.5) * 0.5;
      pi++;
    }
    // Duplicate with small jitter to fill remaining slots
    while (pi < targetCount) {
      const src = Math.floor(Math.random() * totalWhite);
      const px = whitePixels[src];
      positions[pi * 3]     = (px.x / width - 0.5) * scaleX + (Math.random() - 0.5) * 0.15;
      positions[pi * 3 + 1] = (0.5 - px.y / height) * scaleY + (Math.random() - 0.5) * 0.15;
      positions[pi * 3 + 2] = (Math.random() - 0.5) * 0.5;
      pi++;
    }
  }

  return { positions, pointCount: pi, totalWhite, width, height };
}
