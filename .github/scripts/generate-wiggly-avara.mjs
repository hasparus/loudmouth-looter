// @ts-check
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

import * as opentype from "opentype.js";

const sourceURL = new URL(
  "../../public/rootring/initials/wiggly.svg",
  import.meta.url,
);
const fontURL = new URL("../../assets/og/Avara-Black.ttf", import.meta.url);
const outputURL = new URL(
  "../../public/rootring/initials/wiggly-avara.svg",
  import.meta.url,
);
const source = await readFile(sourceURL, "utf8");
const originalHash = createHash("sha256").update(source).digest("hex");
assert.equal(
  originalHash,
  "3839d897b02841c964dbd91b59195038880e4d40e3ad93fc5a1580f57bfd8253",
  "Review contour detection if the Wiggly source changes",
);
const originalPath = source.match(/\bd="([^"]+)"/u)?.[1];
const viewBox = source.match(/viewBox="([^"]+)"/u)?.[1];
assert.ok(originalPath && viewBox, "Expected the original compound SVG path");
const contours = (originalPath.match(/M[^M]*/gu) ?? []).map((path, index) => {
  const points = [...path.matchAll(/[ML](-?[\d.]+)[ ,](-?[\d.]+)/gu)].map(
    (match) => ({
      x: Number(match[1]),
      y: Number(match[2]),
    }),
  );
  assert.ok(points.length > 2, "Expected closed polygonal contours");
  let signedArea = 0;
  for (const [pointIndex, point] of points.entries()) {
    const next = points[(pointIndex + 1) % points.length];
    assert.ok(next);
    signedArea += point.x * next.y - next.x * point.y;
  }
  const area = signedArea / 2;
  return {
    index,
    path,
    area,
    left: Math.min(...points.map((point) => point.x)),
    right: Math.max(...points.map((point) => point.x)),
    top: Math.min(...points.map((point) => point.y)),
    bottom: Math.max(...points.map((point) => point.y)),
  };
});
const letter = contours
  .filter((contour) => contour.area > 0)
  .toSorted((a, b) => b.area - a.area)[0];
assert.ok(letter, "Expected the original letter's reversed-out contour");
assert.equal(letter.index, 371);
assert.equal(letter.area, 45_020);

const fontBytes = await readFile(fontURL);
const buffer = new ArrayBuffer(fontBytes.length);
new Uint8Array(buffer).set(fontBytes);
const font = opentype.parse(buffer);
const bounds = font.charToGlyph("L").getBoundingBox();
const scale = (letter.bottom - letter.top) / (bounds.y2 - bounds.y1);
const centeredX =
  (letter.left + letter.right) / 2 - ((bounds.x1 + bounds.x2) / 2) * scale;
const letterOpticalOffsetX = -20;
const whiteLetterOpticalOffsetY = 12;
const blackLetterOutlineWidth = 28;
const x = centeredX + letterOpticalOffsetX;
const baseline = letter.top + bounds.y2 * scale;
const glyph = font.getPath("L", x, baseline, font.unitsPerEm * scale);

/** @param {number} value */
const number = (value) => Number(value.toFixed(3));
/** @param {import("opentype.js").PathCommand} command */
function serialize(command) {
  switch (command.type) {
    case "M":
    case "L":
      return `${command.type}${number(command.x)} ${number(command.y)}`;
    case "C":
      return `C${number(command.x1)} ${number(command.y1)} ${number(command.x2)} ${number(command.y2)} ${number(command.x)} ${number(command.y)}`;
    case "Q":
      return `Q${number(command.x1)} ${number(command.y1)} ${number(command.x)} ${number(command.y)}`;
    case "Z":
      return "Z";
    default:
      throw new Error("Unsupported font path command");
  }
}
const avaraPath = glyph.commands.map(serialize).join("");
const ornament = contours
  .filter((contour) => contour.index !== letter.index)
  .map((contour) => contour.path)
  .join("");
assert.equal(contours.length, 420);
assert.equal(
  contours.filter((contour) => contour.index !== letter.index).length,
  419,
);
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">
<title>Wiggly ornament with an Avara Black L</title>
<!-- Derived from Alembic Wiggly. All 419 ornament contours are retained beneath the Avara letter outline and cutout. -->
<!-- Avara Black letter outline: SIL Open Font License 1.1; see public/fonts/Avara-OFL.txt. -->
<defs><mask id="avara-l" maskUnits="userSpaceOnUse" x="0" y="0" width="630" height="643"><rect width="630" height="643" fill="white"/><path fill="black" transform="translate(0 ${whiteLetterOpticalOffsetY})" d="${avaraPath}"/></mask></defs>
<g mask="url(#avara-l)">
<path fill="currentColor" d="${ornament}"/>
<path fill="currentColor" stroke="currentColor" stroke-width="${blackLetterOutlineWidth}" stroke-linejoin="round" d="${avaraPath}"/>
</g>
</svg>\n`;
await writeFile(outputURL, svg);
process.stdout.write(
  `Wrote ${fileURLToPath(outputURL)}\nKept 419 original ornament contours; fitted Avara L to ${letter.bottom - letter.top} SVG units high.\n`,
);
