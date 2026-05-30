import * as faceapi from "face-api.js";

let loaded = false;

export async function loadFaceModels() {
  if (loaded) return;

  await Promise.all([
    faceapi.nets.tinyFaceDetector.loadFromUri("/models"),
    faceapi.nets.faceLandmark68Net.loadFromUri("/models"),
    faceapi.nets.faceRecognitionNet.loadFromUri("/models"),
  ]);

  loaded = true;
}

export async function extractFaceDescriptor(videoOrImage: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement) {
  await loadFaceModels();

  const detection = await faceapi
    .detectSingleFace(
      videoOrImage,
      new faceapi.TinyFaceDetectorOptions({
        inputSize: 416,
        scoreThreshold: 0.5,
      }),
    )
    .withFaceLandmarks()
    .withFaceDescriptor();

  if (!detection) {
    throw new Error("FACE_NOT_DETECTED");
  }

  return Array.from(detection.descriptor);
}
