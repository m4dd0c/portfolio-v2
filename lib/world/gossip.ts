import { conversations, type Line, type NpcId } from "./dialogue";
import { when, type Deed, type DeedKind, type Memory } from "./memory";

/**
 * Everything people say because of something you did. Pure text, like dialogue.ts.
 * {where} and {when} are filled in: "the walkway", "yesterday".
 */
type Story = { /** From someone who was there */ saw: string[]; /** From someone who was told */ heard: string[]; own: string; owned: string; deny: string; denied: string };

const STORIES: Record<DeedKind, Story> = {
  jumped: {
    saw: ["Wait, I know you. You jumped off {where} {when}. I saw the whole thing. My tea went cold.", "You! Off {where}, {when}! There are stairs, you know. We're quite proud of them."],
    heard: ["Are you the one who jumped off {where} {when}? The whole mohalla is talking.", "Somebody in a straw hat came flying off {where} {when}. Nice hat, by the way."],
    own: "That was me.", owned: "And you say it with a straight face. Knees are not sold separately, understand?",
    deny: "Must be someone else.", denied: "Of course. Another person, same hat, same cat. Common look around here.",
  },
  dived: {
    saw: ["You went into the water off {where} {when}. I clapped. Then I worried. Then I clapped again."],
    heard: ["They tell me you dived off {where} {when}. Did you check how deep it was? No. Nobody ever checks."],
    own: "The water was perfect.", owned: "It's always perfect until the hat floats up on its own.",
    deny: "I slipped.", denied: "Slipped. With your arms out. Beautifully.",
  },
  followed: {
    saw: ["I saw you following that poor person {when}. All the way down the road. What was that about?"],
    heard: ["Someone was complaining about you. Said you followed them everywhere {when}. People have homes to go to, you know."],
    own: "I was just curious.", owned: "Be curious about pots. Pots don't walk away faster.",
    deny: "We were going the same way.", denied: "It's a round world. Everyone is going the same way. Keep some distance.",
  },
  hopped: {
    saw: ["You're the one who was jumping up and down {when}. Are you well? Is it the shoes?"],
    heard: ["I heard somebody was hopping around like a pressure cooker {when}. I said, that must be the new one."],
    own: "I had energy.", owned: "Then carry some water for somebody. That's also energy.",
    deny: "I don't hop.", denied: "The ground remembers. So do I.",
  },
  climbed: {
    saw: ["You had your shoes on my things {when}. I haven't forgotten. I've wiped it, but I haven't forgotten."],
    heard: ["They say you climb on other people's things. Not here, please. Here we stand on the floor."],
    own: "Sorry about that.", owned: "Good. Sorry is free and still nobody uses it.",
    deny: "I was looking for the view.", denied: "The view is at the same height as everyone else's.",
  },
  swam: {
    saw: ["You went swimming {when} in all your clothes. In a hat. I've told everyone."],
    heard: ["Is it true you swam in the sea {when} with your hat on? Didn't it even get wet?"],
    own: "The hat stays on.", owned: "A person of principle. Dry your socks, at least.",
    deny: "That was the cat.", denied: "The cat was behind you. Looking embarrassed.",
  },
  pitch: {
    saw: ["You stood in the middle of the pitch {when}. In the middle! Of the match!"],
    heard: ["The cricket people are upset with you. You stood on the pitch {when}. Wars have started over less."],
    own: "I didn't know.", owned: "There were three stumps and eight people shouting. But fine.",
    deny: "I was fielding.", denied: "For which side? Both of them want you out.",
  },
  cat: {
    saw: ["That cat has picked you, I see. Congratulations. Also, sorry."],
    heard: ["So you're the cat's new human. The last one moved to Pune."],
    own: "We're friends.", owned: "It is using you for your ankles. But yes, friends.",
    deny: "It just follows me.", denied: "That's what it wants you to think.",
  },
  round: {
    saw: ["You left from that side and came back from this side. Now you understand the place."],
    heard: ["I hear you ran all the way round {when}. Most people stop for chai halfway."],
    own: "It really is round.", owned: "And flat-earthers still come here for snacks.",
    deny: "I got lost.", denied: "Here you can't. Just keep going, and you're home.",
  },
  rude: {
    saw: ["Oh, now you want to talk. {when} you walked off in the middle of my sentence.", "Look who's back. You left {when} while my mouth was still open."],
    heard: [""],
    own: "Sorry, I was rude.", owned: "It's forgotten. I've already told everyone, but it's forgotten.",
    deny: "I had an emergency.", denied: "Everyone's emergency starts exactly when I begin my story.",
  },
};

