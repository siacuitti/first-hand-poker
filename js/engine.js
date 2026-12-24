// Rules of No-Limit Texas Hold'em. Pure logic: no page, no timers, no strategy.
// A card is a two-character string: rank then suit, e.g. "Ah", "Td", "2c".
const Poker = (() => {
  const RANKS = '23456789TJQKA';
  const SUITS = 'shdc';
  const SUIT_NAMES = { s: 'spades', h: 'hearts', d: 'diamonds', c: 'clubs' };
  const RANK_NAMES = { 2: 'Two', 3: 'Three', 4: 'Four', 5: 'Five', 6: 'Six', 7: 'Seven', 8: 'Eight', 9: 'Nine', 10: 'Ten', 11: 'Jack', 12: 'Queen', 13: 'King', 14: 'Ace' };
  const CATEGORIES = ['High card', 'Pair', 'Two pair', 'Three of a kind', 'Straight', 'Flush', 'Full house', 'Four of a kind', 'Straight flush'];

  const rankOf = c => RANKS.indexOf(c[0]) + 2;
  const plural = r => RANK_NAMES[r] + (r === 6 ? 'es' : 's');
  const cardName = c => `${RANK_NAMES[rankOf(c)]} of ${SUIT_NAMES[c[1]]}`;
  const newDeck = () => [...SUITS].flatMap(s => [...RANKS].map(r => r + s));

  function shuffle(cards, rng = Math.random) {
    const a = cards.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Scores exactly five cards. A higher score always beats a lower one; equal scores split.
  function score5(cards) {
    const r = cards.map(rankOf).sort((a, b) => b - a);
    const flush = cards.every(c => c[1] === cards[0][1]);
    const count = {};
    for (const x of r) count[x] = (count[x] || 0) + 1;
    // Most repeated ranks first, then highest: this is the order poker compares them in.
    const groups = Object.keys(count).map(Number).sort((a, b) => count[b] - count[a] || b - a);
    let straight = 0;
    if (groups.length === 5) {
      if (r[0] - r[4] === 4) straight = r[0];
      else if (r[0] === 14 && r[1] === 5) straight = 5; // A-2-3-4-5
    }
    const top = count[groups[0]], second = count[groups[1]];
    let cat, order = groups;
    if (straight) { cat = flush ? 8 : 4; order = [straight]; }
    else if (top === 4) cat = 7;
    else if (top === 3 && second === 2) cat = 6;
    else if (flush) cat = 5;
    else if (top === 3) cat = 3;
    else if (top === 2 && second === 2) cat = 2;
    else if (top === 2) cat = 1;
    else cat = 0;
    let score = cat;
    for (let i = 0; i < 5; i++) score = score * 15 + (order[i] || 0);
    return { score, cat, order };
  }

  function describe({ cat, order }) {
    const [a, b] = order;
    switch (cat) {
      case 8: return a === 14 ? 'Royal flush' : `Straight flush, ${RANK_NAMES[a]} high`;
      case 7: return `Four ${plural(a)}`;
      case 6: return `Full house, ${plural(a)} full of ${plural(b)}`;
      case 5: return `Flush, ${RANK_NAMES[a]} high`;
      case 4: return `Straight, ${RANK_NAMES[a]} high`;
      case 3: return `Three ${plural(a)}`;
      case 2: return `Two pair, ${plural(a)} and ${plural(b)}`;
      case 1: return `Pair of ${plural(a)}`;
      default: return `${RANK_NAMES[a]} high`;
    }
  }

  // Best five-card hand from five, six or seven cards.
  function evaluate(cards) {
    let best = null;
    const n = cards.length;
    for (let a = 0; a < n - 4; a++)
      for (let b = a + 1; b < n - 3; b++)
        for (let c = b + 1; c < n - 2; c++)
          for (let d = c + 1; d < n - 1; d++)
            for (let e = d + 1; e < n; e++) {
              const five = [cards[a], cards[b], cards[c], cards[d], cards[e]];
              const s = score5(five);
              if (!best || s.score > best.score) { best = s; best.cards = five; }
            }
    best.name = describe(best);
    return best;
  }

  // ---- Playing a hand ----

  const live = s => s.players.filter(p => !p.folded);
  const potSize = s => s.players.reduce((t, p) => t + p.total, 0);

  function pay(p, amount) {
    const x = Math.min(amount, p.stack);
    p.stack -= x; p.bet += x; p.total += x;
    if (p.stack === 0) p.allIn = true;
    return x;
  }

  function createHand({ stacks, button, sb = 5, bb = 10, deck = shuffle(newDeck()) }) {
    const n = stacks.length;
    const s = {
      players: stacks.map((stack, i) => ({ id: i, stack, bet: 0, total: 0, folded: false, allIn: false, acted: false, cards: [] })),
      button, sb, bb, deck: deck.slice(), board: [], street: 'preflop',
      currentBet: bb, minRaise: bb, toAct: -1, done: false, result: null,
    };
    // With two players the dealer posts the small blind.
    s.sbSeat = n === 2 ? button : (button + 1) % n;
    s.bbSeat = (s.sbSeat + 1) % n;
    for (let round = 0; round < 2; round++)
      for (let k = 0; k < n; k++) s.players[(s.sbSeat + k) % n].cards.push(s.deck.pop());
    pay(s.players[s.sbSeat], sb);
    pay(s.players[s.bbSeat], bb);
    advance(s, s.bbSeat);
    return s;
  }

  const owesAction = (s, p) => !p.folded && !p.allIn && (!p.acted || p.bet < s.currentBet);

  function advance(s, from) {
    const n = s.players.length;
    if (live(s).length === 1) return finish(s);
    // Nobody left to bet against: skip the betting once every bet is matched.
    const able = live(s).filter(p => !p.allIn);
    const settled = able.every(p => p.bet >= s.currentBet || p.bet >= Math.max(...live(s).map(q => q.bet)));
    if (!(able.length <= 1 && settled)) {
      for (let k = 1; k <= n; k++) {
        const i = (from + k) % n;
        if (owesAction(s, s.players[i])) { s.toAct = i; return; }
      }
    }
    nextStreet(s);
  }

  function nextStreet(s) {
    if (s.street === 'river') return finish(s);
    const draw = s.street === 'preflop' ? 3 : 1;
    s.street = { preflop: 'flop', flop: 'turn', turn: 'river' }[s.street];
    for (let i = 0; i < draw; i++) s.board.push(s.deck.pop());
    for (const p of s.players) { p.bet = 0; p.acted = false; }
    s.currentBet = 0; s.minRaise = s.bb;
    advance(s, s.button);
  }

  function legal(s) {
    const p = s.players[s.toAct];
    const toCall = Math.min(Math.max(s.currentBet - p.bet, 0), p.stack);
    const maxTo = p.bet + p.stack;
    const rivals = live(s).some(q => q !== p && !q.allIn);
    // A short all-in does not reopen raising for someone who has already acted.
    const reopened = !p.acted || s.currentBet - p.bet >= s.minRaise;
    return {
      canCheck: toCall === 0, toCall,
      canRaise: rivals && reopened && maxTo > s.currentBet,
      minTo: Math.min(s.currentBet + s.minRaise, maxTo), maxTo,
    };
  }

  // type: 'fold' | 'check' | 'call' | 'raise'. For a raise (or first bet), `to` is the total bet this round.
  function act(s, type, to) {
    if (s.done) throw new Error('The hand is over');
    const p = s.players[s.toAct], L = legal(s);
    if (type === 'fold') p.folded = true;
    else if (type === 'check') { if (!L.canCheck) throw new Error('Cannot check facing a bet'); }
    else if (type === 'call') { if (L.canCheck) throw new Error('Nothing to call'); pay(p, L.toCall); }
    else if (type === 'raise') {
      if (!L.canRaise || !Number.isInteger(to) || to < L.minTo || to > L.maxTo) throw new Error('Illegal raise to ' + to);
      const by = to - s.currentBet;
      pay(p, to - p.bet);
      s.currentBet = to;
      if (by >= s.minRaise) s.minRaise = by;
    } else throw new Error('Unknown action ' + type);
    p.acted = true;
    advance(s, s.toAct);
    return s;
  }

  // Splits the money into main and side pots, returning any part of a bet nobody matched.
  function buildPots(players) {
    const levels = [...new Set(players.filter(p => !p.folded).map(p => p.total))].sort((a, b) => a - b);
    const pots = [];
    let prev = 0, refund = null;
    for (const lv of levels) {
      const parts = players.map(p => Math.max(0, Math.min(p.total, lv) - prev));
      const amount = parts.reduce((a, b) => a + b, 0);
      const eligible = players.filter(p => !p.folded && p.total >= lv).map(p => p.id);
      if (parts.filter(x => x > 0).length === 1) { if (amount) refund = { id: eligible[0], amount }; }
      else if (amount) pots.push({ amount, eligible });
      prev = lv;
    }
    return { pots, refund };
  }

  function finish(s) {
    s.done = true; s.toAct = -1;
    const n = s.players.length, alive = live(s), showdown = alive.length > 1;
    const hands = {};
    if (showdown) for (const p of alive) hands[p.id] = evaluate([...p.cards, ...s.board]);
    const { pots, refund } = buildPots(s.players);
    const won = {};
    if (refund) s.players[refund.id].stack += refund.amount;
    for (const pot of pots) {
      const top = showdown ? Math.max(...pot.eligible.map(i => hands[i].score)) : 0;
      pot.winners = pot.eligible.filter(i => !showdown || hands[i].score === top)
        .sort((a, b) => (a - s.button - 1 + n) % n - (b - s.button - 1 + n) % n);
      const share = Math.floor(pot.amount / pot.winners.length);
      let odd = pot.amount - share * pot.winners.length; // odd chips go left of the dealer
      for (const i of pot.winners) {
        const x = share + (odd-- > 0 ? 1 : 0);
        won[i] = (won[i] || 0) + x; s.players[i].stack += x;
      }
    }
    s.result = { showdown, hands, pots, refund, won };
  }

  return { RANKS, SUITS, RANK_NAMES, CATEGORIES, rankOf, cardName, newDeck, shuffle, score5, evaluate, createHand, legal, act, potSize, live, buildPots };
})();
