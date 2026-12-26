// Run: node tests/color.test.mjs  (checks the palette logic of libraryroot.custom.js)
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";

new Function(readFileSync(new URL("../libraryroot.custom.js", import.meta.url), "utf8"))(); // no `document`: only defines SmoothieColor
const { remap, flatten, recolor, accent } = globalThis.SmoothieColor;

assert.equal(remap("#1a9fff"), "#8b7cf6"); // Steam blue -> accent blue
assert.equal(remap("#66c0f4"), "#a99cf9"); // Steam link blue -> accent blue text
assert.equal(remap("#66c0f4", true), "#adadad"); // blue text -> neutral
assert.match(remap("#171d25"), /^#(..)\1\1$/); // blue-grey surface -> neutral grey
assert.equal(remap("#5c7e10"), "#5c7e10"); // green kept
assert.match(remap("rgba(29, 34, 39, 0.75)"), /^rgba\((\d+),\1,\1,0\.75\)$/); // CSSOM spacing, alpha kept
assert.equal(flatten("linear-gradient(to right, #8b7cf6 5%, #1a44c2 60%)"), "#8b7cf6"); // blue gradient -> solid
assert.equal(flatten("linear-gradient(to top, #242424 18px, rgba(0, 0, 0, 0) 100%)"), null); // fade kept
assert.equal(flatten("linear-gradient(#404040 0%, rgba(64, 64, 64, 0.2) 100%)"), "rgba(64,64,64,0.6)"); // panel flattened
assert.equal(recolor("1px solid rgb(26, 159, 255)"), "1px solid #8b7cf6");

const px = (...colors) => colors.flatMap(([c, n]) => Array.from({ length: n }, () => [...c, 255]).flat());
assert.deepEqual(accent(px([[10, 10, 12], 80], [[200, 10, 5], 20])), { fill: "#c80a05", text: "#fff" }); // red on mostly black
assert.deepEqual(accent(px([[10, 10, 12], 80], [[100, 90, 10], 20])), { fill: "#c8b414", text: "#000" }); // dark yellow brightened, dark text
assert.equal(accent(px([[20, 20, 20], 50], [[200, 200, 200], 50])), null); // grey art: theme accent
console.log("color tests ok");
