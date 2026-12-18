// WebRTC P2P Online Multiplayer Module (Host-Authoritative Sync + AI Takeover & Reconnect)
(function () {
  const ROOM_PREFIX = 'saboteur-mine-room-';
  const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

  function generateRoomCode() {
    let code = '';
    for (let i = 0; i < 6; i++) {
      code += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
    }
    return code;
  }

  function getOrCreateClientToken() {
    try {
      let tok = sessionStorage.getItem('saboteur_client_token');
      if (!tok) {
        tok = 'tok_' + Math.random().toString(36).slice(2) + '_' + Date.now().toString(36);
        sessionStorage.setItem('saboteur_client_token', tok);
      }
      return tok;
    } catch (_) {
      return 'tok_' + Math.random().toString(36).slice(2);
    }
  }

  // Build a sanitized game snapshot specifically for `viewerId`
  function buildSanitizedState(game, viewerId) {
    const safePlayers = game.players.map((p) => {
      const isMe = p.id === viewerId;
      return {
        id: p.id,
        name: p.name,
        isAI: p.isAI,
        disconnected: !!p.disconnected,
        gold: p.gold,
        role: isMe || game.phase !== 'playing' ? p.role : null,
        hand: isMe ? p.hand : [],
        handCount: p.hand.length,
        broken: { ...p.broken },
        trapped: !!p.trapped,
        hasThief: !!p.hasThief,
        knownGoals: isMe ? { ...p.knownGoals } : {},
        knownRoles: isMe ? { ...p.knownRoles } : {},
      };
    });

    const safeBoard = {};
    for (const [k, cell] of Object.entries(game.board)) {
      if (cell.kind === 'goal' && !cell.revealed) {
        safeBoard[k] = {
          kind: 'goal',
          x: cell.x,
          y: cell.y,
          posKey: cell.posKey,
          open: cell.open,
          connected: cell.connected,
          revealed: false,
          rotated: cell.rotated,
        };
      } else {
        safeBoard[k] = { ...cell };
      }
    }

    return {
      round: game.round,
      maxRounds: game.maxRounds,
      expansion: game.expansion || 'classic',
      players: safePlayers,
      deckCount: game.deck.length,
      discardCount: game.discardCount,
      board: safeBoard,
      currentPlayerIndex: game.currentPlayerIndex,
      phase: game.phase,
      roundResult: game.roundResult,
      logs: game.logs.slice(0, 45),
      myPlayerId: viewerId,
    };
  }

  class SaboteurNet {
    constructor() {
      this.peer = null;
      this.role = null; // 'host' | 'guest' | null
      this.roomCode = '';
      this.myPeerId = null;
      this.myPlayerId = 0;
      this.roomPlayers = []; // [{ id, peerId, name, isAI, isOriginalHuman, disconnected, reconnectToken, isHost }]
      this.conns = new Map(); // peerId -> DataConnection (host side)
      this.lastSeen = new Map(); // peerId -> timestamp (host side heartbeat)
      this.heartbeatTimer = null;
      this.hostConn = null; // DataConnection (guest side)
      this.inMatch = false;
      this.callbacks = {};
    }

    on(callbacks) {
      this.callbacks = { ...this.callbacks, ...callbacks };
    }

    emit(name, ...args) {
      if (this.callbacks[name]) this.callbacks[name](...args);
    }

    stopHeartbeat() {
      if (this.heartbeatTimer) {
        clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = null;
      }
    }

    startHostHeartbeat() {
      this.stopHeartbeat();
      this.heartbeatTimer = setInterval(() => {
        if (this.role !== 'host') return;
        const now = Date.now();
        for (const [peerId, conn] of Array.from(this.conns.entries())) {
          const last = this.lastSeen.get(peerId) || now;
          if (now - last > 9500) {
            // Timed out (e.g. phone locked or network dropped without clean WebRTC close)
            try {
              conn.close();
            } catch (_) {}
            this.handleGuestDisconnect(peerId);
            continue;
          }
          if (conn.open) {
            try {
              conn.send({ type: 'ping' });
            } catch (_) {}
          }
        }
      }, 3500);
    }

    disconnect() {
      this.stopHeartbeat();
      this.inMatch = false;
      for (const conn of this.conns.values()) {
        try {
          conn.close();
        } catch (_) {}
      }
      this.conns.clear();
      this.lastSeen.clear();
      if (this.hostConn) {
        try {
          this.hostConn.close();
        } catch (_) {}
        this.hostConn = null;
      }
      if (this.peer) {
        try {
          this.peer.destroy();
        } catch (_) {}
        this.peer = null;
      }
      this.role = null;
      this.roomCode = '';
      this.roomPlayers = [];
      this.myPlayerId = 0;
    }

    createRoom(hostName) {
      this.disconnect();
      if (typeof window.Peer === 'undefined') {
        this.emit('error', 'onlineErrNoPeerJS');
        return;
      }

      const code = generateRoomCode();
      const peerId = ROOM_PREFIX + code;
      this.role = 'host';
      this.roomCode = code;
      this.myPlayerId = 0;
      this.roomPlayers = [
        {
          id: 0,
          peerId: 'HOST',
          name: (hostName || 'Host').trim() || 'Host',
          isAI: false,
          isOriginalHuman: true,
          disconnected: false,
          reconnectToken: 'HOST',
          isHost: true,
        },
      ];

      this.peer = new window.Peer(peerId);

      this.peer.on('open', (id) => {
        this.myPeerId = id;
        this.startHostHeartbeat();
        this.emit('roomReady', {
          role: 'host',
          roomCode: this.roomCode,
          roomPlayers: this.roomPlayers,
        });
      });

      this.peer.on('connection', (conn) => {
        this.lastSeen.set(conn.peer, Date.now());
        conn.on('data', (msg) => {
          this.lastSeen.set(conn.peer, Date.now());
          this.handleHostMessage(conn, msg);
        });
        conn.on('close', () => this.handleGuestDisconnect(conn.peer));
        conn.on('error', () => this.handleGuestDisconnect(conn.peer));
      });

      this.peer.on('error', (err) => {
        console.error('PeerJS host error:', err);
        this.emit('error', 'onlineErrNoPeerJS');
      });
    }

    handleHostMessage(conn, msg) {
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'pong') return;

      if (msg.type === 'join') {
        const cleanName = (msg.name || '').trim().slice(0, 16);
        const token = msg.reconnectToken || '';

        // Mid-match Reconnect Check!
        if (this.inMatch) {
          let seat = null;
          if (token) {
            seat = this.roomPlayers.find(
              (p) => p.isOriginalHuman && p.disconnected && p.reconnectToken === token
            );
          }
          if (!seat && cleanName) {
            const lower = cleanName.toLowerCase();
            seat = this.roomPlayers.find(
              (p) => p.isOriginalHuman && p.disconnected && p.name.toLowerCase() === lower
            );
          }

          if (seat) {
            // Reclaim seat from AI!
            this.conns.set(conn.peer, conn);
            this.lastSeen.set(conn.peer, Date.now());
            seat.peerId = conn.peer;
            seat.isAI = false;
            seat.disconnected = false;
            if (token) seat.reconnectToken = token;

            conn.send({
              type: 'reconnected',
              roomCode: this.roomCode,
              myPlayerId: seat.id,
              roomPlayers: this.roomPlayers,
            });
            this.emit('guestReconnectedInMatch', seat.id);
            return;
          }

          conn.send({ type: 'error', reason: 'onlineErrStarted' });
          return;
        }

        // Lobby Join
        if (this.roomPlayers.length >= 10) {
          conn.send({ type: 'error', reason: 'onlineErrRoomFull' });
          return;
        }
        this.conns.set(conn.peer, conn);
        this.lastSeen.set(conn.peer, Date.now());
        const newPlayer = {
          id: this.roomPlayers.length,
          peerId: conn.peer,
          name: cleanName || `Dwarf ${this.roomPlayers.length + 1}`,
          isAI: false,
          isOriginalHuman: true,
          disconnected: false,
          reconnectToken: token,
          isHost: false,
        };
        this.roomPlayers.push(newPlayer);
        this.reindexRoomPlayers();

        conn.send({
          type: 'welcome',
          roomCode: this.roomCode,
          myPlayerId: newPlayer.id,
          roomPlayers: this.roomPlayers,
        });
        this.broadcastLobby();
        return;
      }

      if (msg.type === 'action' && this.inMatch) {
        const sender = this.roomPlayers.find((p) => p.peerId === conn.peer);
        if (!sender) return;
        this.emit('guestAction', sender.id, msg.payload, conn);
        return;
      }

      if (msg.type === 'emoji' && this.inMatch) {
        const sender = this.roomPlayers.find((p) => p.peerId === conn.peer);
        const name = sender ? sender.name : '';
        this.broadcastEmoji(msg.emoji, name, conn.peer);
        this.emit('emoji', msg.emoji, name);
      }
    }

    handleGuestDisconnect(peerId) {
      if (!this.conns.has(peerId) && !this.roomPlayers.some((p) => p.peerId === peerId)) {
        return;
      }
      this.conns.delete(peerId);
      this.lastSeen.delete(peerId);

      if (!this.inMatch) {
        this.roomPlayers = this.roomPlayers.filter((p) => p.peerId !== peerId);
        this.reindexRoomPlayers();
        this.broadcastLobby();
      } else {
        // Mid-match: temporarily hand seat to AI, keep original human info so they can reconnect!
        const p = this.roomPlayers.find((x) => x.peerId === peerId);
        if (p && !p.disconnected) {
          p.isAI = true;
          p.disconnected = true;
          p.peerId = null;
          this.emit('guestDroppedInMatch', p.id);
        }
      }
    }

    reindexRoomPlayers() {
      this.roomPlayers.forEach((p, idx) => {
        p.id = idx;
      });
    }

    addAIBot(botName) {
      if (this.role !== 'host' || this.inMatch || this.roomPlayers.length >= 10) return;
      this.roomPlayers.push({
        id: this.roomPlayers.length,
        peerId: null,
        name: botName,
        isAI: true,
        isOriginalHuman: false,
        disconnected: false,
        reconnectToken: '',
        isHost: false,
      });
      this.reindexRoomPlayers();
      this.broadcastLobby();
    }

    removeAIBot(index) {
      if (this.role !== 'host' || this.inMatch) return;
      const target = this.roomPlayers[index];
      if (!target || !target.isAI) return;
      this.roomPlayers.splice(index, 1);
      this.reindexRoomPlayers();
      this.broadcastLobby();
    }

    broadcastLobby() {
      for (const p of this.roomPlayers) {
        if (p.peerId && p.peerId !== 'HOST') {
          const conn = this.conns.get(p.peerId);
          if (conn && conn.open) {
            conn.send({
              type: 'lobby_update',
              myPlayerId: p.id,
              roomPlayers: this.roomPlayers,
            });
          }
        }
      }
      this.emit('lobbyUpdate', this.roomPlayers);
    }

    broadcastGameState(game) {
      if (this.role !== 'host') return;
      this.inMatch = true;
      for (const p of this.roomPlayers) {
        if (p.peerId && p.peerId !== 'HOST') {
          const conn = this.conns.get(p.peerId);
          if (conn && conn.open) {
            conn.send({
              type: 'state_sync',
              state: buildSanitizedState(game, p.id),
            });
          }
        }
      }
    }

    sendMapResultToGuest(peerId, goalType, posKey) {
      const conn = this.conns.get(peerId);
      if (conn && conn.open) {
        conn.send({ type: 'map_result', goalType, posKey });
      }
    }

    sendInspectResultToGuest(peerId, targetName, targetRole) {
      const conn = this.conns.get(peerId);
      if (conn && conn.open) {
        conn.send({ type: 'inspect_result', targetName, targetRole });
      }
    }

    sendSwapHatNoticeToGuest(peerId, newRole) {
      const conn = this.conns.get(peerId);
      if (conn && conn.open) {
        conn.send({ type: 'swap_hat_notice', newRole });
      }
    }

    broadcastEmoji(emoji, senderName, excludePeerId = null) {
      if (this.role !== 'host') return;
      for (const [pid, conn] of this.conns.entries()) {
        if (pid !== excludePeerId && conn && conn.open) {
          conn.send({ type: 'emoji', emoji, senderName });
        }
      }
    }

    sendEmoji(emoji, senderName) {
      if (this.role === 'host') {
        this.broadcastEmoji(emoji, senderName);
      } else if (this.role === 'guest' && this.hostConn && this.hostConn.open) {
        this.hostConn.send({ type: 'emoji', emoji, senderName });
      }
    }

    // ==================== GUEST SIDE ====================
    joinRoom(rawCode, guestName) {
      this.disconnect();
      if (typeof window.Peer === 'undefined') {
        this.emit('error', 'onlineErrNoPeerJS');
        return;
      }

      const code = String(rawCode || '')
        .trim()
        .toUpperCase()
        .replace(/[^A-Z0-9]/g, '');
      if (!code) return;

      const cleanName = (guestName || 'Dwarf').trim() || 'Dwarf';
      const clientToken = getOrCreateClientToken();

      // Remember last joined room in this tab for 1-click reconnect after refresh
      try {
        sessionStorage.setItem('saboteur_last_room', code);
        sessionStorage.setItem('saboteur_last_name', cleanName);
      } catch (_) {}

      this.role = 'guest';
      this.roomCode = code;
      this.peer = new window.Peer();

      let joined = false;

      this.peer.on('open', (id) => {
        this.myPeerId = id;
        const conn = this.peer.connect(ROOM_PREFIX + code, { reliable: true });
        this.hostConn = conn;

        conn.on('open', () => {
          conn.send({
            type: 'join',
            name: cleanName,
            reconnectToken: clientToken,
          });
        });

        conn.on('data', (msg) => {
          if (!msg || typeof msg !== 'object') return;
          if (msg.type === 'ping') {
            try {
              conn.send({ type: 'pong' });
            } catch (_) {}
            return;
          }
          if (msg.type === 'error') {
            this.disconnect();
            this.emit('error', msg.reason || 'onlineErrRoomNotFound', { code });
            return;
          }
          if (msg.type === 'welcome') {
            joined = true;
            this.myPlayerId = msg.myPlayerId;
            this.roomPlayers = msg.roomPlayers;
            this.emit('roomReady', {
              role: 'guest',
              roomCode: this.roomCode,
              roomPlayers: this.roomPlayers,
            });
            return;
          }
          if (msg.type === 'reconnected') {
            joined = true;
            this.inMatch = true;
            this.myPlayerId = msg.myPlayerId;
            this.roomPlayers = msg.roomPlayers;
            return;
          }
          if (msg.type === 'lobby_update') {
            this.myPlayerId = msg.myPlayerId;
            this.roomPlayers = msg.roomPlayers;
            this.emit('lobbyUpdate', this.roomPlayers);
            return;
          }
          if (msg.type === 'state_sync') {
            joined = true;
            this.inMatch = true;
            this.myPlayerId = msg.state.myPlayerId;
            this.emit('stateSync', msg.state);
            return;
          }
          if (msg.type === 'map_result') {
            this.emit('mapResult', msg.goalType, msg.posKey);
          }
          if (msg.type === 'inspect_result') {
            this.emit('inspectResult', msg.targetName, msg.targetRole);
          }
          if (msg.type === 'swap_hat_notice') {
            this.emit('swapHatNotice', msg.newRole);
          }
          if (msg.type === 'emoji') {
            this.emit('emoji', msg.emoji, msg.senderName);
          }
        });

        conn.on('close', () => {
          if (joined) {
            this.disconnect();
            this.emit('error', 'onlineErrHostLeft');
          }
        });
      });

      this.peer.on('error', (err) => {
        console.error('PeerJS guest error:', err);
        this.disconnect();
        this.emit('error', 'onlineErrRoomNotFound', { code });
      });
    }

    sendActionToHost(payload) {
      if (this.role !== 'guest' || !this.hostConn || !this.hostConn.open) return;
      this.hostConn.send({ type: 'action', payload });
    }
  }

  window.SaboteurNet = new SaboteurNet();
})();
