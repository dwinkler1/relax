// Card builders and the session recipe. A card is { el, start(pal), stop() }:
// start runs when the card glides in, stop when it has left.

import { timely, h, pick, rgba, shell } from "./dom.js";
import { sound } from "./audio.js";
import { GAMES, canvasCard } from "./games.js";

// ---------- breathing and body ----------

// Each phase: [label, seconds, orb scale from, orb scale to]. Optional fields:
// kicker replaces "breathe"; lines shows one sentence per full cycle; hum plays
// a steady tone to hum along with; air: false turns off the breath sound.
// intro is the instruction: it sits under the title for the whole card. Every
// card waits LEAD seconds before its first phase, with the orb still, so the
// instruction can be read first; lead overrides the wait.
const LEAD = 3;
const SMALL = 0.55;
const SKIP_HOLD = "skip the hold if it is uncomfortable";
const BREATHS = {
  box: {
    title: "Box breath",
    intro: "four counts each side",
    hint: SKIP_HOLD,
    phases: [
      ["breathe in", 4, SMALL, 1],
      ["hold", 4, 1, 1],
      ["breathe out", 4, 1, SMALL],
      ["rest", 4, SMALL, SMALL],
    ],
  },
  even: {
    title: "Even breath",
    intro: "five in, five out",
    phases: [
      ["breathe in", 5, SMALL, 1],
      ["breathe out", 5, 1, SMALL],
    ],
  },
  sigh: {
    title: "Double-inhale sigh",
    intro: "two breaths in, one long breath out",
    hint: "keep it gentle · if you feel light-headed, breathe normally",
    phases: [
      ["breathe in", 3, SMALL, 0.88],
      ["sip a little more air", 1, 0.88, 1],
      ["long breath out", 6, 1, SMALL],
    ],
  },
  // Each instruction stands still for 1 s before its 5 s count begins, so it
  // can be read first; with the 2 s lead, the first one gets 3 s.
  tense: {
    title: "Tense and let go",
    kicker: "body",
    air: false,
    lead: 2,
    intro: "tense for five seconds, then let go",
    hint: "about half strength · skip any part that hurts",
    phases: [
      ["make two fists", 1, 1, 1],
      ["make two fists", 5, 1, 0.6],
      ["let go", 15, 0.6, 1],
      ["lift your shoulders", 1, 1, 1],
      ["lift your shoulders", 5, 1, 0.6],
      ["let go", 15, 0.6, 1],
      ["scrunch your face", 1, 1, 1],
      ["scrunch your face", 5, 1, 0.6],
      ["let go", 15, 0.6, 1],
    ],
  },
  long: {
    title: "Long exhale",
    intro: "four in, six out",
    phases: [
      ["breathe in", 4, SMALL, 1],
      ["let it go", 6, 1, SMALL],
    ],
  },
  478: {
    title: "Four, seven, eight",
    intro: "in four, hold seven, out eight",
    hint: SKIP_HOLD,
    phases: [
      ["breathe in", 4, SMALL, 1],
      ["hold", 7, 1, 1],
      ["breathe out", 8, 1, SMALL],
    ],
  },
  hum: {
    title: "Hum along",
    hum: true,
    intro: "breathe in, then hum the breath out",
    hint: "hum only as long as is comfortable",
    phases: [
      ["in through the nose", 4, SMALL, 1],
      ["hum out", 8, 1, SMALL],
    ],
  },
  kindness: {
    title: "Widening kindness",
    intro: "one wish with each breath",
    hint: "loving-kindness (metta), a Buddhist practice",
    phases: [
      ["breathe in", 4, SMALL, 1],
      ["breathe out", 6, 1, SMALL],
    ],
    lines: [
      "May I be at ease tonight.",
      "May someone I love be at ease.",
      "May someone I barely know be at ease.",
      "May everyone still awake be at ease.",
    ],
  },
};
const EARLY_BREATHS = ["box", "even", "sigh", "tense"].map((k) => BREATHS[k]);
const LATE_BREATHS = ["long", "478", "hum", "kindness"].map((k) => BREATHS[k]);

