declare module "euclidean-rhythms" {
  /** Test-only Bjorklund oracle. Do not import from `src/`. */
  export function getPattern(pulses: number, steps: number): number[]
}