/** Some people have their own way of putting it. */
const OWN: Partial<Record<NpcId, Partial<Record<DeedKind, string>>>> = {
  bhai: {
    jumped: "Boss! You jumped off {where} {when}? Even my chai doesn't fall from that high, and I'm famous for it.",
    climbed: "My bench is for sitting. You stood on it {when}. In shoes. I serve billionaires on that bench.",
    followed: "One customer came here out of breath {when}. Said someone in a hat won't stop following. I said, hats are not a crime. Yet.",
    round: "You actually did it! All the way round {when}! And I said it only to get you off my bench.",
  },
  chacha: { jumped: "I had a tape in my hand when you jumped off {where} {when}. I pressed record by mistake. It is mostly me shouting." },
  mali: { hopped: "I said walk on the grass. I did not say trampoline.", jumped: "Forty years I've told children not to jump off things. And then you, {when}, off {where}. A grown person." },
  chhotu: {
    jumped: "Off {where}, no fear, no plan, you dropped harder than my verse can. Respect. Don't do it again.",
    followed: "Heard you were on someone's tail {when}. Bro, get followers, don't be one.",
    round: "You ran the whole loop? That's a real loop. I'm sampling that.",
  },
  auntie: { swam: "I said the water is for looking! And {when} there you were, in it. With the hat!", jumped: "My heart stopped when I heard about {where}. Eat something. You people jump because you don't eat." },
  pinky: { jumped: "You jumped off {where}! That was so cool. My nani says I'm not allowed to talk to you now. Do it again.", dived: "Teach me the diving thing. I'll teach you the kite thing. Don't tell nani." },
  juice: { jumped: "They say you fell from {where} {when}. In this mohalla only a king falls like that and gets up. Straighten the hat." },
  cabbie: { jumped: "You jump off {where} {when}, and people say my driving is dangerous.", followed: "So you follow people. You know I do that for a living? Only I charge.", round: "I counted. One full round, on foot. You owe me nothing and it hurts." },
  potter: { jumped: "Off {where}, {when}. Listen. Things that fall from that height, I sweep up. Every day.", followed: "Someone came to hide behind my shelf {when}. From you. Sit. Leave people alone." },
  florist: { jumped: "I had marigolds ready after {where}, {when}. For the photo frame. Don't make me use them.", followed: "Following people down the road? If it's love, buy a rose. If it isn't, go home." },
  presser: {
    jumped: "I knew you'd come. {where}, {when}. I have three versions of the story already, and in one of them you had an umbrella.",
    followed: "Following people now! I only follow news. It's faster, and nobody screams.",
    cat: "The cat has left its scooter for you. Two families are fighting about what it means.",
  },
};
const AGAIN: Record<DeedKind, string> = {
  jumped: "Again! You jumped again! {where}, {when}! Is somebody paying you?", dived: "Back in the water off {where}. At this point, just pay rent to the fish.",
  followed: "Another person came to me about you {when}. Another one. Find a hobby.", hopped: "Still hopping. We've started setting our watches by it.",
  climbed: "You climbed on things again {when}. I'm going to start charging by the shoe.", swam: "In the sea again, in the hat again. The fish know you by name now.",
  pitch: "On the pitch again {when}. They've put you down as twelfth man.", cat: "Still together, you and that cat. Longer than most.",
  round: "Another full round! You know it doesn't change, no? It's the same mohalla every time.", rude: "And {when} you walked off again. I'll keep my sentences short. Hello.",
};

/** For someone you have already met. The replies stay the same as the first time. */
const BACK: Record<NpcId, string> = {
  bhai: "Back again! Same bench, same cutting. I started pouring when I saw the hat.",
  juice: "The regular returns. Mosambi or ganna? I already know. I just like asking.",
  cabbie: "You again. Still on foot? The meter is crying.",
  potter: "Come, sit. The clay was asking about you.",
  florist: "You again! Still not flower. Still fire. What will it be?",
  presser: "Come, come, quickly. You won't believe what I heard, and half of it is about you.",
  chacha: "Ah, my best customer. You've bought nothing twice now.",
  mali: "Back to the bagh. The grass missed you. I can tell.",
  chhotu: "Yo, you're back! Circle's still open. You're still next.",
  auntie: "Again hungry? Good. That's a compliment.",
  pinky: "You came back! Quick, quietly. It's higher than last time.",
};

const fill = (text: string, deed: Deed) => {
  const said = text.replaceAll("{where}", deed.where).replaceAll("{when}", when(deed.at));
  // A place or a time can end up first in its sentence.
  return said.replace(/(^|[.!?] )([a-z])/g, (_, before, letter) => before + letter.toUpperCase());
};
const latest = new Map<unknown[], unknown>();
/** One of them, but never the same twice running. */
const any = <T>(list: T[]) => {
  const fresh = list.length > 1 ? list.filter((line) => line !== latest.get(list)) : list;
  const line = fresh[Math.floor(Math.random() * fresh.length)];
  latest.set(list, line);
  return line;
};

