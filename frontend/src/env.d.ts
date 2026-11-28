interface ImportMetaEnv {
  /** Base URL of the C# API, e.g. http://localhost:5080 (see .env.example). */
  readonly PUBLIC_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