function breath({
  title,
  hint,
  phases,
  kicker = "breathe",
  lines,
  hum,
  air = true,
  lead = LEAD,
  intro,
}) {
  const total = phases.reduce((s, p) => s + p[1], 0);
  const orb = h("div", { class: "orb" });
  const label = h("div", { class: "phase" });
  const say = h("p", { class: "say" });
  const el = shell(
    { kicker, title, hint, sub: intro },
    h(
      "div",
      { class: "breath" },
      h("div", { class: "halo" }, orb),
      label,
      ...(lines ? [say] : []),
    ),
  );
  let raf, t0, shown, said;

  function frame(now) {
    const since = (now - t0) / 1000;
    const elapsed = Math.max(0, since - lead);
    let t = elapsed % total;
    let i = 0;
    while (t > phases[i][1]) t -= phases[i++][1];
    const [text, secs, from, to] = phases[i];
    const p = (1 - Math.cos((Math.PI * t) / secs)) / 2; // ease in and out of each phase
    const scale = from + (to - from) * p;
    orb.style.transform = `scale(${scale})`;
    if (air) sound.breath((scale - SMALL) / (1 - SMALL)); // a soft rush of air that follows the orb
    // During the wait a card that opens on a still phase shows that phase's
    // instruction; one that opens on a breath shows "ready", so nobody starts early.
    const words =
      since < lead && phases[0][2] !== phases[0][3] ? "ready" : text;
    if (shown !== words) {
      // fade only when the words change, not on every phase
      shown = words;
      label.textContent = timely(words);
      label.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900 });
    }
    const cycle = Math.floor(elapsed / total);
    if (lines && said !== cycle) {
      // one sentence stays up for a whole breath
      said = cycle;
      say.textContent = timely(lines[cycle % lines.length]);
      say.animate([{ opacity: 0 }, { opacity: 0.85 }], { duration: 1800 });
    }
    raf = requestAnimationFrame(frame);
  }

  return {
    el,
    start() {
      t0 = performance.now();
      shown = null;
      said = -1;
      if (hum) sound.hum(true);
      raf = requestAnimationFrame(frame);
    },
    stop() {
      cancelAnimationFrame(raf);
      if (hum) sound.hum(false);
      if (air) sound.breath(0);
    },
  };
}

// ---------- text meditations ----------

const TEXTS = [
  {
    title: "Arrive",
    lines: [
      "You don’t have to catch up on anything here.",
      "Feel the weight of the phone in your hand.",
      "Now the weight of the hand itself.",
      "Let your shoulders drop a little.",
      "That is enough for this minute.",
    ],
  },
  {
    title: "Four small things",
    lines: [
      "Find one thing you can see that is not a screen.",
      "One sound, near or far.",
      "One place where your body rests on something soft.",
      "One slow breath through the nose.",
      "You are here. That is the whole task.",
    ],
  },
  {
    title: "Soften",
    lines: [
      "Unclench your jaw.",
      "Let your tongue rest.",
      "Loosen the space between your eyebrows.",
      "Let your belly be round.",
      "Nothing needs holding right now.",
    ],
  },
  {
    title: "One good thing",
    lines: [
      "Think of one small good thing from today.",
      "It can be very small. A warm drink. A kind word.",
      "Stay with it for one breath.",
      "Carry it with you from here.",
    ],
  },
  {
    title: "Let it pass",
    lines: [
      "A thought is arriving. Let it.",
      "You don’t have to follow it.",
      "Watch it drift by like a cloud at dusk.",
      "Another will come. That is fine too.",
    ],
  },
  {
    title: "Only this hour",
    hint: "after Marcus Aurelius",
    lines: [
      "Your mind is carrying the whole week at once.",
      "Put it down.",
      "Ask only: what, in this hour, can I not bear?",
      "Often the answer is nothing.",
      "The rest has not arrived.",
    ],
  },
  {
    title: "The quiet place",
    hint: "after Marcus Aurelius",
    lines: [
      "People look for peace at the sea, or in the hills.",
      "You carry a quieter place than those.",
      "It is the part of you that watches and chooses.",
      "Little reaches it without your leave.",
      "You can go there now.",
    ],
  },
  {
    title: "The second arrow",
    hint: "from an early Buddhist teaching, the Sallatha Sutta",
    lines: [
      "Something hurt today. That was the first arrow.",
      "The second is what we add: the replaying, the blame, the why me.",
      "The first one you could not dodge.",
      "The second you can set down, at least for tonight.",
    ],
  },
  {
    title: "The empty boat",
    hint: "after the Zhuangzi, chapter 20",
    lines: [
      "A boat drifts across the river and bumps into yours.",
      "If it is empty, you push off and carry on.",
      "If someone is in it, you shout.",
      "The bump was the same.",
      "Cross tomorrow a little emptier yourself.",
    ],
  },
  {
    title: "Kind to yourself",
    hint: "self-compassion break",
    more: "https://ggia.berkeley.edu/practice/self_compassion_break",
    lines: [
      "This is a hard moment.",
      "Hard moments are part of being a person. Others feel this too.",
      "Rest a hand somewhere comforting, if you like.",
      "What would you say to a friend who felt this way?",
      "Say that to yourself.",
    ],
  },
  {
    title: "Riding the urge",
    hint: "urge surfing",
    more: "https://healthy.kaiserpermanente.org/health-wellness/health-encyclopedia/he.learning-about-urge-surfing.aco0045",
    lines: [
      "There may be a pull right now, to check something or scroll on.",
      "Where do you feel it in your body?",
      "An urge rises like a wave, peaks, and passes.",
      "You do not have to fight it or obey it. Just watch it move.",
    ],
  },
  {
    title: "One slow sigh",
    hint: "one or two is plenty",
    lines: [
      "Let your shoulders drop.",
      "One deep breath in, a little deeper than usual.",
      "Let it out slowly, like a sigh.",
      "Breathe however you like now.",
    ],
  },
];

