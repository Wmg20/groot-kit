import { expect, test } from 'claude-code/testing'
import { DOG_TUNES, play, speak, headFor, lineFor, CHILD_TUNES, childVoice, samplesOf, sayingOf, TUNES, VOICES, familyAt, familyPlace, PARENT, careOf, FAMILY_LINES, familyHead, familyLine, HEADS, LIMITS, ACTIVITY, animate, BLANKS, bot, clip, createKit, EFFECTS, gainOf, isHeard, frame, LAB, MOMENTS, STYLE, styleOf, LOOKS, lookOf, measure, MOVES, overBudget, SHAPES, shapeOf, paneWidth, SOUNDS, stronger, TONES, roaming, strolled, turning, walking, WALKS, weigh, wrap, tookOf } from './kit'
import { share } from './kit/data'
import type { Blank, Kid, Tone } from './kit'
import { demo, DEMO } from './kit/demo'

// For tests that calculate a lot: GitHub's computers take two to three times as long as a laptop.
const SLOW = { timeoutMs: 30_000 }

// The kit's rules that need no pane.
const light = (hex: string) => {
  const part = (at: number) => { const c = parseInt(hex.slice(at, at + 2), 16) / 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4 }
  return 0.2126 * part(1) + 0.7152 * part(3) + 0.0722 * part(5)
}
const contrast = (a: string, b: string) => (Math.max(light(a), light(b)) + 0.05) / (Math.min(light(a), light(b)) + 0.05)

// 4.5 is what WCAG asks of small words.
test('the words of every look can be read on its sheet and its band', () => {
  for (const look of LOOKS)
    for (const role of ['strong', 'text', 'mute', 'accent', 'bad', 'go', 'hold', 'fresh', 'id'] as const)
      for (const [ground, least] of [[look.back, 4.5], [look.band ?? look.back, 4.5]] as const) {
        const ratio = contrast(look.ink[role], ground)
        if (ratio < least) throw new Error(`${look.key}: ${role} on ${ground} is ${ratio.toFixed(2)}`)
      }
})

// Colour without lightness, in OKLab: how far apart two hues are for the eye, however light they are.
const hue = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(at => parseInt(hex.slice(at, at + 2), 16) / 255).map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number]
  const [l, m, s] = [0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b, 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b, 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b].map(Math.cbrt) as [number, number, number]
  return [1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s, 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s] as const
}
test('broken is never taken for what needs the user, in any look', () => {
  for (const look of LOOKS) {
    const [a, b] = [hue(look.ink.accent), hue(look.ink.bad)]
    const apart = Math.hypot(a[0] - b[0], a[1] - b[1])
    if (apart < 0.09) throw new Error(`${look.key}: accent and bad are only ${apart.toFixed(3)} apart`)
  }
})

test('a code is quieter than a name, in every look', () => {
  for (const look of LOOKS) expect(contrast(look.ink.id, look.back) < contrast(look.ink.strong, look.back) * 0.7).toBe(true)
})

test('in Classic orange is for the bot, what is on and what needs the user', () => {
  const { orange, ink, head, icon, figure, frame, rule, tagInk } = lookOf('classic')
  expect([ink.bad, head, icon, figure, frame, rule, tagInk].filter(one => one.startsWith(orange)).join()).toBe('')
})

test('the user\'s own rows have their code and name in the same columns as any other', () => {
  const kit = createKit(elements, lookOf('classic'), 380)
  const row = (isOwn: boolean) => nodes(kit.row({ key: 'r', id: 'A-1', name: 'Name', state: 'needs', line: 'x', isOwn, onPress: () => undefined }))
  const own = row(true)
  expect(own.some(node => node.props.backgroundColor !== undefined)).toBe(true)
  for (const { props } of own) expect(props.paddingX ?? props.paddingLeft ?? props.marginLeft).toBeUndefined()
})

test('every mood has a move and a sound, and draws in every look', () => {
  expect(Object.keys(MOVES).sort().join()).toBe(Object.keys(SOUNDS).sort().join())
  for (const look of LOOKS)
    for (const mood of Object.keys(MOVES) as (keyof typeof MOVES)[]) expect(/undefined|NaN/.test(frame(140, 60, bot(look, 38, 16, mood)))).toBe(false)
})

test('words are cut and broken to their room', () => {
  expect(measure(clip('a long line that does not fit', 80, 11), 11) <= 80).toBe(true)
  expect(wrap('one two three four five six', 60, 11, 2).length).toBe(2)
  expect(clip('fits', 200, 11)).toBe('fits')
})

test('a stronger joy wins, an unknown look falls back, and a pane keeps its least width', () => {
  expect(stronger('cheer', 'hop')).toBe('cheer')
  expect(stronger('hop', 'cheer')).toBe('cheer')
  expect(lookOf('gone').key).toBe('airy')
  expect(paneWidth(5)).toBe(150)
})

test('a held bot keeps its pose and has no motion', () => {
  const held = bot(LOOKS[0]!, 0, 0, 'think', { isStill: true })
  expect(held.includes('<style>')).toBe(false)
  expect(held.includes('class="mark"')).toBe(true)
})

test('sounds stay in one narrow range, and two never talk over each other', () => {
  const gains = Object.values(SOUNDS).filter(one => one.asset).map(one => one.level)
  expect(Math.min(...gains) > 0).toBe(true)
  expect(gainOf('alarm') > gainOf('task')).toBe(true)
  const press = { mood: 'hop', at: 0 } as const
  expect(isHeard(undefined, 'hop', 0)).toBe(true)
  expect(isHeard(press, 'hop', 200)).toBe(true)
  expect(isHeard({ mood: 'cheer', at: 0 }, 'hop', 200)).toBe(false)
  expect(isHeard(press, 'alarm', 200)).toBe(true)
  expect(isHeard({ mood: 'cheer', at: 0 }, 'comment', 200)).toBe(false)
  expect(isHeard({ mood: 'cheer', at: 0 }, 'comment', 1500)).toBe(true)
  expect(isHeard(undefined, ACTIVITY.thinking, 0)).toBe(false)
})

test('each version of the bot has a voice of its own, and so has each of its children', SLOW, () => {
  const kids = ['T-1', 'T-2', 'T-3', 'T-4', 'T-5']
  const said = SHAPES.flatMap(([shape]) => [undefined, ...kids].map(child => sayingOf({ shape, child }, { mood: 'done' })!.base64))
  expect(new Set(said).size).toBe(said.length)
  // A child is higher than its parent, and keeps its voice.
  expect(kids.every(id => childVoice(id).up > 0 && childVoice(id).pace < 1)).toBe(true)
  expect(sayingOf({ shape: 'dog', child: 'T-1' }, { task: 'testing' })!.base64).toBe(sayingOf({ shape: 'dog', child: 'T-1' }, { task: 'testing' })!.base64)
  expect(childVoice('no number').up > 0).toBe(true)
  // Nothing means two things, and what is silent as a clip is silent here.
  for (const tunes of [TUNES, CHILD_TUNES]) expect(new Set(Object.values(tunes).map(one => JSON.stringify(one))).size).toBe(Object.keys(tunes).length)
  expect(Object.keys(SOUNDS).filter(mood => !SOUNDS[mood as 'hop'].asset).join()).toBe(Object.keys(SOUNDS).filter(mood => !(mood in TUNES)).join())
})
for (const shape of Object.keys(VOICES) as (keyof typeof VOICES)[])
  test(`the voice of ${shape} is as loud as the others, does not crack, and is short`, SLOW, () => {
    for (const child of [undefined, 'T-1', 'T-5'])
      for (const tune of [...Object.values(TUNES), ...Object.values(CHILD_TUNES)]) {
        const all = samplesOf({ shape, child }, tune)
        const loud = Math.sqrt(all.reduce((sum, one) => sum + one * one, 0) / all.length)
        expect(loud > 0.08 && loud < 0.13).toBe(true)
        expect(all.every(one => Math.abs(one) <= 0.901)).toBe(true)
        expect(all.length / 22050 < 1.5).toBe(true)
      }
  })
