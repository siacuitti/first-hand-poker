// Opinions about good play: starting hands, win chances, the coach, and the computer players.
// The coach follows sound beginner rules of thumb. It is not a perfect-play solver.
const Strategy = (() => {
  const { rankOf, evaluate, newDeck, legal, live, potSize } = Poker;
  const TIERS = ['Weak', 'Medium', 'Strong', 'Premium'];

  function handLabel(hole) {
    const [x, y] = hole.slice().sort((a, b) => rankOf(b) - rankOf(a));
    return x[0] === y[0] ? x[0] + y[0] : x[0] + y[0] + (x[1] === y[1] ? 's' : 'o');
  }

  function tier(hole) {
    const [hi, lo] = hole.map(rankOf).sort((a, b) => b - a);
    const suited = hole[0][1] === hole[1][1];
    if (hi === lo) return hi >= 11 ? 3 : hi >= 7 ? 2 : 1;
    if (hi === 14 && lo === 13) return 3;
    if (hi === 14 && lo >= 11 || hi === 13 && lo === 12) return 2;
    if (suited) {
      if (hi === 14 && lo === 10 || hi === 13 && lo === 11) return 2;
      if (hi === 14) return 1;
      if (hi - lo === 1 && lo >= 4) return 1;
      if (hi - lo === 2 && lo >= 8) return 1;
      if (hi === 13 && lo === 10) return 1;
    } else if (hi === 14 && lo === 10 || hi === 13 && lo >= 10 || hi === 12 && lo === 11) return 1;
    return 0;
  }

  // Deals out the rest of the hand many times and counts how often `hole` wins (a tie counts as a share).
  // With realistic = true, opponents usually hold a hand people would actually have kept.
  function winChance(hole, board, opponents, { trials = 400, realistic = false, rng = Math.random } = {}) {
    const known = new Set([...hole, ...board]);
    const deck = newDeck().filter(c => !known.has(c));
    let total = 0;
    for (let t = 0; t < trials; t++) {
      let left = deck.length;
      const draw = () => { const j = Math.floor(rng() * left--); [deck[j], deck[left]] = [deck[left], deck[j]]; return deck[left]; };
      const theirs = [];
      for (let o = 0; o < opponents; o++) {
        let h = [draw(), draw()];
        for (let k = 0; realistic && k < 3 && tier(h) === 0; k++) { left += 2; h = [draw(), draw()]; }
        theirs.push(h);
      }
      const full = board.slice();
      while (full.length < 5) full.push(draw());
      const mine = evaluate([...hole, ...full]).score;
      let ties = 1, lost = false;
      for (const h of theirs) {
        const sc = evaluate([...h, ...full]).score;
        if (sc > mine) { lost = true; break; }
        if (sc === mine) ties++;
      }
      if (!lost) total += 1 / ties;
    }
    return total / trials;
  }

  // Unseen cards that would complete a straight or better using at least one of your own cards.
  function countOuts(hole, board) {
    if (board.length < 3 || board.length > 4 || evaluate([...hole, ...board]).cat >= 4) return 0;
    const seen = new Set([...hole, ...board]);
    return newDeck().filter(c => {
      if (seen.has(c)) return false;
      const made = evaluate([...hole, ...board, c]);
      if (made.cat !== 4 && made.cat !== 5 && made.cat !== 8) return false;
      return board.length < 4 || evaluate([...board, c]).score < made.score;
    }).length;
  }

  // What a call costs, and what it can actually win (chips beyond your stack don't count).
  function price(s, i) {
    const p = s.players[i], cost = Math.min(Math.max(s.currentBet - p.bet, 0), p.stack);
    const cap = p.total + cost;
    const pot = s.players.reduce((t, q) => t + Math.min(q.total, cap), 0);
    return { cost, pot, need: cost ? cost / (pot + cost) : 0 };
  }

  const pct = x => Math.round(x * 100) + '%';

  function raiseTo(L, target) {
    return Math.max(L.minTo, Math.min(L.maxTo, Math.round(target / 5) * 5));
  }

  function coach(s, i, rng = Math.random) {
    const p = s.players[i], L = legal(s), { cost, pot, need } = price(s, i);
    const say = (type, why, to) => {
      if (type === 'raise' && !L.canRaise) type = L.canCheck ? 'check' : 'call';
      if (type === 'fold' && L.canCheck) type = 'check';
      if (type === 'call' && L.canCheck) type = 'check';
      return { type, why, to: type === 'raise' ? raiseTo(L, to) : undefined, chance, need, cost, pot, outs };
    };
    const opponents = live(s).length - 1;
    const outs = countOuts(p.cards, s.board);
    const chance = winChance(p.cards, s.board, opponents, { realistic: true, rng });

    if (s.street === 'preflop') {
      const t = tier(p.cards), label = TIERS[t].toLowerCase(), bb = s.bb;
      const onButton = i === s.button, inBB = i === s.bbSeat, inSB = i === s.sbSeat;
      const limpers = s.players.filter(q => q !== p && !q.folded && q.id !== s.bbSeat && q.bet === bb).length;
      if (s.currentBet <= bb) {
        const open = (3 + limpers) * bb;
        if (t >= 2) return say('raise', `This is a ${label} starting hand. Raise while you are probably ahead: you build the pot and push out weaker hands.`, open);
        if (inBB) return say('check', 'You already paid the big blind, so seeing the flop is free. Never fold when you can check.');
        if (t === 1 && onButton) return say('raise', 'A medium hand, but you have the dealer button. You act last on every later round, and that advantage makes it worth a raise.', open);
        if (t === 1 && inSB) return say('call', 'A medium hand at a discount: half the big blind is already paid. Look at the flop cheaply.');
        if (t === 1) return say('fold', 'A medium hand, but others act after you on later rounds. Beginners do best to play this one only from the dealer button.');
        return say('fold', 'A weak starting hand. Folding costs nothing extra, and it will be the right move with most hands you are dealt.');
      }
      const big = cost >= p.stack * 0.4 || s.currentBet >= 12 * bb;
      if (t === 3) return big ? say('call', 'One of the best starting hands there is. It is strong enough to continue even for a lot of chips.')
        : say('raise', 'Someone raised, but you hold one of the best starting hands. Raise again while you are likely ahead.', s.currentBet * 3);
      if (t === 2 && cost <= 6 * bb) return say('call', 'A strong hand that can stand up to one normal raise. Call and see the flop.');
      if (t === 2) return say('fold', 'Your hand is good, but a raise this big usually means a very strong hand. Save your chips.');
      if (t === 1 && cost <= 3 * bb && (onButton || inBB)) return say('call', onButton ? 'A medium hand, a fair price, and you act last after the flop. A call is fine.' : 'A medium hand, and your big blind gives you a discount. A call is fine.');
      return say('fold', `Someone raised, which suggests a good hand. Yours is ${label}, so wait for a better spot.`);
    }

    const made = evaluate([...p.cards, ...s.board]);
    const plays = made.cat > (s.board.length === 5 ? evaluate(s.board).cat : boardPairs(s.board));
    const has = `You have ${made.name.charAt(0).toLowerCase() + made.name.slice(1)}`;
    const draw = outs >= 4 ? ` ${outs} of the unseen cards would complete a straight or flush.` : '';
    const fair = 1 / (opponents + 1);
    if (!cost) {
      if (chance > Math.max(0.55, fair + 0.18)) return say('raise', `${has}, likely the best hand now. Bet so that weaker hands pay to stay in.${draw}`, pot * 0.6);
      return say('check', `${has}${plays ? ', but it is not strong enough to bet with confidence' : ', which is not much yet'}. Checking is free, so take the next card.${draw}`);
    }
    // A bet signals strength, so ask for a safety margin above the break-even price.
    const margin = 0.06 + 0.08 * Math.min(1, cost / Math.max(pot - cost, 1));
    if (chance > 0.8 && cost < p.stack) return say('raise', `${has}, and you should win about ${pct(chance)} of the time. Raise to win a bigger pot.`, s.currentBet * 3);
    if (chance > need + margin) return say('call', `Calling pays off if you win more than ${pct(need)} of the time. Your estimate is about ${pct(chance)}, so the price is good.${draw}`);
    return say('fold', `Calling pays off only if you win more than ${pct(need)} of the time. Your estimate is about ${pct(chance)}${chance > need ? ', too close once you consider that a bet usually means a real hand' : ''}.${draw}`);
  }

  // Highest category already on a three- or four-card board (everyone shares it).
  function boardPairs(board) {
    const c = {};
    board.forEach(x => c[x[0]] = (c[x[0]] || 0) + 1);
    const v = Object.values(c).sort((a, b) => b - a);
    return v[0] === 4 ? 7 : v[0] === 3 ? 3 : v[0] === 2 ? (v[1] === 2 ? 2 : 1) : 0;
  }

  // style.loose: how many hands they play. style.bold: how often they bet and raise. Both 0 to 1.
  // Bots only ever look at their own cards and what is public.
  function bot(s, i, style, rng = Math.random) {
    const p = s.players[i], L = legal(s), { cost, pot, need } = price(s, i), bb = s.bb;
    const raise = to => L.canRaise ? { type: 'raise', to: raiseTo(L, to) } : passive();
    const passive = () => ({ type: L.canCheck ? 'check' : 'call' });
    const giveUp = () => ({ type: L.canCheck ? 'check' : 'fold' });
    const r = rng();
    if (s.street === 'preflop') {
      const t = tier(p.cards);
      if (s.currentBet <= bb) {
        if (t >= 2) return r < 0.6 + 0.4 * style.bold ? raise(3 * bb) : passive();
        if (t === 1) return r < style.bold * 0.6 ? raise(3 * bb) : r < 0.3 + style.loose ? passive() : giveUp();
        return r < style.loose * 0.5 ? passive() : giveUp();
      }
      if (t === 3) return s.currentBet < 12 * bb && r < 0.3 + 0.6 * style.bold ? raise(s.currentBet * 3) : passive();
      if (t === 2) return cost <= (6 + 8 * style.loose) * bb ? passive() : giveUp();
      if (t === 1) return cost <= 4 * bb && r < 0.25 + style.loose ? passive() : giveUp();
      return cost <= 3 * bb && r < style.loose * 0.35 ? passive() : giveUp();
    }
    const opponents = live(s).length - 1;
    const chance = winChance(p.cards, s.board, opponents, { trials: 140, rng });
    if (!cost) {
      const good = chance > Math.max(0.55, 1 / (opponents + 1) + 0.18);
      return good && r < 0.5 + 0.5 * style.bold || !good && r < style.bold * 0.18 ? raise(pot * (0.45 + 0.3 * rng())) : passive();
    }
    if (chance > 0.82 && r < 0.2 + 0.6 * style.bold) return raise(s.currentBet * 3);
    return chance > need + 0.13 - 0.14 * style.loose ? passive() : giveUp();
  }

  return { TIERS, handLabel, tier, winChance, countOuts, price, coach, bot, raiseTo, pct };
})();
