import {
  BRANCHING_STORY_VERSION,
  FINISH_CHOICE_LABEL,
  type BranchingStory,
  type SceneNode,
  type StoryChoice,
} from "./branching-story";
import { STORY_LIBRARY_KEY, type StorageLike } from "./story-library";

/**
 * Made-up stories for local development, so the shelf and the book have
 * something to show without calling the story generator. They are seeded into
 * an empty library only — a reader's own stories are never touched.
 */

function scene(
  id: string,
  parentId: string | null,
  incomingDecision: string | null,
  mapLabel: string,
  text: string,
  choices: StoryChoice[] = [],
  isEnding = false
): SceneNode {
  return { id, parentId, incomingDecision, mapLabel, text, choices, isEnding };
}

function suggested(id: string, label: string, childId?: string): StoryChoice {
  return childId
    ? { id, label, source: "suggested", childId }
    : { id, label, source: "suggested" };
}

/** A finished story: two branches explored, one reaching an Ending. */
const dragonStory: BranchingStory = {
  version: BRANCHING_STORY_VERSION,
  id: "dummy-mia-crystal-castle",
  category: "magical-kingdom",
  title: "Mia and the Quest for the Crystal Castle",
  answers: {
    name: "Mia",
    age: "7",
    heroType: "Dragon Rider",
    sidekick: "Sir Fluffington",
    animal: "Dragon",
    color: "Sparkly Blue",
    power: "Talking to Dragons",
    food: "Cupcakes",
    fear: "Thunderstorms",
    dreamPlace: "Crystal Castle",
    item: "Glowing Amulet",
    quality: "Kindness",
  },
  rootNodeId: "mk-1",
  currentNodeId: "mk-4",
  nodes: {
    "mk-1": scene(
      "mk-1",
      null,
      null,
      "The whispering forest",
      "Mia tightened the strap of her Glowing Amulet and peered into the whispering forest. Somewhere beyond the trees stood the Crystal Castle, sparkling blue in the morning sun. Sir Fluffington, her fluffy and very serious sidekick, sniffed the air. \"Dragon,\" he announced. \"A sad one.\"",
      [
        suggested("mk-1-a", "Follow the sound of the sad dragon", "mk-2"),
        suggested("mk-1-b", "Take the sunny path to the castle", "mk-3"),
      ]
    ),
    "mk-2": scene(
      "mk-2",
      "mk-1",
      "Follow the sound of the sad dragon",
      "A dragon in the rain",
      "Deep in the forest, under a cloud that rained on nothing but him, sat a small dragon with sparkly blue scales. Thunder grumbled overhead, and Mia's knees wobbled — she did not love thunderstorms. But she used her gift for talking to dragons and asked, very gently, what was wrong. \"I lost my way home,\" sniffled the dragon. \"It's the Crystal Castle.\"",
      [
        suggested("mk-2-a", "Share a cupcake and offer a ride", "mk-4"),
        suggested("mk-2-b", "Use the amulet to chase the storm away"),
      ]
    ),
    "mk-3": scene(
      "mk-3",
      "mk-1",
      "Take the sunny path to the castle",
      "The sunny path",
      "The sunny path was warm and bright, and butterflies landed on Sir Fluffington's nose. But the further they walked, the quieter the forest became, until Mia realised the castle wasn't getting any closer at all. The path was looping back on itself.",
      [
        suggested("mk-3-a", "Climb a tall tree to look around"),
        suggested("mk-3-b", "Ask the butterflies for directions"),
      ]
    ),
    "mk-4": scene(
      "mk-4",
      "mk-2",
      "Share a cupcake and offer a ride",
      "Home to the castle",
      "The dragon gobbled the cupcake in one happy bite, and the rain cloud above him puffed away. Mia climbed onto his back, Sir Fluffington clinging to her scarf, and they soared over the treetops until the Crystal Castle rose before them, glittering like a thousand stars. The dragon's family came flying out to meet them. That night, the whole kingdom celebrated the kindest dragon rider it had ever known.",
      [],
      true
    ),
  },
  createdAt: "2026-12-28T09:12:00.000Z",
  updatedAt: "2026-12-28T09:31:00.000Z",
};

