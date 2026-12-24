// All teaching text lives here, so lessons can be edited without touching the app.
// In lesson text, [[Ah Kd]] draws those cards. `widget` names an interactive piece in app.js.
const RANKINGS = [
  ['Royal flush', 'Ah Kh Qh Jh Th', 'Ace to Ten, all one suit. The best possible hand.'],
  ['Straight flush', '9s 8s 7s 6s 5s', 'Five in a row, all one suit.'],
  ['Four of a kind', 'Qs Qh Qd Qc 4h', 'All four cards of one rank.'],
  ['Full house', 'Ks Kh Kd 8c 8h', 'Three of one rank plus a pair.'],
  ['Flush', 'Ad Jd 8d 6d 2d', 'Any five cards of one suit.'],
  ['Straight', 'Tc 9h 8s 7d 6c', 'Five in a row, mixed suits. An Ace can be high or low.'],
  ['Three of a kind', '7s 7h 7d Kc 2h', 'Three cards of one rank.'],
  ['Two pair', 'Jh Jc 5s 5d Ah', 'Two different pairs.'],
  ['Pair', 'Ts Th Ac 6d 3h', 'Two cards of one rank.'],
  ['High card', 'Ac Jd 8s 5h 3c', 'Nothing matches. Your highest card counts.'],
];

