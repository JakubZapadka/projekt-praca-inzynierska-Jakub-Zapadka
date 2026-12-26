import { generatePair, openRouterConfig, readGeneration } from "../../../openrouter.ts";
import { getModel } from "../../../server.ts";

export const runtime = "nodejs";
const headers = { "Cache-Control": "no-store" };
const fail = (error: string, status: number) => Response.json({ error }, { status, headers });
const recent: number[] = [];
let busy = false;

export function GET() {
  const { provider } = getModel();
  if (!provider || !openRouterConfig()) return Response.json({ enabled: false }, { headers });
  return Response.json({ enabled: true, provider }, { headers });
}

export async function POST(request: Request) {
  const config = openRouterConfig();
  const model = getModel();
  if (!config || !model.provider) return fail("Otwórz ponownie kreator.", 503);
  const origin = request.headers.get("origin");
  const url = new URL(request.url);
  const host = request.headers.get("host") || url.host;
  if (
    (origin && origin !== url.protocol + "//" + host) ||
    request.headers.get("sec-fetch-site") === "cross-site"
  )
    return fail("Otwórz kreator na stronie sklepu.", 403);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    return fail("Nieprawidłowy format danych.", 415);
  if (Number(request.headers.get("content-length")) > 6_010_000) return fail("Za duży plik.", 413);

  let input;
  try {
    const text = await request.text();
    if (text.length > 6_010_000) return fail("Za duży plik.", 413);
    const body = JSON.parse(text);
    if (!body || typeof body !== "object") return fail("Nieprawidłowe dane.", 400);
    if (body.provider !== model.provider)
      return fail("Dostawca obrazów się zmienił. Otwórz ponownie kreator.", 409);
    input = await readGeneration(body);
  } catch (error) {
    return fail(
      error instanceof Error && !(error instanceof SyntaxError) ? error.message : "Sprawdź dane obrazu.",
      400,
    );
  }

  if (getModel().id !== model.id) return fail("Ustawienia się zmieniły. Otwórz ponownie kreator.", 409);
  const now = Date.now();
  while (recent.length && recent[0] <= now - 3600000) recent.shift();
  if (busy) return fail("Trwa już generowanie. Poczekaj na zakończenie.", 429);
  if (recent.length >= config.limit)
    return fail("Wyczerpano godzinowy limit generowania. Spróbuj później.", 429);
  busy = true;
  recent.push(now);
  try {
    const pair = await generatePair(input, model.id, config.key, request.signal);
    if (!pair.images.some(Boolean)) return fail(pair.error || "Brak propozycji od AI.", 502);
    return Response.json(pair, { headers });
  } finally {
    busy = false;
  }
}
