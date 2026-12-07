import { parseISO, differenceInCalendarDays } from "date-fns";

/**
 * "You can too": real and fictional people whose paths resemble yours. Everything below was read on 4 Dec 2026 and is
 * written in our own words, with the pages it came from. Two rules keep it honest:
 *  - ADHD is only attached to people who said it about themselves, in public.
 *  - ENTP and Enneagram 7w8 are community guesses (fans vote on them). They are labels, not facts, and each card says so.
 */
export const STORIES_CHECKED = "4 Dec 2026";

export type StoryTag = "entp7w8" | "minang" | "adhd" | "entp" | "7w8" | "fiction";
export type Source = { label: string; url: string };
export type Story = {
  id: string;
  name: string;
  kind: "real" | "fiction";
  /** One line: who this is. */
  line: string;
  tags: StoryTag[];
  /** Short paragraphs, our own words. */
  story: string[];
  /** What it could mean for you. This is our reading, not a claim about them. */
  lesson: string;
  /** Where the label (type, ADHD) comes from, and how sure it is. */
  label?: string;
  sources: Source[];
};

export const FILTERS: { id: "all" | StoryTag; label: string; hint: string }[] = [
  { id: "all", label: "All", hint: "Everyone, your two types first" },
  { id: "entp7w8", label: "ENTP + 7w8", hint: "Both of your types in one person. Start here" },
  { id: "minang", label: "Minang", hint: "People from Minangkabau" },
  { id: "adhd", label: "ADHD", hint: "People who said they have ADHD" },
  { id: "entp", label: "ENTP", hint: "Typed ENTP by the community" },
  { id: "7w8", label: "Enneagram 7w8", hint: "Typed 7w8 by the community" },
  { id: "fiction", label: "Fictional", hint: "Characters, not real people" },
];

const REAL_TYPING = "ENTP and 7w8 are fan-voted labels. jobcannon.io lists this person with them and says its typings are speculative and not endorsed by the person. Treat them as a mirror to look in, not a fact.";
const FICTION_TYPING = "Fans typed this character; the writers did not. Different sites disagree, so this is a conversation starter, not a fact.";

