// Sources for the references page. REFS is keyed by card title as it appears
// in cards.js; each entry is [label, url]. A card's own "read about it" link
// is added by pages.js and is not repeated here. RESEARCH lists studies that
// shaped a whole group of cards.

const MED = 'https://en.wikisource.org/wiki/The_Thoughts_of_the_Emperor_Marcus_Aurelius_Antoninus/Book_';
const LETTER = 'https://en.wikisource.org/wiki/Moral_letters_to_Lucilius/Letter_';
const ENCH = 'https://classics.mit.edu/Epictetus/epicench.html';
const DBT_WIKI = 'https://en.wikipedia.org/wiki/Dialectical_behavior_therapy';
const doi = (id) => `https://doi.org/${id}`;

export const REFS = {
  // Stoic course
  'What is up to you': [['Epictetus, Enchiridion 1', ENCH]],
  'The pause': [['Epictetus, Enchiridion 20', ENCH]],
  'Rehearsal': [['Seneca, Letters to Lucilius 91', LETTER + '91']],
  'The view from above': [['Marcus Aurelius, Meditations 9.30', MED + 'IX']],
  'On loan': [['Epictetus, Enchiridion 11', ENCH]],
  'A little cold': [['Seneca, Letters to Lucilius 18', LETTER + '18']],
  'Closing the account': [['Seneca, On Anger 3.36', 'https://en.wikisource.org/wiki/Of_Anger/Book_III']],
  'If nothing prevents': [
    ['Seneca, On Tranquillity of Mind 13', 'https://en.wikisource.org/wiki/Of_Peace_of_Mind'],
    ['Epictetus, Enchiridion 4', ENCH]],
  'Plain description': [['Marcus Aurelius, Meditations 6.13', MED + 'VI']],
  'Fuel for the fire': [['Marcus Aurelius, Meditations 5.20', MED + 'V']],
  'Drawing circles in': [['Hierocles the Stoic (Wikipedia)', 'https://en.wikipedia.org/wiki/Hierocles_(Stoic)']],

  // Games
  'Like water': [['Tao Te Ching, chapters 8 and 78, translated by James Legge', 'https://www.gutenberg.org/ebooks/216']],
  'Mend with gold': [['Kintsugi (Wikipedia)', 'https://en.wikipedia.org/wiki/Kintsugi']],
  'Name and let pass': [['Mahasi Sayadaw, teacher of the noting method (Wikipedia)', 'https://en.wikipedia.org/wiki/Mahasi_Sayadaw']],

  // Breathing and body
  'Double-inhale sigh': [['Balban et al. 2023, Cell Reports Medicine', doi('10.1016/j.xcrm.2022.100895')]],
  'Tense and let go': [['Toussaint et al. 2021, Evidence-Based Complementary and Alternative Medicine', doi('10.1155/2021/5924040')]],
  'Widening kindness': [
    ['Karaniya Metta Sutta, Sutta Nipata 1.8', 'https://www.accesstoinsight.org/tipitaka/kn/snp/snp.1.08.amar.html'],
    ['Maitrī (Wikipedia)', 'https://en.wikipedia.org/wiki/Maitr%C4%AB']],
  'Hand on heart': [['Dreisoerner et al. 2021, Comprehensive Psychoneuroendocrinology', doi('10.1016/j.cpnec.2021.100091')]],

  // Listen
  'The space between': [['Ma, negative space (Wikipedia)', 'https://en.wikipedia.org/wiki/Ma_(negative_space)']],

  // Ask yourself
  'Check the facts': [['Dialectical behavior therapy (Wikipedia)', DBT_WIKI]],
  'Two voices and a third': [['Dialectical behavior therapy (Wikipedia)', DBT_WIKI]],
  'Fears ahead of time': [['Seneca, Letters to Lucilius 13', LETTER + '13']],
  'The good around you': [['Marcus Aurelius, Meditations 6.48', MED + 'VI']],
  'Enough for tonight': [['Epicurus, Letter to Menoeceus 127–128, in the Stanford Encyclopedia of Philosophy', 'https://plato.stanford.edu/entries/epicurus/']],
  'Not yet decided': [['Sextus Empiricus, Outlines of Pyrrhonism 1.26–29, in the Stanford Encyclopedia of Philosophy', 'https://plato.stanford.edu/entries/sextus-empiricus/']],
  'Glad for them': [['Brahmavihara (Wikipedia)', 'https://en.wikipedia.org/wiki/Brahmavihara']],
  'Just a thought': [['Levin, Hildebrandt, Lillis & Hayes 2012, Behavior Therapy', doi('10.1016/j.beth.2012.05.003')]],
  'From a friend’s perspective': [['Kross et al. 2014, Journal of Personality and Social Psychology', doi('10.1037/a0035173')]],
  'Tomorrow’s list': [['Scullin et al. 2018, Journal of Experimental Psychology: General', doi('10.1037/xge0000374')]],
  'Three good things': [['Seligman, Steen, Park & Peterson 2005, American Psychologist', doi('10.1037/0003-066X.60.5.410')]],

  // Try tomorrow
  'One time, one meeting': [['Ichi-go ichi-e (Wikipedia)', 'https://en.wikipedia.org/wiki/Ichi-go_ichi-e']],
  'Worry can wait': [['McGowan & Behar 2013, Behavior Modification', doi('10.1177/0145445512455661')]],
  'If, then': [['Valshtein, Oettingen & Gollwitzer 2020, Psychology & Health', doi('10.1080/08870446.2019.1652753')]],
  'One small thing': [['Ekers et al. 2014, PLoS ONE', doi('10.1371/journal.pone.0100100')]],

  // Read slowly
  'Only this hour': [['Marcus Aurelius, Meditations 8.36', MED + 'VIII']],
  'The quiet place': [['Marcus Aurelius, Meditations 4.3', MED + 'IV']],
  'The second arrow': [['Sallatha Sutta, Samyutta Nikaya 36.6', 'https://www.accesstoinsight.org/tipitaka/sn/sn36/sn36.006.than.html']],
  'The empty boat': [['Zhuangzi, chapter 20, translated by Herbert Giles', 'https://en.wikisource.org/wiki/Chuang_Tz%C5%AD_(Giles)/Chapter_20']],
  'Kind to yourself': [['Kirby, Tellegen & Steindl 2017, Behavior Therapy', doi('10.1016/j.beth.2017.06.003')]],
  'Riding the urge': [['Bowen & Marlatt 2009, Psychology of Addictive Behaviors', doi('10.1037/a0017127')]],
  'One slow sigh': [['Vlemincx, Van Diest & Van den Bergh 2016, Physiology & Behavior', doi('10.1016/j.physbeh.2016.07.004')]],
};

