let handsInstance = null;
let cameraUtil = null;

export function createHandTracker(onLandmarks) {
  const video = document.getElementById('webcam');
  const mpCanvas = document.getElementById('mp-canvas');

  handsInstance = new Hands({
    locateFile: (file) =>
      `https://cdn.jsdelivr.net/npm/@mediapipe/hands@0.4.1675469240/${file}`
  });

  handsInstance.setOptions({
    maxNumHands: 2,
    modelComplexity: 1,
    minDetectionConfidence: 0.7,
    minTrackingConfidence: 0.5
  });

  handsInstance.onResults((results) => {
    // Optional: draw landmarks on hidden canvas for debugging
    if (mpCanvas && results.image) {
      const ctx = mpCanvas.getContext('2d');
      mpCanvas.width = results.image.width;
      mpCanvas.height = results.image.height;
      ctx.save();
      ctx.clearRect(0, 0, mpCanvas.width, mpCanvas.height);
      ctx.drawImage(results.image, 0, 0, mpCanvas.width, mpCanvas.height);

      if (results.multiHandLandmarks) {
        for (const landmarks of results.multiHandLandmarks) {
          drawConnectors(ctx, landmarks, HAND_CONNECTIONS,
            { color: '#00FF00', lineWidth: 2 });
          drawLandmarks(ctx, landmarks,
            { color: '#FF0000', lineWidth: 1, radius: 3 });
        }
      }
      ctx.restore();
    }

    // Build landmark data and pass to callback
    const landmarkData = [];
    if (results.multiHandLandmarks && results.multiHandedness) {
      for (let i = 0; i < results.multiHandLandmarks.length; i++) {
        landmarkData.push({
          handedness: results.multiHandedness[i].label,
          confidence: results.multiHandedness[i].score,
          landmarks: results.multiHandLandmarks[i]
        });
      }
    }
    onLandmarks(landmarkData);
  });

  return handsInstance;
}

export async function startTracking(hands) {
  const video = document.getElementById('webcam');

  cameraUtil = new Camera(video, {
    onFrame: async () => {
      await hands.send({ image: video });
    },
    width: 640,
    height: 480
  });

  await cameraUtil.start();
}

export function stopTracking() {
  if (cameraUtil) {
    cameraUtil.stop();
    cameraUtil = null;
  }
}

// MediaPipe drawing helpers (bundled to avoid extra CDN dependency)
const HAND_CONNECTIONS = [
  [0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],
  [9,13],[13,14],[14,15],[15,16],[13,17],[17,18],[18,19],[19,20],[0,17]
];

function drawConnectors(ctx, landmarks, connections, style) {
  ctx.strokeStyle = style.color;
  ctx.lineWidth = style.lineWidth;
  for (const [i, j] of connections) {
    const a = landmarks[i];
    const b = landmarks[j];
    ctx.beginPath();
    ctx.moveTo(a.x * ctx.canvas.width, a.y * ctx.canvas.height);
    ctx.lineTo(b.x * ctx.canvas.width, b.y * ctx.canvas.height);
    ctx.stroke();
  }
}

function drawLandmarks(ctx, landmarks, style) {
  ctx.fillStyle = style.color;
  for (const lm of landmarks) {
    ctx.beginPath();
    ctx.arc(lm.x * ctx.canvas.width, lm.y * ctx.canvas.height, style.radius, 0, 2 * Math.PI);
    ctx.fill();
  }
}
