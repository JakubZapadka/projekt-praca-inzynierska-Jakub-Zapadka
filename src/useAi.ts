import { useEffect, useRef, useState } from "react";
import { printRatio, type Size } from "./catalog";
import type { Photo } from "./photos";
import type { CreatorStyle } from "./styles";

type Result = { images: (string | null)[]; prompt: string; warning?: string };

export function useAi(photo: Photo, style: CreatorStyle["id"], size: Size | null, horizontal: boolean) {
  const key = size ? `${style}:${printRatio(size, horizontal)}` : "";
  const [provider, setProvider] = useState<string | null>();
  const [results, setResults] = useState<Record<string, Result>>({});
  const [prompt, setPrompt] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const active = useRef<AbortController | null>(null);
  const promptRequired = style === "text";
  const missingPrompt = promptRequired && !prompt.trim();

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/generate", { cache: "no-store", signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error();
        const settings = await r.json();
        if (!controller.signal.aborted) setProvider(settings.enabled ? settings.provider : null);
      })
      .catch(() => {
        if (!controller.signal.aborted) setProvider(null);
      });
    return () => {
      controller.abort();
      active.current?.abort();
    };
  }, []);

  async function generate() {
    if (!size || !provider || missingPrompt || active.current) return;
    const controller = new AbortController();
    active.current = controller;
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          provider,
          style,
          prompt: prompt.trim(),
          image: photo.source,
          size: size.id,
          horizontal,
        }),
      });
      const { images, error } = await response.json();
      if (response.status === 503) {
        setProvider(null);
        return;
      }
      if (!response.ok || !images?.some(Boolean)) {
        setError(error || "Brak obrazu. Spróbuj ponownie.");
        return;
      }
      setResults((previous) => ({ ...previous, [key]: { images, prompt: prompt.trim(), warning: error } }));
    } catch {
      if (!controller.signal.aborted) setError("Przerwano połączenie. Spróbuj później.");
    } finally {
      active.current = null;
      setLoading(false);
    }
  }

  return {
    provider,
    result: results[key],
    prompt,
    promptRequired,
    missingPrompt,
    setPrompt,
    loading,
    error,
    clearError: () => setError(""),
    generate,
  };
}
