// All player-facing text lives in this file, in English.
// GAME_TITLE must always match the title in the Playgama publication request.
export const GAME_TITLE = 'Brand New Motors';

export const STRINGS = {
  currency: '$',
  level: 'Level {level}',
  levelShort: 'Lv {level}',
  levelNames: {
    1: 'Garage Start-up', 2: 'Local Maker', 3: 'National Name', 4: 'Global Player', 5: 'Legend',
  },
  dateLong: 'Year {year}, month {month}, week {week}',
  dateShort: 'Y{year} M{month} W{week}',
  cashLabel: 'Cash',

  time: {
    pause: 'Pause',
    resume: 'Resume',
    speed: '{speed}x',
    paused: 'Paused',
    editorPaused: 'Time is paused while you work here.',
    keyPause: ' (P)',
    keySpeed: ' ({key})',
  },
  sound: { mute: 'Mute sound', unmute: 'Turn sound on' },
  nav: { home: 'Back to the garage', settings: 'Settings', close: 'Close' },

  screens: {
    hub: { name: 'Garage' },
    brand: { name: 'Brand', blurb: 'Your name, logo, colours and what you stand for.', soon: 'The Brand Studio opens after your first sale.' },
    design: { name: 'Design', blurb: 'Pick a body, bolt in parts, choose the paint.', soon: 'The Car Designer is being fitted out.' },
    parts: { name: 'Parts', blurb: 'Everything a car needs, off the shelf.', soon: 'The local parts shop is still stocking its shelves.' },
    factory: { name: 'Factory', blurb: 'Five stations. One line. Your bottleneck, highlighted.', soon: 'No factory yet. Hand-built cars come first.' },
    market: { name: 'Market', blurb: 'Who buys cars around here, and what they want.', soon: 'The buyers of Portside are still making up their minds.' },
    marketing: { name: 'Marketing', blurb: 'Tell people. Honestly, ideally.', soon: 'Your first flyers are at the printer.' },
    research: { name: 'Research', blurb: 'Seven branches of better ideas.', soon: 'The lab coat is on order.' },
    money: { name: 'Money', blurb: 'Cash in, cash out, and what the bank thinks.', soon: 'The ledger is one line long. It will grow.' },
  },
  placeholder: {
    title: 'Not built yet',
    body: 'This part of the game arrives in a later build.',
  },
  locked: 'Opens at Level {level}.',

  hub: {
    goals: 'Goals',
    news: 'News',
    goalsFor: 'Level {level} goals',
    allGoalsDone: 'Every goal here is done.',
    legend: 'You made it. The brand is a legend.',
    noNews: 'Nothing to report yet.',
    week: 'Week {week}',
  },
  goals: {
    first_sale: 'Sell your first car',
    brand_identity: 'Give the brand an identity in the Brand Studio',
    sell_12: 'Sell {target} cars',
    factory_deposit: 'Save {target} for a factory deposit',
    line_100: 'Build {target} cars on the line',
    review_7: 'Launch a car that scores {target} out of 10',
    own_engine: 'Fit an engine of your own design',
    reputation_40: 'Reach Reputation {target}',
    highlands_500: 'Sell {target} cars in Highlands',
    three_models: 'Have {target} models on sale at once',
    in_house_part: 'Make a body or chassis in-house',
    ranking_top3: 'Finish a year in the top three of the Brand Rankings',
    all_regions: 'Sell cars in all {target} regions',
    eco_review_8: 'Launch a hybrid or electric car that scores {target}',
    motorsport_win: 'Win a motorsport season',
    ranking_first: 'Finish a year at number one in the Brand Rankings',
  },
  goalDoneToast: 'Goal done: {goal}',
  levelUpToast: 'Level {level}: {name}',

  news: {
    welcome: 'The garage door is up. {brand} is open for business.',
    year_begins: 'Year {year} begins.',
    goal_done: 'Goal done: {goalText}',
    level_up: 'The brand reached Level {level}.',
    debug_level: 'Test tools set the brand to Level {level}.',
    flavour_neighbour: 'A neighbour asks what you are building in there. You say "the future". They ask if it is noisy.',
    flavour_kettle: 'The workshop kettle gives up. Morale dips for one afternoon.',
    flavour_radio: 'The local radio plays a song about driving. You take it as a sign.',
    flavour_cat: 'A cat has moved into the parts shelf. It is now head of quality.',
    flavour_rain: 'Rain on the garage roof all week. Good thinking weather.',
    flavour_postie: 'The postie asks when they can buy one. You write the name down.',
    flavour_spanner: 'The 10 mm spanner is missing again. It always is.',
    flavour_school: 'Kids from the school up the road press their noses to the window.',
    flavour_paint: 'You finally label the paint tins. Half of them were "probably blue".',
    flavour_dream: 'You dream about a factory with your badge on the roof. Soon.',
  },

  settings: {
    title: 'Settings',
    sound: 'Sound volume',
    music: 'Music volume',
    units: 'Units',
    metric: 'Metric',
    imperial: 'Imperial',
    reducedMotion: 'Reduced motion',
    textSize: 'Text size',
    normal: 'Normal',
    large: 'Large',
    newGame: 'Start a new game',
    newGameTitle: 'Start a new game?',
    newGameBody: 'This closes {brand} for good and opens a brand new garage. It cannot be undone.',
    newGameYes: 'Start again',
    newGameNo: 'Keep playing',
    newGameDone: 'New garage. New brand. Off you go.',
  },

  units: {
    kmh: '{value} km/h', mph: '{value} mph',
    l100: '{value} L/100 km', mpg: '{value} mpg',
    kg: '{value} kg', lb: '{value} lb',
  },

  why: { title: 'Why this number?', up: 'Raises it', down: 'Lowers it' },

  glossary: {
    awareness: { term: 'Awareness', text: 'How many people know your brand exists.' },
    reputation: { term: 'Reputation', text: 'What people who know your brand think of it.' },
    identity: { term: 'Identity', text: 'How clearly your brand stands for its two focus areas.' },
    bottleneck: { term: 'bottleneck', text: 'The slowest station on the line. The whole line moves at its speed.' },
  },

  kit: {
    title: 'Interface kit',
    buttons: 'Buttons', primary: 'Build it', secondary: 'Maybe later', disabled: 'Locked',
    tabs: 'Tabs', tabA: 'Body', tabB: 'Engine', tabC: 'Paint',
    tabAText: 'Three body styles to start with.', tabBText: 'Small engines sip fuel.', tabCText: 'Any colour you like.',
    ratings: 'Rating bars', stats: 'Stat tiles', slider: 'Slider', sliderLabel: 'Economy to power',
    toast: 'Show a toast', toastText: 'That worked.', dialog: 'Open a dialog',
    dialogTitle: 'A dialog', dialogBody: 'Every dialog has a close button, and time stops while it is open.',
    glossary: 'Glossary words', glossaryText: 'Your {reputation} grows faster when your {identity} is strong.',
    topSpeed: 'Top speed', fuelUse: 'Fuel use', weight: 'Weight',
    ratingNames: { performance: 'Performance', comfort: 'Comfort', efficiency: 'Efficiency' },
    whyPerformance: [
      { up: true, text: 'The engine is strong for a car this light.' },
      { up: false, text: 'Budget tyres hold it back.' },
    ],
    whyComfort: [
      { up: true, text: 'Soft suspension soaks up bumps.' },
      { up: false, text: 'The cabin is noisy at speed.' },
    ],
    whyEfficiency: [
      { up: true, text: 'A small engine and a sleek shape.' },
      { up: false, text: 'The gearbox has only four gears.' },
    ],
  },
};

// t('news.year_begins', { year: 2 })
export function t(key, params) {
  let v = STRINGS;
  for (const part of key.split('.')) v = v == null ? undefined : v[part];
  if (typeof v !== 'string') return key;
  return params ? v.replace(/\{(\w+)\}/g, (m, k) => (k in params ? String(params[k]) : m)) : v;
}
