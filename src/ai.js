// Intelligent AI Opponent for Saboteur
(function () {
  const E = window.SaboteurEngine;

  function manhattan(x1, y1, x2, y2) {
    return Math.abs(x1 - x2) + Math.abs(y1 - y2);
  }

  function getTargetGoalsForPlayer(state, player) {
    const goals = [];
    for (const gc of E.GOAL_COORDS) {
      const key = E.cellKey(gc.x, gc.y);
      const cell = state.board[key];
      if (!cell || cell.revealed) continue;
      const known = player.knownGoals[key];
      if (known === 'gold') {
        return [{ x: gc.x, y: gc.y, priority: 10 }];
      }
      if (known !== 'stone') {
        goals.push({ x: gc.x, y: gc.y, priority: 1 });
      }
    }
    if (goals.length === 0) {
      // Fallback to any unrevealed goal
      for (const gc of E.GOAL_COORDS) {
        const cell = state.board[E.cellKey(gc.x, gc.y)];
        if (cell && !cell.revealed) goals.push({ x: gc.x, y: gc.y, priority: 1 });
      }
    }
    return goals;
  }

  function minDistToTargets(x, y, targets) {
    if (!targets.length) return manhattan(x, y, 8, 0);
    return Math.min(...targets.map((t) => manhattan(x, y, t.x, t.y)));
  }

  function chooseAIMove(state, playerId) {
    const player = state.players[playerId];
    const hand = player.hand;
    if (!hand || hand.length === 0) return null;

    const isSaboteur = player.role === 'saboteur';
    const isGeologist = player.role === 'geologist';
    const canDig = E.canPlayerPlacePath(player);
    const targets = getTargetGoalsForPlayer(state, player);

    // 0. If Trapped (S2), immediately Free self if holding Free card!
    if (player.trapped) {
      const freeIdx = hand.findIndex((c) => c.type === 'action' && c.subtype === 'free');
      if (freeIdx !== -1) {
        return { action: 'free', cardIndex: freeIdx, targetId: playerId };
      }
    }

    // 1. If broken, prioritize repairing self
    if (E.isPlayerBroken(player)) {
      for (let i = 0; i < hand.length; i++) {
        const c = hand[i];
        if (c.type === 'action' && c.subtype === 'repair') {
          const fixable = c.tools.find((tl) => player.broken[tl]);
          if (fixable) {
            return { action: 'repair', cardIndex: i, targetId: playerId, tool: fixable };
          }
        }
      }
    }

    // 1b. Play Lucky Gold Vein (+1 immediate gold!) or Thief on self
    const goldRainIdx = hand.findIndex((c) => c.type === 'action' && c.subtype === 'gold_rain');
    if (goldRainIdx !== -1) {
      return { action: 'gold_rain', cardIndex: goldRainIdx };
    }
    if (E.isPlayerBroken(player)) {
      const massRepIdx = hand.findIndex((c) => c.type === 'action' && c.subtype === 'mass_repair');
      if (massRepIdx !== -1) {
        return { action: 'mass_repair', cardIndex: massRepIdx };
      }
    }
    if (!player.hasThief) {
      const thiefIdx = hand.findIndex((c) => c.type === 'action' && c.subtype === 'thief');
      if (thiefIdx !== -1 && Math.random() < 0.75) {
        return { action: 'thief', cardIndex: thiefIdx };
      }
    }
    if (isSaboteur) {
      const quakeIdx = hand.findIndex((c) => c.type === 'action' && c.subtype === 'quake_goals');
      const hiddenCount = E.GOAL_COORDS.filter((gc) => {
        const c = state.board[E.cellKey(gc.x, gc.y)];
        return c && !c.revealed;
      }).length;
      if (quakeIdx !== -1 && hiddenCount >= 2 && Math.random() < 0.5) {
        return { action: 'quake_goals', cardIndex: quakeIdx };
      }
    }
    const passIdx = hand.findIndex((c) => c.type === 'action' && c.subtype === 'pass_hands');
    if (passIdx !== -1 && Math.random() < 0.25) {
      return { action: 'pass_hands', cardIndex: passIdx };
    }

    // 1c. Geologist strongly prefers placing Crystal path cards!
    if (isGeologist && canDig) {
      for (let i = 0; i < hand.length; i++) {
        const c = hand[i];
        if (c.type === 'path' && c.crystals > 0) {
          for (const rotated of [false, true]) {
            const spots = E.getValidPlacements(state.board, c, rotated);
            if (spots.length > 0) {
              return { action: 'path', cardIndex: i, x: spots[0].x, y: spots[0].y, rotated };
            }
          }
        }
      }
    }

    // 2. Use Map if we don't know where Gold is yet
    const knowsGold = Object.values(player.knownGoals).includes('gold');
    if (!knowsGold) {
      const mapIdx = hand.findIndex((c) => c.type === 'action' && c.subtype === 'map');
      if (mapIdx !== -1) {
        const unknownGoal = E.GOAL_COORDS.find((gc) => {
          const k = E.cellKey(gc.x, gc.y);
          const cell = state.board[k];
          return cell && !cell.revealed && !player.knownGoals[k];
        });
        if (unknownGoal) {
          return { action: 'map', cardIndex: mapIdx, x: unknownGoal.x, y: unknownGoal.y };
        }
      }
    }

    // 2b. Occasionally use Inspect / Trap / Swap Hat / Swap Hand in Saboteur 2
    const trapIdx = hand.findIndex((c) => c.type === 'action' && c.subtype === 'trapped');
    if (trapIdx !== -1 && Math.random() < 0.55) {
      const candidates = state.players
        .filter((p) => p.id !== player.id && !p.trapped)
        .sort((a, b) =>
          isSaboteur
            ? (state.suspicion[a.id] || 0) - (state.suspicion[b.id] || 0)
            : (state.suspicion[b.id] || 0) - (state.suspicion[a.id] || 0)
        );
      if (candidates.length > 0) {
        return { action: 'trapped', cardIndex: trapIdx, targetId: candidates[0].id };
      }
    }

    const inspectIdx = hand.findIndex((c) => c.type === 'action' && c.subtype === 'inspect');
    if (inspectIdx !== -1 && Math.random() < 0.45) {
      const unknown = state.players.find((p) => p.id !== player.id && !player.knownRoles[p.id]);
      if (unknown) {
        return { action: 'inspect', cardIndex: inspectIdx, targetId: unknown.id };
      }
    }

    const swapHatIdx = hand.findIndex((c) => c.type === 'action' && c.subtype === 'swap_hat');
    if (swapHatIdx !== -1 && state.unusedRoles && state.unusedRoles.length > 0 && Math.random() < 0.3) {
      const others = state.players.filter((p) => p.id !== player.id);
      if (others.length > 0) {
        return { action: 'swap_hat', cardIndex: swapHatIdx, targetId: others[Math.floor(Math.random() * others.length)].id };
      }
    }

    if (!isSaboteur) {
      return chooseMinerMove(state, player, targets, !canDig);
    } else {
      return chooseSaboteurMove(state, player, targets, !canDig);
    }
  }

  function chooseMinerMove(state, player, targets, isBroken) {
    const hand = player.hand;

    // A. Try to place the best connected path card toward target goals
    if (!isBroken) {
      let bestMove = null;
      let bestScore = -9999;

      for (let i = 0; i < hand.length; i++) {
        const card = hand[i];
        if (card.type !== 'path' || !card.connected) continue;
        // Blue miner avoids placing Green Door, Green miner avoids placing Blue Door!
        if (player.role === 'blue_miner' && card.door === 'green') continue;
        if (player.role === 'green_miner' && card.door === 'blue') continue;

        for (const rotated of [false, true]) {
          const spots = E.getValidPlacements(state.board, card, rotated);
          const open = E.rotateOpen(card.open, rotated);
          for (const spot of spots) {
            let score = 0;
            const dist = minDistToTargets(spot.x, spot.y, targets);
            score += (20 - dist) * 10;
            score += spot.x * 6; // Prefer pushing East
            if (open.E) score += 18;
            if (open.N && spot.y > -2) score += 4;
            if (open.S && spot.y < 2) score += 4;

            // Huge bonus if immediately adjacent & opening into a target goal!
            for (const d of E.DIRS) {
              if (!open[d.key]) continue;
              const nx = spot.x + d.dx;
              const ny = spot.y + d.dy;
              const nCell = state.board[E.cellKey(nx, ny)];
              if (nCell && nCell.kind === 'goal' && !nCell.revealed) {
                const known = player.knownGoals[E.cellKey(nx, ny)];
                if (known === 'gold') score += 500;
                else if (known === 'stone') score -= 40;
                else score += 120;
              }
            }

            // Avoid going far west or extreme y
            if (spot.x < 0) score -= 40;
            if (Math.abs(spot.y) > 3) score -= 25;

            // Slight randomness for natural play
            score += Math.random() * 4;

            if (score > bestScore) {
              bestScore = score;
              bestMove = {
                action: 'path',
                cardIndex: i,
                x: spot.x,
                y: spot.y,
                rotated,
              };
            }
          }
        }
      }

      if (bestMove && bestScore > 60) {
        return bestMove;
      }
    }

    // B. Use Rockfall on a dead-end blocking the east frontier
    const rockIdx = hand.findIndex((c) => c.type === 'action' && c.subtype === 'rockfall');
    if (rockIdx !== -1) {
      let bestDead = null;
      let bestX = -999;
      for (const cell of Object.values(state.board)) {
        if (cell.kind === 'path' && !cell.connected && cell.x > bestX) {
          bestX = cell.x;
          bestDead = cell;
        }
      }
      if (bestDead) {
        return { action: 'rockfall', cardIndex: rockIdx, x: bestDead.x, y: bestDead.y };
      }
    }

    // C. Break tool of the most suspicious player
    for (let i = 0; i < hand.length; i++) {
      const c = hand[i];
      if (c.type === 'action' && c.subtype === 'break') {
        const candidates = state.players
          .filter((p) => p.id !== player.id && !p.broken[c.tool])
          .sort((a, b) => (state.suspicion[b.id] || 0) - (state.suspicion[a.id] || 0));
        if (candidates.length > 0 && (state.suspicion[candidates[0].id] || 0) >= 1.2) {
          return { action: 'break', cardIndex: i, targetId: candidates[0].id };
        }
      }
    }

    // D. Repair a trusted (low-suspicion) teammate
    for (let i = 0; i < hand.length; i++) {
      const c = hand[i];
      if (c.type === 'action' && c.subtype === 'repair') {
        const allies = state.players
          .filter(
            (p) =>
              p.id !== player.id &&
              (state.suspicion[p.id] || 0) <= 0.5 &&
              c.tools.some((tl) => p.broken[tl])
          )
          .sort((a, b) => (state.suspicion[a.id] || 0) - (state.suspicion[b.id] || 0));
        if (allies.length > 0) {
          const tool = c.tools.find((tl) => allies[0].broken[tl]);
          return { action: 'repair', cardIndex: i, targetId: allies[0].id, tool };
        }
      }
    }

    // E. Fallback: play any connected path if available
    if (!isBroken) {
      for (let i = 0; i < hand.length; i++) {
        const card = hand[i];
        if (card.type === 'path' && card.connected) {
          for (const rotated of [false, true]) {
            const spots = E.getValidPlacements(state.board, card, rotated);
            if (spots.length > 0) {
              return { action: 'path', cardIndex: i, x: spots[0].x, y: spots[0].y, rotated };
            }
          }
        }
      }
    }

    // F. Discard least useful card (dead-end first, then break/extra cards)
    const deadIdx = hand.findIndex((c) => c.type === 'path' && !c.connected);
    if (deadIdx !== -1) return { action: 'discard', cardIndex: deadIdx };
    return { action: 'discard', cardIndex: Math.floor(Math.random() * hand.length) };
  }

  function chooseSaboteurMove(state, player, targets, isBroken) {
    const hand = player.hand;

    // Calculate current max X reached on board (how close miners are!)
    let maxReachX = 0;
    const reachable = E.getReachableConnectedCells(state.board);
    for (const k of reachable) {
      const c = state.board[k];
      if (c && c.x > maxReachX) maxReachX = c.x;
    }

    // A. Break the tool of the most helpful (least suspicious) miner!
    if (maxReachX >= 2 || Math.random() < 0.55) {
      for (let i = 0; i < hand.length; i++) {
        const c = hand[i];
        if (c.type === 'action' && c.subtype === 'break') {
          const victims = state.players
            .filter((p) => p.id !== player.id && !p.broken[c.tool])
            .sort((a, b) => (state.suspicion[a.id] || 0) - (state.suspicion[b.id] || 0));
          if (victims.length > 0) {
            return { action: 'break', cardIndex: i, targetId: victims[0].id };
          }
        }
      }
    }

    // B. Use Rockfall to blast an easternmost connected tunnel!
    const rockIdx = hand.findIndex((c) => c.type === 'action' && c.subtype === 'rockfall');
    if (rockIdx !== -1 && maxReachX >= 3) {
      let bestTarget = null;
      let bestX = -999;
      for (const k of reachable) {
        const cell = state.board[k];
        if (cell && cell.kind === 'path' && cell.connected && cell.x > bestX) {
          bestX = cell.x;
          bestTarget = cell;
        }
      }
      if (bestTarget) {
        return { action: 'rockfall', cardIndex: rockIdx, x: bestTarget.x, y: bestTarget.y };
      }
    }

    // C. Place a dead-end on the easternmost frontier!
    if (!isBroken) {
      let bestDeadMove = null;
      let bestScore = -9999;

      for (let i = 0; i < hand.length; i++) {
        const card = hand[i];
        if (card.type !== 'path' || card.connected) continue;
        for (const rotated of [false, true]) {
          const spots = E.getValidPlacements(state.board, card, rotated);
          for (const spot of spots) {
            const score = spot.x * 15 - Math.abs(spot.y) * 3 + Math.random() * 5;
            if (score > bestScore) {
              bestScore = score;
              bestDeadMove = {
                action: 'path',
                cardIndex: i,
                x: spot.x,
                y: spot.y,
                rotated,
              };
            }
          }
        }
      }
      if (bestDeadMove && (maxReachX >= 2 || bestScore > 10)) {
        return bestDeadMove;
      }

      // D. Or place a detour path going North/South/West away from Gold (without opening East into Gold!)
      let bestDetour = null;
      let detourScore = -9999;
      for (let i = 0; i < hand.length; i++) {
        const card = hand[i];
        if (card.type !== 'path' || !card.connected) continue;
        // Blue miner avoids placing Green Door, Green miner avoids placing Blue Door!
        if (player.role === 'blue_miner' && card.door === 'green') continue;
        if (player.role === 'green_miner' && card.door === 'blue') continue;
        for (const rotated of [false, true]) {
          const open = E.rotateOpen(card.open, rotated);
          const spots = E.getValidPlacements(state.board, card, rotated);
          for (const spot of spots) {
            // Never accidentally reveal real Gold!
            let wouldTouchGold = false;
            for (const d of E.DIRS) {
              if (!open[d.key]) continue;
              const nCell = state.board[E.cellKey(spot.x + d.dx, spot.y + d.dy)];
              if (nCell && nCell.kind === 'goal' && !nCell.revealed) {
                const known = player.knownGoals[E.cellKey(nCell.x, nCell.y)];
                if (known !== 'stone') wouldTouchGold = true;
              }
            }
            if (wouldTouchGold) continue;

            let score = 0;
            if (!open.E) score += 25;
            score += Math.abs(spot.y) * 8;
            score -= spot.x * 3;
            score += Math.random() * 5;
            if (score > detourScore) {
              detourScore = score;
              bestDetour = { action: 'path', cardIndex: i, x: spot.x, y: spot.y, rotated };
            }
          }
        }
      }
      if (bestDetour && detourScore > 10) {
        return bestDetour;
      }
    }

    // E. Discard helpful East-going path cards to starve the Miners!
    const helpfulIdx = hand.findIndex(
      (c) => c.type === 'path' && c.connected && c.open.E && c.open.W
    );
    if (helpfulIdx !== -1) return { action: 'discard', cardIndex: helpfulIdx };
    return { action: 'discard', cardIndex: Math.floor(Math.random() * hand.length) };
  }

  window.SaboteurAI = {
    chooseAIMove,
  };
})();
