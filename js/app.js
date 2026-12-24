// The page: routing, lessons, drills and the practice table.
{
  const $ = (sel, el = document) => el.querySelector(sel);
  const main = $('#main');
  const SYMBOL = { s: '♠\uFE0E', h: '♥\uFE0E', d: '♦\uFE0E', c: '♣\uFE0E' };
  const { pct } = Strategy;
  const pick = a => a[Math.floor(Math.random() * a.length)];

  // ---- Saved progress (stays in this browser) ----
  const KEY = 'first-hand-v1';
  const save = { lessons: {}, drills: {}, play: { hands: 0, decisions: 0, agreed: 0, stacks: null, button: 0 } };
  try {
    const old = JSON.parse(localStorage.getItem(KEY)) || {};
    for (const k in save) Object.assign(save[k], old[k]);
  } catch (e) { /* private mode or damaged data: start fresh */ }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* still playable without saving */ } };

  const card = (c, cls = '') => c
    ? `<span class="card ${'hd'.includes(c[1]) ? 'red' : ''} ${cls}" role="img" aria-label="${Poker.cardName(c)}">${c[0] === 'T' ? '10' : c[0]}<i>${SYMBOL[c[1]]}</i></span>`
    : `<span class="card ${cls || 'back'}" ${cls ? 'aria-hidden="true"' : 'role="img" aria-label="Hidden card"'}></span>`;
  const cards = (list, cls = () => '') => `<div class="cards">${list.map(c => card(c, cls(c))).join('')}</div>`;
  const text = html => html.replace(/\[\[(.+?)\]\]/g, (_, c) => cards(c.split(' ')));

  // ---- Learn ----
  function learn() {
    const next = LESSONS.find(l => !save.lessons[l.id]), done = LESSONS.filter(l => save.lessons[l.id]).length;
    main.innerHTML = `
      <section class="hero"><div class="band"><div>
        <h1>Learn poker from your very first hand</h1>
        <p>Eight short lessons, quick drills, and a practice table with a coach who explains every decision. No experience and no money needed.</p>
        <a class="btn main" href="${next ? '#lesson/' + next.id : '#play'}">${!next ? 'Go to the practice table' : done ? 'Continue: ' + next.title : 'Start the first lesson'}</a>
      </div><div class="fan" aria-hidden="true">${'Th Jh Qh Kh Ah'.split(' ').map((c, i) => card(c).replace('<span', `<span style="--i:${i - 2}"`)).join('')}</div></div></section>
      <section class="band"><h2>Lessons</h2><p class="soft">${done} of ${LESSONS.length} finished. Take them in order if you are new.</p>
      <ol class="path">${LESSONS.map((l, i) => `<li><a href="#lesson/${l.id}"><b class="dot ${save.lessons[l.id] ? 'done' : ''}">${save.lessons[l.id] ? '✓' : i + 1}</b><strong>${l.title}</strong><span class="soft small">${save.lessons[l.id] ? 'Finished' : l.minutes + ' min'}</span></a></li>`).join('')}</ol></section>`;
  }

  // A question with fixed answers. Calls done(isRight) once.
  function ask(box, answers, right, why, done) {
    box.innerHTML = `<div class="answers">${answers.map(a => `<button type="button">${a}</button>`).join('')}</div><div class="verdict" aria-live="polite"></div>`;
    const buttons = [...box.querySelectorAll('button')];
    buttons.forEach((b, i) => b.onclick = () => {
      buttons.forEach(x => x.disabled = true);
      buttons[right].classList.add('yes');
      if (i !== right) b.classList.add('no');
      $('.verdict', box).innerHTML = `<p><b class="${i === right ? 'y' : 'n'}">${i === right ? 'Correct.' : 'Not quite.'}</b> ${why}</p>`;
      done(i === right, $('.verdict', box));
    });
  }

  function lesson(id) {
    const n = LESSONS.findIndex(l => l.id === id), l = LESSONS[n], next = LESSONS[n + 1];
    if (!l) return learn();
    main.innerHTML = `<article class="band"><div class="narrow"><p class="soft">Lesson ${n + 1} of ${LESSONS.length}</p><h1>${l.title}</h1>
      ${text(l.body)}<div class="box" id="widget" ${l.widget ? '' : 'hidden'}></div>${text(l.after || '')}
      <div class="box"><h2>Quick check</h2><p>${l.quiz.q}</p><div id="quiz"></div></div></div></article>`;
    if (l.widget) widgets[l.widget]($('#widget'));
    const quiz = () => ask($('#quiz'), l.quiz.a, l.quiz.right, l.quiz.why, (ok, out) => {
      if (ok) { save.lessons[l.id] = true; store(); }
      out.insertAdjacentHTML('beforeend', ok
        ? `<a class="btn main" href="${next ? '#lesson/' + next.id : '#drills'}">${next ? 'Next: ' + next.title : 'Now try the drills'}</a>`
        : '<button type="button" class="main">Try again</button>');
      const go = out.lastElementChild;
      if (!ok) go.onclick = () => { quiz(); $('#quiz button').focus(); };
      go.focus({ preventScroll: true });
    });
    quiz();
  }

  const rankings = () => RANKINGS.map(([name, c, about]) => `<div class="rank">${cards(c.split(' '))}<p><strong>${name}</strong><br>${about}</p></div>`).join('');

  const widgets = {
    rankings: el => { el.innerHTML = '<h3 style="margin-top:0">Best at the top</h3>' + rankings(); },
    streets(el) {
      let i = 0;
      const board = ['8c', 'Ad', '4s', 'Jh', '2c'];
      el.innerHTML = '<div id="st" aria-live="polite"></div><div class="row"><button type="button" id="st-back">Back</button><button type="button" class="main" id="st-next">Next step</button></div>';
      const draw = () => {
        const s = STREETS[i];
        $('#st').innerHTML = `<h3 style="margin-top:0">${s.name}</h3><div class="duel"><div><span class="soft small">You</span>${cards(['8h', '8d'])}</div><div><span class="soft small">Opponent</span>${cards(s.show ? ['As', 'Kd'] : [null, null])}</div></div>
          <span class="soft small">Shared cards</span>${s.cards ? cards(board.slice(0, s.cards)) : '<p>None yet</p>'}<p>${s.text}</p>`;
        $('#st-back').disabled = i === 0; $('#st-next').disabled = i === STREETS.length - 1;
      };
      $('#st-back').onclick = () => { i--; draw(); };
      $('#st-next').onclick = () => { i++; draw(); };
      draw();
    },
    grid(el) {
      const R = [...Poker.RANKS].reverse();
      const holeAt = (r, c) => r === c ? [R[r] + 's', R[r] + 'h'] : r < c ? [R[r] + 's', R[c] + 's'] : [R[c] + 's', R[r] + 'h'];
      const advice = ['Fold it.', 'Raise from the dealer button. From an early seat, fold.', 'Raise. If someone raised before you, a call is fine.', 'Always raise, even if someone else already has.'];
      el.innerHTML = `<div class="key"><span class="t3">Premium</span><span class="t2">Strong</span><span class="t1">Medium</span><span>Weak</span></div><div class="gridwrap"><div class="grid13">${R.map((_, r) => R.map((_, c) => {
        const h = holeAt(r, c); return `<button type="button" class="t${Strategy.tier(h)}" data-at="${r},${c}" aria-pressed="false">${Strategy.handLabel(h)}</button>`;
      }).join('')).join('')}</div></div><div id="gr" class="row" aria-live="polite"></div>`;
      const choose = b => {
        el.querySelectorAll('[aria-pressed=true]').forEach(x => x.setAttribute('aria-pressed', false));
        b.setAttribute('aria-pressed', true);
        const h = holeAt(...b.dataset.at.split(',').map(Number)), t = Strategy.tier(h);
        $('#gr').innerHTML = `${cards(h)}<p><strong>${Strategy.TIERS[t]}</strong>${h[0][0] === h[1][0] ? ' pair' : h[0][1] === h[1][1] ? ', suited' : ', offsuit'}<br>${advice[t]}</p>`;
      };
      $('.grid13', el).onclick = e => { const b = e.target.closest('button'); if (b) choose(b); };
      choose($('[data-at="0,1"]', el));
    },
    position(el) {
      el.innerHTML = '<div class="row"><button type="button" id="ps-a" aria-pressed="true">Before the flop</button><button type="button" id="ps-b" aria-pressed="false">After the flop</button></div><div class="seats4" id="ps"></div><p id="ps-t"></p>';
      const draw = after => {
        const order = after ? [4, 1, 2, 3] : [2, 3, 4, 1], ord = ['', '1st', '2nd', '3rd', 'Last'];
        $('#ps').innerHTML = ['Dealer (D)', 'Small blind', 'Big blind', 'First seat'].map((n, i) => `<div><span class="big" style="font-size:26px">${ord[order[i]]}</span>${n}</div>`).join('');
        $('#ps-t').textContent = after ? 'From the flop on, the dealer acts last in every round. The blinds must act first, without information.' : 'Before the flop, the blinds have already put chips in, so the seat after them starts.';
        $('#ps-a').setAttribute('aria-pressed', !after); $('#ps-b').setAttribute('aria-pressed', after);
        $('#ps-a').className = after ? '' : 'main'; $('#ps-b').className = after ? 'main' : '';
      };
      $('#ps-a').onclick = () => draw(false); $('#ps-b').onclick = () => draw(true);
      draw(false);
    },
    odds(el) {
      el.innerHTML = `<label for="od-p">Pot before the bet: <b id="od-pv"></b><input type="range" id="od-p" min="20" max="300" step="10" value="100"></label>
        <label for="od-b">Your opponent bets: <b id="od-bv"></b><input type="range" id="od-b" min="10" max="300" step="10" value="50"></label><p aria-live="polite">You need to win at least <span class="big" id="od-n"></span><span id="od-w"></span></p>`;
      const draw = () => {
        const p = +$('#od-p').value, b = +$('#od-b').value;
        $('#od-pv').textContent = p; $('#od-bv').textContent = b;
        $('#od-n').textContent = pct(b / (p + 2 * b));
        $('#od-w').textContent = `Call ${b} ÷ (pot ${p} + their bet ${b} + your call ${b}) = ${b} ÷ ${p + 2 * b}`;
      };
      $('#od-p').oninput = $('#od-b').oninput = draw; draw();
    },
  };

  // ---- Drills ----
  const some = n => Poker.shuffle(Poker.newDeck()).slice(0, n);
  const DRILLS = {
    name: { title: 'Name that hand', about: 'Find the best five cards out of seven.', make() {
      // Aim for a random category so rare hands show up too.
      const want = pick([0, 1, 2, 3, 4, 5, 6, 1, 2, 3, 4, 5, 6, 7]);
      let c, e, tries = 0;
      do { c = some(7); e = Poker.evaluate(c); } while (e.cat !== want && ++tries < 3000);
      const near = Poker.CATEGORIES.map((_, i) => i).filter(i => i !== e.cat).sort((a, b) => Math.abs(a - e.cat) - Math.abs(b - e.cat)).slice(0, 3);
      const opts = [e.cat, ...near].sort((a, b) => a - b);
      return { html: hl => `<span class="soft small">Your cards</span>${cards(c.slice(0, 2), hl)}<span class="soft small">Shared cards</span>${cards(c.slice(2), hl)}<p>What do you have?</p>`,
        best: e.cards, answers: opts.map(i => Poker.CATEGORIES[i]), right: opts.indexOf(e.cat), why: `${e.name}. The five cards that count are outlined.` };
    } },
    winner: { title: 'Who wins?', about: 'Compare two hands on the same board.', make() {
      let c, a, b, tries = 0;
      // Skip most deals where nobody has anything: they teach little.
      do { c = some(9); a = Poker.evaluate([...c.slice(0, 2), ...c.slice(4)]); b = Poker.evaluate([...c.slice(2, 4), ...c.slice(4)]); } while (++tries < 50 && (a.cat + b.cat < 3 || a.cat !== b.cat && Math.random() < 0.4));
      const right = a.score > b.score ? 0 : a.score < b.score ? 1 : 2;
      const kicker = a.cat === b.cat && right !== 2 ? ' Same kind of hand, so the higher cards decide.' : '';
      return { html: hl => `<div class="duel"><div><span class="soft small">You</span>${cards(c.slice(0, 2), hl)}</div><div><span class="soft small">Opponent</span>${cards(c.slice(2, 4), hl)}</div></div><span class="soft small">Shared cards</span>${cards(c.slice(4), hl)}<p>Who wins the pot?</p>`,
        best: (right === 1 ? b : a).cards, answers: ['You', 'Opponent', 'Split pot'], right,
        why: `You: ${a.name}. Opponent: ${b.name}.${right === 2 ? ' The best five cards are equal, so you split.' : kicker + ' The winning five are outlined.'}` };
    } },
    start: { title: 'Play or fold?', about: 'Practise picking good starting hands.', make() {
      const want = pick([0, 0, 1, 1, 2, 3]);
      let h; do h = some(2); while (Strategy.tier(h) !== want);
      const button = Math.random() < 0.5, play = want >= 2 || want === 1 && button;
      return { html: () => `${cards(h)}<p>${button ? 'You have the <strong>dealer button</strong>.' : 'You are <strong>first to act</strong>.'} Nobody has raised.</p>`, answers: ['Raise', 'Fold'], right: play ? 0 : 1,
        why: `${Strategy.handLabel(h)} is a ${Strategy.TIERS[want].toLowerCase()} hand. ${want === 1 ? (button ? 'Acting last after the flop makes it playable.' : 'With players still to act behind you, let it go.') : play ? 'Raise it from any seat.' : 'Fold it from any seat.'}` };
    } },
    odds: { title: 'Call or fold?', about: 'Use outs and pot odds to judge the price.', make() {
      const d = pick([['a flush draw', 9], ['an open-ended straight draw', 8], ['an inside straight draw', 4], ['a flush and open-ended straight draw', 15]]);
      let pot, bet, need; const win = d[1] / 46;
      do { pot = 10 * (4 + Math.floor(Math.random() * 20)); bet = Math.max(10, Math.round(pot * pick([0.1, 0.2, 0.33, 0.5, 0.75, 1]) / 10) * 10); need = bet / (pot + 2 * bet); } while (Math.abs(need - win) < 0.04);
      return { html: () => `<p>One card to come. You have <strong>${d[0]}</strong>, which gives you <strong>${d[1]} outs</strong>.</p><p>The pot was ${pot}. Your opponent bets ${bet} and has no chips left after that.</p><p>Is it worth calling ${bet}?</p>`, answers: ['Call', 'Fold'], right: win > need ? 0 : 1,
        why: `You need ${bet} ÷ ${pot + 2 * bet} = ${pct(need)}. Your chance is ${d[1]} of 46 unseen cards = ${pct(win)} (shortcut: ${d[1]} × 2 = ${d[1] * 2}%). ${win > need ? 'That is enough.' : 'That is not enough.'}` };
    } },
  };

  function drills() {
    main.innerHTML = `<section class="band"><h1>Drills</h1><p>Endless quick questions with explanations. A few minutes a day is plenty.</p><div class="drills">${Object.entries(DRILLS).map(([id, d]) => {
      const s = save.drills[id];
      return `<a href="#drill/${id}"><h2>${d.title}</h2><p>${d.about}</p><span class="soft small">${s ? `${s.right} of ${s.total} correct, best streak ${s.best}` : 'Not tried yet'}</span></a>`;
    }).join('')}</div></section>`;
  }

  function drill(id) {
    const d = DRILLS[id];
    if (!d) return drills();
    let streak = 0;
    const s = save.drills[id] || { right: 0, total: 0, best: 0 };
    main.innerHTML = `<section class="band"><div class="narrow"><p><a href="#drills">All drills</a></p><h1>${d.title}</h1><p class="soft" id="score"></p><div class="box"><div id="q"></div><div id="a"></div></div></div></section>`;
    const score = () => $('#score').textContent = `Streak ${streak}. Best ${s.best}. ${s.total ? `${s.right} of ${s.total} correct overall.` : ''}`;
    const next = focus => {
      const q = d.make();
      $('#q').innerHTML = q.html(() => '');
      ask($('#a'), q.answers, q.right, q.why, (ok, out) => {
        s.total++; streak = ok ? streak + 1 : 0; if (ok) s.right++; s.best = Math.max(s.best, streak);
        save.drills[id] = s; store(); score();
        if (q.best) $('#q').innerHTML = q.html(c => q.best.includes(c) ? 'best' : 'dim');
        out.insertAdjacentHTML('beforeend', '<button type="button" class="main">Next question</button>');
        out.lastElementChild.onclick = () => next(true);
        out.lastElementChild.focus({ preventScroll: true });
      });
      if (focus) $('#a button').focus({ preventScroll: true });
    };
    score(); next();
  }

  // ---- Practice table ----
  const ME = 0, START = 1000, NAMES = ['You', ...BOTS.map(b => b.name)];
  const STREET = { preflop: 'Before the flop', flop: 'Flop', turn: 'Turn', river: 'River' };
  let game = null, timer = 0, log = [], did = [], advice = null, shown = false, feedback = '', shownBoard = 0, rebuy = '';

  function newHand() {
    const p = save.play;
    let stacks = Array.isArray(p.stacks) && p.stacks.length === 4 && p.stacks.every(Number.isInteger) ? p.stacks : Array(4).fill(START);
    const broke = stacks.map((x, i) => x > 0 ? -1 : i).filter(i => i >= 0);
    rebuy = broke.length ? `${broke.map(i => NAMES[i]).join(' and ')} got ${START} new play chips.` : '';
    stacks = stacks.map(x => x || START);
    p.button = (p.button + 1) % 4;
    game = Poker.createHand({ stacks, button: p.button });
    log = []; did = Array(4).fill(''); feedback = ''; advice = null; shown = false; shownBoard = 0;
    did[game.sbSeat] = 'Small blind'; did[game.bbSeat] = 'Big blind';
    note(`${NAMES[game.sbSeat]} and ${NAMES[game.bbSeat]} post the blinds, 5 and 10.`);
  }
  const note = t => log.unshift(t);

  function perform(type, to) {
    const i = game.toAct, L = Poker.legal(game), street = game.street, p = game.players[i];
    const allIn = type === 'raise' ? to === L.maxTo : type === 'call' && L.toCall === p.stack;
    const first = game.currentBet === 0;
    Poker.act(game, type, to);
    const what = { fold: ['fold', 'folds'], check: ['check', 'checks'], call: [`call ${L.toCall}`, `calls ${L.toCall}`], raise: first ? [`bet ${to}`, `bets ${to}`] : [`raise to ${to}`, `raises to ${to}`] }[type][i === ME ? 0 : 1] + (allIn ? ', all in' : '');
    did[i] = what[0].toUpperCase() + what.slice(1);
    note(`${NAMES[i]} ${what}.`);
    if (game.street !== street) {
      note(`${STREET[game.street]}: ${game.board.map(c => (c[0] === 'T' ? '10' : c[0]) + SYMBOL[c[1]]).join(' ')}`);
      if (!game.done) did = did.map((d, k) => game.players[k].folded ? 'Folded' : game.players[k].allIn ? 'All in' : '');
    }
    if (game.done) finished();
  }

  function finished() {
    const p = save.play;
    p.hands++; p.stacks = game.players.map(x => x.stack); store();
    for (const pot of game.result.pots) note(`${pot.winners.map(i => NAMES[i]).join(' and ')} ${pot.winners.length > 1 ? 'split' : pot.winners[0] === ME ? 'win' : 'wins'} ${pot.amount}.`);
  }

  function mine(type, to) {
    if (game.done || game.toAct !== ME) return;
    const a = advice, p = save.play, same = a.type === type;
    p.decisions++; if (same) p.agreed++; store();
    const verb = { fold: 'fold', check: 'check', call: 'call', raise: game.currentBet ? 'raise' : 'bet' };
    feedback = same ? `<p><b class="y">Good, the coach agrees.</b> ${a.why}</p>` : `<p><b class="n">The coach would ${verb[a.type]}.</b> ${a.why}</p>`;
    advice = null; shown = false;
    perform(type, to);
    step(true);
  }

  // Draws the table, then lets the next computer player act after a short pause.
  function step(focus) {
    clearTimeout(timer);
    if (!game.done && game.toAct === ME && !advice) advice = Strategy.coach(game, ME);
    drawTable(focus);
    if (game.done || game.toAct === ME) return;
    timer = setTimeout(() => {
      const i = game.toAct, a = Strategy.bot(game, i, BOTS[i - 1].style);
      perform(a.type, a.to);
      step(!game.done && game.toAct === ME || game.done);
    }, game.players[ME].folded ? 350 : 1000);
  }

  function resultText() {
    const r = game.result, me = game.players[ME], got = r.won[ME] || 0;
    const winners = [...new Set(r.pots.flatMap(p => p.winners))];
    const names = winners.map(i => NAMES[i]).join(' and ');
    if (!r.showdown) return winners[0] === ME ? `Everyone folded. You win ${got}.` : `Everyone else folded, so ${names} wins.`;
    const best = Math.max(...Object.values(r.hands).map(h => h.score));
    const top = Object.keys(r.hands).map(Number).filter(i => r.hands[i].score === best);
    let t = top.length > 1 ? `${top.map(i => NAMES[i]).join(' and ')} tie with: ${r.hands[top[0]].name}.` : `${NAMES[top[0]]} ${top[0] === ME ? 'win' : 'wins'} with: ${r.hands[top[0]].name}.`;
    if (!me.folded && !top.includes(ME)) t += ` You had: ${r.hands[ME].name}.${got ? ` You still win ${got} from a side pot.` : ''}`;
    if (r.pots.length > 1) t += ' There were side pots because someone was all in.';
    return t;
  }

  function drawTable(focus) {
    const g = game, r = g.result, me = g.players[ME];
    let hl = () => '';
    if (r && r.showdown) {
      const best = Object.values(r.hands).reduce((a, b) => b.score > a.score ? b : a);
      hl = c => best.cards.includes(c) ? 'best' : 'dim';
    }
    const tags = i => (i === g.button ? '<span class="tag" title="Dealer button">D</span>' : '');
    const state = i => `${g.toAct === i ? 'turn' : ''} ${g.players[i].folded ? 'out' : ''} ${r && r.won[i] ? 'won' : ''}`;
    const line = i => r && r.won[i] ? `Wins ${r.won[i]}` : g.toAct === i && i !== ME ? 'Thinking' : did[i];
    const board = [0, 1, 2, 3, 4].map(k => g.board[k] ? card(g.board[k], `${hl(g.board[k])} ${k >= shownBoard ? 'new' : ''}`) : card(null, 'slot')).join('');
    shownBoard = g.board.length;
    const have = g.board.length ? Poker.evaluate([...me.cards, ...g.board]).name : `${Strategy.TIERS[Strategy.tier(me.cards)]} starting hand`;
    const status = r ? resultText() : g.toAct === ME ? 'Your turn' : `${NAMES[g.toAct]} is thinking`;
    main.innerHTML = `<h1 class="skip">Practice table</h1><section class="felt"><div class="band">
      <div class="bots">${BOTS.map((b, k) => { const i = k + 1, p = g.players[i]; return `<div class="seat ${state(i)}"><strong>${b.name}</strong>${tags(i)}<div>${p.stack} chips</div>${cards(p.folded || r && r.showdown ? (p.folded ? [null, null] : p.cards) : [null, null], c => c ? hl(c) : '')}<div class="did">${line(i)}</div></div>`; }).join('')}</div>
      <div class="mid"><span class="pot">Pot ${Poker.potSize(g)}</span> <span>· ${r ? 'Hand over' : STREET[g.street]}</span><div class="cards">${board}</div></div>
      <div class="seat me ${state(ME)}">${cards(me.cards, hl)}<div><strong>You</strong>${tags(ME)}<div>${me.stack} chips</div><div class="did">${line(ME)}</div><div>${me.folded ? '' : have}</div></div></div>
    </div></section>
    <section class="band under"><div class="controls"><h2 aria-live="polite">${status}</h2><div id="ctl"></div></div>
      <aside class="coach"><h2>Coach</h2><div id="coach" aria-live="polite"></div>
      <details id="hist"><summary>What happened this hand</summary><ol class="log">${log.map(t => `<li>${t}</li>`).join('')}</ol></details>
      <details id="who"><summary>Who am I playing?</summary>${BOTS.map(b => `<p><strong>${b.name}</strong><br>${b.about}</p>`).join('')}</details></aside></section>`;
    for (const d of main.querySelectorAll('details')) { d.open = !!open[d.id]; d.ontoggle = () => open[d.id] = d.open; }
    drawControls(); drawCoach();
    if (focus) $('#ctl button')?.focus({ preventScroll: true });
  }
  const open = {};

  function drawCoach() {
    const p = save.play, a = advice, el = $('#coach');
    let html = feedback;
    if (a) html += shown
      ? `<p><strong>Coach says: ${a.type === 'raise' ? (game.currentBet ? 'raise to ' : 'bet ') + a.to : a.type}.</strong> ${a.why}</p><p class="small soft">Estimated chance to win if everyone stays in: ${pct(a.chance)}.${a.cost ? ` Needed to call: ${pct(a.need)}.` : ''} This is a rough estimate against typical hands.</p>`
      : '<p>Decide for yourself first, or ask for help.</p><button type="button" id="hint">Ask the coach</button>';
    else if (!html) html = game.done ? '' : '<p>Watch what the others do. A raise usually means a good hand.</p>';
    if (game.done && p.decisions) html += `<p class="small soft">${p.hands} ${p.hands === 1 ? 'hand' : 'hands'} played. You matched the coach on ${p.agreed} of ${p.decisions} decisions (${pct(p.agreed / p.decisions)}).</p>`;
    el.innerHTML = html;
    if ($('#hint')) $('#hint').onclick = () => { shown = true; drawCoach(); $('#ctl button').focus({ preventScroll: true }); };
  }

  function drawControls() {
    const g = game, el = $('#ctl');
    if (g.done) {
      el.innerHTML = '<div class="row"><button type="button" class="main" id="deal">Deal the next hand</button><button type="button" id="reset">Reset all chips</button></div>';
      $('#deal').onclick = () => { newHand(); step(true); };
      $('#reset').onclick = () => { save.play.stacks = null; store(); newHand(); step(true); };
      return;
    }
    if (g.toAct !== ME) { el.innerHTML = `<p class="soft">${rebuy || (g.players[ME].folded ? 'You folded. The hand plays on without you.' : 'Wait for your turn.')}</p>`; return; }
    const L = Poker.legal(g), me = g.players[ME], pot = Poker.potSize(g), first = g.currentBet === 0;
    el.innerHTML = `<div class="row">${L.canCheck ? '<button type="button" id="check">Check</button>' : `<button type="button" id="fold">Fold</button><button type="button" id="call">Call ${L.toCall}${L.toCall === me.stack ? ' (all in)' : ''}</button>`}${L.canRaise ? '<button type="button" id="raise"></button>' : ''}</div>
      ${L.canRaise && L.maxTo > L.minTo ? `<div class="size"><label for="size">${first ? 'Bet size' : 'Raise to'}<input type="range" id="size" min="${L.minTo}" max="${L.maxTo}" step="1"></label><div class="row"><button type="button" data-f="0">Minimum</button><button type="button" data-f=".5">Half pot</button><button type="button" data-f="1">Pot</button><button type="button" data-f="99">All in</button></div></div>` : ''}
      <p class="small soft">${L.canCheck ? 'Nobody has bet this round, or you have already matched it, so staying in is free.' : `It costs ${L.toCall} to stay in. The pot is ${pot}.`} ${rebuy}</p>`;
    let to = L.minTo;
    const size = $('#size'), set = v => {
      v = Math.round(v); to = v >= L.maxTo ? L.maxTo : Math.max(L.minTo, Math.min(L.maxTo, Math.round(v / 5) * 5));
      if (size) { size.value = to; size.setAttribute('aria-valuetext', to + ' chips'); }
      if ($('#raise')) $('#raise').textContent = `${first ? 'Bet' : 'Raise to'} ${to}${to === L.maxTo ? ' (all in)' : ''}`;
    };
    set(g.street === 'preflop' && g.currentBet === g.bb ? 3 * g.bb : g.currentBet + 0.5 * (pot + L.toCall));
    // Dragging keeps the thumb where the finger is; the amount snaps to steps of 5.
    if (size) { size.oninput = () => set(+size.value);
      size.onkeydown = e => { const k = { ArrowRight: 5, ArrowUp: 5, ArrowLeft: -5, ArrowDown: -5 }[e.key]; if (k) { e.preventDefault(); set(to === L.maxTo && k < 0 ? L.maxTo - 5 : to + k); } }; }
    el.querySelectorAll('[data-f]').forEach(b => b.onclick = () => set(+b.dataset.f === 99 ? L.maxTo : +b.dataset.f ? g.currentBet + b.dataset.f * (pot + L.toCall) : L.minTo));
    for (const t of ['fold', 'check', 'call']) if ($('#' + t)) $('#' + t).onclick = () => mine(t);
    if ($('#raise')) $('#raise').onclick = () => mine('raise', to);
  }

  function play() { if (!game) newHand(); step(); }

  // ---- Cheat sheet ----
  function cheat() {
    main.innerHTML = `<section class="band"><h1>Cheat sheet</h1><h2>Hands, best first</h2>${rankings()}</section>
      <section class="band"><h2>Starting hands</h2><div class="box" id="widget"></div></section>
      <section class="band"><h2>Poker words</h2><dl>${GLOSSARY.map(([t, d]) => `<div><dt>${t}</dt><dd>${d}</dd></div>`).join('')}</dl></section>`;
    widgets.grid($('#widget'));
  }

  // ---- Routing ----
  const routes = { learn, lesson, drills, drill, play, cheat }, tab = { lesson: 'learn', drill: 'drills' };
  function route(first) {
    const [name, arg] = location.hash.slice(1).split('/');
    const page = Object.hasOwn(routes, name) ? name : 'learn';
    clearTimeout(timer);
    routes[page](arg);
    for (const a of document.querySelectorAll('nav a')) a.hash === '#' + (tab[page] || page) ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
    if (first !== true) { scrollTo(0, 0); main.focus({ preventScroll: true }); }
  }
  $('#skip').onclick = e => { e.preventDefault(); main.focus(); };
  addEventListener('hashchange', route);
  route(true);
}
