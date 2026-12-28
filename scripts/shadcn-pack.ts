/** The npm root is safe to import in Node. Styled subpaths are generated separately. */
export function stripComponentLess() {
  return {
    name: 'formvk-strip-source-less',
    resolveId(source: string) {
      if (source === './style.less') return { id: '\0formvk-component-style', moduleSideEffects: false as const }
    },
    load(id: string) {
      if (id === '\0formvk-component-style') return 'export {}'
    },
  }
}
