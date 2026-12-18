// Crisp SVG Renderers for Saboteur Cards & Icons
(function () {
  const E = window.SaboteurEngine;

  function toolIconSVG(tool, size = 20, broken = false) {
    const stroke = broken ? '#ef4444' : '#f59e0b';
    let inner = '';
    if (tool === 'lamp') {
      inner = `
        <path d="M9 4h6M10 4V2h4v2M8 7h8l1 9H7l1-9zM7 16h10v2H7z" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M12 9.5c1 1.2 1.2 2.4 0 3.5-1.2-1.1-1-2.3 0-3.5z" fill="${broken ? '#7f1d1d' : '#fde047'}"/>
      `;
    } else if (tool === 'pickaxe') {
      inner = `
        <path d="M5 19L15 9" stroke="${stroke}" stroke-width="2.2" stroke-linecap="round"/>
        <path d="M8 5c3.5-.5 7.5 1.5 11 5.5-2.5 1-5 .5-7.5-1.5C9.5 7 8.5 6 8 5z" fill="${stroke}" opacity="0.9"/>
      `;
    } else if (tool === 'cart') {
      inner = `
        <path d="M4 8h16l-2 7H6L4 8z" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>
        <circle cx="8" cy="18" r="2" fill="none" stroke="${stroke}" stroke-width="1.8"/>
        <circle cx="16" cy="18" r="2" fill="none" stroke="${stroke}" stroke-width="1.8"/>
      `;
    }

    const slash = broken
      ? `<line x1="3" y1="3" x2="21" y2="21" stroke="#ef4444" stroke-width="2.4" stroke-linecap="round"/>`
      : '';

    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${inner}${slash}</svg>`;
  }

  function renderPathSVG(cellOrCard, rotated = false, opts = {}) {
    const open = E.rotateOpen(cellOrCard.open, rotated);
    const connected = cellOrCard.connected;
    const isStart = opts.kind === 'start';
    const isGoal = opts.kind === 'goal';
    const revealed = opts.revealed !== false;
    const goalType = opts.goalType;

    // Unrevealed Goal Card
    if (isGoal && !revealed) {
      const peekBadge =
        opts.peeked === 'gold'
          ? `<rect x="14" y="66" width="72" height="22" rx="6" fill="#ca8a04" stroke="#fef08a" stroke-width="1.5"/>
             <text x="50" y="81" text-anchor="middle" font-size="11" font-weight="800" fill="#1c1917">★ GOLD</text>`
          : opts.peeked === 'stone'
          ? `<rect x="14" y="66" width="72" height="22" rx="6" fill="#44403c" stroke="#a8a29e" stroke-width="1.5"/>
             <text x="50" y="81" text-anchor="middle" font-size="11" font-weight="700" fill="#e7e5e4">STONE</text>`
          : '';

      return `
        <svg viewBox="0 0 100 100" class="card-svg">
          <defs>
            <linearGradient id="goalBg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#3b2f26"/>
              <stop offset="100%" stop-color="#1c1613"/>
            </linearGradient>
          </defs>
          <rect x="2" y="2" width="96" height="96" rx="10" fill="url(#goalBg)" stroke="#a16207" stroke-width="3"/>
          <rect x="9" y="9" width="82" height="82" rx="6" fill="none" stroke="#78350f" stroke-width="1.5" stroke-dasharray="4 3"/>
          <circle cx="50" cy="44" r="20" fill="#29201a" stroke="#d97706" stroke-width="2"/>
          <text x="50" y="53" text-anchor="middle" font-size="28" font-weight="900" fill="#fbbf24" font-family="Cinzel, serif">?</text>
          ${peekBadge}
        </svg>
      `;
    }

    const tunnelFill = '#b08968';
    const tunnelBorder = '#5c4028';
    const railColor = '#6b7280';
    const tieColor = '#6f4e37';

    // Draw tunnel arms from edges
    let arms = '';
    let rails = '';
    const endLen = connected ? 50 : 30;

    if (open.N) {
      arms += `<rect x="33" y="0" width="34" height="${endLen}" fill="${tunnelFill}" stroke="${tunnelBorder}" stroke-width="2.5"/>`;
      rails += `<line x1="42" y1="0" x2="42" y2="${endLen - 2}" stroke="${railColor}" stroke-width="2"/>
                <line x1="58" y1="0" x2="58" y2="${endLen - 2}" stroke="${railColor}" stroke-width="2"/>
                <line x1="39" y1="10" x2="61" y2="10" stroke="${tieColor}" stroke-width="3"/>
                <line x1="39" y1="22" x2="61" y2="22" stroke="${tieColor}" stroke-width="3"/>`;
    }
    if (open.S) {
      arms += `<rect x="33" y="${100 - endLen}" width="34" height="${endLen}" fill="${tunnelFill}" stroke="${tunnelBorder}" stroke-width="2.5"/>`;
      rails += `<line x1="42" y1="${100 - endLen + 2}" x2="42" y2="100" stroke="${railColor}" stroke-width="2"/>
                <line x1="58" y1="${100 - endLen + 2}" x2="58" y2="100" stroke="${railColor}" stroke-width="2"/>
                <line x1="39" y1="78" x2="61" y2="78" stroke="${tieColor}" stroke-width="3"/>
                <line x1="39" y1="90" x2="61" y2="90" stroke="${tieColor}" stroke-width="3"/>`;
    }
    if (open.W) {
      arms += `<rect x="0" y="33" width="${endLen}" height="34" fill="${tunnelFill}" stroke="${tunnelBorder}" stroke-width="2.5"/>`;
      rails += `<line x1="0" y1="42" x2="${endLen - 2}" y2="42" stroke="${railColor}" stroke-width="2"/>
                <line x1="0" y1="58" x2="${endLen - 2}" y2="58" stroke="${railColor}" stroke-width="2"/>
                <line x1="10" y1="39" x2="10" y2="61" stroke="${tieColor}" stroke-width="3"/>
                <line x1="22" y1="39" x2="22" y2="61" stroke="${tieColor}" stroke-width="3"/>`;
    }
    if (open.E) {
      arms += `<rect x="${100 - endLen}" y="33" width="${endLen}" height="34" fill="${tunnelFill}" stroke="${tunnelBorder}" stroke-width="2.5"/>`;
      rails += `<line x1="${100 - endLen + 2}" y1="42" x2="100" y2="42" stroke="${railColor}" stroke-width="2"/>
                <line x1="${100 - endLen + 2}" y1="58" x2="100" y2="58" stroke="${railColor}" stroke-width="2"/>
                <line x1="78" y1="39" x2="78" y2="61" stroke="${tieColor}" stroke-width="3"/>
                <line x1="90" y1="39" x2="90" y2="61" stroke="${tieColor}" stroke-width="3"/>`;
    }

    let centerPiece = '';
    if (connected) {
      centerPiece = `<rect x="33" y="33" width="34" height="34" rx="6" fill="${tunnelFill}"/>`;
    } else {
      // Dead-end boulder / rock wall in the center
      centerPiece = `
        <polygon points="50,24 72,34 76,56 62,75 38,75 24,56 28,34" fill="#3f3a36" stroke="#1c1917" stroke-width="3"/>
        <polygon points="44,32 62,38 66,54 54,66 36,60 34,42" fill="#57534e" opacity="0.7"/>
        <line x1="38" y1="38" x2="62" y2="62" stroke="#ef4444" stroke-width="3.5" stroke-linecap="round"/>
        <line x1="62" y1="38" x2="38" y2="62" stroke="#ef4444" stroke-width="3.5" stroke-linecap="round"/>
      `;
    }

    let specialOverlay = '';
    if (isStart) {
      specialOverlay = `
        <circle cx="50" cy="50" r="20" fill="#1e293b" stroke="#fbbf24" stroke-width="3"/>
        <path d="M43 38v24M57 38v24M43 43h14M43 50h14M43 57h14" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round"/>
      `;
    } else if (isGoal && revealed && goalType === 'gold') {
      specialOverlay = `
        <circle cx="50" cy="50" r="24" fill="#422006" stroke="#fde047" stroke-width="3"/>
        <polygon points="50,30 66,44 60,64 40,64 34,44" fill="#facc15" stroke="#fef08a" stroke-width="2"/>
        <polygon points="50,35 59,45 55,58 45,58 41,45" fill="#fef08a" opacity="0.75"/>
      `;
    } else if (isGoal && revealed && goalType === 'stone') {
      specialOverlay = `
        <polygon points="50,32 67,43 63,63 39,65 33,47" fill="#57534e" stroke="#a8a29e" stroke-width="2"/>
        <polygon points="46,38 59,45 55,58 42,57" fill="#78716c"/>
      `;
    }

    const borderStroke = isStart
      ? '#f59e0b'
      : isGoal && goalType === 'gold'
      ? '#facc15'
      : opts.reachable === false
      ? '#57534e'
      : '#44403c';

    return `
      <svg viewBox="0 0 100 100" class="card-svg">
        <rect x="1.5" y="1.5" width="97" height="97" rx="8" fill="#26221e" stroke="${borderStroke}" stroke-width="3"/>
        <!-- Subtle rock texture dots -->
        <circle cx="15" cy="15" r="3" fill="#322c27"/>
        <circle cx="85" cy="18" r="2.5" fill="#322c27"/>
        <circle cx="18" cy="84" r="3.5" fill="#322c27"/>
        <circle cx="82" cy="82" r="3" fill="#322c27"/>
        ${arms}
        ${centerPiece}
        ${rails}
        ${specialOverlay}
      </svg>
    `;
  }

  function renderActionCardSVG(card) {
    if (card.subtype === 'break') {
      return `
        <div class="action-art action-break">
          <div class="action-icon-wrap">${toolIconSVG(card.tool, 38, true)}</div>
        </div>
      `;
    }
    if (card.subtype === 'repair') {
      const icons = card.tools.map((tl) => toolIconSVG(tl, card.tools.length > 1 ? 26 : 38, false)).join('<span class="dual-slash">/</span>');
      return `
        <div class="action-art action-repair">
          <div class="action-icon-wrap">${icons}</div>
        </div>
      `;
    }
    if (card.subtype === 'rockfall') {
      return `
        <div class="action-art action-rockfall">
          <svg width="42" height="42" viewBox="0 0 24 24">
            <polygon points="12,3 19,8 17,17 7,17 5,8" fill="#78716c" stroke="#f97316" stroke-width="1.8"/>
            <path d="M4 20h16M8 14l2-4 3 3 2-5" stroke="#fb923c" stroke-width="1.8" fill="none" stroke-linecap="round"/>
          </svg>
        </div>
      `;
    }
    if (card.subtype === 'map') {
      return `
        <div class="action-art action-map">
          <svg width="42" height="42" viewBox="0 0 24 24">
            <path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6z" fill="#fef3c7" stroke="#b45309" stroke-width="1.6" stroke-linejoin="round"/>
            <path d="M9 4v14M15 6v14" stroke="#d97706" stroke-width="1.2"/>
            <path d="M16.5 11.5l2 2m0-2l-2 2" stroke="#dc2626" stroke-width="1.8" stroke-linecap="round"/>
          </svg>
        </div>
      `;
    }
    return '';
  }

  window.SaboteurSVG = {
    toolIconSVG,
    renderPathSVG,
    renderActionCardSVG,
  };
})();