const LESSONS = [
  {
    id: 'goal', title: 'The goal of the game', minutes: 2,
    body: `
      <p>You will learn <strong>Texas Hold'em</strong>, the most widely played kind of poker. Each round is called a <strong>hand</strong>. Everyone bets chips into a shared pile called the <strong>pot</strong>, and one player usually takes it all.</p>
      <h3>There are two ways to win the pot</h3>
      <ul><li><strong>Have the best cards</strong> when the betting is over and hands are shown. This is the <em>showdown</em>.</li>
      <li><strong>Be the last player left</strong> because everyone else gave up. Then you win without showing anything.</li></ul>
      <p>The second way is why poker is more than luck: a well-timed bet can win with weak cards.</p>
      <h3>What you play with</h3>
      <p>You get two private cards that only you can see:</p>[[Ah Kd]]
      <p>Five shared cards are placed face up on the table, called the <strong>board</strong>:</p>[[As Kc 7h 4d 2s]]
      <p>Your hand is the best <strong>five</strong> cards out of those seven. Here you have two pair, Aces and Kings, with the 7 as the fifth card.</p>`,
    quiz: { q: 'You bet and every other player folds. What happens?', a: ['You win the pot without showing your cards', 'You must show your cards to win', 'The pot carries over to the next hand'], right: 0, why: 'When only one player is left, the hand ends at once and they take the pot.' },
  },
  {
    id: 'rankings', title: 'Which hand beats which', minutes: 4,
    body: `<p>Rarer hands beat more common ones. This is the one thing to memorise, and the drills will help.</p>`,
    widget: 'rankings',
    after: `<h3>Breaking ties</h3>
      <p>If two players have the same kind of hand, higher ranks win: a pair of Kings beats a pair of Nines. If those match too, compare the leftover cards, called <strong>kickers</strong>, from highest down.</p>
      <p>Suits never break ties. If the best five cards are equal in rank, the pot is split.</p>`,
    quiz: { q: 'Which hand wins: a flush or a straight?', a: ['The straight', 'The flush', 'They tie'], right: 1, why: 'A flush (five of one suit) is rarer than a straight (five in a row), so it wins.' },
  },
  {
    id: 'streets', title: 'How a hand unfolds', minutes: 3,
    body: `<p>Before cards are dealt, two players put in small forced bets called the <strong>small blind</strong> and <strong>big blind</strong>. They give everyone something to play for. The seats rotate, so everyone takes a turn paying.</p>
      <p>Then there are up to four rounds of betting. Step through one hand:</p>`,
    widget: 'streets',
    after: `<p>A betting round ends when everyone still in has put in the same amount, or has no chips left.</p>`,
    quiz: { q: 'How many shared cards are on the table after the flop?', a: ['One', 'Three', 'Five'], right: 1, why: 'The flop is three cards at once. The turn adds a fourth and the river a fifth.' },
  },
  {
    id: 'actions', title: 'Your choices on each turn', minutes: 3,
    body: `
      <h3>If nobody has bet yet</h3>
      <ul><li><strong>Check</strong>: pass for free and stay in.</li><li><strong>Bet</strong>: put chips in, so others must pay to continue.</li></ul>
      <h3>If somebody has bet</h3>
      <ul><li><strong>Fold</strong>: give up your cards. You lose only what you already put in.</li><li><strong>Call</strong>: match the bet and stay in.</li><li><strong>Raise</strong>: make the bet bigger. It must go up by at least the size of the last bet or raise.</li></ul>
      <p><strong>All in</strong> means betting every chip you have. You can never be forced out for having too few chips: you can only win, from each opponent, as much as you put in yourself.</p>
      <h3>Two beginner habits to avoid</h3>
      <ul><li>Folding when you could check. Checking is free, so never fold then.</li><li>Calling "just to see". Every call needs a reason, which the pot odds lesson will give you.</li></ul>`,
    quiz: { q: 'Nobody has bet and your cards are terrible. What do you do?', a: ['Fold', 'Check', 'Call'], right: 1, why: 'Checking costs nothing and the next card might help you.' },
  },
  {
    id: 'starting', title: 'Which cards to play', minutes: 4,
    body: `<p>Most starting hands should be folded. Being patient here is the quickest way for a beginner to improve. Good starting cards are <strong>pairs</strong>, <strong>high cards</strong>, and cards that are <strong>suited</strong> (same suit) or <strong>next to each other</strong>.</p>
      <p>Tap any square. Pairs run down the diagonal, suited hands are above it, and unsuited hands below. In poker shorthand, <strong>T</strong> is a Ten, <strong>s</strong> means suited and <strong>o</strong> means offsuit, so ATs is an Ace and a Ten of the same suit.</p>`,
    widget: 'grid',
    after: `<p>This is a simple, cautious chart to begin with. Experienced players adjust it for their seat, the number of players and their opponents.</p>`,
    quiz: { q: 'You are first to act with 9♣ 4♦. What is best?', a: ['Fold', 'Call to see the flop', 'Raise'], right: 0, why: 'The cards are low, unsuited and far apart. They rarely make a hand you can trust.' },
  },
  {
    id: 'position', title: 'Why your seat matters', minutes: 3,
    body: `<p>The <strong>dealer button</strong> (marked D) moves one seat to the left each hand. After the flop, the player on the button acts <strong>last</strong> in every round.</p>
      <p>Acting last means you see what everyone does before you decide. That is worth real chips.</p>`,
    widget: 'position',
    after: `<p><strong>Rule of thumb:</strong> play more hands on the button and fewer when you must act early. In this app, medium hands are a raise from the button and usually a fold from the first seat.</p>`,
    quiz: { q: 'Who acts last after the flop?', a: ['The big blind', 'The player on the dealer button', 'Whoever bet first'], right: 1, why: 'If the button has folded, it is the closest remaining player before the button.' },
  },
  {
    id: 'odds', title: 'Is this call worth it?', minutes: 5,
    body: `<p>To decide on a call, compare two numbers: <strong>how often you need to win</strong> and <strong>how often you will</strong>.</p>
      <h3>1. How often you need to win</h3>
      <p>Divide the price of the call by the pot after you call. This is known as <strong>pot odds</strong>. Try it:</p>`,
    widget: 'odds',
    after: `<h3>2. How often you will win</h3>
      <p>Count your <strong>outs</strong>: unseen cards that would give you a likely winning hand.</p>[[Ah 9h]]<p>with a board of</p>[[Kh 7h 2c]]
      <p>You have four hearts. There are 13 in the deck, so 9 are left: 9 outs to a flush.</p>
      <p><strong>The 2 and 4 shortcut:</strong> multiply your outs by 2 for your chance on the next card, or by 4 on the flop if you will see both remaining cards without paying again. So 9 outs is about 18% for one card and 36% for two. The exact figures are 19% and 35%.</p>
      <p>If your chance is higher than what you need, the call makes money over time, even though you will often lose this one hand.</p>`,
    quiz: { q: 'The pot is 90 including your opponent\'s bet. You must call 30. How often must you win?', a: ['25% of the time', '33% of the time', '50% of the time'], right: 0, why: '30 ÷ (90 + 30) = 25%. Remember to add your own call to the pot.' },
  },
  {
    id: 'habits', title: 'Good habits and staying safe', minutes: 3,
    body: `
      <h3>Four habits that beat most beginners</h3>
      <ul><li><strong>Play few hands, but play them firmly.</strong> If a hand is worth playing first, it is usually worth a raise.</li>
      <li><strong>Bet your good hands.</strong> Hoping someone else will bet for you wins small pots.</li>
      <li><strong>Believe big bets.</strong> Inexperienced players bluff less than you would think.</li>
      <li><strong>Judge the decision, not the result.</strong> Good choices lose often and bad ones sometimes win.</li></ul>
      <h3>At a real table</h3>
      <ul><li>Act only when it is your turn.</li><li>Say your action out loud, and put your chips in with one motion.</li><li>Do not discuss your cards while others are still playing.</li></ul>
      <h3>About money</h3>
      <p>Everything in this app uses play chips, and you do not need money to enjoy poker. If you ever play for real, know your local law and age limit, set an amount you can afford to lose before you start, and stop when it is gone. If it stops being fun or you find yourself chasing losses, take a break and talk to someone. Most countries have a free, confidential gambling helpline.</p>`,
    quiz: { q: 'You made a good call at a good price and lost. What does that mean?', a: ['The call was a mistake', 'It can still have been the right decision', 'You should bet more next time to win it back'], right: 1, why: 'Good odds pay off over many hands, not every time.' },
  },
];

