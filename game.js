// ===============================
// Configurações e dados
// ===============================
const GRID = {
  1: { cols: 2, rows: 2 },
  2: { cols: 3, rows: 2 },
  3: { cols: 4, rows: 3 },
  4: { cols: 4, rows: 4 },
};

const FASE_DESC = {
  1: 'Grade 2x2 - Palavras curtas',
  2: 'Grade 3x2 - Primeira letra',
  3: 'Grade 4x3 - Número de letras',
  4: 'Grade 4x4 - Dígrafos',
};

const DATASET = {
  cores: [
    { emoji: "🟥", palavra: "vermelho" },
    { emoji: "🟦", palavra: "azul" },
    { emoji: "🟩", palavra: "verde" },
    { emoji: "🟨", palavra: "amarelo" },
    { emoji: "🟪", palavra: "roxo" },
    { emoji: "🟧", palavra: "laranja" },
    { emoji: "⬛", palavra: "preto" },
    { emoji: "⬜", palavra: "branco" },
    { emoji: "🟫", palavra: "marrom" },
    { emoji: "🩷", palavra: "rosa" },
    { emoji: "🩶", palavra: "cinza" }
  ],
  animais: [
    { emoji: "🐶", palavra: "cachorro" },
    { emoji: "🐱", palavra: "gato" },
    { emoji: "🐵", palavra: "macaco" },
    { emoji: "🦁", palavra: "leão" },
    { emoji: "🐮", palavra: "vaca" },
    { emoji: "🐷", palavra: "porco" },
    { emoji: "🐔", palavra: "galinha" },
    { emoji: "🐟", palavra: "peixe" },
    { emoji: "🦅", palavra: "águia" },
    { emoji: "🐸", palavra: "sapo" },
    { emoji: "🐢", palavra: "tartaruga" },
    { emoji: "🐰", palavra: "coelho" }
  ],
  frutas: [
    { emoji: "🍎", palavra: "maçã" },
    { emoji: "🍌", palavra: "banana" },
    { emoji: "🍇", palavra: "uva" },
    { emoji: "🍉", palavra: "melancia" },
    { emoji: "🍍", palavra: "abacaxi" },
    { emoji: "🍓", palavra: "morango" },
    { emoji: "🍑", palavra: "pêssego" },
    { emoji: "🥭", palavra: "manga" },
    { emoji: "🍒", palavra: "cereja" },
    { emoji: "🥝", palavra: "kiwi" },
    { emoji: "🍐", palavra: "pera" },
    { emoji: "🍊", palavra: "laranja" }
  ],
  numeros: [
    { emoji: "1️⃣", palavra: "um" },
    { emoji: "2️⃣", palavra: "dois" },
    { emoji: "3️⃣", palavra: "três" },
    { emoji: "4️⃣", palavra: "quatro" },
    { emoji: "5️⃣", palavra: "cinco" },
    { emoji: "6️⃣", palavra: "seis" },
    { emoji: "7️⃣", palavra: "sete" },
    { emoji: "8️⃣", palavra: "oito" },
    { emoji: "9️⃣", palavra: "nove" },
    { emoji: "🔟", palavra: "dez" }
  ],
};

// ===============================
// Estados de jogo
// ===============================
let fase = 1;
let tema = "cores";
let stars = 0;
let timerInterval = null;
let remainingSeconds = 5 * 60;
let revealed = [];
let lockBoard = false;
let matchedCount = 0;
let currentPairs = [];
let historyMatches = [];
let lastPreview = null;
let pendingPair = null; // {key, item, cards:[el1, el2]}

// ===============================
// Utilitários
// ===============================
function $(sel) { return document.querySelector(sel); }
function createEl(tag, cls) { const el = document.createElement(tag); if (cls) el.className = cls; return el; }
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function speak(text) {
  try {
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "pt-BR";
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  } catch (_) {}
}
function playErrorBeep() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'square';
    o.frequency.value = 220;
    o.connect(g); g.connect(ctx.destination);
    g.gain.setValueAtTime(0.3, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    o.start(); o.stop(ctx.currentTime + 0.25);
  } catch (_) {}
}

// ===============================
// Popup central (mensagem de fase)
// ===============================
function showPopup(text, icon = "🎯", bg = "linear-gradient(135deg, #667eea 0%, #764ba2 100%)") {
  const existing = document.querySelector(".popup");
  if (existing) existing.remove();

  const pop = createEl("div", "popup");
  pop.style.background = bg;
  pop.innerHTML = `<span class="popup-icon">${icon}</span>${text}`;
  document.body.appendChild(pop);

  void pop.offsetWidth;
  pop.classList.add("show");
  setTimeout(() => { pop.remove(); }, 2200);
}

