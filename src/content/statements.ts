import type { Placement, SinId, Statement } from './types'

/**
 * 84 Likert statements: 4 per (placement × sin).
 *  - sun:    first-person behaviour (what you DO)
 *  - moon:   private wants and fears
 *  - rising: how others read you (perception-framed)
 * `reverse: true` means agreeing indicates LESS of the sin.
 */
type Row = [text: string, reverse?: boolean]

const CELLS: Record<Placement, Record<SinId, [Row, Row, Row, Row]>> = {
  sun: {
    pride: [
      ["When I'm right, I make sure everyone in the room knows I was right."],
      ["I'll quietly redo someone else's work because mine would simply be better."],
      ['I name-drop my wins casually, like they just slipped out.'],
      ["When I win something, I play it down and change the subject.", true],
    ],
    greed: [
      ['I keep a mental tally of who owes me what, down to the last Tim Hortons coffee.'],
      ["I collect like a Jawa: if it's free, it's coming home with me."],
      ["I lend out my favourite things and honestly don't care if they come back.", true],
      ["Free swag at a Waterloo tech meetup? I'm leaving with three hoodies and a tote bag."],
    ],
    lust: [
      ["I hold eye contact a beat too long, and I know exactly what I'm doing."],
      ["At parties, I'll flirt a little with basically everyone, just to keep the energy up."],
      ["I'm the one keeping the group chat flirty and the DMs busy."],
      ["I dress for a party like someone special might be there, even when I know they won't."],
    ],
    envy: [
      ["I check how my friends' trips, jobs and glow-ups stack up against mine."],
      ['When a friend lands a shiny Waterloo tech job, I immediately stalk their LinkedIn.'],
      ['I genuinely cheer when a friend gets the exact thing I wanted.', true],
      ["I've muted a friend's stories because their life looked a little too good that week."],
    ],
    wrath: [
      ['I heckle the TV during hockey, Question Period and the evening news.'],
      ["Stuck behind the ION on King Street, I'm the one honking and yelling at the windshield."],
      ["I've snapped at slow walkers, slow drivers and slow Wi-Fi, sometimes all in one day."],
      ["I send the strongly worded email, then the strongly worded follow-up."],
    ],
    gluttony: [
      ["I always order 'a few things for the table' and then a dessert for myself."],
      ['I raid the fridge like Tony Soprano: gabagool, at midnight, standing up.'],
      ['I can stop at one drink, one slice or one episode without even trying.', true],
      ["At a buffet, I go back so often the staff start to recognize me."],
    ],
    sloth: [
      ["I've cancelled plans just so I could stay home in sweatpants."],
      ['My to-do list has items on it older than most Vines.'],
      ['If a task can wait until tomorrow, it will wait until next week.'],
      ["I've walked past the same laundry pile so long it's basically furniture now."],
    ],
  },
  moon: {
    pride: [
      ["Secretly, I need people to see that I'm the best at what I do."],
      ['Secretly, being corrected in front of people bruises my ego for days.'],
      ["Deep down, I think most people just aren't operating at my level."],
      ["Secretly, I picture myself as the Mockingjay: the one everyone ends up following."],
    ],
    greed: [
      ['Secretly, I daydream about my net worth more than my love life.'],
      ["The thought of losing what I've built keeps me up at night."],
      ["I'd secretly sit through any Roy family dinner if it meant inheriting the company."],
      ["Honestly, I'd be just as happy with a modest life as with a fortune.", true],
    ],
    lust: [
      ['Secretly, I want someone a little obsessed with me, Obsession-style, minus the horror.'],
      ['I replay a good flirty conversation in my head for days.'],
      ['I could go months without flirting or romance and honestly not miss it.', true],
      ["Secretly, I love knowing someone has a crush on me, even if nothing comes of it."],
    ],
    envy: [
      ["Secretly, someone else's good news can ruin my whole afternoon."],
      ['I privately rank myself against my friends: careers, couples, apartments.'],
      ['The Substance hit home: I quietly resent anyone who seems like a better version of me.'],
      ["Secretly, a friend's engagement post makes me take stock of what I'm doing with my life."],
    ],
    wrath: [
      ['Like Nathan Fielder, I rehearse arguments in my head, and in my version I destroy them.'],
      ["Secretly, I keep my grudges like family heirlooms: polished, labelled, never thrown out."],
      ["Deep down, when someone wrongs me, I've honestly let it go by the next day.", true],
      ["Secretly, I'd love to Force-choke a few people, Vader-style."],
    ],
    gluttony: [
      ["Deep down, 'just one more' (bite, drink, episode) is my life motto."],
      ['My secret fear at any party is the snacks running out early.'],
      ['Like Maomao sampling poisons, deep down I want to taste everything, then go back for seconds.'],
      ["Secretly, I'm already thinking about dessert while everyone else orders mains."],
    ],
    sloth: [
      ["When life gets busy, I quietly wish I could hibernate until it's over."],
      ["Apes together strong, but secretly I'd love the other apes to do the lifting."],
      ['Secretly, I feel restless and guilty after a whole day of doing nothing.', true],
      ["Deep down, my ideal weekend has no plans, no alarms and no real clothes."],
    ],
  },
  rising: {
    pride: [
      ["People assume I think I'm better than them before I've said a word."],
      ["Strangers get 'chosen one' energy from me, like I think I'm the Kwisatz Haderach."],
      ['People read me as humble, almost to a fault.', true],
      ["People assume I'd never ask for directions, help or a second opinion."],
    ],
    greed: [
      ["People assume I'm calculating what everything in the room is worth."],
      ["Friends joke I'd sell my own birthday cake if the price was right."],
      ["People see me as someone who'd hand over my last twenty without blinking.", true],
      ["People assume I've got three side hustles and a spreadsheet tracking all of them."],
    ],
    lust: [
      ['People tell me I flirt without even realizing it.'],
      ["I've been told I have Twilight-vampire energy: people feel pulled in and can't say why."],
      ["People always assume I'm seeing someone, or about to be."],
      ["People say I walk into a room like I'm in a perfume ad."],
    ],
    envy: [
      ["Friends say I go quiet whenever someone else's life is going great."],
      ["When I congratulate people, they say my smile looks a bit forced. Smile-movie forced."],
      ["People read me as someone who never compares their life to anyone else's.", true],
      ["Friends notice I ask a lot of questions about their raise, their rent and their new partner."],
    ],
    wrath: [
      ["My resting face makes people ask who I'm about to fight."],
      ['People seem to sense I could go full Prince Zuko if pushed.'],
      ["People find me so even-tempered they can't picture me raising my voice.", true],
      ["People say I have Caesar-yelling-'No!' energy when I'm pushed too far."],
    ],
    gluttony: [
      ["People assume I'm the friend who'll say yes to dessert, drinks and 'one more place.'"],
      ['People assume the last slice of pizza is already mine.'],
      ['At Oktoberfest, people expect me to be ordering another stein and another schnitzel.'],
      ["People see me as the friend who's happy with a salad and a sparkling water.", true],
    ],
    sloth: [
      ["People assume I just woke up from a nap, and they're usually right."],
      ["Strangers read me as so laid-back I'm basically horizontal."],
      ['People picture me as the Lumon innie doing the bare minimum, very slowly.'],
      ["People assume my natural habitat is a couch, under a blanket, mid-episode."],
    ],
  },
}

export const STATEMENTS: Statement[] = (Object.keys(CELLS) as Placement[]).flatMap((placement) =>
  (Object.keys(CELLS[placement]) as SinId[]).flatMap((sin) =>
    CELLS[placement][sin].map(([text, reverse], i) => ({
      id: `${placement}-${sin}-${i + 1}`,
      placement,
      sin,
      text,
      ...(reverse ? { reverse: true } : {}),
    })),
  ),
)
