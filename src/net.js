// WebRTC P2P Online Multiplayer Module (PeerJS Host-Authoritative Sync)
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

  // Build a sanitized game snapshot specifically for `viewerId` (anti-cheat: hides other hands, roles & unrevealed goals)
  function buildSanitizedState(game, viewerId) {
    const safePlayers = game.players.map((p) => {
      const isMe = p.id === viewerId;
      return {
        id: p.id,
        name: p.name,
        isAI: p.isAI,
        gold: p.gold,
        role: isMe || game.phase !== 'playing' ? p.role : null,
        hand: isMe ? p.hand : [],
        handCount: p.hand.length,
        broken: { ...p.broken },
        knownGoals: isMe ? { ...p.knownGoals } : {},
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
          // Omit goalType so guests cannot inspect hidden gold!
        };
      } else {
        safeBoard[k] = { ...cell };
      }
    }

    return {
      round: game.round,
      maxRounds: game.maxRounds,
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
      this.roomPlayers = []; // [{ id, peerId, name, isAI, isHost }]
      this.conns = new Map(); // peerId -> DataConnection (host side)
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

    disconnect() {
      this.inMatch = false;
      for (const conn of this.conns.values()) {
        try {
          conn.close();
        } catch (_) {}
      }
      this.conns.clear();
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
          isHost: true,
        },
      ];

      this.peer = new window.Peer(peerId);

      this.peer.on('open', (id) => {
        this.myPeerId = id;
        this.emit('roomReady', {
          role: 'host',
          roomCode: this.roomCode,
          roomPlayers: this.roomPlayers,
        });
      });

      this.peer.on('connection', (conn) => {
        conn.on('data', (msg) => this.handleHostMessage(conn, msg));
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

      if (msg.type === 'join') {
        if (this.inMatch) {
          conn.send({ type: 'error', reason: 'onlineErrStarted' });
          return;
        }
        if (this.roomPlayers.length >= 7) {
          conn.send({ type: 'error', reason: 'onlineErrRoomFull' });
          return;
        }
        this.conns.set(conn.peer, conn);
        const newPlayer = {
          id: this.roomPlayers.length,
          peerId: conn.peer,
          name: (msg.name || `Dwarf ${this.roomPlayers.length + 1}`).trim().slice(0, 16),
          isAI: false,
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
      }
    }

    handleGuestDisconnect(peerId) {
      this.conns.delete(peerId);
      if (!this.inMatch) {
        this.roomPlayers = this.roomPlayers.filter((p) => p.peerId !== peerId);
        this.reindexRoomPlayers();
        this.broadcastLobby();
      } else {
        // If a guest drops mid-game, convert them to AI so the match can smoothly continue!
        const p = this.roomPlayers.find((x) => x.peerId === peerId);
        if (p) {
          p.isAI = true;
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
      if (this.role !== 'host' || this.inMatch || this.roomPlayers.length >= 7) return;
      this.roomPlayers.push({
        id: this.roomPlayers.length,
        peerId: null,
        name: botName,
        isAI: true,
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
            name: (guestName || 'Dwarf').trim() || 'Dwarf',
          });
        });

        conn.on('data', (msg) => {
          if (!msg || typeof msg !== 'object') return;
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
          if (msg.type === 'lobby_update') {
            this.myPlayerId = msg.myPlayerId;
            this.roomPlayers = msg.roomPlayers;
            this.emit('lobbyUpdate', this.roomPlayers);
            return;
          }
          if (msg.type === 'state_sync') {
            this.inMatch = true;
            this.myPlayerId = msg.state.myPlayerId;
            this.emit('stateSync', msg.state);
            return;
          }
          if (msg.type === 'map_result') {
            this.emit('mapResult', msg.goalType, msg.posKey);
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
