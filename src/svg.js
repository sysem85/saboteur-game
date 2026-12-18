// Handcrafted Illustrated SVG Artwork for Saboteur Cards, Tiles & Dwarf Portraits
(function () {
  const E = window.SaboteurEngine;
  let svgUid = 0;

  function uid(prefix) {
    svgUid += 1;
    return `${prefix}_${svgUid}`;
  }

  // Detailed Tool Icons (for player status bar & action cards)
  function toolIconSVG(tool, size = 20, broken = false) {
    const id = uid('tl');
    let inner = '';

    if (tool === 'lamp') {
      inner = `
        <defs>
          <radialGradient id="${id}_glow" cx="50%" cy="55%" r="50%">
            <stop offset="0%" stop-color="${broken ? '#7f1d1d' : '#fef08a'}"/>
            <stop offset="100%" stop-color="${broken ? '#450a0a' : '#d97706'}" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <circle cx="12" cy="12" r="9" fill="url(#${id}_glow)" opacity="${broken ? 0.3 : 0.75}"/>
        <path d="M9.5 4.5a2.5 2.5 0 0 1 5 0" fill="none" stroke="${broken ? '#991b1b' : '#b45309'}" stroke-width="1.6"/>
        <rect x="8.5" y="4.5" width="7" height="2" rx="1" fill="${broken ? '#7f1d1d' : '#d97706'}"/>
        <path d="M8 6.5h8l1.2 9.5H6.8L8 6.5z" fill="${broken ? '#291515' : '#451a03'}" stroke="${broken ? '#ef4444' : '#fbbf24'}" stroke-width="1.6" stroke-linejoin="round"/>
        ${
          broken
            ? `<path d="M9 8l3 4-2 3m4-6l-2 3" stroke="#fca5a5" stroke-width="1.2" fill="none"/>`
            : `<path d="M12 8.8c1.5 1.7 1.7 3.5 0 4.9-1.7-1.4-1.5-3.2 0-4.9z" fill="#fde047"/>
               <circle cx="12" cy="12.2" r="1.2" fill="#ffffff"/>`
        }
        <rect x="6.5" y="16" width="11" height="2.6" rx="1" fill="${broken ? '#7f1d1d' : '#b45309'}" stroke="${broken ? '#ef4444' : '#f59e0b'}" stroke-width="1"/>
      `;
    } else if (tool === 'pickaxe') {
      inner = `
        <path d="M5 19.5L14.8 9.7" stroke="${broken ? '#991b1b' : '#b45309'}" stroke-width="2.6" stroke-linecap="round"/>
        <path d="M5 19.5L14.8 9.7" stroke="${broken ? '#fca5a5' : '#f59e0b'}" stroke-width="1" stroke-linecap="round" opacity="0.5"/>
        ${
          broken
            ? `<path d="M9.5 14l2-1.5" stroke="#1c1917" stroke-width="2.6"/>`
            : ''
        }
        <path d="M7.2 4.8c4.2-.8 8.8 1.5 12.2 6.2-2.7 1.2-5.4.6-8.2-1.8-1.9-1.6-3.1-3-4-4.4z" fill="${broken ? '#991b1b' : '#cbd5e1'}" stroke="${broken ? '#ef4444' : '#475569'}" stroke-width="1.2" stroke-linejoin="round"/>
        <path d="M12.2 7.8l2.5 2.5" stroke="${broken ? '#fca5a5' : '#ffffff'}" stroke-width="1.2" stroke-linecap="round" opacity="0.65"/>
      `;
    } else if (tool === 'cart') {
      inner = `
        <path d="M3.5 7.5h17l-2.2 8H5.7L3.5 7.5z" fill="${broken ? '#451a1a' : '#57534e'}" stroke="${broken ? '#ef4444' : '#d6d3d1'}" stroke-width="1.6" stroke-linejoin="round"/>
        <line x1="7" y1="7.5" x2="7.8" y2="15.5" stroke="${broken ? '#991b1b' : '#a8a29e'}" stroke-width="1.2"/>
        <line x1="12" y1="7.5" x2="12" y2="15.5" stroke="${broken ? '#991b1b' : '#a8a29e'}" stroke-width="1.2"/>
        <line x1="17" y1="7.5" x2="16.2" y2="15.5" stroke="${broken ? '#991b1b' : '#a8a29e'}" stroke-width="1.2"/>
        <circle cx="8" cy="18.2" r="2.1" fill="#1c1917" stroke="${broken ? '#ef4444' : '#f59e0b'}" stroke-width="1.6"/>
        <circle cx="16" cy="18.2" r="2.1" fill="#1c1917" stroke="${broken ? '#ef4444' : '#f59e0b'}" stroke-width="1.6"/>
      `;
    }

    const slash = broken
      ? `<line x1="3" y1="3" x2="21" y2="21" stroke="#ef4444" stroke-width="2.4" stroke-linecap="round"/>`
      : '';

    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${inner}${slash}</svg>`;
  }

  // Illustrated Dwarf Role Portraits (Classic + Full Saboteur 2)
  function renderDwarfPortraitSVG(role, size = 46) {
    const id = uid('dw');

    if (role === 'miner' || role === 'blue_miner' || role === 'green_miner') {
      const palette =
        role === 'blue_miner'
          ? { bg1: '#1d4ed8', stroke: '#60a5fa', helm: '#2563eb', brim: '#1e40af', beard: '#7c2d12' }
          : role === 'green_miner'
          ? { bg1: '#15803d', stroke: '#4ade80', helm: '#16a34a', brim: '#166534', beard: '#713f12' }
          : { bg1: '#78350f', stroke: '#facc15', helm: '#d97706', brim: '#b45309', beard: '#9a3412' };

      return `
        <svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
          <defs>
            <radialGradient id="${id}_bg" cx="50%" cy="35%" r="60%">
              <stop offset="0%" stop-color="${palette.bg1}"/>
              <stop offset="100%" stop-color="#1c1917"/>
            </radialGradient>
            <radialGradient id="${id}_lamp" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stop-color="#fef9c3"/>
              <stop offset="60%" stop-color="#facc15"/>
              <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <rect x="2" y="2" width="60" height="60" rx="14" fill="url(#${id}_bg)" stroke="${palette.stroke}" stroke-width="2.5"/>
          <path d="M16 30c0-10 7-17 16-17s16 7 16 17H16z" fill="${palette.helm}" stroke="#1c1917" stroke-width="1.8"/>
          <rect x="13" y="27" width="38" height="5" rx="2.5" fill="${palette.brim}" stroke="#1c1917" stroke-width="1.4"/>
          <circle cx="32" cy="21" r="10" fill="url(#${id}_lamp)" opacity="0.8"/>
          <circle cx="32" cy="21" r="4.5" fill="#fef08a" stroke="#92400e" stroke-width="1.8"/>
          <rect x="20" y="31" width="24" height="12" rx="5" fill="#fed7aa"/>
          <circle cx="26.5" cy="36" r="2" fill="#1c1917"/>
          <circle cx="37.5" cy="36" r="2" fill="#1c1917"/>
          <ellipse cx="32" cy="39.5" rx="4" ry="2.8" fill="#fdba74"/>
          <path d="M17 39c0 12 6 19 15 19s15-7 15-19c-4 3-9 2-15 2s-11 1-15-2z" fill="${palette.beard}" stroke="#431407" stroke-width="1.8"/>
        </svg>
      `;
    }

    if (role === 'boss') {
      return `
        <svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
          <rect x="2" y="2" width="60" height="60" rx="14" fill="#2e1065" stroke="#c084fc" stroke-width="2.5"/>
          <!-- Top Hat -->
          <rect x="20" y="10" width="24" height="16" rx="2" fill="#18181b" stroke="#a855f7" stroke-width="1.5"/>
          <rect x="13" y="24" width="38" height="4.5" rx="2" fill="#27272a" stroke="#c084fc" stroke-width="1.4"/>
          <rect x="20" y="21" width="24" height="3" fill="#eab308"/>
          <!-- Face + Monocle -->
          <rect x="20" y="29" width="24" height="12" rx="5" fill="#fed7aa"/>
          <circle cx="26.5" cy="34.5" r="2" fill="#1c1917"/>
          <circle cx="37.5" cy="34.5" r="3.6" fill="none" stroke="#facc15" stroke-width="1.6"/>
          <circle cx="37.5" cy="34.5" r="1.7" fill="#1c1917"/>
          <path d="M18 39c0 11 6 18 14 18s14-7 14-18c-4 2-9 2-14 2s-10 0-14-2z" fill="#e5e7eb" stroke="#4b5563" stroke-width="1.5"/>
        </svg>
      `;
    }

    if (role === 'profiteer') {
      return `
        <svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
          <rect x="2" y="2" width="60" height="60" rx="14" fill="#422006" stroke="#fbbf24" stroke-width="2.5"/>
          <path d="M16 28c2-11 9-16 16-16s14 5 16 16H16z" fill="#854d0e" stroke="#facc15" stroke-width="1.6"/>
          <rect x="20" y="28" width="24" height="12" rx="5" fill="#fed7aa"/>
          <path d="M24 34h5M35 34h5" stroke="#1c1917" stroke-width="2.2" stroke-linecap="round"/>
          <path d="M18 38c1 11 6 18 14 18s13-7 14-18c-4 2-9 2-14 2s-10 0-14-2z" fill="#78350f" stroke="#451a03" stroke-width="1.5"/>
          <!-- Gold coin symbol -->
          <circle cx="48" cy="48" r="7.5" fill="#facc15" stroke="#854d0e" stroke-width="1.8"/>
          <text x="48" y="52" text-anchor="middle" font-size="11" font-weight="900" fill="#422006">$</text>
        </svg>
      `;
    }

    if (role === 'geologist') {
      return `
        <svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
          <rect x="2" y="2" width="60" height="60" rx="14" fill="#083344" stroke="#22d3ee" stroke-width="2.5"/>
          <path d="M16 29c0-10 7-16 16-16s16 6 16 16H16z" fill="#0e7490" stroke="#67e8f9" stroke-width="1.6"/>
          <!-- Goggles -->
          <rect x="19" y="27" width="26" height="13" rx="5" fill="#fed7aa"/>
          <circle cx="26.5" cy="33" r="4.2" fill="#cffafe" stroke="#0891b2" stroke-width="1.8"/>
          <circle cx="37.5" cy="33" r="4.2" fill="#cffafe" stroke="#0891b2" stroke-width="1.8"/>
          <path d="M18 39c1 11 6 17 14 17s13-6 14-17c-4 2-9 2-14 2s-10 0-14-2z" fill="#64748b" stroke="#334155" stroke-width="1.5"/>
          <!-- Crystal gem -->
          <polygon points="49,38 55,47 49,56 43,47" fill="#22d3ee" stroke="#ecfeff" stroke-width="1.5"/>
        </svg>
      `;
    }

    // Saboteur portrait (hooded sneaky dwarf with bomb glow)
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 64 64" aria-hidden="true">
        <defs>
          <radialGradient id="${id}_bg" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stop-color="#7f1d1d"/>
            <stop offset="100%" stop-color="#181214"/>
          </radialGradient>
        </defs>
        <rect x="2" y="2" width="60" height="60" rx="14" fill="url(#${id}_bg)" stroke="#ef4444" stroke-width="2.5"/>
        <!-- Hood -->
        <path d="M13 38C13 18 22 10 32 10s19 8 19 28l-5 10H18l-5-10z" fill="#27272a" stroke="#09090b" stroke-width="2"/>
        <!-- Shadowed Face -->
        <ellipse cx="32" cy="34" rx="12" ry="9" fill="#18181b"/>
        <!-- Glowing mischievous eyes -->
        <path d="M23 32l6 2-5 2z" fill="#f87171"/>
        <path d="M41 32l-6 2 5 2z" fill="#f87171"/>
        <!-- Dark beard -->
        <path d="M19 40c1 10 6 16 13 16s12-6 13-16c-4 2-8 2-13 2s-9 0-13-2z" fill="#3f3f46" stroke="#18181b" stroke-width="1.5"/>
        <!-- Mini bomb & spark -->
        <circle cx="49" cy="48" r="6.5" fill="#09090b" stroke="#52525b" stroke-width="1.5"/>
        <path d="M51 42c1-3 3-4 5-4" fill="none" stroke="#d4d4d8" stroke-width="1.6"/>
        <circle cx="56" cy="38" r="2.5" fill="#facc15"/>
        <circle cx="56" cy="38" r="1.1" fill="#ffffff"/>
      </svg>
    `;
  }

  // Illustrated Mine Path, Start & Goal Tiles
  function renderPathSVG(cellOrCard, rotated = false, opts = {}) {
    const open = E.rotateOpen(cellOrCard.open, rotated);
    const connected = cellOrCard.connected;
    const isStart = opts.kind === 'start';
    const isGoal = opts.kind === 'goal';
    const revealed = opts.revealed !== false;
    const goalType = opts.goalType;
    const id = uid('t');

    // Unrevealed Goal Card — Ornate Brass & Leather Mystery Card
    if (isGoal && !revealed) {
      const peekBadge =
        opts.peeked === 'gold'
          ? `<rect x="11" y="68" width="78" height="21" rx="6" fill="#eab308" stroke="#fef08a" stroke-width="1.8"/>
             <text x="50" y="82.5" text-anchor="middle" font-size="11" font-weight="900" fill="#1c1917">★ GOLD</text>`
          : opts.peeked === 'stone'
          ? `<rect x="11" y="68" width="78" height="21" rx="6" fill="#44403c" stroke="#a8a29e" stroke-width="1.6"/>
             <text x="50" y="82.5" text-anchor="middle" font-size="10.5" font-weight="800" fill="#e7e5e4">STONE</text>`
          : '';

      return `
        <svg viewBox="0 0 100 100" class="card-svg">
          <defs>
            <linearGradient id="${id}_gbg" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#452c1e"/>
              <stop offset="50%" stop-color="#291a12"/>
              <stop offset="100%" stop-color="#170f0b"/>
            </linearGradient>
            <radialGradient id="${id}_gglow" cx="50%" cy="44%" r="36%">
              <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.32"/>
              <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
            </radialGradient>
          </defs>
          <rect x="2" y="2" width="96" height="96" rx="11" fill="url(#${id}_gbg)" stroke="#b45309" stroke-width="3"/>
          <rect x="7" y="7" width="86" height="86" rx="7" fill="none" stroke="#92400e" stroke-width="1.4"/>
          <rect x="11" y="11" width="78" height="78" rx="5" fill="none" stroke="#78350f" stroke-width="1" stroke-dasharray="3 3"/>
          <!-- Brass corner rivets -->
          <circle cx="13" cy="13" r="2.2" fill="#d97706"/>
          <circle cx="87" cy="13" r="2.2" fill="#d97706"/>
          <circle cx="13" cy="87" r="2.2" fill="#d97706"/>
          <circle cx="87" cy="87" r="2.2" fill="#d97706"/>
          <!-- Center medallion -->
          <circle cx="50" cy="44" r="30" fill="url(#${id}_gglow)"/>
          <circle cx="50" cy="44" r="21" fill="#1e140e" stroke="#f59e0b" stroke-width="2.2"/>
          <circle cx="50" cy="44" r="16.5" fill="none" stroke="#92400e" stroke-width="1" stroke-dasharray="2 2"/>
          <text x="50" y="53.5" text-anchor="middle" font-size="29" font-weight="900" fill="#fde047" font-family="Cinzel, serif">?</text>
          ${peekBadge}
        </svg>
      `;
    }

    const endLen = connected ? 52 : 30;
    let wallTrim = '';
    let floorArms = '';
    let timberBeams = '';
    let rails = '';

    // Tunnel dirt floor + carved rock border + timber supports + steel rails
    if (open.N) {
      wallTrim += `<rect x="29" y="0" width="42" height="${endLen}" fill="#3f2d1e"/>`;
      floorArms += `<rect x="33" y="0" width="34" height="${endLen}" fill="url(#${id}_floorV)"/>`;
      timberBeams += `<rect x="29" y="3" width="5" height="9" rx="1" fill="#78350f" stroke="#451a03" stroke-width="1"/>
                      <rect x="66" y="3" width="5" height="9" rx="1" fill="#78350f" stroke="#451a03" stroke-width="1"/>`;
      rails += `<line x1="38" y1="8" x2="62" y2="8" stroke="#5c3a21" stroke-width="3.2" stroke-linecap="round"/>
                <line x1="38" y1="19" x2="62" y2="19" stroke="#5c3a21" stroke-width="3.2" stroke-linecap="round"/>
                ${connected ? `<line x1="38" y1="30" x2="62" y2="30" stroke="#5c3a21" stroke-width="3.2" stroke-linecap="round"/>` : ''}
                <line x1="42" y1="0" x2="42" y2="${endLen - 2}" stroke="#9ca3af" stroke-width="2.2"/>
                <line x1="58" y1="0" x2="58" y2="${endLen - 2}" stroke="#9ca3af" stroke-width="2.2"/>`;
    }
    if (open.S) {
      wallTrim += `<rect x="29" y="${100 - endLen}" width="42" height="${endLen}" fill="#3f2d1e"/>`;
      floorArms += `<rect x="33" y="${100 - endLen}" width="34" height="${endLen}" fill="url(#${id}_floorV)"/>`;
      timberBeams += `<rect x="29" y="88" width="5" height="9" rx="1" fill="#78350f" stroke="#451a03" stroke-width="1"/>
                      <rect x="66" y="88" width="5" height="9" rx="1" fill="#78350f" stroke="#451a03" stroke-width="1"/>`;
      rails += `<line x1="38" y1="92" x2="62" y2="92" stroke="#5c3a21" stroke-width="3.2" stroke-linecap="round"/>
                <line x1="38" y1="81" x2="62" y2="81" stroke="#5c3a21" stroke-width="3.2" stroke-linecap="round"/>
                ${connected ? `<line x1="38" y1="70" x2="62" y2="70" stroke="#5c3a21" stroke-width="3.2" stroke-linecap="round"/>` : ''}
                <line x1="42" y1="${100 - endLen + 2}" x2="42" y2="100" stroke="#9ca3af" stroke-width="2.2"/>
                <line x1="58" y1="${100 - endLen + 2}" x2="58" y2="100" stroke="#9ca3af" stroke-width="2.2"/>`;
    }
    if (open.W) {
      wallTrim += `<rect x="0" y="29" width="${endLen}" height="42" fill="#3f2d1e"/>`;
      floorArms += `<rect x="0" y="33" width="${endLen}" height="34" fill="url(#${id}_floorH)"/>`;
      timberBeams += `<rect x="3" y="29" width="9" height="5" rx="1" fill="#78350f" stroke="#451a03" stroke-width="1"/>
                      <rect x="3" y="66" width="9" height="5" rx="1" fill="#78350f" stroke="#451a03" stroke-width="1"/>`;
      rails += `<line x1="8" y1="38" x2="8" y2="62" stroke="#5c3a21" stroke-width="3.2" stroke-linecap="round"/>
                <line x1="19" y1="38" x2="19" y2="62" stroke="#5c3a21" stroke-width="3.2" stroke-linecap="round"/>
                ${connected ? `<line x1="30" y1="38" x2="30" y2="62" stroke="#5c3a21" stroke-width="3.2" stroke-linecap="round"/>` : ''}
                <line x1="0" y1="42" x2="${endLen - 2}" y2="42" stroke="#9ca3af" stroke-width="2.2"/>
                <line x1="0" y1="58" x2="${endLen - 2}" y2="58" stroke="#9ca3af" stroke-width="2.2"/>`;
    }
    if (open.E) {
      wallTrim += `<rect x="${100 - endLen}" y="29" width="${endLen}" height="42" fill="#3f2d1e"/>`;
      floorArms += `<rect x="${100 - endLen}" y="33" width="${endLen}" height="34" fill="url(#${id}_floorH)"/>`;
      timberBeams += `<rect x="88" y="29" width="9" height="5" rx="1" fill="#78350f" stroke="#451a03" stroke-width="1"/>
                      <rect x="88" y="66" width="9" height="5" rx="1" fill="#78350f" stroke="#451a03" stroke-width="1"/>`;
      rails += `<line x1="92" y1="38" x2="92" y2="62" stroke="#5c3a21" stroke-width="3.2" stroke-linecap="round"/>
                <line x1="81" y1="38" x2="81" y2="62" stroke="#5c3a21" stroke-width="3.2" stroke-linecap="round"/>
                ${connected ? `<line x1="70" y1="38" x2="70" y2="62" stroke="#5c3a21" stroke-width="3.2" stroke-linecap="round"/>` : ''}
                <line x1="${100 - endLen + 2}" y1="42" x2="100" y2="42" stroke="#9ca3af" stroke-width="2.2"/>
                <line x1="${100 - endLen + 2}" y1="58" x2="100" y2="58" stroke="#9ca3af" stroke-width="2.2"/>`;
    }

    let centerPiece = '';
    if (connected) {
      centerPiece = `
        <rect x="29" y="29" width="42" height="42" rx="10" fill="#3f2d1e"/>
        <rect x="33" y="33" width="34" height="34" rx="8" fill="#a9825a"/>
        <circle cx="50" cy="50" r="11" fill="#c49b6c" opacity="0.45"/>
      `;
    } else {
      // Dramatic Cave-In Boulder Pile + Wooden Barricade
      centerPiece = `
        <circle cx="50" cy="50" r="28" fill="#1c1917" opacity="0.65"/>
        <polygon points="48,22 71,31 78,52 66,75 41,78 23,60 27,34" fill="#44403c" stroke="#1c1917" stroke-width="2.5"/>
        <polygon points="48,22 65,35 55,51 34,45 31,32" fill="#78716c"/>
        <polygon points="65,35 78,52 66,75 52,62 55,51" fill="#57534e"/>
        <polygon points="23,60 34,45 52,62 41,78" fill="#292524"/>
        <!-- Warning timber cross -->
        <line x1="36" y1="36" x2="64" y2="64" stroke="#991b1b" stroke-width="5.5" stroke-linecap="round"/>
        <line x1="64" y1="36" x2="36" y2="64" stroke="#991b1b" stroke-width="5.5" stroke-linecap="round"/>
        <line x1="36" y1="36" x2="64" y2="64" stroke="#f87171" stroke-width="2" stroke-linecap="round"/>
        <line x1="64" y1="36" x2="36" y2="64" stroke="#f87171" stroke-width="2" stroke-linecap="round"/>
      `;
    }

    let specialOverlay = '';
    if (isStart) {
      specialOverlay = `
        <circle cx="50" cy="50" r="28" fill="url(#${id}_torch)"/>
        <circle cx="50" cy="50" r="21" fill="#1c140e" stroke="#f59e0b" stroke-width="3"/>
        <circle cx="50" cy="50" r="17" fill="#291d14"/>
        <!-- Wooden Ladder -->
        <line x1="42" y1="35" x2="42" y2="65" stroke="#d97706" stroke-width="3.2" stroke-linecap="round"/>
        <line x1="58" y1="35" x2="58" y2="65" stroke="#d97706" stroke-width="3.2" stroke-linecap="round"/>
        <line x1="42" y1="41" x2="58" y2="41" stroke="#fbbf24" stroke-width="2.4"/>
        <line x1="42" y1="50" x2="58" y2="50" stroke="#fbbf24" stroke-width="2.4"/>
        <line x1="42" y1="59" x2="58" y2="59" stroke="#fbbf24" stroke-width="2.4"/>
        <!-- Lantern sparkle -->
        <circle cx="63" cy="36" r="3" fill="#fef08a"/>
      `;
    } else if (isGoal && revealed && goalType === 'gold') {
      specialOverlay = `
        <circle cx="50" cy="50" r="34" fill="url(#${id}_goldGlow)"/>
        <circle cx="50" cy="50" r="24" fill="#422006" stroke="#fde047" stroke-width="3"/>
        <polygon points="34,58 43,40 55,44 50,62" fill="#eab308" stroke="#854d0e" stroke-width="1.5"/>
        <polygon points="48,62 54,42 67,48 63,62" fill="#facc15" stroke="#854d0e" stroke-width="1.5"/>
        <polygon points="42,50 50,33 61,45 50,55" fill="#fef08a" stroke="#ca8a04" stroke-width="1.5"/>
        <path d="M36 36l2-5 2 5 5 2-5 2-2 5-2-5-5-2z" fill="#ffffff"/>
        <path d="M64 33l1.3-3.5 1.3 3.5 3.5 1.3-3.5 1.3-1.3 3.5-1.3-3.5-3.5-1.3z" fill="#fef08a"/>
      `;
    } else if (isGoal && revealed && goalType === 'stone') {
      specialOverlay = `
        <circle cx="50" cy="50" r="22" fill="#1c1917" stroke="#78716c" stroke-width="2.5"/>
        <polygon points="35,58 42,38 56,41 53,61" fill="#57534e" stroke="#292524" stroke-width="1.5"/>
        <polygon points="50,61 55,43 67,49 62,62" fill="#44403c" stroke="#292524" stroke-width="1.5"/>
        <polygon points="43,49 51,35 60,45 50,54" fill="#78716c" stroke="#292524" stroke-width="1.5"/>
      `;
    }

    // Saboteur 2 Special Tile Overlays (Doors, Ladders, Bridges, Crystals)
    if (cellOrCard.bridge) {
      // Wooden overpass bridge spanning E-W over the N-S tunnel
      specialOverlay += `
        <rect x="24" y="30" width="52" height="40" rx="3" fill="#78350f" stroke="#291a0d" stroke-width="2.5"/>
        <line x1="24" y1="34" x2="76" y2="34" stroke="#d97706" stroke-width="3"/>
        <line x1="24" y1="66" x2="76" y2="66" stroke="#d97706" stroke-width="3"/>
        <line x1="34" y1="34" x2="34" y2="66" stroke="#451a03" stroke-width="2"/>
        <line x1="45" y1="34" x2="45" y2="66" stroke="#451a03" stroke-width="2"/>
        <line x1="56" y1="34" x2="56" y2="66" stroke="#451a03" stroke-width="2"/>
        <line x1="67" y1="34" x2="67" y2="66" stroke="#451a03" stroke-width="2"/>
        <line x1="24" y1="43" x2="76" y2="43" stroke="#cbd5e1" stroke-width="2"/>
        <line x1="24" y1="57" x2="76" y2="57" stroke="#cbd5e1" stroke-width="2"/>
      `;
    }
    if (cellOrCard.door === 'blue' || cellOrCard.door === 'green') {
      const isBlue = cellOrCard.door === 'blue';
      const fill = isBlue ? '#1d4ed8' : '#15803d';
      const stroke = isBlue ? '#93c5fd' : '#86efac';
      specialOverlay += `
        <rect x="33" y="31" width="34" height="38" rx="14" fill="${fill}" stroke="${stroke}" stroke-width="3"/>
        <line x1="50" y1="33" x2="50" y2="68" stroke="${stroke}" stroke-width="1.5" opacity="0.6"/>
        <circle cx="58" cy="52" r="3" fill="#fde047"/>
      `;
    }
    if (cellOrCard.ladder) {
      specialOverlay += `
        <circle cx="50" cy="50" r="18" fill="#1c140e" stroke="#fbbf24" stroke-width="2.5"/>
        <line x1="44" y1="37" x2="44" y2="63" stroke="#f59e0b" stroke-width="2.8" stroke-linecap="round"/>
        <line x1="56" y1="37" x2="56" y2="63" stroke="#f59e0b" stroke-width="2.8" stroke-linecap="round"/>
        <line x1="44" y1="43" x2="56" y2="43" stroke="#fde047" stroke-width="2"/>
        <line x1="44" y1="50" x2="56" y2="50" stroke="#fde047" stroke-width="2"/>
        <line x1="44" y1="57" x2="56" y2="57" stroke="#fde047" stroke-width="2"/>
      `;
    }
    if (cellOrCard.crystals > 0) {
      specialOverlay += `
        <polygon points="18,22 25,11 30,24 22,30" fill="#22d3ee" stroke="#ecfeff" stroke-width="1.4"/>
        <polygon points="78,74 86,62 90,77 80,84" fill="#38bdf8" stroke="#ecfeff" stroke-width="1.4"/>
        <polygon points="73,20 82,12 86,25 76,27" fill="#a855f7" stroke="#f3e8ff" stroke-width="1.2"/>
        <circle cx="24" cy="18" r="2" fill="#ffffff"/>
      `;
    }

    const borderStroke = isStart
      ? '#f59e0b'
      : isGoal && goalType === 'gold'
      ? '#fde047'
      : opts.reachable === false
      ? '#57534e'
      : '#52473d';

    return `
      <svg viewBox="0 0 100 100" class="card-svg">
        <defs>
          <linearGradient id="${id}_rock" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#332c26"/>
            <stop offset="100%" stop-color="#1b1714"/>
          </linearGradient>
          <linearGradient id="${id}_floorV" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#876342"/>
            <stop offset="50%" stop-color="#c49a6c"/>
            <stop offset="100%" stop-color="#876342"/>
          </linearGradient>
          <linearGradient id="${id}_floorH" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#876342"/>
            <stop offset="50%" stop-color="#c49a6c"/>
            <stop offset="100%" stop-color="#876342"/>
          </linearGradient>
          <radialGradient id="${id}_torch" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.55"/>
            <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
          </radialGradient>
          <radialGradient id="${id}_goldGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="#fef08a" stop-opacity="0.8"/>
            <stop offset="60%" stop-color="#eab308" stop-opacity="0.35"/>
            <stop offset="100%" stop-color="#eab308" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <!-- Cave rock base -->
        <rect x="1.5" y="1.5" width="97" height="97" rx="9" fill="url(#${id}_rock)" stroke="${borderStroke}" stroke-width="3"/>
        <!-- Faceted cave rock corner details -->
        <polygon points="5,5 26,5 20,22 5,25" fill="#29231e"/>
        <polygon points="95,5 74,5 80,22 95,25" fill="#25201b"/>
        <polygon points="5,95 26,95 20,78 5,75" fill="#221d18"/>
        <polygon points="95,95 74,95 80,78 95,75" fill="#29231e"/>
        <!-- Subtle mineral crystal specks -->
        <circle cx="14" cy="14" r="1.8" fill="#57534e"/>
        <circle cx="84" cy="16" r="1.5" fill="#78716c"/>
        <circle cx="16" cy="84" r="1.6" fill="#78716c"/>
        <circle cx="86" cy="84" r="2" fill="#57534e"/>
        ${wallTrim}
        ${floorArms}
        ${centerPiece}
        ${rails}
        ${timberBeams}
        ${specialOverlay}
      </svg>
    `;
  }

  // Illustrated Action Cards (Hand Cards)
  function renderActionCardSVG(card) {
    const id = uid('ac');

    if (card.subtype === 'break') {
      return `
        <div class="action-art action-break">
          <svg viewBox="0 0 80 80" class="card-svg">
            <defs>
              <radialGradient id="${id}_b" cx="50%" cy="50%" r="55%">
                <stop offset="0%" stop-color="#991b1b" stop-opacity="0.7"/>
                <stop offset="100%" stop-color="#1c1111"/>
              </radialGradient>
            </defs>
            <rect x="2" y="2" width="76" height="76" rx="10" fill="url(#${id}_b)" stroke="#ef4444" stroke-width="2.5"/>
            <!-- Shatter burst behind icon -->
            <polygon points="40,8 46,24 63,16 54,32 72,40 54,48 63,64 46,56 40,72 34,56 17,64 26,48 8,40 26,32 17,16 34,24" fill="#dc2626" opacity="0.24"/>
          </svg>
          <div class="action-icon-overlay">${toolIconSVG(card.tool, 42, true)}</div>
        </div>
      `;
    }

    if (card.subtype === 'repair') {
      const icons = card.tools
        .map((tl) => toolIconSVG(tl, card.tools.length > 1 ? 26 : 40, false))
        .join('<span class="dual-slash">/</span>');
      return `
        <div class="action-art action-repair">
          <svg viewBox="0 0 80 80" class="card-svg">
            <defs>
              <radialGradient id="${id}_r" cx="50%" cy="50%" r="55%">
                <stop offset="0%" stop-color="#15803d" stop-opacity="0.7"/>
                <stop offset="100%" stop-color="#0f1f14"/>
              </radialGradient>
            </defs>
            <rect x="2" y="2" width="76" height="76" rx="10" fill="url(#${id}_r)" stroke="#22c55e" stroke-width="2.5"/>
            <circle cx="40" cy="40" r="24" fill="#22c55e" opacity="0.16"/>
            <path d="M16 18l2-4 2 4 4 2-4 2-2 4-2-4-4-2z" fill="#86efac" opacity="0.8"/>
            <path d="M62 56l1.5-3 1.5 3 3 1.5-3 1.5-1.5 3-1.5-3-3-1.5z" fill="#fef08a" opacity="0.8"/>
          </svg>
          <div class="action-icon-overlay">${icons}</div>
        </div>
      `;
    }

    if (card.subtype === 'rockfall') {
      return `
        <div class="action-art action-rockfall">
          <svg viewBox="0 0 80 80" class="card-svg">
            <defs>
              <radialGradient id="${id}_rf" cx="50%" cy="55%" r="55%">
                <stop offset="0%" stop-color="#f97316" stop-opacity="0.75"/>
                <stop offset="55%" stop-color="#7c2d12" stop-opacity="0.5"/>
                <stop offset="100%" stop-color="#1c1410"/>
              </radialGradient>
            </defs>
            <rect x="2" y="2" width="76" height="76" rx="10" fill="url(#${id}_rf)" stroke="#f97316" stroke-width="2.5"/>
            <!-- Explosion rays -->
            <polygon points="40,10 47,29 66,22 54,40 68,54 48,50 40,68 32,50 12,54 26,40 14,22 33,29" fill="#fb923c" opacity="0.45"/>
            <!-- Falling boulders -->
            <polygon points="32,24 47,20 55,34 44,46 28,40" fill="#78716c" stroke="#1c1917" stroke-width="2"/>
            <polygon points="32,24 47,20 44,33 28,40" fill="#a8a29e"/>
            <polygon points="46,44 62,40 66,56 51,62 42,54" fill="#57534e" stroke="#1c1917" stroke-width="2"/>
            <polygon points="16,46 30,42 36,56 22,62" fill="#44403c" stroke="#1c1917" stroke-width="2"/>
            <!-- Impact sparks -->
            <circle cx="40" cy="40" r="4" fill="#fef08a"/>
            <circle cx="24" cy="24" r="2.2" fill="#fde047"/>
            <circle cx="60" cy="24" r="2.5" fill="#fb923c"/>
          </svg>
        </div>
      `;
    }

    if (card.subtype === 'map') {
      return `
        <div class="action-art action-map">
          <svg viewBox="0 0 80 80" class="card-svg">
            <defs>
              <linearGradient id="${id}_mp" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#452b11"/>
                <stop offset="100%" stop-color="#1c140d"/>
              </linearGradient>
              <linearGradient id="${id}_parch" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="#fef3c7"/>
                <stop offset="100%" stop-color="#d97706"/>
              </linearGradient>
            </defs>
            <rect x="2" y="2" width="76" height="76" rx="10" fill="url(#${id}_mp)" stroke="#fbbf24" stroke-width="2.5"/>
            <!-- Folded parchment treasure map -->
            <path d="M14 22l17-6 18 6 17-6v42l-17 6-18-6-17 6V22z" fill="url(#${id}_parch)" stroke="#78350f" stroke-width="2.2" stroke-linejoin="round"/>
            <line x1="31" y1="16" x2="31" y2="58" stroke="#92400e" stroke-width="1.3" opacity="0.6"/>
            <line x1="49" y1="22" x2="49" y2="64" stroke="#92400e" stroke-width="1.3" opacity="0.6"/>
            <!-- Dotted path -->
            <path d="M20 48c7-10 14-14 24-8s10 2 13-4" fill="none" stroke="#78350f" stroke-width="2" stroke-dasharray="3 3" stroke-linecap="round"/>
            <!-- Red X marks the gold -->
            <line x1="53" y1="29" x2="62" y2="38" stroke="#dc2626" stroke-width="3" stroke-linecap="round"/>
            <line x1="62" y1="29" x2="53" y2="38" stroke="#dc2626" stroke-width="3" stroke-linecap="round"/>
          </svg>
        </div>
      `;
    }

    if (card.subtype === 'trapped') {
      return `
        <div class="action-art">
          <svg viewBox="0 0 80 80" class="card-svg">
            <rect x="2" y="2" width="76" height="76" rx="10" fill="#271418" stroke="#ef4444" stroke-width="2.5"/>
            <line x1="20" y1="12" x2="20" y2="68" stroke="#9ca3af" stroke-width="5" stroke-linecap="round"/>
            <line x1="34" y1="12" x2="34" y2="68" stroke="#9ca3af" stroke-width="5" stroke-linecap="round"/>
            <line x1="46" y1="12" x2="46" y2="68" stroke="#9ca3af" stroke-width="5" stroke-linecap="round"/>
            <line x1="60" y1="12" x2="60" y2="68" stroke="#9ca3af" stroke-width="5" stroke-linecap="round"/>
            <rect x="14" y="24" width="52" height="6" rx="2" fill="#52525b"/>
            <rect x="14" y="50" width="52" height="6" rx="2" fill="#52525b"/>
            <rect x="31" y="34" width="18" height="15" rx="3" fill="#dc2626" stroke="#fca5a5" stroke-width="1.8"/>
            <path d="M35 34v-4a5 5 0 0 1 10 0v4" fill="none" stroke="#fca5a5" stroke-width="2.5"/>
          </svg>
        </div>
      `;
    }

    if (card.subtype === 'free') {
      return `
        <div class="action-art">
          <svg viewBox="0 0 80 80" class="card-svg">
            <rect x="2" y="2" width="76" height="76" rx="10" fill="#11271a" stroke="#22c55e" stroke-width="2.5"/>
            <circle cx="29" cy="40" r="13" fill="none" stroke="#fde047" stroke-width="5"/>
            <line x1="42" y1="40" x2="66" y2="40" stroke="#fde047" stroke-width="5" stroke-linecap="round"/>
            <line x1="56" y1="40" x2="56" y2="51" stroke="#fde047" stroke-width="4.5" stroke-linecap="round"/>
            <line x1="64" y1="40" x2="64" y2="49" stroke="#fde047" stroke-width="4.5" stroke-linecap="round"/>
            <path d="M18 18l2-4 2 4 4 2-4 2-2 4-2-4-4-2z" fill="#86efac"/>
          </svg>
        </div>
      `;
    }

    if (card.subtype === 'inspect') {
      return `
        <div class="action-art">
          <svg viewBox="0 0 80 80" class="card-svg">
            <rect x="2" y="2" width="76" height="76" rx="10" fill="#0c2438" stroke="#38bdf8" stroke-width="2.5"/>
            <circle cx="36" cy="36" r="16" fill="#082f49" stroke="#7dd3fc" stroke-width="4"/>
            <line x1="48" y1="48" x2="64" y2="64" stroke="#f59e0b" stroke-width="7" stroke-linecap="round"/>
            <ellipse cx="36" cy="36" rx="10" ry="6" fill="#e0f2fe"/>
            <circle cx="36" cy="36" r="3.5" fill="#0284c7"/>
          </svg>
        </div>
      `;
    }

    if (card.subtype === 'swap_hat') {
      return `
        <div class="action-art">
          <svg viewBox="0 0 80 80" class="card-svg">
            <rect x="2" y="2" width="76" height="76" rx="10" fill="#2e1742" stroke="#c084fc" stroke-width="2.5"/>
            <path d="M22 44c0-11 8-18 18-18s18 7 18 18H22z" fill="#9333ea" stroke="#e9d5ff" stroke-width="2"/>
            <rect x="16" y="42" width="48" height="7" rx="3" fill="#7e22ce" stroke="#e9d5ff" stroke-width="1.8"/>
            <path d="M18 60h44M54 54l8 6-8 6M26 54l-8 6 8 6" fill="none" stroke="#fde047" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
      `;
    }

    if (card.subtype === 'swap_hand') {
      return `
        <div class="action-art">
          <svg viewBox="0 0 80 80" class="card-svg">
            <rect x="2" y="2" width="76" height="76" rx="10" fill="#2b2112" stroke="#fb923c" stroke-width="2.5"/>
            <rect x="14" y="18" width="22" height="30" rx="4" fill="#fef3c7" stroke="#b45309" stroke-width="2" transform="rotate(-10 25 33)"/>
            <rect x="44" y="32" width="22" height="30" rx="4" fill="#dbeafe" stroke="#1d4ed8" stroke-width="2" transform="rotate(10 55 47)"/>
            <path d="M40 19h18l-5-5m-13 47H22l5 5" fill="none" stroke="#fbbf24" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
      `;
    }

    if (card.subtype === 'thief') {
      return `
        <div class="action-art">
          <svg viewBox="0 0 80 80" class="card-svg">
            <rect x="2" y="2" width="76" height="76" rx="10" fill="#271d14" stroke="#facc15" stroke-width="2.5"/>
            <circle cx="40" cy="36" r="18" fill="#18181b" stroke="#52525b" stroke-width="2"/>
            <rect x="24" y="28" width="32" height="11" rx="5" fill="#09090b"/>
            <circle cx="33" cy="33.5" r="2.5" fill="#fde047"/>
            <circle cx="47" cy="33.5" r="2.5" fill="#fde047"/>
            <circle cx="56" cy="56" r="11" fill="#facc15" stroke="#854d0e" stroke-width="2"/>
            <text x="56" y="61" text-anchor="middle" font-size="14" font-weight="900" fill="#422006">$</text>
          </svg>
        </div>
      `;
    }

    if (card.subtype === 'quake_goals') {
      return `
        <div class="action-art">
          <svg viewBox="0 0 80 80" class="card-svg">
            <rect x="2" y="2" width="76" height="76" rx="10" fill="#2c130e" stroke="#f97316" stroke-width="2.5"/>
            <path d="M10 62L32 22l10 18 10-22 18 44z" fill="#7c2d12" stroke="#fb923c" stroke-width="2"/>
            <path d="M36 10l-6 20 8-2-6 20 16-24-8 2z" fill="#fde047"/>
            <circle cx="22" cy="24" r="7" fill="#1c140e" stroke="#facc15" stroke-width="1.8"/>
            <text x="22" y="28" text-anchor="middle" font-size="11" font-weight="900" fill="#fde047">?</text>
            <circle cx="58" cy="24" r="7" fill="#1c140e" stroke="#facc15" stroke-width="1.8"/>
            <text x="58" y="28" text-anchor="middle" font-size="11" font-weight="900" fill="#fde047">?</text>
          </svg>
        </div>
      `;
    }

    if (card.subtype === 'pass_hands') {
      return `
        <div class="action-art">
          <svg viewBox="0 0 80 80" class="card-svg">
            <rect x="2" y="2" width="76" height="76" rx="10" fill="#1b1636" stroke="#a855f7" stroke-width="2.5"/>
            <circle cx="40" cy="40" r="22" fill="none" stroke="#c084fc" stroke-width="4" stroke-dasharray="28 10"/>
            <polygon points="62,36 69,47 55,46" fill="#fde047"/>
            <polygon points="18,44 11,33 25,34" fill="#fde047"/>
            <rect x="31" y="29" width="18" height="22" rx="3" fill="#fef3c7" stroke="#b45309" stroke-width="2"/>
          </svg>
        </div>
      `;
    }

    if (card.subtype === 'mass_repair') {
      return `
        <div class="action-art">
          <svg viewBox="0 0 80 80" class="card-svg">
            <rect x="2" y="2" width="76" height="76" rx="10" fill="#0d291a" stroke="#4ade80" stroke-width="2.5"/>
            <path d="M44 12L24 44h16l-6 24 24-34H42z" fill="#fde047" stroke="#16a34a" stroke-width="2.5" stroke-linejoin="round"/>
            <path d="M16 22l2-4 2 4 4 2-4 2-2 4-2-4-4-2z" fill="#86efac"/>
            <path d="M62 56l2-4 2 4 4 2-4 2-2 4-2-4-4-2z" fill="#86efac"/>
          </svg>
        </div>
      `;
    }

    if (card.subtype === 'gold_rain') {
      return `
        <div class="action-art">
          <svg viewBox="0 0 80 80" class="card-svg">
            <rect x="2" y="2" width="76" height="76" rx="10" fill="#3b2608" stroke="#fde047" stroke-width="2.5"/>
            <circle cx="28" cy="30" r="10" fill="#facc15" stroke="#a16207" stroke-width="2"/>
            <circle cx="52" cy="26" r="9" fill="#fde047" stroke="#a16207" stroke-width="2"/>
            <circle cx="40" cy="48" r="14" fill="#facc15" stroke="#854d0e" stroke-width="2.2"/>
            <text x="40" y="54" text-anchor="middle" font-size="16" font-weight="900" fill="#422006">+1</text>
            <path d="M18 54l2-4 2 4 4 2-4 2-2 4-2-4-4-2z" fill="#ffffff"/>
          </svg>
        </div>
      `;
    }

    return '';
  }

  window.SaboteurSVG = {
    toolIconSVG,
    renderDwarfPortraitSVG,
    renderPathSVG,
    renderActionCardSVG,
  };
})();