const LINE_GAP = 4200; // ms between lines, slower than reading speed on purpose
const QUESTION_GAP = 7000; // questions get longer, so there is time to answer inwardly

const LEAD_HOLD = 9000; // ms the framing question stands alone before the rest begins

// lead: an opening question that frames the card; ease: a line saying it is
// fine if nothing comes up. Both appear before the numbered lines. more: a
// page that explains the skill, opened from the footer.
function text(
  { title, lines, hint = "", lead, ease, more },
  kicker = "read slowly",
  gap = LINE_GAP,
) {
  const intro = lead
    ? [h("p", { class: "lead" }, lead), h("p", { class: "ease" }, ease)]
    : [];
  const ps = lines.map((l) => h("p", {}, l));
  const el = shell(
    { kicker, title, hint },
    h("div", { class: "lines" }, ...intro, ...ps),
  );
  if (more) {
    el.querySelector("footer span").replaceChildren(
      hint ? hint + " · " : "",
      h(
        "a",
        { href: more, target: "_blank", rel: "noopener noreferrer" },
        "read about it",
      ),
    );
  }
  const all = [...intro, ...ps];
  // When each line appears, in ms after the card arrives: the framing lines
  // 3 s apart, then the rest after the lead has stood alone for a while.
  const wait = intro.length ? LEAD_HOLD : 0;
  const at = [
    ...intro.map((_, i) => 900 + i * 3000),
    ...ps.map((_, i) => 900 + wait + i * gap),
  ];
  let next = 0,
    timer,
    downAt = null;
  function reveal() {
    clearTimeout(timer);
    if (next >= all.length) return;
    all[next++].classList.add("on");
    if (next < all.length) timer = setTimeout(reveal, at[next] - at[next - 1]);
  }
  // A tap anywhere on the card brings the next line in at once; the lines
  // after it keep their usual spacing. A drag (the feed's swipe) is not a tap.
  el.addEventListener("pointerdown", (e) => {
    downAt = [e.clientX, e.clientY];
  });
  el.addEventListener("click", (e) => {
    if (!el.classList.contains("active") || e.target.closest("button, a"))
      return;
    if (downAt && Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 10)
      return;
    reveal();
  });
  return {
    el,
    start() {
      next = 0;
      timer = setTimeout(reveal, at[0]);
    },
    stop() {
      clearTimeout(timer);
      all.forEach((p) => p.classList.remove("on"));
    },
  };
}

// ---------- questions to ask yourself ----------

// Self-inquiry prompts adapted from dialectical behaviour therapy (DBT:
// observe and describe, check the facts, wise mind) and cognitive behavioural
// therapy (CBT: catching and reframing an automatic thought). Answered
// silently; nothing is typed or stored.
const NOTHING = "If nothing comes up, that is fine. Rest here, or scroll on.";
const DBT_SITE = "https://dialecticalbehaviortherapy.com/mindfulness/";
const NHS_CBT =
  "https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/self-help-cbt-techniques/";

