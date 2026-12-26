import { variants, type Pixels } from "./filters";
import type { StyleId } from "./styles";

self.onmessage = ({ data }: MessageEvent<{ photo: Pixels; style: StyleId }>) => {
  const pair = variants(data.photo, data.style);
  self.postMessage(pair, { transfer: pair.map((pixels) => pixels.buffer) });
};
