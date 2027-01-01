# {{TITLE}}

A Claude Code plugin with a pane beside the chat.

## Start it

```sh
claude --plugin-dir {{NAME}}
```

Type `/{{NAME}}` in VS Code or the desktop app. The terminal can't show it, because it has no pictures.

Your editor shows errors until you have started it once: Claude Code then writes its types into `.claude-plugin/types`.

## Change it

- `hooks/register.tsx` is the plugin. Begin with the part that says "The pane"
- `types/index.d.ts` says what it remembers while the chat is open
- `pane.test.ts` is its test
- `kit/` and `sounds/` are the Groot kit. Leave them as they are, and `npx github:Wmg20/groot-kit update` can bring you a newer one

## Check it

```sh
claude plugin validate {{NAME}}
claude plugin test {{NAME}}
```

To learn more: [the guide](https://wmg20.github.io/groot-kit/learn.html) and [all components](https://wmg20.github.io/groot-kit/).

The kit is under the MIT licence: see `kit/LICENSE`.