const QUESTIONS = [
  {
    title: "Name it",
    hint: "DBT: describing emotions",
    more: DBT_SITE + "describe-your-emotions/",
    lead: "Is any feeling here with you right now, even a faint one?",
    ease: "Feeling nothing much is fine too. Then notice what calm or flat is like.",
    lines: [
      "What would I call it, in one word?",
      "Where does it sit in my body?",
      "If it had a weight or a temperature, what would it be?",
      "Can I let it be there for three breaths without fixing it?",
    ],
  },
  {
    title: "Check the facts",
    hint: "DBT: emotion regulation",
    more: "https://en.wikipedia.org/wiki/Dialectical_behavior_therapy#Emotion_regulation",
    lead: "Is something from today still bothering you?",
    ease: NOTHING,
    lines: [
      "What happened? Only what a camera would have seen.",
      "What have I added to that?",
      "Does the size of the feeling fit the facts?",
      "What is the feeling urging me to do, and would that help?",
    ],
  },
  {
    title: "Two voices and a third",
    hint: "DBT: wise mind",
    more: DBT_SITE + "wise-mind/",
    lead: "Is there something you feel torn about?",
    ease: NOTHING,
    lines: [
      "What does the feeling say?",
      "What do the plain facts say?",
      "What would the quiet part of me say, the part that has heard both?",
    ],
  },
  {
    title: "The thought behind it",
    hint: "CBT: thought record",
    more: NHS_CBT + "thought-record/",
    lead: "Did a difficult feeling catch you at some point today?",
    ease: NOTHING,
    lines: [
      "What went through my mind just before the feeling grew?",
      "Is that a fact, or a guess?",
      "What would I say to a friend who thought this?",
      "What is a kinder version that is still true?",
    ],
  },
  {
    title: "What it wants",
    hint: "CBT: reframing thoughts",
    more: NHS_CBT + "reframing-unhelpful-thoughts/",
    lead: "Is there a feeling you have been pushing away lately?",
    ease: NOTHING,
    lines: [
      "What is this feeling trying to protect?",
      "What do I need right now?",
      "What is the smallest kind thing I can do about it tonight?",
    ],
  },
  {
    title: "Fears ahead of time",
    hint: "after Seneca",
    lead: "Is there something you are dreading?",
    ease: NOTHING,
    lines: [
      "Is this happening now, or only expected?",
      "What is my actual evidence it will happen?",
      "If it is uncertain, which reading is kinder?",
      "Can it wait until morning?",
    ],
  },
  {
    title: "The good around you",
    hint: "after Marcus Aurelius",
    lead: "Who around you has something you admire?",
    ease: NOTHING,
    lines: [
      "Who near me is patient?",
      "Who is generous without making a show of it?",
      "Who keeps going quietly?",
      "Which of these could I borrow tomorrow?",
    ],
  },
  {
    title: "Enough for tonight",
    hint: "after Epicurus",
    lead: "What did you want today?",
    ease: NOTHING,
    lines: [
      "What did I want that I truly needed?",
      "What was pleasant, but fine to go without?",
      "Which want has no finish line, however much I get?",
      "What do I already have tonight that is enough?",
    ],
  },
  {
    title: "Not yet decided",
    hint: "after Sextus Empiricus",
    lead: "Is there something you feel you must decide tonight?",
    ease: NOTHING,
    lines: [
      "What am I sure of that I cannot really know?",
      "What would the opposite case sound like?",
      "Could I leave this one open until morning?",
    ],
  },
  {
    title: "Glad for them",
    hint: "mudita, a Buddhist word for joy in others’ joy",
    lead: "Did someone you know have something go well lately?",
    ease: NOTHING,
    lines: [
      "Can I picture their face when it happened?",
      "Is there a little envy here? It is allowed to stay.",
      "Can I be glad alongside them, for one breath?",
    ],
  },
  {
    title: "Just a thought",
    hint: "ACT: defusion",
    more: "https://contextualscience.org/cognitive_defusion_deliteralization",
    lead: "What is your mind telling you right now?",
    ease: NOTHING,
    lines: [
      "Can I put “I’m having the thought that” in front of it?",
      "Does it feel any different said that way?",
      "Is this thought useful tonight, whether or not it is true?",
      "Could I let it sit there without answering it?",
    ],
  },
  {
    title: "From a friend’s perspective",
    hint: "self-distancing",
    more: "https://ggia.berkeley.edu/practice/gaining_perspective_on_negative_events",
    lead: "Is today still weighing on you?",
    ease: NOTHING,
    lines: [
      "Using my own name: what is this person upset about?",
      "What would I tell them if they were a friend?",
      "How might they see tonight a year from now?",
    ],
  },
  {
    title: "Tomorrow’s list",
    hint: "CBT: write it down",
    more: "https://www.nhs.uk/every-mind-matters/mental-wellbeing-tips/how-to-fall-asleep-faster-and-sleep-better/",
    lead: "Is anything still open from today?",
    ease: NOTHING,
    lines: [
      "Which one thing is my mind most afraid of forgetting?",
      "What is the very first step, small enough to do tomorrow?",
      "When tomorrow will I do it?",
      "Can the rest wait for paper in the morning?",
    ],
  },
  {
    title: "Three good things",
    hint: "positive psychology",
    more: "https://ggia.berkeley.edu/practice/three-good-things",
    lead: "Did anything go well today, even something small?",
    ease: NOTHING,
    lines: [
      "What was better than it could have been?",
      "Why did it happen?",
      "Who or what helped?",
      "Is there a second one, or a third?",
    ],
  },
];

// ---------- resilience: a Stoic practice a day ----------

