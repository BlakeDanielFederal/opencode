declare global {
  const FREECODE_VERSION: string
  const FREECODE_CHANNEL: string
}

export const InstallationVersion = typeof FREECODE_VERSION === "string" ? FREECODE_VERSION : "local"
export const InstallationChannel = typeof FREECODE_CHANNEL === "string" ? FREECODE_CHANNEL : "local"
export const InstallationLocal = InstallationChannel === "local"
