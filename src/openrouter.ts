import sharp from "sharp";
import { centerCrop, printRatio, sizes } from "./catalog.ts";
import { aiStyles, type CreatorStyle, type StyleId } from "./styles.ts";

const endpoint = "https://openrouter.ai/api/v1/images";
const jpeg = "data:image/jpeg;base64,";

export function openRouterConfig() {
  const limit = Number(process.env.AI_GENERATIONS_PER_HOUR ?? 6);
  const key = process.env.OPENROUTER_API_KEY?.trim();
  if (!key || !Number.isSafeInteger(limit) || limit <= 0) return null;
  return { key, limit };
}

const techniques: Record<StyleId, [string, string]> = {
  akwarela: [
    "Soft pastel watercolor, translucent washes, delicate paper grain and feathered edges.",
    "Vivid watercolor with rich pigment, bold loose washes and expressive paint blooms.",
  ],
  olej: [
    "Classical oil painting, glowing golden light, soft shadows and fine warm brushwork.",
    "Dramatic impasto oil painting with striking contrast, sculptural strokes and deep cool shadows.",
  ],
  szkic: [
    "Realistic graphite drawing with fine pencil contours, gentle crosshatching on ivory paper.",
    "Expressive charcoal drawing in black and white, bold shading and visible charcoal texture.",
  ],
  popart: [
    "Sunny pop art screen print in warm yellow, coral and teal with graphic outlines and halftone dots.",
    "Electric neon pop art in magenta, cyan and dark purple with bold flat shapes and comic ink lines.",
  ],
};

export type Generation = {
  image: string;
  style: CreatorStyle["id"];
  prompt: string;
  ratio: number;
};

export async function readGeneration(input: Record<string, unknown>): Promise<Generation> {
  const { image, horizontal, prompt = "" } = input;
  const size = sizes.find((s) => s.id === input.size);
  const style = aiStyles.find((s) => s.id === input.style);
  if (!style || !size || typeof horizontal !== "boolean") throw new Error("Wybierz styl i rozmiar obrazu.");
  if (typeof prompt !== "string" || prompt.length > 500) throw new Error("Opis może mieć do 500 znaków.");
  if (style.id === "text" && !prompt.trim()) throw new Error("Wpisz opis obrazu.");
  if (typeof image !== "string" || !image.startsWith(jpeg) || image.length > 6_000_000)
    throw new Error("Wybierz poprawne zdjęcie.");
  try {
    const source = sharp(Buffer.from(image.slice(jpeg.length), "base64"), { limitInputPixels: 1500 * 1500 });
    const { width, height, format } = await source.metadata();
    if (format !== "jpeg" || width > 1500 || height > 1500) throw new Error();
    const picture = await source.rotate().jpeg({ quality: 95 }).toBuffer();
    return {
      image: jpeg + picture.toString("base64"),
      style: style.id,
      ratio: printRatio(size, horizontal),
      prompt: prompt.trim(),
    };
  } catch {
    throw new Error("Nie udało się odczytać zdjęcia. Wybierz inny plik.");
  }
}

function promptFor(input: Generation, index: 0 | 1) {
  return [
    "Transform the attached photograph into a single full-bleed piece of printable wall art.",
    "Keep the subjects recognizable, including facial features, expressions and distinguishing details.",
    input.style === "text"
      ? "Use the customer's description to determine the artistic style of the photo."
      : techniques[input.style][index],
    index === 0
      ? "Closely follow the composition of the original."
      : "Use a bolder artistic interpretation while preserving identity.",
    input.prompt && "Art direction from the customer, possibly in Polish: " + JSON.stringify(input.prompt),
    "Fill the image edge to edge. Keep key subjects away from the outer edges for cropping. No border, mockup, frame, wall, lettering, signature or watermark.",
  ]
    .filter(Boolean)
    .join("\n");
}

function providerMessage(status: number) {
  if (status === 401 || status === 402) return "Generowanie AI jest teraz niedostępne. Spróbuj później.";
  if (status === 429) return "OpenRouter chwilowo ograniczył generowanie. Spróbuj później.";
  if (status === 400 || status === 403 || status === 422)
    return "Model odrzucił żądanie. Spróbuj użyć innego zdjęcia lub zmienić opis.";
  return "Usługa generowania obrazów jest chwilowo niedostępna.";
}

type ProviderResponse = { data?: Array<{ b64_json?: string }>; error?: { code?: number } };

async function generateOne(input: Generation, index: 0 | 1, model: string, key: string, signal: AbortSignal) {
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      signal,
      headers: { "Content-Type": "application/json", Authorization: "Bearer " + key },
      body: JSON.stringify({
        model,
        resolution: model.startsWith("openai/") ? undefined : "2K",
        aspect_ratio: input.ratio === 1 ? "1:1" : input.ratio > 1 ? "4:3" : "3:4",
        response_format: "b64_json",
        prompt: promptFor(input, index),
        input_references: [{ type: "image_url", image_url: { url: input.image } }],
      }),
    });
    if (!response.ok) return { error: providerMessage(response.status) };
    const body: ProviderResponse = await response.json();
    if (body.error) return { error: providerMessage(body.error.code ?? 500) };
    const data = body.data?.[0]?.b64_json;
    if (typeof data !== "string" || !data || data.length > 32_000_000)
      return { error: "Model nie zwrócił obrazu. Zmień zdjęcie lub opis." };

    const output = sharp(Buffer.from(data, "base64"), { limitInputPixels: 12_000_000 });
    const { format, autoOrient } = await output.metadata();
    if (!["png", "jpeg", "webp"].includes(format)) return { error: "Nieobsługiwany format odpowiedzi AI." };
    const normalized = output
      .rotate()
      .extract(centerCrop(autoOrient.width, autoOrient.height, input.ratio))
      .resize({ width: 2560, height: 2560, fit: "inside", withoutEnlargement: true })
      .flatten({ background: "#fff" });
    let bytes = await normalized.jpeg({ quality: 94 }).toBuffer();
    if (bytes.length > 4_490_000) bytes = await normalized.jpeg({ quality: 82 }).toBuffer();
    if (bytes.length > 4_490_000) return { error: "Obraz AI jest za duży. Spróbuj ponownie." };
    return { image: jpeg + bytes.toString("base64") };
  } catch {
    return {
      error: signal.aborted
        ? "Upłynął czas oczekiwania na obraz. Spróbuj później."
        : "Nie udało się pobrać obrazu. Spróbuj ponownie za chwilę.",
    };
  }
}

export async function generatePair(input: Generation, model: string, key: string, clientSignal: AbortSignal) {
  const signal = AbortSignal.any([clientSignal, AbortSignal.timeout(120_000)]);
  const results = await Promise.all([
    generateOne(input, 0, model, key, signal),
    generateOne(input, 1, model, key, signal),
  ]);
  return {
    images: results.map((r) => r.image ?? null),
    error: results.find((r) => r.error)?.error,
  };
}
