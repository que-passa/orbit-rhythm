import { makeDefaultRing, applyGlobalIntensity, morphDistribution } from "../src/generator.ts"

function snap(rings: ReturnType<typeof makeDefaultRing>[]) {
  return rings.map((r) => ({
    d: r.density,
    a: r.busyAnchor,
    p: r.hits.map((h) => +h.phase.toFixed(6)).sort((a, b) => a - b),
    v: r.hits.map((h) => +h.velocity.toFixed(4)).sort((a, b) => a - b),
  }))
}

const start = [makeDefaultRing(0, 42), makeDefaultRing(1, 42)]
console.log("start", JSON.stringify(snap(start)))
const mid = applyGlobalIntensity(start, 0.05, 42)
console.log("min", JSON.stringify(snap(mid)))
const back = applyGlobalIntensity(mid, 1, 42)
console.log("back", JSON.stringify(snap(back)))
console.log("equal", JSON.stringify(snap(start)) === JSON.stringify(snap(back)))

let cur = start
for (let i = 100; i >= 5; i--) cur = applyGlobalIntensity(cur, i / 100, 42)
for (let i = 5; i <= 100; i++) cur = applyGlobalIntensity(cur, i / 100, 42)
console.log("fine-drag equal", JSON.stringify(snap(start)) === JSON.stringify(snap(cur)))

let grooved = start.map((r) => morphDistribution({ ...r, distribution: r.distribution - 0.08 }, 42))
const g1 = applyGlobalIntensity(grooved, 0.05, 42)
const g2 = applyGlobalIntensity(g1, 1, 42)
console.log("after groove then busy roundtrip equal to grooved?", JSON.stringify(snap(grooved)) === JSON.stringify(snap(g2)))
console.log("grooved", JSON.stringify(snap(grooved)))
console.log("restored", JSON.stringify(snap(g2)))
