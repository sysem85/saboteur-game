// Core Saboteur Game Engine (Classic 3-Round Rules)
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

  function makePathDef(idPrefix, openStr, connected, count) {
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
        shapeKey: `${openStr}_${connected ? 'c' : 'd'}`,
      });
    }
    return list;
  }

  function createMainDeck() {
    let cards = [];
    // 31 connected path cards (official Saboteur Classic distribution)
    cards = cards.concat(makePathDef('p_cross', 'NESW', true, 5));
    cards = cards.concat(makePathDef('p_th', 'ESW', true, 5));
    cards = cards.concat(makePathDef('p_tv', 'NES', true, 5));
    cards = cards.concat(makePathDef('p_sh', 'EW', true, 3));
    cards = cards.concat(makePathDef('p_sv', 'NS', true, 4));
    cards = cards.concat(makePathDef('p_cne', 'NE', true, 5));
    cards = cards.concat(makePathDef('p_cnw', 'NW', true, 4));

    // 9 dead-end path cards
    cards = cards.concat(makePathDef('d_n', 'N', false, 1));
    cards = cards.concat(makePathDef('d_e', 'E', false, 1));
    cards = cards.concat(makePathDef('d_ns', 'NS', false, 1));
    cards = cards.concat(makePathDef('d_ew', 'EW', false, 1));
    cards = cards.concat(makePathDef('d_ne', 'NE', false, 1));
    cards = cards.concat(makePathDef('d_nw', 'NW', false, 1));
    cards = cards.concat(makePathDef('d_nes', 'NES', false, 1));
    cards = cards.concat(makePathDef('d_esw', 'ESW', false, 1));
    cards = cards.concat(makePathDef('d_nesw', 'NESW', false, 1));

    // 27 action cards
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

    // 9 Break tool cards
    addAction('break', { tool: 'lamp' }, 3);
    addAction('break', { tool: 'pickaxe' }, 3);
    addAction('break', { tool: 'cart' }, 3);

    // 6 Single repair cards
    addAction('repair', { tools: ['lamp'] }, 2);
    addAction('repair', { tools: ['pickaxe'] }, 2);
    addAction('repair', { tools: ['cart'] }, 2);

    // 3 Dual repair cards
    addAction('repair', { tools: ['lamp', 'pickaxe'] }, 1);
    addAction('repair', { tools: ['lamp', 'cart'] }, 1);
    addAction('repair', { tools: ['pickaxe', 'cart'] }, 1);

    // 6 Map cards
    addAction('map', {}, 6);

    // 3 Rockfall cards
    addAction('rockfall', {}, 3);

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
      };
      return configs[playerCount] || { miners: 4, saboteurs: 2, exact: false };
    }

    if (saboteurMode === 'chaos') {
      const sabMap = { 3: 1, 4: 2, 5: 2, 6: 3, 7: 3 };
      const saboteurs = sabMap[playerCount] || Math.max(1, Math.floor(playerCount / 2));
      return { miners: playerCount - saboteurs, saboteurs, exact: true };
    }

    // Default 'balanced': guaranteed saboteurs, no 0-saboteur rounds
    const sabMap = { 3: 1, 4: 1, 5: 2, 6: 2, 7: 3 };
    const saboteurs = sabMap[playerCount] || 2;
    return { miners: playerCount - saboteurs, saboteurs, exact: true };
  }

  function getStartingHandSize(playerCount) {
    if (playerCount <= 5) return 6;
    if (playerCount <= 7) return 5;
    return 4;
  }

  function createGame(playerConfigs, options = {}) {
    const players = playerConfigs.map((cfg, idx) => ({
      id: idx,
      name: cfg.name.trim() || `Dwarf ${idx + 1}`,
      isAI: !!cfg.isAI,
      gold: 0,
      role: 'miner',
      hand: [],
      broken: { lamp: false, pickaxe: false, cart: false },
      knownGoals: {}, // key "8,-2" -> 'gold' | 'stone'
    }));

    const state = {
      round: 0,
      maxRounds: 3,
      saboteurMode: options.saboteurMode || 'balanced',
      players,
      goldDeck: createGoldDeck(),
      deck: [],
      discardCount: 0,
      board: {},
      currentPlayerIndex: 0,
      startingPlayerIndex: 0,
      phase: 'playing', // 'playing' | 'round_end' | 'game_over'
      roundResult: null,
      logs: [],
      suspicion: {}, // playerId -> number (used by AI)
    };

    startNextRound(state);
    return state;
  }

  function startNextRound(state) {
    state.round += 1;
    state.phase = 'playing';
    state.roundResult = null;
    state.deck = createMainDeck();
    state.discardCount = 0;
    state.board = {};
    state.suspicion = {};

    // Deal secret roles
    const cfg = getRoleConfig(state.players.length, state.saboteurMode);
    const rolePool = [];
    for (let i = 0; i < cfg.miners; i++) rolePool.push('miner');
    for (let i = 0; i < cfg.saboteurs; i++) rolePool.push('saboteur');
    const shuffledRoles = shuffle(rolePool);

    const handSize = getStartingHandSize(state.players.length);
    state.players.forEach((p, idx) => {
      p.role = shuffledRoles[idx];
      p.hand = state.deck.splice(0, handSize);
      p.broken = { lamp: false, pickaxe: false, cart: false };
      p.knownGoals = {};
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
      };
    });

    // Rotate starting player each round
    state.currentPlayerIndex = state.startingPlayerIndex % state.players.length;
    state.startingPlayerIndex = (state.startingPlayerIndex + 1) % state.players.length;

    state.logs.unshift({
      key: 'logStartRound',
      vars: { round: state.round, hand: handSize },
      tone: 'system',
    });
  }

  // BFS from (0,0) returning Set of cell keys that are reachable AND connected (pass-through)
  function getReachableConnectedCells(board) {
    const visited = new Set();
    const queue = [{ x: 0, y: 0 }];
    visited.add(cellKey(0, 0));

    while (queue.length > 0) {
      const { x, y } = queue.shift();
      const cell = board[cellKey(x, y)];
      if (!cell || !cell.connected) continue;
      if (cell.kind === 'goal' && !cell.revealed) continue;

      const open = rotateOpen(cell.open, cell.rotated);
      for (const d of DIRS) {
        if (!open[d.key]) continue;
        const nx = x + d.dx;
        const ny = y + d.dy;
        const nKey = cellKey(nx, ny);
        if (visited.has(nKey)) continue;
        const neighbor = board[nKey];
        if (!neighbor) continue;
        if (neighbor.kind === 'goal' && !neighbor.revealed) continue;
        const nOpen = rotateOpen(neighbor.open, neighbor.rotated);
        if (!nOpen[d.opp]) continue;

        if (neighbor.connected) {
          visited.add(nKey);
          queue.push({ x: nx, y: ny });
        }
      }
    }
    return visited;
  }

  function isPlayerBroken(player) {
    return player.broken.lamp || player.broken.pickaxe || player.broken.cart;
  }

  // Check if placing a path card at (x, y) with given rotation is legal
  function canPlacePath(board, card, x, y, rotated) {
    if (!card || card.type !== 'path') return false;
    const key = cellKey(x, y);
    if (board[key]) return false;

    const open = rotateOpen(card.open, rotated);
    const reachable = getReachableConnectedCells(board);

    let connectsToReachable = false;

    for (const d of DIRS) {
      const nx = x + d.dx;
      const ny = y + d.dy;
      const nKey = cellKey(nx, ny);
      const neighbor = board[nKey];
      if (!neighbor) continue;

      // Unrevealed goal cards do not restrict side matching
      if (neighbor.kind === 'goal' && !neighbor.revealed) {
        continue;
      }

      const nOpen = rotateOpen(neighbor.open, neighbor.rotated);
      // Sides MUST match (tunnel-to-tunnel or wall-to-wall)
      if (!!open[d.key] !== !!nOpen[d.opp]) {
        return false;
      }

      if (open[d.key] && nOpen[d.opp] && reachable.has(nKey)) {
        connectsToReachable = true;
      }
    }

    return connectsToReachable;
  }

  function getValidPlacements(board, card, rotated) {
    if (!card || card.type !== 'path') return [];
    const candidates = new Set();
    const reachable = getReachableConnectedCells(board);

    for (const key of reachable) {
      const cell = board[key];
      const open = rotateOpen(cell.open, cell.rotated);
      for (const d of DIRS) {
        if (!open[d.key]) continue;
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
    if (!placed || !placed.connected) return false;

    const reachable = getReachableConnectedCells(state.board);
    if (!reachable.has(cellKey(placedX, placedY))) return false;

    const open = rotateOpen(placed.open, placed.rotated);
    let goldFound = false;

    for (const d of DIRS) {
      if (!open[d.key]) continue;
      const gx = placedX + d.dx;
      const gy = placedY + d.dy;
      const goal = state.board[cellKey(gx, gy)];
      if (!goal || goal.kind !== 'goal' || goal.revealed) continue;

      goal.revealed = true;
      // Auto-orient stone card so it connects to the revealing tunnel if possible
      if (goal.goalType === 'stone') {
        const open0 = rotateOpen(goal.open, false);
        const open180 = rotateOpen(goal.open, true);
        if (!open0[d.opp] && open180[d.opp]) {
          goal.rotated = true;
        }
      }

      if (goal.goalType === 'gold') {
        goldFound = true;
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

    return goldFound;
  }

  function drawCardForPlayer(state, player) {
    if (state.deck.length > 0) {
      player.hand.push(state.deck.pop());
    }
  }

  function finishRound(state, winnerRole, winningPlayerId) {
    state.phase = 'round_end';
    const earnings = {};
    state.players.forEach((p) => {
      earnings[p.id] = 0;
    });

    if (winnerRole === 'miner') {
      const miners = state.players.filter((p) => p.role === 'miner');
      const nuggetCount = Math.min(state.players.length, state.goldDeck.length);
      const drawn = state.goldDeck.splice(0, nuggetCount).sort((a, b) => b - a);

      // Start distribution from the winning miner (or first miner)
      const startIdx = Math.max(
        0,
        miners.findIndex((m) => m.id === winningPlayerId)
      );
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

    // Check if everyone is out of cards and deck is empty -> Saboteurs win!
    const anyCardsLeft =
      state.deck.length > 0 || state.players.some((p) => p.hand.length > 0);
    if (!anyCardsLeft) {
      finishRound(state, 'saboteur', null);
      return;
    }

    // Find next player who still has cards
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
    if (isPlayerBroken(player)) return { ok: false };
    if (!canPlacePath(state.board, card, x, y, rotated)) return { ok: false };

    player.hand.splice(cardIndex, 1);
    state.board[cellKey(x, y)] = {
      kind: 'path',
      x,
      y,
      open: { ...card.open },
      connected: card.connected,
      rotated: !!rotated,
      placedBy: playerId,
    };

    // Update AI suspicion heuristics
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

    const goldFound = checkAndRevealGoals(state, x, y);
    drawCardForPlayer(state, player);

    if (goldFound) {
      finishRound(state, 'miner', playerId);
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

    if (wasDeadEnd) {
      state.suspicion[playerId] = (state.suspicion[playerId] || 0) - 1.5;
    } else {
      state.suspicion[playerId] = (state.suspicion[playerId] || 0) + 1.8;
    }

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
    canPlacePath,
    getValidPlacements,
    playPathCard,
    playBreakCard,
    playRepairCard,
    playRockfallCard,
    playMapCard,
    discardCard,
  };
})();
