// Core Saboteur Game Engine (Classic + Full Saboteur 2 Expansion)
(function () {
  const DIRS = [
    { key: 'N', dx: 0, dy: -1, opp: 'S' },
    { key: 'E', dx: 1, dy: 0, opp: 'W' },
    { key: 'S', dx: 0, dy: 1, opp: 'N' },
    { key: 'W', dx: -1, dy: 0, opp: 'E' },
  ];

  const TOOLS = ['lamp', 'pickaxe', 'cart'];

  const GOAL_COORDS = [
    { x: 8, y: -2, posKey: 'posTop' },
    { x: 8, y: 0, posKey: 'posMid' },
    { x: 8, y: 2, posKey: 'posBot' },
  ];

  function cellKey(x, y) {
    return `${x},${y}`;
  }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function rotateOpen(open, rotated) {
    if (!rotated) return { ...open };
    return {
      N: !!open.S,
      E: !!open.W,
      S: !!open.N,
      W: !!open.E,
    };
  }

  function makePathDef(idPrefix, openStr, connected, count, extra = {}) {
    const open = {
      N: openStr.includes('N'),
      E: openStr.includes('E'),
      S: openStr.includes('S'),
      W: openStr.includes('W'),
    };
    const list = [];
    for (let i = 0; i < count; i++) {
      list.push({
        id: `${idPrefix}_${i}_${Math.random().toString(36).slice(2, 6)}`,
        type: 'path',
        open,
        connected,
        door: extra.door || null, // 'blue' | 'green' | null
        ladder: !!extra.ladder,
        bridge: !!extra.bridge,
        crystals: extra.crystals || 0,
      });
    }
    return list;
  }

  function createMainDeck(expansion = 'classic', anniversary = true) {
    let cards = [];
    // 31 Classic connected path cards
    cards = cards.concat(makePathDef('p_cross', 'NESW', true, 5));
    cards = cards.concat(makePathDef('p_th', 'ESW', true, 5));
    cards = cards.concat(makePathDef('p_tv', 'NES', true, 5));
    cards = cards.concat(makePathDef('p_sh', 'EW', true, 3));
    cards = cards.concat(makePathDef('p_sv', 'NS', true, 4));
    cards = cards.concat(makePathDef('p_cne', 'NE', true, 5));
    cards = cards.concat(makePathDef('p_cnw', 'NW', true, 4));

    // 9 Classic dead-end path cards
    cards = cards.concat(makePathDef('d_n', 'N', false, 1));
    cards = cards.concat(makePathDef('d_e', 'E', false, 1));
    cards = cards.concat(makePathDef('d_ns', 'NS', false, 1));
    cards = cards.concat(makePathDef('d_ew', 'EW', false, 1));
    cards = cards.concat(makePathDef('d_ne', 'NE', false, 1));
    cards = cards.concat(makePathDef('d_nw', 'NW', false, 1));
    cards = cards.concat(makePathDef('d_nes', 'NES', false, 1));
    cards = cards.concat(makePathDef('d_esw', 'ESW', false, 1));
    cards = cards.concat(makePathDef('d_nesw', 'NESW', false, 1));

    // 27 Classic action cards
    let uid = 0;
    const addAction = (subtype, extra, count) => {
      for (let i = 0; i < count; i++) {
        cards.push({
          id: `a_${subtype}_${uid++}`,
          type: 'action',
          subtype,
          ...extra,
        });
      }
    };

    addAction('break', { tool: 'lamp' }, 3);
    addAction('break', { tool: 'pickaxe' }, 3);
    addAction('break', { tool: 'cart' }, 3);
    addAction('repair', { tools: ['lamp'] }, 2);
    addAction('repair', { tools: ['pickaxe'] }, 2);
    addAction('repair', { tools: ['cart'] }, 2);
    addAction('repair', { tools: ['lamp', 'pickaxe'] }, 1);
    addAction('repair', { tools: ['lamp', 'cart'] }, 1);
    addAction('repair', { tools: ['pickaxe', 'cart'] }, 1);
    addAction('map', {}, 6);
    addAction('rockfall', {}, 3);

    // ==================== SABOTEUR 2 EXPANSION CARDS ====================
    if (expansion === 's2') {
      // Doors (3 Blue, 3 Green)
      cards = cards.concat(makePathDef('s2_db_ew', 'EW', true, 1, { door: 'blue' }));
      cards = cards.concat(makePathDef('s2_db_ne', 'NE', true, 1, { door: 'blue' }));
      cards = cards.concat(makePathDef('s2_db_nes', 'NES', true, 1, { door: 'blue' }));

      cards = cards.concat(makePathDef('s2_dg_ew', 'EW', true, 1, { door: 'green' }));
      cards = cards.concat(makePathDef('s2_dg_nw', 'NW', true, 1, { door: 'green' }));
      cards = cards.concat(makePathDef('s2_dg_esw', 'ESW', true, 1, { door: 'green' }));

      // Ladders (4 cards — act as secondary Start points!)
      cards = cards.concat(makePathDef('s2_lad_ne', 'NE', true, 1, { ladder: true }));
      cards = cards.concat(makePathDef('s2_lad_nw', 'NW', true, 1, { ladder: true }));
      cards = cards.concat(makePathDef('s2_lad_nes', 'NES', true, 1, { ladder: true }));
      cards = cards.concat(makePathDef('s2_lad_esw', 'ESW', true, 1, { ladder: true }));

      // Overpass Bridges (2 cards — N-S and E-W cross without merging!)
      cards = cards.concat(makePathDef('s2_bridge', 'NESW', true, 2, { bridge: true }));

      // Crystal Paths (6 cards — score for Geologist!)
      cards = cards.concat(makePathDef('s2_cry_ew', 'EW', true, 1, { crystals: 1 }));
      cards = cards.concat(makePathDef('s2_cry_ns', 'NS', true, 1, { crystals: 1 }));
      cards = cards.concat(makePathDef('s2_cry_ne', 'NE', true, 1, { crystals: 1 }));
      cards = cards.concat(makePathDef('s2_cry_nw', 'NW', true, 1, { crystals: 1 }));
      cards = cards.concat(makePathDef('s2_cry_nes', 'NES', true, 1, { crystals: 1 }));
      cards = cards.concat(makePathDef('s2_cry_esw', 'ESW', true, 1, { crystals: 1 }));

      // Saboteur 2 New Action Cards (16 cards)
      addAction('trapped', {}, 3);
      addAction('free', {}, 4);
      addAction('inspect', {}, 2);
      addAction('swap_hat', {}, 2);
      addAction('swap_hand', {}, 2);
      addAction('thief', {}, 3);
    }

    // ==================== 20TH ANNIVERSARY FUN EVENT CARDS ====================
    if (anniversary) {
      addAction('quake_goals', {}, 2);
      addAction('pass_hands', {}, 2);
      addAction('mass_repair', {}, 2);
      addAction('gold_rain', {}, 2);
    }

    return shuffle(cards);
  }

  function createGoldDeck() {
    const deck = [];
    for (let i = 0; i < 16; i++) deck.push(1);
    for (let i = 0; i < 8; i++) deck.push(2);
    for (let i = 0; i < 4; i++) deck.push(3);
    return shuffle(deck);
  }

  function getRoleConfig(playerCount, saboteurMode = 'balanced') {
    if (saboteurMode === 'classic') {
      const configs = {
        3: { miners: 3, saboteurs: 1, exact: false },
        4: { miners: 4, saboteurs: 1, exact: false },
        5: { miners: 4, saboteurs: 2, exact: false },
        6: { miners: 5, saboteurs: 2, exact: false },
        7: { miners: 5, saboteurs: 3, exact: false },
        8: { miners: 6, saboteurs: 3, exact: false },
        9: { miners: 7, saboteurs: 3, exact: false },
        10: { miners: 7, saboteurs: 4, exact: false },
      };
      return configs[playerCount] || { miners: 6, saboteurs: 3, exact: false };
    }

    if (saboteurMode === 'chaos') {
      const sabMap = { 3: 1, 4: 2, 5: 2, 6: 3, 7: 3, 8: 4, 9: 4, 10: 5 };
      const saboteurs = sabMap[playerCount] || Math.max(1, Math.floor(playerCount / 2));
      return { miners: playerCount - saboteurs, saboteurs, exact: true };
    }

    const sabMap = { 3: 1, 4: 1, 5: 2, 6: 2, 7: 3, 8: 3, 9: 3, 10: 4 };
    const saboteurs = sabMap[playerCount] || 2;
    return { miners: playerCount - saboteurs, saboteurs, exact: true };
  }

  function buildS2RoleDistribution(playerCount, saboteurMode) {
    // Full Saboteur 2 role set supporting up to 10 players + spare roles for Swap Hats
    const fullPool = [
      'blue_miner',
      'blue_miner',
      'blue_miner',
      'blue_miner',
      'green_miner',
      'green_miner',
      'green_miner',
      'green_miner',
      'boss',
      'profiteer',
      'geologist',
      'geologist',
      'saboteur',
      'saboteur',
      'saboteur',
      'saboteur',
      'saboteur',
    ];

    if (saboteurMode === 'classic') {
      const shuffled = shuffle(fullPool);
      return {
        dealt: shuffled.slice(0, playerCount),
        unused: shuffled.slice(playerCount),
      };
    }

    const cfg = getRoleConfig(playerCount, saboteurMode);
    const sabCount = cfg.saboteurs;
    const nonSabCount = playerCount - sabCount;

    let pickedNonSab = [];
    if (nonSabCount >= 2) {
      pickedNonSab = ['blue_miner', 'green_miner'];
      const rem = shuffle([
        'geologist',
        'boss',
        'profiteer',
        'blue_miner',
        'green_miner',
        'geologist',
        'blue_miner',
        'green_miner',
      ]);
      pickedNonSab = pickedNonSab.concat(rem.slice(0, nonSabCount - 2));
    } else {
      pickedNonSab = shuffle(['blue_miner', 'green_miner', 'geologist']).slice(0, nonSabCount);
    }

    const dealt = shuffle(
      Array(sabCount).fill('saboteur').concat(pickedNonSab)
    );

    const unused = fullPool.slice();
    for (const r of dealt) {
      const idx = unused.indexOf(r);
      if (idx !== -1) unused.splice(idx, 1);
    }
    return { dealt, unused: shuffle(unused) };
  }

  function getStartingHandSize(playerCount, expansion) {
    if (expansion === 's2') return playerCount <= 7 ? 6 : 5;
    if (playerCount <= 5) return 6;
    if (playerCount <= 7) return 5;
    return 4;
  }

  function createGame(playerConfigs, options = {}) {
    const players = playerConfigs.map((cfg, idx) => ({
      id: idx,
      name: cfg.name.trim() || `Dwarf ${idx + 1}`,
      isAI: !!cfg.isAI,
      disconnected: false,
      gold: 0,
      role: 'miner',
      hand: [],
      broken: { lamp: false, pickaxe: false, cart: false },
      trapped: false,
      hasThief: false,
      knownGoals: {}, // "8,-2" -> 'gold' | 'stone'
      knownRoles: {}, // playerId -> role (from Inspection)
    }));

    const state = {
      round: 0,
      maxRounds: 3,
      expansion: options.expansion || 'classic', // 'classic' | 's2'
      anniversary: options.anniversary !== false,
      saboteurMode: options.saboteurMode || 'balanced',
      players,
      unusedRoles: [],
      goldDeck: createGoldDeck(),
      deck: [],
      discardCount: 0,
      board: {},
      currentPlayerIndex: 0,
      startingPlayerIndex: 0,
      phase: 'playing', // 'playing' | 'round_end' | 'game_over'
      roundResult: null,
      logs: [],
      suspicion: {},
    };

    startNextRound(state);
    return state;
  }

  function startNextRound(state) {
    state.round += 1;
    state.phase = 'playing';
    state.roundResult = null;
    state.deck = createMainDeck(state.expansion, state.anniversary);
    state.discardCount = 0;
    state.board = {};
    state.suspicion = {};

    let dealtRoles = [];
    if (state.expansion === 's2') {
      const dist = buildS2RoleDistribution(state.players.length, state.saboteurMode);
      dealtRoles = dist.dealt;
      state.unusedRoles = dist.unused;
    } else {
      const cfg = getRoleConfig(state.players.length, state.saboteurMode);
      const rolePool = [];
      for (let i = 0; i < cfg.miners; i++) rolePool.push('miner');
      for (let i = 0; i < cfg.saboteurs; i++) rolePool.push('saboteur');
      const shuffledRoles = shuffle(rolePool);
      dealtRoles = shuffledRoles.slice(0, state.players.length);
      state.unusedRoles = shuffledRoles.slice(state.players.length);
    }

    const handSize = getStartingHandSize(state.players.length, state.expansion);
    state.players.forEach((p, idx) => {
      p.role = dealtRoles[idx];
      p.hand = state.deck.splice(0, handSize);
      p.broken = { lamp: false, pickaxe: false, cart: false };
      p.trapped = false;
      p.hasThief = false;
      p.knownGoals = {};
      p.knownRoles = {};
      state.suspicion[p.id] = 0;
    });

    // Place Start card
    state.board[cellKey(0, 0)] = {
      kind: 'start',
      x: 0,
      y: 0,
      open: { N: true, E: true, S: true, W: true },
      connected: true,
      rotated: false,
      door: null,
      ladder: false,
      bridge: false,
      crystals: 0,
    };

    // Place 3 hidden Goal cards
    const goalTypes = shuffle([
      { goalType: 'gold', open: { N: true, E: true, S: true, W: true } },
      { goalType: 'stone', open: { N: true, E: true, S: false, W: false } },
      { goalType: 'stone', open: { N: true, E: false, S: false, W: true } },
    ]);

    GOAL_COORDS.forEach((gc, idx) => {
      state.board[cellKey(gc.x, gc.y)] = {
        kind: 'goal',
        x: gc.x,
        y: gc.y,
        posKey: gc.posKey,
        goalType: goalTypes[idx].goalType,
        open: goalTypes[idx].open,
        connected: true,
        revealed: false,
        rotated: false,
        door: null,
        ladder: false,
        bridge: false,
        crystals: 0,
      };
    });

    state.currentPlayerIndex = state.startingPlayerIndex % state.players.length;
    state.startingPlayerIndex = (state.startingPlayerIndex + 1) % state.players.length;

    state.logs.unshift({
      key: 'logStartRound',
      vars: { round: state.round, hand: handSize },
      tone: 'system',
    });
  }

  // BFS supporting Ladders (extra starts), Bridges (N-S / E-W separated), and optional doorFilter ('blue' | 'green' | null)
  function bfsReachable(board, doorFilter = null) {
    // Queue entries: { x, y, viaAxis: 'any' | 'NS' | 'EW' }
    const visitedStates = new Set();
    const reachableCells = new Set();
    const queue = [];

    const enqueue = (x, y, viaAxis) => {
      const k = cellKey(x, y);
      const stateKey = `${k}|${viaAxis}`;
      if (visitedStates.has(stateKey)) return;
      visitedStates.add(stateKey);
      reachableCells.add(k);
      queue.push({ x, y, viaAxis });
    };

    // Start card (0,0) AND any Ladder cards on board are valid BFS origins!
    for (const cell of Object.values(board)) {
      if (cell.kind === 'start' || cell.ladder) {
        if (doorFilter && cell.door && cell.door !== doorFilter) continue;
        enqueue(cell.x, cell.y, 'any');
      }
    }

    while (queue.length > 0) {
      const { x, y, viaAxis } = queue.shift();
      const cell = board[cellKey(x, y)];
      if (!cell || !cell.connected) continue;
      if (cell.kind === 'goal' && !cell.revealed) continue;
      if (doorFilter && cell.door && cell.door !== doorFilter) continue;

      const open = rotateOpen(cell.open, cell.rotated);

      for (const d of DIRS) {
        if (!open[d.key]) continue;
        // Bridge check: if this cell is a bridge, can only exit along the same axis we entered!
        const dirAxis = d.key === 'N' || d.key === 'S' ? 'NS' : 'EW';
        if (cell.bridge && viaAxis !== 'any' && viaAxis !== dirAxis) {
          continue;
        }

        const nx = x + d.dx;
        const ny = y + d.dy;
        const nKey = cellKey(nx, ny);
        const neighbor = board[nKey];
        if (!neighbor) continue;
        if (neighbor.kind === 'goal' && !neighbor.revealed) continue;
        if (doorFilter && neighbor.door && neighbor.door !== doorFilter) continue;

        const nOpen = rotateOpen(neighbor.open, neighbor.rotated);
        if (!nOpen[d.opp]) continue;

        if (neighbor.connected) {
          const nextAxis = neighbor.bridge ? dirAxis : 'any';
          enqueue(nx, ny, nextAxis);
        }
      }
    }

    return { reachableCells, visitedStates };
  }

  function getReachableConnectedCells(board) {
    return bfsReachable(board, null).reachableCells;
  }

  function isPlayerBroken(player) {
    return player.broken.lamp || player.broken.pickaxe || player.broken.cart;
  }

  function canPlayerPlacePath(player) {
    return !isPlayerBroken(player) && !player.trapped;
  }

  function canPlacePath(board, card, x, y, rotated) {
    if (!card || card.type !== 'path') return false;
    const key = cellKey(x, y);
    if (board[key]) return false;

    const open = rotateOpen(card.open, rotated);
    const { reachableCells, visitedStates } = bfsReachable(board, null);

    let connectsToReachable = false;
    let touchesAnyRevealed = false;

    for (const d of DIRS) {
      const nx = x + d.dx;
      const ny = y + d.dy;
      const nKey = cellKey(nx, ny);
      const neighbor = board[nKey];
      if (!neighbor) continue;

      if (neighbor.kind === 'goal' && !neighbor.revealed) {
        continue;
      }

      touchesAnyRevealed = true;
      const nOpen = rotateOpen(neighbor.open, neighbor.rotated);
      if (!!open[d.key] !== !!nOpen[d.opp]) {
        return false;
      }

      if (open[d.key] && nOpen[d.opp] && reachableCells.has(nKey)) {
        // Check bridge alignment on neighbor
        if (neighbor.bridge) {
          const dirAxis = d.key === 'N' || d.key === 'S' ? 'NS' : 'EW';
          if (visitedStates.has(`${nKey}|${dirAxis}`) || visitedStates.has(`${nKey}|any`)) {
            connectsToReachable = true;
          }
        } else {
          connectsToReachable = true;
        }
      }
    }

    // Ladders can be placed adjacent to ANY revealed card (even if disconnected) as long as edges match!
    if (card.ladder && touchesAnyRevealed) {
      return true;
    }

    return connectsToReachable;
  }

  function getValidPlacements(board, card, rotated) {
    if (!card || card.type !== 'path') return [];
    const candidates = new Set();
    const sourceCells = card.ladder
      ? Object.values(board).filter((c) => c.kind !== 'goal' || c.revealed)
      : Array.from(getReachableConnectedCells(board)).map((k) => board[k]);

    for (const cell of sourceCells) {
      if (!cell) continue;
      const open = rotateOpen(cell.open, cell.rotated);
      for (const d of DIRS) {
        if (!card.ladder && !open[d.key]) continue;
        const nx = cell.x + d.dx;
        const ny = cell.y + d.dy;
        const nKey = cellKey(nx, ny);
        if (!board[nKey]) {
          candidates.add(nKey);
        }
      }
    }

    const valid = [];
    for (const key of candidates) {
      const [x, y] = key.split(',').map(Number);
      if (canPlacePath(board, card, x, y, rotated)) {
        valid.push({ x, y });
      }
    }
    return valid;
  }

  function checkAndRevealGoals(state, placedX, placedY) {
    const placed = state.board[cellKey(placedX, placedY)];
    if (!placed || !placed.connected) return { goldFound: false, goldKey: null };

    const { reachableCells, visitedStates } = bfsReachable(state.board, null);
    const pKey = cellKey(placedX, placedY);
    if (!reachableCells.has(pKey)) return { goldFound: false, goldKey: null };

    const open = rotateOpen(placed.open, placed.rotated);
    let goldFound = false;
    let goldKey = null;

    for (const d of DIRS) {
      if (!open[d.key]) continue;
      if (placed.bridge) {
        const dirAxis = d.key === 'N' || d.key === 'S' ? 'NS' : 'EW';
        if (!visitedStates.has(`${pKey}|${dirAxis}`) && !visitedStates.has(`${pKey}|any`)) {
          continue;
        }
      }

      const gx = placedX + d.dx;
      const gy = placedY + d.dy;
      const gKey = cellKey(gx, gy);
      const goal = state.board[gKey];
      if (!goal || goal.kind !== 'goal' || goal.revealed) continue;

      goal.revealed = true;
      if (goal.goalType === 'stone') {
        const open0 = rotateOpen(goal.open, false);
        const open180 = rotateOpen(goal.open, true);
        if (!open0[d.opp] && open180[d.opp]) {
          goal.rotated = true;
        }
      }

      if (goal.goalType === 'gold') {
        goldFound = true;
        goldKey = gKey;
        state.logs.unshift({
          key: 'logRevealGold',
          vars: { x: gx, y: gy },
          tone: 'gold',
        });
      } else {
        state.logs.unshift({
          key: 'logRevealStone',
          vars: { x: gx, y: gy },
          tone: 'info',
        });
      }
    }

    return { goldFound, goldKey };
  }

  function drawCardForPlayer(state, player) {
    if (state.deck.length > 0) {
      player.hand.push(state.deck.pop());
    }
  }

  function finishRound(state, winnerRole, winningPlayerId, goldKey = null) {
    state.phase = 'round_end';
    const earnings = {};
    state.players.forEach((p) => {
      earnings[p.id] = 0;
    });

    if (state.expansion === 'classic') {
      if (winnerRole === 'miner') {
        const miners = state.players.filter((p) => p.role === 'miner');
        const nuggetCount = Math.min(state.players.length, state.goldDeck.length);
        const drawn = state.goldDeck.splice(0, nuggetCount).sort((a, b) => b - a);
        const startIdx = Math.max(0, miners.findIndex((m) => m.id === winningPlayerId));
        for (let i = 0; i < drawn.length; i++) {
          const recipient = miners[(startIdx + i) % miners.length];
          if (recipient) {
            earnings[recipient.id] += drawn[i];
            recipient.gold += drawn[i];
          }
        }
      } else {
        const saboteurs = state.players.filter((p) => p.role === 'saboteur');
        const count = saboteurs.length;
        const reward = count === 1 ? 4 : count <= 3 ? 3 : 2;
        saboteurs.forEach((s) => {
          earnings[s.id] = reward;
          s.gold += reward;
        });
      }
    } else {
      // ==================== SABOTEUR 2 SCORING ====================
      let resolvedWinner = winnerRole; // 'blue' | 'green' | 'miner' | 'saboteur'

      if (winnerRole === 'miner' && goldKey) {
        const blueCan = bfsReachable(state.board, 'blue').reachableCells.has(goldKey);
        const greenCan = bfsReachable(state.board, 'green').reachableCells.has(goldKey);
        const digger = winningPlayerId !== null ? state.players[winningPlayerId] : null;

        if (blueCan && !greenCan) {
          resolvedWinner = 'blue';
        } else if (greenCan && !blueCan) {
          resolvedWinner = 'green';
        } else if (blueCan && greenCan) {
          if (digger && digger.role === 'blue_miner') resolvedWinner = 'blue';
          else if (digger && digger.role === 'green_miner') resolvedWinner = 'green';
          else resolvedWinner = 'miner'; // Both Blue & Green share
        } else {
          // Both doors block the only route! Saboteurs win!
          resolvedWinner = 'saboteur';
        }
      }

      winnerRole = resolvedWinner;

      // 1. Determine base winners (excluding trapped players!)
      let winners = [];
      if (resolvedWinner === 'saboteur') {
        winners = state.players.filter(
          (p) => !p.trapped && (p.role === 'saboteur' || p.role === 'profiteer')
        );
      } else {
        winners = state.players.filter((p) => {
          if (p.trapped) return false;
          if (p.role === 'boss' || p.role === 'profiteer') return true;
          if (resolvedWinner === 'blue') return p.role === 'blue_miner';
          if (resolvedWinner === 'green') return p.role === 'green_miner';
          return p.role === 'blue_miner' || p.role === 'green_miner';
        });
      }

      const wCount = winners.length;
      const baseShare = wCount <= 1 ? 5 : wCount === 2 ? 4 : wCount === 3 ? 3 : wCount === 4 ? 2 : 1;

      for (const p of winners) {
        let amt = baseShare;
        if (p.role === 'boss') amt = Math.max(1, baseShare - 1);
        if (p.role === 'profiteer') amt = Math.max(1, baseShare - 2);
        earnings[p.id] += amt;
        p.gold += amt;
      }

      // 2. Geologist Crystal Bonus (independent of win/loss, must not be trapped!)
      const totalCrystals = Object.values(state.board).reduce(
        (sum, c) => sum + (c.crystals || 0),
        0
      );
      const geologists = state.players.filter((p) => p.role === 'geologist' && !p.trapped);
      if (totalCrystals > 0 && geologists.length > 0) {
        const perGeo = Math.max(1, Math.floor(totalCrystals / geologists.length));
        geologists.forEach((g) => {
          earnings[g.id] += perGeo;
          g.gold += perGeo;
        });
        state.logs.unshift({
          key: 'logGeologistBonus',
          vars: { crystals: totalCrystals },
          tone: 'info',
        });
      }

      // 3. Thief Resolution (steal 1 gold from richest other player)
      const thieves = state.players.filter((p) => p.hasThief && !p.trapped);
      for (const thief of thieves) {
        const targets = state.players
          .filter((p) => p.id !== thief.id && p.gold > 0)
          .sort((a, b) => b.gold - a.gold);
        if (targets.length > 0) {
          const victim = targets[0];
          victim.gold -= 1;
          thief.gold += 1;
          earnings[victim.id] -= 1;
          earnings[thief.id] += 1;
          state.logs.unshift({
            key: 'logThiefSteal',
            vars: { thief: thief.name, victim: victim.name },
            tone: 'warn',
          });
        }
      }
    }

    // Reveal all goal cards at round end
    GOAL_COORDS.forEach((gc) => {
      const g = state.board[cellKey(gc.x, gc.y)];
      if (g) g.revealed = true;
    });

    state.roundResult = {
      winnerRole,
      winningPlayerName:
        winningPlayerId !== null && winningPlayerId !== undefined
          ? state.players[winningPlayerId].name
          : '',
      earnings,
    };
  }

  function advanceTurn(state) {
    if (state.phase !== 'playing') return;

    const anyCardsLeft =
      state.deck.length > 0 || state.players.some((p) => p.hand.length > 0);
    if (!anyCardsLeft) {
      finishRound(state, 'saboteur', null);
      return;
    }

    const n = state.players.length;
    for (let step = 1; step <= n; step++) {
      const nextIdx = (state.currentPlayerIndex + step) % n;
      if (state.players[nextIdx].hand.length > 0) {
        state.currentPlayerIndex = nextIdx;
        return;
      }
    }

    finishRound(state, 'saboteur', null);
  }

  function playPathCard(state, playerId, cardIndex, x, y, rotated) {
    const player = state.players[playerId];
    const card = player.hand[cardIndex];
    if (!card || card.type !== 'path') return { ok: false };
    if (!canPlayerPlacePath(player)) return { ok: false };
    if (!canPlacePath(state.board, card, x, y, rotated)) return { ok: false };

    player.hand.splice(cardIndex, 1);
    state.board[cellKey(x, y)] = {
      kind: 'path',
      x,
      y,
      open: { ...card.open },
      connected: card.connected,
      rotated: !!rotated,
      door: card.door || null,
      ladder: !!card.ladder,
      bridge: !!card.bridge,
      crystals: card.crystals || 0,
      placedBy: playerId,
    };

    if (!card.connected) {
      state.suspicion[playerId] = (state.suspicion[playerId] || 0) + 3;
      state.logs.unshift({
        key: 'logPlayDeadEnd',
        vars: { player: player.name, x, y },
        tone: 'warn',
      });
    } else {
      const effOpen = rotateOpen(card.open, rotated);
      if (effOpen.E && x >= 1) {
        state.suspicion[playerId] = (state.suspicion[playerId] || 0) - 1;
      } else if (!effOpen.E && x >= 3) {
        state.suspicion[playerId] = (state.suspicion[playerId] || 0) + 0.5;
      }
      state.logs.unshift({
        key: 'logPlayPath',
        vars: { player: player.name, x, y },
        tone: 'normal',
      });
    }

    const { goldFound, goldKey } = checkAndRevealGoals(state, x, y);
    drawCardForPlayer(state, player);

    if (goldFound) {
      finishRound(state, 'miner', playerId, goldKey);
    } else {
      advanceTurn(state);
    }
    return { ok: true, goldFound };
  }

  function playBreakCard(state, playerId, cardIndex, targetPlayerId) {
    const player = state.players[playerId];
    const target = state.players[targetPlayerId];
    const card = player.hand[cardIndex];
    if (!card || card.type !== 'action' || card.subtype !== 'break') return { ok: false };
    if (!target || target.broken[card.tool]) return { ok: false };

    player.hand.splice(cardIndex, 1);
    target.broken[card.tool] = true;
    if (playerId !== targetPlayerId) {
      state.suspicion[playerId] = (state.suspicion[playerId] || 0) + 1.2;
    }

    state.logs.unshift({
      key: 'logBreak',
      vars: { player: player.name, target: target.name, toolKey: card.tool },
      tone: 'danger',
    });

    drawCardForPlayer(state, player);
    advanceTurn(state);
    return { ok: true };
  }

  function playRepairCard(state, playerId, cardIndex, targetPlayerId, chosenTool) {
    const player = state.players[playerId];
    const target = state.players[targetPlayerId];
    const card = player.hand[cardIndex];
    if (!card || card.type !== 'action' || card.subtype !== 'repair') return { ok: false };
    if (!target) return { ok: false };

    const repairable = card.tools.filter((tl) => target.broken[tl]);
    if (repairable.length === 0) return { ok: false };

    const toolToFix =
      chosenTool && repairable.includes(chosenTool) ? chosenTool : repairable[0];

    player.hand.splice(cardIndex, 1);
    target.broken[toolToFix] = false;
    if (playerId !== targetPlayerId) {
      state.suspicion[playerId] = (state.suspicion[playerId] || 0) - 1;
    }

    state.logs.unshift({
      key: 'logRepair',
      vars: { player: player.name, target: target.name, toolKey: toolToFix },
      tone: 'good',
    });

    drawCardForPlayer(state, player);
    advanceTurn(state);
    return { ok: true };
  }

  function playRockfallCard(state, playerId, cardIndex, x, y) {
    const player = state.players[playerId];
    const card = player.hand[cardIndex];
    if (!card || card.type !== 'action' || card.subtype !== 'rockfall') return { ok: false };
    const key = cellKey(x, y);
    const cell = state.board[key];
    if (!cell || cell.kind !== 'path') return { ok: false };

    player.hand.splice(cardIndex, 1);
    const wasDeadEnd = !cell.connected;
    delete state.board[key];

    if (wasDeadEnd) state.suspicion[playerId] = (state.suspicion[playerId] || 0) - 1.5;
    else state.suspicion[playerId] = (state.suspicion[playerId] || 0) + 1.8;

    state.logs.unshift({
      key: 'logRockfall',
      vars: { player: player.name, x, y },
      tone: 'warn',
    });

    drawCardForPlayer(state, player);
    advanceTurn(state);
    return { ok: true };
  }

  function playMapCard(state, playerId, cardIndex, gx, gy) {
    const player = state.players[playerId];
    const card = player.hand[cardIndex];
    if (!card || card.type !== 'action' || card.subtype !== 'map') return { ok: false };
    const key = cellKey(gx, gy);
    const goal = state.board[key];
    if (!goal || goal.kind !== 'goal' || goal.revealed) return { ok: false };

    player.hand.splice(cardIndex, 1);
    player.knownGoals[key] = goal.goalType;

    state.logs.unshift({
      key: 'logMap',
      vars: { player: player.name, posKey: goal.posKey },
      tone: 'info',
    });

    drawCardForPlayer(state, player);
    advanceTurn(state);
    return { ok: true, goalType: goal.goalType, posKey: goal.posKey };
  }

  // ==================== SABOTEUR 2 NEW ACTIONS ====================
  function playTrappedCard(state, playerId, cardIndex, targetPlayerId) {
    const player = state.players[playerId];
    const target = state.players[targetPlayerId];
    const card = player.hand[cardIndex];
    if (!card || card.type !== 'action' || card.subtype !== 'trapped') return { ok: false };
    if (!target || target.trapped) return { ok: false };

    player.hand.splice(cardIndex, 1);
    target.trapped = true;
    if (playerId !== targetPlayerId) {
      state.suspicion[playerId] = (state.suspicion[playerId] || 0) + 1.5;
    }

    state.logs.unshift({
      key: 'logTrapped',
      vars: { player: player.name, target: target.name },
      tone: 'danger',
    });

    drawCardForPlayer(state, player);
    advanceTurn(state);
    return { ok: true };
  }

  function playFreeCard(state, playerId, cardIndex, targetPlayerId) {
    const player = state.players[playerId];
    const target = state.players[targetPlayerId];
    const card = player.hand[cardIndex];
    if (!card || card.type !== 'action' || card.subtype !== 'free') return { ok: false };
    if (!target || !target.trapped) return { ok: false };

    player.hand.splice(cardIndex, 1);
    target.trapped = false;
    if (playerId !== targetPlayerId) {
      state.suspicion[playerId] = (state.suspicion[playerId] || 0) - 1.2;
    }

    state.logs.unshift({
      key: 'logFree',
      vars: { player: player.name, target: target.name },
      tone: 'good',
    });

    drawCardForPlayer(state, player);
    advanceTurn(state);
    return { ok: true };
  }

  function playInspectCard(state, playerId, cardIndex, targetPlayerId) {
    const player = state.players[playerId];
    const target = state.players[targetPlayerId];
    const card = player.hand[cardIndex];
    if (!card || card.type !== 'action' || card.subtype !== 'inspect') return { ok: false };
    if (!target || target.id === player.id) return { ok: false };

    player.hand.splice(cardIndex, 1);
    player.knownRoles[target.id] = target.role;

    state.logs.unshift({
      key: 'logInspect',
      vars: { player: player.name, target: target.name },
      tone: 'info',
    });

    drawCardForPlayer(state, player);
    advanceTurn(state);
    return { ok: true, targetName: target.name, targetRole: target.role };
  }

  function playSwapHatCard(state, playerId, cardIndex, targetPlayerId) {
    const player = state.players[playerId];
    const target = state.players[targetPlayerId];
    const card = player.hand[cardIndex];
    if (!card || card.type !== 'action' || card.subtype !== 'swap_hat') return { ok: false };
    if (!target || state.unusedRoles.length === 0) return { ok: false };

    player.hand.splice(cardIndex, 1);
    const oldRole = target.role;
    const newRole = state.unusedRoles.shift();
    state.unusedRoles.push(oldRole);
    state.unusedRoles = shuffle(state.unusedRoles);
    target.role = newRole;

    state.logs.unshift({
      key: 'logSwapHat',
      vars: { player: player.name, target: target.name },
      tone: 'warn',
    });

    drawCardForPlayer(state, player);
    advanceTurn(state);
    return { ok: true, targetId: target.id, newRole };
  }

  function playSwapHandCard(state, playerId, cardIndex, targetPlayerId) {
    const player = state.players[playerId];
    const target = state.players[targetPlayerId];
    const card = player.hand[cardIndex];
    if (!card || card.type !== 'action' || card.subtype !== 'swap_hand') return { ok: false };
    if (!target || target.id === player.id) return { ok: false };

    player.hand.splice(cardIndex, 1);
    const tmp = player.hand;
    player.hand = target.hand;
    target.hand = tmp;

    // Refill target's hand by 1 (since active player spent 1 card before swapping)
    drawCardForPlayer(state, target);

    state.logs.unshift({
      key: 'logSwapHand',
      vars: { player: player.name, target: target.name },
      tone: 'warn',
    });

    advanceTurn(state);
    return { ok: true };
  }

  function playThiefCard(state, playerId, cardIndex) {
    const player = state.players[playerId];
    const card = player.hand[cardIndex];
    if (!card || card.type !== 'action' || card.subtype !== 'thief') return { ok: false };
    if (player.hasThief) return { ok: false };

    player.hand.splice(cardIndex, 1);
    player.hasThief = true;

    state.logs.unshift({
      key: 'logThiefPlay',
      vars: { player: player.name },
      tone: 'warn',
    });

    drawCardForPlayer(state, player);
    advanceTurn(state);
    return { ok: true };
  }

  // ==================== 20TH ANNIVERSARY EVENT ACTIONS ====================
  function playQuakeGoalsCard(state, playerId, cardIndex) {
    const player = state.players[playerId];
    const card = player.hand[cardIndex];
    if (!card || card.type !== 'action' || card.subtype !== 'quake_goals') return { ok: false };

    const hiddenGoals = GOAL_COORDS
      .map((gc) => state.board[cellKey(gc.x, gc.y)])
      .filter((g) => g && !g.revealed);
    if (hiddenGoals.length < 2) return { ok: false };

    player.hand.splice(cardIndex, 1);
    const shuffledTypes = shuffle(hiddenGoals.map((g) => ({ goalType: g.goalType, open: g.open })));
    hiddenGoals.forEach((g, idx) => {
      g.goalType = shuffledTypes[idx].goalType;
      g.open = shuffledTypes[idx].open;
      const k = cellKey(g.x, g.y);
      state.players.forEach((p) => {
        delete p.knownGoals[k];
      });
    });

    state.logs.unshift({
      key: 'logQuakeGoals',
      vars: { player: player.name },
      tone: 'warn',
    });

    drawCardForPlayer(state, player);
    advanceTurn(state);
    return { ok: true };
  }

  function playPassHandsCard(state, playerId, cardIndex) {
    const player = state.players[playerId];
    const card = player.hand[cardIndex];
    if (!card || card.type !== 'action' || card.subtype !== 'pass_hands') return { ok: false };

    player.hand.splice(cardIndex, 1);
    drawCardForPlayer(state, player);

    // Rotate everyone's hands clockwise by 1 seat!
    const n = state.players.length;
    const oldHands = state.players.map((p) => p.hand);
    for (let i = 0; i < n; i++) {
      state.players[(i + 1) % n].hand = oldHands[i];
    }

    state.logs.unshift({
      key: 'logPassHands',
      vars: { player: player.name },
      tone: 'warn',
    });

    advanceTurn(state);
    return { ok: true };
  }

  function playMassRepairCard(state, playerId, cardIndex) {
    const player = state.players[playerId];
    const card = player.hand[cardIndex];
    if (!card || card.type !== 'action' || card.subtype !== 'mass_repair') return { ok: false };

    player.hand.splice(cardIndex, 1);
    state.players.forEach((p) => {
      p.broken = { lamp: false, pickaxe: false, cart: false };
    });

    state.logs.unshift({
      key: 'logMassRepair',
      vars: { player: player.name },
      tone: 'good',
    });

    drawCardForPlayer(state, player);
    advanceTurn(state);
    return { ok: true };
  }

  function playGoldRainCard(state, playerId, cardIndex) {
    const player = state.players[playerId];
    const card = player.hand[cardIndex];
    if (!card || card.type !== 'action' || card.subtype !== 'gold_rain') return { ok: false };

    player.hand.splice(cardIndex, 1);
    player.gold += 1;

    state.logs.unshift({
      key: 'logGoldRain',
      vars: { player: player.name },
      tone: 'gold',
    });

    drawCardForPlayer(state, player);
    advanceTurn(state);
    return { ok: true };
  }

  function discardCard(state, playerId, cardIndex) {
    const player = state.players[playerId];
    if (!player.hand[cardIndex]) return { ok: false };
    player.hand.splice(cardIndex, 1);
    state.discardCount += 1;

    state.logs.unshift({
      key: 'logDiscard',
      vars: { player: player.name },
      tone: 'muted',
    });

    drawCardForPlayer(state, player);
    advanceTurn(state);
    return { ok: true };
  }

  window.SaboteurEngine = {
    DIRS,
    TOOLS,
    GOAL_COORDS,
    cellKey,
    rotateOpen,
    getRoleConfig,
    createGame,
    startNextRound,
    getReachableConnectedCells,
    isPlayerBroken,
    canPlayerPlacePath,
    canPlacePath,
    getValidPlacements,
    playPathCard,
    playBreakCard,
    playRepairCard,
    playRockfallCard,
    playMapCard,
    playTrappedCard,
    playFreeCard,
    playInspectCard,
    playSwapHatCard,
    playSwapHandCard,
    playThiefCard,
    playQuakeGoalsCard,
    playPassHandsCard,
    playMassRepairCard,
    playGoldRainCard,
    discardCard,
  };
})();
