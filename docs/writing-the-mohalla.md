# Writing the mohalla

How the signs, posters and people get their words. Read this before adding a joke.

> **Spoilers.** This page explains things the game never does.

## The idea

Mohalla should feel like a real Indian neighbourhood with an eccentric personality, not a meme museum. People should want to come back after they have found every reference.

## Rules

1. **One reference, one appearance.** The same meme never turns up in a second place.
2. **It belongs where it stands.** Tie a joke to a shop, an object or a person that makes sense of it.
3. **Local humour before viral humour.** A believable, silly advertisement stays funny for years.
4. **Let people find it.** Not every joke is obvious or at eye level.
5. **Some jokes do something.** A sign can lead to a person, a secret or a small game.
6. **Not everything is funny.** जनता MEDICAL STORE is just a medical store.
7. **Never explain it.** Not in the game, at least.

The mix to aim for: 40% original neighbourhood humour, 30% character and situation, 15% Indian pop culture, 15% hip-hop.

### Limits

- Posters show objects, never faces.
- No politicians.
- Annoyed neighbours tease. They are never abusive.
- Hip-hop is nodded to with a title, a name or a word or two. No logos, real recordings or long lyrics.
- No Emiway Bantai references, and that includes songs aimed at him.

### The meme list is closed

These were taken out and should stay out: looking like a wow, ₹10 वाला बिस्कुट, प्रशांत croissant, side smile, मोये मोये, 6 7, low cortisol, मिट्टी पाओ, कहना क्या चाहते हो, स्टार गैरेज, हेलो कौन बोल रहा है, जूस पिला दो.

## Hip-hop signs

Each is an ordinary sign for the spot it stands on, with a second meaning for fans.

| Sign | Where | For |
|---|---|---|
| रफ़्तार धीमी रखें | Hill Side, before the bridge | Raftaar |
| मुड़े तो घर, सीधे मौत | Hill Side, at the drop | Seedhe Maut |
| खट्टा FLOW | Sea Side soda stall | Seedhe Maut and KR$NA, "Khatta Flow" |
| असली अशोक: SLIM, SHADY | Park gate | Eminem |
| एक आदमी, इतनी POWER? | Tapri's electric pole | Kanye, "Power" |
| छुट्टा नहीं है / STILL I SEE NO CHANGE | The bus in Old Town | 2Pac, "Changes" |
| बैठ जाइए. PLEASE BE HUMBLE. | Bench by the cypher circle, Market | Kendrick, "HUMBLE." |
| कोहिनूर ज्वेलर्स | Market gully | DIVINE, "Kohinoor" |
| BIG DAWGS से सावधान | Old Town terrace | Hanumankind, "Big Dawgs" |
| NO CAP SALON | Old Town | KR$NA, "No Cap". टोपी पहनाना also means to con someone |
| पैसा DOUBLE, PROBLEM भी DOUBLE | A poster | Biggie, "Mo Money Mo Problems" |

The hip-hop references made of objects are listed in [plan.md](../plan.md).

## Running stories

Several people know a piece of each of these. Keep them consistent.

- **The kitchen.** Somebody was in Rekha Didi's kitchen, and the cooker on the gas was empty. Gulabo knows more than she should. Ask both.
- **Raju.** He doubles money. He owes nearly everyone, and nobody has seen him since. He always left "twenty-five days ago", whatever day you ask.
- **The leg piece.** Leg Piece Dhaba has always just run out.
- **The 7 o'clock cypher.** The sun never sets, so it is always nearly seven.

## How to add things

All paths are in `lib/world/`.

**A shop name.** Shops are placed in their district's file, such as `market.ts` or `oldtown.ts`. The name is a parameter of `home()`. Add `words: ["big line", "small line"]` to choose what is painted on a closed shutter.

**A wall ad.** Edit `NOTICES` in `parts.ts`. Walls take them in the order the houses are built, and there is one for each wall that has room. The cypher ad is third so that it lands beside the cypher circle, so check it if you reorder the list or add houses.

**A poster.** Three lists in `posters.ts` go together: the drawing goes in `POSTERS`, its position in `PRINT`, and its place on the walls in `WALL_POSTERS`. A reference goes into `WALL_POSTERS` once. The neighbours' own posters may repeat. If the sheet outgrows 14 posters, it adds a row by itself.

**A hip-hop sign.** These live together in `wordplay.ts`.

**A conversation.** Edit `dialogue.ts`. Each person opens on `start`. A reply with `next` leads to another line, and one without it ends the chat. Keep to three replies, or they crowd a phone screen.

**Something neighbours say to each other.** Edit `banter.ts`. Speakers take turns, and a line starting with `> ` comes with a wagging finger.

| List | Who says it |
|---|---|
| `FEUDS` | Two named people who shout across to each other |
| `CHATS` | Any two people standing or sitting together |
| `PASSING` | Two people who meet on the road |
| `PRIVATE` | Whoever catches you listening |

**A reaction to the player.** What gets noticed is in `notice.ts`, and the words are in `gossip.ts`.

**Lettering.** Signs use Yatra One. Look at new Hindi in the game, not only in the code: the font drops the dot in शांति, so the library is spelled शान्ति.

## Not built yet

- A playable round of gully cricket, where the first ball is a try ball
- Raju, as someone you can meet
