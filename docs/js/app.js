import { createTerminal } from "./terminal.js";
import { postGameScore } from "./worker-client.js";

const splash = document.getElementById("splash");
const mainTerm = document.getElementById("mainTerm");
const bootBtn = document.getElementById("bootBtn");
const output = document.getElementById("output");
const input = document.getElementById("cmdline");
const dataDots = document.getElementById("dataDots");
const gameOverlay = document.getElementById("gameOverlay");
const canvas = document.getElementById("gameCanvas");
const btnClose = document.getElementById("gameClose");
const btnRetry = document.getElementById("gameRetry");
const gameStatus = document.getElementById("gameStatus");

let lastScore = 0;
let game = null;
let gameLoaded = false;
let gameSuffix = "";

function startDataFooter() {
  if (!dataDots) return;
  const frames = ["...", " ···", " ··· ", "   …   ", "    ."];
  let i = 0;
  setInterval(() => {
    dataDots.textContent = frames[i % frames.length];
    i += 1;
  }, 420);
}

async function loadGame() {
  if (gameLoaded) return true;
  
  const workerBase = window.ARG_CONFIG?.WORKER_BASE;
  if (!workerBase) return false;
  
  try {
    const res = await fetch(`${workerBase}/v1/game.js`);
    if (!res.ok) return false;
    
    const code = await res.text();
    const blob = new Blob([code], { type: "application/javascript" });
    const url = URL.createObjectURL(blob);
    
    const module = await import(url);
    URL.revokeObjectURL(url);
    
    if (module.createTowerGame) {
      game = module.createTowerGame(canvas, {
        onScore(s) { lastScore = s; },
        async onEnd(s) {
          lastScore = s;
          try {
            const data = await postGameScore(s);
            if (data.suffix) {
              gameSuffix = data.suffix;
              if (gameStatus) {
                gameStatus.innerHTML = `SYSTEM CRASH<br><br><span style="color:#00ffaa;font-size:1.1em;direction:ltr">{שלב2}-{שלב3}-{שלב4}-{שלב5}-${data.suffix}</span>`;
              }
              term.setSuffix(data.suffix);
            }
          } catch (e) {
            console.error("Failed to submit score:", e);
          }
        },
      });
      game.bindKeys();
      gameLoaded = true;
      return true;
    }
  } catch (e) {
    console.error("Failed to load game:", e);
  }
  return false;
}

function bootTerminal() {
  splash?.classList.add("is-done");
  mainTerm?.classList.remove("is-hidden");
  mainTerm?.removeAttribute("aria-hidden");
  startDataFooter();
  term.start();
  input?.focus();
}

const term = createTerminal(output, () => ({
  async open() {
    const loaded = await loadGame();
    if (!loaded || !game) return;
    
    gameOverlay.classList.add("visible");
    gameOverlay.setAttribute("aria-hidden", "false");
    game.start();
  },
  lastScore: () => lastScore,
}));

bootBtn?.addEventListener("click", bootTerminal);

bootBtn?.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    bootTerminal();
  }
});

input?.addEventListener("focus", () => mainTerm?.classList.add("is-typing"));
input?.addEventListener("blur", () => mainTerm?.classList.remove("is-typing"));

btnClose.addEventListener("click", () => {
  if (game) game.stop();
  gameOverlay.classList.remove("visible");
  gameOverlay.setAttribute("aria-hidden", "true");
  input?.focus();
});

btnRetry.addEventListener("click", () => {
  if (game) game.start();
});

input?.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    const v = input.value;
    input.value = "";
    term.run(v);
  }
});