// Eleven practices in a fixed order. The feed shows one per session and moves
// to the next on a new calendar day, so the course builds over weeks. The last
// line of each is something to try the next day.
const STOIC = [
  {
    title: "What is up to you",
    hint: "after Epictetus",
    lines: [
      "Some things are up to you: your judgments and your choices. Most other things are not.",
      "Take one worry. Which part is up to you?",
      "Plan to do that part. Set the rest down.",
      "Tomorrow: when something irritates you, ask “is this up to me?”",
    ],
  },
  {
    title: "The pause",
    hint: "after Epictetus",
    lines: [
      "A feeling arrives before you have decided anything.",
      "Between the feeling and your reply there is a gap. This gap is yours.",
      "Recall one moment today when you could have used it.",
      "Tomorrow: once, wait a full breath, notice the gap, then respond.",
    ],
  },
  {
    title: "Rehearsal",
    hint: "after Seneca",
    lines: [
      "Picture one small thing that could go wrong tomorrow.",
      "Now watch yourself meet it calmly.",
      "Most of what we dread never comes. What does come, you will have met before already.",
      "Tomorrow: if it happens, remember you have been here before.",
    ],
  },
  {
    title: "The view from above",
    hint: "after Marcus Aurelius",
    lines: [
      "See this room from the ceiling. Then the street. Then the whole town.",
      "Keep rising until the coast is a line and the houses are dust.",
      "Your trouble is down there. It is real, but it is small.",
      "Tomorrow: when the day crowds in, rise once to this height.",
    ],
  },
  {
    title: "On loan",
    hint: "after Epictetus",
    lines: [
      "Think of someone or something you would miss.",
      "It was never owned, only lent, and it is here tonight.",
      "Enjoy it.",
      "Tomorrow: look at it once as if for the first time.",
    ],
  },
  {
    title: "A little cold",
    hint: "after Seneca",
    lines: [
      "Comfort you can do without cannot be taken from you.",
      "Choose one small discomfort for tomorrow: a cool end to the shower, the stairs, an hour without the phone.",
      "While it lasts, notice that you are fine.",
      "Tomorrow: do it once, on purpose.",
    ],
  },
  {
    title: "Closing the account",
    hint: "after Seneca",
    lines: [
      "What did I do well today?",
      "Where did I lose my calm?",
      "What would I do differently?",
      "Now close the account without scolding, and rest.",
    ],
  },
  {
    title: "If nothing prevents",
    hint: "after Seneca",
    lines: [
      "Every plan has a quiet second half: if nothing prevents it.",
      "You choose the aim and the effort. The outcome is not up to you.",
      "A change of plan is just a change. No judgment required.",
      "Tomorrow: pick one plan and add, under your breath, “if nothing prevents it.”",
    ],
  },
  {
    title: "Plain description",
    hint: "after Marcus Aurelius",
    lines: [
      "The thing you crave or dread has a plain description.",
      "A message is words on glass. A meeting is people talking in a room.",
      "Described plainly, things take up the room they deserve.",
      "Tomorrow: when something looms large, describe it in the plainest words you can.",
    ],
  },
  {
    title: "Fuel for the fire",
    hint: "after Marcus Aurelius",
    lines: [
      "Something stood in your way today.",
      "A fire does not go around what is thrown on it. It burns it and grows.",
      "The delay asks for patience. The hard person asks for fairness.",
      "Tomorrow: when you are blocked, ask what the block is asking you to practise.",
    ],
  },
  {
    title: "Drawing circles in",
    hint: "after Hierocles",
    lines: [
      "Picture yourself at the centre of rings: family, friends, neighbours, strangers, everyone.",
      "Care fades as the rings widen. That is ordinary.",
      "The practice is to pull each ring one step closer.",
      "Tomorrow: treat one stranger as you would a neighbour.",
    ],
  },
];

// ---------- other practices ----------

// Same shape as a Stoic step (three lines and something to try the next day)
// but drawn at random, not in sequence.
const PRACTICES = [
  {
    title: "One time, one meeting",
    hint: "ichi-go ichi-e, from the Japanese tea tradition",
    lines: [
      "This evening has never happened before.",
      "Tea hosts in Japan prepare each gathering as if it were the only one.",
      "It will not come again in quite this way, and it is here now.",
      "Tomorrow: treat one ordinary meeting as if it will not come round again.",
    ],
  },
  {
    title: "Worry can wait",
    hint: "CBT: worry time",
    more: NHS_CBT + "tackling-your-worries/",
    lines: [
      "Worries feel urgent in the moment. Most of them can wait.",
      "You do not have to solve this one now.",
      "Tell it: not now, I will come back to you.",
      "Tomorrow: pick fifteen minutes in the day to worry on purpose, well before bed.",
    ],
  },
  {
    title: "If, then",
    hint: "if-then planning",
    more: "https://en.wikipedia.org/wiki/Implementation_intention",
    lines: [
      "Staying up later than you meant to is common. It is not a character flaw.",
      "A plan works better than a promise when it names the moment.",
      "Pick your moment: after brushing your teeth, or when the clock shows a time.",
      "Tomorrow: when that moment comes, the phone goes on the charger, away from the bed.",
    ],
  },
  {
    title: "One small thing",
    hint: "behavioural activation",
    more: "https://en.wikipedia.org/wiki/Behavioral_activation",
    lines: [
      "Mood often follows what we do, more than the other way round.",
      "Think of one small thing that usually leaves you a little better.",
      "Make it tiny: ten minutes outside, a call, something you like.",
      "Tomorrow: do that one thing, at a time you choose now.",
    ],
  },
];

// ---------- listening ----------

// Cards where sound, or its absence, is the activity. Each one fades the brook
// and pad out while it is shown. They still work with sound off: the first
// needs none, and the others show their notes on screen and offer a button
// that turns sound on.

// Silences the ambient bed while a card is shown. The flag keeps start and
// stop paired, because the feed stops every card when a session is rebuilt.
function quiet(secs) {
  let held = false;
  return {
    start() {
      if (!held) {
        held = true;
        sound.hold(secs);
      }
    },
    stop() {
      if (held) {
        held = false;
        sound.release();
      }
    },
  };
}

