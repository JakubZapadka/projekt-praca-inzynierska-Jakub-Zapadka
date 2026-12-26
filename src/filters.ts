import type { StyleId } from "./styles.ts";

export type Pixels = {
  width: number;
  height: number;
  data: Uint8ClampedArray;
};

const light = (r: number, g: number, b: number) => (r * 3 + g * 6 + b) / 10;

function integral({ width, height, data }: Pixels) {
  const stride = width + 1;
  const length = stride * (height + 1);
  const planes = [
    new Uint32Array(length),
    new Uint32Array(length),
    new Uint32Array(length),
    new Float64Array(length),
  ];
  for (let y = 0; y < height; y++) {
    const row = [0, 0, 0, 0];
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const j = (y + 1) * stride + x + 1;
      const l = light(data[i], data[i + 1], data[i + 2]);
      for (let k = 0; k < 4; k++) {
        row[k] += k === 3 ? l * l : data[i + k];
        planes[k][j] = planes[k][j - stride] + row[k];
      }
    }
  }

  return (x0: number, y0: number, x1: number, y1: number, result: number[]) => {
    const left = Math.max(0, x0),
      right = Math.min(width, x1 + 1);
    const top = Math.max(0, y0),
      bottom = Math.min(height, y1 + 1);
    const count = (right - left) * (bottom - top);
    for (let k = 0; k < 4; k++) {
      const p = planes[k];
      result[k] =
        (p[bottom * stride + right] -
          p[bottom * stride + left] -
          p[top * stride + right] +
          p[top * stride + left]) /
        count;
    }
  };
}

function painterly(photo: Pixels, radius: number) {
  const { width, height } = photo;
  const mean = integral(photo);
  const v = [0, 0, 0, 0];
  const colors = new Uint8ClampedArray(photo.data.length);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      let min = Infinity;
      for (let q = 0; q < 4; q++) {
        const left = q & 1 ? x - radius : x;
        const top = q & 2 ? y - radius : y;
        mean(left, top, left + radius, top + radius, v);
        const l = light(v[0], v[1], v[2]);
        const variance = v[3] - l * l;
        if (variance < min) {
          min = variance;
          for (let k = 0; k < 3; k++) colors[i + k] = v[k];
        }
      }
    }
  }
  return colors;
}

const palettes = [
  [
    [17, 45, 47],
    [14, 124, 111],
    [233, 79, 47],
    [255, 202, 65],
    [255, 242, 176],
  ],
  [
    [29, 19, 66],
    [102, 44, 154],
    [247, 75, 137],
    [75, 224, 224],
    [255, 244, 232],
  ],
];

export function variants(photo: Pixels, style: StyleId) {
  const { width, height, data } = photo;
  const a = new Uint8ClampedArray(data.length);
  const b = new Uint8ClampedArray(data.length);
  const radius = Math.max(2, Math.round(Math.max(width, height) / 185));
  const color = style === "olej" || style === "akwarela" ? painterly(photo, radius) : data;
  const mean = style === "szkic" ? integral(photo) : null;
  const area = [0, 0, 0, 0];
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const l = light(color[i], color[i + 1], color[i + 2]);
      const prev = i - (x > 0 ? 4 : 0);
      const above = i - (y > 0 ? width * 4 : 0);
      const slope = l - light(color[prev], color[prev + 1], color[prev + 2]);
      const edge = Math.abs(slope) + Math.abs(l - light(color[above], color[above + 1], color[above + 2]));
      const grain = ((Math.imul(i + 1, 0x5bd1e995) ^ Math.imul(x * y, 9973)) & 255) / 255 - 0.5;
      a[i + 3] = b[i + 3] = 255;

      if (style === "szkic" && mean) {
        mean(x - radius, y - radius, x + radius, y + radius, area);
        const local = light(area[0], area[1], area[2]);
        const line = Math.max(0, local - l) * 4.2 + edge * 0.7;
        const hatch = Math.sin((x + y) * 1.6) * (1 - l / 255);
        const soft = 255 - line - (255 - l) * 0.2 + grain * 17;
        const bold = 255 - line * 1.4 - (255 - l) * 0.5 + hatch * 26 + grain * 28;
        for (let k = 0; k < 3; k++) {
          a[i + k] = soft - k * 3;
          b[i + k] = bold;
        }
      } else if (style === "popart") {
        const frequency = 4 / radius;
        const dots = Math.cos(x * frequency) * Math.cos(y * frequency);
        const level = Math.min(4, Math.max(0, Math.floor((l + 12) / 54)));
        const ink = edge > 68 || (l < 190 && dots > 0.55);
        for (let k = 0; k < 3; k++) {
          a[i + k] = palettes[0][ink ? 0 : level][k];
          b[i + k] = palettes[1][edge > 49 || dots > 0.74 ? 0 : level][k];
        }
      } else {
        const border = Math.min(x / width, y / height, 1 - x / width, 1 - y / height);
        const fade =
          style === "akwarela" && border < 0.14
            ? Math.max(
                0,
                1 -
                  border * 11 +
                  grain * 0.25 +
                  Math.sin(x * 0.053 + y * 0.029) * 0.18 +
                  Math.sin(x * 0.013 - y * 0.021) * 0.22,
              )
            : 0;
        for (let k = 0; k < 3; k++) {
          const value = color[i + k];
          const hue = value - l;
          if (style === "akwarela") {
            const wash = value * 0.78 + data[i + k] * 0.22 + grain * 23 - Math.min(edge * 0.35, 42);
            const white = 252 - k * 4 + grain * 7;
            const pastel = wash * 0.86 + 55 + hue * 0.7 + 31 * Math.sin(l / 81);
            const rich = wash * 1.07 + 8 + hue * 1.02 - edge * 0.2 + 38 * Math.sin(l / 81);
            a[i + k] = pastel + (white - pastel) * Math.min(1, fade);
            b[i + k] = rich + (white - rich) * Math.min(1, fade * 0.55);
          } else {
            const relief = Math.min(22, Math.max(-22, slope * 0.6)) + grain * 7;
            a[i + k] = value + hue * 0.27 + relief + 11 - k * 10;
            b[i + k] = (value - 125) * 1.25 + 122 + hue * 0.6 + relief * 1.35;
          }
        }
      }
    }
  }
  return [a, b] as const;
}
