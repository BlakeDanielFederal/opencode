import type { ElectronAPI } from "../preload/types"

declare global {
  interface Window {
    api: ElectronAPI
    __FREECODE__?: {
      deepLinks?: string[]
    }
  }
}