/** A story still in progress: the reader stopped partway through. */
const spaceStory: BranchingStory = {
  version: BRANCHING_STORY_VERSION,
  id: "dummy-leo-quiet-planet",
  category: "space-adventure",
  title: "Leo and the Planet That Hummed",
  answers: {
    name: "Leo",
    age: "9",
    heroType: "Astronaut",
    sidekick: "Bleep",
    animal: "Octopus",
    color: "Purple",
    power: "Super Speed",
    food: "Pizza",
    fear: "Darkness",
    dreamPlace: "Rings of Saturn",
    item: "Star Map",
    quality: "Curiosity",
  },
  rootNodeId: "sa-1",
  currentNodeId: "sa-3",
  nodes: {
    "sa-1": scene(
      "sa-1",
      null,
      null,
      "Landing on the quiet planet",
      "Leo's purple rocket touched down on a planet so quiet he could hear his own heartbeat. Bleep, his little robot, blinked nervously. \"Sensors say nobody lives here,\" Bleep beeped. But Leo's Star Map was glowing, and far across the dusty plain, something was blinking back at them in soft flashes of light.",
      [
        suggested("sa-1-a", "Race toward the blinking light", "sa-2"),
        suggested("sa-1-b", "Explore the dark cave nearby"),
      ]
    ),
    "sa-2": scene(
      "sa-2",
      "sa-1",
      "Race toward the blinking light",
      "The friend made of light",
      "With a burst of super speed, Leo zoomed across the plain, Bleep bouncing in his backpack. The light belonged to a creature shaped like an octopus, made entirely of shimmering stars. It didn't speak — it flashed. Leo's curiosity lit up: the flashes matched the patterns on his Star Map.",
      [
        suggested("sa-2-a", "Flash a message back with a torch", "sa-3"),
        suggested("sa-2-b", "Offer the creature a slice of pizza"),
      ]
    ),
    "sa-3": scene(
      "sa-3",
      "sa-2",
      "Flash a message back with a torch",
      "A message in the dark",
      "Leo clicked his torch on and off — hello — and the star-creature glowed so brightly that the whole planet began to hum. Then, one by one, the stars in the sky went out, and everything turned dark. Leo swallowed hard; darkness was the thing he liked least. But in the blackness, a path of tiny lights appeared at his feet, leading toward the horizon.",
      [
        suggested("sa-3-a", "Follow the path of lights"),
        suggested("sa-3-b", "Ask Bleep to switch on his headlights"),
      ]
    ),
  },
  createdAt: "2026-12-30T16:40:00.000Z",
  updatedAt: "2026-12-30T16:52:00.000Z",
};

/** A short finished story reached through a custom choice and a finish. */
const oceanStory: BranchingStory = {
  version: BRANCHING_STORY_VERSION,
  id: "dummy-ava-open-door",
  category: "ocean-quest",
  title: "Ava and the Door at the Bottom of the Sea",
  answers: {
    name: "Ava",
    age: "6",
    heroType: "Mermaid",
    sidekick: "Bubbles",
    animal: "Dolphin",
    color: "Golden",
    power: "Breathing Underwater",
    food: "Ice Cream",
    fear: "Loud Noises",
    dreamPlace: "Sunken City",
    item: "Magic Shell",
    quality: "Bravery",
  },
  rootNodeId: "oq-1",
  currentNodeId: "oq-3",
  nodes: {
    "oq-1": scene(
      "oq-1",
      null,
      null,
      "Down where the light runs out",
      "Ava flicked her golden tail and dived, with Bubbles the dolphin spinning beside her. Down where the light ran out, resting on the sand, stood a tall stone door — and it was open, just a crack. A soft song drifted out from the other side.",
      [
        suggested("oq-1-a", "Swim through the open door"),
        suggested("oq-1-b", "Knock politely first"),
        {
          id: "oq-1-c",
          label: "Hold the Magic Shell to the door and listen",
          source: "custom",
          childId: "oq-2",
        },
      ]
    ),
    "oq-2": scene(
      "oq-2",
      "oq-1",
      "Hold the Magic Shell to the door and listen",
      "The song in the shell",
      "Through the Magic Shell, the song became words: \"Lost, lost, the Sunken City's lost.\" Ava was brave, so she pushed the door wide. Beyond it lay a city of coral towers, empty and dim, with a single lantern waiting to be lit.",
      [
        suggested("oq-2-a", "Light the lantern"),
        suggested("oq-2-b", "Sing the song back to the city"),
        {
          id: "oq-2-c",
          label: FINISH_CHOICE_LABEL,
          source: "finish",
          childId: "oq-3",
        },
      ]
    ),
    "oq-3": scene(
      "oq-3",
      "oq-2",
      FINISH_CHOICE_LABEL,
      "The city wakes",
      "Ava sang the song back, and the lantern flickered to life all on its own. Light poured through the coral streets, and the sea-folk of the Sunken City swam home at last. They threw a party with golden ice cream, and Bubbles did seventeen somersaults in a row.",
      [],
      true
    ),
  },
  createdAt: "2026-12-31T10:05:00.000Z",
  updatedAt: "2026-12-31T10:20:00.000Z",
};

export const DUMMY_STORIES: readonly BranchingStory[] = [
  dragonStory,
  spaceStory,
  oceanStory,
];

/**
 * Writes the dummy stories into the library when it has never been written.
 * Returns true when it seeded. Any existing library — even an empty one the
 * reader cleared themselves — is left alone.
 */
export function seedDummyStories(storage: StorageLike): boolean {
  try {
    if (storage.getItem(STORY_LIBRARY_KEY) !== null) return false;
    storage.setItem(
      STORY_LIBRARY_KEY,
      JSON.stringify({
        version: BRANCHING_STORY_VERSION,
        stories: DUMMY_STORIES,
      })
    );
    return true;
  } catch {
    return false;
  }
}
