const express = require("express");
const path = require("path");
const fs = require("fs");
const crypto = require("crypto");
const { execFile } = require("child_process");
const { promisify } = require("util");
const { bundle } = require("@remotion/bundler");
const { renderMedia, selectComposition } = require("@remotion/renderer");

const execFileAsync = promisify(execFile);

// FFmpeg escribe su progreso por stderr; con -nostats y -loglevel error solo
// quedan los errores, y el búfer amplio evita que execFile corte el proceso
// ("maxBuffer exceeded") en clips largos.
const FFMPEG_QUIET = ["-hide_banner", "-nostats", "-loglevel", "error"];
const runFfmpeg = (args) =>
  execFileAsync("ffmpeg", [...FFMPEG_QUIET, ...args], { maxBuffer: 16 * 1024 * 1024 });

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.API_KEY || "";
const PUBLIC_URL = (process.env.PUBLIC_URL || "").replace(/\/$/, "");
const OUTPUT_DIR = path.join(__dirname, "..", "outputs");
const TMP_DIR = path.join(__dirname, "..", "tmp");

fs.mkdirSync(OUTPUT_DIR, { recursive: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

const app = express();
app.use(express.json({ limit: "25mb" }));

const jobs = new Map();
let cachedBundleLocation = null;

async function getBundleLocation() {
  if (cachedBundleLocation) return cachedBundleLocation;
  console.log("[Remotion] Bundling compositions...");
  cachedBundleLocation = await bundle({
    entryPoint: path.join(__dirname, "remotion", "index.js"),
  });
  console.log("[Remotion] Bundle ready at:", cachedBundleLocation);
  return cachedBundleLocation;
}

function requireApiKey(req, res, next) {
  if (!API_KEY) return next();
  const provided =
    req.headers["x-api-key"] ||
    (req.headers.authorization || "").replace(/^Bearer\s+/i, "");
  if (provided !== API_KEY) {
    return res.status(401).json({ error: "Unauthorized: invalid X-API-Key" });
  }
  return next();
}

async function downloadFile(url, destPath) {
  const resp = await fetch(url);
  if (!resp.ok) {
    throw new Error(`Failed to download ${url}: HTTP ${resp.status}`);
  }
  const arrayBuffer = await resp.arrayBuffer();
  fs.writeFileSync(destPath, Buffer.from(arrayBuffer));
}

function fileUrl(req, filename) {
  if (PUBLIC_URL) return `${PUBLIC_URL}/outputs/${filename}`;
  return `${req.protocol}://${req.get("host")}/outputs/${filename}`;
}

// Cleanup files older than 24 hours every hour
setInterval(() => {
  const cutoff = Date.now() - 24 * 60 * 60 * 1000;
  for (const dir of [OUTPUT_DIR, TMP_DIR]) {
    for (const file of fs.readdirSync(dir)) {
      const fullPath = path.join(dir, file);
      try {
        const stat = fs.statSync(fullPath);
        if (stat.mtimeMs < cutoff) fs.unlinkSync(fullPath);
      } catch (_) {}
    }
  }
}, 60 * 60 * 1000);

// Public health check
app.get("/health", async (_req, res) => {
  let ffmpegVersion = "unknown";
  try {
    const { stdout } = await execFileAsync("ffmpeg", ["-version"]);
    ffmpegVersion = (stdout.split("\n")[0] || "").trim();
  } catch (err) {
    ffmpegVersion = `error: ${err.message}`;
  }
  res.json({
    status: "ok",
    service: "devlabgh-reels-engine",
    ffmpeg: ffmpegVersion,
    remotionBundled: Boolean(cachedBundleLocation),
  });
});

// Serve generated media files
app.use("/outputs", express.static(OUTPUT_DIR));

// FFmpeg: Extract lightweight MP3 audio for Whisper transcription
app.post("/ffmpeg/extract-audio", requireApiKey, async (req, res) => {
  const { videoUrl } = req.body || {};
  if (!videoUrl) return res.status(400).json({ error: "videoUrl is required" });

  const id = crypto.randomUUID();
  const inFile = path.join(TMP_DIR, `${id}_in.mp4`);
  const outName = `${id}.mp3`;
  const outFile = path.join(OUTPUT_DIR, outName);

  try {
    await downloadFile(videoUrl, inFile);
    await runFfmpeg([
      "-y",
      "-i", inFile,
      "-vn",
      "-ac", "1",
      "-ar", "16000",
      "-b:a", "64k",
      outFile,
    ]);
    fs.unlinkSync(inFile);
    res.json({
      id,
      status: "done",
      audioUrl: fileUrl(req, outName),
    });
  } catch (err) {
    if (fs.existsSync(inFile)) fs.unlinkSync(inFile);
    res.status(500).json({ error: err.message });
  }
});

// FFmpeg: Cut clip, optionally crop 9:16, remove silences, normalize audio
app.post("/ffmpeg/clip", requireApiKey, async (req, res) => {
  const {
    videoUrl,
    startSec = 0,
    durationSec = 30,
    verticalCrop = true,
    removeSilences = false,
    normalizeAudio = true,
  } = req.body || {};

  if (!videoUrl) return res.status(400).json({ error: "videoUrl is required" });

  const id = crypto.randomUUID();
  const inFile = path.join(TMP_DIR, `${id}_in.mp4`);
  const outName = `${id}_clip.mp4`;
  const outFile = path.join(OUTPUT_DIR, outName);

  try {
    await downloadFile(videoUrl, inFile);
    const args = ["-y", "-ss", String(startSec), "-i", inFile, "-t", String(durationSec)];

    const vf = [];
    if (verticalCrop) {
      vf.push("crop=ih*9/16:ih,scale=1080:1920");
    }
    if (vf.length) args.push("-vf", vf.join(","));

    const af = [];
    if (removeSilences) {
      af.push("silenceremove=stop_periods=-1:stop_duration=0.6:stop_threshold=-40dB");
    }
    if (normalizeAudio) {
      af.push("loudnorm=I=-14:TP=-1.5:LRA=11");
    }
    if (af.length) args.push("-af", af.join(","));

    args.push(
      "-c:v", "libx264",
      "-preset", "veryfast",
      "-crf", "22",
      "-c:a", "aac",
      "-b:a", "128k",
      "-movflags", "+faststart",
      outFile
    );

    await runFfmpeg(args);
    fs.unlinkSync(inFile);
    res.json({
      id,
      status: "done",
      videoUrl: fileUrl(req, outName),
    });
  } catch (err) {
    if (fs.existsSync(inFile)) fs.unlinkSync(inFile);
    res.status(500).json({ error: err.message });
  }
});

// Remotion: Render full Reel with motion graphics, B-roll & subtitles
app.post("/render/reel", requireApiKey, async (req, res) => {
  const {
    compositionId = "PsychologyReel",
    props = {},
    webhookUrl = "",
    async: runAsync = Boolean(webhookUrl),
  } = req.body || {};

  const jobId = crypto.randomUUID();
  const outName = `${jobId}_reel.mp4`;
  const outFile = path.join(OUTPUT_DIR, outName);
  const downloadUrl = fileUrl(req, outName);

  const job = {
    jobId,
    status: "rendering",
    createdAt: new Date().toISOString(),
    downloadUrl: null,
    error: null,
  };
  jobs.set(jobId, job);

  const executeRender = async () => {
    try {
      const serveUrl = await getBundleLocation();
      const composition = await selectComposition({
        serveUrl,
        id: compositionId,
        inputProps: props,
      });

      await renderMedia({
        composition,
        serveUrl,
        codec: "h264",
        outputLocation: outFile,
        inputProps: props,
        concurrency: 2,
      });

      job.status = "done";
      job.downloadUrl = downloadUrl;
      job.finishedAt = new Date().toISOString();

      if (webhookUrl) {
        await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(job),
        }).catch((e) => console.error("Webhook error:", e.message));
      }
      return job;
    } catch (err) {
      job.status = "failed";
      job.error = err.message;
      if (webhookUrl) {
        await fetch(webhookUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(job),
        }).catch(() => {});
      }
      throw err;
    }
  };

  if (runAsync) {
    executeRender().catch((err) => console.error(`[Render ${jobId}] Failed:`, err.message));
    return res.status(202).json(job);
  }

  try {
    const result = await executeRender();
    return res.json(result);
  } catch (err) {
    return res.status(500).json({ jobId, status: "failed", error: err.message });
  }
});

// Check render job status
app.get("/jobs/:id", requireApiKey, (req, res) => {
  const job = jobs.get(req.params.id);
  if (!job) return res.status(404).json({ error: "Job not found" });
  res.json(job);
});

app.listen(PORT, async () => {
  console.log(`[DevLabGH Reels Engine] Listening on port ${PORT}`);
  // Pre-bundle Remotion on startup so first render is fast
  getBundleLocation().catch((err) =>
    console.error("[Remotion] Initial bundle warning:", err.message)
  );
});