// ===============================
// Modal
// ===============================
const backdrop = $("#backdrop");
const modal = $("#modal");
const previewEmoji = $("#previewEmoji");
const previewLabel = $("#previewLabel");
const hint = $("#hint");
const answerInput = $("#answer");
const confirmBtn = $("#confirmBtn");
const cancelBtn = $("#cancelBtn");

function openModal(item) {
  previewEmoji.textContent = item.emoji;
  previewLabel.textContent = "";           // não mostrar a resposta
  previewLabel.style.display = "none";
  hint.textContent = `Dica: começa com "${item.palavra[0].toUpperCase()}".`;
  answerInput.value = "";
  lastPreview = item;

  backdrop.hidden = false;
  modal.hidden = false;
  modal.setAttribute("aria-hidden", "false");
  answerInput.focus();
}
function closeModal() {
  modal.hidden = true;
  backdrop.hidden = true;
  modal.setAttribute("aria-hidden", "true");
}

function onConfirmAnswer() {
  const typed = (answerInput.value || "").trim().toLowerCase();
  const correct = (lastPreview?.palavra || "").trim().toLowerCase();

  if (pendingPair) {
    const { cards, item } = pendingPair;
    if (typed === correct) {
      // ✅ acertou: verdes, contam, ganha estrela e FALA o nome
      cards.forEach(c => { c.classList.remove('wrong'); c.classList.add('matched'); });
      matchedCount += 2;
      stars++;
      $("#stars").textContent = String(stars);
      showPopup("⭐ +1 estrela!", "⭐", "linear-gradient(135deg, #a8e6cf 0%, #56ab2f 100%)");
      speak(item.palavra); // fala o nome ao acertar

      historyMatches.push({ fase, tema, palavra: item.palavra, timestamp: new Date().toISOString() });

      const total = GRID[fase].cols * GRID[fase].rows;
      if (matchedCount >= total) nextPhaseOrEnd();

    } else {
      // ❌ errou: vermelhas, -1 estrela, continuam reveladas
      playErrorBeep();
      stars = Math.max(0, stars - 1);
      $("#stars").textContent = String(stars);
      cards.forEach(c => { c.classList.add('wrong'); c.classList.add('revealed'); c.classList.remove('matched'); });
      showPopup("❌ Errou! (-1 ⭐)", "❌", "linear-gradient(135deg, #ffd89b 0%, #f5576c 100%)");
    }
    pendingPair = null;
  } else {
    // Caso o modal tenha sido aberto a partir de um card vermelho
    if (typed === correct) {
      resolveWrongToMatched(lastPreview.palavra);
      speak(lastPreview.palavra);
    } else {
      playErrorBeep();
      stars = Math.max(0, stars - 1);
      $("#stars").textContent = String(stars);
      showPopup("❌ Errou! (-1 ⭐)", "❌", "linear-gradient(135deg, #ffd89b 0%, #f5576c 100%)");
    }
  }

  closeModal();
}

confirmBtn.addEventListener("click", onConfirmAnswer);
answerInput.addEventListener("keydown", (e) => { if (e.key === "Enter") onConfirmAnswer(); });
cancelBtn.addEventListener("click", () => { pendingPair = null; closeModal(); });
backdrop.addEventListener("click", () => { pendingPair = null; closeModal(); });

function resolveWrongToMatched(palavra) {
  const cards = [...document.querySelectorAll(`.card-tile.wrong`)]
    .filter(c => (c.dataset.word || "").toLowerCase() === (palavra || "").toLowerCase());
  if (cards.length >= 2) {
    cards.slice(0,2).forEach(c => { c.classList.remove('wrong'); c.classList.add('matched'); });
    matchedCount += 2;
    stars++;
    $("#stars").textContent = String(stars);
    showPopup("⭐ Agora acertou!", "✅", "linear-gradient(135deg, #a8e6cf 0%, #56ab2f 100%)");

    const total = GRID[fase].cols * GRID[fase].rows;
    if (matchedCount >= total) nextPhaseOrEnd();
  }
}

// ===============================
// Timer
// ===============================
function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
function startTimer() {
  clearInterval(timerInterval);
  $("#timer").textContent = formatTime(remainingSeconds);
  timerInterval = setInterval(() => {
    remainingSeconds--;
    $("#timer").textContent = formatTime(remainingSeconds);
    if (remainingSeconds <= 0) {
      clearInterval(timerInterval);
      endGame(false);
    }
  }, 1000);
}
function resetTimer() {
  remainingSeconds = 5 * 60;
  $("#timer").textContent = formatTime(remainingSeconds);
}

