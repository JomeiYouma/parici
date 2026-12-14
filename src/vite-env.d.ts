/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Disables the AI search UI when "false". */
  readonly VITE_AI_ENABLED?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
