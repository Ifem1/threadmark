import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import ffmpeg from "@ffmpeg-installer/ffmpeg";

const dir = path.resolve("demo-captures");
const croppedDir = path.join(dir, "cropped");
fs.mkdirSync(croppedDir, { recursive: true });
const frames = fs
  .readdirSync(dir)
  .filter((name) => /^\d+-.+\.png$/.test(name))
  .sort();

if (!frames.length) {
  throw new Error("No demo-captures/*.png frames found.");
}

for (const name of frames) {
  const inputPath = path.join(dir, name);
  const outputPath = path.join(croppedDir, name);
  const crop = spawnSync(
    ffmpeg.path,
    [
      "-y",
      "-i",
      inputPath,
      "-vf",
      "crop=trunc(iw/2):trunc(ih/2):0:0",
      outputPath,
    ],
    { stdio: "inherit" },
  );
  if (crop.status !== 0) {
    process.exit(crop.status ?? 1);
  }
}

function quoteForConcat(filePath) {
  return filePath.replace(/\\/g, "/").replace(/'/g, "'\\''");
}

const list = [
  ...frames.map((name) => {
    const file = quoteForConcat(path.join(croppedDir, name));
    return `file '${file}'\nduration 1.8`;
  }),
  `file '${quoteForConcat(path.join(croppedDir, frames[frames.length - 1]))}'`,
].join("\n");

const listPath = path.join(dir, "ffmpeg-frames.txt");
const outputPath = path.join(dir, "threadmark-demo-walkthrough-clean-16x9.mp4");
fs.writeFileSync(listPath, `${list}\n`);

const filter =
  "scale=1280:720:force_original_aspect_ratio=decrease," +
  "pad=1280:720:(ow-iw)/2:(oh-ih)/2:color=0x111111," +
  "format=yuv420p";

const result = spawnSync(
  ffmpeg.path,
  [
    "-y",
    "-f",
    "concat",
    "-safe",
    "0",
    "-i",
    listPath,
    "-vf",
    filter,
    "-r",
    "30",
    "-c:v",
    "libx264",
    "-preset",
    "ultrafast",
    "-crf",
    "24",
    "-movflags",
    "+faststart",
    outputPath,
  ],
  { stdio: "inherit" },
);

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

console.log(outputPath);
