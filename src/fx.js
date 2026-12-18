// Lively Particle Animations, Screen Shake & Web Audio Sound Effects for Saboteur
(function () {
  class SaboteurFX {
    constructor() {
      this.muted = false;
      this.audioCtx = null;
      this.canvas = null;
      this.ctx = null;
      this.particles = [];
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
      this.playNoise(0.42, 0.26);
      this.playTone(140, 38, 0.38, 'sawtooth', 0.18);
    }

    sfxBreak() {
      this.playTone(540, 140, 0.24, 'sawtooth', 0.14);
      this.playNoise(0.14, 0.12);
    }

    sfxRepair() {
      this.playTone(523, 523, 0.1, 'triangle', 0.12, 0);
      this.playTone(659, 659, 0.1, 'triangle', 0.12, 0.08);
      this.playTone(784, 1046, 0.2, 'sine', 0.14, 0.16);
    }

    sfxMap() {
      this.playTone(587, 880, 0.14, 'sine', 0.1, 0);
      this.playTone(880, 1175, 0.18, 'sine', 0.1, 0.1);
    }

    sfxGoldWin() {
      const notes = [523, 659, 784, 1046, 784, 1046];
      const times = [0, 0.11, 0.22, 0.34, 0.48, 0.6];
      notes.forEach((n, idx) => {
        this.playTone(n, n * 1.01, idx === notes.length - 1 ? 0.45 : 0.14, 'triangle', 0.16, times[idx]);
      });
    }

    sfxSaboteurWin() {
      this.playTone(311, 293, 0.18, 'sawtooth', 0.12, 0);
      this.playTone(277, 233, 0.22, 'sawtooth', 0.12, 0.18);
      this.playTone(220, 146, 0.42, 'sawtooth', 0.14, 0.38);
    }

    // ==================== PARTICLE ENGINE ====================
    startLoop() {
      if (this.rafId) return;
      const tick = () => {
        if (!this.ctx || !this.canvas) return;
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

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
              const r = p.size;
              this.ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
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

        if (this.particles.length > 0) {
          this.rafId = requestAnimationFrame(tick);
        } else {
          this.rafId = null;
        }
      };
      this.rafId = requestAnimationFrame(tick);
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
      this.startLoop();
    }

    celebrateGoldRain() {
      this.sfxGoldWin();
      const w = window.innerWidth;
      for (let wave = 0; wave < 3; wave++) {
        setTimeout(() => {
          for (let i = 0; i < 36; i++) {
            this.particles.push({
              x: Math.random() * w,
              y: -20 - Math.random() * 80,
              vx: (Math.random() - 0.5) * 3.5,
              vy: 2.5 + Math.random() * 4.5,
              gravity: 0.08,
              size: 6 + Math.random() * 6,
              color: ['#facc15', '#fde047', '#f59e0b', '#ffffff'][Math.floor(Math.random() * 4)],
              shape: Math.random() < 0.65 ? 'coin' : 'star',
              rot: Math.random() * Math.PI * 2,
              vrot: (Math.random() - 0.5) * 0.2,
              life: 110 + Math.floor(Math.random() * 45),
              maxLife: 155,
            });
          }
          this.startLoop();
        }, wave * 320);
      }
    }

    celebrateSaboteur() {
      this.sfxSaboteurWin();
      const cx = window.innerWidth / 2;
      const cy = window.innerHeight / 2;
      this.spawnBurst(cx, cy, {
        count: 55,
        colors: ['#ef4444', '#f97316', '#a855f7', '#52525b'],
        speed: 9,
        shape: 'star',
        life: 65,
        sizeMin: 5,
        sizeMax: 11,
      });
    }

    // Trigger visual effect at a board coordinate or screen center
    triggerEffect(type, screenX, screenY) {
      const x = screenX !== undefined ? screenX : window.innerWidth / 2;
      const y = screenY !== undefined ? screenY : window.innerHeight * 0.45;

      if (type === 'path') {
        this.sfxPlacePath();
        this.spawnBurst(x, y, {
          count: 18,
          colors: ['#d6b287', '#a8845c', '#fbbf24', '#78716c'],
          speed: 4.5,
          shape: 'rock',
          sizeMin: 3,
          sizeMax: 6,
          life: 32,
        });
      } else if (type === 'deadend') {
        this.sfxDeadEnd();
        this.shakeBoard();
        this.spawnBurst(x, y, {
          count: 26,
          colors: ['#ef4444', '#78716c', '#44403c', '#f97316'],
          speed: 6,
          shape: 'rock',
          sizeMin: 4,
          sizeMax: 8,
          life: 40,
        });
      } else if (type === 'rockfall') {
        this.sfxRockfall();
        this.shakeBoard(true);
        this.spawnBurst(x, y, {
          count: 42,
          colors: ['#f97316', '#fbbf24', '#ef4444', '#78716c', '#292524'],
          speed: 8.5,
          shape: 'rock',
          sizeMin: 4,
          sizeMax: 10,
          life: 48,
        });
      } else if (type === 'break') {
        this.sfxBreak();
        this.shakeBoard();
        this.spawnBurst(x, y, {
          count: 24,
          colors: ['#ef4444', '#fca5a5', '#f97316'],
          speed: 6.5,
          shape: 'star',
          sizeMin: 4,
          sizeMax: 8,
          life: 36,
        });
      } else if (type === 'repair') {
        this.sfxRepair();
        this.spawnBurst(x, y, {
          count: 28,
          colors: ['#22c55e', '#86efac', '#fde047', '#ffffff'],
          speed: 5.5,
          shape: 'star',
          gravity: -0.05,
          sizeMin: 4,
          sizeMax: 9,
          life: 44,
        });
      } else if (type === 'map') {
        this.sfxMap();
        this.spawnBurst(x, y, {
          count: 22,
          colors: ['#fde047', '#fbbf24', '#38bdf8', '#ffffff'],
          speed: 4.5,
          shape: 'star',
          gravity: -0.04,
          sizeMin: 4,
          sizeMax: 8,
          life: 40,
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
      setTimeout(() => vp.classList.remove(cls), 500);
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
