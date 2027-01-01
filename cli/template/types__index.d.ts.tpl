// What the pane shows. Claude Code keeps it while the chat is open.
export type View = { mood: 'sleep' | 'think' | 'done' | 'alarm'; presses: number; hasSound: boolean }

declare module 'claude-code' {
  interface PluginState {
    '{{NAME}}': { view: View }
  }
}
