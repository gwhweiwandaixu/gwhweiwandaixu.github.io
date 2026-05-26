import { recognizeGesture } from './gesture-recognizer.js';

export const MODES = Object.freeze({
  EXPAND: 'expand',
  TEXT_1: 'text_1',
  TEXT_2: 'text_2',
});

const state = {
  mode: MODES.EXPAND,
  leftHand: { fiveFingers: false, peaceSign: false, extendedFingers: 0 },
  rightHand: { fiveFingers: false, peaceSign: false, extendedFingers: 0 },
  lastGestureChange: 0,
};

let pendingMode = MODES.EXPAND;
let stabilityCounter = 0;
const ACTIVATE_FRAMES = 4;   // need this many consistent frames to switch
const DEACTIVATE_FRAMES = 2; // fall off faster

let onModeChange = null;

export function setModeChangeHandler(handler) {
  onModeChange = handler;
}

function classifyGesture(primary) {
  if (primary.fiveFingers) return MODES.TEXT_1;
  if (primary.peaceSign) return MODES.TEXT_2;
  return state.mode;
}

export function processGestureInput(landmarkData) {
  const raw = recognizeGesture(landmarkData);

  const primary = (raw.rightHand.landmarks) ? raw.rightHand : raw.leftHand;
  const hasHand = !!(raw.leftHand.landmarks || raw.rightHand.landmarks);

  if (!hasHand) {
    if (performance.now() - state.lastGestureChange > 2000 && state.mode !== MODES.EXPAND) {
      state.mode = MODES.EXPAND;
      state.lastGestureChange = performance.now();
      if (onModeChange) onModeChange(state.mode);
    }
  } else {
    const newMode = classifyGesture(primary);

    if (newMode !== pendingMode) {
      pendingMode = newMode;
      stabilityCounter = 0;
    } else {
      stabilityCounter++;
    }

    // Asymmetric hysteresis: harder to activate, easier to deactivate
    const neededFrames = (newMode === state.mode) ? DEACTIVATE_FRAMES : ACTIVATE_FRAMES;

    if (stabilityCounter >= neededFrames && newMode !== state.mode) {
      state.mode = newMode;
      state.lastGestureChange = performance.now();
      if (onModeChange) onModeChange(state.mode);
    }
  }

  state.leftHand = raw.leftHand;
  state.rightHand = raw.rightHand;

  return state;
}

export function getState() {
  return state;
}
