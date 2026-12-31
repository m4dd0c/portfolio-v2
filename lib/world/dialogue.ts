/** What everyone says. Pure text, so it can change without touching the 3D code. */
export type Line = { text: string; replies: { say: string; next?: string }[] };
export type Conversation = { name: string; role: string; lines: Record<string, Line> };
export type NpcId = "bhai" | "chacha" | "mali" | "chhotu" | "auntie" | "pinky" | "juice" | "cabbie" | "potter" | "florist" | "presser";

/** Every conversation opens on `start`. A reply without `next` ends it. */
export const conversations: Record<NpcId, Conversation> = {
  bhai: {
    name: "Dolly Bhai",
    role: "runs the tapri",
    lines: {
      start: {
        text: "Arre, new face! Sit, sit. I pour it from up here so even the satellites can see. First cutting is on the house.",
        replies: [{ say: "One chai, please.", next: "chai" }, { say: "What is this place?", next: "place" }, { say: "Whose cat is that?", next: "cat" }],
      },
      chai: {
        text: "Swoosh. Extra ginger, extra style. A billionaire once stood right where you are. Nobody told me who he was. Same glass, same price.",
        replies: [{ say: "What's the Bill Gates Special?", next: "special" }, { say: "That's really good.", next: "good" }, { say: "What is this place?", next: "place" }],
      },
      special: { text: "Same chai. Same glass. Three lakh sixty-five thousand. You're paying for the story, and I tell it very slowly.", replies: [{ say: "Has anyone bought one?", next: "raju" }, { say: "I'll stay with the ₹10 one." }] },
      raju: { text: "Raju did. On credit. He said the money would double in twenty-five days. Ask around, somebody must have seen him.", replies: [{ say: "When was that?", next: "days" }, { say: "I'll ask around." }] },
      days: { text: "Twenty-five days ago.", replies: [{ say: "...When did he tell you that?", next: "always" }] },
      always: { text: "Every day, boss. Every day it is twenty-five days ago.", replies: [{ say: "I'll find him." }] },
      good: { text: "I know. Tell people. Actually don't, I only have two benches.", replies: [{ say: "Ha! See you, Dolly Bhai." }] },
      place: {
        text: "The mohalla. Half of it thinks it's Mumbai, half thinks it's Delhi. Keep walking straight and you'll end up right back here. Try it.",
        replies: [{ say: "Straight? In a circle?", next: "round" }, { say: "Who else should I meet?", next: "people" }],
      },
      round: { text: "Small world, no? I say that to everyone. Nobody laughs until they've walked it.", replies: [{ say: "Going for a walk, then." }] },
      people: { text: "There's a kid at the end of the market gully who never stops rhyming. And climb the hill, you can jump off the waterfall. And the shop next door? Always on lunch break. Always.", replies: [{ say: "Thanks, Dolly Bhai." }] },
      cat: { text: "Nobody's. Everybody's problem. Steals fish, attacks feet, sleeps on my scooter. Go near and it'll follow you like you owe it money.", replies: [{ say: "I'll go say hello." }] },
    },
  },
  juice: {
    name: "Badshah",
    role: "king of juice",
    lines: {
      start: {
        text: "Welcome to Juicy. No shouting, no pushing, and nobody touches the machine. It only listens to me. Mosambi or ganna?",
        replies: [{ say: "Ganna, with ginger.", next: "ganna" }, { say: "Why the crown?", next: "crown" }],
      },
      ganna: { text: "Good choice. This machine is louder than the gully boys, and it has better rhythm.", replies: [{ say: "Why the crown?", next: "crown" }, { say: "Cheers, Badshah." }] },
      crown: { text: "Started with one glass and a dream. Now look: two glasses. Wear your crown a little tilted, that's all I'll say.", replies: [{ say: "Notorious advice. Thanks." }] },
    },
  },
  cabbie: {
    name: "Salim Bhai",
    role: "drives the kaali-peeli",
    lines: {
      start: {
        text: "Where to? Andheri? Karol Bagh? Same road here, only the horn changes.",
        replies: [{ say: "How much for a full round?", next: "fare" }, { say: "Is the dhaba any good?", next: "leg" }, { say: "Any tips for a newcomer?", next: "tips" }],
      },
      fare: { text: "By meter. The meter has shown the same number since 2009, so I bargain with it myself. But honestly, you'll run it in half a minute.", replies: [{ say: "Did you ever drive Raju?", next: "raju" }, { say: "Any tips for a newcomer?", next: "tips" }, { say: "I'll run it, then." }] },
      raju: { text: "Raju! Dropped him at the PCO, he said one phone call and I'm back. I kept the meter running. That's how it got stuck.", replies: [{ say: "How long ago?", next: "days" }] },
      days: { text: "Twenty-five days. Don't look at me like that. I counted.", replies: [{ say: "Any place to eat while I look?", next: "leg" }, { say: "Everyone counted." }] },
      leg: { text: "Leg Piece Dhaba, right there. I've been eating at it eleven years. Never once seen a leg piece. 'Just finished, bhai.' Every day, just finished.", replies: [{ say: "Then why do you go?", next: "hope" }] },
      hope: { text: "Tomorrow they might have one.", replies: [{ say: "Any tips for a newcomer?", next: "tips" }, { say: "Good luck, Salim Bhai." }] },
      tips: { text: "Read the milestones. Look at the clock tower. And never, ever honk at Kamla Tai.", replies: [{ say: "Noted. Especially the last one." }] },
    },
  },
  potter: {
    name: "Kamla Tai",
    role: "throws pots",
    lines: {
      start: {
        text: "Don't stand there blocking the sun, sit. The clay likes company.",
        replies: [{ say: "How long does one take?", next: "long" }, { say: "Can I try?", next: "try" }],
      },
      long: { text: "Four minutes for the pot. Thirty-one years for the four minutes.", replies: [{ say: "Can I try?", next: "try" }, { say: "Worth the wait." }] },
      try: { text: "Everyone's first one is an ashtray. Mine too. I still have it, it's the best thing on that shelf.", replies: [{ say: "I'll bring you mine." }] },
    },
  },
  florist: {
    name: "Gulabo",
    role: "sells flowers and vases",
    lines: {
      start: {
        text: "Flower? Who said flower? This is fire. Marigold for luck, rose for trouble. Which one are you?",
        replies: [{ say: "Trouble, probably.", next: "trouble" }, { say: "What about a vase?", next: "vase" }, { say: "Rekha Didi says you were in her kitchen.", next: "kitchen" }],
      },
      trouble: { text: "Ha! Then look down, just there by my cart. One came up straight through the paving. Nobody planted it. Not for sale.", replies: [{ say: "What about a vase?", next: "vase" }, { say: "I see it." }] },
      kitchen: { text: "Me? I SAVED that kitchen. Her cooker was on the gas, whistling, and inside? Nothing. No dal, no rice, nothing! I switched it off. I'm a hero.", replies: [{ say: "So you were in the kitchen.", next: "caught" }, { say: "Who puts an empty cooker on?", next: "empty" }] },
      caught: { text: "...This one's a rose. For you. On the house. You were never here, and neither was I.", replies: [{ say: "(take the rose)" }] },
      empty: { text: "Exactly! Ask HER that. Ask loudly. I want to hear it from here.", replies: [{ say: "I'll ask." }] },
      vase: { text: "Kamla makes them, I fill them. She says it's the pot people come for. We don't discuss it.", replies: [{ say: "Your secret's safe." }] },
    },
  },
  presser: {
    name: "Rekha Didi",
    role: "irons for the whole square",
    lines: {
      start: {
        text: "Shirt, five. Saree, fifteen. Gossip comes free with both.",
        replies: [{ say: "Just the gossip, please.", next: "gossip" }, { say: "Is that a coal iron?", next: "iron" }],
      },
      gossip: { text: "Somebody was in my kitchen last night. I was here. Kamla was at her wheel. Meena was at the sea. That leaves one person, and she smells of marigolds.", replies: [{ say: "Gulabo says the cooker was empty.", next: "empty" }, { say: "Any other gossip?", next: "clock" }] },
      empty: { text: "HA! And how does she know it was empty? Unless she was in the KITCHEN! Eleven years I've waited for someone to walk into that.", replies: [{ say: "But why was it empty?", next: "why" }, { say: "Case closed, Didi." }] },
      why: { text: "...It was a test. Don't look at my face. Look at the shirt.", replies: [{ say: "Any other gossip?", next: "clock" }, { say: "Of course. A test." }] },
      clock: { text: "That clock has said twenty past three since before I was born. People think it's broken. I think it's making a point. Also, Raju left six shirts here and never came back.", replies: [{ say: "When did Raju leave them?", next: "raju" }, { say: "What happened at 3:20?" }] },
      raju: { text: "Twenty-five days ago. He said press them well, he's about to be rich. One of the six is Salim Bhai's.", replies: [{ say: "Of course it is." }] },
      iron: { text: "Six kilos. No plug, no power cut, no gym. You should see my right arm.", replies: [{ say: "Respect, Didi." }] },
    },
  },
  chacha: {
    name: "Rafi Chacha",
    role: "sells cassettes",
    lines: {
      start: {
        text: "Careful with that shelf. Some of those tapes are older than your opinions.",
        replies: [{ say: "People still buy cassettes?", next: "buy" }, { say: "Got any hip-hop?", next: "hiphop" }],
      },
      buy: { text: "Buy? No. They come in, they remember something, they leave smiling. Terrible business. Best job.", replies: [{ say: "Got any hip-hop?", next: "hiphop" }, { say: "Nice shop, Chacha." }] },
      hiphop: {
        text: "One crate from Delhi, one from Bombay, one from far away. The good ones aren't labelled. You have to listen.",
        replies: [{ say: "Your name's on the cypher poster.", next: "dj" }, { say: "Where do I start?", next: "start2" }, { say: "I'll come back for those." }],
      },
      dj: { text: "They call me DJ now. I press play. Then, when I feel something, I press stop. The children go mad for it.", replies: [{ say: "Where do I start?", next: "start2" }, { say: "DJ Rafi Chacha. Respect." }] },
      start2: { text: "Look at the walls around here. The signs, the shutters. Somebody has been leaving little salaams everywhere.", replies: [{ say: "I'll keep my eyes open." }] },
    },
  },
  mali: {
    name: "Mr. D'Souza",
    role: "looks after the park",
    lines: {
      start: {
        text: "Welcome to the bagh. Please walk on the grass. That is what it's for.",
        replies: [{ say: "Did you plant all this?", next: "plant" }, { say: "What's in flower?", next: "flower" }],
      },
      plant: { text: "I planted one neem. The birds did the rest. I only take the credit and the chai.", replies: [{ say: "What's in flower?", next: "flower" }, { say: "Fair deal." }] },
      flower: { text: "The gulmohar, all of it, all at once. No patience, that tree. Sit under it for a minute anyway.", replies: [{ say: "I'll find a bench." }] },
    },
  },
  chhotu: {
    name: "MC Chhotu",
    role: "rules the gully",
    lines: {
      start: {
        text: "Yo! You standing in the circle means you're next. Those are the rules. I made them.",
        replies: [{ say: "When does the cypher start?", next: "seven" }, { say: "Let's hear you first.", next: "verse" }, { say: "What's with the two radios?", next: "radios" }],
      },
      seven: { text: "Seven sharp, it's on the wall. Only the sun never goes down here, so it's always nearly seven. We just start.", replies: [{ say: "Who's performing?", next: "lineup" }, { say: "Okay, give me a beat.", next: "beat" }] },
      lineup: { text: "Me. Rafi Chacha on tapes, he only knows one volume. And the library next door on 'Shhh'. That's our hook now.", replies: [{ say: "Okay, give me a beat.", next: "beat" }, { say: "I'll be there at nearly seven." }] },
      beat: { text: "Beat's still loading, bhai. One day this whole place will play it. For now: clap.", replies: [{ say: "Let's hear you first.", next: "verse" }, { say: "I'll be back when it drops." }] },
      verse: { text: "Chai in my cup and the rain on the tin, whole world's round so I always begin. Small lane, big name, watch how I spin!", replies: [{ say: "Okay, that was cold.", next: "cold" }] },
      cold: { text: "Cold? It's thirty-four degrees. But thank you.", replies: [{ say: "Respect, Chhotu." }] },
      radios: { text: "East side, west side. They never got to make up. So I keep them in the same circle.", replies: [{ say: "That's a good way to remember them." }] },
    },
  },
  auntie: {
    name: "Meena Auntie",
    role: "roasts bhutta",
    lines: {
      start: {
        text: "Bhutta? Lemon, chilli, salt. No, there isn't a menu. That was the menu.",
        replies: [{ say: "I was hoping for a leg piece.", next: "leg" }, { say: "Extra chilli, please.", next: "chilli" }, { say: "What a view.", next: "view" }],
      },
      leg: { text: "At the dhaba? My cousin got one in 1998. There's a photo of it in their hall. Eat your bhutta.", replies: [{ say: "Extra chilli, please.", next: "chilli" }, { say: "In their hall?" }] },
      chilli: { text: "Brave. The water is right there, but it's for looking, not for drinking.", replies: [{ say: "Worth it." }] },
      view: { text: "Every evening is like this here. The sun has been setting since I opened the stall. Good for business.", replies: [{ say: "Extra chilli, please.", next: "chilli" }, { say: "I'll sit for a bit." }] },
    },
  },
  pinky: {
    name: "Pinky",
    role: "kite champion",
    lines: {
      start: {
        text: "Shh. The red one's mine. If you talk loudly it dives. That's science.",
        replies: [{ say: "Play chidiya ud with me?", next: "rules" }, { say: "(whisper) Teach me?", next: "teach" }, { say: "How many have you cut?", next: "cut" }],
      },
      rules: { text: "Finger on the ground. If I say something that flies, lift it. If it doesn't and you lift, you're out, and I tell everyone. Ready? Chidiya... UD!", replies: [{ say: "Finger up!", next: "ud1" }, { say: "Finger down.", next: "outBird" }] },
      ud1: { text: "Easy one. Patang... UD!", replies: [{ say: "Finger down.", next: "outKite" }, { say: "Finger up!", next: "ud2" }] },
      ud2: { text: "Faster! Taxi... UD!", replies: [{ say: "Finger up!", next: "outTaxi" }, { say: "Finger down.", next: "ud3" }] },
      ud3: { text: "Hmm. You're not bad. Raju's money... UD!", replies: [{ say: "Finger up!", next: "ud4" }, { say: "Finger down.", next: "outMoney" }] },
      ud4: { text: "Correct! It flew and nobody saw it again. Last one. Billi... UD!", replies: [{ say: "Finger down.", next: "ud5" }, { say: "Finger up!", next: "outCat" }] },
      ud5: { text: "You WIN! Nobody gets past the taxi! Okay, okay. You can say you're my friend. To people.", replies: [{ say: "Again!", next: "rules" }, { say: "An honour, Pinky." }] },
      outBird: { text: "OUT! It's a BIRD. It's in the NAME of the game!", replies: [{ say: "Again!", next: "rules" }, { say: "I panicked." }] },
      outKite: { text: "OUT! Look up! What do you think that is, a fish?", replies: [{ say: "Again!", next: "rules" }, { say: "Fair." }] },
      outTaxi: { text: "OUT! You've never sat with Salim Bhai. It doesn't even drive.", replies: [{ say: "Again!", next: "rules" }, { say: "He'd be hurt." }] },
      outMoney: { text: "OUT! It flew first, before anything else in this mohalla.", replies: [{ say: "Again!", next: "rules" }, { say: "Poor everyone." }] },
      outCat: { text: "OUT! It only falls. With style, but it falls.", replies: [{ say: "Again!", next: "rules" }, { say: "I've seen it fly." }] },
      teach: { text: "Step one: let go. Step two: don't really let go. That's all of it. That's life, my nani says.", replies: [{ say: "Your nani is wise." }] },
      cut: { text: "Forty-one this season. The banyan got two, but that doesn't count, it isn't even playing.", replies: [{ say: "(whisper) Teach me?", next: "teach" }, { say: "Go for forty-two." }] },
    },
  },
};
