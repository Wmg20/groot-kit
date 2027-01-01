// Each part: its name, its id, one sentence, and its chapters with what is in them.
export const PARTS: [name: string, id: string, about: string, chapters: Record<string, string>][] = [
  ["Begin", "d-begin", "New to plugins? Read these in order, and do the third at the keyboard.", {
    start: "Who the guide is for, what you need, and how to read it.",
    basics: "What a plugin, a hook, an event and a pane are, and the TypeScript that you will meet.",
    "first-plugin": "Build a water counter step by step: a command, a pane, a memory and a tool for Claude.",
  }],
  ["How it works", "d-how", "What happens between an event and the screen.", {
    "how-it-runs": "Hooks, state and the store, and what your code may not do.",
    drawing: "Elements, space, presses, and a pane that is right in every case.",
  }],
  ["Data and APIs", "d-data", "Where a plugin gets what it shows.", {
    data: "The five places data comes from, and how to stay honest when it fails.",
    mcp: "Give Claude a tool, call somebody else's, or ship a server.",
    "web-apis": "Ask a service, read its answer, and keep a key safe.",
  }],
  ["Groot", "d-groot", "Make it look like Groot, and see how Groot is built.", {
    "design-system": "The kit, its colours and settings, and the code of its components.",
    bot: "Its moods, how it moves, and where its sounds come from.",
    "system-design": "How its parts work together, where things are kept, and why.",
    "inside-groot": "What each file of a big plugin is for.",
  }],
  ["Go further", "d-further", "More to build, and how to hand it on.", {
    "skills-agents": "Teach Claude a way of working, without any code.",
    "test-fix-ship": "Write a test, find a fault, and share your plugin.",
    "vscode-extension": "The smallest extension with a page of its own.",
  }],
  ["Look it up", "d-look-up", "For when you know what you are looking for.", {
    "calls-events": "The calls and events that you need most, with examples.",
    "words-links": "A word list, and links to the official documentation.",
  }],
];
