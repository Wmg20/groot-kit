# Words

How Groot speaks. The bot is a calm helper: it is brief, it says what is true, and it is only playful when there is time for it.

## Tone follows the moment

| Moment | Tone | Say | Not |
| --- | --- | --- | --- |
| A greeting, a merge | Warm | Merged! | Pull request was successfully merged |
| Everyday lines | Plain | 3 waiting | You currently have 3 items waiting |
| A question | Direct | Say yes or no | Please advise at your convenience |
| Something failed | Calm, no jokes, no blame | The setting was not saved. | Oops! You broke it |

## What went wrong

A `notice` has three parts, in this order:

1. **`problem`:** what happened, in one sentence. It stands in bold and must make sense alone.
2. **`cause`:** why, if we know. Leave it out rather than guess.
3. **`fix`:** what is still fine, or what to do next.

> **The check did not start.** The file is missing. Groot still shows the last board. `Try again` `Dismiss`

- Put it where the thing was pressed. A toast is for good news that may be missed; an error stays.
- `failed` is for what broke, `warning` for what may go wrong or is old, `info` for what is good to know, `done` for what worked.
- Remove it when the thing works again.

## Nothing to show

A `blank` says what is missing, then how it gets filled. Never claim that all is well when we do not know: "No board yet", not "Nothing needs you".

## Buttons

- One or two words that say what happens: `Check now`, `Try again`, `Start`. Not `OK` or `Submit`.
- `Dismiss` hides a message and changes nothing else.

## Small rules

- **Sentence case** everywhere. A full stop after a sentence, none after a label.
- **Time:** `5 min ago`, `3 h old`, `today`, `tomorrow`, then the date. Clock times as `20:00`.
- **Counts** as figures: `3 for you`.
- **States** use the words of `STATES`, never a synonym.
- **`alt`** says all that the drawing shows, in the order it is read, and starts with what matters. What is only decoration has an empty one.