function soundPill() {
  const btn = h(
    "button",
    {
      class: "pill needs-sound",
      type: "button",
      onclick: () => sound.toggle(),
    },
    "turn sound on",
  );
  const sync = () => {
    btn.hidden = sound.on;
  };
  window.addEventListener("soundchange", sync);
  sync();
  return btn;
}

const FAR = {
  title: "The farthest sound",
  hint: "the sound comes back when you scroll on",
  make: farthest,
  lines: [
    "Dusk is going quiet for a minute.",
    "Listen past the room. What is the farthest sound you can hear?",
    "Now the nearest one.",
    "No need to name them.",
  ],
};
const BELL = {
  title: "Follow it down",
  hint: "tap the circle when the bell is gone",
  make: bell,
  lines: [
    "One bell. Follow it until it is gone.",
    "Tap the moment you can no longer hear it.",
  ],
};
const SPACE = {
  title: "The space between",
  hint: "ma: Japanese for the gap between things",
  make: space,
  lines: [
    "Listen for the gap between the notes.",
    "The silence is part of the music, not a wait for more.",
    "Leave a little space before the next thing.",
  ],
};
const NOTES = {
  title: "Five notes",
  hint: "none of them can sound wrong · play slowly",
  make: fiveNotes,
};
const HEART = {
  title: "Hand on heart",
  kicker: "body",
  hint: "touch is optional",
  make: heart,
  lines: [
    "Place a hand on your chest, or wherever is comfortable.",
    "Feel its warmth and weight.",
    "Stay for a few breaths.",
  ],
};
const LISTEN = [FAR, BELL, SPACE];

function farthest() {
  const card = text(FAR, "listen", 15000);
  const hush = quiet(6);
  return {
    el: card.el,
    start() {
      hush.start();
      card.start();
    },
    stop() {
      hush.stop();
      card.stop();
    },
  };
}

// Single notes 7 to 12 s apart with nothing between them. The dot glows with
// each note, so the rhythm is visible with sound off.
function space() {
  const card = text(SPACE, "listen", 9000);
  const dot = h("div", { class: "tone-dot" });
  const box = card.el.querySelector(".lines");
  box.prepend(dot);
  box.append(soundPill());
  const hush = quiet(3);
  let timer;
  function tone() {
    sound.note(pick(sound.scale.slice(0, 6)), 0.06, 5);
    dot.animate(
      [
        { opacity: 0.9, transform: "scale(1.15)" },
        { opacity: 0.15, transform: "scale(1)" },
      ],
      { duration: 5000, easing: "ease-out" },
    );
    timer = setTimeout(tone, 7000 + Math.random() * 5000);
  }
  return {
    el: card.el,
    start() {
      hush.start();
      card.start();
      timer = setTimeout(tone, 3500);
    },
    stop() {
      clearTimeout(timer);
      hush.stop();
      card.stop();
    },
  };
}

// One bell with nothing else playing. Tapping the circle marks the moment it
// can no longer be heard; nothing is timed or scored. A second tap rings it again.
function bell() {
  const card = text(BELL, "listen", 5000);
  const after = h("p", {}, "Stay with the quiet a little longer.");
  const ring = h("button", {
    class: "bell",
    type: "button",
    "aria-label": "I can no longer hear it",
  });
  const box = card.el.querySelector(".lines");
  box.prepend(ring);
  box.append(after, soundPill());
  const hush = quiet(3);
  let timer,
    active = false;
  function strike() {
    after.classList.remove("on");
    sound.bell();
    ring.animate(
      [
        { opacity: 1, transform: "scale(1.12)" },
        { opacity: 0.15, transform: "scale(1)" },
      ],
      { duration: 12000, easing: "ease-out" },
    );
  }
  ring.addEventListener("click", () => {
    if (after.classList.contains("on")) strike();
    else after.classList.add("on");
  });
  window.addEventListener("soundchange", (e) => {
    if (active && e.detail) strike();
  });
  return {
    el: card.el,
    start() {
      active = true;
      hush.start();
      card.start();
      timer = setTimeout(strike, 3500);
    },
    stop() {
      active = false;
      clearTimeout(timer);
      hush.stop();
      card.stop();
      after.classList.remove("on");
    },
  };
}

