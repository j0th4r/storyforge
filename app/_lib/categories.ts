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
  /**
   * Whether this question can be left blank via "Sparkle will pick one".
   * `name` and `age` are never skippable; every other question is, so the
   * questionnaire cannot block a pre-fluent reader from reaching the story.
   */
  skippable?: boolean;
};

export type StoryPart =
  | { text: string }
  | { field: string };

export type Scene = {
  image: string;
  alt: string;
  parts: StoryPart[];
};

export type Category = {
  slug: string;
  title: string;
  tagline: string;
  emoji: string;
  image: string;
  alt: string;
  tint: string;
  comingSoon?: boolean;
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
    tagline: "Castles, dragons, and enchanted forests await!",
    emoji: "🏰",
    image: "/illustrations/magical-kingdom.svg",
    alt: "A fairytale castle with orange towers and pink flags",
    tint: "bg-purple-100",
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
        skippable: true,
      },
      {
        id: "sidekick",
        prompt: "What's the name of your trusty sidekick?",
        placeholder: "e.g., Sir Fluffington, Luna, Sparky",
        chips: ["Sir Fluffington", "Luna", "Sparky", "Buttons"],
        skippable: true,
      },
      {
        id: "animal",
        prompt: "What's your favorite animal?",
        placeholder: "e.g., dragon, dolphin, owl",
        chips: ["Dragon", "Dolphin", "Owl", "Unicorn"],
        skippable: true,
      },
      {
        id: "color",
        prompt: "What's your favorite color?",
        placeholder: "e.g., sparkly blue, golden",
        chips: ["Sparkly Blue", "Golden", "Purple", "Rainbow"],
        skippable: true,
      },
      {
        id: "power",
        prompt: "What special power or skill do you have?",
        placeholder: "e.g., casting spells, talking to dragons, invisibility",
        chips: ["Casting Spells", "Talking to Dragons", "Invisibility", "Super Speed"],
        skippable: true,
      },
      {
        id: "food",
        prompt: "What's your favorite food?",
        placeholder: "e.g., pizza, cupcakes, tacos",
        chips: ["Pizza", "Cupcakes", "Tacos", "Ice Cream"],
        skippable: true,
      },
      {
        id: "fear",
        prompt: "What's one thing that scares you?",
        placeholder: "e.g., spiders, darkness, loud noises",
        chips: ["Spiders", "Darkness", "Loud Noises", "Thunderstorms"],
        skippable: true,
      },
      {
        id: "dreamPlace",
        prompt: "What's your dream place to visit?",
        placeholder: "e.g., crystal castle, enchanted garden, floating island",
        chips: ["Crystal Castle", "Enchanted Garden", "Floating Island", "Candy Kingdom"],
        skippable: true,
      },
      {
        id: "item",
        prompt: "What special item do you carry with you?",
        placeholder: "e.g., magic wand, enchanted sword, glowing amulet",
        chips: ["Magic Wand", "Enchanted Sword", "Glowing Amulet", "Invisibility Cloak"],
        skippable: true,
      },
      {
        id: "quality",
        prompt: "What's your best quality? (What makes you special?)",
        placeholder: "e.g., kindness, bravery, creativity, humor",
        chips: ["Kindness", "Bravery", "Creativity", "Humor"],
        skippable: true,
      },
    ],
    storyTitle: (a) => `${a.name} and the Quest for the ${a.dreamPlace}`,
    scenes: [
      {
        image: "/illustrations/magical-kingdom.svg",
        alt: "A fairytale castle with orange towers and pink flags",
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
        image: "/illustrations/scene-dragon.svg",
        alt: "A great red dragon spreading its wings",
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
        image: "/illustrations/cloud-castle.svg",
        alt: "A golden castle floating on a fluffy cloud in a blue sky",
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
    tagline: "Solve mysteries in the whispering woods!",
    emoji: "🌲",
    image: "/illustrations/forest-mystery.svg",
    alt: "A pine forest at dusk with fireflies and a magnifying glass",
    tint: "bg-emerald-100",
    comingSoon: true,
    questions: [],
    storyTitle: () => "",
    scenes: [],
  },
  {
    slug: "space-adventure",
    title: "Space Adventure",
    tagline: "Explore distant planets and meet alien friends!",
    emoji: "🚀",
    image: "/illustrations/space-adventure.svg",
    alt: "Doodles of astronauts, rockets, planets, and stars",
    tint: "bg-sky-100",
    comingSoon: true,
    questions: [],
    storyTitle: () => "",
    scenes: [],
  },
  {
    slug: "ocean-quest",
    title: "Ocean Quest",
    tagline: "Dive deep and discover underwater treasures!",
    emoji: "🌊",
    image: "/illustrations/ocean-quest.svg",
    alt: "A cheerful underwater scene full of fish, turtles, and an octopus",
    tint: "bg-cyan-100",
    comingSoon: true,
    questions: [],
    storyTitle: () => "",
    scenes: [],
  },
  {
    slug: "superhero-city",
    title: "Superhero City",
    tagline: "Save the day with amazing powers!",
    emoji: "🦸",
    image: "/illustrations/superhero-city.svg",
    alt: "A caped hero flying over a sunny city skyline",
    tint: "bg-blue-100",
    comingSoon: true,
    questions: [],
    storyTitle: () => "",
    scenes: [],
  },
];

export function getCategory(slug: string): Category | undefined {
  return categories.find((c) => c.slug === slug);
}
