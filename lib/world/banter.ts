import type { NpcId } from "./dialogue";

/**
 * What neighbours say to each other when they think you are only passing. Pure text, like dialogue.ts.
 * The speakers take turns, starting with the first; `>` marks a line said with a wagging finger.
 */
export type Exchange = string[];

/** People with names, close enough to shout across to each other. */
export const FEUDS: { between: [NpcId, NpcId]; exchanges: Exchange[] }[] = [
  {
    between: ["presser", "florist"],
    exchanges: [
      ["> Gulabo! Somebody was in my kitchen last night. Who was it?", "Don't look at me! I sell flowers. I don't open cookers.", "Who said anything about a cooker?", "...Marigolds! Fresh marigolds!"],
      ["The gas was on, Gulabo. The cooker was on the gas.", "And empty! I looked!", "> So you WERE in my kitchen!", "I was passing. Through the window."],
      ["Three whistles, that cooker gave. Three! With nothing inside!", "> Maybe it was calling for help, Rekha."],
    ],
  },
  {
    between: ["potter", "cabbie"],
    exchanges: [
      ["> Salim Bhai! One more horn and I'm turning that taxi into a pot!", "That was a courtesy horn, Tai!", "The courtesy broke two cups."],
      ["Tai, has Raju come by? He owes me a fare.", "Twenty-five days ago he said he'd be back.", "He told me that too. Twenty-five days ago.", "It's always twenty-five days with him."],
    ],
  },
];

/** Any two people standing about together. */
export const CHATS: Exchange[] = [
  ["Your cooler kept me up all night.", "It kept me cool all night.", "It sounds like it's landing!"],
  ["Did you eat?", "I ate.", "What did you eat?", "Now you sound like my mother."],
  ["What time is it?", "Evening.", "It was evening when I asked yesterday."],
  ["I'm leaving in five minutes.", "You said that an hour ago.", "And I meant it."],
  ["Have you seen Raju?", "Which Raju?", "The one who doubles money.", "Ah. No. Has anyone?"],
  ["My son is moving to Canada.", "Sharma ji's sons went to Canada.", "Yes. Now everyone's son is going to Canada."],
  ["The dhaba had a leg piece today.", "Really?!", "They had. Then I ate it."],
  ["I've stopped drinking chai.", "Since when?", "Since this cup finished."],
  ["That cat took my lunch.", "Which cat?", "How many criminals do we have?"],
  ["Why is the shop shut?", "Lunch break.", "It was lunch break in the morning."],
  ["You know what your problem is?", "What?", "I'm asking. I forgot what I told you last time."],
  ["They say it's going to rain.", "Who says?", "The umbrella man."],
  ["Is your wifi working?", "It's YOUR wifi.", "So it isn't working."],
];

/** Two people passing on the road. */
export const PASSING: Exchange[] = [
  ["Ram Ram! All well?", "All well! You?", "Don't ask."],
  ["Arre! Come home sometime!", "You come home sometime!"],
  ["You still have my umbrella.", "It hasn't rained yet!"],
  ["Where to?", "Just round.", "Everyone's just round."],
  ["You owe me a chai!", "I owe you two!"],
];

/** You came too close to listen. */
export const PRIVATE = ["Yes? Can we help you?", "This is a private conversation. Mostly.", "Shh. Someone's listening.", "Do you want to sit down and take notes?"];