// The canvas height is split into ten bands, one per note of a pentatonic
// scale, low at the bottom. A touch plays its band; a drag plays a note only
// when it enters a new band, so a slow drag is a slow melody.
function fiveNotes() {
  const card = canvasCard({ kicker: "listen", ...NOTES }, (env) => {
    const n = sound.scale.length;
    const lit = new Array(n).fill(0);
    const dots = [];
    let band = -1;
    const hit = (x, y) => {
      const b = Math.max(0, Math.min(n - 1, Math.floor((1 - y / env.h) * n)));
      if (b === band) return;
      band = b;
      lit[b] = 1;
      dots.push({ x, y, age: 0 });
      sound.note(sound.scale[b]);
    };
    return {
      down(x, y) {
        band = -1;
        hit(x, y);
      },
      move: hit,
      up() {
        band = -1;
      },
      frame(ctx, dt) {
        const bh = env.h / n;
        for (let b = 0; b < n; b++) {
          ctx.fillStyle = rgba(env.pal.accent, 0.04 + lit[b] * 0.3);
          ctx.fillRect(0, env.h - (b + 1) * bh + 1, env.w, bh - 2);
          lit[b] *= Math.exp(-dt / 0.9);
        }
        ctx.lineWidth = 1.5;
        for (let i = dots.length - 1; i >= 0; i--) {
          const d = dots[i];
          d.age += dt;
          if (d.age > 2.5) {
            dots.splice(i, 1);
            continue;
          }
          ctx.strokeStyle = rgba(env.pal.ink, 0.5 * (1 - d.age / 2.5));
          ctx.beginPath();
          ctx.arc(d.x, d.y, 8 + d.age * 22, 0, Math.PI * 2);
          ctx.stroke();
        }
      },
    };
  });
  card.el
    .querySelector(".stage")
    .append(h("div", { class: "over low" }, soundPill()));
  return card;
}

