import { postUnlock, postGameScore, workerConfigured } from "./worker-client.js";

export function createTerminal(outputEl, getGameApi) {
  let gameSuffix = "";

  function clear() {
    outputEl.innerHTML = "";
    const wrap = document.getElementById("spectroWrap");
    if (wrap) wrap.innerHTML = "";
  }

  function print(htmlClass, text) {
    const p = document.createElement("p");
    p.className = `line ${htmlClass || ""}`.trim();
    p.textContent = text;
    outputEl.appendChild(p);
    outputEl.scrollTop = outputEl.scrollHeight;
  }

  async function fetchPuzzleData(stage) {
    if (!workerConfigured()) return null;
    try {
      const res = await fetch(`${window.ARG_CONFIG.WORKER_BASE}/v1/puzzle?stage=${stage}`);
      if (!res.ok) return null;
      return await res.json();
    } catch {
      return null;
    }
  }

  async function showPuzzle(stage) {
    clear();
    const wrap = document.getElementById("spectroWrap");
    
    const data = await fetchPuzzleData(stage);
    if (!data) return;

    if (data.text) {
      print("", data.text);
    }
    
    if (data.audio && wrap) {
      const audio = document.createElement("audio");
      audio.setAttribute("controls", "");
      audio.preload = "none";
      audio.src = `${window.ARG_CONFIG.WORKER_BASE}/v1/audio`;
      wrap.appendChild(audio);
      audio.load();
    }
    
    if (data.image && wrap) {
      const video = document.createElement("video");
      video.setAttribute("controls", "");
      video.style.maxWidth = "100%";
      video.src = `${window.ARG_CONFIG.WORKER_BASE}/v1/video?num=${data.image}`;
      wrap.appendChild(video);
    }
    
    if (data.videos && wrap) {
      for (const num of data.videos) {
        const video = document.createElement("video");
        video.setAttribute("controls", "");
        video.style.maxWidth = "100%";
        video.style.marginTop = "0.5rem";
        video.src = `${window.ARG_CONFIG.WORKER_BASE}/v1/video?num=${num}`;
        wrap.appendChild(video);
      }
    }
    
    if (data.fax_audio && wrap) {
      const audio = document.createElement("audio");
      audio.setAttribute("controls", "");
      audio.preload = "none";
      audio.src = `${window.ARG_CONFIG.WORKER_BASE}/v1/fax`;
      wrap.appendChild(audio);
      audio.load();
    }
    
    if (data.game) {
      getGameApi().open();
    }
    
    if (data.suffix) {
      gameSuffix = data.suffix;
      print("", gameSuffix);
    }
    
  }

  async function run(line) {
    const input = line.trim();
    if (!input) return;

    if (input === "נקה" || input === "clear") {
      clear();
      return;
    }

    if (!workerConfigured()) return;

    const normalized = input.replace(/[\s\-]/g, "");

    // Try stages 1-5
    for (let stage = 1; stage <= 5; stage++) {
      try {
        const proof = stage === 1 ? normalized : input;
        await postUnlock(stage, proof);
        await showPuzzle(stage + 1);
        return;
      } catch (e) {
        // Continue to next stage
      }
    }

    // Try game score submission
    try {
      const score = getGameApi().lastScore();
      const data = await postGameScore(score);
      if (data.suffix) {
        gameSuffix = data.suffix;
        await showPuzzle(7);
        return;
      }
    } catch (e) {
      // Continue
    }

    // Try final unlock (stage 6)
    try {
      const finalWithSuffix = gameSuffix ? input + "-" + gameSuffix : input;
      const result = await postUnlock(6, finalWithSuffix);
      clear();
      if (result.message_he) {
        const cls = result.success_level === "full" ? "ok" : "warn";
        print(cls, result.message_he);
      }
      return;
    } catch (e) {
      // Fall through to show error
    }

    print("error", "תשובה שגויה.");
  }

  async function start() {
    await showPuzzle(1);
  }

  function setSuffix(s) {
    gameSuffix = s;
  }

  return { run, print, start, setSuffix };
}
