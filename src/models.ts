export const models = [
  { id: "local", name: "Model lokalny", provider: null },
  { id: "openai/gpt-image-2.5-flare", name: "GPT Image 2.5 Flare", provider: "OpenAI" },
  { id: "google/gemini-3.1-flash-image", name: "Nano Banana 2 (Gemini 3.1 Flash Image)", provider: "Google" },
  { id: "google/gemini-nano-banana-3", name: "Nano Banana 3", provider: "Google" },
  { id: "openai/gpt-image-2.5-sunburst", name: "GPT Image 2.5 Sunburst", provider: "OpenAI" },
  { id: "meta/muse-image-2", name: "Muse Image 2", provider: "Meta" },
] as const;

export function findModel(id: unknown) {
  return models.find((model) => model.id === id);
}
