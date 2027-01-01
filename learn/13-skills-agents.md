# Skills and agents

**You will learn:** to write a skill and an agent. You don't need any code for either of them, just clear sentences.

## Skills

Think of the note you'd leave for a colleague who's covering for you: "When you write the release notes, leave out the technical stuff, nobody reads it." A skill is that note, written for Claude.

Put it into `skills/release-notes/SKILL.md` in your plugin:

<!-- file: skills/release-notes/SKILL.md -->
```md
---
name: release-notes
description: Writes release notes from the commits since the last tag. Use for "release notes", "what changed" or "write the changelog".
---

# Release notes

1. Find the last tag and read the commits since then.
2. Leave out what users won't notice: clean-ups, tests, build changes.
3. Sort the rest into New, Better and Fixed.
4. Write one line for each, from the user's point of view.

Good: "Exports finish twice as fast."
Not so good: "Refactored the exporter."

If there is no tag, ask which commit to start from.
```

The part between the dashes is always in Claude's view. The rest isn't read until it's needed. So you can have thirty skills lying around, and they cost you next to nothing.

You can also call it by hand: `/my-plugin:release-notes`.

### The description makes or breaks it

If Claude never uses your skill, look at the description first. It has to say what the skill does *and when to use it*, in the words you'd really type.

| Description | What happens |
| --- | --- |
| "Helps with releases" | You type "what changed since last week?" and Claude doesn't think of it |
| "Writes release notes from the commits since the last tag. Use for "release notes", "what changed"…" | Claude recognises what you typed |

### Write good instructions

Say what to do, in the order it should be done. Where the reason isn't obvious, add it: "Leave out build changes, because users can't see them." Then Claude can also decide well in a case you hadn't thought of.

Show one good example. It often does more than a paragraph of rules.

And say what to do when something's missing, like the last line above. Otherwise Claude has to guess.

## Agents

Say you want to know which files still use an old date format. Claude could look through fifty files in your chat. It would find them, but now your chat is full of fifty files, and Claude has less room for the thing you were working on.

Send an agent instead. It's a second Claude that starts with an empty head, does one job, and comes back with a short report.

<!-- picture: helper -->

An agent is one file, `agents/checker.md`:

<!-- file: agents/checker.md -->
```md
---
name: checker
description: Checks a text for spelling and unclear sentences, and changes nothing. Use when the user asks for a second look at a text.
tools: Read, Grep
---

You check one text. You change nothing.

1. Read all of it first.
2. Note each mistake with its line number.
3. Report the mistakes first, then at most three sentences that could be clearer.

If you find nothing, say so. Do not invent problems.
```

Look at `tools`. This agent can read and search, and that's it. Even if it wanted to "improve" your text, it couldn't. Give each agent as little as it can manage with.

Remember that it starts with an empty head. It hasn't read your chat. "Check the file we talked about" means nothing to it, so whoever sends it has to say which file, and what to look for.

And the last line in there? Without it, an agent that's been asked to find mistakes will find some, even if it has to make them up.

## Which one do I need?

| Ask yourself | If yes |
| --- | --- |
| Must this happen every single time? | A hook |
| Do I want to see something next to the chat? | A hook with a pane |
| Is it a way of doing things? | A skill |
| Would it fill my chat with stuff I don't need? | An agent |
| Do I want someone to look who hasn't heard my excuses? | An agent |

You'll often want more than one. In Groot, the Planner is a skill that writes the plan, the builder is an agent that carries it out, and the panel is a hook that shows you how far it's got.

## Try it

What did you last explain to Claude for the second time? Write it down as a skill. In the description, put three ways you might ask for it.

Then start a new chat and ask in a fourth way. Did it work?

## Read more

- [Skills](https://code.claude.com/docs/en/skills) and [subagents](https://code.claude.com/docs/en/sub-agents)
- [Test plugins with evals](https://code.claude.com/docs/en/plugin-evals): Claude uses your skill for real, and the result gets graded. Each run costs the same as any other use of Claude
