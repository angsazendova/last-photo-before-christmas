export const visitors = [
  {
    id: 'pip', name: 'Pip', label: 'Pip · First snow',
    wish: 'Can you make me look extra festive? Mum wrapped this one herself.',
    tags: ['RED GIFT', 'AMBER LIGHT', 'PORTRAIT LENS'],
    prop: 'gift', light: 'amber', pan: 0, zoom: 70, beat: .79, band: .12, period: 2750,
    hello: 'Do you have room for my present?',
    thanks: '“She’s going to put this right next to the biscuits.”',
  },
  {
    id: 'mira', name: 'Mira', label: 'Mira · The tree',
    wish: 'Could you get the whole tree in? We never had a star that big at home.',
    tags: ['FRAME LEFT', 'WIDE LENS', 'MOONLIGHT'],
    prop: null, light: 'moon', pan: -55, zoom: 20, beat: .62, band: .105, period: 2200,
    hello: 'Is the star in the picture too?',
    thanks: '“Now I can take that star home with me.”',
  },
  {
    id: 'noel', name: 'Noel', label: 'Noel · A little light',
    wish: 'A lantern and a big smile, please. Someone’s waiting to see both.',
    tags: ['LANTERN', 'ROSE LIGHT', 'FRAME RIGHT'],
    prop: 'lantern', light: 'rose', pan: 30, zoom: 48, beat: .86, band: .09, period: 1775,
    hello: 'Hang on, I brought a little light.',
    thanks: '“That’s the smile. I’d almost forgotten it.”',
  },
  {
    id: 'tess', name: 'Tess', label: 'Tess · A friend in the snow',
    wish: 'Can my little snowman be in it? Make it look like we’re both out in the snow.',
    tags: ['SNOWMAN', 'MOONLIGHT', 'PORTRAIT LENS'],
    prop: 'snowman', light: 'moon', pan: 26, zoom: 68, beat: .56, band: .09, period: 1400,
    hello: 'This is Button. He doesn’t blink.',
    thanks: '“I think this means he’s a real friend now.”',
  },
  {
    id: 'dad', name: 'Dad', label: 'Dad & me · One last photo',
    wish: '“Are you closing? I just… never got one with both of us. How do you set the timer?”',
    tags: ['10-SECOND SELF-TIMER', 'MEET DAD ON THE GOLD MARK'],
    prop: null, light: 'amber', pan: 0, zoom: 47,
    hello: 'Could we take one together this time?',
    thanks: '“Perfect,” Dad says. “Not the picture. That you’re in it.”',
  },
];

export const timerMs = 10000;
export const walkOrigin = {x: 2.9, z: 2.25};
export const familyMark = {x: .65, z: .23};
export const atFamilyMark = position => Math.hypot(position.x - familyMark.x, position.z - familyMark.z) <= .40;
export const controlsDefault = {pan: 0, zoom: 45, prop: 'none', light: 'amber'};

export function smileAt(elapsed, period) {
  return .5 + .48 * Math.sin(elapsed / period * 2 * Math.PI - Math.PI / 2);
}

export function assessPhoto(visitor, settings, smile) {
  const framing = Math.abs(settings.pan - visitor.pan) <= 26 && Math.abs(settings.zoom - visitor.zoom) <= 19;
  const styling = settings.light === visitor.light && (!visitor.prop || settings.prop === visitor.prop);
  const timing = Math.abs(smile - visitor.beat) <= visitor.band;
  const stars = Math.max(1, Number(framing) + Number(styling) + Number(timing));
  return {stars, framing, styling, timing};
}

export function walk(position, dx, dz, dt) {
  const distance = Math.hypot(dx, dz);
  const speed = Math.min(distance, 2.1 * dt);
  if (!distance) return position;
  return {
    x: Math.min(3.6, Math.max(-2.2, position.x + dx / distance * speed)),
    z: Math.min(2.8, Math.max(-.55, position.z + dz / distance * speed)),
  };
}

export function assessFamily(position, settings) {
  const together = atFamilyMark(position);
  if (!together) return {together, stars: 0};
  return {together, stars: 1 + Number(Math.abs(settings.pan) <= 28 && Math.abs(settings.zoom - 47) <= 24) + Number(settings.light === 'amber')};
}
