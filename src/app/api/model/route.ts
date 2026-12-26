import { authorized, getModel, saveModel } from "../../../server.ts";
import { findModel } from "../../../models.ts";
import { openRouterConfig } from "../../../openrouter.ts";

const headers = { "Cache-Control": "no-store" };

function settings() {
  return Response.json({ model: getModel().id, ready: Boolean(openRouterConfig()) }, { headers });
}

function fail(error: string, status: number) {
  return Response.json({ error }, { status, headers });
}

export function GET(request: Request) {
  if (!authorized(request)) return fail("Zaloguj się do panelu.", 401);
  return settings();
}

export async function PATCH(request: Request) {
  if (!authorized(request)) return fail("Zaloguj się do panelu.", 401);
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return fail("Nieprawidłowy format danych.", 415);
  const data = await request.json().catch(() => null);
  const model = findModel(data?.model);
  if (!model) return fail("Wybierz model z listy.", 400);
  if (model.id !== "local" && !openRouterConfig())
    return fail("Sprawdź klucz OpenRouter i godzinowy limit generowania.", 409);

  saveModel(model.id);
  return settings();
}
