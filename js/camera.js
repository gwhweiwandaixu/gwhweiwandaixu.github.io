let videoElement = null;
let stream = null;

export function setupCamera(videoId = 'webcam') {
  videoElement = document.getElementById(videoId);
  if (!videoElement) {
    videoElement = document.createElement('video');
    videoElement.id = videoId;
    videoElement.setAttribute('autoplay', '');
    videoElement.setAttribute('playsinline', '');
    document.body.appendChild(videoElement);
  }
  return videoElement;
}

export async function startCamera(video) {
  const el = video || videoElement;
  if (!el) throw new Error('Video element not set up. Call setupCamera() first.');

  stream = await navigator.mediaDevices.getUserMedia({
    video: { width: 640, height: 480, facingMode: 'user' }
  });
  el.srcObject = stream;

  return new Promise((resolve) => {
    el.onloadedmetadata = () => {
      el.play();
      resolve(el);
    };
  });
}

export function getVideoElement() {
  return videoElement;
}

export function stopCamera() {
  if (stream) {
    stream.getTracks().forEach(t => t.stop());
    stream = null;
  }
}
