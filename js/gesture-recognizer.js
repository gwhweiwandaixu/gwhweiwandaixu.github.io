// MediaPipe hand landmark indices
// Wrist=0, Thumb:1-4, Index:5-8, Middle:9-12, Ring:13-16, Pinky:17-20

const WRIST = 0;
const INDEX_TIP = 8, INDEX_PIP = 6;
const MIDDLE_TIP = 12, MIDDLE_PIP = 10;
const RING_TIP = 16, RING_PIP = 14;
const PINKY_TIP = 20, PINKY_PIP = 18;
const THUMB_TIP = 4, THUMB_IP = 3, THUMB_MCP = 2;

// --- Scale-invariant finger extension check ---
// Uses wrist-to-tip vs wrist-to-pip distance ratio.
// Works regardless of hand size, camera distance, or rotation.

function dist(a, b) {
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.sqrt(dx * dx + dy * dy);
}

function isExtended(landmarks, tipIdx, pipIdx) {
  const wrist = landmarks[WRIST];
  const tip = landmarks[tipIdx];
  const pip = landmarks[pipIdx];
  const dTip = dist(wrist, tip);
  const dPip = dist(wrist, pip);
  return dTip > dPip * 1.12;
}

function isCurled(landmarks, tipIdx, pipIdx) {
  const wrist = landmarks[WRIST];
  const tip = landmarks[tipIdx];
  const pip = landmarks[pipIdx];
  const dTip = dist(wrist, tip);
  const dPip = dist(wrist, pip);
  return dTip < dPip * 1.02; // stricter: tip must be clearly closer to wrist than pip
}

function isThumbExtended(landmarks) {
  // Thumb moves differently — use distance from thumb tip to pinky MCP as reference
  const thumbTip = landmarks[THUMB_TIP];
  const pinkyMcp = landmarks[17];
  const thumbIp = landmarks[THUMB_IP];
  const dTip = dist(thumbTip, pinkyMcp);
  const dIp = dist(thumbIp, pinkyMcp);
  return dTip > dIp * 1.1;
}

function isThumbCurled(landmarks) {
  const thumbTip = landmarks[THUMB_TIP];
  const pinkyMcp = landmarks[17];
  const thumbIp = landmarks[THUMB_IP];
  const dTip = dist(thumbTip, pinkyMcp);
  const dIp = dist(thumbIp, pinkyMcp);
  return dTip < dIp * 0.95;
}

// --- Gesture-specific detection ---

export function isFiveFingers(landmarks) {
  return (
    isExtended(landmarks, INDEX_TIP, INDEX_PIP) &&
    isExtended(landmarks, MIDDLE_TIP, MIDDLE_PIP) &&
    isExtended(landmarks, RING_TIP, RING_PIP) &&
    isExtended(landmarks, PINKY_TIP, PINKY_PIP) &&
    isThumbExtended(landmarks)
  );
}

export function isPeaceSign(landmarks) {
  return (
    // Index and middle MUST be extended
    isExtended(landmarks, INDEX_TIP, INDEX_PIP) &&
    isExtended(landmarks, MIDDLE_TIP, MIDDLE_PIP) &&
    // Ring and pinky MUST be curled (this is the key constraint!)
    isCurled(landmarks, RING_TIP, RING_PIP) &&
    isCurled(landmarks, PINKY_TIP, PINKY_PIP) &&
    // Thumb should be curled too
    isThumbCurled(landmarks)
  );
}

// --- For backward compat / status display ---

export function countExtendedFingers(landmarks) {
  let count = 0;
  if (isThumbExtended(landmarks)) count++;
  if (isExtended(landmarks, INDEX_TIP, INDEX_PIP)) count++;
  if (isExtended(landmarks, MIDDLE_TIP, MIDDLE_PIP)) count++;
  if (isExtended(landmarks, RING_TIP, RING_PIP)) count++;
  if (isExtended(landmarks, PINKY_TIP, PINKY_PIP)) count++;
  return count;
}

export function computeOpenCloseDegree(landmarks) {
  const fingers = [
    [THUMB_TIP, THUMB_IP],
    [INDEX_TIP, INDEX_PIP],
    [MIDDLE_TIP, MIDDLE_PIP],
    [RING_TIP, RING_PIP],
    [PINKY_TIP, PINKY_PIP],
  ];
  let sum = 0;
  const wrist = landmarks[WRIST];
  for (const [tipIdx, pipIdx] of fingers) {
    const dTip = dist(wrist, landmarks[tipIdx]);
    const dPip = dist(wrist, landmarks[pipIdx]);
    sum += Math.min(1, Math.max(0, (dTip / dPip - 0.9) / 0.4));
  }
  return sum / fingers.length;
}

export function recognizeGesture(landmarkData) {
  const result = {
    leftHand: { fiveFingers: false, peaceSign: false, extendedFingers: 0, openCloseDegree: 0, landmarks: null },
    rightHand: { fiveFingers: false, peaceSign: false, extendedFingers: 0, openCloseDegree: 0, landmarks: null },
  };

  for (const hand of landmarkData) {
    const lm = hand.landmarks;
    const info = {
      fiveFingers: isFiveFingers(lm),
      peaceSign: isPeaceSign(lm),
      extendedFingers: countExtendedFingers(lm),
      openCloseDegree: computeOpenCloseDegree(lm),
      landmarks: lm,
    };

    if (hand.handedness === 'Left') {
      result.leftHand = info;
    } else {
      result.rightHand = info;
    }
  }

  return result;
}
