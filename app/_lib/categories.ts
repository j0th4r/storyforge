export type Question = {
  id: string;
  prompt: string;
  placeholder: string;
  type?: "text" | "number";
  /**
   * Tappable example answers shown as chips above the text field, so a child
   * who cannot yet spell can still answer. Tapping one fills the field; the
   * field itself stays open for a typed answer instead.
   */
  chips?: string[];
};

export type StoryPart =
  | { text: string }
  | { field: string };

export type Scene = {
  parts: StoryPart[];
};

export type Category = {
  slug: string;
  title: string;
  tagline: string;
  image: string;
  alt: string;
  comingSoon?: boolean;
  /**
   * The short premise handed to the narrator to fix the world and register of
   * this category's stories — where the story is set and what kind of story it
   * is. The one place a category's flavour reaches the generator; every
   * generated scene inherits it. A Coming Soon category has no setting yet.
   */
  setting: string;
  questions: Question[];
  storyTitle: (answers: Record<string, string>) => string;
  scenes: Scene[];
};

const t = (text: string): StoryPart => ({ text });
const f = (field: string): StoryPart => ({ field });

export const categories: Category[] = [
  {
    slug: "magical-kingdom",
    title: "Magical Kingdom",
    tagline: "Castles, dragons and a forest that whispers back.",
    image: "/illustrations/magical-kingdom.svg",
    alt: "A fairytale castle with orange towers and pink flags",
    setting: "a magical kingdom",
    questions: [
      {
        id: "name",
        prompt: "What's your name?",
        placeholder: "Your name",
      },
      {
        id: "age",
        prompt: "How old are you?",
        placeholder: "Your age",
        type: "number",
      },
      {
        id: "heroType",
        prompt: "What type of hero are you in this story?",
        placeholder: "e.g., knight, wizard, princess, dragon rider",
        chips: ["Knight", "Wizard", "Princess", "Dragon Rider"],
      },
      {
        id: "sidekick",
        prompt: "What's the name of your trusty sidekick?",
        placeholder: "e.g., Sir Fluffington, Luna, Sparky",
        chips: ["Sir Fluffington", "Luna", "Sparky", "Buttons"],
      },
      {
        id: "animal",
        prompt: "What's your favorite animal?",
        placeholder: "e.g., dragon, dolphin, owl",
        chips: ["Dragon", "Dolphin", "Owl", "Unicorn"],
      },
      {
        id: "color",
        prompt: "What's your favorite color?",
        placeholder: "e.g., sparkly blue, golden",
        chips: ["Sparkly Blue", "Golden", "Purple", "Rainbow"],
      },
      {
        id: "power",
        prompt: "What special power or skill do you have?",
        placeholder: "e.g., casting spells, talking to dragons, invisibility",
        chips: ["Casting Spells", "Talking to Dragons", "Invisibility", "Super Speed"],
      },
      {
        id: "food",
        prompt: "What's your favorite food?",
        placeholder: "e.g., pizza, cupcakes, tacos",
        chips: ["Pizza", "Cupcakes", "Tacos", "Ice Cream"],
      },
      {
        id: "fear",
        prompt: "What's one thing that scares you?",
        placeholder: "e.g., spiders, darkness, loud noises",
        chips: ["Spiders", "Darkness", "Loud Noises", "Thunderstorms"],
      },
      {
        id: "dreamPlace",
        prompt: "What's your dream place to visit?",
        placeholder: "e.g., crystal castle, enchanted garden, floating island",
        chips: ["Crystal Castle", "Enchanted Garden", "Floating Island", "Candy Kingdom"],
      },
      {
        id: "item",
        prompt: "What special item do you carry with you?",
        placeholder: "e.g., magic wand, enchanted sword, glowing amulet",
        chips: ["Magic Wand", "Enchanted Sword", "Glowing Amulet", "Invisibility Cloak"],
      },
      {
        id: "quality",
        prompt: "What's your best quality? (What makes you special?)",
        placeholder: "e.g., kindness, bravery, creativity, humor",
        chips: ["Kindness", "Bravery", "Creativity", "Humor"],
      },
    ],
    storyTitle: (a) => `${a.name} and the Quest for the ${a.dreamPlace}`,
    scenes: [
      {
        parts: [
          t("Once upon a time, in a kingdom wrapped in "),
          f("color"),
          t(" clouds, there lived a brave "),
          f("heroType"),
          t(" named "),
          f("name"),
          t(". Even though "),
          f("name"),
          t(" was only "),
          f("age"),
          t(
            " years old, everyone in the kingdom whispered about their amazing gift: "
          ),
          f("power"),
          t("!\n\nOne sunny morning, "),
          f("name"),
          t(" was sharing a plate of "),
          f("food"),
          t(" with their trusty sidekick, "),
          f("sidekick"),
          t(
            ", when a royal messenger burst through the castle doors. \"Help!\" the messenger cried. \"The magical "
          ),
          f("animal"),
          t(
            " that protects our kingdom has vanished! It was last seen flying toward the "
          ),
          f("dreamPlace"),
          t("!\""),
        ],
      },
      {
        parts: [
          f("name"),
          t(" grabbed their trusty "),
          f("item"),
          t(" and set off at once, with "),
          f("sidekick"),
          t(" bouncing along behind. The path to the "),
          f("dreamPlace"),
          t(
            " wound through the Whispering Woods, where the trees grew twisty and the shadows grew deep. Suddenly, "
          ),
          f("name"),
          t(
            " froze. Up ahead was the one thing that scared them most of all... "
          ),
          f("fear"),
          t("!\n\n\"I don't know if I can do this,\" "),
          f("name"),
          t(" whispered. But "),
          f("sidekick"),
          t(" gave an encouraging nudge, and "),
          f("name"),
          t(" remembered the special thing that made them who they were: "),
          f("quality"),
          t(". Taking a deep breath, "),
          f("name"),
          t(" raised the "),
          f("item"),
          t(" high, and it glowed a brilliant "),
          f("color"),
          t("! Using "),
          f("power"),
          t(", they cleared the path and marched bravely onward."),
        ],
      },
      {
        parts: [
          t("At last they reached the "),
          f("dreamPlace"),
          t(", and there was the magical "),
          f("animal"),
          t(" — stuck in a tangle of enchanted vines! With one more burst of "),
          f("power"),
          t(", "),
          f("name"),
          t(" set the "),
          f("animal"),
          t(" free. It let out a joyful cry and carried "),
          f("name"),
          t(" and "),
          f("sidekick"),
          t(
            " home on its back, soaring over the sparkling towers of the kingdom.\n\nThat night, the whole kingdom threw a feast with mountains of "
          ),
          f("food"),
          t(" in honor of the bravest "),
          f("heroType"),
          t(
            " in all the land. And from that day on, whenever anyone felt afraid, they remembered the "
          ),
          f("age"),
          t("-year-old hero whose "),
          f("quality"),
          t(" saved the kingdom. The end... or is it just the beginning?"),
        ],
      },
    ],
  },
  {
    slug: "forest-mystery",
    title: "Forest Mystery",
    tagline: "Something small is missing from the woods.",
    image: "/illustrations/forest-mystery.svg",
    alt: "A pine forest at dusk with fireflies and a magnifying glass",
    setting:
      "a gentle mystery in an enchanted forest, where the hero investigates and puts right something that has gone missing among the woods and its creatures",
    questions: [
      {
        id: "name",
        prompt: "What's your name?",
        placeholder: "Your name",
      },
      {
        id: "age",
        prompt: "How old are you?",
        placeholder: "Your age",
        type: "number",
      },
      {
        id: "heroType",
        prompt: "What type of hero are you in this story?",
        placeholder: "e.g., detective, forest ranger, nature guardian",
        chips: ["Detective", "Forest Ranger", "Nature Guardian", "Explorer"],
      },
      {
        id: "sidekick",
        prompt: "What's the name of your trusty sidekick?",
        placeholder: "e.g., Whiskers, Oakley, Fern",
        chips: ["Whiskers", "Oakley", "Fern", "Pip"],
      },
      {
        id: "animal",
        prompt: "What's your favorite animal?",
        placeholder: "e.g., dragon, dolphin, owl",
        chips: ["Owl", "Fox", "Deer", "Rabbit"],
      },
      {
        id: "color",
        prompt: "What's your favorite color?",
        placeholder: "e.g., sparkly blue, golden",
        chips: ["Mossy Green", "Golden", "Sky Blue", "Berry Red"],
      },
      {
        id: "power",
        prompt: "What special power or skill do you have?",
        placeholder: "e.g., tracking, super hearing, talking to plants",
        chips: ["Tracking", "Super Hearing", "Talking to Plants", "Night Vision"],
      },
      {
        id: "food",
        prompt: "What's your favorite food?",
        placeholder: "e.g., pizza, cupcakes, tacos",
        chips: ["Pizza", "Cupcakes", "Tacos", "Berries"],
      },
      {
        id: "fear",
        prompt: "What's one thing that scares you?",
        placeholder: "e.g., spiders, darkness, loud noises",
        chips: ["Spiders", "Darkness", "Loud Noises", "Getting Lost"],
      },
      {
        id: "dreamPlace",
        prompt: "What's your dream place to visit?",
        placeholder: "e.g., treehouse village, secret clearing, fairy grove",
        chips: ["Treehouse Village", "Secret Clearing", "Fairy Grove", "Hidden Waterfall"],
      },
      {
        id: "item",
        prompt: "What special item do you carry with you?",
        placeholder: "e.g., magnifying glass, magic compass, mystery book",
        chips: ["Magnifying Glass", "Magic Compass", "Mystery Book", "Lantern"],
      },
      {
        id: "quality",
        prompt: "What's your best quality? (What makes you special?)",
        placeholder: "e.g., kindness, bravery, creativity, humor",
        chips: ["Kindness", "Bravery", "Creativity", "Humor"],
      },
    ],
    storyTitle: () => "",
    scenes: [],
  },
  {
    slug: "space-adventure",
    title: "Space Adventure",
    tagline: "A quiet planet, and a friend who speaks in light.",
    image: "/illustrations/space-adventure.svg",
    alt: "Doodles of astronauts, rockets, planets, and stars",
    setting:
      "a gentle space adventure among the stars and quiet planets, where the hero explores the cosmos and befriends the wonders and creatures they meet out in the dark",
    questions: [
      {
        id: "name",
        prompt: "What's your name?",
        placeholder: "Your name",
      },
      {
        id: "age",
        prompt: "How old are you?",
        placeholder: "Your age",
        type: "number",
      },
      {
        id: "heroType",
        prompt: "What type of hero are you in this story?",
        placeholder: "e.g., space explorer, alien ambassador, robot pilot",
        chips: ["Space Explorer", "Alien Ambassador", "Robot Pilot", "Astronaut"],
      },
      {
        id: "sidekick",
        prompt: "What's the name of your trusty sidekick?",
        placeholder: "e.g., Zorp, Stella, Beep-Boop",
        chips: ["Zorp", "Stella", "Beep-Boop", "Comet"],
      },
      {
        id: "animal",
        prompt: "What's your favorite animal?",
        placeholder: "e.g., dragon, dolphin, owl",
        chips: ["Dragon", "Dolphin", "Owl", "Puppy"],
      },
      {
        id: "color",
        prompt: "What's your favorite color?",
        placeholder: "e.g., sparkly blue, golden",
        chips: ["Sparkly Blue", "Golden", "Purple", "Rainbow"],
      },
      {
        id: "power",
        prompt: "What special power or skill do you have?",
        placeholder: "e.g., teleportation, speaking all languages, super speed",
        chips: ["Teleportation", "Speaking All Languages", "Super Speed", "Flight"],
      },
      {
        id: "food",
        prompt: "What's your favorite food?",
        placeholder: "e.g., pizza, cupcakes, tacos",
        chips: ["Pizza", "Cupcakes", "Tacos", "Ice Cream"],
      },
      {
        id: "fear",
        prompt: "What's one thing that scares you?",
        placeholder: "e.g., spiders, darkness, loud noises",
        chips: ["Spiders", "Darkness", "Loud Noises", "The Unknown"],
      },
      {
        id: "dreamPlace",
        prompt: "What's your dream place to visit?",
        placeholder: "e.g., rainbow nebula, crystal planet, space station",
        chips: ["Rainbow Nebula", "Crystal Planet", "Space Station", "Distant Moon"],
      },
      {
        id: "item",
        prompt: "What special item do you carry with you?",
        placeholder: "e.g., laser compass, star map, anti-gravity boots",
        chips: ["Laser Compass", "Star Map", "Anti-Gravity Boots", "Jetpack"],
      },
      {
        id: "quality",
        prompt: "What's your best quality? (What makes you special?)",
        placeholder: "e.g., kindness, bravery, creativity, humor",
        chips: ["Kindness", "Bravery", "Creativity", "Humor"],
      },
    ],
    storyTitle: () => "",
    scenes: [],
  },
  {
    slug: "ocean-quest",
    title: "Ocean Quest",
    tagline: "Down where the light runs out, a door is open.",
    image: "/illustrations/ocean-quest.svg",
    alt: "A cheerful underwater scene full of fish, turtles, and an octopus",
    setting:
      "a gentle undersea quest, where the hero journeys through sunlit reefs and deep-water wonders to help the ocean and its creatures and discover what lies beyond an open door in the deep",
    questions: [
      {
        id: "name",
        prompt: "What's your name?",
        placeholder: "Your name",
      },
      {
        id: "age",
        prompt: "How old are you?",
        placeholder: "Your age",
        type: "number",
      },
      {
        id: "heroType",
        prompt: "What type of hero are you in this story?",
        placeholder: "e.g., mermaid, submarine captain, dolphin trainer",
        chips: ["Mermaid", "Submarine Captain", "Dolphin Trainer", "Deep-Sea Explorer"],
      },
      {
        id: "sidekick",
        prompt: "What's the name of your trusty sidekick?",
        placeholder: "e.g., Bubbles, Captain Fin, Coral",
        chips: ["Bubbles", "Captain Fin", "Coral", "Pearl"],
      },
      {
        id: "animal",
        prompt: "What's your favorite animal?",
        placeholder: "e.g., dragon, dolphin, owl",
        chips: ["Dolphin", "Sea Turtle", "Whale", "Octopus"],
      },
      {
        id: "color",
        prompt: "What's your favorite color?",
        placeholder: "e.g., sparkly blue, golden",
        chips: ["Sparkly Blue", "Golden", "Coral Pink", "Sea Green"],
      },
      {
        id: "power",
        prompt: "What special power or skill do you have?",
        placeholder: "e.g., breathing underwater, talking to sea creatures, super swimming",
        chips: ["Breathing Underwater", "Talking to Sea Creatures", "Super Swimming", "Glowing in the Dark"],
      },
      {
        id: "food",
        prompt: "What's your favorite food?",
        placeholder: "e.g., pizza, cupcakes, tacos",
        chips: ["Pizza", "Cupcakes", "Tacos", "Seaweed Snacks"],
      },
      {
        id: "fear",
        prompt: "What's one thing that scares you?",
        placeholder: "e.g., spiders, darkness, loud noises",
        chips: ["Spiders", "Darkness", "Loud Noises", "Deep Water"],
      },
      {
        id: "dreamPlace",
        prompt: "What's your dream place to visit?",
        placeholder: "e.g., coral reef city, underwater volcano, pearl palace",
        chips: ["Coral Reef City", "Underwater Volcano", "Pearl Palace", "Sunken Ship"],
      },
      {
        id: "item",
        prompt: "What special item do you carry with you?",
        placeholder: "e.g., magic shell, diving helmet, trident",
        chips: ["Magic Shell", "Diving Helmet", "Trident", "Pearl Compass"],
      },
      {
        id: "quality",
        prompt: "What's your best quality? (What makes you special?)",
        placeholder: "e.g., kindness, bravery, creativity, humor",
        chips: ["Kindness", "Bravery", "Creativity", "Humor"],
      },
    ],
    storyTitle: () => "",
    scenes: [],
  },
  {
    slug: "superhero-city",
    title: "Superhero City",
    tagline: "The city needs someone brave. You are nearby.",
    image: "/illustrations/superhero-city.svg",
    alt: "A caped hero flying over a sunny city skyline",
    setting:
      "a bright, sunny superhero city, where the hero uses their powers to help neighbors and keep the day safe — cheerful action and everyday rescues, never grim peril",
    questions: [
      {
        id: "name",
        prompt: "What's your name?",
        placeholder: "Your name",
      },
      {
        id: "age",
        prompt: "How old are you?",
        placeholder: "Your age",
        type: "number",
      },
      {
        id: "heroType",
        prompt: "What type of hero are you in this story?",
        placeholder: "e.g., superhero, sidekick, inventor",
        chips: ["Superhero", "Sidekick", "Inventor", "Caped Crusader"],
      },
      {
        id: "sidekick",
        prompt: "What's the name of your trusty sidekick?",
        placeholder: "e.g., Thunder Paws, Blaze, Comet",
        chips: ["Thunder Paws", "Blaze", "Comet", "Bolt"],
      },
      {
        id: "animal",
        prompt: "What's your favorite animal?",
        placeholder: "e.g., dragon, dolphin, owl",
        chips: ["Dragon", "Dolphin", "Owl", "Falcon"],
      },
      {
        id: "color",
        prompt: "What's your favorite color?",
        placeholder: "e.g., sparkly blue, golden",
        chips: ["Sparkly Blue", "Golden", "Crimson", "Electric Green"],
      },
      {
        id: "power",
        prompt: "What special power or skill do you have?",
        placeholder: "e.g., super strength, flying, laser vision",
        chips: ["Super Strength", "Flying", "Laser Vision", "Super Speed"],
      },
      {
        id: "food",
        prompt: "What's your favorite food?",
        placeholder: "e.g., pizza, cupcakes, tacos",
        chips: ["Pizza", "Cupcakes", "Tacos", "Ice Cream"],
      },
      {
        id: "fear",
        prompt: "What's one thing that scares you?",
        placeholder: "e.g., spiders, darkness, loud noises",
        chips: ["Spiders", "Darkness", "Loud Noises", "Heights"],
      },
      {
        id: "dreamPlace",
        prompt: "What's your dream place to visit?",
        placeholder: "e.g., secret headquarters, rooftop garden, hero hall",
        chips: ["Secret Headquarters", "Rooftop Garden", "Hero Hall", "Sky Tower"],
      },
      {
        id: "item",
        prompt: "What special item do you carry with you?",
        placeholder: "e.g., cape, mask, utility belt",
        chips: ["Cape", "Mask", "Utility Belt", "Grappling Hook"],
      },
      {
        id: "quality",
        prompt: "What's your best quality? (What makes you special?)",
        placeholder: "e.g., kindness, bravery, creativity, humor",
        chips: ["Kindness", "Bravery", "Creativity", "Humor"],
      },
    ],
    storyTitle: () => "",
    scenes: [],
  },
];

export function getCategory(slug: string): Category | undefined {
  return categories.find((c) => c.slug === slug);
}
