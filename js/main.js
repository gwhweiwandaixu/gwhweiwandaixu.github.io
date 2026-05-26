// Version A orchestrator: Particle background + gesture interaction
import { setupCamera, startCamera } from './camera.js';
import { createHandTracker, startTracking } from './hand-tracker.js';
import { processGestureInput, setModeChangeHandler, getState, MODES } from './state-manager.js';
import { initTextSampler, sampleText } from './text-sampler.js';
import {
  createParticleSystem, updateTargets, generateExpandTargets,
  getParticleCount, setParticleColors, setParticleSize, animate, resize,
} from './particle-system.js';

let textTarget1, textTarget2;
const hintEl = document.getElementById('hint-text');

const HINTS = {
  [MODES.EXPAND]: '五指张开 → "欢迎报考" | 双指 → "蚌埠学院"',
  [MODES.TEXT_1]: '✋ "欢迎报考"',
  [MODES.TEXT_2]: '✌️ "蚌埠学院"',
};

function onModeChange(newMode) {
  const count = getParticleCount();
  switch (newMode) {
    case MODES.EXPAND:
      updateTargets(generateExpandTargets(count));
      setParticleColors('expand');
      setParticleSize(0.05);
      break;
    case MODES.TEXT_1:
      if (textTarget1) updateTargets(textTarget1.positions);
      setParticleColors('text_1');
      setParticleSize(0.07);
      break;
    case MODES.TEXT_2:
      if (textTarget2) updateTargets(textTarget2.positions);
      setParticleColors('text_2');
      setParticleSize(0.07);
      break;
  }
}

async function init() {
  initTextSampler();
  textTarget1 = sampleText('欢迎报考', 80);
  textTarget2 = sampleText('蚌埠学院', 80);

  createParticleSystem('particle-bg');
  setModeChangeHandler(onModeChange);

  setupCamera();
  try {
    await startCamera();
    hintEl.textContent = '📷 摄像头已就绪';
  } catch (err) {
    hintEl.textContent = '摄像头不可用，粒子仍可观赏';
    startLoop();
    return;
  }

  const hands = createHandTracker((landmarkData) => {
    processGestureInput(landmarkData);
    const s = getState();
    hintEl.textContent = HINTS[s.mode] || s.mode;
  });

  try { await startTracking(hands); } catch (err) {
    hintEl.textContent = '追踪初始化中...';
  }

  startLoop();
}

function startLoop() {
  function loop() {
    requestAnimationFrame(loop);
    animate();
  }
  requestAnimationFrame(loop);
}

window.addEventListener('resize', () => resize(window.innerWidth, window.innerHeight));

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init);
} else {
  init();
}
