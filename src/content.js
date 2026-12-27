/* {AS} = inline card, [[AS AS KS]] = row of cards, sj/bj = jokers. Examples use hearts as trump at level 2. */
const TIPS = {
  follow: [
    'Forced plays are free information',
    'When you have no choice, spend the time watching what others play. Every card tells you what someone has run out of.'
  ],
  duck: [
    'Lose cheaply',
    'When you have nothing useful to add to a trick, play cards worth no points and of no later use. Keep pairs together: a loose low card costs less than half of a pair.'
  ],
  feed: [
    'Feed your teammates',
    "When your side is winning and the trick is fairly safe, add 10s, Kings and 5s. Most of a side's points arrive this way, not from winning with those cards."
  ],
  hold: [
    'Keep points until the trick is safe',
    'A teammate winning now may not be winning at the end. If opponents still have to play and could beat it, hold your 10s and Kings for a trick that is settled.'
  ],
  cheapwin: [
    'Win with the cheapest card that holds',
    'Acting last, beat the table by as little as you can. With opponents still to play, spend a bit more so the win sticks.'
  ],
  ruff: [
    'Trump tricks worth taking',
    'Trumping costs a trump and wins the lead. Do it when the trick has points, usually 10 or more. For an empty trick, throw a useless side card instead, unless you want the lead.'
  ],
  boss: [
    'Play side winners early',
    'An Ace is safest while everyone still holds that suit. With 35 cards each, the first time a suit is led an Ace is almost never trumped. By the third time it happens about one time in five.'
  ],
  shape: [
    'Big shapes collect points',
    "A pair draws 12 cards and a two-pair tractor draws 24. Opponents who can't match the shape must still give up cards, and often points."
  ],
  drawtrump: [
    'Draw trumps when you have more',
    "If your side is long in trumps, play your safe side Aces first. Then leading trump pairs and tractors removes the attackers' ability to trump your winners. Attackers rarely want to lead trumps."
  ],
  callfriend: [
    'Call strong cards you are missing',
    "Call Aces you don't hold. If you play a card you called before anyone else does, you become your own friend and lose a teammate. Then play your winners as usual: friends show up when their suit is led."
  ],
  hidden: [
    'Treat unknown players with care',
    'Until a friend is revealed, count your evidence: who gives points to the declarer, who holds back, who overtakes. Commit points only when you are fairly sure.'
  ],
  void: [
    'Empty a suit',
    'Getting rid of your last cards in a short suit lets you trump it. The kitty is the easiest time to do this, and discards are the next best.'
  ],
  exit: [
    'Give up the lead on purpose',
    'With no safe winner, lead a low card without points. It costs little, and it lets opponents break open new suits for you.'
  ],
  throw: [
    'Throw when every part is safe',
    'Leading several unbeatable cards of a suit together leaves less time for others to run out and trump. If any part can be beaten, you are forced to lead only that weak part.'
  ],
  lasttrick: [
    'Plan for the last trick',
    "The kitty's points multiply with the size of the last winning shape. Hold back a strong trump pair if the kitty has points in it. Most of the time it has none, so check before you save for it."
  ]
};
/* Lessons read the house rules, so their numbers always match the game. R: target, band, kittyMult, throwPen, shorter
   A question is either a choice (o, a) or a task: tap cards in hand until they pass the check. */
