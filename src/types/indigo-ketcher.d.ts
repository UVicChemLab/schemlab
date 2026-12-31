declare module "indigo-ketcher" {
  /**
   * Emscripten module factory for the Indigo WASM build shipped with
   * ketcher-standalone. Only the members this project uses are declared.
   */
  const factory: () => Promise<{
    convert: (struct: string, format: string, options: unknown) => string;
    MapStringString: new () => unknown;
  }>;
  export default factory;
}
