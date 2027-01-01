export type Shown = { look: string; open: string; isOn: boolean; volume: number; mood: string; isSettingsOpen: boolean; isStill?: boolean; lab?: string; hasNews?: boolean; isFolded?: boolean; isMenuOpen?: boolean; tab?: 'forms' | 'data' | 'code'; find?: string; note?: string; page?: number; isCallOpen?: boolean }

// What the example keeps: see example/status.tsx.
export type Service = { address: string; checks: { at: number; ms: number; state: 'up' | 'trouble' | 'failed'; said: string }[] }
export type StatusView = { isChecking: boolean; error: string; tab: 'now' | 'before'; isOpen: boolean }

declare module 'claude-code' {
  interface PluginState {
    'groot-kit': { shown: Shown; service: Service; statusView: StatusView }
  }
}