const kitTimes = R => (R.kittyMult === 'flat' ? 'count double' : 'are multiplied by two for every card in the winning shape');
const LESSONS = [
  {
    group: 'The rules',
    id: 'goal',
    tip: 'follow',
    name: 'What you are trying to do',
    body: R =>
      `<p>Six players use four decks, which is 216 cards. You get 35 cards each. The last 6 are the <b>kitty</b>. Everyone sees them, then the declarer takes them and secretly puts six cards away.</p><p>Each turn of play is called a <b>trick</b>. One player <b>leads</b> by putting down a card. Going around the table, everyone else adds one. The best card wins the trick and any points in it, and the winner leads next.</p><p>You must <b>follow</b>, which means play the same suit as the leader if you have it. A card's <b>rank</b> is its number or letter, and higher ranks beat lower ones: Ace, King, Queen, Jack, 10, down to 2.</p><p>One player is the <b>declarer</b>. They call two cards to gain up to two <b>friends</b>. Everyone else is an <b>attacker</b>.</p><p>Only three ranks are worth points:</p>[[5S 10S KS]]<p>A 5 is worth 5. A 10 or King is worth 10. All four decks hold 400 points.</p><p>The attackers need <b>${R.target} points</b> to win the round. The declarer's side only has to keep them under that, so it doesn't need to collect points itself.</p>`,
    quiz: R => [
      {
        q: 'How many points are in {KS} {10H} {5D} {AC}?',
        o: ['25', '35', '20'],
        a: 0,
        w: 'King 10, ten 10, five 5. An Ace is strong but worth nothing.'
      },
      { q: 'Tap every card worth points.', hand: 'AS KS QS 10S 9S 5S 3S', want: 'KS 10S 5S', w: 'Kings, 10s and 5s are the only cards with points.' },
      {
        q: `The attackers finish with ${R.target - 5} points. Who wins?`,
        o: ['The attackers', "The declarer's side"],
        a: 1,
        w: `The attackers need ${R.target}, and they are 5 short.`
      }
    ]
  },
  {
    id: 'trump',
    tip: 'drawtrump',
    name: 'Which cards are trumps',
    body: () =>
      `<p><b>Trumps</b> beat every other suit. The other three suits are called <b>side suits</b>. At level 2 with hearts as trump, this is the trump order from strongest to weakest:</p>[[bj sj 2H 2S AH KH QH JH 10H]]<p>and so on down to {3H}.</p><ul><li>Big jokers, then small jokers</li><li>The level card in the trump suit, here {2H}</li><li>The other level cards: {2S} {2D} {2C}. These tie with each other, and the first one played wins.</li><li>The rest of the trump suit, from Ace down</li></ul><p>That makes 72 trumps out of 216 cards, so an average hand holds about 12.</p><p>The <b>level</b> changes between rounds. If the declarer is on level 7, all the 7s become trumps and the 2s go back to being ordinary low cards.</p>`,
    quiz: () => [
      {
        q: 'Hearts are trump at level 2. Tap all the trumps.',
        hand: 'bj 2C AS AH KD 9H 3S',
        want: 'bj 2C AH 9H',
        w: 'Jokers, every 2 and every heart. The Ace of spades is strong, but it is a side card.'
      },
      {
        q: 'Hearts are trump at level 2. Which is stronger?',
        o: ['{2C}', '{AH}'],
        a: 0,
        w: 'Every 2 is a high trump at level 2, whatever its suit.'
      },
      {
        q: 'Spades are trump at level 7. What is {2S}?',
        o: ['A high trump', 'The lowest trump', 'Not a trump'],
        a: 1,
        w: 'It belongs to the trump suit but is its lowest card. The 7s are the level cards now.'
      }
    ]
  },
  {
    id: 'notrump',
    tip: 'boss',
    name: 'Rounds with no trump suit',
    body: () =>
      `<p>Sometimes the winning bid is a pair of jokers. Then there is <b>no trump suit</b>. Only the jokers and the level cards are trumps:</p>[[bj sj 2S 2H 2D 2C]]<p>That is 24 cards instead of 72, so you hold about <b>4 trumps</b>, not 12.</p><ul><li><b>Aces win far more often</b>, because few players can trump them.</li><li><b>Long side suits are strong.</b> Once the high cards are gone, your small ones can win too.</li><li><b>Pairs and tractors matter more.</b> Few players will have a trump pair to beat them.</li><li>Your last few trumps are precious. Save them for tricks full of points.</li></ul><p>All four suits are side suits, so you can be led any of them and must follow.</p>`,
    quiz: () => [
      {
        q: 'There is no trump suit at level 2. Tap all the trumps.',
        hand: 'sj AS 2D KH 2S AD 5C',
        want: 'sj 2D 2S',
        w: 'Only jokers and level cards. Aces are side cards here.'
      },
      {
        q: 'There is no trump suit. About how many trumps does each player hold?',
        o: ['About 4', 'About 12'],
        a: 0,
        w: '8 jokers and 16 level cards make 24, shared between six players and the kitty.'
      }
    ]
  },
  {
    id: 'shapes',
    tip: 'shape',
    name: 'Pairs, triples and tractors',
    body: () =>
      `<p>You can lead more than one card if they form a shape. Cards must be <b>identical</b>, so {8S}{8S} is a pair but {8S}{8C} isn't.</p><div class="shp"><b>Pair</b>[[8S 8S]]</div><div class="shp"><b>Triple</b>[[8S 8S 8S]]</div><div class="shp"><b>Tractor</b>[[7S 7S 8S 8S]]</div><p>Four of a kind works too. A tractor is neighbouring pairs in one suit. Neighbouring triples or fours count as well, and so do longer runs.</p><p>The level rank drops out of the order. At level 7, {6S}{6S}{8S}{8S} is a tractor. In trumps, {AH}{AH}{2S}{2S} is one at level 2, because the off-suit 2s sit just above the trump Ace. So are {2S}{2S}{2H}{2H} and a pair of each joker.</p><p>Shapes are powerful because everyone must play as many cards as you did.</p>`,
    quiz: () => [
      {
        q: 'Hearts are trump at level 2. Build a tractor.',
        hand: '9C 9C JC JC QD QD KD KD AS AS',
        check: 'tractor',
        w: "Queens and Kings of diamonds are neighbours. 9 and J aren't."
      },
      {
        q: 'Level 2, hearts trump. Which is a tractor?',
        o: ['{9C}{9C}{JC}{JC}', '{QD}{QD}{KD}{KD}', '{2S}{2S}{2C}{2C}'],
        a: 1,
        w: "9 and J aren't neighbours. The two off-suit 2s have equal rank, so neither sits above the other."
      },
      {
        q: 'You lead a two-pair tractor. How many cards go into the trick in total?',
        o: ['4', '12', '24'],
        a: 2,
        w: 'Four from each of six players. That is why tractors collect so many points.'
      }
    ]
  },
  {
    id: 'follow',
    tip: 'duck',
    name: 'Following the lead',
    body: R =>
      `<p>You must play the same number of cards as the leader, from the same suit if you can. You must also copy the shape as closely as possible.</p><p>If a pair is led in spades:</p><ul><li>You hold a spade pair: you must play one, even from a triple.</li><li>You have no spade pair: play any two spades.</li><li>You hold only one spade: play it, plus any other card.</li><li>You have no spades: play anything.</li></ul><p>If a triple is led and you have no triple, you must play a pair and another card, if you have a pair.</p><p>If a tractor is led and you have none, you must play as many pairs as the tractor had.${R.shorter === 'no' ? '' : ' If a long tractor is led, such as three pairs in a row, you must play a shorter tractor if you hold one.'}</p><p>You never have to win. You only have to match the suit and shape.</p>`,
    quiz: () => [
      {
        q: '{9C}{9C} is led. Tap a legal reply.',
        lead: '9C 9C',
        hand: '4C 4C KC JC 7D 7D',
        check: 'legal',
        w: 'You hold a club pair, so you must play it.'
      },
      {
        q: '{8D}{8D}{8D} is led. Tap a legal reply.',
        lead: '8D 8D 8D',
        hand: '6D 6D 9D QD KS',
        check: 'legal',
        w: 'With no triple, your pair must be included, with one more diamond.'
      },
      {
        q: 'Clubs are led as a pair, and you have one club. What must you play?',
        o: ['Any two cards', 'The club and any other card', 'A pair from another suit'],
        a: 1,
        w: 'You follow as far as you can, then add whatever you like.'
      }
    ]
  },
  {
    id: 'win',
    tip: 'ruff',
    name: 'Winning a trick',
    body: () =>
      `<p>The highest matching shape in the led suit wins, unless somebody trumps it. For exact ties, the first one played wins.</p><p>You may trump only when you have <b>none</b> of the led suit. Your trumps must copy the shape. Against a pair of Aces, one big joker and one other trump lose. A pair of 3s in trumps wins.</p>[[AS AS]]<p>is beaten by</p>[[3H 3H]]<p>Trumping is worth it when the trick holds points, or when you badly want the lead. If it's empty and you don't, throw away a useless side card and save the trump.</p>`,
    quiz: () => [
      {
        q: 'Hearts are trump. {KS}{KS} is led and you have no spades. Tap cards that win.',
        lead: 'KS KS',
        hand: 'bj AH 4H 4H 9C 9C',
        check: 'beats',
        w: "Only a trump pair can beat a pair. A joker with an odd trump doesn't match the shape."
      },
      {
        q: 'The trick has 0 points and an opponent is winning. You have none of the suit, and nothing good to lead. What is usually best?',
        o: ['Trump it with a low trump', 'Throw a low side card'],
        a: 1,
        w: 'Save trumps for tricks with points. If you did have a strong lead waiting, trumping could be right.'
      }
    ]
  },
  {
    id: 'bid',
    tip: 'drawtrump',
    name: 'Bidding for trump',
    body: () =>
      `<p>Players bid while the cards are being dealt. The bid decides the trump suit, and in the first round the winner also becomes the declarer.</p><ul><li><b>Bid with a level card.</b> Showing {2H} at level 2 says "make hearts trump".</li><li><b>Outbid with more copies.</b> Two {2S} beat one {2H}. Three beat two.</li><li><b>A pair of jokers</b> bids for no trump suit. It beats a pair of level cards and loses to three.</li></ul><p><b>When to bid:</b> count the trumps you would have. With a trump suit the average is 12 in a full hand, or one card in three as you are dealt. More than that is worth a bid. You don't need a huge hand, because the declarer gets the kitty and two friends.</p><p>With no trump suit the average is about 4 jokers and level cards. Six or more is good, especially with some Aces.</p><p>In later rounds the declarer is already decided, so a bid only chooses the trump suit.</p>`,
    quiz: () => [
      {
        q: 'You are at level 2. Tap a card you could bid hearts with.',
        hand: 'AH 2H KS 2C sj',
        want: '2H',
        w: 'Only a level card can bid, and its suit becomes trump.'
      },
      {
        q: 'Ann has bid one {2C}. What beats it?',
        o: ['One {2S}', 'Two {2S}', 'One big joker'],
        a: 1,
        w: "You need more copies. Suits don't outrank each other, and one joker can't bid."
      },
      {
        q: 'All 35 cards are dealt. You hold 14 trumps with spades, and nobody has bid. What now?',
        o: ['Bid spades', "Pass, because 14 isn't many"],
        a: 0,
        w: '12 is average, so 14 is good. As declarer you also get the kitty and two friends.'
      }
    ]
  },
  {
    group: 'Playing well',
    id: 'points',
    tip: 'feed',
    name: 'When to give points away',
    body: () =>
      `<p>Most strong play comes down to one question on every trick: <b>who will win this, and are they with me?</b></p><ul><li><b>A teammate is winning and it looks safe:</b> add your 10s, Kings and 5s.</li><li><b>An opponent is winning:</b> play cards with no points.</li><li><b>A teammate is winning, but opponents play after you:</b> weigh the risk. Late in a suit, someone may trump.</li><li><b>You don't know:</b> keep your points until you do.</li></ul><p>Your place in the turn order matters. The sixth player knows the result. The second player is guessing.</p>`,
    quiz: () => [
      {
        q: 'Your friend leads {AC} early in the round. You play second. Tap the best reply.',
        lead: 'AC',
        hand: '10C 4C 7D KS',
        want: '10C',
        w: 'The first round of a suit is rarely trumped with 35 cards each, so the 10 is fairly safe.'
      },
      {
        q: 'An unknown player is winning a trick and you are an attacker. What do you add?',
        o: ['A King, in case they are with you', 'A low card'],
        a: 1,
        w: 'Wait for evidence. Handing 10 points to a hidden friend of the declarer hurts.'
      }
    ]
  },
  {
    id: 'aces',
    tip: 'boss',
    name: 'When an Ace is safe',
    body: () =>
      `<p>An Ace of a side suit loses only when somebody trumps it. That depends on how often the suit has been led. Over thousands of simulated rounds, the top card was trumped:</p><table class="plain small"><tr><th>Suit led for the</th><th>Trumped</th></tr><tr><td>First time</td><td>1 in 100</td></tr><tr><td>Second time</td><td>4 in 100</td></tr><tr><td>Third time</td><td>18 in 100</td></tr><tr><td>Fourth time or later</td><td>46 in 100</td></tr></table><p>So <b>play your side Aces early</b>, even when you also have long trumps. Lead the trumps afterwards.</p><p>Pairs of Aces are better still, and it is worth leading them before single Aces.</p>`,
    quiz: () => [
      {
        q: 'You have the lead on the first trick, with {AC}, {AC} and lots of trumps. What first?',
        o: ['The pair of Aces', 'A low trump'],
        a: 0,
        w: 'Nobody has run out of clubs yet. Your trumps will still be strong later.'
      },
      {
        q: 'Diamonds have been led three times. How safe is {AD} now?',
        o: ['Almost certain to win', 'Close to a coin toss'],
        a: 1,
        w: 'By the fourth time, the top card was trumped nearly half the time.'
      }
    ]
  },
  {
    id: 'throw',
    tip: 'throw',
    name: 'Throwing several cards',
    body: R =>
      `<p>You can lead several separate winners in one suit together. This is a throw.</p>[[AS AS KS]]<p>It works only if nobody can beat <b>any part</b> of it. Here, nobody may hold a pair above Aces or a single above the King. The other two {AS} are somewhere, and if anyone holds even one of them, the King is beaten and the throw fails.</p><p>When a throw fails, you lead only the part that was beaten. ${R.throwPen === 'card' ? 'You also lose 10 points for every card you take back.' : R.throwPen === 'flat' ? 'You also lose 10 points.' : 'There is no other penalty, but everyone has seen your cards. Some families also charge 10 points for each card taken back, which you can switch on in House rules.'}</p><p>Throws are strongest later, once you have counted the high cards. To trump a throw, a player must copy every part of its shape in trumps.</p><p>On the last trick, only the throw's biggest part counts towards the kitty bonus.</p>`,
    quiz: () => [
      {
        q: 'All four {AC} and three {KC} have been played. You hold {KC}{QC}{QC}. Two {QC} are still out. Can you safely throw all three?',
        o: ['Yes', 'No'],
        a: 0,
        w: 'Your King is the highest single left. The other Queens can tie your pair but not beat it, and ties go to the first played.'
      },
      {
        q: 'You throw {AS}{AS}{KS}, and Dee holds one {AS}. What happens?',
        o: ['The King is led alone', 'The pair of Aces is led alone', 'The throw stands'],
        a: 0,
        w: 'The King is the part that can be beaten, so only the King is led.'
      }
    ]
  },
  {
    id: 'count',
    tip: 'boss',
    name: 'Keeping track of the cards',
    body: R =>
      `<p>Nobody remembers all 216 cards. Good players follow a few things, and add one at a time. Start with the first until it feels easy, then add the next.</p><ol><li><b>Who has run out of what.</b> When somebody doesn't follow, say it to yourself: "Ann, no spades." It is the most useful fact at the table, because Ann can now trump spades if they have trumps left.</li><li><b>Aces in each side suit.</b> Count down from four. Take off the ones you hold, then one for each that appears. At zero, your King is the highest.</li><li><b>Attackers' points.</b> Keep one running total and update it after every trick. Near ${R.target}, every 10 counts.</li><li><b>Jokers.</b> There are four big and four small.</li><li><b>Trumps.</b> With a trump suit there are 72, about 12 for each player. Count the rounds of trumps instead of the cards.</li></ol><p>Use the end of each trick. Before the cards are cleared, ask yourself: who didn't follow, did an Ace or joker go, and how many points was that?</p><p><b>To practise here:</b> play the Keep track drill first. Then lower <b>Table help</b>, which you can do before each round.</p>`,
    quiz: () => [
      {
        q: 'You hold two {AS} and one has been played. How many can other players still hold?',
        o: ['1', '2'],
        a: 0,
        w: 'Four copies in total: 4 − 2 − 1 = 1.'
      },
      {
        q: 'A spade is led and Ann plays a club. What do you say to yourself?',
        o: ['"Ann, no spades"', '"Ann, one club"'],
        a: 0,
        w: 'Ann must follow if possible, so Ann has no spades left.'
      }
    ]
  },
  {
    id: 'end',
    tip: 'lasttrick',
    name: 'The last trick',
    body: R =>
      `<p>If an attacker wins the last trick, the attackers get the points in the kitty, and they ${kitTimes(R)}.</p>${R.kittyMult === 'flat' ? '' : '<ul><li>A single: × 2</li><li>A pair: × 4</li><li>A triple: × 6</li><li>A two-pair tractor or four of a kind: × 8</li></ul><p>For a throw, count only its biggest part.</p>'}<p><b>Usually this doesn't matter.</b> About three times in four the declarer buried no points at all, and then the last trick is just a normal trick. Only the declarer knows for sure.</p><p>When there are points down there, plan from about eight cards left. The declarer wants to keep a top trump pair. Attackers want to save their own strongest shape and make the declarer spend trumps early.</p>`,
    quiz: R => [
      {
        q: 'You are declarer and buried 20 points. It is your lead with two shapes left. Tap what to lead first.',
        hand: 'bj bj 5S 5S',
        want: '5S 5S',
        w: `Keep the jokers for the last trick. An attacker winning it with a pair would gain ${R.kittyMult === 'flat' ? 40 : 80} from the kitty, which is far more than this trick is worth.`
      }
    ]
  },
  {
    group: 'Declarer and friends',
    id: 'bury',
    tip: 'void',
    name: 'Burying the kitty',
    body: R =>
      `<p>As declarer you pick up the six kitty cards, then bury any six. This is your best chance to shape your hand.</p><ol><li><b>Empty a short suit.</b> If a side suit is short and has no Ace, bury all of it. You can then trump that suit.</li><li><b>Avoid burying points.</b> If attackers win the last trick, buried points ${kitTimes(R)}.</li><li><b>Keep trumps, Aces, pairs and tractors.</b></li></ol><p>Sometimes burying a 10 is right, if it empties a suit and you have a strong finish.</p>`,
    quiz: R => [
      {
        q: 'The kitty holds 20 points and attackers win the last trick with a pair. How many bonus points do they get?',
        o: ['40', '80', '20'],
        a: R.kittyMult === 'flat' ? 0 : 1,
        w: R.kittyMult === 'flat' ? 'Your house rule doubles the kitty: 20 × 2 = 40.' : 'Two for each card in the winning shape: 20 × 4 = 80.'
      },
      {
        q: 'Hearts are trump. Bury six cards.',
        hand: 'AS AS KS 3D 4D 6D 8D 9D JD 7C 7C 5H',
        want: '3D 4D 6D 8D 9D JD',
        w: 'Burying every diamond empties the suit, so you can trump it. You keep your Aces, your pair and your trump, and bury no points.'
      }
    ]
  },
  {
    id: 'call',
    tip: 'callfriend',
    name: 'Calling two friends',
    body: () =>
      `<p>After burying, the declarer names <b>two cards</b>. The first player to play one of those cards becomes a friend. Any of the four copies counts, <b>including yours</b>. If you play your own called card first, you become your own friend and that spot is wasted.</p>[[AS AD]]<p>Good calls have three things in common:</p><ul><li><b>You don't hold them.</b> This matters most. If you have no {AS}, someone else is sure to play it first. If you do hold one, it is stuck in your hand until another player shows theirs.</li><li><b>They are strong.</b> Aces are the reliable choice, because only a trump beats them. In simulations a King or Queen you don't hold did nearly as well, so don't worry when an Ace isn't available.</li><li><b>They aren't from your longest suit.</b> When you hold nine or more of a suit, others run out of it and trump your friend's Ace.</li></ul><h2>Two against four</h2><p>Usually the teams are three against three. If one player shows <b>both</b> called cards first, or you play your own, it becomes two against four. That happened in about one simulated round in ten, and the declarer's side then won far less often.</p><p>Don't rush to find your friends. Leading low cards to draw them out gives up the lead, often to the attackers.</p>`,
    quiz: () => [
      {
        q: 'You hold {AC}{AC}{AC}{6C} and no {AD}. Which Ace is better to call?',
        o: ['{AC}', '{AD}'],
        a: 1,
        w: "You can't become your own friend with a card you don't hold. Calling {AC} would stop you leading your three Aces."
      },
      {
        q: 'You called {AS}. Ben plays one, then Cai plays one. Who is your friend?',
        o: ['Ben', 'Cai', 'Both'],
        a: 0,
        w: 'Only the first player to show it joins you. Cai is an attacker, unless they show your other card first.'
      }
    ]
  },
  {
    id: 'secret',
    tip: 'hidden',
    name: 'Becoming a friend',
    body: () =>
      `<p>If you hold a called card, you can join the declarer by playing it. But others may hold one too, and <b>only the first player to show it</b> gets the place.</p><ul><li><b>Be quick if you want to join.</b> Win a trick with it as soon as its suit is led, or lead it yourself.</li><li><b>A discard counts too.</b> When you have none of the suit that was led, you can throw the called card away and you still join.</li><li><b>Waiting is a risk.</b> If someone else shows one first, you are an attacker for the rest of the round.</li><li><b>If you hold both called cards,</b> show one and keep the other back. Showing both fills both places and leaves two against four.</li></ul><p>Points you have already won come with you when you join.</p><p>You also have a choice. If the declarer looks weak, you can hold the card back and stay an attacker. Joining was usually right in simulations, because the declarer's side wins more often.</p><p>Attackers should watch for the same signs. A player who gives points to the declarer without being forced to may be about to join them.</p>`,
    quiz: () => [
      {
        q: 'The call is {AD} and you want to join. {KS} is led and you have no spades. Tap your play.',
        lead: 'KS',
        hand: 'AD 4D 7C 9H',
        want: 'AD',
        w: 'Any play of the called card claims the place, even a discard.'
      },
      {
        q: 'The call is {AD}, and you hold one. Ann plays {AD} before you do. Are you a friend?',
        o: ['Yes', 'No'],
        a: 1,
        w: 'Ann took that place. You can still join only by showing the other called card first.'
      },
      {
        q: 'Ben gave 20 points to the declarer when they had a choice. What does it suggest?',
        o: ['Ben wants to be a friend', 'Ben is an attacker'],
        a: 0,
        w: "It's not proof, but stop feeding Ben if you are an attacker."
      }
    ]
  },
  {
    id: 'table',
    tip: 'follow',
    name: 'Your first real game',
    body: () =>
      `<p>With real cards, nobody sorts your hand or stops an illegal play. A few habits help.</p><h2>Dealing and holding</h2><ul><li>Each player draws <b>one card at a time</b>, usually going anticlockwise, until six are left.</li><li><b>Sort as you draw.</b> Keep trumps at one end and each suit together, with alternating colours next to each other.</li><li>35 cards is a lot to hold. Overlap them tightly, and keep identical cards touching so you can see your pairs.</li><li>If you want to bid, put the level card face up in front of you as soon as you have it.</li></ul><h2>While you play</h2><ul><li>Check your suit before you play something else. Not following when you could is the most common mistake.</li><li>Keep the point cards you win face up, so everyone can count them.</li><li>Say "Ann, no spades" to yourself, not out loud.</li><li>Don't comment on your hand or tell others what to play.</li></ul><h2>Ask before you start</h2><p>Families play differently. These are worth asking:</p><ul><li>How many points do the attackers need?</li><li>Does everyone see the kitty?</li><li>Is there a penalty for a failed throw?</li><li>How is the kitty counted on the last trick?</li><li>If a long tractor is led, must you play your shorter one?</li></ul><p>The Guide has a one-page <b>cheat sheet</b> you can print.</p>`,
    quiz: () => [
      {
        q: 'You draw your first {2D} at level 2, and most of your cards are diamonds. What can you do?',
        o: ['Put it face up to bid', 'Wait until everyone has 35 cards'],
        a: 0,
        w: 'You may bid as soon as you hold a level card. Someone can still outbid you.'
      }
    ]
  }
];
/* where to practise each skill */
const SKILLS = {
  follow: ['follow', 'legal'],
  duck: ['points', 'best'],
  feed: ['points', 'best'],
  hold: ['points', 'best'],
  cheapwin: ['win', 'winner'],
  ruff: ['win', 'winner'],
  boss: ['aces', 'safe'],
  shape: ['shapes', 'tractor'],
  drawtrump: ['trump', 'higher'],
  callfriend: ['call', 'call'],
  hidden: ['secret', 'join'],
  void: ['bury', 'bury'],
  exit: ['aces', 'best'],
  throw: ['throw', 'safe'],
  lasttrick: ['end', 'best']
};
const GUIDE = {
  strategy: [
    [
      'As the declarer',
      [
        'Bury to empty a suit, and keep trumps, Aces and pairs.',
        "Call Aces you don't hold. Your friends will show up when those suits are led, so you don't need to hunt for them.",
        'Play safe side Aces first. Then, with long trumps, lead trump pairs and tractors to strip the attackers.',
        'You win by keeping attackers under {target}. Letting them have an empty trick is fine.',
        'If you buried points, protect the last trick.'
      ]
    ],
    [
      'As a friend',
      [
        'Play your called card early, even as a discard. If someone else shows one first, you lose the place.',
        'Feed every safe trick the declarer or other friend wins.',
        'When you win the lead, play your side winners, then return a suit the declarer has run out of.',
        'Avoid overtaking the declarer unless opponents still to play could steal the trick.'
      ]
    ],
    [
      'As an attacker',
      [
        "It is usually three against three, but the attackers don't know each other at first. Finding your partners is half the job.",
        'Hold points until you know who you are feeding.',
        'Lead side suits, not trumps. Lead suits your partners have run out of so they can trump.',
        'Trump tricks with 10 or more points. Skip empty ones, unless you want the lead.',
        "If {target} is out of reach, aim for the next {band}-point band to limit how far the declarer's side climbs."
      ]
    ],
    [
      'Opening tricks',
      ['Side Aces are safest now, because nobody has run out yet.', 'Lead pairs of Aces before single Aces.', 'Watch who gives points to whom.']
    ],
    [
      'Middle of the round',
      [
        'Count Aces and note who has run out of each suit.',
        "Decide which suits to abandon. Empty them on tricks you can't win.",
        'Work out how many points each side still needs.'
      ]
    ],
    [
      'The last eight cards',
      [
        'Work out which of your cards are certain winners.',
        'Decide which shape you want left for the last trick.',
        'Force opponents to use big trumps before then.'
      ]
    ]
  ],
  // word, meaning, and the Chinese term with its pronunciation
  glossary: [
    ['Attacker', "Anyone not on the declarer's side. Attackers collect points."],
    ['Bid', 'Show a level card, or a pair of jokers, to choose the trump suit.'],
    ['Bury', 'Put six cards face down as the declarer. They come back into play only through the last trick.'],
    ['Call', 'Name two cards. The first player to play one of them becomes a friend. If that is the declarer, the spot is wasted.'],
    ['Declarer', 'The player who takes the kitty, calls friends and leads first.', '庄家', 'zhuāngjiā'],
    [
      'Defender',
      'The declarer or one of their friends. Marked with a shield. Attackers have a sword, and a question mark means the side is still hidden.'
    ],
    ['Feed', 'Add point cards to a trick your side is winning.'],
    ['Finding friends', 'This version of the game, where the declarer calls cards to find teammates.', '找朋友', 'zhǎo péngyou'],
    ['Follow', 'Play the suit that was led, matching its shape as well as you can.'],
    ['Friend', "A player who joined the declarer's side by being the first to play a called card.", '朋友', 'péngyou'],
    ['Kitty', 'The six cards left over after dealing.', '底牌', 'dǐpái'],
    ['Lead', 'Play first to a trick, and choose its suit and shape.'],
    ['Level', "Each player's score, from 2 to Ace. The declarer's level sets the trump rank.", '级', 'jí'],
    ['Level card', "Any card of the current level's rank. All of them are trumps."],
    ['No trump suit', 'A round where only jokers and level cards are trumps.', '无主', 'wúzhǔ'],
    ['Pair', 'Two identical cards.', '对子', 'duìzi'],
    ['Points', 'A 5 is worth 5. A 10 or King is worth 10.', '分', 'fēn'],
    ['Rank', "A card's number or letter."],
    ['Run out', 'Have no cards left in a suit. You may then trump it.'],
    ['Side suit', "Any suit that isn't trump.", '副', 'fù'],
    ['Throw', 'Several separate winners in one suit, led together.', '甩牌', 'shuǎipái'],
    ['Tractor', 'Two or more neighbouring pairs, triples or fours in one suit.', '拖拉机', 'tuōlājī'],
    ['Trick', 'One turn of play, where each player adds the same number of cards.'],
    ['Trump', 'A card that beats all side suits. Also used as a verb: to win a trick with trumps when you have run out of the suit led.', '主', 'zhǔ']
  ],
  /* one printable page for a real table */
  sheet: R => [
    [
      'Trumps, strongest first',
      [
        'Big joker, small joker',
        'Level card of the trump suit',
        'The other level cards, which tie',
        'Trump suit: Ace, King, Queen, down to the lowest',
        'No trump suit: only jokers and level cards'
      ]
    ],
    ['Points', ['5 is worth 5. 10 and King are worth 10', '400 in total', `Attackers need ${R.target}`]],
    [
      'Following',
      [
        'Same number of cards, same suit if you can',
        'Match the shape: a pair for a pair, even from a triple',
        ...(R.shorter === 'no' ? [] : ['Long tractor led: play your shorter one']),
        'None of the suit: play anything, or trump in the same shape',
        'Ties go to the first played'
      ]
    ],
    ['Declarer', ["Take the kitty, bury six, call two cards you don't hold", 'The first to play a called card is a friend, even as a discard']],
    [
      'Last trick',
      [
        R.kittyMult === 'flat'
          ? 'If attackers win it, buried points count double'
          : 'If attackers win it, buried points × 2 for each card in the winning shape',
        'Throws count only their biggest part'
      ]
    ],
    ['Keep track of', ['Who has run out of what', 'Aces: four in each suit', "Attackers' points", 'Jokers: four big, four small']]
  ]
};
if (typeof module !== 'undefined') module.exports = { TIPS, LESSONS, GUIDE, SKILLS };
