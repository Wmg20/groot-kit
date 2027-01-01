# The bot: moods, motion and sound

**You will learn:** how the bot knows what to do, how it moves without being redrawn all the time, and how a dog's bark can come out of a bit of arithmetic.

## It's telling you something

You glance over at the bot, and you know whether you're needed. That's its whole job. So whatever it does has to be true: if it walks, something is being worked on.

<!-- picture: moods -->

In your own plugin, it takes one line to set a mood when something happens:

```tsx
on("turn.start", async ($, e, next) => {
  await update($, mood, () => ACTIVITY.thinking);
  return next(e);
});
```

`ACTIVITY` is a small list that says which mood goes with what: `ACTIVITY.permission` is `"knock"`, `ACTIVITY.failed` is `"alarm"`, and so on.

There are two kinds of moods. Some last only a moment, like `hop`, `hello` and `cheer`. We call them joys. The others, like `think` or `sleep`, go on until something changes.

Joys have a pecking order. Say the bot is cheering because your change was merged, and right then you click on something. A click gives a little `hop`, but `cheer` is stronger, so it keeps cheering. Nobody likes having their party interrupted.

## Nine characters

```tsx
createKit(elements, look, width, { shape: "dog" });
```

<!-- picture: shapes -->

They all have the same moods, so you can switch between them freely.

The dog is the odd one out. We see it from the side, so it needed a body of its own, which lives in `kit/dog.ts`:

<!-- picture: dog -->

When the dog turns round, it looks at you for a moment on the way, as a real one would. When it barks, it opens its mouth twice and then has a rest.

## How it moves

You can only redraw a pane ten times a second, which looks jerky. So how does the bot walk so smoothly?

The trick is that the picture moves on its own. An SVG can contain CSS, and CSS can animate things. We draw the bot once and then leave it alone.

```css
.tail { animation: wag 1.2s ease-in-out infinite; }

@keyframes wag {
  0%, 100% { transform: translateX(-2px); }
  50%      { transform: translateX(2px); }
}
```

In plain words: whatever is called `tail` plays `wag`, over and over, and one wag takes 1.2 seconds. At the beginning and the end it's a little to the left, and halfway through it's a little to the right.

Notice that it ends where it began. If it didn't, you'd see a twitch every 1.2 seconds.

A few other things we learned, all of them from looking at versions that felt wrong:

- Before a jump, a body crouches. Leave that out and the bot looks as if someone pulled it up on a string.
- A foot that's on the ground has to stay put. If the body moves forward by 2 pixels, the foot has to go back by 2. Otherwise the bot skates.
- Take away the motion and look again. Can you still tell what the mood is? If not, the pose needs work.

Some people get dizzy from things that move, and have told their computer so. Put every animation through `moving()` from `kit/motion.ts`, and it will stand still for them.

## How it walks

On its own line above the message box, the bot strolls from one end to the other. It doesn't march up and down like a guard, though. It stops to look at its phone, ticks something off on a tablet, peers over the edge or takes a nap.

What it does depends on what's going on. While Claude works, it never naps, because then you'd think that nothing was happening.

If you'd like to change its habits, look at `roaming` in `kit/motion.ts`. The big bot on the overview page follows the same plan, in `preview/perch.ts`.

## Sounds

Users can pick between two sets. **Clips** are small WAV files in `sounds/`, one for each mood. **Voices** are calculated on the spot, and each of the nine characters has its own.

```ts
play($, "done", volume);                          // a clip
speak($, { shape: "dog" }, { mood: "done" }, volume);  // the dog's voice
```

### How a sound is calculated

Sound is air shaking back and forth. If you write down where the air is, 22,050 times a second, you have a sound file. And if it's only numbers, you can work them out.

<!-- picture: wave -->

There are four things we play with:

- **Pitch** is how fast it shakes. A puppy is higher than a grown dog.
- **Overtones** are the extra, faster waves riding along. A flute has few of them, and a trumpet has lots.
- **The envelope** is how it starts and fades. A bell starts suddenly, and a hum creeps in.
- **Formants** are what a mouth does to a sound. Say "oo" and then "ah" on the same note, and you've just moved your formants.

The bark uses all four. The pitch shoots up and drops again within an eighth of a second, while the mouth goes from "oo" to "ah" and back. Add some breath and a rattle, and it's a dog. Change the numbers, and the same throat whines, growls, pants or snores. It's all in `kit/voices.ts`.

### When to keep quiet

A sound you hear every two minutes stops meaning anything, and you'll switch it off. So:

- Only make a sound for news. "Claude has started again" isn't news.
- Never play two at once. Right after a sound, only a more important one gets through.
- Always have an off switch, and check it before you play anything:

```ts
if (isSoundOn) play($, mood, volume);
```

## Add a mood

Put its name in `kit/motion.ts`, into `JOYS` (the weakest come first) or into `STANDING`. TypeScript will then complain about everything that's missing: how it moves, what floats around its head, which sound it makes. Work through the list until it stops complaining.

Then look at it on all nine characters. Something that's charming on the lamp can look alarming on the dog.

## Try it

Open the [design system page](../index.html), choose Dog at the top and go to "The bot". Press a few moods, and listen to them too.

## Read more

- [Using CSS animations](https://developer.mozilla.org/en-US/docs/Web/CSS/CSS_animations/Using_CSS_animations)
- [REFERENCES.md](../REFERENCES.md) lists what we read on motion and sound
