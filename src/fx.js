// Lively Particle Animations, Shockwaves, Comic Splashes, Floating Emojis & Web Audio SFX
(function () {
  class SaboteurFX {
    constructor() {
      this.muted = false;
      this.audioCtx = null;
      this.canvas = null;
      this.ctx = null;
      this.particles = [];
      this.rings = [];
      this.embers = [];
      this.rafId = null;
      this.initCanvas();
    }

    initCanvas() {
      const setup = () => {
        if (this.canvas) return;
        const c = document.createElement('canvas');
        c.id = 'fxCanvas';
        c.style.cssText =
          'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:9999;';
        document.body.appendChild(c);
        this.canvas = c;
        this.ctx = c.getContext('2d');
        const resize = () => {
          c.width = window.innerWidth;
          c.height = window.innerHeight;
        };
        resize();
        window.addEventListener('resize', resize);

        // Seed subtle ambient mine fireflies / golden dust motes
        for (let i = 0; i < 22; i++) {
          this.embers.push({
            x: Math.random() * window.innerWidth,
            y: Math.random() * window.innerHeight,
            vx: (Math.random() - 0.5) * 0.35,
            vy: -0.15 - Math.random() * 0.35,
            r: 1.2 + Math.random() * 2.2,
            phase: Math.random() * Math.PI * 2,
          });
        }
        this.startLoop();
      };
      if (document.body) setup();
      else window.addEventListener('DOMContentLoaded', setup);
    }

    ensureAudio() {
      if (this.muted) return null;
      if (!this.audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (AC) this.audioCtx = new AC();
      }
      if (this.audioCtx && this.audioCtx.state === 'suspended') {
        this.audioCtx.resume().catch(() => {});
      }
      return this.audioCtx;
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    // ==================== SOUND EFFECTS (Web Audio) ====================
    playTone(freq, endFreq, duration, type = 'triangle', gainVal = 0.14, delay = 0) {
      const ctx = this.ensureAudio();
      if (!ctx) return;
      const now = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainVal, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playNoise(duration = 0.25, gainVal = 0.18) {
      const ctx = this.ensureAudio();
      if (!ctx) return;
      const bufferSize = Math.floor(ctx.sampleRate * duration);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.35));
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 650;
      const gain = ctx.createGain();
      gain.gain.value = gainVal;
      src.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      src.start();
    }

    sfxClick() {
      this.playTone(520, 680, 0.06, 'sine', 0.07);
    }

    sfxCardFly() {
      this.playTone(260, 640, 0.14, 'sine', 0.09);
      this.playNoise(0.11, 0.06);
    }

    sfxPop() {
      this.playTone(420, 760, 0.09, 'sine', 0.1);
    }

    sfxRotate() {
      this.playTone(380, 560, 0.09, 'triangle', 0.09);
    }

    sfxPlacePath() {
      this.playTone(220, 110, 0.11, 'triangle', 0.16);
      this.playTone(440, 520, 0.09, 'sine', 0.08, 0.05);
    }

    sfxDeadEnd() {
      this.playTone(180, 75, 0.22, 'sawtooth', 0.14);
      this.playTone(130, 60, 0.2, 'triangle', 0.12, 0.08);
    }

    sfxRockfall() {
      this.playNoise(0.45, 0.28);
      this.playTone(140, 36, 0.4, 'sawtooth', 0.19);
    }

    sfxBreak() {
      this.playTone(540, 140, 0.24, 'sawtooth', 0.14);
      this.playNoise(0.14, 0.12);
    }

    sfxRepair() {
      this.playTone(523, 523, 0.1, 'triangle', 0.12, 0);
      this.playTone(659, 659, 0.1, 'triangle', 0.12, 0.08);
      this.playTone(784, 1046, 0.22, 'sine', 0.14, 0.16);
    }

    sfxMap() {
      this.playTone(587, 880, 0.14, 'sine', 0.1, 0);
      this.playTone(880, 1175, 0.18, 'sine', 0.1, 0.1);
    }

    sfxGoldWin() {
      const notes = [523, 659, 784, 1046, 784, 1046];
      const times = [0, 0.11, 0.22, 0.34, 0.48, 0.6];
      notes.forEach((n, idx) => {
        this.playTone(n, n * 1.01, idx === notes.length - 1 ? 0.48 : 0.14, 'triangle', 0.16, times[idx]);
      });
    }

    sfxSaboteurWin() {
      this.playTone(311, 293, 0.18, 'sawtooth', 0.12, 0);
      this.playTone(277, 233, 0.22, 'sawtooth', 0.12, 0.18);
      this.playTone(220, 146, 0.42, 'sawtooth', 0.14, 0.38);
    }

    // ==================== PARTICLE & SHOCKWAVE ENGINE ====================
    startLoop() {
      if (this.rafId) return;
      const tick = () => {
        if (!this.ctx || !this.canvas) return;
        const w = this.canvas.width;
        const h = this.canvas.height;
        this.ctx.clearRect(0, 0, w, h);

        // 1. Subtle ambient golden mine fireflies
        for (const e of this.embers) {
          e.x += e.vx;
          e.y += e.vy;
          e.phase += 0.03;
          if (e.y < -10) {
            e.y = h + 10;
            e.x = Math.random() * w;
          }
          if (e.x < -10) e.x = w + 10;
          if (e.x > w + 10) e.x = -10;
          const a = 0.16 + 0.22 * (0.5 + 0.5 * Math.sin(e.phase));
          this.ctx.fillStyle = `rgba(251, 191, 36, ${a.toFixed(2)})`;
          this.ctx.beginPath();
          this.ctx.arc(e.x, e.y, e.r, 0, Math.PI * 2);
          this.ctx.fill();
        }

        // 2. Expanding shockwave rings
        for (let i = this.rings.length - 1; i >= 0; i--) {
          const r = this.rings[i];
          r.radius += r.speed;
          r.alpha -= r.decay;
          if (r.alpha <= 0) {
            this.rings.splice(i, 1);
            continue;
          }
          this.ctx.save();
          this.ctx.globalAlpha = r.alpha;
          this.ctx.strokeStyle = r.color;
          this.ctx.lineWidth = r.lineWidth;
          this.ctx.beginPath();
          this.ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
          this.ctx.stroke();
          this.ctx.restore();
        }

        // 3. Action particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
          const p = this.particles[i];
          p.life -= 1;
          if (p.life <= 0) {
            this.particles.splice(i, 1);
            continue;
          }
          p.x += p.vx;
          p.y += p.vy;
          p.vy += p.gravity;
          p.vx *= 0.985;
          p.rot += p.vrot;

          const alpha = Math.min(1, p.life / (p.maxLife * 0.35));
          this.ctx.save();
          this.ctx.globalAlpha = alpha;
          this.ctx.translate(p.x, p.y);
          this.ctx.rotate(p.rot);

          if (p.shape === 'coin') {
            this.ctx.fillStyle = '#facc15';
            this.ctx.strokeStyle = '#a16207';
            this.ctx.lineWidth = 2;
            this.ctx.beginPath();
            this.ctx.ellipse(0, 0, p.size, p.size * Math.abs(Math.cos(p.rot * 2)) + 2, 0, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.stroke();
          } else if (p.shape === 'star') {
            this.ctx.fillStyle = p.color;
            this.ctx.beginPath();
            for (let s = 0; s < 5; s++) {
              const a = (s * 4 * Math.PI) / 5;
              const rad = p.size;
              this.ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
            }
            this.ctx.closePath();
            this.ctx.fill();
          } else if (p.shape === 'rock') {
            this.ctx.fillStyle = p.color;
            this.ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.85);
          } else {
            this.ctx.fillStyle = p.color;
            this.ctx.beginPath();
            this.ctx.arc(0, 0, p.size, 0, Math.PI * 2);
            this.ctx.fill();
          }

          this.ctx.restore();
        }

        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    }

    spawnRing(x, y, color = '#fbbf24', speed = 5, lineWidth = 5) {
      this.rings.push({
        x,
        y,
        radius: 10,
        speed,
        color,
        lineWidth,
        alpha: 0.9,
        decay: 0.035,
      });
    }

    spawnBurst(x, y, opts = {}) {
      const count = opts.count || 20;
      const colors = opts.colors || ['#fbbf24', '#d97706', '#a8a29e'];
      const speed = opts.speed || 5;
      const shape = opts.shape || 'circle';
      const gravity = opts.gravity !== undefined ? opts.gravity : 0.16;
      const sizeMin = opts.sizeMin || 3;
      const sizeMax = opts.sizeMax || 7;
      const life = opts.life || 42;

      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2;
        const spd = (0.3 + Math.random() * 0.9) * speed;
        this.particles.push({
          x,
          y,
          vx: Math.cos(angle) * spd,
          vy: Math.sin(angle) * spd - (opts.upBias || 1.5),
          gravity,
          size: sizeMin + Math.random() * (sizeMax - sizeMin),
          color: colors[Math.floor(Math.random() * colors.length)],
          shape,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 0.25,
          life: life + Math.floor(Math.random() * 18),
          maxLife: life + 18,
        });
      }
    }

    showSplash(text, tone = 'gold') {
      const old = document.getElementById('fxComicSplash');
      if (old) old.remove();
      const el = document.createElement('div');
      el.id = 'fxComicSplash';
      el.className = `fx-splash fx-splash-${tone}`;
      el.textContent = text;
      document.body.appendChild(el);
      setTimeout(() => {
        if (el.parentNode) el.remove();
      }, 1150);
    }

    // Smooth flying card animation from a source rect/element to a target (x, y)
    flyCard(fromRect, toX, toY, cardInnerHtml, opts = {}) {
      if (!fromRect) {
        if (opts.onLand) opts.onLand();
        return;
      }
      this.sfxCardFly();
      const duration = opts.duration || 310;
      const isDiscard = !!opts.isDiscard;

      const el = document.createElement('div');
      el.className = `fx-flying-card ${isDiscard ? 'is-discard' : ''}`;
      el.style.left = `${fromRect.left}px`;
      el.style.top = `${fromRect.top}px`;
      el.style.width = `${fromRect.width}px`;
      el.style.height = `${fromRect.height}px`;
      el.innerHTML = isDiscard
        ? `<div class="fx-card-back">⛏️</div>`
        : cardInnerHtml;

      document.body.appendChild(el);

      const startCx = fromRect.left + fromRect.width / 2;
      const startCy = fromRect.top + fromRect.height / 2;
      const dx = toX - startCx;
      const dy = toY - startCy;
      const midX = dx * 0.5;
      const midY = dy * 0.5 - 46; // gentle parabolic arc upward!
      const tilt = dx >= 0 ? 14 : -14;

      const anim = el.animate(
        [
          {
            transform: 'translate(0px, 0px) scale(1.06) rotate(0deg)',
            opacity: 1,
          },
          {
            transform: `translate(${midX}px, ${midY}px) scale(${isDiscard ? 0.85 : 1.18}) rotate(${tilt}deg)`,
            opacity: 1,
            offset: 0.48,
          },
          {
            transform: `translate(${dx}px, ${dy}px) scale(${isDiscard ? 0.35 : 0.78}) rotate(${isDiscard ? tilt * 3 : 0}deg)`,
            opacity: isDiscard ? 0.15 : 0.92,
          },
        ],
        {
          duration,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
          fill: 'forwards',
        }
      );

      let landed = false;
      const finish = () => {
        if (landed) return;
        landed = true;
        if (el.parentNode) el.remove();
        if (opts.onLand) opts.onLand();
      };
      anim.onfinish = finish;
      setTimeout(finish, duration + 40);
    }

    spawnEmojiBubble(emoji, senderName = '') {
      this.sfxPop();
      const el = document.createElement('div');
      el.className = 'fx-emoji-bubble';
      const leftPct = 22 + Math.random() * 56;
      el.style.left = `${leftPct}%`;
      el.innerHTML = `<span class="fx-emoji-big">${emoji}</span>${
        senderName ? `<span class="fx-emoji-name">${senderName}</span>` : ''
      }`;
      document.body.appendChild(el);
      setTimeout(() => {
        if (el.parentNode) el.remove();
      }, 2200);
    }

    celebrateGoldRain() {
      this.sfxGoldWin();
      this.showSplash('🏆 GOLD!! 🪙', 'gold');
      const w = window.innerWidth;
      for (let wave = 0; wave < 4; wave++) {
        setTimeout(() => {
          for (let i = 0; i < 40; i++) {
            this.particles.push({
              x: Math.random() * w,
              y: -20 - Math.random() * 80,
              vx: (Math.random() - 0.5) * 4,
              vy: 2.5 + Math.random() * 5,
              gravity: 0.08,
              size: 6 + Math.random() * 7,
              color: ['#facc15', '#fde047', '#f59e0b', '#ffffff'][Math.floor(Math.random() * 4)],
              shape: Math.random() < 0.65 ? 'coin' : 'star',
              rot: Math.random() * Math.PI * 2,
              vrot: (Math.random() - 0.5) * 0.22,
              life: 115 + Math.floor(Math.random() * 45),
              maxLife: 160,
            });
          }
        }, wave * 290);
      }
    }

    celebrateSaboteur() {
      this.sfxSaboteurWin();
      this.showSplash('💣 SABOTEURS WIN!', 'danger');
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      this.spawnRing(cx, cy, '#ef4444', 9, 7);
      this.spawnBurst(cx, cy, {
        count: 65,
        colors: ['#ef4444', '#f97316', '#a855f7', '#52525b'],
        speed: 9.5,
        shape: 'star',
        life: 68,
        sizeMin: 5,
        sizeMax: 12,
      });
    }

    triggerEffect(type, screenX, screenY) {
      const x = screenX !== undefined ? screenX : window.innerWidth / 2;
      const y = screenY !== undefined ? screenY : window.innerHeight * 0.45;

      if (type === 'path') {
        this.sfxPlacePath();
        this.spawnRing(x, y, '#fbbf24', 3.5, 3);
        this.spawnBurst(x, y, {
          count: 20,
          colors: ['#d6b287', '#a8845c', '#fbbf24', '#78716c'],
          speed: 4.8,
          shape: 'rock',
          sizeMin: 3,
          sizeMax: 6,
          life: 34,
        });
      } else if (type === 'deadend') {
        this.sfxDeadEnd();
        this.shakeBoard();
        this.spawnRing(x, y, '#ef4444', 4.5, 4);
        this.spawnBurst(x, y, {
          count: 28,
          colors: ['#ef4444', '#78716c', '#44403c', '#f97316'],
          speed: 6.2,
          shape: 'rock',
          sizeMin: 4,
          sizeMax: 8,
          life: 40,
        });
      } else if (type === 'rockfall') {
        this.sfxRockfall();
        this.shakeBoard(true);
        this.showSplash('💥 BOOM!', 'danger');
        this.spawnRing(x, y, '#f97316', 7, 7);
        this.spawnRing(x, y, '#fde047', 4.5, 4);
        this.spawnBurst(x, y, {
          count: 48,
          colors: ['#f97316', '#fbbf24', '#ef4444', '#78716c', '#292524'],
          speed: 9,
          shape: 'rock',
          sizeMin: 4,
          sizeMax: 11,
          life: 50,
        });
      } else if (type === 'quake') {
        this.sfxRockfall();
        this.shakeBoard(true);
        this.showSplash('🌋 EARTHQUAKE!', 'danger');
        this.spawnRing(window.innerWidth / 2, window.innerHeight * 0.45, '#f97316', 10, 8);
        this.spawnBurst(window.innerWidth / 2, window.innerHeight * 0.45, {
          count: 45,
          colors: ['#f97316', '#fde047', '#ef4444', '#78716c'],
          speed: 9,
          shape: 'rock',
          sizeMin: 5,
          sizeMax: 11,
          life: 52,
        });
      } else if (type === 'break') {
        this.sfxBreak();
        this.shakeBoard();
        this.showSplash('⚡ CRASH!', 'danger');
        this.spawnRing(x, y, '#ef4444', 6, 5);
        this.spawnBurst(x, y, {
          count: 28,
          colors: ['#ef4444', '#fca5a5', '#f97316'],
          speed: 6.8,
          shape: 'star',
          sizeMin: 4,
          sizeMax: 9,
          life: 38,
        });
      } else if (type === 'repair') {
        this.sfxRepair();
        this.showSplash('✨ FIXED!', 'good');
        this.spawnRing(x, y, '#22c55e', 5.5, 5);
        this.spawnBurst(x, y, {
          count: 32,
          colors: ['#22c55e', '#86efac', '#fde047', '#ffffff'],
          speed: 5.8,
          shape: 'star',
          gravity: -0.05,
          sizeMin: 4,
          sizeMax: 10,
          life: 46,
        });
      } else if (type === 'map') {
        this.sfxMap();
        this.spawnRing(x, y, '#38bdf8', 5, 4);
        this.spawnBurst(x, y, {
          count: 26,
          colors: ['#fde047', '#fbbf24', '#38bdf8', '#ffffff'],
          speed: 4.8,
          shape: 'star',
          gravity: -0.04,
          sizeMin: 4,
          sizeMax: 9,
          life: 42,
        });
      }
    }

    shakeBoard(heavy = false) {
      const vp = document.getElementById('boardViewport');
      if (!vp) return;
      const cls = heavy ? 'shake-heavy' : 'shake-light';
      vp.classList.remove('shake-light', 'shake-heavy');
      void vp.offsetWidth;
      vp.classList.add(cls);
      setTimeout(() => vp.classList.remove(cls), 520);
    }

    showToast(text, tone = 'gold') {
      const existing = document.getElementById('fxActionToast');
      if (existing) existing.remove();
      const el = document.createElement('div');
      el.id = 'fxActionToast';
      el.className = `fx-toast fx-toast-${tone}`;
      el.textContent = text;
      document.body.appendChild(el);
      setTimeout(() => {
        if (el.parentNode) el.remove();
      }, 2100);
    }
  }

  window.SaboteurFX = new SaboteurFX();
})();