test('a voice is a WAV that every kind of session can play', () => {
  // A WAV of 16 bits, one channel: what every kind of session can play.
  const { base64, mime } = sayingOf({ shape: 'classic' }, { mood: 'cheer' })!
  expect(mime).toBe('audio/wav')
  expect(base64.startsWith('UklGR')).toBe(true)
  expect(base64.length < 1_000_000).toBe(true)
})

// VS Code's limits, from VSCODE.md.
const Named = (type: string) => type as never
const elements = { Box: Named('Box'), Button: Named('Button'), Code: Named('Code'), Input: Named('Input'), Select: Named('Select'), Markdown: Named('Markdown'), Svg: Named('Svg') } as never
const nodes = (tree: unknown): { type: unknown; props: Record<string, unknown> }[] => {
  if (Array.isArray(tree)) return tree.flatMap(nodes)
  if (typeof tree !== 'object' || tree === null || !('type' in tree)) return []
  const { type, props = {}, children } = tree as { type: unknown; props?: Record<string, unknown>; children?: unknown }
  return [{ type, props }, ...nodes(children ?? props.children)]
}

test('every component keeps to what VS Code draws, in every look and at both ends of the width', SLOW, () => {
  for (const look of LOOKS)
    for (const [at, width] of [150, 240, 380, 700, 380].entries()) for (const tab of ['forms', 'data', 'code'] as const) {
      const kit = createKit(elements, look, width, { style: Object.values(LAB)[at]!.style })
      const tree = kit.sheet(demo(kit, { ...DEMO, open: 'row-7', hasNews: true, isMenuOpen: true, tab, isCallOpen: true, find: 'an', note: 'x' }, () => undefined))
      expect(overBudget(weigh(tree)).join()).toBe('')
      const all = nodes(tree)
      expect(all.length > 50).toBe(true)
      for (const { type, props } of all) {
        // A colour VS Code does not know is dropped without a word.
        for (const name of ['color', 'backgroundColor', 'borderColor'])
          if (props[name] !== undefined && !/^#[0-9a-f]{6}$/i.test(String(props[name]))) throw new Error(`${look.key}: ${name} ${String(props[name])}`)
        if (type !== 'Svg') continue
        if (/(?:width|height)="-/.test(String(props.source))) throw new Error(`${look.key}: a shape of less than nothing in ${width}: ${String(props.alt)}`)
        // A picture has no text of its own for a screen reader, and is shrunk with its words when it is wider than its room.
        if (typeof props.alt !== 'string') throw new Error(`${look.key}: a picture without alt`)
        if (Number(props.width) > width) throw new Error(`${look.key}: a picture of ${String(props.width)} in ${width}: ${props.alt}`)
        if (/<(script|image|foreignObject|title)\b|@import|url\(\s*["']?http/i.test(String(props.source))) throw new Error(`${look.key}: the painter leaves this out: ${props.alt}`)
      }
    }
})

test('a drawing held at its first frame still reads', () => {
  expect(turning(1)).toBe('')
  expect(/\.slide-0\{animation-delay:-/.test(turning(3))).toBe(true)
})

test('a notice says its tone in words, a shape and a colour, and has the buttons it was given', () => {
  const kit = createKit(elements, LOOKS[0]!, 380)
  for (const [tone, one] of Object.entries(TONES)) {
    const all = nodes(kit.notice({ key: 'n', tone: tone as Tone, problem: 'It broke.', cause: 'No room.', fix: 'Try again.', action: { label: 'Try again', onPress: () => undefined } }))
    const drawn = all.find(node => node.type === 'Svg')!
    expect(drawn.props.alt).toBe(`${one.word}. It broke. No room. Try again.`)
    expect(String(drawn.props.source).includes(LOOKS[0]!.ink[one.ink])).toBe(true)
    expect(all.filter(node => node.type === 'Button').map(node => node.props.key).join()).toBe('n-action')
  }
  expect(new Set(Object.values(TONES).map(one => one.mark)).size).toBe(4)
})

test('a blank says the same with the bot and without it', () => {
  const kit = createKit(elements, LOOKS[0]!, 380)
  for (const kind of Object.keys(BLANKS) as Blank[])
    for (const hasBot of [true, false]) {
      const all = nodes(kit.blank({ key: 'b', kind, title: 'Nothing here.', hint: 'Look later.', hasBot }))
      expect(all.some(node => node.props.alt === 'Nothing here. Look later.')).toBe(true)
    }
})

const DAY = { done: 3, running: 1, broken: 1, needs: 2, waiting: 3 }
const folded = (options: { track?: typeof DAY; at?: number; mood?: keyof typeof MOVES; width?: number; isStill?: boolean; hasFlag?: boolean } = {}) =>
  nodes(createKit(elements, LOOKS[0]!, options.width ?? 380, { isStill: options.isStill, hasFlag: options.hasFlag }).folded('f', ['Nothing needs you'], options.mood ?? 'watch', () => undefined, { track: options.track, at: options.at })).find(node => node.type === 'Svg')!.props
const placeIn = (source: unknown) => Number(/class="place" transform="translate\((-?[\d.]+) /.exec(String(source))![1])

test('the day track has a block for each task, and the bot stands at the first that is not done', () => {
  const { source, alt } = folded({ track: DAY })
  expect([...String(source).matchAll(/class="block-(\w+)"/g)].map(one => one[1]).join()).toBe('done,done,done,running,broken,needs,needs,waiting,waiting,waiting')
  expect(alt).toBe('Nothing needs you. 3 of 10 done')
  expect(String(source).includes('>3 of 10<')).toBe(true)
  const fourth = Number(/class="block-running" x="([\d.]+)"/.exec(String(source))![1])
  expect(Math.abs(placeIn(source) + 16 - (fourth + 14)) <= 1).toBe(true)
  // More is done: it stands further on.
  expect(placeIn(folded({ track: { ...DAY, done: 5, needs: 0 } }).source) > placeIn(source)).toBe(true)
  // All is done: it stands on the last block, not beside it.
  expect(placeIn(folded({ track: { done: 3, running: 0, broken: 0, needs: 0, waiting: 0 } }).source)).toBe(14 + 2 * 31 + 14 - 16)
  // Without the track there is none.
  expect(String(folded().source).includes('block-')).toBe(false)
})

test('the bot glides: every move eases or runs evenly, but for its cursor and the turn of its legs', () => {
  for (const [mood, css] of Object.entries({ ...MOVES, walk: walking(60, 60), roam: roaming(276, 0, 'call') })) {
    if (/steps\(/.test(css)) throw new Error(`${mood} jumps`)
    for (const [rule] of css.matchAll(/\.[\w-]+\{animation:[^}]*step-end[^}]*\}/g)) if (!/^\.(turn|going|stood)\{/.test(rule)) throw new Error(`${mood} jumps: ${rule}`)
    // A loop ends where it began, or it is out of sight there.
    for (const [frames, name, first] of css.matchAll(/@keyframes ([\w-]+)\{([^{]*)\{(?:[^{}]*\{[^{}]*\}|[^{}]*\})*?\}\}/g))
      if (!/^0%.*100%/.test(first!) && !/opacity:0/.test(frames) && !['turn-legs', 'way', 'going', 'stood'].includes(name!) && css !== roaming(276, 0, 'call')) throw new Error(`${mood}: ${name} does not close`)
  }
})

test('the day track keeps within its drawing, from no task to very many, and loses no kind of task', () => {
  for (const width of [150, 240, 380, 700])
    for (const track of [{ done: 0, running: 0, broken: 0, needs: 0, waiting: 0 }, { done: 4, running: 0, broken: 0, needs: 0, waiting: 0 }, DAY, { done: 60, running: 1, broken: 1, needs: 1, waiting: 90 }]) {
      const { source } = folded({ track, width })
      const room = width - 38
      for (const [, x, wide] of String(source).matchAll(/class="block-\w+" x="([\d.]+)" y="54" width="([\d.]+)"/g)) if (Number(x) + Number(wide) > room || Number(wide) < 1) throw new Error(`a block at ${x} in ${room}`)
      expect(placeIn(source) >= 14 && placeIn(source) + 52 <= room).toBe(true)
      for (const [kind, n] of Object.entries(track)) expect(String(source).includes(`class="block-${kind}"`)).toBe(n > 0)
    }
})

test('on the day track the bot walks about its place, within the drawing, and stands for news and when Claude waits', () => {
  for (const mood of Object.keys(MOVES) as (keyof typeof MOVES)[]) expect(/\.walk\{animation/.test(String(folded({ track: DAY, mood }).source))).toBe(WALKS.includes(mood))
  expect(WALKS.includes('knock')).toBe(false)
  for (const width of [150, 380])
    for (const done of [0, 3, 40]) {
      const source = String(folded({ track: { ...DAY, done }, width }).source)
      const ways = [...(/@keyframes walk\{(.*?\})\}/.exec(source)?.[1] ?? '').matchAll(/translateX\((-?\d+)px\)/g)].map(one => Number(one[1]))
      expect(ways.length).toBe(2)
      for (const way of ways) expect(placeIn(source) + way >= 14 && placeIn(source) + way + 52 <= width - 38).toBe(true)
    }
  // At either end it walks one way only; with no room it stands.
  expect(/NaN|Infinity/.test(walking(0, 60) + walking(60, 0))).toBe(false)
  // It goes on where the clock has it.
  expect(walking(60, 60, 37).includes('16s linear -5.00s infinite')).toBe(true)
  expect(walking(0, 2)).toBe('')
})

const ROAMS = ['think', 'work', 'watch', 'happy', 'call'] as const
// The frames of one animation, as the share of the round and what holds there.
const framesOf = (css: string, name: string) => {
  const body = new RegExp(`@keyframes ${name}\\{((?:[^{}]*\\{[^{}]*\\})*)\\}`).exec(css)![1]!
  return [...body.matchAll(/([\d.]+)%\{([^}]*)\}/g)].map(one => [Number(one[1]), one[2]!] as const)
}

test('without a track the bot walks from end to end under the words, and stands where it was when its mood holds it', () => {
  for (const width of [150, 380, 700]) {
    const far = width - 38 - 66
    const source = String(folded({ at: 5, width }).source)
    expect(source.includes('block-')).toBe(false)
    const ways = framesOf(source, 'walk').map(([, css]) => Number(/translate\((-?\d+)px/.exec(css)![1]))
    expect(Math.min(...ways)).toBe(0)
    expect(Math.max(...ways) <= far && Math.max(...ways) > far - 3).toBe(true)
    expect(ways.at(-1)).toBe(0)
    // Where it is held is where it was walking at that time.
    const css = roaming(far, 0, 'watch')
    const round = Number(/\.walk\{animation:walk ([\d.]+)s/.exec(css)![1])
    const all = framesOf(css, 'walk').map(([at, one]) => [at / 100, Number(/translate\((-?\d+)px/.exec(one)![1])] as const)
    for (let share = 0.01; share < 1; share += 0.07) {
      const n = all.findIndex(([at]) => at > share)
      const [[from, x], [to, next]] = [all[n - 1]!, all[n]!]
      const now = x + ((next - x) * (share - from)) / (to - from)
      expect(Math.abs(strolled(far, share * round) - now) <= 1).toBe(true)
      expect(Math.abs(placeIn(folded({ at: share * round, width, mood: 'alarm' }).source) - 14 - now) <= 1).toBe(true)
    }
    expect(/\.walk\{animation/.test(String(folded({ at: 5, width, mood: 'knock' }).source))).toBe(false)
  }
  expect(strolled(-5, 3)).toBe(0)
  expect(String(folded({ at: 5, isStill: true }).source).includes('animation')).toBe(false)
})

test('on its way it takes out a phone and a tablet, peeks and rests, but neither rests nor peeks while Claude works', () => {
  const does = (css: string, name: string) => new Set(framesOf(css, name).map(([, one]) => one)).size > 1
  for (const mood of ROAMS) {
    const css = roaming(276, 0, mood)
    const isBusy = mood === 'think' || mood === 'work'
    for (const name of ['phone', 'tablet', 'tick-2']) expect(does(css, name)).toBe(true)
    for (const name of ['duck', 'sit', 'doze']) expect(does(css, name)).toBe(!isBusy)
    // Every loop closes, in time order.
    for (const name of ['walk', 'gaze', 'duck', 'sit', 'hand', 'hand-too', 'phone', 'tablet']) {
      const all = framesOf(css, name)
      expect(all[0]![0]).toBe(0)
      expect(all.at(-1)![0]).toBe(100)
      expect(all[0]![1]).toBe(all.at(-1)![1])
      for (const [n, [at]] of all.entries()) if (n > 0 && at < all[n - 1]![0]) throw new Error(`${mood}: ${name} goes back in time at ${at}`)
    }
    // A change of mood does not move it.
    expect(framesOf(css, 'walk').join()).toBe(framesOf(roaming(276, 0, 'watch'), 'walk').join())
  }
  // The dog has no hands.
  expect(does(roaming(276, 0, 'watch', false), 'phone')).toBe(false)
  expect(String(nodes(createKit(elements, LOOKS[0]!, 380, { shape: 'dog' }).folded('f', ['x'], 'watch', () => undefined, { at: 3 })).find(node => node.type === 'Svg')!.props.source).includes('class="phone"')).toBe(false)
  // Who wants less motion never sees what it has with it.
  expect(bot(LOOKS[0]!, 0, 0, 'watch', { isRoaming: true }).includes('<style>.stood,.phone,.tablet,.doze{opacity:0}')).toBe(true)
})

test('a bot that is held still has its day track without any motion', () => {
  expect(String(folded({ track: DAY, isStill: true }).source).includes('animation')).toBe(false)
})

test('the prompt on its face says the state by its sign, not by colour alone', () => {
  const face = (mood: keyof typeof MOVES) => /class="eyes">(.*?)<\/g><\/g><\/g>/.exec(bot(LOOKS[0]!, 0, 0, mood, { isStill: true }))![1]!.replace(/fill="[^"]*"/g, '')
  const [ease, asks, broke] = [face('watch'), face('call'), face('alarm')]
  expect(new Set([ease, asks, broke, face('sleep'), face('done')]).size).toBe(5)
  expect(face('knock')).toBe(asks)
  expect(ease.includes('class="cursor"')).toBe(true)
})

test('every version of the bot says each state in its pose, knocks, and has the flag', () => {
  expect(shapeOf('gone')).toBe('prompt')
  for (const [shape] of SHAPES) {
    expect(shapeOf(shape)).toBe(shape)
    const draw = (mood: keyof typeof MOVES, hasFlag = false) => bot(LOOKS[0]!, 0, 0, mood, { isStill: true, hasFlag, shape })
    for (const mood of Object.keys(MOVES) as (keyof typeof MOVES)[]) expect(/undefined|NaN|animation/.test(draw(mood))).toBe(false)
    // Without its motion no two of these look the same.
    expect(new Set((['watch', 'call', 'knock', 'alarm', 'work', 'done', 'sleep', 'tired'] as const).map(mood => draw(mood))).size).toBe(8)
    for (const name of ['trunk', 'arm', 'other', 'odd', 'even']) expect(draw('knock').includes(`class="${name}"`)).toBe(true)
    expect(draw('sleep', true).includes('class="flag"')).toBe(true)
  }
  expect(new Set(SHAPES.map(([shape]) => bot(LOOKS[0]!, 0, 0, 'watch', { shape }))).size).toBe(SHAPES.length)
})

test('the dog wags its tail, but not when something is wrong, and turns round with all of itself', () => {
  const draw = (mood: keyof typeof MOVES) => bot(LOOKS[0]!, 0, 0, mood, { shape: 'dog' })
  for (const mood of ['watch', 'call', 'done', 'work'] as const) expect(draw(mood).includes('.tail{animation:wag')).toBe(true)
  for (const mood of ['alarm', 'sleep', 'tired'] as const) expect(draw(mood).includes('wag')).toBe(false)
  expect(draw('watch').includes('class="turn"')).toBe(true)
  // It waves a paw where it stands, and walks on all four.
  expect(draw('call').includes('class="arm"')).toBe(true)
  expect(bot(LOOKS[0]!, 0, 0, 'call', { shape: 'dog', isWalking: true }).includes('class="arm"')).toBe(false)
  // Its legs turn with it: turned twice they would go the wrong way.
  expect(draw('watch').includes('class="legs"')).toBe(false)
  expect(/\.legs,\.turn\{animation:way/.test(walking(60, 60))).toBe(true)
})

test('the dog stands, sits and lies, opens its mouth to bark, and faces you as it turns round', () => {
  const draw = (mood: keyof typeof MOVES, more = {}) => bot(LOOKS[0]!, 0, 0, mood, { shape: 'dog', ...more })
  // Asleep it has no head up in the air, and no legs; only its back breathes.
  expect(draw('sleep').includes('class="back"') && draw('sleep').includes('.back{animation:sigh')).toBe(true)
  for (const name of ['head', 'odd', 'tail']) expect(draw('sleep').includes(`class="${name}"`)).toBe(false)
  // Who sits keeps its rump on the ground, and has no legs to walk with.
  for (const mood of ['watch', 'call', 'hello', 'tired'] as const) {
    expect(draw(mood).includes('class="odd"')).toBe(false)
    expect(draw(mood).includes('.trunk{animation:none}')).toBe(true)
    expect(draw(mood, { isWalking: true }).includes('class="odd"')).toBe(true)
  }
  for (const mood of ['ping', 'call', 'alarm'] as const) expect(draw(mood).includes('.bark{animation:bark')).toBe(true)
  for (const mood of ['watch', 'sleep', 'work'] as const) expect(draw(mood).includes('class="bark"')).toBe(false)
  // Held still, its mouth is shut and only one pose shows.
  expect(draw('call', { isStill: true }).includes('<style>.pose-sit,.pose-lie,.pose-front,.bark{opacity:0}</style>')).toBe(true)
  // Its tail stays on, also in a dance, in which others lift that arm.
  expect(draw('dance').lastIndexOf('.other{animation:none}') > draw('dance').lastIndexOf('.other{animation:up')).toBe(true)
  expect(draw('work').includes('.pose-front{animation:front')).toBe(true)
  const css = roaming(276, 0, 'watch', false)
  for (const name of ['pose-up', 'pose-sit', 'pose-lie', 'pose-head', 'front', 'doze-at']) expect(css.includes(`@keyframes ${name}{`)).toBe(true)
  expect(roaming(276, 0, 'work', false).includes('opacity:1')).toBe(true)
  expect(roaming(276, 0, 'watch').includes('pose-')).toBe(false)
})
test('the dog says something else for each mood, as loud as the others, and never for a silent one', SLOW, () => {
  expect(Object.keys(DOG_TUNES).sort().join()).toBe(Object.keys(TUNES).sort().join())
  expect(new Set(Object.values(DOG_TUNES).map(one => JSON.stringify(one))).size).toBe(Object.keys(DOG_TUNES).length)
  for (const child of [undefined, 'T-1', 'T-5'])
    for (const tune of Object.values(DOG_TUNES)) {
      const all = samplesOf({ shape: 'dog', child }, tune)
      const loud = Math.sqrt(all.reduce((sum, one) => sum + one * one, 0) / all.length)
      expect(loud > 0.08 && loud < 0.13 && all.every(one => Math.abs(one) <= 0.901) && all.length / 22050 < 1.5).toBe(true)
    }
})

test('the bot knocks three times on an edge, then stands there with its arm up', () => {
  const moving = bot(LOOKS[0]!, 0, 0, 'knock')
  expect(/\.all\{animation:lean 2\.4s ease-in-out 3\}/.test(moving)).toBe(true)
  const held = bot(LOOKS[0]!, 0, 0, 'knock', { isStill: true })
  expect(held.includes('animation')).toBe(false)
  expect(held.includes('.arm{transform:translateY(-8px)}')).toBe(true)
  expect(held.includes('.all{transform:translateX(24px)}')).toBe(true)
  expect(bot(LOOKS[0]!, 0, 0, 'call').includes('lean')).toBe(false)
})

test('the flag goes up when something is done, and stays beside the bot in any mood', () => {
  const draw = (mood: keyof typeof MOVES, hasFlag = false) => bot(LOOKS[0]!, 0, 0, mood, { hasFlag })
  expect(draw('done').includes('.flag{animation:raise .9s ease-out 1}')).toBe(true)
  expect(draw('sleep').includes('class="flag"')).toBe(false)
  for (const mood of Object.keys(MOVES) as (keyof typeof MOVES)[]) expect(draw(mood, true).includes('class="flag"')).toBe(true)
  // It went up once: it does not go up again with every change of mood.
  expect(draw('sleep', true).includes('raise')).toBe(false)
})

test('the strip is half as high as the card, and has its number only where there is one', () => {
  const strip = (width: number, count?: { n: number; label: string }) =>
    nodes(createKit(elements, LOOKS[0]!, width).strip({ title: 'Groot', note: '4 min ago', mood: 'watch', head: 'Hello', line: 'Next: A-1 A step', count })).find(node => node.type === 'Svg')!.props
  const wide = strip(380, { n: 3, label: 'for you' })
  // Four more than its words need: the foot of its plate.
  expect(/height="60"/.test(String(wide.source))).toBe(true)
  expect(wide.alt).toBe('Groot, 4 min ago. Hello. Next: A-1 A step. 3 for you')
  expect(String(strip(380).source).includes('for you')).toBe(false)
  expect(/height="100"/.test(String(strip(200, { n: 3, label: 'for you' }).source))).toBe(true)
})

test('every effect starts where it can be read, ends, and stands still for who asks for less motion', () => {
  for (const moment of MOMENTS)
    for (const [name, effect] of Object.entries(EFFECTS[moment]) as [string, { frames: string; ms: number; times?: number | string }][]) {
      const drawn = animate(moment, '<rect/>', { ...STYLE.motion, use: { ...STYLE.motion.use, [moment]: name } })
      const seen = [...effect.frames.matchAll(/opacity:([\d.]+)/g)].map(one => Number(one[1]))
      // The ground of a change is the one thing that ends as nothing.
      if (moment !== 'change' && Math.min(1, ...seen) < 0.3) throw new Error(`${moment} ${name} hides what it moves`)
      for (const [, axis, far] of effect.frames.matchAll(/translate([XY])\((-?\d+)px/g)) if (Math.abs(Number(far)) > (axis === 'X' ? 5 : 3)) throw new Error(`${moment} ${name} leaves its drawing`)
      expect(effect.times === 'infinite').toBe(moment === 'load')
      expect(effect.ms <= 2400).toBe(true)
      expect(drawn.indexOf('prefers-reduced-motion:no-preference') < drawn.indexOf('animation:')).toBe(true)
      expect(animate(moment, '<rect/>', { ...STYLE.motion, use: { ...STYLE.motion.use, [moment]: 'none' } })).toBe(moment === 'change' ? '' : '<rect/>')
    }
})

test('a style is set in part, and the rest stays', () => {
  const style = styleOf({ density: 'tight', motion: { pace: 2, use: { enter: 'rise' } } })
  expect(style.view).toBe('expanded')
  expect(style.motion.use.enter).toBe('rise')
  expect(style.motion.use.open).toBe(STYLE.motion.use.open)
  expect(animate('enter', '<rect/>', style.motion).includes('600ms')).toBe(true)
  expect(animate('enter', '<rect/>', { ...style.motion, easing: 'steps' }).includes('steps(')).toBe(true)
})

test('a row says less in a smaller view, and keeps its state and its news', () => {
  const said = (view: 'expanded' | 'compact' | 'minimal', change?: 'new', state: 'held' | 'broken' = 'held') => {
    const all = nodes(createKit(elements, LOOKS[0]!, 380, { style: { view } }).row({ key: 'r', id: 'A-1', name: 'Name', state, line: 'The line', corner: '02-01', change, onPress: () => undefined }))
    return all.filter(node => node.type === 'Svg').map(node => String(node.props.alt)).join(' / ')
  }
  expect(said('expanded')).toBe(' / Name, 02-01 / Blocked. The line')
  expect(said('minimal')).toBe(' / Name, Blocked')
  expect(said('minimal', 'new')).toBe(' / Name, New')
  expect(said('minimal', 'new', 'broken')).toBe(' / Name, Needs fixing')
  expect(said('expanded', 'new')).toBe(' / Name, 02-01 / New. Blocked. The line')
})

test('a folded section keeps its count, its news and its summary, and draws none of its rows', () => {
  const kit = createKit(elements, LOOKS[0]!, 380)
  const alts = (isFolded: boolean) => nodes(kit.section('Waiting', kit.words('A row'), { count: 3, news: 2, isFolded, onFold: () => undefined, summary: 'A-1, A-2' })).map(node => node.props.alt).filter(Boolean).join(' / ')
  expect(alts(true)).toBe('Waiting, 3, 2 new / A-1, A-2')
  expect(alts(false)).toBe('Waiting, 3, 2 new / A row')
})

test('only what is drawn in a reveal opens, also when drawing it fails', () => {
  const kit = createKit(elements, LOOKS[0]!, 380)
  const isMoving = (tree: unknown) => nodes(tree).some(node => String(node.props.source).includes('fx-open'))
  expect(isMoving(kit.reveal(() => kit.words('x')))).toBe(true)
  expect(isMoving(kit.words('x'))).toBe(false)
  try { kit.reveal(() => { throw new Error('no') }) } catch { /* as meant */ }
  expect(isMoving(kit.words('x'))).toBe(false)
})

// 3 is what WCAG asks of a control's edge.
test('the edge of a button can be seen on the sheet and on the band of every look', () => {
  for (const look of LOOKS)
    for (const ground of [look.back, look.band ?? look.back]) {
      const ratio = contrast(look.ink.ring, ground)
      if (ratio < 3) throw new Error(`${look.key}: ring on ${ground} is ${ratio.toFixed(2)}`)
    }
})

test('the one in use among several is told by a tick, and no other has one', () => {
  const kit = createKit(elements, LOOKS[0]!, 380)
  const labels = nodes(kit.choice('c', [['a', 'Low'], ['b', 'Mid']] as const, 'b', () => undefined)).filter(node => node.type === 'Button').map(node => String(node.props.label).replace(/\u00a0/g, ' ').trim())
  expect(labels.join()).toBe('Low,\u2713 Mid')
})

test('an arrow, the refresh icon and a switch are pressed in 24 pixels, and rows of buttons stand that far apart', () => {
  for (const density of ['airy', 'cosy', 'tight'] as const) {
    const kit = createKit(elements, LOOKS[0]!, 380, { style: { density } })
    const tall = (tree: unknown, part: string) => Math.round(Number(nodes(tree).find(node => String(node.props.key).replace('block-', '') === part)?.props.height) * 18.1875)
    expect(tall(kit.arrow('a', true, () => undefined), 'a-face')).toBe(24)
    expect(tall(kit.refresh('r', () => undefined), 'r-face')).toBe(24)
    const toggle = kit.toggle('t', true, () => undefined)
    expect(tall(toggle, 't-above') + tall(toggle, 't-edge') + tall(toggle, 't-under')).toBe(24)
    // The knob, the track on both its sides, two links each, and the strips above and below.
    expect(nodes(toggle).filter(node => node.type === 'Markdown').length).toBe(7)
    const gap = Math.max(...nodes(kit.under('u', null)).map(node => Number(node.props.gap ?? 0)))
    expect(Math.round(17 + gap * 18.1875) >= 24).toBe(true)
  }
})

test('the line that VS Code draws under a link never shows at an arrow, the refresh icon or a switch', () => {
  const kit = createKit(elements, LOOKS[0]!, 380)
  // The height through which each link is seen: that of the nearest Box around it that cuts.
  const seen = (node: unknown, cut = Infinity): number[] => {
    if (Array.isArray(node)) return node.flatMap(one => seen(one, cut))
    if (typeof node !== 'object' || node === null) return []
    const { type, props = {}, children = props.children } = node as { type?: unknown; props?: Record<string, unknown>; children?: unknown }
    if (type === 'Markdown') return [cut]
    return seen(children, props.overflow === 'hidden' && props.height !== undefined ? Number(props.height) * 18.1875 : cut)
  }
  for (const tree of [kit.arrow('a', true, () => undefined), kit.arrow('a', false, () => undefined), kit.refresh('r', () => undefined), kit.toggle('t', true, () => undefined), kit.toggle('t', false, () => undefined)]) {
    expect(seen(tree).length > 0).toBe(true)
    expect(Math.max(...seen(tree)) <= 12.1).toBe(true)
  }
})

test('a switch can be seen in every look, on and off, and has another shape for each', () => {
  for (const look of LOOKS) {
    // 3 is what WCAG asks of a control's edge and of what tells its state.
    for (const [part, ground] of [[look.orange, look.back], [look.ink.mute, look.back]] as const) expect(contrast(part, ground) >= 3).toBe(true)
    const kit = createKit(elements, look, 380)
    const fills = (isOn: boolean) => nodes(kit.toggle('t', isOn, () => undefined)).map(node => node.props.backgroundColor).filter(Boolean)
    expect(fills(true).slice(0, 2).join()).toBe([look.orange, look.orange].join())
    expect(fills(false).slice(0, 2).join()).toBe([look.ink.mute, look.back].join())
  }
})

const WORKERS = ['reading', 'searching', 'building', 'testing', 'queued', 'quiet', 'working'] as const
const kidsOf = (...tasks: string[]) => tasks.map((task, n): Kid => ({ id: `D-10${n + 1}`, task: task as Kid['task'], said: '14 min', age: 1 }))
const eachFamily = (look: (drawn: { source: string; height: number; alt: string }, name: string) => void, kids: Kid[], options: { width?: number; isStill?: boolean; clock?: number } = {}) => {
  for (const [shape] of SHAPES) {
    const o = { look: LOOKS[0]!, shape, width: options.width ?? 380, isStill: options.isStill, clock: options.clock ?? 7 }
    for (const head of HEADS) look(familyHead(o, kids, head), `${shape} ${head}`)
    for (const line of FAMILY_LINES) look(familyLine(o, kids, line), `${shape} ${line}`)
  }
}

test('every family draws well: its loops close in time order, and it stays within what VS Code allows', SLOW, () => {
  for (const tasks of [[...WORKERS], ['building'], ['stuck', 'building', 'quiet'], ['finished', 'testing']])
    eachFamily(({ source }, name) => {
      if (/NaN|undefined|Infinity/.test(source)) throw new Error(`${name}: a number is missing`)
      if (source.length > LIMITS.source * 0.6) throw new Error(`${name}: ${source.length} characters`)
      for (const [, move, body] of source.matchAll(/@keyframes ([\w-]+)\{((?:[^{}]*\{[^{}]*\})*)\}/g)) {
        // Those of the family's own round have three decimals.
        const times = [...body!.matchAll(/(\d+\.\d{3})%(?=\{)/g)].map(one => Number(one[1]))
        for (const [n, time] of times.entries()) if (n > 0 && (time < times[n - 1]!)) throw new Error(`${name}: ${move} goes back in time at ${time}`)
      }
      // Each move that is used is there: the names of several bots in one drawing must not get mixed up.
      for (const [, used] of source.matchAll(/animation:([\w-]+) /g)) if (used !== 'none' && !source.includes(`@keyframes ${used}{`)) throw new Error(`${name}: ${used} is missing`)
    }, kidsOf(...tasks), { width: 380 })
})

test('a family that holds still has no motion, and who needs the user is always there and named', () => {
  eachFamily(({ source }, name) => { if (/animation/.test(source)) throw new Error(`${name} moves`) }, kidsOf('building', 'testing', 'queued'), { isStill: true })
  for (const width of [220, 380])
    eachFamily(({ source }, name) => { if (!/>[^<]*D-107/.test(source)) throw new Error(`${name} at ${width} does not name it`) }, kidsOf('building', 'reading', 'testing', 'queued', 'reading', 'quiet', 'stuck'), { width })
})

test('the parent does what fits the child, and leaves who sleeps alone', () => {
  const cares = (task: string, shape: 'classic' | 'dog' = 'classic') => new Set(careOf([task as Kid['task'], 'building'], 380, shape).stops.filter(one => one.n === 0).map(one => one.care))
  expect(cares('queued').has('play')).toBe(true)
  expect(cares('searching').has('guide')).toBe(true)
  expect(cares('reading').has('tell')).toBe(true)
  expect(cares('building').has('check')).toBe(true)
  expect([...cares('quiet')].join()).toBe('look')
  // The dog has no hands.
  for (const task of WORKERS) for (const care of cares(task, 'dog')) expect(care === 'check' || care === 'guide').toBe(false)
})

test('a press finds who stands there at that moment, in every version', () => {
  const kids = (['building', 'searching', 'testing', 'queued'] as const).map((task, n) => ({ id: `D-${n + 1}`, task, said: '5 min' }))
  for (const shape of ['classic', 'dog'] as const)
    for (const kind of [...HEADS, ...FAMILY_LINES])
      for (let clock = 0; clock < 60; clock += 1.3) {
        const o = { look: lookOf('classic'), shape, width: 342, clock }
        const found = kids.map(one => familyAt(o, kids, kind, familyPlace(o, kids, kind, one.id)))
        if (kind === 'turns') expect(found.includes(kids[Math.floor((clock % 18) / 4.5)]!.id)).toBe(true)
        else if (kind === 'spotlight' || kind === 'list') continue
        else expect(`${kind} ${clock.toFixed(1)} ${found.join()}`).toBe(`${kind} ${clock.toFixed(1)} D-1,D-2,D-3,D-4`)
        // Where the parent stands alone, it is the parent that answers.
        if (['row', 'peek', 'turns', 'least', 'train', 'names', 'parade'].includes(kind)) expect(familyAt(o, kids, kind, familyPlace(o, kids, kind, PARENT))).toBe(PARENT)
      }
  expect(familyAt({ look: lookOf('classic'), shape: 'classic', width: 342 }, [], 'row', 20)).toBe('')
})
test('who was pressed stays where it was, however long it is asked', () => {
  const kids = (['building', 'testing'] as const).map((task, n) => ({ id: `D-${n + 1}`, task, said: '' }))
  for (const kind of [...HEADS, ...FAMILY_LINES])
    for (const id of ['D-2', PARENT]) {
      const at = (clock: number) => familyPlace({ look: lookOf('classic'), shape: 'classic', width: 342, clock, focus: { id, at: 8 } }, kids, kind, id)
      expect(at(21)).toBe(at(8))
    }
})

test('Auto keeps all in sight that the user has to see', () => {
  const kids = (...tasks: string[]) => tasks.map((task, n) => ({ id: `D-${n + 1}`, task, said: '' })) as never
  expect(headFor(kids('stuck', 'testing'), 'auto', 340)).toBe('spotlight')
  expect(headFor(kids('stuck', 'testing'), 'auto', 340, 'D-1')).toBe('spotlight')
  expect(headFor(kids('stuck', 'testing'), 'auto', 340, 'D-2')).toBe('words')
  expect(headFor(kids('stuck', 'stuck'), 'auto', 340)).toBe('words')
  expect(headFor(kids('stuck', 'stuck', 'testing', 'testing'), 'auto', 340)).toBe('list')
  expect(headFor(kids('testing', 'testing', 'testing'), 'auto', 340)).toBe('words')
  // Too narrow for the words of three.
  expect(headFor(kids('testing', 'testing', 'testing'), 'auto', 236)).toBe('list')
  expect(headFor(kids('stuck'), 'house', 340)).toBe('house')
  const narrow = familyHead({ look: lookOf('classic'), shape: 'classic', width: 230 }, [{ id: 'LONG-12345', task: 'stuck', said: '' }], 'spotlight')
  expect(/needs you|asks/.test(narrow.source)).toBe(true)
})
test('in the house a press anywhere in a room is for who lives there', () => {
  const kids = (['building', 'searching', 'testing'] as const).map((task, n) => ({ id: `D-${n + 1}`, task, said: '' }))
  for (const clock of [0, 3, 9, 20])
    expect([14, 60, 100, 130, 200, 240, 320].map(x => familyAt({ look: lookOf('classic'), shape: 'classic', width: 342, clock }, kids, 'house', x, 84)).join()).toBe('D-1,D-1,D-1,D-2,D-2,D-3,D-3')
})
test('in the list and in the house it counts how far down the press is', () => {
  const kids = (['building', 'searching', 'testing'] as const).map((task, n) => ({ id: `D-${n + 1}`, task, said: '5 min' }))
  const o = { look: lookOf('classic'), shape: 'classic' as const, width: 342, clock: 3 }
  const { height } = familyHead(o, kids, 'list')
  expect([13, 39, height - 5].map(y => familyAt(o, kids, 'list', 200, y)).join()).toBe('D-1,D-2,D-3')
  expect(familyAt(o, kids, 'list', 20, 39)).toBe(PARENT)
  const x = familyPlace(o, kids, 'house', 'D-2')
  expect([familyAt(o, kids, 'house', x, 30), familyAt(o, kids, 'house', x, 90)].join()).toBe(`${PARENT},D-2`)
})

test('a new sound stops the one before it, be it a clip or a voice', () => {
  const signals: AbortSignal[] = []
  const $ = { audio: { play: (_: unknown, { signal }: { signal: AbortSignal }) => { signals.push(signal); return Promise.resolve() } } } as never
  play($, 'dance', 1, true)
  play($, 'done', 1, true)
  speak($, { shape: 'dog' }, { mood: 'hello' }, 1, true)
  play($, 'task', 1, true)
  expect(signals.map(one => one.aborted).join()).toBe('true,true,true,false')
  // A weaker one right after it stays silent, and stops nothing.
  speak($, { shape: 'dog' }, { mood: 'hop' })
  expect(signals.length).toBe(4)
  expect(signals[3]!.aborted).toBe(false)
})

test('who works has work in its hands, though its step is not known', () => {
  const draw = (shape: string, line: string, isStill = false) => familyLine({ look: lookOf('classic'), shape, width: 342, clock: 1, isStill } as never, [{ id: 'D-1', task: 'working', said: '' }, { id: 'D-2', task: 'reading', said: '' }], line as never).source
  for (const shape of ['classic', 'dog']) {
    expect(/class="c0-can"/.test(draw(shape, 'garden')) && /class="c0-bloom"/.test(draw(shape, 'garden'))).toBe(true)
    expect(/class="c0-hammer"/.test(draw(shape, 'little'))).toBe(true)
    // It stays at its work, and still has it when nothing moves.
    expect(/c0-chase/.test(draw(shape, 'garden'))).toBe(false)
    expect(/class="c0-can"/.test(draw(shape, 'garden', true))).toBe(true)
  }
  expect(/>Working</.test(draw('classic', 'garden')) && />Reading</.test(draw('classic', 'garden'))).toBe(true)
})
test('in the garden the words are whole or short, never cut', () => {
  const tasks = ['reading', 'searching', 'building', 'testing', 'queued', 'working'] as const
  const { source } = familyLine({ look: lookOf('classic'), shape: 'classic', width: 342 }, tasks.map((task, n) => ({ id: `D-${n}`, task, said: '' })), 'garden')
  for (const word of ['Read', 'Search', 'Build', 'Test', 'Wait', 'Work']) expect(source.includes(`>${word}<`)).toBe(true)
  expect(source.includes('…')).toBe(false)
})
test('when two need the user the line says so, and a press on its words is for the one they name', () => {
  const kids = [{ id: 'D-1', task: 'testing', said: '' }, { id: 'D-2', task: 'stuck', said: '' }, { id: 'D-3', task: 'stuck', said: '' }] as const
  const o = { look: lookOf('classic'), shape: 'classic' as const, width: 342, clock: 1 }
  for (const line of ['row', 'little', 'train', 'garden', 'least'] as const) expect(familyLine(o, kids, line).source.includes('D-2 +1 need you')).toBe(true)
  expect(/>\+1</.test(familyLine(o, kids, 'turns').source)).toBe(true)
  for (const line of ['row', 'little', 'train', 'garden'] as const)
    expect([100, 140, 170, 210].map(x => familyAt(o, kids, line, x, 50)).join()).toBe('D-2,D-2,D-2,D-2')
})

test('on Auto the line keeps who needs the user in sight while another one answers', () => {
  const kids = [{ id: 'T-1', task: 'working', said: '' }, { id: 'T-2', task: 'stuck', said: '' }] as const
  expect([lineFor(kids, 'auto', 320), lineFor(kids, 'auto', 320, 'T-2'), lineFor(kids, 'auto', 320, 'T-1')].join()).toBe('turns,turns,garden')
  const o = { look: lookOf('classic'), shape: 'classic' as const, width: 320, clock: 1, focus: { id: 'T-1', at: 1 } }
  expect(familyLine(o, kids, lineFor(kids, 'auto', 320, 'T-1')).source.includes('T-2 needs you')).toBe(true)
})
test('no part of a drawing has two moves of the same name', () => {
  const kids = (['testing', 'working', 'searching', 'stuck', 'quiet'] as const).map((task, n) => ({ id: `D-${n + 1}`, task, said: '' }))
  for (const shape of ['classic', 'prompt', 'dog'] as const)
    for (const crew of [kids, kids.filter(one => one.task !== 'stuck')])
      for (const line of ['least', 'names'] as const) {
        const rules = [...familyLine({ look: lookOf('classic'), shape, width: 460, clock: 1 }, crew, line).source.matchAll(/@keyframes ([\w-]+)(\{(?:[^{}]*\{[^{}]*\})*\})/g)]
        const seen = new Map<string, string>()
        for (const [, name, css] of rules) {
          if (seen.has(name!) && seen.get(name!) !== css) throw new Error(`${shape} ${line}: ${name} twice`)
          seen.set(name!, css!)
        }
        expect(seen.size > 0).toBe(true)
      }
})
test('a press on the words under a bot is for that bot, also where the parent stands', () => {
  const kids = (['working', 'working'] as const).map((task, n) => ({ id: `T-${n + 1}`, task, said: '' }))
  for (const kind of ['words', 'yard', 'clean'] as const)
    for (const clock of [0, 3, 7, 12, 20]) {
      const o = { look: lookOf('classic'), shape: 'classic' as const, width: 230, clock }
      for (const { id } of kids) for (const off of [-22, 0, 22]) expect(familyAt(o, kids, kind, familyPlace(o, kids, kind, id) + off, 74)).toBe(id)
    }
})
test('the words in the garden never touch, however narrow it is', SLOW, () => {
  const tasks = ['building', 'working', 'searching', 'searching', 'searching', 'searching'] as const
  for (let count = 2; count <= 6; count++)
    for (let width = 230; width <= 460; width++) {
      const crew = tasks.slice(-count).map((task, n) => ({ id: `D-${n}`, task, said: '' }))
      const { source } = familyLine({ look: lookOf('classic'), shape: 'classic', width }, crew, 'garden')
      const words = [...source.matchAll(/<text x="([\d.]+)" y="53"[^>]*>([^<]+)</g)].map(([, x, word]) => ({ x: Number(x), half: measure(word!, 11) / 2 }))
      expect(words.length > 0).toBe(true)
      words.slice(1).forEach((one, n) => { if (one.x - one.half < words[n]!.x + words[n]!.half + 1) throw new Error(`${count} at ${width}`) })
    }
})
test('both signs of a sleeping bot go on where they were when it is drawn again', () => {
  const { source } = familyLine({ look: lookOf('classic'), shape: 'classic', width: 342, clock: 10 }, [{ id: 'D-1', task: 'quiet', said: '' }, { id: 'D-2', task: 'testing', said: '' }], 'names')
  expect((source.match(/drift 4\.5s linear -\d/g) ?? []).length).toBe(2)
  expect(/animation-delay:1\.5s/.test(source)).toBe(false)
})
test('in a narrow list what an agent does goes before for how long', () => {
  const kids = (['reading', 'searching', 'testing', 'working'] as const).map((task, n) => ({ id: `Agent ${n + 1}`, task, said: '3 min' }))
  const at = (width: number) => familyHead({ look: lookOf('classic'), shape: 'prompt', width }, kids, 'list').source
  expect(at(214).includes('>Reading<')).toBe(true)
  expect(at(214).includes('3 min')).toBe(false)
  expect(at(324).includes('>Reading<') && at(324).includes('3 min')).toBe(true)
})
test('beside the words the bot has room for its flag and for the edge it knocks on', () => {
  for (const width of [200, 380]) {
    const drawn = nodes(createKit(elements, LOOKS[0]!, width, { hasFlag: true }).strip({ title: 'Groot', mood: 'knock', head: 'Hello', line: 'x' })).find(node => node.type === 'Svg')!.props
    const [, x] = /<g transform="translate\((\d+) 11\) scale\(\.75\)">/.exec(String(drawn.source))!
    // Its flag reaches 28 to the left of it, and the knock 103 to the right.
    expect(Number(x) - 28 * 0.75 >= 0).toBe(true)
    const words = Number(/<text x="(\d+)"[^>]*>Hello/.exec(String(drawn.source))![1])
    expect(words === 10 || words >= Number(x) + 103 * 0.75).toBe(true)
    // The wall stands where it knocks, only where there are words beside it, and its shadow has come along.
    expect(String(drawn.source).includes('d="M94 1V56"')).toBe(width === 380)
    expect(String(drawn.source).includes('class="shadow" d="M46 ')).toBe(true)
  }
})

test('a long line under the headline goes on in a second one', () => {
  const said = 'Update the tests, save the work, and then run the full check of everything once more'
  for (const [width, short, long] of [[440, 60, 60], [250, 100, 114]] as const) {
    const strip = (line: string) => String(nodes(createKit(elements, LOOKS[0]!, width).strip({ title: 'Groot', mood: 'work', head: 'Working', line, count: { n: 2, label: 'for you' } })).find(node => node.type === 'Svg')!.props.source)
    expect(strip('Short').includes(`height="${short}"`)).toBe(true)
    expect(strip(said).includes(`height="${long}"`)).toBe(true)
    const rows = [...strip(said).matchAll(/<text x="\d+" y="([\d.]+)"[^>]*>([^<]*)/g)].filter(([, , words]) => words !== 'Working' && words !== '2' && words !== 'for you')
    expect(rows.length).toBe(2)
    expect(rows[0]![2]!.startsWith('Update the tests')).toBe(true)
    expect(rows.every(([, y]) => Number(y) < long - 4)).toBe(true)
  }
})

// ---------- forms, calls, data and ways through a pane ----------

const kitAt = (width = 380, look = LOOKS[0]!) => createKit(elements, look, width)
const altsOf = (tree: unknown) => nodes(tree).filter(node => node.type === 'Svg').map(node => String(node.props.alt)).filter(Boolean)
const sourceOf = (tree: unknown) => String(nodes(tree).find(node => node.type === 'Svg')!.props.source)
// What the engine does when something is pressed, typed or picked. Its elements keep their handlers beside their props.
type Acting = { type?: unknown; props?: Record<string, unknown>; children?: unknown; onPress?: (e: unknown) => unknown; onEvent?: (e: unknown) => unknown }
const acting = (tree: unknown): Acting[] => {
  if (Array.isArray(tree)) return tree.flatMap(acting)
  if (typeof tree !== 'object' || tree === null || !('type' in tree)) return []
  const one = tree as Acting
  return [one, ...acting(one.children ?? one.props?.children)]
}
const act = (node: Acting | undefined, e: { kind?: 'submit' | 'change'; value?: string } = {}) => {
  const hears = node?.onEvent ?? node?.onPress
  if (!hears) throw new Error('nothing hears this')
  return hears(e)
}
const numbersIn = (source: string) => { if (/NaN|undefined|Infinity/.test(source)) throw new Error(source.slice(0, 400)); return source }

test('a field hears what is typed and sent, and an error takes the place of its hint', () => {
  const heard: string[] = []
  const draw = (error?: string) => kitAt().field({ key: 'f', label: 'Address', hint: 'With https', ...(error ? { error } : {}), onSubmit: value => heard.push(`sent ${value}`), onInput: value => heard.push(`typed ${value}`) })
  const input = acting(draw()).find(node => node.type === 'Input')!
  act(input, { kind: 'change', value: 'a' })
  act(input, { kind: 'submit', value: 'ab' })
  expect(heard.join()).toBe('typed a,sent ab')
  // Without a placeholder a screen reader would hear only "Plugin field".
  expect(input.props!.placeholder).toBe('Address')
  expect(altsOf(draw()).join('|')).toBe('Address|With https')
  expect(altsOf(draw('No such page')).join('|')).toBe('Address|Failed. No such page')
  expect(sourceOf(draw()).includes('rows')).toBe(false)
})

test('a search says how much is left, and a select gives back what was picked', () => {
  const said = (value: string, found: number) => altsOf(kitAt().search('s', 'Find', value, () => undefined, { found, of: 8 })).join('|')
  expect(said('', 8)).toBe('Find')
  expect(said('be', 1)).toBe('Find|1 of 8 found')
  expect(said('zz', 0)).toBe('Find|Nothing found in 8')
  let picked = ''
  const all = acting(kitAt().select('k', 'Look', [['a', 'One'], ['b', 'Two']] as const, 'a', value => { picked = value }))
  act(all.find(node => node.type === 'Select'), { value: 'b' })
  expect(picked).toBe('b')
  // VS Code refuses a select without options, and with it the whole drawing.
  expect(nodes(kitAt().select('k', 'Look', [], '' as never, () => undefined)).some(node => node.type === 'Select')).toBe(false)
})

test('a call says how it went in words, and a press on its method opens it', () => {
  let presses = 0
  const draw = (state: 'ok' | 'failed' | 'running' | 'waiting', ms?: number) => kitAt().call({ key: 'c', method: 'GET', name: '/v1', state, ...(ms === undefined ? {} : { ms }), onPress: () => { presses += 1 } })
  expect(altsOf(draw('ok', 840)).at(-1)).toBe('Worked · 840 ms')
  expect(altsOf(draw('failed', 10000)).at(-1)).toBe('Failed · 10.0 s')
  expect(altsOf(draw('running')).at(-1)).toBe('Running')
  act(acting(draw('ok')).find(node => node.type === 'Markdown'))
  expect(presses).toBe(1)
  expect([999, 59_949, 60_000, 180_000].map(tookOf).join()).toBe('999 ms,59.9 s,1 min,3 min')
})

test('a diff counts its lines in words, and does not take the names of the files for changes', () => {
  const git = '--- a/x.ts\n+++ b/x.ts\n@@ -1,2 +1,3 @@\n a\n-b\n+c\n+d'
  expect(altsOf(kitAt().diff('d', git))[0]).toBe('Changes, 2 added, 1 removed')
})

const COLUMNS = [{ label: 'Service' }, { label: 'State' }, { label: 'Time', isNumber: true }]
test('a table says all its cells, also when it is empty, narrow or has very long words', () => {
  expect(altsOf(kitAt().table({ columns: COLUMNS, rows: [['Web', { word: 'Up', ink: 'go' }]] }))[0]).toBe('Service: Web, State: Up, Time: none')
  expect(altsOf(kitAt().table({ columns: COLUMNS, rows: [], empty: 'No services' }))[0]).toBe('Service, State, Time. No services')
  for (const width of [150, 240, 380, 700])
    for (const rows of [[], [['x'.repeat(300), 'y'.repeat(80), '1']], [['a', 'b', 'c'], ['d']]]) {
      const source = numbersIn(sourceOf(kitAt(width).table({ columns: COLUMNS, rows })))
      for (const [, x, said] of source.matchAll(/<text x="([\d.-]+)"[^>]*>([^<]*)</g)) if (Number(x) < 0 || Number(x) + measure(said!, 10.5) > width - 38 + 1) throw new Error(`${width}: "${said}" at ${x} runs out`)
    }
  // The widest gives way, and a figure stays whole.
  expect(share([200, 40, 30], 170).join()).toBe('100,40,30')
  expect(share([90, 90, 20], 100).join()).toBe('40,40,20')
  expect(share([10, 10], 100).join()).toBe('10,10')
})

test('a number in a tile is made smaller before it is cut', () => {
  const size = (value: string) => Number(/font-size="([\d.]+)"[^>]*font-weight[^>]*>/.exec(sourceOf(kitAt(150).stats([{ label: 'L', value }])))![1])
  expect(size('12')).toBe(22)
  expect(size('1,234,567') < 22).toBe(true)
  expect(sourceOf(kitAt(150).stats([{ label: 'L', value: '1,234,567' }])).includes('1,234,567')).toBe(true)
})

test('a chart draws with no point, one point, equal points, gaps and figures below nought', () => {
  const draw = (values: (number | null)[], width = 380) => kitAt(width).chart({ label: 'Time', points: values.map((value, at) => ({ at: `${at}`, value })) })
  for (const width of [150, 380]) for (const values of [[], [null], [5], [0, 0], [3, 3, 3], [1, null, 2], [-4, 6], [Number.NaN, 2]]) numbersIn(sourceOf(draw(values, width)))
  expect(altsOf(draw([]))[0]).toBe('Time: no figures yet')
  expect(altsOf(draw([1, null, 4]))[0]).toBe('Time: now 4, lowest 1, highest 4, from 0 to 2, 1 without a figure')
  // What came before a gap is not said to be so now.
  expect(altsOf(draw([7, null]))[0]!.startsWith('Time: last 7')).toBe(true)
  // A gap parts the line.
  expect(sourceOf(draw([1, 2, null, 3, 4])).match(/<polyline/g)!.length).toBe(2)
})

test('the line of a chart can be seen in every look', () => {
  for (const look of LOOKS) if (contrast(look.ink.fresh, look.back) < 3) throw new Error(look.key)
})

test('tabs, crumbs and pages say where the user is, and lead on', () => {
  const went: string[] = []
  const pressAll = (tree: unknown) => { for (const node of acting(tree)) if (node.type === 'Button' || (node.type === 'Markdown' && String(node.props?.key).endsWith('-0-0'))) act(node) }
  const tabs = kitAt().tabs('t', [['a', 'One', 3], ['b', 'Two']] as const, 'b', value => went.push(value))
  expect(altsOf(tabs).join('|')).toBe('One, 3|Two, shown now')
  pressAll(tabs)
  const crumbs = kitAt().crumbs('c', [['home', 'Home'], ['web', 'Web']], to => went.push(to))
  expect(altsOf(crumbs).join('|')).toBe('Back to Home|Web, you are here')
  pressAll(crumbs)
  for (const at of [1, 2, 3, 99]) pressAll(kitAt().pages('p', at, 3, to => went.push(`${at}>${to}`)))
  expect(went.join()).toBe('a,b,home,1>2,2>1,2>3,3>2,99>2')
  expect(kitAt().pages('p', 1, 1, () => undefined)).toBe(null)
})