export type Opening = { first: string; lines: Record<string, Line> };
/** How someone greets you today, given what they know. */
export function openingFor(id: NpcId, memory: Memory): Opening {
  const { lines } = conversations[id];
  const hello = memory.met(id) ? "back" : "start";
  const all: Record<string, Line> = { ...lines, back: { text: BACK[id], replies: lines.start.replies } };
  const story = memory.recall(id);
  if (!story) return { first: hello, lines: all };
  const { deed, again, saw } = story, told = STORIES[deed.kind];
  const text = again ? AGAIN[deed.kind] : OWN[id]?.[deed.kind] ?? any(saw ? told.saw : told.heard);
  const on = [{ say: "Anyway. Hello.", next: hello }, { say: "I'll be going, then." }];
  all.recall = { text: fill(text, deed), replies: [{ say: told.own, next: "owned" }, { say: told.deny, next: "denied" }] };
  all.owned = { text: told.owned, replies: on };
  all.denied = { text: told.denied, replies: on };
  return { first: "recall", lines: all };
}

/** Said out loud, on the spot. */
export const REMARKS = {
  /** Being followed, in three stages of patience */
  followed: [
    ["Hm? Did you say something?", "Yes? You need directions?", "Do I know you?"],
    ["Are you following me?", "Bhai, I can hear your shoes.", "The road is round, but this is too much."],
    ["What is your problem? Go bother a pigeon!", "Enough! Get your own evening!", "Arre, do you have no work? Get lost!", "One more step and I'm calling my mother!"],
  ],
  /** They remember your face */
  again: ["Oh no. You again.", "Not you. Not today.", "Keep walking. The other way."],
  blocked: [["Side, please.", "Excuse me, some of us have places to be."], ["Is this your father's road?", "Hello! Statue! Move!"]],
  /** Standing in somebody's face */
  close: ["Bit close, no?", "Arre, let me breathe.", "Is there no other air?", "I'll just... stand over here."],
  closeShop: ["I can count your eyelashes from here.", "Any closer and you'll have to help with the work."],
  bumped: ["Oye! Eyes in front!", "Arre, slowly!", "That was my foot.", "Ow. No sorry, nothing?"],
  jumped: ["Arre arre arre! Are you mad?", "Hai Ram! Did you see that?", "Somebody check those knees!", "There are STAIRS!"],
  jumpedKid: ["WHOA! Do it again!", "I'm telling everyone!"],
  dived: ["Oho! What a dive!", "Is that allowed?"],
  hopped: ["Is this... exercise?", "Did you lose something up there?", "Is the floor hot?", "What are you, a pressure cooker?", "Stop, I'm getting tired just watching."],
  swam: ["In the hat? You're swimming in the HAT?", "Full clothes! Who does this?"],
  pitch: ["Get off the pitch, yaar!", "Oye! Match is on!"],
  climbed: ["Off! Shoes off, feet down!", "Get down from there! That's not a ladder!"],
};
/** Muttered between neighbours as you go by. */
export const WHISPERS: Record<Exclude<DeedKind, "rude">, string[]> = {
  jumped: ["That's the one. Off {where}.", "Shh. That one jumps off things."],
  dived: ["That one dived off {where}. I'm telling you.", "Still damp, look."],
  followed: ["Walk normally. That's the one who follows people.", "Don't look. It'll follow us."],
  hopped: ["There goes the pressure cooker.", "That's the hopping one."],
  climbed: ["Hold on to your chair. That one climbs.", "Don't leave anything flat lying around."],
  swam: ["Swam in the hat, I heard.", "Whole outfit. In the sea."],
  pitch: ["That one ruined the match.", "Twelfth man is here."],
  cat: ["Look, the cat came too.", "That cat never followed me."],
  round: ["Ran all the way round, that one.", "Around the world and didn't bring us anything."],
};
export const whisper = (deed: Deed) => (deed.kind === "rude" ? "" : fill(any(WHISPERS[deed.kind]), deed));
export const pick = any;

/** When you stand in front of someone and say nothing for a long time. */
export const LOITER: Record<NpcId, string> = {
  bhai: "You're drinking the smell for free, boss.",
  juice: "Looking is also five rupees.",
  cabbie: "The meter is running. In my heart.",
  potter: "You're standing in my sunlight.",
  florist: "Stand back a little. I told you it's fire.",
  presser: "If you're listening, at least hold this shirt.",
  chacha: "This is a shop, not a bus stop. But stay.",
  mali: "If you stand there much longer, I'll have to water you.",
  chhotu: "You gonna rap or you gonna stare?",
  auntie: "Say something or eat something.",
  pinky: "Why are you just standing there? You're scaring the kite.",
};
