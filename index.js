document.addEventListener("DOMContentLoaded", () => {
  // ⭐ Estrelas de fundo
  (function makeStars() {
    const starsContainer = document.getElementById('stars-container');
    if (!starsContainer) return;
    for (let i = 0; i < 50; i++) {
      const star = document.createElement('div');
      star.className = 'star';
      star.style.width = star.style.height = Math.random() * 3 + 'px';
      star.style.left = Math.random() * 100 + '%';
      star.style.top = Math.random() * 100 + '%';
      star.style.animationDelay = Math.random() * 2 + 's';
      starsContainer.appendChild(star);
    }
  })();

  const yearEl = document.getElementById('year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // 🎈 Popup
  function showPopup(message, icon = '🎉', color = 'linear-gradient(135deg,#667eea 0%,#764ba2 100%)') {
    const pop = document.createElement('div');
    pop.className = 'popup';
    pop.style.background = color;
    pop.innerHTML = `<span class="popup-icon" style="font-size:80px;display:block;margin-bottom:10px">${icon}</span>${message}`;
    document.body.appendChild(pop);
    void pop.offsetWidth;
    pop.classList.add('show');
    setTimeout(() => pop.remove(), 2000);
  }

  // seleção de fase e tema
  let selectedPhase = null, selectedTheme = null;
  function check() {
    const startBtn = document.getElementById('startBtn');
    if (selectedPhase && selectedTheme) {
      startBtn.disabled = false;
      startBtn.style.animation = 'pulse 1s ease-in-out infinite';
    } else {
      startBtn.disabled = true;
      startBtn.style.animation = 'none';
    }
  }

  document.querySelectorAll('.phase-card').forEach(c => {
    c.addEventListener('click', () => {
      document.querySelectorAll('.phase-card').forEach(x => x.classList.remove('selected'));
      c.classList.add('selected');
      selectedPhase = c.dataset.phase;
      check();
    });
  });

  document.querySelectorAll('.theme-card').forEach(c => {
    c.addEventListener('click', () => {
      document.querySelectorAll('.theme-card').forEach(x => x.classList.remove('selected'));
      c.classList.add('selected');
      selectedTheme = c.dataset.theme;
      check();
    });
  });

  const startBtn = document.getElementById('startBtn');
  if (startBtn) {
    startBtn.addEventListener('click', () => {
      if (selectedPhase && selectedTheme) {
        showPopup('🎮 Iniciando jogo...', '🚀', 'linear-gradient(135deg,#a8e6cf 0%,#56ab2f 100%)');
        setTimeout(() => {
          window.location.href = `game.html?fase=${selectedPhase}&tema=${selectedTheme}`;
        }, 900);
      }
    });
  }

  // progresso
  const PROG_KEY = 'memoriletra_progress_v2';
  function getStore() {
    try { return JSON.parse(localStorage.getItem(PROG_KEY) || '{"byPhase":{}}'); }
    catch { return { byPhase: {} }; }
  }
  function renderProgress() {
    const store = getStore(), ids = Object.keys(store.byPhase || {});
    const sumEl = document.getElementById('progressSummary');
    const listEl = document.getElementById('progressList');
    if (!ids.length) {
      sumEl.textContent = 'Nenhum progresso salvo ainda. Comece a jogar!';
      listEl.innerHTML = '';
      return;
    }
    const totalStars = ids.reduce((a, id) => a + (store.byPhase[id].stars || 0), 0);
    const totalPlays = ids.reduce((a, id) => a + (store.byPhase[id].plays || 0), 0);
    sumEl.innerHTML = `⭐ Total de Estrelas: <strong>${totalStars}</strong> • 🎮 Partidas: <strong>${totalPlays}</strong>`;
    const rows = ids.map(id => {
      const entry = store.byPhase[id];
      const last = entry.lastAt ? new Date(entry.lastAt).toLocaleString('pt-BR') : '—';
      const [f, t] = id.replace(/^F/, '').split('_');
      return `<tr><td><strong>Fase ${f}</strong></td><td>${(t || '').replaceAll('_', ' ')}</td><td style="text-align:center"><strong>${entry.stars || 0} ⭐</strong></td><td style="text-align:center">${entry.plays || 0}</td><td>${last}</td></tr>`;
    }).join('');
    listEl.innerHTML = `<table class="progress-table"><thead><tr><th>Fase</th><th>Tema</th><th style="text-align:center">Estrelas</th><th style="text-align:center">Partidas</th><th>Última Jogada</th></tr></thead><tbody>${rows}</tbody></table>`;
  }
  const clearBtn = document.getElementById('clearProgress');
  if (clearBtn) clearBtn.addEventListener('click', () => {
    localStorage.removeItem(PROG_KEY);
    renderProgress();
    showPopup('✅ Progresso limpo!', '🗑️', 'linear-gradient(135deg,#ff6b6b 0%,#f5576c 100%)');
  });
  renderProgress();

  // 🦄 Easter Egg
  const dogSecret = document.getElementById('dog-secret');
  const mainContainer = document.querySelector('.container');
  const easterScreen = document.getElementById('easter-egg-screen');
  const unicornScreen = document.getElementById('unicorn-screen');
  const backBtn = document.getElementById('backToMain');
  const closeUnicorn = document.getElementById('closeUnicorn');
  const secretMsg = document.getElementById('secret-message');
  let revealed = 0;

  function resetSecret() {
    revealed = 0;
    document.querySelectorAll('.secret-card').forEach(c => c.classList.remove('revealed'));
    if (secretMsg) secretMsg.textContent = '';
  }

  if (dogSecret) {
    dogSecret.addEventListener('click', () => {
      mainContainer.style.display = 'none';
      easterScreen.style.display = 'block';
      showPopup('🐾 Segredo mágico ativado!', '✨', 'linear-gradient(135deg,#ff9a9e 0%,#fad0c4 100%)');

      const secretCards = document.querySelectorAll('.secret-card');
      secretCards.forEach(card => {
        card.addEventListener('click', () => {
          if (!card.classList.contains('revealed')) {
            card.classList.add('revealed');
            revealed++;
            if (revealed === 2) {
              setTimeout(() => {
                easterScreen.style.display = 'none';
                unicornScreen.style.display = 'flex';
                secretMsg.textContent = '🦄 Você encontrou o Unicórnio!';
              }, 600);
            }
          }
        }, { once: true });
      });
    });
  }

  if (backBtn) {
    backBtn.addEventListener('click', () => {
      easterScreen.style.display = 'none';
      mainContainer.style.display = 'block';
      resetSecret();
    });
  }

  if (closeUnicorn) {
    closeUnicorn.addEventListener('click', () => {
      unicornScreen.style.display = 'none';
      mainContainer.style.display = 'block';
      resetSecret();
    });
  }
});
