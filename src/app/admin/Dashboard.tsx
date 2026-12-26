"use client";

import { useState, type FormEvent } from "react";
import { ClipboardList, Download, LockKeyhole, LogOut, RefreshCw, ZoomIn } from "lucide-react";
import { money } from "@/catalog";
import { statuses, type Order, type Status } from "@/orders";
import { findModel, models } from "@/models";
import Modal from "@/Modal";

const endpoint = "/api/orders";
const credentials = (key: string) => ({ Authorization: "Bearer " + encodeURIComponent(key) });

export default function Dashboard() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("");
  const [preview, setPreview] = useState<{ src: string; number: string }>();
  const [settings, setSettings] = useState<{ model: string; ready: boolean }>();
  const [model, setModel] = useState("");
  const [saved, setSaved] = useState(false);

  function logout() {
    setOrders(null);
    setKey("");
    setFilter("");
    setError("");
    setSettings(undefined);
    setModel("");
    setSaved(false);
  }

  async function load(password: string) {
    setBusy(true);
    setError("");
    try {
      const options = { headers: credentials(password), cache: "no-store" } as const;
      const [result, config] = await Promise.all([fetch(endpoint, options), fetch("/api/model", options)]);
      if (result.status === 401 || config.status === 401) {
        logout();
        setError("Nieprawidłowe hasło.");
        return;
      }
      if (!result.ok || !config.ok) throw new Error();
      const list = await result.json();
      const current = await config.json();
      setSettings(current);
      setModel(current.model);
      setSaved(false);
      setKey(password);
      setOrders(list);
    } catch {
      setError("Nie udało się pobrać zamówień. Spróbuj ponownie.");
    } finally {
      setBusy(false);
    }
  }

  function login(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password"));
    void load(password);
  }

  async function saveModel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || settings?.model === model) return;
    setBusy(true);
    setError("");
    setSaved(false);
    try {
      const response = await fetch("/api/model", {
        method: "PATCH",
        headers: { ...credentials(key), "Content-Type": "application/json" },
        body: JSON.stringify({ model }),
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 401) logout();
        setError(data.error);
        return;
      }
      setSettings(data);
      setSaved(true);
    } catch {
      setError("Nie udało się zapisać modelu. Spróbuj ponownie.");
    } finally {
      setBusy(false);
    }
  }

  async function update(number: string, status: Status) {
    setBusy(true);
    setError("");
    try {
      const result = await fetch(endpoint, {
        method: "PATCH",
        headers: { ...credentials(key), "Content-Type": "application/json" },
        body: JSON.stringify({ number, status }),
      });
      if (!result.ok) throw new Error();
      setOrders((current) => current?.map((o) => (o.number === number ? { ...o, status } : o)) ?? null);
    } catch {
      setError("Nie udało się zmienić statusu. Odśwież listę i spróbuj ponownie.");
    } finally {
      setBusy(false);
    }
  }

  async function openImage(number: string) {
    setBusy(true);
    setError("");
    try {
      const result = await fetch(endpoint + "?image=" + encodeURIComponent(number), {
        headers: credentials(key),
      });
      if (!result.ok) throw new Error();
      setPreview({ number, src: URL.createObjectURL(await result.blob()) });
    } catch {
      setError("Nie udało się otworzyć obrazu.");
    } finally {
      setBusy(false);
    }
  }

  if (!orders || !settings)
    return (
      <form className="login" onSubmit={login}>
        <LockKeyhole size={32} />
        <h1>Panel zamówień</h1>
        <label>
          Hasło
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button className="btn primary" disabled={busy}>
          Zaloguj się
        </button>
      </form>
    );

  const visible = orders.filter((order) => !filter || order.status === filter);
  return (
    <>
      <div className="admin-head">
        <h1>Zamówienia</h1>
        <button className="link" onClick={logout} disabled={busy}>
          <LogOut size={18} /> Wyloguj się
        </button>
      </div>
      <form className="model-settings" onSubmit={saveModel}>
        <div>
          <label htmlFor="model">Model AI w kreatorze</label>
          <p className="fine" role="status">
            {saved && <strong>Zapisano. </strong>}
            Aktywny model — {settings.ready ? findModel(settings.model)?.name : "Model lokalny"}
          </p>
        </div>
        <select
          id="model"
          value={model}
          disabled={busy}
          onChange={(event) => {
            setModel(event.target.value);
            setSaved(false);
            setError("");
          }}
        >
          <option value="local">Model lokalny</option>
          <optgroup label="OpenRouter · płatne" disabled={!settings.ready}>
            {models
              .filter((item) => item.provider)
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {item.provider}
                </option>
              ))}
          </optgroup>
        </select>
        <button className="btn primary" disabled={busy || model === settings.model}>
          Zapisz model
        </button>
        <p className="fine">
          {!settings.ready
            ? "Działają filtry lokalne. Modele płatne wymagają klucza OpenRouter i limitu powyżej zera."
            : model === "local"
              ? "Darmowe filtry działają w przeglądarce. Klient wybiera styl bez wpisywania opisu."
              : "Klient może dodać opis. Każde generowanie wysyła dwa płatne zapytania do OpenRouter."}
        </p>
      </form>
      <div className="admin-tools">
        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          aria-label="Filtruj według statusu"
        >
          <option value="">Wszystkie ({orders.length})</option>
          {statuses.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
        <button className="link" onClick={() => load(key)} disabled={busy}>
          <RefreshCw size={17} /> Odśwież
        </button>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!visible.length && (
        <div className="empty">
          <ClipboardList size={40} />
          <h2>{filter ? "Brak zamówień o tym statusie" : "Czekamy na pierwsze zamówienie"}</h2>
          <p>
            {filter
              ? "Wybierz inny status, żeby zobaczyć więcej."
              : "Po wysłaniu formularza w kreatorze pojawi się tu obraz i dane klienta."}
          </p>
        </div>
      )}
      {visible.map((order) => (
        <article className="order" key={order.number}>
          <button
            className="thumb"
            disabled={busy}
            onClick={() => openImage(order.number)}
            aria-label={`Powiększ obraz ${order.number}`}
          >
            <img src={order.thumbnail} alt={order.style} />
            <ZoomIn size={23} />
          </button>
          <div>
            <p className="fine">
              {order.number} ·{" "}
              {new Date(order.created).toLocaleString("pl-PL", { dateStyle: "medium", timeStyle: "short" })}
            </p>
            <h2>
              {order.style} · {order.variant}
            </h2>
            <p>
              {order.size} · Rama {order.frame.toLowerCase()}
            </p>
            <strong>{money(order.price)}</strong>
          </div>
          <div className="customer">
            <strong>{order.name}</strong>
            <a href={`mailto:${encodeURIComponent(order.email).replace("%40", "@")}`}>{order.email}</a>
            {order.note && <p>{order.note}</p>}
          </div>
          <label>
            Status
            <select
              disabled={busy}
              value={order.status}
              onChange={(e) => update(order.number, e.target.value as Status)}
            >
              {statuses.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
        </article>
      ))}
      {preview && (
        <Modal
          title={preview.number}
          close={() => {
            URL.revokeObjectURL(preview.src);
            setPreview(undefined);
          }}
        >
          <div className="full-art">
            <img src={preview.src} alt={`Obraz ${preview.number}`} />
            <a className="btn primary" href={preview.src} download={preview.number + ".jpg"}>
              <Download size={18} /> Pobierz obraz
            </a>
          </div>
        </Modal>
      )}
    </>
  );
}
