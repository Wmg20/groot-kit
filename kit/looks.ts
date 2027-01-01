// Colour. Twelve looks, each a full set of the same roles: components name a role, never a hex.
// The colours of the words and marks. Three greys carry the hierarchy: `strong` for names, `text` for what is read, `mute` for
// what is only glanced at. The rest mean something: `accent` needs the user or is due, `bad` is broken, `go` can start now or is
// done, `hold` is in review or blocked, `fresh` is in progress or running, and `id` is a number to look up.
export type Ink = { strong: string; text: string; mute: string; line: string; ring: string; id: string; accent: string; bad: string; go: string; hold: string; fresh: string }

// One saved design of the panel.
export type Look = {
  key: string
  // The word on its button.
  label: string
  ink: Ink
  // The bot's colour, and the sheet behind everything.
  orange: string
  back: string
  // The fill behind the user's own tasks; none leaves them on the sheet.
  band?: string
  // The names of the sections, the refresh icon and the arrows, the figure of merged pull requests.
  head: string
  icon: string
  figure: string
  // The card's edge, the lines in it, and the line above each section; without the last, only space parts the sections.
  frame: string
  rule: string
  hair?: string
  // How "Now" and "All tasks" are written, and in which colour.
  tag: 'solid' | 'outline' | 'plain'
  tagInk: string
  // A task's second line: its words' colour, whether the last column has its own, and whether a bent line leads to it.
  second: string
  hasColumnInk: boolean
  hasBend: boolean
  // Only the user's own tasks have a second line.
  isOneLine: boolean
}

const ORANGE = '#d77757'
const BACK = '#1a1917'
const BAND = '#282724'

// `bad` lies well apart from `accent` in hue, not only in lightness: most pairs are equally light, and a test holds them apart.
// `ring` is the edge of a button: 3 to 1 on the sheet and on the band, which a test checks too.
// The greys are a little warm, as the charcoal is, and the rest is soft so that orange stands out.
const WARM = { strong: '#f3eee6', text: '#cdc6bb', mute: '#9b948a', line: '#35322d', ring: '#777066', id: '#8fb8c4', accent: ORANGE, bad: '#f4587a', go: '#8fb58a', hold: '#d6b574', fresh: '#9db0d6' }
const BRIGHT = { strong: '#f2f2f2', text: '#cccccc', mute: '#999999', line: '#3a3936', ring: '#717171', id: '#8ab4c2', accent: ORANGE, bad: '#ff5c7a', go: '#4eba65', hold: '#e6db74', fresh: '#b1b9f9' }
const EARTH = { ...WARM, strong: '#f0e6d6', text: '#c9beac', mute: '#978c7b', line: '#3b352d', accent: '#d17a5b', bad: '#ee5a7c', go: '#a3b18a', hold: '#dcae6a', fresh: '#a8b5b2' }
const NIGHT = { ...WARM, strong: '#f5f3f0', text: '#c8c5c0', mute: '#8f8b85', line: '#2c2a27', ring: '#6f6b65' }
// Dark words on a light sheet, for a light editor; and green on near-black, where amber is what needs the user.
const PAPER = { strong: '#241f1a', text: '#453e36', mute: '#665d52', line: '#d8cebd', ring: '#8a7f71', id: '#1f5f73', accent: '#a5431f', bad: '#a01d4d', go: '#3b6637', hold: '#75550f', fresh: '#3f5691' }
const PHOSPHOR = { strong: '#d8f5dc', text: '#a3cfaa', mute: '#76a07e', line: '#25332a', ring: '#527258', id: '#7fc4d0', accent: '#f0b454', bad: '#f07f7f', go: '#7fdc8c', hold: '#d9c46a', fresh: '#9cc3f0' }
const ONE = { ...WARM, go: WARM.text, hold: WARM.text, fresh: WARM.text }

// What most of them share; each design names only what it does differently.
const look = (key: string, label: string, ink: Ink, own: Partial<Look>): Look => ({
  key, label, ink, orange: ORANGE, back: BACK, head: ink.mute, icon: ink.mute, figure: ink.strong, frame: ORANGE, rule: ink.line, hair: ink.line,
  tag: 'solid', tagInk: ORANGE, second: ink.text, hasColumnInk: true, hasBend: true, isOneLine: false, ...own,
})

export const LOOKS: readonly Look[] = [
  look('airy', 'Airy', WARM, { frame: WARM.line, hair: undefined, tag: 'plain', second: WARM.mute }),
  look('classic', 'Classic', BRIGHT, { band: BAND, head: BRIGHT.text, frame: BRIGHT.line, hair: undefined, tag: 'plain', tagInk: BRIGHT.strong }),
  look('calm', 'Calm', WARM, { band: BAND, head: WARM.strong }),
  look('bot', 'Bot', WARM, { band: BAND, head: ORANGE }),
  look('quiet', 'Quiet', WARM, { band: BAND, frame: WARM.line, hasColumnInk: false }),
  look('earth', 'Earth', EARTH, { orange: '#c96a4a', tagInk: '#c96a4a', back: '#1c1814', band: '#28221c', head: EARTH.hold, icon: EARTH.hold, frame: '#c96a4a' }),
  look('night', 'Night', NIGHT, { back: '#141312', band: '#22201e', head: NIGHT.strong, frame: NIGHT.line, tag: 'outline' }),
  look('mix', 'Mix', WARM, {}),
  look('bare', 'Bare', WARM, { frame: BACK, hair: undefined, tag: 'plain', second: WARM.mute, hasColumnInk: false, hasBend: false }),
  look('line', 'Line', ONE, { frame: BACK, hair: undefined, tag: 'plain', second: ONE.mute, hasColumnInk: false, hasBend: false, isOneLine: true }),
  look('paper', 'Paper', PAPER, { orange: '#b04a24', tagInk: '#b04a24', back: '#f6f1e7', band: '#ebe3d4', frame: PAPER.ring }),
  look('terminal', 'Terminal', PHOSPHOR, { orange: '#6fd07d', tagInk: '#6fd07d', back: '#0d130f', band: '#18211a', frame: PHOSPHOR.ring, tag: 'outline' }),
]

// A name that is not saved here means the first design.
export const lookOf = (key: unknown): Look => LOOKS.find(one => one.key === key) ?? LOOKS[0]!
