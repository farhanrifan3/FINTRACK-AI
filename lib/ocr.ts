"use client";

type Progress = (percent: number) => void;

const logger = (onProgress?: Progress) => (message: {
  status?: string;
  progress?: number;
}) => {
  if (message.status === "recognizing text") {
    onProgress?.(Math.round((message.progress ?? 0) * 100));
  }
};

export async function recognizeImage(
  file: File,
  onProgress?: Progress,
): Promise<string> {
  const { createWorker } = await import("tesseract.js");

  let worker: Awaited<ReturnType<typeof createWorker>>;
  try {
    worker = await createWorker(["ind", "eng"], 1, { logger: logger(onProgress) });
  } catch {
    // Fallback if the Indonesian language pack cannot be downloaded.
    worker = await createWorker("eng", 1, { logger: logger(onProgress) });
  }

  try {
    const { data } = await worker.recognize(file);
    return data.text ?? "";
  } finally {
    await worker.terminate();
  }
}