const STREETS = [
  { name: 'Before the flop', cards: 0, text: 'Everyone gets two private cards. Betting starts with the player left of the big blind. To stay in, you must at least match the big blind.' },
  { name: 'The flop', cards: 3, text: 'Three shared cards are dealt at once. You now have a five-card hand. Betting starts with the first active player left of the dealer.' },
  { name: 'The turn', cards: 4, text: 'A fourth shared card, then another round of betting. Bets tend to get larger from here.' },
  { name: 'The river', cards: 5, text: 'The fifth and last shared card, then the final round of betting. No more cards will come.' },
  { name: 'Showdown', cards: 5, text: 'If two or more players remain, they show their cards. You have three Eights, your opponent has a pair of Aces. You win the pot.', show: true },
];

const GLOSSARY = [
  ['All in', 'Betting every chip you have.'], ['Bluff', 'Betting with a weak hand, hoping others fold.'], ['Board', 'The shared cards face up on the table.'],
  ['Button', 'The marker for the dealer seat, which acts last after the flop.'], ['Draw', 'An unfinished hand, such as four cards to a flush.'],
  ['Kicker', 'A leftover card that breaks ties.'], ['Limp', 'Only calling the big blind instead of raising.'], ['Muck', 'To throw your cards away without showing them.'],
  ['Offsuit', 'Two starting cards of different suits.'], ['Outs', 'Unseen cards that would improve your hand to a likely winner.'],
  ['Pot odds', 'The price of a call compared with what you can win.'], ['Side pot', 'A separate pot for players with chips left after someone is all in.'],
  ['Tilt', 'Playing badly because you are upset.'], ['Value bet', 'A bet you hope a weaker hand will call.'],
];

const BOTS = [
  { name: 'Rosa', about: 'Careful. Plays few hands, so respect her bets.', style: { loose: 0.15, bold: 0.45 } },
  { name: 'Milo', about: 'Curious. Calls a lot, so bluffing him rarely works.', style: { loose: 0.95, bold: 0.1 } },
  { name: 'Bea', about: 'Bold. Bets often, sometimes with nothing.', style: { loose: 0.55, bold: 0.9 } },
];
