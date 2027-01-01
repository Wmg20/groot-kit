export type Glasses = number

declare module 'claude-code' {
  interface PluginState {
    'water-counter': { glasses: Glasses }
  }
}
