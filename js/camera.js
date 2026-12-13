export async function openCamera() {
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false });
  const track = stream.getVideoTracks()[0];
  return { stream, track, capabilities: track.getCapabilities(), imageCapture: typeof ImageCapture === 'undefined' ? null : new ImageCapture(track) };
}

export async function applyCameraSettings(track, settings) {
  await track.applyConstraints({ advanced: [settings] });
  return track.getSettings();
}
