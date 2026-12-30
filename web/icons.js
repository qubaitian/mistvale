const lines = {
  sword: 'M5 3l4.5 1L21 15.5M5 3l1 4.5L17 19m-2-1 5-5m-2 3 4 4m-1 1 2-2',
  swords:
    'M2.5 2.5 7 3.7 17.4 14l-3.3 3.3L3.6 7 2.5 2.5ZM12.8 18.8l6-6m-3 3 5.3 5.3m-1 1 2-2M14.6 7.2 18 3.9l3.8-1.4-1 4.4-3.5 3.5M10 15l-2.2 2.3L5 14.5l2.1-2.2M4 13.5 10.5 20m-4-3-4 4m-.9-.9 1.8 1.8',
  team: 'M8 13c-3.3 0-6 2.5-6 6v1h12v-1c0-3.5-2.7-6-6-6Zm0-2a3.6 3.6 0 1 0 0-7.2A3.6 3.6 0 0 0 8 11Zm7-7a3.55 3.55 0 1 1 0 7m1 2c3.7 0 6 2.5 6 6v1h-4',
  book: 'M12 6Q8 3 2 4v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15M5 8l4 1M5 12l4 1m6-4 4-1m-4 5 4-1',
  sound: 'M3 9h4l5-5v16l-5-5H3ZM16 8c2 2 2 6 0 8m3-11c4.2 4 4.2 10 0 14',
  mute: 'M3 9h4l5-5v16l-5-5H3Zm13 1 6 6m0-6-6 6',
  full: 'M3 9V3h6M15 3h6v6M3 15v6h6M21 15v6h-6',
  exit: 'M4 9h5V4m6 0v5h5M4 15h5v5m6 0v-5h5',
  left: 'M15 4 7 12l8 8',
  right: 'M9 4l8 8-8 8',
  x: 'M5 5l14 14M5 19 19 5',
  back: 'M21 12H3m8-8-8 8 8 8',
  pause: 'M8 4v16M16 4v16',
  menu: 'M4 5h16M4 12h16M4 19h16',
  flag: 'M5 22V3m0 1c6-5 10 5 16 0v10c-6 5-10-5-16 0',
  cart: 'M1 6h2l3 10h13l3-8H4m4-1V4h9v3m-8 3v3m4-3v3m4-3v3M8 21a1.5 1.5 0 1 1 0-3 1.5 1.5 0 1 1 0 3Zm10 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 1 1 0 3',
  pact: 'm2 4 5 3 5-4 5 4 5-3v12l-10 6L2 16ZM2 5l10 9L22 5M12 14v8',
  ward: 'M12 2 3 6v5q0 7 9 11 9-4 9-11V6ZM12 6v11M7 10h10',
  bow: 'M4 4c4 0 9-2 13 3s3 9 3 13L4 4ZM3 21 21 3m-6 0h6v6M3 16l5 5',
  gun: 'm3 17 5-5 2-4 2 2L19 3l3 3-7 7-2-2-2 3-2 1-3 6-4-3ZM11 13l3 3-2 2-3-3M16 6l3 3',
  stars: 'M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2ZM3 3l2 2m14 14 2 2M4 20l1-2M19 5l2-2',
  map: 'm2 6 6-3 8 3 6-3v15l-6 3-8-3-6 3ZM8 3v15m8-12v15',
  level: 'M5 17l7-7 7 7M5 10l7-7 7 7M5 21h14',
  return: 'M9 4 4 9l5 5M5 9h9a7 7 0 1 1 0 14h-4',
  crown: 'm3 5 5 5 4-8 4 8 5-5-2 13H5ZM6 21h12',
  target: 'M12 4a8 8 0 1 1-.01 0M12 2v5m0 10v5M2 12h5m10 0h5M12 10a2 2 0 1 1-.01 0',
  help: 'M4 14 2 16l6 6 2-2M5 13l6-6 9-4-4 9-6 6ZM15 5l4 4',
  switch: 'M4 7h16l-4-4m4 14H4l4 4M20 7v4M4 17v-4',
  check: 'M3 12l6 6L21 5',
  plus: 'M12 4v16M4 12h16',
  gem: 'M12 2 3 10l9 12 9-12ZM3 10h18M12 2l-4 8 4 12 4-12Z',
  slash: 'M2 17Q5 6 20 3 7 9 7 16t14-5Q19 22 9 22 3 22 2 17ZM12 16l2-5 5-2-4 4Z',
  charge: 'm2 8 7 1m-6 4h4m-3 4 4-1m9-13-6 2-2 9 5 7q7-5 8-13Zm0 3-2 10m-3-6 7 1',
  arrows: 'M3 21 21 3m-6 0h6v6M3 16l7-13M5 5l5-2 2 6m-4 12 13-7m-5-1 5 1-2 6',
  dash: 'M2 6h10l-6 5H2m0 4h6l-4 4H2M20 3l-8 8h5l-7 10 13-13h-6Z',
  rain: 'M3 12 13 2m-9 5-1 5 5-1m2 6L21 6m-10 6-1 5 5-1m1 6 6-6m-6 2v4h4',
  shot: 'M21 3c-5 0-8 2-10 4l6 6q4-4 4-10ZM8 10l6 6M3 15l3-3m3 3-6 6m6-1 3-3',
  blast: 'M2 14l7-3-5-7 8 4 4-6 1 7 6 1-6 5 3 6-8-3-5 4 1-6Z',
  bomb: 'M17 10a8 8 0 1 1-5-4l3-3 5 5Zm1-4 4-4m-2 9h3m-9-9V0M5 14l4-4',
  spark: 'M12 4 4 12l8 8 8-8ZM12 1v8M1 12h8m3 11v-8m11-3h-8',
  heal: 'M9 3v6H3v6h6v6h6v-6h6V9h-6V3ZM3 5l2-2m14 18 2-2',
  blade: 'm3 20 6-6m-4-3 8 8M8 13 18 3l4-1-1 5-10 9',
  boots: 'M5 3h13l-2 4 1 5 5 5v3H6v-5l2-6H3m3 4H2m8-5h4',
  mail: 'm8 3 4 3 4-3 6 4-3 5-2-1v10H7V11l-2 1-3-5ZM7 16h10',
  charm: 'M12 2a8 8 0 1 0 .01 0M9 19l-2 3m8-3 2 3M12 6l3 4-3 4-3-4Z',
}
export const icon = (name) =>
  '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="' +
  (lines[name] || lines.stars) +
  '"/></svg>'
export const roleIcon = { warden: 'ward', ranger: 'bow', gunner: 'gun', oracle: 'stars' }
export const questIcon = { capture: 'flag', defend: 'ward', escort: 'cart' }
export const crest = `<svg class="crest" viewBox="0 0 240 60" fill="none" aria-hidden="true">
<path d="M3 44h46l7-5 15 5h11m76 0h11l15-5 7 5h46M86 47l18-20 10 7m12-1 9-12 23 26M72 44l18-13 6 4M149 37l8-5 13 11" stroke="currentColor" stroke-width="1.5"/>
<path fill="currentColor" d="M120 13l-27 34 17-12-1 6 10-11 1-11 9 18-5-2 12 12-4-12 15 11ZM139 31l2 7 11 7ZM120 0l2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM54 44l-5-4-5 4 5 3ZM186 44l5-4 5 4-5 3Z"/>
<path d="M100 27a25 25 0 0 1 10-9m20 0q6 3 9 8M72 49h96" stroke="currentColor"/></svg>`
