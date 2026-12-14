interface ImportMetaEnv {
  readonly PUBLIC_API_URL?: string;
  readonly BUILD_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
