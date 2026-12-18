// Saboteur Web Game — UI Controller (Local Mode + Online WebRTC Mode)
(function () {
  const E = window.SaboteurEngine;
  const AI = window.SaboteurAI;
  const SVG = window.SaboteurSVG;
  const NET = window.SaboteurNet;
  const FX = window.SaboteurFX;

  const CELL_SIZE = 74;

  const urlParams = new URLSearchParams(window.location.search);
  let savedRoom = '';
  let savedName = '';
  try {
    savedRoom = sessionStorage.getItem('saboteur_last_room') || '';
    savedName = sessionStorage.getItem('saboteur_last_name') || '';
  } catch (_) {}
  const initialRoomParam = (urlParams.get('room') || savedRoom).trim().toUpperCase();

  const appState = {
    lang: 'zh',
    screen: 'lobby', // 'lobby' | 'game'
    lobbyTab: initialRoomParam ? 'online' : 'local', // 'local' | 'online'
    expansion: 's2', // 'classic' | 's2'
    anniversary: true, // 20th Anniversary Fun Event Cards
    preset: 'solo', // 'solo' | 'passplay' | 'mixed'
    saboteurMode: 'balanced', // 'balanced' | 'chaos' | 'classic'
    playerCount: 5,
    lobbyPlayers: [
      { name: '你', isAI: false },
      { name: '礦工阿明', isAI: true },
      { name: '老陳', isAI: true },
      { name: '阿美', isAI: true },
      { name: '大舊衰', isAI: true },
      { name: '鬍鬚張', isAI: true },
      { name: '小強', isAI: true },
      { name: '阿寶', isAI: true },
      { name: '肥仔聰', isAI: true },
      { name: '石頭哥', isAI: true },
    ],
    // Online state
    onlineMode: false, // true when playing an online match
    onlineRole: null, // 'host' | 'guest' | null
    onlineStatus: 'idle', // 'idle' | 'connecting' | 'room'
    onlineName: savedName || '矮人玩家',
    onlineJoinCode: initialRoomParam,
    onlineRoomCode: '',
    onlineRoomPlayers: [],
    onlineError: null, // { key, vars }
    copiedNotice: '',
    myOnlinePlayerId: 0,
    // Game state (local full state OR guest sanitized state)
    game: null,
    // Turn UI state
    selectedCardIndex: null,
    rotated: false,
    roleVisible: true,
    passCurtainForPlayerId: null,
    mapPeekModal: null, // { goalType, posKey, viewerId }
    inspectModal: null, // { targetName, targetRole, viewerId }
    swapHatModal: null, // { newRole }
    repairChoiceModal: null, // { cardIndex, targetId, tools }
    showRules: false,
    showLogModal: false,
    lastPlacedKey: null,
    lastLogLength: 0,
    isAnimatingCard: false,
    aiTimer: null,
    // Board pan & zoom
    zoom: window.innerWidth <= 768 ? 0.56 : 0.92,
    panX: -4 * CELL_SIZE * (window.innerWidth <= 768 ? 0.56 : 0.92),
    panY: 0,
    isDragging: false,
    dragStartX: 0,
    dragStartY: 0,
    dragOriginPanX: 0,
    dragOriginPanY: 0,
    pinchStartDist: 0,
    pinchStartZoom: 0.92,
  };

  function tr(key, vars) {
    return window.t(appState.lang, key, vars);
  }

  function escHtml(str) {
    return String(str)
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;');
  }

  function toolName(tool) {
    if (tool === 'lamp') return tr('toolLamp');
    if (tool === 'pickaxe') return tr('toolPickaxe');
    if (tool === 'cart') return tr('toolCart');
    return tool;
  }

  function getRoleInfo(role) {
    switch (role) {
      case 'blue_miner':
        return { name: tr('roleBlueMiner'), desc: tr('roleBlueMinerDesc'), color: '#60a5fa' };
      case 'green_miner':
        return { name: tr('roleGreenMiner'), desc: tr('roleGreenMinerDesc'), color: '#4ade80' };
      case 'boss':
        return { name: tr('roleBoss'), desc: tr('roleBossDesc'), color: '#c084fc' };
      case 'profiteer':
        return { name: tr('roleProfiteer'), desc: tr('roleProfiteerDesc'), color: '#fbbf24' };
      case 'geologist':
        return { name: tr('roleGeologist'), desc: tr('roleGeologistDesc'), color: '#22d3ee' };
      case 'saboteur':
        return { name: tr('roleSaboteur'), desc: tr('roleSaboteurDesc'), color: '#f87171' };
      default:
        return { name: tr('roleMiner'), desc: tr('roleMinerDesc'), color: '#facc15' };
    }
  }

  function countHumans(game) {
    return game.players.filter((p) => !p.isAI).length;
  }

  function getViewingHuman(game) {
    if (appState.onlineMode) {
      return game.players[appState.myOnlinePlayerId] || null;
    }
    if (appState.mapPeekModal && appState.mapPeekModal.viewerId !== undefined) {
      return game.players[appState.mapPeekModal.viewerId] || null;
    }
    if (appState.inspectModal && appState.inspectModal.viewerId !== undefined) {
      return game.players[appState.inspectModal.viewerId] || null;
    }
    const current = game.players[game.currentPlayerIndex];
    if (!current.isAI) return current;
    if (countHumans(game) === 1) {
      return game.players.find((p) => !p.isAI) || null;
    }
    return null;
  }

  function isMyActiveTurn(game) {
    if (!game || game.phase !== 'playing') return false;
    if (appState.onlineMode) {
      return game.currentPlayerIndex === appState.myOnlinePlayerId;
    }
    const current = game.players[game.currentPlayerIndex];
    return !current.isAI && appState.passCurtainForPlayerId === null;
  }

  function getBoardCellScreenPos(x, y) {
    const vp = document.getElementById('boardViewport');
    if (!vp) return { sx: window.innerWidth / 2, sy: window.innerHeight * 0.45 };
    const rect = vp.getBoundingClientRect();
    const sx = rect.left + rect.width / 2 + appState.panX + (x + 0.5) * CELL_SIZE * appState.zoom;
    const sy = rect.top + rect.height / 2 + appState.panY + (y + 0.5) * CELL_SIZE * appState.zoom;
    return { sx, sy };
  }

  function flySelectedCardAndDispatch(payload, targetElOrCoords, isDiscard = false) {
    if (appState.isAnimatingCard) return;
    const selCardEl = document.querySelector('.hand-card.selected');
    const fromRect = selCardEl ? selCardEl.getBoundingClientRect() : null;
    const html = selCardEl ? selCardEl.innerHTML : '';

    let toX = window.innerWidth / 2;
    let toY = window.innerHeight * 0.42;

    if (targetElOrCoords && targetElOrCoords.getBoundingClientRect) {
      const r = targetElOrCoords.getBoundingClientRect();
      toX = r.left + r.width / 2;
      toY = r.top + r.height / 2;
    } else if (targetElOrCoords && targetElOrCoords.x !== undefined) {
      toX = targetElOrCoords.x;
      toY = targetElOrCoords.y;
    } else if (isDiscard) {
      toX = window.innerWidth - 50;
      toY = window.innerHeight - 40;
    }

    if (!fromRect) {
      dispatchHumanAction(payload);
      return;
    }

    appState.isAnimatingCard = true;
    selCardEl.style.opacity = '0';
    FX.flyCard(fromRect, toX, toY, html, {
      isDiscard,
      duration: isDiscard ? 260 : 290,
      onLand: () => {
        appState.isAnimatingCard = false;
        dispatchHumanAction(payload);
      },
    });
  }

  function flyCardFromPlayerTile(playerId, toX, toY) {
    const tile = document.querySelector(`.player-tile[data-player-id="${playerId}"]`);
    if (!tile) return;
    const r = tile.getBoundingClientRect();
    const miniRect = { left: r.left + r.width / 2 - 26, top: r.top + r.height / 2 - 34, width: 52, height: 68 };
    FX.flyCard(miniRect, toX, toY, '', { isDiscard: true, duration: 280 });
  }

  function triggerFXFromLatestLog(game) {
    if (!game || !game.logs || game.logs.length === 0) return;
    if (game.logs.length === appState.lastLogLength) return;
    appState.lastLogLength = game.logs.length;

    const latest = game.logs[0];
    if (!latest) return;

    // Check round victory celebration first
    if (game.phase === 'round_end' && game.roundResult) {
      const wr = game.roundResult.winnerRole;
      if (wr === 'saboteur') {
        FX.celebrateSaboteur();
        FX.showToast('💣 ' + tr('roundEndSaboteurWin'), 'danger');
      } else {
        FX.celebrateGoldRain();
        const msg =
          wr === 'blue'
            ? tr('roundEndBlueWin')
            : wr === 'green'
            ? tr('roundEndGreenWin')
            : '🏆 ' + tr('roundEndMinerWin');
        FX.showToast(msg, 'gold');
      }
      return;
    }

    const v = latest.vars || {};
    const actor = game.players.find((p) => p.name === v.player);
    const isRemoteOrAI = actor && (actor.isAI || (appState.onlineMode && actor.id !== appState.myOnlinePlayerId));

    if (latest.key === 'logPlayPath') {
      appState.lastPlacedKey = E.cellKey(v.x, v.y);
      const { sx, sy } = getBoardCellScreenPos(v.x, v.y);
      if (isRemoteOrAI) flyCardFromPlayerTile(actor.id, sx, sy);
      FX.triggerEffect('path', sx, sy);
      FX.showToast(`⛏️ ${v.player}`, 'gold');
    } else if (latest.key === 'logPlayDeadEnd') {
      appState.lastPlacedKey = E.cellKey(v.x, v.y);
      const { sx, sy } = getBoardCellScreenPos(v.x, v.y);
      if (isRemoteOrAI) flyCardFromPlayerTile(actor.id, sx, sy);
      FX.triggerEffect('deadend', sx, sy);
      FX.showToast(`🚧 ${formatLog(latest)}`, 'danger');
    } else if (latest.key === 'logRockfall') {
      appState.lastPlacedKey = null;
      const { sx, sy } = getBoardCellScreenPos(v.x, v.y);
      if (isRemoteOrAI) flyCardFromPlayerTile(actor.id, sx, sy);
      FX.triggerEffect('rockfall', sx, sy);
      FX.showToast(`💥 ${formatLog(latest)}`, 'danger');
    } else if (latest.key === 'logBreak') {
      FX.triggerEffect('break');
      FX.showToast(`⚡ ${formatLog(latest)}`, 'danger');
    } else if (latest.key === 'logRepair') {
      FX.triggerEffect('repair');
      FX.showToast(`🔧 ${formatLog(latest)}`, 'good');
    } else if (latest.key === 'logMap') {
      FX.triggerEffect('map');
      FX.showToast(`🗺️ ${formatLog(latest)}`, 'info');
    } else if (latest.key === 'logRevealStone') {
      const { sx, sy } = getBoardCellScreenPos(v.x, v.y);
      FX.triggerEffect('deadend', sx, sy);
      FX.showToast(`🪨 ${formatLog(latest)}`, 'info');
    } else if (latest.key === 'logPlayerDisconnectedAI') {
      FX.showToast(`🤖 ${formatLog(latest)}`, 'danger');
    } else if (latest.key === 'logPlayerReconnected') {
      FX.sfxRepair();
      FX.showToast(`🟢 ${formatLog(latest)}`, 'good');
    } else if (latest.key === 'logTrapped') {
      FX.triggerEffect('break');
      FX.showToast(`🔒 ${formatLog(latest)}`, 'danger');
    } else if (latest.key === 'logFree') {
      FX.triggerEffect('repair');
      FX.showToast(`🔓 ${formatLog(latest)}`, 'good');
    } else if (latest.key === 'logInspect') {
      FX.triggerEffect('map');
      FX.showToast(`🕵️ ${formatLog(latest)}`, 'info');
    } else if (latest.key === 'logSwapHat') {
      FX.triggerEffect('map');
      FX.showToast(`🎩 ${formatLog(latest)}`, 'gold');
    } else if (latest.key === 'logSwapHand') {
      FX.sfxRotate();
      FX.showToast(`🔄 ${formatLog(latest)}`, 'gold');
    } else if (latest.key === 'logThiefPlay') {
      FX.sfxClick();
      FX.showToast(`🤏 ${formatLog(latest)}`, 'gold');
    } else if (latest.key === 'logQuakeGoals') {
      FX.triggerEffect('quake');
      FX.showToast(formatLog(latest), 'danger');
    } else if (latest.key === 'logPassHands') {
      FX.triggerEffect('map');
      FX.showSplash('🌀 PASS HANDS!', 'gold');
      FX.showToast(formatLog(latest), 'gold');
    } else if (latest.key === 'logMassRepair') {
      FX.triggerEffect('repair');
      FX.showSplash('⚡ ALL FIXED!', 'good');
      FX.showToast(formatLog(latest), 'good');
    } else if (latest.key === 'logGoldRain') {
      FX.sfxGoldWin();
      FX.showSplash('💎 +1 GOLD!', 'gold');
      FX.spawnBurst(window.innerWidth / 2, window.innerHeight * 0.45, {
        count: 34,
        shape: 'coin',
        speed: 7,
        sizeMin: 6,
        sizeMax: 10,
        life: 60,
      });
      FX.showToast(formatLog(latest), 'gold');
    } else if (latest.key === 'logTrapped') {
      FX.triggerEffect('break');
      FX.showSplash('🔒 JAILED!', 'danger');
      FX.showToast(`🔒 ${formatLog(latest)}`, 'danger');
    } else if (latest.key === 'logSwapHat') {
      FX.triggerEffect('map');
      FX.showSplash('🎩 SWAP HATS!', 'info');
      FX.showToast(`🎩 ${formatLog(latest)}`, 'gold');
    }
  }

  function resetBoardCamera() {
    const isMobile = window.innerWidth <= 768;
    const fitZoom = Math.max(0.46, Math.min(0.92, (window.innerWidth - 24) / (9.4 * CELL_SIZE)));
    appState.zoom = isMobile ? fitZoom : 0.92;
    appState.panX = -4.5 * CELL_SIZE * appState.zoom;
    appState.panY = -0.5 * CELL_SIZE * appState.zoom;
  }

  function clearAITimer() {
    if (appState.aiTimer) {
      clearTimeout(appState.aiTimer);
      appState.aiTimer = null;
    }
  }

  // ==================== NETWORKING CALLBACKS ====================
  NET.on({
    roomReady: ({ role, roomCode, roomPlayers }) => {
      appState.onlineRole = role;
      appState.onlineRoomCode = roomCode;
      appState.onlineRoomPlayers = roomPlayers.slice();
      appState.onlineStatus = 'room';
      appState.onlineError = null;
      appState.myOnlinePlayerId = NET.myPlayerId;
      render();
    },
    lobbyUpdate: (roomPlayers) => {
      appState.onlineRoomPlayers = roomPlayers.slice();
      appState.myOnlinePlayerId = NET.myPlayerId;
      render();
    },
    error: (errKey, vars = {}) => {
      clearAITimer();
      appState.onlineStatus = 'idle';
      appState.onlineRole = null;
      appState.onlineMode = false;
      appState.screen = 'lobby';
      appState.lobbyTab = 'online';
      appState.onlineError = { key: errKey, vars };
      render();
    },
    stateSync: (sanitizedState) => {
      // Guest receives synced state from Host
      const wasLobby = appState.screen !== 'game';
      appState.onlineMode = true;
      appState.screen = 'game';
      appState.game = sanitizedState;
      appState.myOnlinePlayerId = sanitizedState.myPlayerId;
      appState.selectedCardIndex = null;
      appState.rotated = false;
      appState.passCurtainForPlayerId = null;
      if (wasLobby) {
        appState.roleVisible = true;
        appState.lastLogLength = sanitizedState.logs ? sanitizedState.logs.length : 0;
        resetBoardCamera();
      } else {
        triggerFXFromLatestLog(sanitizedState);
      }
      render();
    },
    mapResult: (goalType, posKey) => {
      appState.mapPeekModal = { goalType, posKey, viewerId: appState.myOnlinePlayerId };
      render();
    },
    inspectResult: (targetName, targetRole) => {
      appState.inspectModal = { targetName, targetRole, viewerId: appState.myOnlinePlayerId };
      render();
    },
    swapHatNotice: (newRole) => {
      appState.swapHatModal = { newRole };
      render();
    },
    emoji: (emoji, senderName) => {
      FX.spawnEmojiBubble(emoji, senderName);
    },
    guestAction: (senderId, payload, conn) => {
      // Host validates and executes Guest's move
      if (appState.onlineRole !== 'host' || !appState.game || appState.game.phase !== 'playing') return;
      if (appState.game.currentPlayerIndex !== senderId) return;

      const game = appState.game;
      let res = { ok: false };

      if (payload.action === 'path') {
        res = E.playPathCard(game, senderId, payload.cardIndex, payload.x, payload.y, payload.rotated);
      } else if (payload.action === 'break') {
        res = E.playBreakCard(game, senderId, payload.cardIndex, payload.targetId);
      } else if (payload.action === 'repair') {
        res = E.playRepairCard(game, senderId, payload.cardIndex, payload.targetId, payload.tool);
      } else if (payload.action === 'rockfall') {
        res = E.playRockfallCard(game, senderId, payload.cardIndex, payload.x, payload.y);
      } else if (payload.action === 'map') {
        res = E.playMapCard(game, senderId, payload.cardIndex, payload.x, payload.y);
        if (res.ok) {
          NET.sendMapResultToGuest(conn.peer, res.goalType, res.posKey);
        }
      } else if (payload.action === 'trapped') {
        res = E.playTrappedCard(game, senderId, payload.cardIndex, payload.targetId);
      } else if (payload.action === 'free') {
        res = E.playFreeCard(game, senderId, payload.cardIndex, payload.targetId);
      } else if (payload.action === 'inspect') {
        res = E.playInspectCard(game, senderId, payload.cardIndex, payload.targetId);
        if (res.ok) {
          NET.sendInspectResultToGuest(conn.peer, res.targetName, res.targetRole);
        }
      } else if (payload.action === 'swap_hat') {
        res = E.playSwapHatCard(game, senderId, payload.cardIndex, payload.targetId);
        if (res.ok) {
          notifySwapHatTarget(res.targetId, res.newRole);
        }
      } else if (payload.action === 'swap_hand') {
        res = E.playSwapHandCard(game, senderId, payload.cardIndex, payload.targetId);
      } else if (payload.action === 'thief') {
        res = E.playThiefCard(game, senderId, payload.cardIndex);
      } else if (payload.action === 'quake_goals') {
        res = E.playQuakeGoalsCard(game, senderId, payload.cardIndex);
      } else if (payload.action === 'pass_hands') {
        res = E.playPassHandsCard(game, senderId, payload.cardIndex);
      } else if (payload.action === 'mass_repair') {
        res = E.playMassRepairCard(game, senderId, payload.cardIndex);
      } else if (payload.action === 'gold_rain') {
        res = E.playGoldRainCard(game, senderId, payload.cardIndex);
      } else if (payload.action === 'discard') {
        res = E.discardCard(game, senderId, payload.cardIndex);
      }

      if (res.ok) {
        triggerFXFromLatestLog(game);
        NET.broadcastGameState(game);
        enterCurrentTurn(false);
        render();
      }
    },
    guestDroppedInMatch: (playerId) => {
      if (appState.onlineRole !== 'host' || !appState.game) return;
      const game = appState.game;
      const p = game.players[playerId];
      if (p && !p.disconnected) {
        p.isAI = true;
        p.disconnected = true;
        game.logs.unshift({
          key: 'logPlayerDisconnectedAI',
          vars: { player: p.name },
          tone: 'warn',
        });
        triggerFXFromLatestLog(game);
        NET.broadcastGameState(game);
        if (game.currentPlayerIndex === playerId) {
          enterCurrentTurn(false);
        }
        render();
      }
    },
    guestReconnectedInMatch: (playerId) => {
      if (appState.onlineRole !== 'host' || !appState.game) return;
      const game = appState.game;
      const p = game.players[playerId];
      if (p) {
        p.isAI = false;
        p.disconnected = false;
        if (game.currentPlayerIndex === playerId) {
          clearAITimer();
        }
        game.logs.unshift({
          key: 'logPlayerReconnected',
          vars: { player: p.name },
          tone: 'good',
        });
        triggerFXFromLatestLog(game);
        NET.broadcastGameState(game);
        render();
      }
    },
  });

  // ==================== GAME FLOW ====================
  function applyPreset(preset) {
    appState.preset = preset;
    if (preset === 'solo') {
      appState.playerCount = 5;
      appState.lobbyPlayers[0] = { name: appState.lang === 'zh' ? '你' : 'You', isAI: false };
      for (let i = 1; i < 10; i++) appState.lobbyPlayers[i].isAI = true;
    } else if (preset === 'passplay') {
      appState.playerCount = 4;
      for (let i = 0; i < 10; i++) {
        appState.lobbyPlayers[i] = {
          name: appState.lang === 'zh' ? `玩家 ${i + 1}` : `Player ${i + 1}`,
          isAI: false,
        };
      }
    } else if (preset === 'mixed') {
      appState.playerCount = 5;
      appState.lobbyPlayers[0] = { name: appState.lang === 'zh' ? '玩家 1' : 'Player 1', isAI: false };
      appState.lobbyPlayers[1] = { name: appState.lang === 'zh' ? '玩家 2' : 'Player 2', isAI: false };
      for (let i = 2; i < 10; i++) appState.lobbyPlayers[i].isAI = true;
    }
    render();
  }

  function notifySwapHatTarget(targetId, newRole) {
    if (appState.onlineMode && appState.onlineRole === 'host') {
      if (targetId === 0) {
        appState.swapHatModal = { newRole };
      } else {
        const seat = NET.roomPlayers.find((p) => p.id === targetId);
        if (seat && seat.peerId && seat.peerId !== 'HOST') {
          NET.sendSwapHatNoticeToGuest(seat.peerId, newRole);
        }
      }
    } else if (!appState.onlineMode) {
      const target = appState.game.players[targetId];
      if (target && !target.isAI && countHumans(appState.game) === 1) {
        appState.swapHatModal = { newRole };
      }
    }
  }

  function startLocalGame() {
    clearAITimer();
    NET.disconnect();
    appState.onlineMode = false;
    appState.onlineRole = null;
    appState.onlineStatus = 'idle';

    const configs = appState.lobbyPlayers.slice(0, appState.playerCount);
    appState.game = E.createGame(configs, {
      expansion: appState.expansion,
      anniversary: appState.anniversary,
      saboteurMode: appState.saboteurMode,
    });
    appState.screen = 'game';
    appState.selectedCardIndex = null;
    appState.rotated = false;
    appState.mapPeekModal = null;
    appState.repairChoiceModal = null;
    resetBoardCamera();

    const multiHuman = countHumans(appState.game) > 1;
    appState.roleVisible = !multiHuman;
    enterCurrentTurn(true);
    render();
  }

  function startOnlineMatchAsHost() {
    if (appState.onlineRole !== 'host' || appState.onlineRoomPlayers.length < 3) return;
    clearAITimer();
    appState.onlineMode = true;
    appState.myOnlinePlayerId = 0;
    appState.game = E.createGame(appState.onlineRoomPlayers, {
      expansion: appState.expansion,
      anniversary: appState.anniversary,
      saboteurMode: appState.saboteurMode,
    });
    appState.screen = 'game';
    appState.selectedCardIndex = null;
    appState.rotated = false;
    appState.mapPeekModal = null;
    appState.repairChoiceModal = null;
    appState.passCurtainForPlayerId = null;
    appState.roleVisible = true;
    resetBoardCamera();

    NET.broadcastGameState(appState.game);
    enterCurrentTurn(true);
    render();
  }

  function enterCurrentTurn(isRoundStart = false) {
    clearAITimer();
    const game = appState.game;
    if (!game || game.phase !== 'playing') return;

    appState.selectedCardIndex = null;
    appState.rotated = false;

    // Guest never runs AI or local Pass & Play curtains
    if (appState.onlineMode && appState.onlineRole === 'guest') return;

    const current = game.players[game.currentPlayerIndex];

    if (current.isAI) {
      appState.passCurtainForPlayerId = null;
      appState.aiTimer = setTimeout(() => {
        runAITurn();
      }, isRoundStart ? 750 : 650);
      return;
    }

    if (appState.onlineMode) {
      // Online host: no pass curtain needed (everyone has their own screen!)
      appState.passCurtainForPlayerId = null;
      return;
    }

    // Local mode: show Pass & Play curtain if 2+ human players
    const multiHuman = countHumans(game) > 1;
    if (multiHuman) {
      appState.passCurtainForPlayerId = current.id;
      appState.roleVisible = false;
    } else {
      appState.passCurtainForPlayerId = null;
    }
  }

  function runAITurn() {
    const game = appState.game;
    if (!game || game.phase !== 'playing') return;
    if (appState.onlineMode && appState.onlineRole === 'guest') return;

    const current = game.players[game.currentPlayerIndex];
    if (!current || !current.isAI) return;

    const move = AI.chooseAIMove(game, current.id);
    if (!move) {
      E.discardCard(game, current.id, 0);
    } else if (move.action === 'path') {
      E.playPathCard(game, current.id, move.cardIndex, move.x, move.y, move.rotated);
    } else if (move.action === 'break') {
      E.playBreakCard(game, current.id, move.cardIndex, move.targetId);
    } else if (move.action === 'repair') {
      E.playRepairCard(game, current.id, move.cardIndex, move.targetId, move.tool);
    } else if (move.action === 'rockfall') {
      E.playRockfallCard(game, current.id, move.cardIndex, move.x, move.y);
    } else if (move.action === 'map') {
      E.playMapCard(game, current.id, move.cardIndex, move.x, move.y);
    } else if (move.action === 'trapped') {
      E.playTrappedCard(game, current.id, move.cardIndex, move.targetId);
    } else if (move.action === 'free') {
      E.playFreeCard(game, current.id, move.cardIndex, move.targetId);
    } else if (move.action === 'inspect') {
      E.playInspectCard(game, current.id, move.cardIndex, move.targetId);
    } else if (move.action === 'swap_hat') {
      const r = E.playSwapHatCard(game, current.id, move.cardIndex, move.targetId);
      if (r.ok) notifySwapHatTarget(r.targetId, r.newRole);
    } else if (move.action === 'swap_hand') {
      E.playSwapHandCard(game, current.id, move.cardIndex, move.targetId);
    } else if (move.action === 'thief') {
      E.playThiefCard(game, current.id, move.cardIndex);
    } else if (move.action === 'quake_goals') {
      E.playQuakeGoalsCard(game, current.id, move.cardIndex);
    } else if (move.action === 'pass_hands') {
      E.playPassHandsCard(game, current.id, move.cardIndex);
    } else if (move.action === 'mass_repair') {
      E.playMassRepairCard(game, current.id, move.cardIndex);
    } else if (move.action === 'gold_rain') {
      E.playGoldRainCard(game, current.id, move.cardIndex);
    } else {
      E.discardCard(game, current.id, move.cardIndex);
    }

    if (appState.onlineMode && appState.onlineRole === 'host') {
      NET.broadcastGameState(game);
    }

    triggerFXFromLatestLog(game);
    enterCurrentTurn(false);
    render();
  }

  // Unified dispatch for human actions (works for Local, Online Host, AND Online Guest!)
  function dispatchHumanAction(payload) {
    const game = appState.game;
    if (!isMyActiveTurn(game)) return;

    // Online Guest sends to Host
    if (appState.onlineMode && appState.onlineRole === 'guest') {
      appState.selectedCardIndex = null;
      appState.rotated = false;
      NET.sendActionToHost(payload);
      render();
      return;
    }

    // Local or Online Host executes directly
    const actorId = game.currentPlayerIndex;
    let res = { ok: false };

    if (payload.action === 'path') {
      res = E.playPathCard(game, actorId, payload.cardIndex, payload.x, payload.y, payload.rotated);
    } else if (payload.action === 'break') {
      res = E.playBreakCard(game, actorId, payload.cardIndex, payload.targetId);
    } else if (payload.action === 'repair') {
      res = E.playRepairCard(game, actorId, payload.cardIndex, payload.targetId, payload.tool);
    } else if (payload.action === 'rockfall') {
      res = E.playRockfallCard(game, actorId, payload.cardIndex, payload.x, payload.y);
    } else if (payload.action === 'map') {
      res = E.playMapCard(game, actorId, payload.cardIndex, payload.x, payload.y);
      if (res.ok) {
        clearAITimer();
        appState.selectedCardIndex = null;
        appState.mapPeekModal = { goalType: res.goalType, posKey: res.posKey, viewerId: actorId };
        triggerFXFromLatestLog(game);
        if (appState.onlineMode && appState.onlineRole === 'host') {
          NET.broadcastGameState(game);
        }
        render();
        return;
      }
    } else if (payload.action === 'trapped') {
      res = E.playTrappedCard(game, actorId, payload.cardIndex, payload.targetId);
    } else if (payload.action === 'free') {
      res = E.playFreeCard(game, actorId, payload.cardIndex, payload.targetId);
    } else if (payload.action === 'inspect') {
      res = E.playInspectCard(game, actorId, payload.cardIndex, payload.targetId);
      if (res.ok) {
        clearAITimer();
        appState.selectedCardIndex = null;
        appState.inspectModal = { targetName: res.targetName, targetRole: res.targetRole, viewerId: actorId };
        triggerFXFromLatestLog(game);
        if (appState.onlineMode && appState.onlineRole === 'host') {
          NET.broadcastGameState(game);
        }
        render();
        return;
      }
    } else if (payload.action === 'swap_hat') {
      res = E.playSwapHatCard(game, actorId, payload.cardIndex, payload.targetId);
      if (res.ok) {
        notifySwapHatTarget(res.targetId, res.newRole);
      }
    } else if (payload.action === 'swap_hand') {
      res = E.playSwapHandCard(game, actorId, payload.cardIndex, payload.targetId);
    } else if (payload.action === 'thief') {
      res = E.playThiefCard(game, actorId, payload.cardIndex);
    } else if (payload.action === 'quake_goals') {
      res = E.playQuakeGoalsCard(game, actorId, payload.cardIndex);
    } else if (payload.action === 'pass_hands') {
      res = E.playPassHandsCard(game, actorId, payload.cardIndex);
    } else if (payload.action === 'mass_repair') {
      res = E.playMassRepairCard(game, actorId, payload.cardIndex);
    } else if (payload.action === 'gold_rain') {
      res = E.playGoldRainCard(game, actorId, payload.cardIndex);
    } else if (payload.action === 'discard') {
      res = E.discardCard(game, actorId, payload.cardIndex);
    }

    if (res.ok) {
      triggerFXFromLatestLog(game);
      if (appState.onlineMode && appState.onlineRole === 'host') {
        NET.broadcastGameState(game);
      }
      enterCurrentTurn(false);
      render();
    }
  }

  function getSelectedCard() {
    const game = appState.game;
    if (!isMyActiveTurn(game)) return null;
    const me = getViewingHuman(game);
    if (!me || appState.selectedCardIndex === null) return null;
    return me.hand[appState.selectedCardIndex] || null;
  }

  function getCardLabel(card) {
    if (card.type === 'path') {
      if (card.door === 'blue') return tr('cardDoorBlue');
      if (card.door === 'green') return tr('cardDoorGreen');
      if (card.ladder) return tr('cardLadder');
      if (card.bridge) return tr('cardBridge');
      if (card.crystals > 0) return tr('cardCrystal');
      return card.connected ? tr('cardPath') : tr('cardDeadEnd');
    }
    if (card.subtype === 'break') return tr('cardBreak', { tool: toolName(card.tool) });
    if (card.subtype === 'repair') return tr('cardRepair', { tool: card.tools.map(toolName).join('/') });
    if (card.subtype === 'rockfall') return tr('cardRockfall');
    if (card.subtype === 'map') return tr('cardMap');
    if (card.subtype === 'trapped') return tr('cardTrapped');
    if (card.subtype === 'free') return tr('cardFree');
    if (card.subtype === 'inspect') return tr('cardInspect');
    if (card.subtype === 'swap_hat') return tr('cardSwapHat');
    if (card.subtype === 'swap_hand') return tr('cardSwapHand');
    if (card.subtype === 'thief') return tr('cardThief');
    if (card.subtype === 'quake_goals') return tr('cardQuakeGoals');
    if (card.subtype === 'pass_hands') return tr('cardPassHands');
    if (card.subtype === 'mass_repair') return tr('cardMassRepair');
    if (card.subtype === 'gold_rain') return tr('cardGoldRain');
    return '';
  }

  function formatLog(entry) {
    const vars = { ...(entry.vars || {}) };
    if (vars.toolKey) vars.tool = toolName(vars.toolKey);
    if (vars.posKey) vars.pos = tr(vars.posKey);
    return tr(entry.key, vars);
  }

  function getActionHint(game, current, myTurn, selectedCard, validSpots) {
    if (!myTurn) {
      if (current.isAI) return { text: tr('aiThinking', { name: current.name }), warn: false };
      return { text: tr('onlineWaitingPlayer', { name: current.name }), warn: false };
    }
    if (current.trapped && (!selectedCard || selectedCard.type === 'path')) {
      return { text: tr('trappedWarning'), warn: true };
    }
    if (E.isPlayerBroken(current) && (!selectedCard || selectedCard.type === 'path')) {
      return { text: tr('brokenWarning'), warn: true };
    }
    if (!selectedCard) {
      return { text: tr('hintSelectCard'), warn: false };
    }
    if (selectedCard.type === 'path') {
      if (validSpots.length === 0) {
        return { text: tr('hintNoValidSpot'), warn: true };
      }
      return { text: tr('hintPlacePath'), warn: false };
    }
    if (selectedCard.subtype === 'break') return { text: tr('hintSelectPlayerBreak'), warn: false };
    if (selectedCard.subtype === 'repair') return { text: tr('hintSelectPlayerRepair'), warn: false };
    if (selectedCard.subtype === 'rockfall') return { text: tr('hintSelectRockfall'), warn: false };
    if (selectedCard.subtype === 'map') return { text: tr('hintSelectMap'), warn: false };
    if (selectedCard.subtype === 'trapped') return { text: tr('hintSelectTrapped'), warn: false };
    if (selectedCard.subtype === 'free') return { text: tr('hintSelectFree'), warn: false };
    if (selectedCard.subtype === 'inspect') return { text: tr('hintSelectInspect'), warn: false };
    if (selectedCard.subtype === 'swap_hat') return { text: tr('hintSelectSwapHat'), warn: false };
    if (selectedCard.subtype === 'swap_hand') return { text: tr('hintSelectSwapHand'), warn: false };
    if (selectedCard.subtype === 'thief') return { text: tr('hintPlayThief'), warn: false };
    if (['quake_goals', 'pass_hands', 'mass_repair', 'gold_rain'].includes(selectedCard.subtype)) {
      return { text: tr('hintInstantEvent'), warn: false };
    }
    return { text: tr('hintSelectCard'), warn: false };
  }

  // ==================== RENDERING ====================
  function renderTopBar() {
    const g = appState.game;
    const deckLen = g ? (g.deckCount !== undefined ? g.deckCount : g.deck.length) : 0;
    const statusHtml =
      appState.screen === 'game' && g
        ? `
          <div class="top-status">
            ${
              appState.onlineMode
                ? `<span class="pill">🌐 ${escHtml(appState.onlineRoomCode)}</span>`
                : ''
            }
            <span class="pill pill-gold">⛏ <span class="hide-mobile">${tr('roundLabel', { round: g.round })}</span><span class="show-mobile-inline">${g.round}/3</span></span>
            <span class="pill">🃏 <span class="hide-mobile">${tr('deckLeft')}: </span>${deckLen}</span>
          </div>
        `
        : '';

    return `
      <header class="top-bar">
        <div class="brand">
          <div class="brand-logo">S</div>
          <span class="brand-title">${tr('appTitle')}</span>
        </div>
        ${statusHtml}
        <div class="top-actions">
          <button class="btn btn-sm" data-action="toggle-mute" title="Sound">${FX.muted ? '🔇' : '🔊'}</button>
          <button class="btn btn-sm" data-action="toggle-rules">📖<span class="hide-mobile"> ${tr('rulesBtn')}</span></button>
          <button class="btn btn-sm" data-action="toggle-lang">🌐<span class="hide-mobile"> ${tr('langBtn')}</span></button>
          ${
            appState.screen === 'game'
              ? `<button class="btn btn-sm" data-action="go-lobby">🏠<span class="hide-mobile"> ${tr('newGameBtn')}</span></button>`
              : ''
          }
        </div>
      </header>
    `;
  }

  function renderSaboteurModeSelector() {
    return `
      <div class="mode-tabs" style="margin-bottom:10px;">
        <button class="mode-tab ${appState.expansion === 'classic' ? 'active' : ''}" data-expansion="classic">${tr('expClassic')}</button>
        <button class="mode-tab ${appState.expansion === 's2' ? 'active' : ''}" data-expansion="s2">${tr('expS2')}</button>
      </div>
      <div class="preset-row" style="margin-bottom:10px;">
        <button class="btn preset-btn ${appState.saboteurMode === 'balanced' ? 'active' : ''}" data-sab-mode="balanced">⚖️ ${tr('sabModeBalanced')}</button>
        <button class="btn preset-btn ${appState.saboteurMode === 'chaos' ? 'active' : ''}" data-sab-mode="chaos">${tr('sabModeChaos')}</button>
        <button class="btn preset-btn ${appState.saboteurMode === 'classic' ? 'active' : ''}" data-sab-mode="classic">🃏 ${tr('sabModeClassic')}</button>
      </div>
      <button class="btn preset-btn ${appState.anniversary ? 'active' : ''}" data-action="toggle-anniversary" style="width:100%; margin-bottom:12px;">
        ${appState.anniversary ? tr('anniversaryToggleOn') : tr('anniversaryToggleOff')}
      </button>
    `;
  }

  function renderLocalLobbyTab() {
    const cfg = E.getRoleConfig(appState.playerCount, appState.saboteurMode);
    const totalRoles = cfg.miners + cfg.saboteurs;
    const rows = [];
    for (let i = 0; i < appState.playerCount; i++) {
      const p = appState.lobbyPlayers[i];
      rows.push(`
        <div class="player-setup-row">
          <span class="player-num">${i + 1}</span>
          <input
            class="player-input"
            type="text"
            maxlength="16"
            value="${escHtml(p.name)}"
            placeholder="${tr('playerNamePlaceholder')}"
            data-player-name="${i}"
          />
          <button
            class="btn btn-sm type-toggle ${p.isAI ? 'is-ai' : 'is-human'}"
            data-toggle-ai="${i}"
          >
            ${p.isAI ? '🤖 ' + tr('playerTypeAI') : '👤 ' + tr('playerTypeHuman')}
          </button>
        </div>
      `);
    }

    const countPills = [3, 4, 5, 6, 7, 8, 9, 10]
      .map(
        (n) => `
        <button class="count-pill ${appState.playerCount === n ? 'active' : ''}" data-set-count="${n}">
          ${n}
        </button>
      `
      )
      .join('');

    return `
      <div class="preset-row">
        <button class="btn preset-btn ${appState.preset === 'solo' ? 'active' : ''}" data-preset="solo">${tr('presetSolo')}</button>
        <button class="btn preset-btn ${appState.preset === 'passplay' ? 'active' : ''}" data-preset="passplay">${tr('presetPassPlay')}</button>
        <button class="btn preset-btn ${appState.preset === 'mixed' ? 'active' : ''}" data-preset="mixed">${tr('presetMixed')}</button>
      </div>

      <div class="count-row">
        <span>${tr('playerCount')}</span>
        <div class="count-pills">${countPills}</div>
      </div>

      <div class="player-setup-list">${rows.join('')}</div>

      ${renderSaboteurModeSelector()}

      <div class="role-hint">
        ${
          appState.expansion === 's2'
            ? tr('s2RoleHint')
            : tr(cfg.exact ? 'roleDistributionExact' : 'roleDistributionHint', {
                miners: cfg.miners,
                saboteurs: cfg.saboteurs,
                total: totalRoles,
              })
        }
      </div>

      <button class="btn btn-primary start-btn" data-action="start-local-game">
        ⛏ ${tr('startGame')}
      </button>
    `;
  }

  function renderOnlineLobbyTab() {
    const errHtml = appState.onlineError
      ? `<div class="online-error">⚠️ ${escHtml(tr(appState.onlineError.key, appState.onlineError.vars))}</div>`
      : '';

    if (appState.onlineStatus === 'connecting') {
      return `
        <div class="online-panel">
          <div class="waiting-box">⏳ ${tr('onlineConnecting')}</div>
          <button class="btn" data-action="leave-online-room">${tr('cancelBtn')}</button>
        </div>
      `;
    }

    if (appState.onlineStatus === 'room') {
      const isHost = appState.onlineRole === 'host';
      const count = appState.onlineRoomPlayers.length;
      const cfg = E.getRoleConfig(Math.max(3, count), appState.saboteurMode);
      const rows = appState.onlineRoomPlayers
        .map(
          (p, idx) => `
          <div class="player-setup-row">
            <span class="player-num">${idx + 1}</span>
            <span style="flex:1; font-weight:700;">
              ${escHtml(p.name)}
              ${p.isHost ? `<span class="host-badge" style="margin-left:6px;">👑 ${tr('onlineHostBadge')}</span>` : ''}
              ${p.isAI ? `<span class="tag tag-ai" style="margin-left:6px;">${tr('aiTag')}</span>` : ''}
              ${idx === appState.myOnlinePlayerId ? `<span class="tag tag-you" style="margin-left:6px;">${tr('youTag')}</span>` : ''}
            </span>
            ${
              isHost && p.isAI
                ? `<button class="btn btn-sm btn-danger" data-remove-room-ai="${idx}">${tr('onlineRemoveAI')}</button>`
                : ''
            }
          </div>
        `
        )
        .join('');

      return `
        <div class="online-panel">
          ${errHtml}
          <div class="room-code-banner">
            <div>
              <div style="font-size:0.76rem; color:var(--text-muted);">${tr('onlineRoomCodeLabel')}</div>
              <div class="room-code-value">${escHtml(appState.onlineRoomCode)}</div>
            </div>
            <div class="room-copy-actions">
              <button class="btn btn-sm" data-action="copy-room-code">
                📋 ${appState.copiedNotice === 'code' ? tr('onlineCopied') : tr('onlineCopyCode')}
              </button>
              <button class="btn btn-sm" data-action="copy-room-link">
                🔗 ${appState.copiedNotice === 'link' ? tr('onlineCopied') : tr('onlineCopyLink')}
              </button>
            </div>
          </div>

          <div class="room-roster-header">
            <span>${tr('onlinePlayersInRoom', { count })}</span>
            ${
              isHost && count < 10
                ? `<button class="btn btn-sm" data-action="add-room-ai">${tr('onlineAddAI')}</button>`
                : ''
            }
          </div>

          <div class="player-setup-list">${rows}</div>

          ${isHost ? renderSaboteurModeSelector() : ''}

          ${
            count >= 3
              ? `<div class="role-hint">${tr(cfg.exact ? 'roleDistributionExact' : 'roleDistributionHint', {
                  miners: cfg.miners,
                  saboteurs: cfg.saboteurs,
                  total: cfg.miners + cfg.saboteurs,
                })}</div>`
              : `<div class="role-hint" style="color:#fbbf24;">${tr('onlineNeedMorePlayers')}</div>`
          }

          ${
            isHost
              ? `<button class="btn btn-primary start-btn" data-action="start-online-match" ${count < 3 ? 'disabled' : ''}>
                  ${tr('onlineStartMatch')}
                </button>`
              : `<div class="waiting-box">⏳ ${tr('onlineWaitingHost')}</div>`
          }

          <button class="btn" data-action="leave-online-room">${tr('onlineLeaveRoom')}</button>
        </div>
      `;
    }

    // Idle: Create or Join
    return `
      <div class="online-panel">
        ${errHtml}
        <div class="online-field">
          <label>${tr('onlineYourName')}</label>
          <input
            class="player-input"
            type="text"
            maxlength="16"
            value="${escHtml(appState.onlineName)}"
            placeholder="${tr('playerNamePlaceholder')}"
            data-online-name
          />
        </div>

        <button class="btn btn-primary start-btn" data-action="create-online-room">
          🏠 ${tr('onlineCreateRoom')}
        </button>

        <div class="online-divider">${tr('onlineOrJoin')}</div>

        <div class="join-row">
          <input
            class="player-input room-code-input"
            type="text"
            maxlength="8"
            value="${escHtml(appState.onlineJoinCode)}"
            placeholder="${tr('onlineRoomCodePlaceholder')}"
            data-online-join-code
          />
          <button class="btn btn-primary" data-action="join-online-room" style="min-width:120px;">
            🚀 ${tr('onlineJoinRoom')}
          </button>
        </div>
        <div style="font-size:0.78rem; color:var(--text-muted); text-align:center;">
          ${tr('onlineReconnectHint')}
        </div>

        <div class="online-tip">${tr('onlineTip')}</div>
      </div>
    `;
  }

  function renderLobby() {
    return `
      <main class="lobby-wrap">
        <section class="lobby-card">
          <div class="lobby-header">
            <h1>⛏ ${tr('appTitle')}</h1>
            <p>${tr('subtitle')}</p>
          </div>

          <div class="mode-tabs">
            <button
              class="mode-tab ${appState.lobbyTab === 'local' ? 'active' : ''}"
              data-lobby-tab="local"
            >
              ${tr('modeLocal')}
            </button>
            <button
              class="mode-tab ${appState.lobbyTab === 'online' ? 'active' : ''}"
              data-lobby-tab="online"
            >
              ${tr('modeOnline')}
            </button>
          </div>

          ${appState.lobbyTab === 'local' ? renderLocalLobbyTab() : renderOnlineLobbyTab()}
        </section>
      </main>
    `;
  }

  function renderGame() {
    const game = appState.game;
    const current = game.players[game.currentPlayerIndex];
    const viewingHuman = getViewingHuman(game);
    const myTurn = isMyActiveTurn(game);
    const selectedCard = getSelectedCard();

    const validSpots =
      myTurn &&
      selectedCard &&
      selectedCard.type === 'path' &&
      E.canPlayerPlacePath(current)
        ? E.getValidPlacements(game.board, selectedCard, appState.rotated)
        : [];

    const reachable = E.getReachableConnectedCells(game.board);

    // 1. Secret Role Panel
    let roleHtml = '';
    if (viewingHuman && viewingHuman.role) {
      const rInfo = getRoleInfo(viewingHuman.role);
      roleHtml = `
        <div class="role-card">
          <div class="role-card-header">
            <span>${tr('yourRole')} (${escHtml(viewingHuman.name)})</span>
            <button class="btn btn-sm" data-action="toggle-role">
              ${appState.roleVisible ? tr('roleHideBtn') : tr('roleShowBtn')}
            </button>
          </div>
          ${
            appState.roleVisible
              ? `
                <div class="role-badge">
                  <div class="role-icon">
                    ${SVG.renderDwarfPortraitSVG(viewingHuman.role, 48)}
                  </div>
                  <div>
                    <div class="role-name" style="color:${rInfo.color};">
                      ${escHtml(rInfo.name)}
                    </div>
                    <div class="role-desc">
                      ${escHtml(rInfo.desc)}
                    </div>
                  </div>
                </div>
              `
              : `<div class="role-hidden-box" data-action="toggle-role">🔒 ${tr('roleHidden')}</div>`
          }
        </div>
      `;
    }

    // 2. Player Roster
    const rosterHtml = game.players
      .map((p) => {
        const isTurn = p.id === current.id && game.phase === 'playing';
        let targetClass = '';
        let targetAttr = '';

        if (myTurn && selectedCard && selectedCard.type === 'action') {
          const st = selectedCard.subtype;
          if (st === 'break' && !p.broken[selectedCard.tool]) {
            targetClass = 'targetable-break';
            targetAttr = `data-target-player="${p.id}"`;
          } else if (st === 'repair' && selectedCard.tools.some((tl) => p.broken[tl])) {
            targetClass = 'targetable-repair';
            targetAttr = `data-target-player="${p.id}"`;
          } else if (st === 'trapped' && !p.trapped) {
            targetClass = 'targetable-break';
            targetAttr = `data-target-player="${p.id}"`;
          } else if (st === 'free' && p.trapped) {
            targetClass = 'targetable-repair';
            targetAttr = `data-target-player="${p.id}"`;
          } else if (st === 'inspect' && p.id !== current.id) {
            targetClass = 'targetable-repair';
            targetAttr = `data-target-player="${p.id}"`;
          } else if (st === 'swap_hat') {
            targetClass = 'targetable-break';
            targetAttr = `data-target-player="${p.id}"`;
          } else if (st === 'swap_hand' && p.id !== current.id) {
            targetClass = 'targetable-break';
            targetAttr = `data-target-player="${p.id}"`;
          } else if (
            ['thief', 'quake_goals', 'pass_hands', 'mass_repair', 'gold_rain'].includes(st) &&
            p.id === current.id &&
            (st !== 'thief' || !p.hasThief)
          ) {
            targetClass = 'targetable-repair';
            targetAttr = `data-target-player="${p.id}"`;
          }
        }

        const toolsHtml = E.TOOLS.map(
          (tl) => `
            <span class="tool-slot ${p.broken[tl] ? 'broken' : ''}" title="${toolName(tl)}">
              ${SVG.toolIconSVG(tl, 17, p.broken[tl])}
            </span>
          `
        ).join('');

        const handNum = p.handCount !== undefined ? p.handCount : p.hand.length;

        return `
          <div class="player-tile ${isTurn ? 'active-turn' : ''} ${targetClass}" data-player-id="${p.id}" ${targetAttr}>
            <div class="player-tile-top">
              <div class="player-name-wrap">
                <span class="player-name-text">${escHtml(p.name)}</span>
                ${
                  p.disconnected
                    ? `<span class="tag tag-takeover">🤖 ${tr('aiTakeoverTag')}</span>`
                    : p.isAI
                    ? `<span class="tag tag-ai">${tr('aiTag')}</span>`
                    : viewingHuman && p.id === viewingHuman.id
                    ? `<span class="tag tag-you">${tr('youTag')}</span>`
                    : ''
                }
              </div>
              <div class="player-stats">
                <span>🃏${handNum}</span>
                <span class="gold-stat">🪙${p.gold}</span>
              </div>
            </div>
            <div class="tools-row">
              ${toolsHtml}
              ${p.trapped ? `<span class="tag tag-takeover" style="border-color:#ef4444;color:#fecaca;">${tr('trappedTag')}</span>` : ''}
              ${p.hasThief ? `<span class="tag tag-you">${tr('thiefTag')}</span>` : ''}
              ${
                viewingHuman && viewingHuman.knownRoles && viewingHuman.knownRoles[p.id]
                  ? `<span class="tag tag-ai">🕵️ ${escHtml(getRoleInfo(viewingHuman.knownRoles[p.id]).name)}</span>`
                  : ''
              }
            </div>
          </div>
        `;
      })
      .join('');

    // 3. Board Cells
    const boardCellsHtml = [];
    for (const cell of Object.values(game.board)) {
      const left = cell.x * CELL_SIZE;
      const top = cell.y * CELL_SIZE;
      const key = E.cellKey(cell.x, cell.y);

      const isRockfallTarget =
        myTurn &&
        selectedCard &&
        selectedCard.type === 'action' &&
        selectedCard.subtype === 'rockfall' &&
        cell.kind === 'path';

      const isMapTarget =
        myTurn &&
        selectedCard &&
        selectedCard.type === 'action' &&
        selectedCard.subtype === 'map' &&
        cell.kind === 'goal' &&
        !cell.revealed;

      const peeked =
        viewingHuman && cell.kind === 'goal' && !cell.revealed
          ? (viewingHuman.knownGoals && viewingHuman.knownGoals[key]) || null
          : null;

      const svgHtml = SVG.renderPathSVG(cell, cell.rotated, {
        kind: cell.kind,
        revealed: cell.revealed,
        goalType: cell.goalType,
        reachable: reachable.has(key),
        peeked,
      });

      const extraClass = [
        isRockfallTarget ? 'rockfall-target' : isMapTarget ? 'map-target' : '',
        appState.lastPlacedKey === key ? 'just-placed' : '',
        cell.kind === 'start' ? 'cell-start' : '',
        cell.crystals > 0 ? 'cell-crystal' : '',
        cell.kind === 'goal' && cell.revealed ? 'cell-goal-revealed' : '',
      ]
        .filter(Boolean)
        .join(' ');

      const clickAttr = isRockfallTarget
        ? `data-rockfall="${cell.x},${cell.y}"`
        : isMapTarget
        ? `data-map-goal="${cell.x},${cell.y}"`
        : '';

      boardCellsHtml.push(`
        <div class="board-cell ${extraClass}" style="left:${left}px; top:${top}px;" ${clickAttr}>
          ${svgHtml}
        </div>
      `);
    }

    for (const spot of validSpots) {
      const left = spot.x * CELL_SIZE;
      const top = spot.y * CELL_SIZE;
      const previewSvg = SVG.renderPathSVG(selectedCard, appState.rotated, {});
      boardCellsHtml.push(`
        <div
          class="board-cell valid-spot"
          style="left:${left}px; top:${top}px;"
          data-place-spot="${spot.x},${spot.y}"
        >
          <div class="valid-spot-box">
            <div class="spot-preview">${previewSvg}</div>
          </div>
        </div>
      `);
    }

    // 4. Action Hint & Log
    const hint = getActionHint(game, current, myTurn, selectedCard, validSpots);
    const logsHtml = game.logs
      .slice(0, 40)
      .map(
        (entry) =>
          `<div class="log-item tone-${entry.tone || 'normal'}">${escHtml(formatLog(entry))}</div>`
      )
      .join('');

    // 5. Hand Dock
    const handOwner = viewingHuman;
    const canInteractHand = myTurn && handOwner && handOwner.id === current.id;
    const handCardsHtml = handOwner
      ? handOwner.hand
          .map((card, idx) => {
            const isSel = canInteractHand && appState.selectedCardIndex === idx;
            const artHtml =
              card.type === 'path'
                ? SVG.renderPathSVG(card, isSel ? appState.rotated : false, {})
                : SVG.renderActionCardSVG(card);
            const isRare =
              (card.type === 'path' && (card.door || card.ladder || card.bridge || card.crystals > 0)) ||
              (card.type === 'action' &&
                ['quake_goals', 'pass_hands', 'mass_repair', 'gold_rain', 'swap_hat', 'swap_hand', 'thief', 'rockfall'].includes(
                  card.subtype
                ));
            return `
              <div
                class="hand-card ${isSel ? 'selected' : ''} ${isRare ? 'rare-card' : ''} ${!canInteractHand ? 'disabled-card' : ''}"
                data-select-card="${idx}"
              >
                <div class="hand-card-art">${artHtml}</div>
                <div class="hand-card-label">${escHtml(getCardLabel(card))}</div>
              </div>
            `;
          })
          .join('')
      : '';

    const canRotate = canInteractHand && selectedCard && selectedCard.type === 'path';
    const canActivateInstant =
      canInteractHand &&
      selectedCard &&
      selectedCard.type === 'action' &&
      (
        ['quake_goals', 'pass_hands', 'mass_repair', 'gold_rain'].includes(selectedCard.subtype) ||
        (selectedCard.subtype === 'thief' && !current.hasThief)
      );
    const canDiscard = canInteractHand && selectedCard !== null;

    return `
      <main class="game-shell">
        <aside class="left-panel">
          ${roleHtml}
          <div class="roster-list">${rosterHtml}</div>
        </aside>

        <div class="mobile-hint-bar ${hint.warn ? 'warn' : ''}">
          <span style="flex:1; line-height:1.3;">${escHtml(hint.text)}</span>
          <button class="btn btn-sm" data-action="toggle-log-modal" style="flex-shrink:0;">📜 ${tr('logTitle')}</button>
        </div>

        <section class="board-viewport" id="boardViewport">
          <div class="turn-banner">
            ${
              current.isAI
                ? `🤖 ${tr('aiThinking', { name: current.name })}`
                : myTurn
                ? `⛏ ${tr('turnOf', { name: current.name })}`
                : `⏳ ${tr('onlineWaitingPlayer', { name: current.name })}`
            }
          </div>
          <div
            class="board-canvas"
            id="boardCanvas"
            style="transform: translate(${appState.panX}px, ${appState.panY}px) scale(${appState.zoom});"
          >
            ${boardCellsHtml.join('')}
          </div>
          <div class="emoji-bar">
            <button class="emoji-btn" data-send-emoji="😈">😈</button>
            <button class="emoji-btn" data-send-emoji="😂">😂</button>
            <button class="emoji-btn" data-send-emoji="😱">😱</button>
            <button class="emoji-btn" data-send-emoji="👍">👍</button>
            <button class="emoji-btn" data-send-emoji="🙏">🙏</button>
          </div>
          <div class="board-controls">
            <button class="btn btn-sm" data-action="zoom-out">－</button>
            <button class="btn btn-sm" data-action="zoom-reset">🎯<span class="hide-mobile"> ${tr('zoomReset')}</span></button>
            <button class="btn btn-sm" data-action="zoom-in">＋</button>
          </div>
        </section>

        <aside class="right-panel">
          <div class="hint-box ${hint.warn ? 'warn' : ''}">${escHtml(hint.text)}</div>
          <div class="log-header">${tr('logTitle')}</div>
          <div class="log-list">${logsHtml}</div>
        </aside>

        <section class="hand-dock">
          <div class="hand-toolbar">
            <span class="hand-title">${tr('handTitle')}</span>
            <div class="hand-actions">
              ${
                canActivateInstant
                  ? `<button class="btn btn-sm btn-primary" data-action="activate-instant-card">${tr('activateCardBtn')}</button>`
                  : `<button class="btn btn-sm" data-action="rotate-card" ${canRotate ? '' : 'disabled'}>🔄 ${tr('rotateBtn')}</button>`
              }
              <button class="btn btn-sm btn-danger" data-action="discard-card" ${canDiscard ? '' : 'disabled'}>
                🗑 ${tr('discardBtn')}
              </button>
              ${
                selectedCard
                  ? `<button class="btn btn-sm" data-action="cancel-card">${tr('cancelBtn')}</button>`
                  : ''
              }
            </div>
          </div>
          <div class="hand-cards">${handCardsHtml}</div>
        </section>
      </main>
    `;
  }

  function renderModals() {
    const game = appState.game;
    let html = '';

    // 1. Pass & Play Privacy Curtain (Local Mode only)
    if (
      appState.screen === 'game' &&
      !appState.onlineMode &&
      game &&
      game.phase === 'playing' &&
      appState.passCurtainForPlayerId !== null
    ) {
      const nextP = game.players[appState.passCurtainForPlayerId];
      html += `
        <div class="overlay">
          <div class="modal pass-curtain">
            <h2>🔒 ${tr('passScreenTitle')}</h2>
            <p>${tr('passScreenSub', { name: nextP.name })}</p>
            <button class="btn btn-primary" data-action="dismiss-pass">
              ${tr('passScreenBtn', { name: nextP.name })}
            </button>
          </div>
        </div>
      `;
    }

    // 2. Map Peek Modal
    if (appState.mapPeekModal) {
      const isGold = appState.mapPeekModal.goalType === 'gold';
      const goalSvg = SVG.renderPathSVG(
        { open: { N: true, E: true, S: true, W: true }, connected: true },
        false,
        { kind: 'goal', revealed: true, goalType: appState.mapPeekModal.goalType }
      );
      html += `
        <div class="overlay">
          <div class="modal">
            <h2>🗺️ ${tr('mapPeekTitle')}</h2>
            <div class="map-result-box">
              <div class="map-result-icon">${goalSvg}</div>
              <strong style="color:${isGold ? '#facc15' : '#a8a29e'}; font-size:1.1rem;">
                ${isGold ? tr('cardGoalGold') : tr('cardGoalStone')}
              </strong>
              <p style="margin:0;">${isGold ? tr('mapPeekGold') : tr('mapPeekStone')}</p>
            </div>
            <div class="modal-actions">
              <button class="btn btn-primary" data-action="close-map-peek">${tr('mapPeekClose')}</button>
            </div>
          </div>
        </div>
      `;
    }

    // 2b. Secret Inspection Result Modal (Saboteur 2)
    if (appState.inspectModal) {
      const rInfo = getRoleInfo(appState.inspectModal.targetRole);
      html += `
        <div class="overlay">
          <div class="modal">
            <h2>${tr('inspectTitle')}</h2>
            <div class="map-result-box">
              <div>${SVG.renderDwarfPortraitSVG(appState.inspectModal.targetRole, 78)}</div>
              <strong style="color:${rInfo.color}; font-size:1.15rem;">
                ${escHtml(tr('inspectBody', { target: appState.inspectModal.targetName, role: rInfo.name }))}
              </strong>
              <p style="margin:0;">${escHtml(rInfo.desc)}</p>
            </div>
            <div class="modal-actions">
              <button class="btn btn-primary" data-action="close-inspect-modal">${tr('mapPeekClose')}</button>
            </div>
          </div>
        </div>
      `;
    }

    // 2c. Swap Hat Notification Modal (Saboteur 2)
    if (appState.swapHatModal) {
      const rInfo = getRoleInfo(appState.swapHatModal.newRole);
      html += `
        <div class="overlay">
          <div class="modal">
            <h2>${tr('swapHatNoticeTitle')}</h2>
            <div class="map-result-box">
              <div>${SVG.renderDwarfPortraitSVG(appState.swapHatModal.newRole, 78)}</div>
              <strong style="color:${rInfo.color}; font-size:1.15rem;">
                ${escHtml(tr('swapHatNoticeBody', { role: rInfo.name }))}
              </strong>
              <p style="margin:0;">${escHtml(rInfo.desc)}</p>
            </div>
            <div class="modal-actions">
              <button class="btn btn-primary" data-action="close-swaphat-modal">${tr('mapPeekClose')}</button>
            </div>
          </div>
        </div>
      `;
    }

    // 3. Dual Repair Choice Modal
    if (appState.repairChoiceModal) {
      const { tools } = appState.repairChoiceModal;
      const btns = tools
        .map(
          (tl) => `
          <button class="btn btn-primary" data-confirm-repair="${tl}">
            ${SVG.toolIconSVG(tl, 20, false)} ${toolName(tl)}
          </button>
        `
        )
        .join('');
      html += `
        <div class="overlay">
          <div class="modal" style="text-align:center;">
            <h2>🔧 ${tr('chooseRepairTool')}</h2>
            <div class="tool-choice-row">${btns}</div>
            <div class="modal-actions">
              <button class="btn" data-action="cancel-repair-modal">${tr('cancelBtn')}</button>
            </div>
          </div>
        </div>
      `;
    }

    // 4. Round End Modal
    if (appState.screen === 'game' && game && game.phase === 'round_end' && game.roundResult) {
      const res = game.roundResult;
      const isSabWin = res.winnerRole === 'saboteur';
      const roundHeadline =
        res.winnerRole === 'blue'
          ? tr('roundEndBlueWin')
          : res.winnerRole === 'green'
          ? tr('roundEndGreenWin')
          : isSabWin
          ? '💣 ' + tr('roundEndSaboteurWin')
          : '🏆 ' + tr('roundEndMinerWin');

      const rows = game.players
        .map((p) => {
          const earned = res.earnings[p.id] || 0;
          const rInfo = getRoleInfo(p.role);
          return `
            <div class="summary-row">
              <div style="display:flex; align-items:center; gap:9px;">
                ${SVG.renderDwarfPortraitSVG(p.role, 32)}
                <div>
                  <strong>${escHtml(p.name)}</strong>
                  <div style="color:${rInfo.color}; font-size:0.78rem; font-weight:700;">
                    ${escHtml(rInfo.name)} ${p.trapped ? '🔒' : ''} ${p.hasThief ? '🤏' : ''}
                  </div>
                </div>
              </div>
              <div>
                ${
                  earned > 0
                    ? `<span style="color:#4ade80; font-weight:700; margin-right:10px;">${tr('goldEarned', { n: earned })}</span>`
                    : earned < 0
                    ? `<span style="color:#f87171; font-weight:700; margin-right:10px;">${earned} 🪙</span>`
                    : ''
                }
                <span style="color:#facc15; font-weight:700;">🪙 ${p.gold}</span>
              </div>
            </div>
          `;
        })
        .join('');

      const isFinal = game.round >= game.maxRounds;
      const canControlNext = !appState.onlineMode || appState.onlineRole === 'host';

      html += `
        <div class="overlay">
          <div class="modal">
            <h2>${roundHeadline}</h2>
            <p>
              ${
                !isSabWin
                  ? tr('roundEndSubMiner', { winner: res.winningPlayerName })
                  : tr('roundEndSubSaboteur')
              }
            </p>
            <div class="log-header" style="margin-top:12px;">${tr('roundRolesReveal')}</div>
            <div class="summary-list">${rows}</div>
            <div class="modal-actions">
              ${
                canControlNext
                  ? `<button class="btn btn-primary" data-action="${isFinal ? 'show-game-over' : 'next-round'}">
                      ${isFinal ? tr('finishGameBtn') : tr('nextRoundBtn', { next: game.round + 1 })}
                    </button>`
                  : `<span style="color:var(--amber-bright); font-size:0.88rem; font-weight:600;">⏳ ${tr('onlineWaitHostNextRound')}</span>`
              }
            </div>
          </div>
        </div>
      `;
    }

    // 5. Final Game Over Podium
    if (appState.screen === 'game' && game && game.phase === 'game_over') {
      const sorted = game.players.slice().sort((a, b) => b.gold - a.gold);
      const topGold = sorted[0].gold;
      const winners = sorted
        .filter((p) => p.gold === topGold)
        .map((p) => p.name)
        .join(', ');

      const rows = sorted
        .map(
          (p, idx) => `
          <div class="summary-row ${p.gold === topGold ? 'rank-1' : ''}">
            <div>
              <strong>#${idx + 1} ${escHtml(p.name)}</strong>
            </div>
            <span style="color:#facc15; font-weight:800;">🪙 ${tr('totalGold', { n: p.gold })}</span>
          </div>
        `
        )
        .join('');

      const canRestart = !appState.onlineMode || appState.onlineRole === 'host';

      html += `
        <div class="overlay">
          <div class="modal">
            <h2>${tr('gameOverTitle')}</h2>
            <p style="color:#facc15; font-weight:700; font-size:1rem;">
              ${tr('winnerBanner', { names: winners, gold: topGold })}
            </p>
            <div class="summary-list">${rows}</div>
            <div class="modal-actions">
              <button class="btn" data-action="go-lobby">${tr('backToLobbyBtn')}</button>
              ${
                canRestart
                  ? `<button class="btn btn-primary" data-action="${appState.onlineMode ? 'start-online-match' : 'start-local-game'}">${tr('playAgainBtn')}</button>`
                  : ''
              }
            </div>
          </div>
        </div>
      `;
    }

    // 6. Rules Modal
    if (appState.showRules) {
      html += `
        <div class="overlay" data-action="close-rules-bg">
          <div class="modal">
            <h2>📖 ${tr('rulesTitle')}</h2>
            <div class="rules-body">${tr('rulesHtml')}</div>
            <div class="modal-actions">
              <button class="btn btn-primary" data-action="toggle-rules">${tr('closeBtn')}</button>
            </div>
          </div>
        </div>
      `;
    }

    // 7. Mobile Activity Log Modal
    if (appState.showLogModal && game) {
      const logsHtml = game.logs
        .slice(0, 40)
        .map(
          (entry) =>
            `<div class="log-item tone-${entry.tone || 'normal'}">${escHtml(formatLog(entry))}</div>`
        )
        .join('');
      html += `
        <div class="overlay" data-action="close-log-bg">
          <div class="modal">
            <h2>📜 ${tr('logTitle')}</h2>
            <div class="log-list" style="max-height:55vh;">${logsHtml}</div>
            <div class="modal-actions">
              <button class="btn btn-primary" data-action="toggle-log-modal">${tr('closeBtn')}</button>
            </div>
          </div>
        </div>
      `;
    }

    return html;
  }

  function render() {
    const root = document.getElementById('app');
    root.innerHTML =
      renderTopBar() +
      (appState.screen === 'lobby' ? renderLobby() : renderGame()) +
      renderModals();

    bindBoardPanEvents();
  }

  // ==================== EVENTS ====================
  function applyBoardTransform() {
    const canvas = document.getElementById('boardCanvas');
    if (canvas) {
      canvas.style.transform = `translate(${appState.panX}px, ${appState.panY}px) scale(${appState.zoom})`;
    }
  }

  function touchDist(t1, t2) {
    const dx = t1.clientX - t2.clientX;
    const dy = t1.clientY - t2.clientY;
    return Math.hypot(dx, dy);
  }

  function bindBoardPanEvents() {
    const vp = document.getElementById('boardViewport');
    if (!vp) return;

    vp.addEventListener('mousedown', (e) => {
      if (e.target.closest('.board-cell.valid-spot, .board-cell.rockfall-target, .board-cell.map-target, .board-controls, .emoji-bar')) {
        return;
      }
      appState.isDragging = true;
      appState.dragStartX = e.clientX;
      appState.dragStartY = e.clientY;
      appState.dragOriginPanX = appState.panX;
      appState.dragOriginPanY = appState.panY;
    });

    vp.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.08 : -0.08;
        appState.zoom = Math.max(0.35, Math.min(1.5, appState.zoom + delta));
        applyBoardTransform();
      },
      { passive: false }
    );

    // Touch pan (1 finger) & pinch-to-zoom (2 fingers)
    vp.addEventListener(
      'touchstart',
      (e) => {
        if (e.target.closest('.board-controls, .emoji-bar')) return;
        if (e.touches.length === 1) {
          if (e.target.closest('.board-cell.valid-spot, .board-cell.rockfall-target, .board-cell.map-target')) {
            return;
          }
          appState.isDragging = true;
          appState.dragStartX = e.touches[0].clientX;
          appState.dragStartY = e.touches[0].clientY;
          appState.dragOriginPanX = appState.panX;
          appState.dragOriginPanY = appState.panY;
        } else if (e.touches.length === 2) {
          appState.isDragging = false;
          appState.pinchStartDist = touchDist(e.touches[0], e.touches[1]);
          appState.pinchStartZoom = appState.zoom;
        }
      },
      { passive: true }
    );

    vp.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches.length === 1 && appState.isDragging) {
          e.preventDefault();
          appState.panX = appState.dragOriginPanX + (e.touches[0].clientX - appState.dragStartX);
          appState.panY = appState.dragOriginPanY + (e.touches[0].clientY - appState.dragStartY);
          applyBoardTransform();
        } else if (e.touches.length === 2 && appState.pinchStartDist > 0) {
          e.preventDefault();
          const curDist = touchDist(e.touches[0], e.touches[1]);
          const scaleRatio = curDist / appState.pinchStartDist;
          appState.zoom = Math.max(0.35, Math.min(1.5, appState.pinchStartZoom * scaleRatio));
          applyBoardTransform();
        }
      },
      { passive: false }
    );

    vp.addEventListener('touchend', () => {
      appState.isDragging = false;
      appState.pinchStartDist = 0;
    });
  }

  window.addEventListener('mousemove', (e) => {
    if (!appState.isDragging) return;
    appState.panX = appState.dragOriginPanX + (e.clientX - appState.dragStartX);
    appState.panY = appState.dragOriginPanY + (e.clientY - appState.dragStartY);
    const canvas = document.getElementById('boardCanvas');
    if (canvas) {
      canvas.style.transform = `translate(${appState.panX}px, ${appState.panY}px) scale(${appState.zoom})`;
    }
  });

  window.addEventListener('mouseup', () => {
    appState.isDragging = false;
  });

  window.addEventListener('keydown', (e) => {
    if (appState.screen !== 'game') return;
    if (e.key === 'r' || e.key === 'R') {
      const sel = getSelectedCard();
      if (sel && sel.type === 'path') {
        appState.rotated = !appState.rotated;
        render();
      }
    } else if (e.key === 'Escape') {
      if (appState.showRules) {
        appState.showRules = false;
        render();
      } else if (appState.selectedCardIndex !== null) {
        appState.selectedCardIndex = null;
        appState.rotated = false;
        render();
      }
    }
  });

  document.addEventListener('input', (e) => {
    const idxStr = e.target.getAttribute('data-player-name');
    if (idxStr !== null) {
      appState.lobbyPlayers[Number(idxStr)].name = e.target.value;
      return;
    }
    if (e.target.hasAttribute('data-online-name')) {
      appState.onlineName = e.target.value;
      return;
    }
    if (e.target.hasAttribute('data-online-join-code')) {
      appState.onlineJoinCode = e.target.value.toUpperCase();
    }
  });

  function copyText(text, type) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    appState.copiedNotice = type;
    render();
    setTimeout(() => {
      if (appState.copiedNotice === type) {
        appState.copiedNotice = '';
        render();
      }
    }, 1800);
  }

  document.addEventListener('click', (e) => {
    const el = e.target.closest(
      '[data-action], [data-send-emoji], [data-lobby-tab], [data-expansion], [data-preset], [data-sab-mode], [data-set-count], [data-toggle-ai], [data-remove-room-ai], [data-select-card], [data-place-spot], [data-target-player], [data-rockfall], [data-map-goal], [data-confirm-repair]'
    );
    if (!el) return;

    const emoji = el.getAttribute('data-send-emoji');
    if (emoji) {
      const me = appState.game ? getViewingHuman(appState.game) : null;
      const senderName = me ? me.name : '';
      FX.spawnEmojiBubble(emoji, senderName);
      if (appState.onlineMode) {
        NET.sendEmoji(emoji, senderName);
      }
      return;
    }

    const lobbyTab = el.getAttribute('data-lobby-tab');
    if (lobbyTab) {
      appState.lobbyTab = lobbyTab;
      appState.onlineError = null;
      render();
      return;
    }

    const action = el.getAttribute('data-action');
    if (action === 'toggle-mute') {
      FX.toggleMute();
      render();
      return;
    }
    if (action === 'toggle-lang') {
      appState.lang = appState.lang === 'zh' ? 'en' : 'zh';
      render();
      return;
    }
    if (action === 'toggle-rules') {
      appState.showRules = !appState.showRules;
      render();
      return;
    }
    if (action === 'close-rules-bg') {
      if (e.target === el) {
        appState.showRules = false;
        render();
      }
      return;
    }
    if (action === 'toggle-log-modal') {
      appState.showLogModal = !appState.showLogModal;
      render();
      return;
    }
    if (action === 'close-log-bg') {
      if (e.target === el) {
        appState.showLogModal = false;
        render();
      }
      return;
    }
    if (action === 'go-lobby') {
      clearAITimer();
      NET.disconnect();
      appState.onlineMode = false;
      appState.onlineRole = null;
      appState.onlineStatus = 'idle';
      appState.screen = 'lobby';
      render();
      return;
    }
    if (action === 'start-local-game') {
      startLocalGame();
      return;
    }
    if (action === 'create-online-room') {
      appState.onlineError = null;
      appState.onlineStatus = 'connecting';
      render();
      NET.createRoom(appState.onlineName);
      return;
    }
    if (action === 'join-online-room') {
      if (!appState.onlineJoinCode.trim()) return;
      appState.onlineError = null;
      appState.onlineStatus = 'connecting';
      render();
      NET.joinRoom(appState.onlineJoinCode, appState.onlineName);
      return;
    }
    if (action === 'leave-online-room') {
      NET.disconnect();
      appState.onlineStatus = 'idle';
      appState.onlineRole = null;
      appState.onlineRoomCode = '';
      appState.onlineRoomPlayers = [];
      render();
      return;
    }
    if (action === 'toggle-anniversary') {
      appState.anniversary = !appState.anniversary;
      render();
      return;
    }
    if (action === 'activate-instant-card') {
      const card = getSelectedCard();
      if (card && card.type === 'action' && appState.selectedCardIndex !== null) {
        const vp = document.getElementById('boardViewport');
        flySelectedCardAndDispatch({ action: card.subtype, cardIndex: appState.selectedCardIndex }, vp);
      }
      return;
    }
    if (action === 'add-room-ai') {
      const botNames = ['礦工阿明', '老陳', '阿美', '大舊衰', '鬍鬚張', '小強', '阿寶', '肥仔聰', '石頭哥'];
      const used = new Set(appState.onlineRoomPlayers.map((p) => p.name));
      const pick = botNames.find((n) => !used.has(n)) || `AI ${appState.onlineRoomPlayers.length + 1}`;
      NET.addAIBot(pick);
      return;
    }
    if (action === 'start-online-match') {
      startOnlineMatchAsHost();
      return;
    }
    if (action === 'copy-room-code') {
      copyText(appState.onlineRoomCode, 'code');
      return;
    }
    if (action === 'copy-room-link') {
      const url = new URL(window.location.href);
      url.searchParams.set('room', appState.onlineRoomCode);
      copyText(url.toString(), 'link');
      return;
    }
    if (action === 'toggle-role') {
      appState.roleVisible = !appState.roleVisible;
      render();
      return;
    }
    if (action === 'dismiss-pass') {
      appState.passCurtainForPlayerId = null;
      render();
      return;
    }
    if (action === 'rotate-card') {
      FX.sfxRotate();
      appState.rotated = !appState.rotated;
      render();
      return;
    }
    if (action === 'cancel-card') {
      appState.selectedCardIndex = null;
      appState.rotated = false;
      render();
      return;
    }
    if (action === 'discard-card') {
      if (appState.selectedCardIndex !== null) {
        flySelectedCardAndDispatch({ action: 'discard', cardIndex: appState.selectedCardIndex }, null, true);
      }
      return;
    }
    if (action === 'close-map-peek') {
      appState.mapPeekModal = null;
      if (!appState.onlineMode || appState.onlineRole === 'host') {
        enterCurrentTurn(false);
      }
      render();
      return;
    }
    if (action === 'close-inspect-modal') {
      appState.inspectModal = null;
      if (!appState.onlineMode || appState.onlineRole === 'host') {
        enterCurrentTurn(false);
      }
      render();
      return;
    }
    if (action === 'close-swaphat-modal') {
      appState.swapHatModal = null;
      render();
      return;
    }
    if (action === 'cancel-repair-modal') {
      appState.repairChoiceModal = null;
      render();
      return;
    }
    if (action === 'next-round') {
      E.startNextRound(appState.game);
      resetBoardCamera();
      if (appState.onlineMode && appState.onlineRole === 'host') {
        NET.broadcastGameState(appState.game);
      }
      enterCurrentTurn(true);
      render();
      return;
    }
    if (action === 'show-game-over') {
      appState.game.phase = 'game_over';
      if (appState.onlineMode && appState.onlineRole === 'host') {
        NET.broadcastGameState(appState.game);
      }
      render();
      return;
    }
    if (action === 'zoom-in') {
      appState.zoom = Math.min(1.5, appState.zoom + 0.12);
      render();
      return;
    }
    if (action === 'zoom-out') {
      appState.zoom = Math.max(0.45, appState.zoom - 0.12);
      render();
      return;
    }
    if (action === 'zoom-reset') {
      resetBoardCamera();
      render();
      return;
    }

    // Local lobby controls
    const exp = el.getAttribute('data-expansion');
    if (exp) {
      appState.expansion = exp;
      render();
      return;
    }
    const preset = el.getAttribute('data-preset');
    if (preset) {
      applyPreset(preset);
      return;
    }
    const sabMode = el.getAttribute('data-sab-mode');
    if (sabMode) {
      appState.saboteurMode = sabMode;
      render();
      return;
    }
    const countStr = el.getAttribute('data-set-count');
    if (countStr) {
      appState.playerCount = Number(countStr);
      render();
      return;
    }
    const toggleAiStr = el.getAttribute('data-toggle-ai');
    if (toggleAiStr !== null) {
      const idx = Number(toggleAiStr);
      appState.lobbyPlayers[idx].isAI = !appState.lobbyPlayers[idx].isAI;
      render();
      return;
    }
    const removeAiStr = el.getAttribute('data-remove-room-ai');
    if (removeAiStr !== null) {
      NET.removeAIBot(Number(removeAiStr));
      return;
    }

    // In-game card & board interactions
    const game = appState.game;
    if (!isMyActiveTurn(game)) return;
    const me = getViewingHuman(game);
    if (!me) return;

    const cardIdxStr = el.getAttribute('data-select-card');
    if (cardIdxStr !== null) {
      FX.sfxClick();
      const idx = Number(cardIdxStr);
      appState.selectedCardIndex = appState.selectedCardIndex === idx ? null : idx;
      appState.rotated = false;
      render();
      return;
    }

    const placeSpot = el.getAttribute('data-place-spot');
    if (placeSpot && appState.selectedCardIndex !== null) {
      const [x, y] = placeSpot.split(',').map(Number);
      flySelectedCardAndDispatch(
        {
          action: 'path',
          cardIndex: appState.selectedCardIndex,
          x,
          y,
          rotated: appState.rotated,
        },
        el
      );
      return;
    }

    const targetPlayerStr = el.getAttribute('data-target-player');
    if (targetPlayerStr !== null && appState.selectedCardIndex !== null) {
      const targetId = Number(targetPlayerStr);
      const card = me.hand[appState.selectedCardIndex];
      if (!card || card.type !== 'action') return;
      if (card.subtype === 'break') {
        flySelectedCardAndDispatch(
          { action: 'break', cardIndex: appState.selectedCardIndex, targetId },
          el
        );
      } else if (card.subtype === 'repair') {
        const target = game.players[targetId];
        const fixable = card.tools.filter((tl) => target.broken[tl]);
        if (fixable.length === 1) {
          flySelectedCardAndDispatch(
            { action: 'repair', cardIndex: appState.selectedCardIndex, targetId, tool: fixable[0] },
            el
          );
        } else if (fixable.length > 1) {
          appState.repairChoiceModal = {
            cardIndex: appState.selectedCardIndex,
            targetId,
            tools: fixable,
          };
          render();
        }
      } else if (card.subtype === 'trapped') {
        flySelectedCardAndDispatch({ action: 'trapped', cardIndex: appState.selectedCardIndex, targetId }, el);
      } else if (card.subtype === 'free') {
        flySelectedCardAndDispatch({ action: 'free', cardIndex: appState.selectedCardIndex, targetId }, el);
      } else if (card.subtype === 'inspect') {
        flySelectedCardAndDispatch({ action: 'inspect', cardIndex: appState.selectedCardIndex, targetId }, el);
      } else if (card.subtype === 'swap_hat') {
        flySelectedCardAndDispatch({ action: 'swap_hat', cardIndex: appState.selectedCardIndex, targetId }, el);
      } else if (card.subtype === 'swap_hand') {
        flySelectedCardAndDispatch({ action: 'swap_hand', cardIndex: appState.selectedCardIndex, targetId }, el);
      } else if (['thief', 'quake_goals', 'pass_hands', 'mass_repair', 'gold_rain'].includes(card.subtype)) {
        flySelectedCardAndDispatch({ action: card.subtype, cardIndex: appState.selectedCardIndex }, el);
      }
      return;
    }

    const confirmRepairTool = el.getAttribute('data-confirm-repair');
    if (confirmRepairTool && appState.repairChoiceModal) {
      const { cardIndex, targetId } = appState.repairChoiceModal;
      appState.repairChoiceModal = null;
      dispatchHumanAction({
        action: 'repair',
        cardIndex,
        targetId,
        tool: confirmRepairTool,
      });
      return;
    }

    const rockfallStr = el.getAttribute('data-rockfall');
    if (rockfallStr && appState.selectedCardIndex !== null) {
      const [x, y] = rockfallStr.split(',').map(Number);
      flySelectedCardAndDispatch(
        { action: 'rockfall', cardIndex: appState.selectedCardIndex, x, y },
        el
      );
      return;
    }

    const mapGoalStr = el.getAttribute('data-map-goal');
    if (mapGoalStr && appState.selectedCardIndex !== null) {
      const [x, y] = mapGoalStr.split(',').map(Number);
      flySelectedCardAndDispatch(
        { action: 'map', cardIndex: appState.selectedCardIndex, x, y },
        el
      );
    }
  });

  render();
})();
