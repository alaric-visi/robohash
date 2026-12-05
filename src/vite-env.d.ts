/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of a self-hosted Robohash, e.g. http://localhost:8080. Defaults to https://robohash.org. */
  readonly VITE_ROBOHASH_ORIGIN?: string;
}
