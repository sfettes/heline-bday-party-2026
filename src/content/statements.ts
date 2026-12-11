import type { Placement, SinId, Statement } from './types'

/**
 * 105 Likert statements: 5 per (placement × sin).
 *  - sun:    first-person behaviour (what you DO)
 *  - moon:   private wants and fears
 *  - rising: how others read you (perception-framed)
 * `reverse: true` means agreeing indicates LESS of the sin.
 */
type Row = [text: string, reverse?: boolean]

const CELLS: Record<Placement, Record<SinId, [Row, Row, Row, Row, Row]>> = {
  sun: {
    pride: [
      ["When I'm right, I make sure everyone in the room knows I was right."],
      ["I'll quietly redo someone else's work because mine would simply be better."],
      ['I name-drop my wins casually, like they just slipped out.'],
      ["I play off my Ws and Ls to keep the peace.", true],
      ["I post the photo where I look best, even if everyone else is mid-blink."],
    ],
    greed: [
      ["Every single expense goes in Splitwise. Debts must be paid."],
      ["I'd steal a cool cup, plate or utensil from a restaurant or hotel."],
      ["I let go of my earthly tethers, enter the void empty-handed and become wind.", true],
      ["Free swag at a Waterloo tech meetup? I'm leaving with three hoodies and a tote bag."],
      ["I'll do my 35 years as a government pig dog, for the pension."],
    ],
    lust: [
      ["I do the \"Why would I deceive you? There's no reason for me to do that\" stare."],
      ["I'd sing \"I love you, bitch. I ain't never gonna stop loving you, bitch.\""],
      ["For me, every summer is hot girl summer."],
      ["Sometimes it's fun to dress a little bit slutty."],
      ["On The Ultimatum, I'd sleep with the new person to \"really go through with the experiment.\""],
    ],
    envy: [
      ["It's not fair if I get one big gift and someone else gets two smaller ones."],
      ["I regularly compare my salary to other people's."],
      ["I regularly shout \"Good for her!\" or \"You're doing great, sweaty!\"", true],
      ["I've muted a friend's stories because their life looked a little too good that week."],
      ["I complain that my steak's too juicy and my lobster's too buttery."],
    ],
    wrath: [
      ["I can't wait to build the bird blender."],
      ["Stuck behind the ION on King Street, I'm the one honking and yelling at the windshield."],
      ["I've snapped at slow walkers, slow drivers and slow Wi-Fi, sometimes all in one day."],
      ["I send the strongly worded email, then the strongly worded follow-up."],
      ["I've said \"My father will hear about this\" or \"Do you know who I am?\""],
    ],
    gluttony: [
      ["I'm the one asking, \"Who wants 50 doughbits?\""],
      ['I raid the fridge like Tony Soprano: gabagool, at midnight, standing up.'],
      ["I'll bring sweet treats in every single day."],
      ["I can't do anything if I'm hungy."],
      ["I sprint to the autofeeder the second it goes off."],
    ],
    sloth: [
      ["I prefer to be comfy, cozy and couldn't-care-less."],
      ["My to-do list isn't colour-coded."],
      ["I'm often too eepy to work."],
      ["I've walked past the same laundry pile so long it's basically furniture now."],
      ["My favourite thing to do on my day off is my little list of chores and tasks.", true],
    ],
  },
  moon: {
    pride: [
      ["Secretly, I need people to see that I'm the best at what I do."],
      ['Secretly, being corrected in front of people bruises my ego for days.'],
      ["Deep down, I think most people just aren't operating at my level."],
      ["Secretly, I think I'd be the Mockingjay, or Muad'Dib."],
      ["Deep down, I think my taste in music, food and movies is simply correct."],
    ],
    greed: [
      ["Secretly, I daydream about being at the top of an MLM."],
      ["The thought of losing what I've built keeps me up at night."],
      ["Secretly, I have hoarder tendencies."],
      ["Honestly, I'll be fine in the apocalypse as long as I have food and friends.", true],
      ["Secretly, I check my bank balance the way other people check their horoscope."],
    ],
    lust: [
      ['Secretly, I want someone a little obsessed with me, Obsession-style, minus the horror.'],
      ["Deep down, I don't kink-shame."],
      ["Deep down, I think dating might not be worth it anymore.", true],
      ["Secretly, I love knowing someone has a crush on me, even if nothing comes of it."],
      ["Secretly, being wanted matters to me more than being liked."],
    ],
    envy: [
      ["Secretly, someone else's good news can ruin my whole afternoon."],
      ['I privately rank myself against my friends: careers, couples, apartments.'],
      ['The Substance hit home: I quietly resent anyone who seems like a better version of me.'],
      ["Secretly, a friend's engagement post makes me take stock of what I'm doing with my life."],
      ["Deep down, I support women's rights and wrongs.", true],
    ],
    wrath: [
      ['Like Nathan Fielder, I rehearse arguments in my head, and in my version I destroy them.'],
      ["Secretly, I keep my grudges like family heirlooms: polished, labelled, never thrown out."],
      ["Deep down, I believe in letting the past die. Kill it, if you have to.", true],
      ["Secretly, I'd love to flip people off and lean on my horn while driving."],
      ["Secretly, arguing is my love language."],
    ],
    gluttony: [
      ["Deep down, 'just one more' (bite, drink, episode) is my life motto."],
      ["Secretly, I plan to bring too many snacks to the function."],
      ['Like Maomao sampling poisons, deep down I want to taste everything, then go back for seconds.'],
      ["Deep down, I believe every big meal should finish with a sweet treat."],
      ["Deep down, I main Kirby in Smash Bros."],
    ],
    sloth: [
      ["Secretly, I have big napping energy."],
      ["Apes together strong, but secretly I'd love the other apes to do the lifting."],
      ["Secretly, my ideal day off is spent melting at a Nordic spa."],
      ["Deep down, I know I'm a lazybones and a dilly-dallier."],
      ["Secretly, after I answer one email at work, I can pretty much call it a day."],
    ],
  },
  rising: {
    pride: [
      ["People assume I think I'm better than them before I've said a word."],
      ["People have looked across the room at me and gone, \"Who is she?\""],
      ['People read me as humble, almost to a fault.', true],
      ["People know I'd rather ask AI for help than ask a coworker."],
      ["My energy: \"I'm sorry that people are so jealous of me. But I can't help it that I'm popular.\""],
    ],
    greed: [
      ["People notice there's always an online shopping tab open on my phone."],
      ["People know my net worth is my network."],
      ["People see me as someone who'd hand over my last twenty without blinking.", true],
      ["People can tell I'm both very solid and very liquid right now."],
      ["People know I'm just not the gift-giving type."],
    ],
    lust: [
      ["I've been known to use my feminine wiles to get what I need."],
      ["I'm known as a tits-and-ass (wo)man."],
      ["People see me as the hot single in your area, or the hot new bombshell entering the villa."],
      ["Shirtless, people say I give off wide Kylo Ren energy."],
      ["People read me as totally oblivious when someone's into me.", true],
    ],
    envy: [
      ["Friends know I get FOMO."],
      ["People can tell I regret my order the second someone else's food arrives."],
      ["People see me as unbothered, moisturized and happy.", true],
      ["Friends notice I ask a lot of questions about their raise, their rent and their new partner."],
      ["People can tell my 'wow, good for you' sometimes means the opposite."],
    ],
    wrath: [
      ["My resting face makes people ask who I'm about to fight."],
      ["If someone in the group were a murderer, people would guess it's me."],
      ["People find me so even-tempered they can't picture me raising my voice.", true],
      ["People say I have Caesar-yelling-'No!' energy when I'm pushed too far."],
      ["Friends bring me along when they need someone to talk to the manager."],
    ],
    gluttony: [
      ["Friends know I need that Costco membership, and my bill is never under $300."],
      ["People know I can't ruin my dinner. I just increase my capacity for food."],
      ["People know I'll be the one suggesting hot pot and Korean BBQ."],
      ["People know I actually like salads and sparkling water.", true],
      ["Friends text me first when they want the best wings in K-W."],
    ],
    sloth: [
      ["People assume I just woke up from a nap, and they're usually right."],
      ["Strangers read me as so laid-back I'm basically horizontal."],
      ["People tell me I'm really slow in the morning."],
      ["People assume my natural habitat is a couch, under a nest of blankets, mid-episode."],
      ["People assume I'll be the last one to RSVP and the first one to cancel."],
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
