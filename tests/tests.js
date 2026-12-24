// Run with: sh tests/run.sh   (uses the JavaScript engine built into macOS, or Node if installed)
const out = []; let failed = 0;
const ok = (c, name) => { if (!c) { failed++; out.push('FAIL ' + name); } else out.push('ok   ' + name); };
const throws = f => { try { f(); return false; } catch (e) { return true; } };
const h = str => str.split(' ');
const ev = str => Poker.evaluate(h(str));
// run.sh sets PART so the slow sections run side by side; without it everything runs.
const part = typeof PART === 'undefined' ? 'all' : PART;
const runs = name => part === 'all' || part === name;
const shard = Number(part.slice(-1)); // hands0-3 and games0-3 each do a quarter
let seed = part.startsWith('games') ? 1000 * shard + 7 : 7;
const rng = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };

// Every possible five-card hand, against the published counts.
if (part === 'all' || part.startsWith('hands')) {
  const d = Poker.newDeck(), n = Array(9).fill(0);
  for (let a = 0; a < 48; a++) for (let b = a + 1; b < 49; b++) if (part === 'all' || (a + b) % 4 === shard) for (let c = b + 1; c < 50; c++) for (let e = c + 1; e < 51; e++) for (let f = e + 1; f < 52; f++)
    n[Poker.score5([d[a], d[b], d[c], d[e], d[f]]).cat]++;
  if (part !== 'all') out.push('COUNTS ' + n.join(' ')); // run.sh adds the quarters up
  else ok(n.join() === '1302540,1098240,123552,54912,10200,5108,3744,624,40', 'all 2,598,960 hands classified: ' + n.join());
}
if (runs('rules')) {
ok(ev('Ah Kh Qh Jh Th 2c 3d').name === 'Royal flush', 'royal flush');
ok(ev('Ah 2c 3d 4s 5h Kd Kc').name === 'Straight, Five high', 'ace plays low');
ok(ev('Qh Kc Ad 2s 3h 7d 8c').cat === 0, 'no wrap-around straight');
ok(ev('Kh Kc Kd 4s 4h 4c 2d').name === 'Full house, Kings full of Fours', 'two sets make a full house');
ok(ev('Ah Ac Kd Ks Qh Qc Jd').cards.filter(c => c[0] === 'Q').length === 1, 'three pairs keep the best two');
ok(ev('Ah Ac Kd 9s 5h 3c 2d').score > ev('As Ad Qd 9c 5c 3h 2s').score, 'kicker breaks tie');
ok(ev('2h 3c As Ks Qs Js Ts').score === ev('4h 5c As Ks Qs Js Ts').score, 'board plays: split');

var rig = (holes, board, sbSeat) => { // build a deck so the given cards are dealt
  const n = holes.length, order = [];
  for (let r = 0; r < 2; r++) for (let k = 0; k < n; k++) order.push(holes[(sbSeat + k) % n][r]);
  order.push(...board);
  return [...Poker.newDeck().filter(c => !order.includes(c)), ...order.reverse()];
};
{ // side pots: seat 0 short with the best hand, seat 1 second best, seat 2 worst
  const s = Poker.createHand({ stacks: [100, 300, 500], button: 0, deck: rig([h('Ah Ad'), h('Kh Kd'), h('Qh Qd')], h('2c 7s 9d 3c 4s'), 1) });
  ok(s.toAct === 0 && s.sbSeat === 1 && s.bbSeat === 2, 'three-handed order');
  Poker.act(s, 'raise', 100); Poker.act(s, 'raise', 300); Poker.act(s, 'call');
  ok(s.done && s.board.length === 5, 'all-in runs out the board');
  ok(s.players.map(p => p.stack).join() === '300,400,200', 'main and side pot paid: ' + s.players.map(p => p.stack));
}
{ // uncalled part of a bet comes back
  const s = Poker.createHand({ stacks: [1000, 100], button: 0, deck: rig([h('2h 7d'), h('Ah Ad')], h('Kc Qs 9d 3c 4s'), 0) });
  ok(s.sbSeat === 0 && s.toAct === 0, 'heads-up: dealer is small blind and acts first');
  Poker.act(s, 'raise', 1000); Poker.act(s, 'call');
  ok(s.players.map(p => p.stack).join() === '900,200', 'unmatched chips returned');
}
{ // short all-in does not reopen raising
  const s = Poker.createHand({ stacks: [1000, 1000, 130], button: 0 });
  Poker.act(s, 'raise', 100); Poker.act(s, 'call'); Poker.act(s, 'raise', 130);
  ok(s.toAct === 0 && !Poker.legal(s).canRaise && Poker.legal(s).toCall === 30, 'short all-in: call or fold only');
}
{ // big blind option, illegal actions
  const s = Poker.createHand({ stacks: [1000, 1000, 1000], button: 0 });
  ok(throws(() => Poker.act(s, 'check')), 'cannot check facing the blind');
  ok(throws(() => Poker.act(s, 'raise', 15)), 'cannot raise less than the minimum');
  Poker.act(s, 'call'); Poker.act(s, 'call');
  ok(s.toAct === 2 && Poker.legal(s).canCheck && Poker.legal(s).canRaise, 'big blind may raise when limped to');
  Poker.act(s, 'check'); ok(s.street === 'flop' && s.toAct === 1, 'first seat left of dealer opens the flop');
}
{ // folded money stays in the pot, last player wins without showdown
  const s = Poker.createHand({ stacks: [1000, 1000, 1000], button: 0 });
  Poker.act(s, 'raise', 30); Poker.act(s, 'fold'); Poker.act(s, 'fold');
  ok(s.done && !s.result.showdown && s.players[0].stack === 1015, 'everyone folds: raiser wins blinds');
}
{ // odd chip on split
  const pots = Poker.buildPots([{ id: 0, total: 50, folded: false }, { id: 1, total: 50, folded: false }, { id: 2, total: 5, folded: true }]);
  ok(pots.pots.reduce((t, p) => t + p.amount, 0) === 105, 'folded chips counted');
}
ok(Math.abs(Strategy.winChance(h('Ah As'), [], 1, { trials: 6000, rng }) - 0.852) < 0.02, 'aces win ~85% against one random hand');
ok(Strategy.countOuts(h('Ah 9h'), h('2h 7h Kc')) === 9, 'flush draw has 9 outs');
ok(Strategy.countOuts(h('9c 8d'), h('7h 6s Kc')) === 8, 'open-ended straight draw has 8 outs');
ok(Strategy.countOuts(h('9c 8d'), h('7h 5s Kc')) === 4, 'gutshot has 4 outs');
ok([h('As Ad'), h('7c 2d'), h('8s 7s'), h('Ac Qd')].map(Strategy.tier).join() === '3,0,1,2', 'starting hand tiers');
}
if (part === 'all' || part.startsWith('games')) { // full random games: chips never appear or vanish, every action the bots and coach pick is legal
  let stacks = [1000, 1000, 1000, 1000], bad = 0, showdowns = 0, wins = [0, 0, 0, 0];
  const styles = [{ loose: 0.2, bold: 0.4 }, { loose: 0.95, bold: 0.1 }, { loose: 0.6, bold: 0.9 }];
  for (let k = 0; k < (part === 'all' ? 400 : 100); k++) {
    stacks = stacks.map(x => x || 1000);
    const total = stacks.reduce((a, b) => a + b), before = stacks.slice();
    const s = Poker.createHand({ stacks, button: k % 4, deck: Poker.shuffle(Poker.newDeck(), rng) });
    let steps = 0;
    while (!s.done && steps++ < 200) {
      const a = s.toAct === 0 ? Strategy.coach(s, 0, rng) : Strategy.bot(s, s.toAct, styles[s.toAct - 1], rng);
      Poker.act(s, a.type, a.to);
    }
    stacks = s.players.map(p => p.stack);
    stacks.forEach((x, i) => wins[i] += x - before[i]);
    if (!s.done || stacks.reduce((a, b) => a + b) !== total || stacks.some(x => x < 0 || !Number.isInteger(x))) bad++;
    if (s.result.showdown) showdowns++;
  }
  ok(bad === 0, `random full hands conserve chips (${showdowns} showdowns)`);
  out.push(`info net chips when following the coach: ${wins[0]} | bots: ${wins.slice(1)}`);
}
out.push(failed ? failed + ' FAILED' : 'ALL PASSED');
const report = out.join('\n');
if (typeof process !== 'undefined') { console.log(report); process.exitCode = failed ? 1 : 0; }
report;
