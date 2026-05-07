function base() {
  const b = window.ARG_CONFIG?.WORKER_BASE?.trim();
  return b && b.length > 0 ? b.replace(/\/$/, "") : "";
}

export function workerConfigured() {
  return base().length > 0;
}

export async function postUnlock(stage, proof) {
  const root = base();
  if (!root) throw new Error("WORKER_BASE לא הוגדר ב־config.js");
  const res = await fetch(`${root}/v1/unlock`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ stage, proof }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data.error_he || data.error || `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data;
}

export async function postGameScore(score) {
  const root = base();
  if (!root) throw new Error("WORKER_BASE לא הוגדר ב־config.js");
  const res = await fetch(`${root}/v1/game`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ score: Math.floor(score) }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data.error_he || data.error || `HTTP ${res.status}`;
    throw new Error(msg);
  }
  return data;
}

export function mediaUrl(key, token) {
  const root = base();
  const params = new URLSearchParams({ key, token });
  return `${root}/v1/media?${params.toString()}`;
}

export function videoUrl(num) {
  const root = base();
  return `${root}/v1/video?num=${num}`;
}