export const STORIES: Story[] = [
  /* ── ENTP + 7w8: priority ── */
  {
    id: "branson", name: "Richard Branson", kind: "real", line: "Founder of the Virgin Group", tags: ["entp7w8", "entp", "7w8", "adhd"],
    story: [
      "He did badly at school and left at 16 to start a youth magazine called Student. By his own telling his headmaster predicted he would end up in prison or a millionaire.",
      "The magazine struggled. Ads for cheap mail-order records in it did better, so in 1970 he turned that into a record business. That became Virgin. In 1984 he started Virgin Atlantic, and in 1992 he sold the music arm to fund the airline.",
      "Not everything worked: his rocket company, Virgin Orbit, filed for bankruptcy in 2023.",
    ],
    lesson: "The first idea does not have to be the one that works. Watch what people actually respond to, then move fast toward that. Your restlessness is a way of testing many ideas, as long as you keep the ones that pay off.",
    label: `${REAL_TYPING} Wikipedia says he has dyslexia and has talked openly about having ADHD.`,
    sources: [
      { label: "Encyclopedia.com: Richard Branson", url: "https://encyclopedia.com/education/economics-magazines/branson-richard" },
      { label: "Britannica: Richard Branson", url: "https://www.britannica.com/print/article/703487" },
      { label: "CNN timeline (Wral)", url: "https://www.wral.com/richard-branson-fast-facts/21509533/" },
      { label: "Wikipedia: Richard Branson", url: "https://wikiwand.com/en/articles/Richard_Branson" },
      { label: "jobcannon.io: famous ENTPs", url: "https://jobcannon.io/famous/by-type/entp" },
    ],
  },
  {
    id: "rdj", name: "Robert Downey Jr.", kind: "real", line: "Actor, the face of Iron Man", tags: ["entp7w8", "entp", "7w8"],
    story: [
      "He started acting as a child and was an Oscar nominee by 1992. Around then a substance problem and repeated trouble with the law overshadowed his work, and in 1999 he was sentenced to three years in prison.",
      "After an early release in 2000 he won a Golden Globe for a TV series, but the problems came back and he was arrested again. In 2003 he reportedly turned his life around and worked steadily.",
      "In 2008 he played Tony Stark in Iron Man and was nominated for an Oscar for Tropic Thunder. In 2023 he won an Oscar for Oppenheimer.",
    ],
    lesson: "A comeback can take more than one try. The first reset did not hold, the later one did, and the work that followed was the best of his career. Falling off your plan is not the end of the plan.",
    label: REAL_TYPING,
    sources: [{ label: "Britannica: Robert Downey, Jr.", url: "https://www.britannica.com/biography/Robert-Downey-Jr" }, { label: "jobcannon.io: famous ENTPs", url: "https://jobcannon.io/famous/by-type/entp" }],
  },
  {
    id: "sbc", name: "Sacha Baron Cohen", kind: "real", line: "Comedian and actor", tags: ["entp7w8", "entp", "7w8"],
    story: [
      "He became famous through characters he played in real interviews, Ali G, Borat and Bruno, using them to get politicians and celebrities to reveal themselves.",
      "He then moved to serious work: Golden Globes in 2007 and 2021, and a role in The Trial of the Chicago 7 in 2020.",
    ],
    lesson: "Your habit of arguing every side and playing with ideas is a real skill. He turned one odd talent into a career and then used it for serious work too.",
    label: REAL_TYPING,
    sources: [{ label: "Britannica: Sacha Baron Cohen", url: "https://www.britannica.com/biography/Sacha-Baron-Cohen" }, { label: "jobcannon.io: famous ENTPs", url: "https://jobcannon.io/famous/by-type/entp" }],
  },
  {
    id: "voltaire", name: "Voltaire", kind: "real", line: "French writer and thinker (1694 to 1778)", tags: ["entp7w8", "entp", "7w8"],
    story: [
      "Born in Paris in 1694, he became one of France's greatest writers. Britannica describes him as a fighter against tyranny, bigotry and cruelty.",
      "His tools were wit and satire. He believed progress comes from thinking critically and was not afraid to argue in public.",
    ],
    lesson: "Humour can carry a serious argument. If you are quick and funny, use it for something you care about, not only for winning the room.",
    label: REAL_TYPING,
    sources: [{ label: "Britannica: Voltaire", url: "https://www.britannica.com/biography/Voltaire" }, { label: "jobcannon.io: famous ENTPs", url: "https://jobcannon.io/famous/by-type/entp" }],
  },
  {
    id: "sparrow", name: "Captain Jack Sparrow", kind: "fiction", line: "Pirate in Pirates of the Caribbean (fictional)", tags: ["entp7w8", "entp", "7w8", "fiction"],
    story: [
      "He talks and improvises his way out of almost every trap, and chases goals that look impossible, like winning back his ship or finding the Fountain of Youth.",
      "Behind the show he sometimes surprises everyone with real courage.",
    ],
    lesson: "Quick thinking gets you into the room. What makes him a hero is that he also shows up when it counts. Pair your improvising with follow-through.",
    label: `${FICTION_TYPING} Many sites call him ENTP, and enneagramtest.com calls him 7w8.`,
    sources: [{ label: "Entoin: popular ENTP characters", url: "https://www.entoin.com/entertainment/entp-characters" }, { label: "EnneagramTest: Enneagram 7 characters", url: "https://enneagramtest.com/blog/enneagram-7-fictional-characters" }, { label: "jobcannon.io: Jack Sparrow", url: "https://jobcannon.io/personality-types/entp/famous-people/captain-jack-sparrow" }],
  },
  {
    id: "stark", name: "Tony Stark (Iron Man)", kind: "fiction", line: "Inventor in the Marvel films (fictional)", tags: ["entp7w8", "entp", "7w8", "fiction"],
    story: [
      "A brilliant, fast-talking inventor who starts as a self-centred playboy and, over the films, grows into someone who sacrifices for others.",
      "His mind is always busy with ideas to improve the future.",
    ],
    lesson: "Raw talent is the easy part. His story is about growing up while keeping the creativity. Ideas matter more when they serve people.",
    label: `${FICTION_TYPING} Boo lists him as 7w8 and several sites call him ENTP, but 16personalities argues he is an ENTJ.`,
    sources: [{ label: "Boo: 7w8 characters", url: "https://boo.world/database/7w8-characters" }, { label: "NeuroLaunch: ENTP characters", url: "https://neurolaunch.com/entp-personality-type-characters/" }, { label: "16Personalities: the ENTJ view", url: "https://www.16personalities.com/articles/i-am-iron-man-profile-of-a-turbulent-entj-avengers-personality-series" }],
  },

  /* ── ENTP (real) ── */
  {
    id: "feynman", name: "Richard Feynman", kind: "real", line: "Physicist and teacher (1918 to 1988)", tags: ["entp"],
    story: [
      "He shared the 1965 Nobel Prize in Physics for his work on how light and matter interact. He also reorganised and taught the introductory physics course at Caltech, which became the famous Feynman Lectures.",
      "In 1986, already ill, he served on the commission investigating the Challenger shuttle disaster and helped identify the cause, a faulty seal that failed in the cold.",
    ],
    lesson: "He was as proud of explaining things simply as of discovering them. Curiosity plus the ability to teach can take you into rooms you were not expected to be in.",
    label: "ENTP is a fan-voted label (jobcannon.io says its typings are speculative). It is not a fact about him.",
    sources: [{ label: "Britannica: Richard Feynman", url: "https://WWW.Britannica.com/print/article/205700" }, { label: "Nobel Prize: Richard Feynman", url: "https://www.nobelprize.org/prizes/physics/1965/feynman/" }, { label: "jobcannon.io: famous ENTPs", url: "https://jobcannon.io/famous/by-type/entp" }],
  },
  {
    id: "noah", name: "Trevor Noah", kind: "real", line: "Comedian, author and former host of The Daily Show", tags: ["entp"],
    story: [
      "Born in Johannesburg in 1984 to a Black Xhosa mother and a white Swiss father, at a time when his parents' relationship was illegal. His memoir is called Born a Crime.",
      "He started in South African comedy in the early 2000s, then in 2014 joined the American Daily Show and in 2015 took over from Jon Stewart as host.",
    ],
    lesson: "He built a world career out of the story of where he came from. Your own background is not something to hide before you go out; it is part of what makes you hard to copy.",
    label: "ENTP is a fan-voted label (jobcannon.io says its typings are speculative). Not a fact about him.",
    sources: [{ label: "Britannica: Trevor Noah", url: "https://www.britannica.com/biography/Trevor-Noah" }, { label: "Biography.com: Trevor Noah", url: "https://www.biography.com/people/trevor-noah" }, { label: "jobcannon.io: famous ENTPs", url: "https://jobcannon.io/famous/by-type/entp" }],
  },
  {
    id: "hoffman", name: "Reid Hoffman", kind: "real", line: "Co-founder of LinkedIn, investor and author", tags: ["entp"],
    story: ["He co-founded LinkedIn, a network for professionals, and became a venture capitalist and author."],
    lesson: "Connecting people is a business. If you like linking ideas and people together, that is a skill worth building on purpose.",
    label: "ENTP is a fan-voted label (jobcannon.io says its typings are speculative). Not a fact about him. Only a short description was read, so follow the link for his full story.",
    sources: [{ label: "jobcannon.io: famous ENTPs", url: "https://jobcannon.io/famous/by-type/entp" }],
  },

  /* ── Minang ── */
  {
    id: "hatta", name: "Mohammad Hatta", kind: "real", line: "Co-proclaimer of independence and first vice president", tags: ["minang"],
    story: [
      "Born in Bukittinggi in 1902 into a respected Muslim family. In 1922 he left for the Netherlands to study at the Rotterdam School of Commerce.",
      "While studying there he became deeply involved in the nationalist movement. Later he signed the 1945 proclamation of independence with Sukarno, became Indonesia's first vice president and was prime minister from 1948 to 1950.",
    ],
    lesson: "He went far away to learn, and brought what he learned home to build a country. Studying abroad is a loop, not a one-way trip.",
    sources: [{ label: "Wikipedia: Mohammad Hatta", url: "https://en.wikipedia.org/wiki/Mohammad_Hatta" }, { label: "EBSCO: Mohammad Hatta", url: "https://ebsco.com/research-starters/history/mohammad-hatta" }, { label: "Jakarta Post: Minang politicians", url: "https://www.thejakartapost.com/news/2020/02/10/who-s-who-among-indonesian-politicians-minang-descent.html" }, { label: "Britannica: Mohammad Hatta", url: "https://www.britannica.com/print/article/256918" }],
  },
  {
    id: "sjahrir", name: "Sutan Sjahrir", kind: "real", line: "Indonesia's first prime minister", tags: ["minang"],
    story: [
      "Born in 1909 in Padang Panjang to a Minangkabau family. He studied at the University of Amsterdam and later law at Leiden.",
      "He was prime minister from November 1945 to June 1947, was exiled by the Dutch colonial government, and was declared a National Hero of Indonesia.",
    ],
    lesson: "Kompas notes he adapted easily to new places, as many Minang who migrate do. Adapting fast is a strength you can use anywhere you land.",
    sources: [{ label: "Wikipedia: Sutan Sjahrir", url: "https://en.wikipedia.org/wiki/Sutan_Sjahrir" }, { label: "Kompas: Risking Life Principles for Bung Kecil", url: "https://www.kompas.id/baca/english/2017/03/09/risking-life-principles-for-bung-kecil" }],
  },
  {
    id: "salim", name: "Agus Salim", kind: "real", line: "Journalist, diplomat and foreign minister", tags: ["minang"],
    story: [
      "Born in 1884 in Koto Gadang. His father's attempt to win a government scholarship for him to study medicine in the Netherlands did not succeed.",
      "He did not stop. He became active in Sarekat Islam, worked as a journalist and diplomat, and was foreign minister in the late 1940s.",
    ],
    lesson: "He did not get the scholarship he wanted, and still became one of the most respected diplomats of his time. A rejection closes one route, not the destination. Keep applying, and keep building.",
    sources: [{ label: "Wikipedia: Agus Salim", url: "https://en.wikipedia.org/wiki/Agus_Salim" }, { label: "Jakarta Post: Minang politicians", url: "https://www.thejakartapost.com/news/2020/02/10/who-s-who-among-indonesian-politicians-minang-descent.html" }],
  },
  {
    id: "nurhayati", name: "Nurhayati Subakat", kind: "real", line: "Founder of Paragon, the company behind Wardah", tags: ["minang"],
    story: [
      "Born in Padang Panjang, she studied pharmacy at ITB (class of 1971) and was reported as the best graduate. She worked as a pharmacist in Padang, then in quality control at a cosmetics company in Jakarta.",
      "In 1985, with her husband, she started in a garage in Tangerang, making a shampoo called Putri. She first sold door to door, then focused on hair salons. In 1995 the company launched Wardah, a pioneer of halal cosmetics in Indonesia.",
      "In 2019 she became the first woman to receive an honorary doctorate from ITB.",
    ],
    lesson: "She began small with something she knew how to make well, and let customers show her where to focus. Science training plus a real product gave her a company.",
    sources: [{ label: "ITB: Nurhayati Subakat", url: "https://itb.ac.id/news/nurhayati-subakat-pharmacy-itb-alumni-success-give-halal-cosmetics-products/4445" }, { label: "Tatler Asia: Nurhayati Subakat", url: "https://www.tatlerasia.com/people/nurhayati-subakat-id?listId=386" }, { label: "WIPO: Beautifying the Muslim World", url: "https://www.wipo.int/en/web/ip-advantage/w/stories/beautifying-the-muslim-world-with-halal-cosmetics" }, { label: "Jakarta Post: Nurhayati Subakat", url: "https://www.thejakartapost.com/news/2019/06/24/executive-column-we-want-have-50-market-share-we-want-be-king.html" }, { label: "Detik: Nurhayati Subakat", url: "https://www.detik.com/edu/edutainment/d-5790449/sosok-nurhayati-subakat-perempuan-di-balik-wardah-dan-beasiswa-paragon" }],
  },

  /* ── ADHD (self-disclosed only) ── */
  {
    id: "neeleman", name: "David Neeleman", kind: "real", line: "Founder of JetBlue, Azul and other airlines", tags: ["adhd"],
    story: [
      "He has said that in his mid-thirties he diagnosed himself with ADD after his mother sent him a book, and later a doctor offered to diagnose him formally. He also has dyslexia.",
      "He founded several airlines, including WestJet, JetBlue, Azul and Breeze. In 2007, after an ice storm exposed JetBlue's weaknesses, the board pushed him out. He then started Azul in Brazil.",
      "By his own account ADHD made him a poor employee but a good entrepreneur. His advice is to surround yourself with people who can check your ideas and cover your weak spots.",
    ],
    lesson: "Many ideas and high energy are useful when someone helps you sort the best from the worst. Build that team around you.",
    label: "Self-disclosed: he has spoken about his ADHD in public interviews (Fortune and others).",
    sources: [{ label: "Fortune, 2008: JetBlue founder speaks out about his ADD", url: "https://fortune.com/2008/06/12/jetblue-founder-speaks-out-about-his-add/" }, { label: "Fortune, 2010: Behind the founder's new startup", url: "https://fortune.com/2010/07/13/behind-the-jetblue-founders-new-startup/" }, { label: "ADHD UK: David Neeleman", url: "https://adhduk.co.uk/2022/08/19/david-neeleman/" }, { label: "CFI: the high-flyer with ADHD", url: "https://cfi.co/latinamerica/2025/11/david-neeleman-the-high-flyer-with-adhd-how-a-restless-mind-revolutionised-air-travel/" }],
  },
  {
    id: "phelps", name: "Michael Phelps", kind: "real", line: "Olympic swimmer", tags: ["adhd"],
    story: ["He has spoken publicly about his ADHD diagnosis and is an advocate for ADHD and mental health care, including therapy and treatment."],
    lesson: "Talking openly and using proper support is a strength, not a weakness. Even at the top of a field, people use help.",
    label: "Self-disclosed: he has spoken about it publicly. Only a short description was read, so follow the link for more.",
    sources: [{ label: "BetterHelp: famous people with ADHD", url: "https://betterhelp.com/advice/adhd/successful-people-with-adhd-simone-biles-bill-gates-and-more" }],
  },
];

export const countFor = (id: "all" | StoryTag, list: Story[] = STORIES) => (id === "all" ? list.length : list.filter((s) => s.tags.includes(id)).length);

/** Stories for a filter. For "All" your two types come first, then the rest in written order. */
export function storiesFor(id: "all" | StoryTag, list: Story[] = STORIES): Story[] {
  const picked = id === "all" ? [...list] : list.filter((s) => s.tags.includes(id));
  const rank = (s: Story) => (s.tags.includes("entp7w8") ? 0 : 1);
  return picked.map((s, i) => ({ s, i })).sort((a, b) => rank(a.s) - rank(b.s) || a.i - b.i).map((x) => x.s);
}

/** A story that changes each day, taken from your two types first. */
export function storyOfTheDay(today: string, list: Story[] = STORIES): Story | undefined {
  const pool = list.filter((s) => s.tags.includes("entp7w8"));
  const from = pool.length ? pool : list;
  if (!from.length) return undefined;
  const n = differenceInCalendarDays(parseISO(today), parseISO("2026-01-01"));
  return from[((n % from.length) + from.length) % from.length];
}
