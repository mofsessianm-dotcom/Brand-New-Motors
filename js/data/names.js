// Starting brand names, and the parts the name and slogan generators combine.
// Everything here is invented. tests/run.js checks every name the generator can make
// against the list of real car makers and the rude-word list.
export const BRAND_NAMES = [
  'Emberwick', 'Copperfinch', 'Tidelock', 'Quillhaven', 'Flintmoor', 'Junivale',
  'Lanternby', 'Cindervane', 'Hollowmere', 'Brackenfield', 'Dapplegate', 'Pebblewright',
  'Ironlark', 'Maplethorn', 'Northquill', 'Wrenfold', 'Kettlecombe', 'Foxhallow',
  'Bramblecote', 'Saltwether', 'Gorsewick', 'Tarnbrook', 'Oakmantle', 'Skyfennel',
];

export const NAME_STARTS = [
  'Ember', 'Copper', 'Tide', 'Quill', 'Flint', 'Juni', 'Lantern', 'Cinder', 'Hollow', 'Bracken', 'Dapple', 'Pebble',
  'Iron', 'Maple', 'North', 'Wren', 'Kettle', 'Fox', 'Bramble', 'Salt', 'Gorse', 'Tarn', 'Oak', 'Sky',
];
export const NAME_ENDS = [
  'wick', 'finch', 'lock', 'haven', 'moor', 'vale', 'by', 'vane', 'mere', 'field', 'wright', 'lark',
  'thorn', 'quill', 'fold', 'combe', 'hallow', 'cote', 'wether', 'brook', 'mantle', 'fennel', 'crest', 'stead',
];
// Combinations that happen to match a real product or company, so the generator never offers them.
export const NAME_SKIP = ['Skylark', 'Northfield', 'Oakfield', 'Northbrook', 'Ironbrook', 'Flintlock', 'Foxlock', 'Skylock', 'Oakmoor', 'Tidewick'];

export const SLOGAN_STARTS = ['Built for', 'Made for', 'Ready for', 'Tuned for', 'Here for', 'At home on', 'Happiest on', 'Drawn for'];
export const SLOGAN_ENDS = [
  'the long road', 'Monday mornings', 'the scenic route', 'real life', 'the next hill', 'every corner',
  'rainy Tuesdays', 'the school run', 'big plans', 'small garages', 'the open road', 'people who notice',
];

export const NAME_MAX = 16;
export const SLOGAN_MAX = 40;