// A glow that swells and fades every ten seconds. It moves under a resting
// thumb and brightens while held.
function heart() {
  const card = canvasCard(HEART, (env) => {
    let x,
      y,
      held = 0,
      target = 0;
    return {
      down(px, py) {
        x = px;
        y = py;
        target = 1;
      },
      move(px, py) {
        x = px;
        y = py;
      },
      up() {
        target = 0;
      },
      frame(ctx, dt, t) {
        x ??= env.w / 2;
        y ??= env.h / 2;
        held += (target - held) * Math.min(1, dt * 0.8);
        const pulse = 0.5 + 0.5 * Math.sin((t * Math.PI) / 5);
        const r = Math.min(env.w, env.h) * (0.3 + 0.12 * pulse + 0.15 * held);
        const g = ctx.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(
          0,
          rgba(env.pal.accent, 0.2 + 0.15 * pulse + 0.25 * held),
        );
        g.addColorStop(1, rgba(env.pal.accent, 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, env.w, env.h);
      },
    };
  });
  return card;
}

// Picks a card that was not shown recently. The titles of recent picks are
// kept per pool in localStorage key "dusk.recent"; a card can return once
// about 60% of its pool has been shown since.
function fresh(pool, key) {
  let recent = {};
  try {
    recent = JSON.parse(localStorage.getItem("dusk.recent")) || {};
  } catch {
    /* private mode or bad data: no memory */
  }
  const seen = Array.isArray(recent[key]) ? recent[key] : [];
  const unseen = pool.filter((c) => !seen.includes(c.title));
  const card = pick(unseen.length ? unseen : pool);
  recent[key] = [...seen, card.title].slice(-Math.floor(pool.length * 0.6));
  try {
    localStorage.setItem("dusk.recent", JSON.stringify(recent));
  } catch {
    /* not persisted */
  }
  return card;
}

// Which practice is due. Only the step and the day it was shown are stored
// (localStorage key "dusk.stoic"): no streaks, no counts.
function stoicStep() {
  const today = new Date().toDateString();
  let state = {};
  try {
    state = JSON.parse(localStorage.getItem("dusk.stoic")) || {};
  } catch {
    /* private mode or bad data: start over */
  }
  let step = Number.isInteger(state.step) ? state.step : 0;
  if (state.day && state.day !== today) step = (step + 1) % STOIC.length;
  try {
    localStorage.setItem("dusk.stoic", JSON.stringify({ step, day: today }));
  } catch {
    /* not persisted */
  }
  return step;
}

// ---------- arrival and end ----------

function arrival() {
  const btn = h(
    "button",
    {
      class: "pill",
      type: "button",
      "aria-pressed": "false",
      onclick: () => sound.toggle(),
    },
    "soft sound",
  );
  window.addEventListener("soundchange", (e) =>
    btn.setAttribute("aria-pressed", String(e.detail)),
  );
  btn.setAttribute("aria-pressed", String(sound.on));
  const el = h(
    "section",
    { class: "card" },
    h("header", {}),
    h(
      "div",
      { class: "stage" },
      h(
        "div",
        { class: "plain" },
        h("h1", {}, "Dusk"),
        h(
          "p",
          {},
          "A few cards, and then it ends. Nothing to like, nothing to keep up with.",
        ),
        btn,
        h(
          "nav",
          { class: "faint" },
          h("a", { href: "cards.html" }, "all cards"),
          " · ",
          h("a", { href: "references.html" }, "references"),
        ),
        h(
          "nav",
          { class: "faint only" },
          ...CATALOG.map((g) =>
            h("a", { href: `./?group=${encodeURIComponent(g.key)}` }, g.key),
          ),
        ),
      ),
    ),
    h(
      "footer",
      {},
      h("span", {}, "scroll slowly"),
      h(
        "button",
        {
          class: "next",
          type: "button",
          "aria-label": "Next card",
          "data-next": "",
        },
        "↓",
      ),
    ),
  );
  return { el, start() {}, stop() {} };
}

function ending(restart) {
  const el = h(
    "section",
    { class: "card" },
    h("header", {}),
    h(
      "div",
      { class: "stage" },
      h(
        "div",
        { class: "plain" },
        h("h2", {}, "That’s enough for now."),
        h(
          "p",
          {},
          "The feed is over. Put the phone down and keep the quiet a little longer.",
        ),
      ),
    ),
    h(
      "footer",
      {},
      h(
        "button",
        { class: "pill", type: "button", onclick: restart },
        "begin again",
      ),
    ),
  );
  const hush = quiet(8); // the session ends in silence
  return { el, start: hush.start, stop: hush.stop };
}

// ---------- catalogue ----------

// Every card by group, for the index and references pages. Each entry has a
// title and may have hint (the footer credit) and more (an explainer link).
export const CATALOG = [
  { group: "Games", key: "play", cards: GAMES },
  {
    group: "Breathing and body",
    key: "breathe",
    cards: [...Object.values(BREATHS), HEART],
  },
  { group: "Listen", key: "listen", cards: [NOTES, ...LISTEN] },
  { group: "Ask yourself", key: "ask yourself", cards: QUESTIONS },
  {
    group: "Resilience: the Stoic course",
    key: "resilience",
    cards: STOIC,
    ordered: true,
  },
  { group: "Try tomorrow", key: "try tomorrow", cards: PRACTICES },
  { group: "Read slowly", key: "read slowly", cards: TEXTS },
];
// key is the group's name on the front page and in its link (./?group=key).

// One card by its title, followed by the ending: what a link on the all-cards
// page opens. Returns null when no card has that title.
export function single(title, restart) {
  const { group, cards } =
    CATALOG.find((g) => g.cards.some((c) => c.title === title)) || {};
  if (!group) return null;
  const c = cards.find((k) => k.title === title);
  const card = cardFor(c, cards);
  card.sky = c.early ? 1 : 4; // light sky for the games drawn for one, dusk for the rest
  return [card, ending(restart)];
}

// Builds the card for one catalogue entry; cards is the group it belongs to.
function cardFor(c, cards) {
  return c.make
    ? c.make()
    : Object.values(BREATHS).includes(c)
      ? breath(c)
      : cards === QUESTIONS
        ? text(c, "ask yourself", QUESTION_GAP)
        : cards === STOIC
          ? text(
              c,
              `resilience · ${STOIC.indexOf(c) + 1} of ${STOIC.length}`,
              QUESTION_GAP,
            )
          : cards === PRACTICES
            ? text(c, "try tomorrow", QUESTION_GAP)
            : text(c);
}

// Up to nine cards from one group, then the ending: what a group link on the
// front page opens. A group with more than nine gives a random nine. The
// cards keep their catalogue order, except that games drawn for a light sky
// come first, because the sky darkens from the first card to the last.
// Returns null when no group has that key.
export function only(key, restart) {
  const group = CATALOG.find((g) => g.key === key);
  if (!group) return null;
  const order = new Map(
    group.cards.map((c, i) => [c, (c.early ? 0 : 100) + i]),
  );
  const chosen = [...group.cards]
    .sort(() => Math.random() - 0.5)
    .slice(0, 9)
    .sort((a, b) => order.get(a) - order.get(b));
  return [...chosen.map((c) => cardFor(c, group.cards)), ending(restart)];
}

// ---------- session ----------

// Nine cards that get calmer: play and plain breathing while the sky is light,
// then looking inward, then the day's Stoic practice, then rest. The first
// play slot draws from the games made for a light sky; the second from the
// rest, the note toy and the hand-on-heart card. The last
// slot before the end is a practice about one time in four, a listening card
// about one time in five, and otherwise a text meditation.
export function makeSession(restart) {
  const step = stoicStep();
  const r = Math.random();
  const closing =
    r < 0.25
      ? text(fresh(PRACTICES, "practices"), "try tomorrow", QUESTION_GAP)
      : r < 0.45
        ? fresh(LISTEN, "listen").make()
        : text(fresh(TEXTS, "texts"));
  return [
    arrival(),
    fresh(
      GAMES.filter((g) => g.early),
      "play1",
    ).make(),
    breath(fresh(EARLY_BREATHS, "breath1")),
    text(fresh(QUESTIONS, "questions"), "ask yourself", QUESTION_GAP),
    fresh([...GAMES.filter((g) => !g.early), NOTES, HEART], "play2").make(),
    breath(fresh(LATE_BREATHS, "breath2")),
    text(
      STOIC[step],
      `resilience · ${step + 1} of ${STOIC.length}`,
      QUESTION_GAP,
    ),
    closing,
    ending(restart),
  ];
}
