import { useEffect, useState } from "react";
import { centerCrop } from "./catalog";
import type { Photo } from "./photos";
import type { StyleId } from "./styles";

interface Preview {
  photo: Photo;
  style: StyleId;
  ratio: number;
  pair?: string[];
  error?: string;
}

export function useVariants(photo: Photo, style: StyleId, ratio: number | null) {
  const [preview, setPreview] = useState<Preview>();
  useEffect(() => {
    if (!ratio) return;
    const { left, top, width, height } = centerCrop(photo.width, photo.height, ratio);
    const worker = new Worker(new URL("./filters.worker.ts", import.meta.url));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d")!;
    const fail = () =>
      setPreview({
        photo,
        style,
        ratio,
        error: "Nie udało się przygotować propozycji. Wybierz inne zdjęcie.",
      });
    worker.onerror = fail;
    worker.onmessage = ({ data }: MessageEvent<Uint8ClampedArray<ArrayBuffer>[]>) => {
      const pair = data.map((bytes) => {
        ctx.putImageData(new ImageData(bytes, width, height), 0, 0);
        return canvas.toDataURL("image/jpeg", 0.94);
      });
      setPreview({ photo, style, ratio, pair });
      worker.terminate();
    };
    const image = new Image();
    image.onload = () => {
      ctx.drawImage(image, -left, -top);
      const pixels = ctx.getImageData(0, 0, width, height);
      worker.postMessage({ photo: pixels, style }, [pixels.data.buffer]);
    };
    image.onerror = fail;
    image.src = photo.source;
    return () => {
      image.onload = image.onerror = null;
      worker.terminate();
    };
  }, [photo, style, ratio]);
  return preview?.style === style && preview.photo === photo && preview.ratio === ratio ? preview : undefined;
}