// ===============================
// Tabuleiro
// ===============================
function buildPairsForPhase() {
  const { cols, rows } = GRID[fase];
  const total = cols * rows;
  const pairCount = total / 2;

  let pool = [...(DATASET[tema] || [])];
  shuffle(pool);

  if (pool.length < pairCount) {
    const extras = Object.keys(DATASET).filter(k => k !== tema).flatMap(k => DATASET[k]);
    pool = pool.concat(shuffle(extras));
  }

  const chosen = pool.slice(0, pairCount);

  const pairs = [];
  chosen.forEach((item, idx) => {
    const key = `${item.palavra}-${idx}`;
    pairs.push(
      { key, display: item.emoji, item },
      { key, display: item.emoji, item }
    );
  });

  return shuffle(pairs);
}

function renderBoard() {
  const board = $("#board");
  board.innerHTML = "";

  const { cols } = GRID[fase];
  board.style.gridTemplateColumns = `repeat(${cols}, 1fr)`;

  setTimeout(() => {
    showPopup(`Fase ${fase} — ${FASE_DESC[fase] || ""}`, "🎯",
      "linear-gradient(135deg, #ffd89b 0%, #19547b 100%)");
  }, 200);

  currentPairs = buildPairsForPhase();
  matchedCount = 0;
  revealed = [];
  lockBoard = false;

  currentPairs.forEach(cardData => {
    const btn = createEl("button", "card-tile");
    btn.dataset.key = cardData.key;
    btn.dataset.word = cardData.item.palavra;

    const back = createEl("div", "card-back");
    back.textContent = "❓";

    const face = createEl("div", "card-face");
    face.textContent = cardData.display;

    btn.appendChild(back);
    btn.appendChild(face);

    btn.addEventListener("click", () => onTileClick(btn, cardData));
    board.appendChild(btn);
  });
}

function onTileClick(btn, cardData) {
  if (btn.classList.contains("wrong")) {
    lastPreview = cardData.item;
    openModal(cardData.item);
    return;
  }

  if (lockBoard || btn.classList.contains("matched") || btn.classList.contains("revealed")) return;

  btn.classList.add("revealed");
  revealed.push({ el: btn, data: cardData });

  if (revealed.length === 2) {
    lockBoard = true;
    const [A, B] = revealed;
    const isPair = A.el.dataset.key === B.el.dataset.key && A.el !== B.el;

    setTimeout(() => {
      if (isPair) {
        pendingPair = { key: A.el.dataset.key, item: A.data.item, cards: [A.el, B.el] };
        openModal(A.data.item);
      } else {
        A.el.classList.remove("revealed");
        B.el.classList.remove("revealed");
      }
      revealed = [];
      lockBoard = false;
    }, 350);
  }
}

function nextPhaseOrEnd() {
  if (fase < 4) {
    fase++;
    $("#faseLabel").textContent = String(fase);
    renderBoard();
  } else {
    endGame(true);
  }
}

function endGame(success) {
  const msg = success ? "🎉 Parabéns! Você concluiu todas as fases!" : "⏰ Tempo esgotado!";
  showPopup(msg, success ? "🎉" : "⏰",
    success ? "linear-gradient(135deg, #a8e6cf 0%, #56ab2f 100%)"
            : "linear-gradient(135deg, #ffd89b 0%, #f5576c 100%)");
  clearInterval(timerInterval);
}

// ===============================
// CSV
// ===============================
function exportCSV() {
  const headers = ["fase", "tema", "palavra", "timestamp"];
  const rows = historyMatches.map(r => [r.fase, r.tema, r.palavra, r.timestamp]);
  const csv = [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "memori-letra-historico.csv";
  a.click();
  URL.revokeObjectURL(url);
}

// ===============================
// Inicialização
// ===============================
function init() {
  const url = new URL(window.location.href);

  // Tema da URL; compatibilidade com 'cores_formas'
  let t = (url.searchParams.get("tema") || "cores").toLowerCase();
  if (t === "cores_formas") t = "cores";
  if (!DATASET[t]) t = "cores";
  tema = t;
  document.getElementById("temaLabel").textContent = t.replace(/_/g, " ");

  // Fase da URL
  const faseParam = parseInt(url.searchParams.get("fase") || "1", 10);
  fase = Math.min(4, Math.max(1, isNaN(faseParam) ? 1 : faseParam));
  $("#faseLabel").textContent = String(fase);

  resetTimer();
  startTimer();
  renderBoard();

  // Botões
  $("#speakBtn")?.addEventListener("click", () => {
    if (lastPreview) speak(lastPreview.palavra);
    else speak(`Tema: ${tema}`);
  });

  $("#csvBtn")?.addEventListener("click", exportCSV);

  // 👇 Voltar ao menu (teste2.html)
  $("#backBtn")?.addEventListener("click", () => {
    window.location.href = "index.html";
  });
}

document.addEventListener("DOMContentLoaded", init);
