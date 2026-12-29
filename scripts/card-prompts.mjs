// Turns a card set's pictures.json into the prompts the owner pastes into an
// image generator. The picture comes from there, the frame, foil and lettering
// come from Blender and the game, so a prompt never asks for them.
//   node scripts/card-prompts.mjs art-prompts/tab-13
import { readFileSync, writeFileSync } from "node:fs";
const folder = process.argv[2] ?? "art-prompts/tab-13";
const set = JSON.parse(readFileSync(folder + "/pictures.json", "utf8"));
const never =
  "text, letters, numbers, signature, logo, watermark, signs with writing, card border, picture frame, trading card template, realistic insect, hairy legs, creepy, scary, blood, weapon, extra head, distorted face, blurry face, cluttered background, low resolution";
const steps = { 1: [], 2: [] };
for (const c of set.cards) {
  const rarity = set.rarities.find((r) => r.id === c.rarity);
  if (!rarity) throw new Error(c.id + ": unknown rarity " + c.rarity);
  const prompt = [
    c.subject,
    `Vertical 3:4 picture, edge to edge. The upper three quarters are filled by ${c.who}, very large, with the face sharp and near the upper third.`,
    `One bold, simple shape that is easy to recognise even as a tiny thumbnail. The bottom quarter is only ${c.floor}, calm and simple. The top left and top right corners are calm too.`,
    c.scene,
    rarity.medium,
    "Friendly and funny, for all ages.",
  ].join(" ");
  if (prompt.length > 1500) throw new Error(`${c.id}: ${prompt.length} characters is too long for some tools`);
  steps[1].push({ card: c, file: `art/${c.id}.png`, prompt, avoid: [c.avoid, never].filter(Boolean).join(", ") });
  if (c.character)
    steps[2].push({
      card: c,
      file: `layers/${c.id}-character.png`,
      attach: `art/${c.id}.png`,
      prompt: `Use the attached picture. Keep ${c.character} exactly as in the picture: the same pose, faces, colors, light, size and place. Take away everything else. The whole background is one flat, perfectly even pure magenta (#FF00FF), with no shadow, glow or texture on it. The figure is complete, with clean, sharp edges and no magenta light on it. Vertical 3:4.`,
      avoid: "text, watermark, shadow on the background, gradient background, cut off parts, blurry edges",
    });
}
const block = (s) =>
  [
    `### ${s.card.name}`,
    "",
    `${s.card.rarity} ${s.card.kind.toLowerCase()}. ${s.card.does}${s.card.how ? " " + s.card.how : ""}`,
    "",
    `Save as \`${s.file}\`.${s.attach ? ` Attach \`${s.attach}\`.` : ""}`,
    "",
    "```text",
    s.prompt,
    "```",
    "",
    "Negative prompt, only if your tool has a box for it:",
    "",
    "```text",
    s.avoid,
    "```",
    "",
  ].join("\n");
const page = [
  `# ${set.title}: image prompts`,
  "",
  `${set.about} You make the pictures. Blender makes the frame, the metal and the foil, and the game prints the name. So a good picture has no frame, no words, no numbers and no signature in it.`,
  "",
  "**For every picture**",
  "",
  "- Standing up, 3:4 (2:3 is fine too), as large and as fine as your tool allows.",
  "- Make four and pick the best one.",
  "- Hold it at arm's length, or shrink it to a thumb nail. If you can still tell what happens, it is a good one: in a race the card is that small.",
  "- Save it as a PNG under the name given here.",
  "",
  "**A good pick has** a friendly, clear face, one big simple shape, a calm bottom quarter and calm top corners, and no writing anywhere.",
  "",
  "**Send them back** one by one or as a zip, whatever is easier, and tell me which tool you used.",
  "",
  ...set.rarities.flatMap((r) => [
    `## ${r.id}`,
    "",
    `These look like ${r.look}, so you can feel how rare a card is before you read it.`,
    "",
    ...steps[1].filter((s) => s.card.rarity === r.id).map(block),
  ]),
  "## Later: the ones that climb out of their frame",
  "",
  "Only for the rarest cards, once you have picked their picture. With the figure alone, Blender can let it lean out over the frame.",
  "",
  ...steps[2].map(block),
].join("\n");
writeFileSync(folder + "/PROMPTS.md", page.trimEnd() + "\n");
console.log(`${set.cards.length} cards, ${steps[1].length + steps[2].length} prompts, longest ${Math.max(...steps[1].map((s) => s.prompt.length))} characters`);