export const RESEARCH = [
  { topic: 'Breathing', items: [
    ['Marchant et al. 2025, Applied Psychophysiology and Biofeedback', doi('10.1007/s10484-025-09688-z'),
      'Compared box, 4-7-8 and six-breaths-a-minute breathing in 84 people.'],
    ['Fincham et al. 2023, Scientific Reports', doi('10.1038/s41598-023-49279-8'),
      'A 400-person trial of slow breathing against a placebo pace.'],
    ['Bentley et al. 2023, Brain Sciences', doi('10.3390/brainsci13121612'),
      'A review of 58 breathing trials and what made them work.'],
  ] },
  { topic: 'Sound', items: [
    ['Thoma et al. 2013, PLoS ONE', doi('10.1371/journal.pone.0070156'),
      'Sixty women heard water, music or silence before a stress test; this is why the default sound is a brook.'],
    ['Buxton et al. 2021, PNAS', doi('10.1073/pnas.2013097118'),
      'A meta-analysis of nature sounds and health. Both studies used recordings, not synthesised water.'],
    ['Dean, Bailes & Schubert 2011, PLoS ONE', doi('10.1371/journal.pone.0018591'),
      'Loudness drives how arousing music sounds, so the sound stays quiet and changes level slowly.'],
    ['Scarratt et al. 2023, PLoS ONE', doi('10.1371/journal.pone.0278813'),
      'Music people choose for sleep is quieter, slower and often has no pulse; the brook has few events and no beat.'],
    ['Kirk et al. 2025, PLoS ONE', doi('10.1371/journal.pone.0330268'),
      'Brightness was the strongest acoustic predictor of music rated less sleep-inducing, so the brook is filtered dark. Liking predicted far more than any acoustic feature.'],
    ['Kumar et al. 2008, Journal of the Acoustical Society of America', doi('10.1121/1.3006380'),
      'Sounds are rated most unpleasant between 2.5 and 5.5 kHz; almost nothing here plays in that range.'],
    ['McAdams et al. 2017, Frontiers in Psychology', doi('10.3389/fpsyg.2017.00153'),
      'Brighter and higher notes are rated as more energetic and tense; touch notes stay below 1 kHz and higher ones are quieter.'],
    ['McDermott, Lehr & Oxenham 2010, Current Biology', doi('10.1016/j.cub.2010.04.019'),
      'Listeners prefer harmonic spectra, so the bell uses exact harmonics.'],
    ['Huron 1989, Music Perception', doi('10.2307/40285438'),
      'Listeners follow about three voices of one timbre; at most four touch notes sound at once.'],
    ['Basner et al. 2026, Sleep', doi('10.1093/sleep/zsag001'),
      'Pink noise through the night reduced REM sleep in 25 people, so the sound fades out after 30 minutes.'],
  ] },
];
