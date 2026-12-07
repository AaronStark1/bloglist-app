#!/usr/bin/env node
/**
 * Renders the 40-second BlogList showreel (reel.html) to ../docs/reel.
 *
 *   npm install                        # once, inside showreel/
 *   node render.mjs --beats            # pre-flight: all 81 beat frames (t = 0.0, 0.5 … 40.0) + contact sheets
 *   node render.mjs --at 2.5,10.6      # single full-size frames (out/at-*.png)
 *   node render.mjs --range 9,10,0.1   # a strip of frames as a contact sheet (out/range-*.jpg)
 *   node render.mjs --audio            # the mastered soundtrack only (out/audio-master.wav)
 *   node render.mjs                    # full render: 2,400 frames x 3 subframes, tmix, master, web cut, poster, verify
 *   node render.mjs --verify           # re-run the checks on the files in docs/reel
 *   node render.mjs --preview          # serve http://127.0.0.1:4174/reel.html?scrub
 *
 * Options: --workers N (parallel pages, default min(6, cpus - 2)), --crf N (master, default 20).
 *
 * Everything is served from 127.0.0.1: reel.html, the app's covers (client/public/blog-covers) and the
 * app's bundled fonts (client/node_modules/@fontsource/{unbounded,manrope}). Any other request is
 * aborted and reported. Each output frame is three subframes (t - 1/240, t, t + 1/240) that ffmpeg's
 * tmix averages (a 180-degree shutter on top of the page's own velocity blur). The soundtrack comes
 * from window.renderAudio() (OfflineAudioContext), measured with ebur128 and mastered here with a
 * two-pass loudnorm to -14 LUFS integrated, true peak under -1 dBTP.
 */
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, promises as fs } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import ffmpegPath from 'ffmpeg-static';
import ffprobeInstaller from '@ffprobe-installer/ffprobe';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '..');
const OUT = path.join(here, 'out');
const DOCS = path.join(repo, 'docs', 'reel');
const FILES = {
  master: path.join(DOCS, 'bloglist-showreel.mp4'),
  web: path.join(DOCS, 'bloglist-showreel-web.mp4'),
  poster: path.join(DOCS, 'bloglist-showreel-poster.jpg'),
};
const W = 1920, H = 1080, FPS = 60, DUR = 40, SUB = 3, SUB_DT = 1 / 240;
const POSTER_T = 37.38; // all twelve folios open in the index grid
const WEB_LIMIT = 9.4e6; // bytes
const LOUD = { I: -14, TP: -1.5, LRA: 11 };
const ROUTES = [
  ['/blog-covers/', path.join(repo, 'client', 'public', 'blog-covers')],
  ['/fonts/unbounded/', path.join(repo, 'client', 'node_modules', '@fontsource', 'unbounded', 'files')],
  ['/fonts/manrope/', path.join(repo, 'client', 'node_modules', '@fontsource', 'manrope', 'files')],
  ['/out/', OUT],
];
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.js': 'text/javascript',
};

const argv = process.argv.slice(2);
const flag = (name) => argv.includes(name);
const value = (name) => {
  const i = argv.indexOf(name);
  return i >= 0 ? argv[i + 1] : undefined;
};
const sha = (buf) => crypto.createHash('sha256').update(buf).digest('hex');
const mb = (bytes) => (bytes / 1e6).toFixed(2) + ' MB';

/* ------------------------------------------------------------------ server */
function serve(port = 0) {
  const server = http.createServer((req, res) => {
    const url = decodeURIComponent(new URL(req.url, 'http://127.0.0.1').pathname);
    let file = null;
    if (url === '/' || url === '/reel.html') file = path.join(here, 'reel.html');
    else {
      for (const [prefix, dir] of ROUTES) {
        if (!url.startsWith(prefix)) continue;
        const f = path.resolve(dir, '.' + url.slice(prefix.length - 1));
        if (f.startsWith(dir + path.sep)) file = f;
        break;
      }
    }
    if (!file || !existsSync(file)) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { 'content-type': TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream', 'cache-control': 'no-store' });
    createReadStream(file).pipe(res);
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok(server)));
}

/* ----------------------------------------------------------------- browser */
async function launch(count, origin) {
  const browser = await chromium.launch({
    headless: true,
    args: ['--force-color-profile=srgb', '--hide-scrollbars', '--font-render-hinting=none', '--disable-lcd-text',
      '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows'],
  });
  const context = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const external = [];
  const host = new URL(origin).host;
  await context.route('**/*', (route) => {
    const u = new URL(route.request().url());
    if (u.host === host) return route.continue();
    external.push(u.href);
    return route.abort();
  });
  const pages = [];
  for (let i = 0; i < count; i++) {
    const page = await context.newPage();
    page.on('pageerror', (e) => console.error('[page]', e.message));
    page.on('console', (m) => m.type() === 'error' && console.error('[console]', m.text()));
    await page.goto(`${origin}/reel.html`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__ready === true || !!window.__error, null, { timeout: 120000 });
    const err = await page.evaluate(() => window.__error);
    if (err) throw new Error(err);
    const cdp = await context.newCDPSession(page);
    pages.push({ page, cdp });
  }
  return { browser, context, pages, external };
}

/** seek(t), wait for the frame to be presented, then grab it straight from the compositor. */
async function capture(P, t, format = 'png', quality = 92) {
  await P.page.evaluate((tt) => {
    window.seek(tt);
    return new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  }, t);
  const { data } = await P.cdp.send('Page.captureScreenshot', {
    format, ...(format === 'jpeg' ? { quality } : {}), fromSurface: true, captureBeyondViewport: false, optimizeForSpeed: true,
  });
  return Buffer.from(data, 'base64');
}

/* ------------------------------------------------------------------ ffmpeg */
function run(cmd, args, { capture: keep = false, input } = {}) {
  return new Promise((ok, fail) => {
    const p = spawn(cmd, args, { stdio: [input ? 'pipe' : 'ignore', keep ? 'pipe' : 'inherit', 'pipe'] });
    let out = '', err = '';
    if (keep) p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (err += d));
    p.on('error', fail);
    p.on('close', (code) => (code === 0 ? ok({ out, err }) : fail(new Error(`${path.basename(cmd)} exited with ${code}\n${err.slice(-3000)}`))));
  });
}
const ffmpeg = (args) => run(ffmpegPath, ['-hide_banner', '-nostdin', '-y', ...args]);
const ffprobe = async (file) => JSON.parse((await run(ffprobeInstaller.path, ['-v', 'error', '-show_format', '-show_streams', '-of', 'json', file], { capture: true })).out);

async function ebur128(file) {
  const { err } = await ffmpeg(['-nostats', '-i', file, '-map', '0:a:0', '-af', 'ebur128=peak=true', '-f', 'null', '-']);
  const summary = err.slice(err.lastIndexOf('Summary:'));
  const num = (re) => Number((summary.match(re) || [])[1]);
  return { I: num(/I:\s+(-?[\d.]+) LUFS/), LRA: num(/LRA:\s+(-?[\d.]+) LU/), TP: num(/Peak:\s+(-?[\d.]+) dBFS/), Iprecise: await integrated(file) };
}
/** Integrated loudness from ebur128's metadata (three decimals rather than the summary's one). */
async function integrated(file) {
  const { err } = await ffmpeg(['-nostats', '-i', file, '-map', '0:a:0', '-af', 'ebur128=metadata=1,ametadata=print:key=lavfi.r128.I', '-f', 'null', '-']);
  const all = [...err.matchAll(/lavfi\.r128\.I=(-?[\d.]+)/g)];
  return Number(all[all.length - 1][1]);
}
const lastJson = (s) => JSON.parse(s.slice(s.lastIndexOf('{'), s.lastIndexOf('}') + 1));

/* ------------------------------------------------------------------- audio */
async function renderAudio(P) {
  const started = Date.now();
  const b64 = await P.page.evaluate(() => window.renderAudio());
  const info = await P.page.evaluate(() => window.__audio);
  const raw = path.join(OUT, 'audio-raw.wav');
  const bytes = Buffer.from(b64, 'base64');
  await fs.writeFile(raw, bytes);
  const before = await ebur128(raw);
  const { I, TP, LRA } = LOUD;
  const p1 = lastJson((await ffmpeg(['-nostats', '-i', raw, '-af', `loudnorm=I=${I}:TP=${TP}:LRA=${LRA}:print_format=json`, '-f', 'null', '-'])).err);
  const mastered = path.join(OUT, 'audio-master.wav');
  const p2 = lastJson((await ffmpeg([
    '-nostats', '-i', raw,
    '-af', `loudnorm=I=${I}:TP=${TP}:LRA=${LRA}:measured_I=${p1.input_i}:measured_TP=${p1.input_tp}:measured_LRA=${p1.input_lra}:measured_thresh=${p1.input_thresh}:offset=${p1.target_offset}:linear=true:print_format=json`,
    '-ar', '48000', '-c:a', 'pcm_f32le', mastered,
  ])).err);
  // loudnorm meters at 192 kHz and can sit ~0.1 LU away from ebur128 at 48 kHz; ebur128 is the
  // reference here, so measure with it (full precision) and trim the remainder.
  const trim = I - (await integrated(mastered));
  if (Math.abs(trim) > 0.01) {
    const trimmed = path.join(OUT, 'audio-master-trim.wav');
    await ffmpeg(['-nostats', '-i', mastered, '-af', `volume=${trim.toFixed(3)}dB`, '-c:a', 'pcm_f32le', trimmed]);
    await fs.rename(trimmed, mastered);
  }
  const after = await ebur128(mastered);
  const audio = { raw, mastered, sha256: sha(bytes), page: info, before, after, loudnorm: p2.normalization_type, seconds: (Date.now() - started) / 1000 };
  console.log(`audio: raw ${before.I} LUFS / ${before.TP} dBTP -> mastered ${after.I} LUFS / ${after.TP} dBTP (${audio.loudnorm} loudnorm, ${info.lanes} lanes, sha256 ${audio.sha256.slice(0, 16)}…)`);
  return audio;
}

/* ---------------------------------------------------------- contact sheets */
async function sheet(context, origin, frames, file, { cols, tileW = 480, title = '' }) {
  const tileH = Math.round((tileW * 9) / 16);
  const rows = Math.ceil(frames.length / cols);
  const html = `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: 'Manrope'; src: url('/fonts/manrope/manrope-latin-500-normal.woff2') format('woff2'); font-weight: 500; }
body { margin: 0; background: #202423; font: 500 14px Manrope, sans-serif; color: #a9b5b2; }
h1 { margin: 0; padding: 10px 12px 0; font: inherit; letter-spacing: .14em; color: #e9ede6; }
.g { display: grid; grid-template-columns: repeat(${cols}, ${tileW}px); gap: 8px; padding: 10px 12px 12px; }
figure { margin: 0; } img { display: block; width: ${tileW}px; height: ${tileH}px; }
figcaption { padding: 4px 1px 0; letter-spacing: .05em; white-space: nowrap; } b { color: #e9ede6; font-weight: 500; }
</style><h1>${title}</h1><div class="g">${frames.map((f) => `<figure><img src="${f.src}"><figcaption><b>${f.label}</b> ${f.sub ?? ''}</figcaption></figure>`).join('')}</div>`;
  const htmlFile = path.join(OUT, 'sheet.html');
  await fs.writeFile(htmlFile, html);
  const page = await context.newPage();
  await page.setViewportSize({ width: cols * (tileW + 8) + 16, height: 40 + rows * (tileH + 30) + 16 });
  await page.goto(`${origin}/out/sheet.html?${Date.now()}`, { waitUntil: 'load' });
  await page.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0) && document.fonts.status === 'loaded');
  await page.screenshot({ path: file, type: 'jpeg', quality: 90, fullPage: true });
  await page.close();
  return file;
}

/** t = 0.0 vs t = 40.0: byte comparison of the PNGs plus an amplified difference image. */
async function loopCheck(P, context, origin) {
  const a = await capture(P, 0);
  const b = await capture(P, 40);
  await fs.writeFile(path.join(OUT, 'loop-t00.png'), a);
  await fs.writeFile(path.join(OUT, 'loop-t40.png'), b);
  const page = await context.newPage();
  await page.setViewportSize({ width: 3 * 640 + 40, height: 400 });
  // Served from the reel's own origin so the canvas can read the pixels back.
  await fs.writeFile(path.join(OUT, 'loop.html'), `<!doctype html><meta charset="utf-8"><body style="margin:0;background:#202423;color:#e9ede6;font:14px sans-serif">
<div style="display:flex;gap:10px;padding:10px"><figure style="margin:0"><img id="a" src="/out/loop-t00.png" width="640"><figcaption>t = 0.00</figcaption></figure>
<figure style="margin:0"><img id="b" src="/out/loop-t40.png" width="640"><figcaption>t = 40.00</figcaption></figure>
<figure style="margin:0"><canvas id="d" width="1920" height="1080" style="width:640px"></canvas><figcaption id="c">|difference| x 32</figcaption></figure></div></body>`);
  await page.goto(`${origin}/out/loop.html?${Date.now()}`, { waitUntil: 'load' });
  const maxDiff = await page.evaluate(async () => {
    const load = (img) => (img.complete ? Promise.resolve() : new Promise((ok) => (img.onload = ok)));
    const A = document.getElementById('a'), B = document.getElementById('b');
    await load(A);
    await load(B);
    const px = (img) => {
      const c = new OffscreenCanvas(1920, 1080);
      const x = c.getContext('2d');
      x.drawImage(img, 0, 0);
      return x.getImageData(0, 0, 1920, 1080).data;
    };
    const p = px(A), q = px(B);
    const d = document.getElementById('d').getContext('2d');
    const out = d.createImageData(1920, 1080);
    let max = 0;
    for (let i = 0; i < p.length; i += 4) {
      for (let k = 0; k < 3; k++) {
        const v = Math.abs(p[i + k] - q[i + k]);
        if (v > max) max = v;
        out.data[i + k] = Math.min(255, v * 32);
      }
      out.data[i + 3] = 255;
    }
    d.putImageData(out, 0, 0);
    document.getElementById('c').textContent = `|difference| x 32 · max channel difference ${max}`;
    return max;
  });
  await page.screenshot({ path: path.join(OUT, 'beats-loop.jpg'), type: 'jpeg', quality: 90 });
  await page.close();
  return { identical: a.equals(b), maxDiff, sha0: sha(a), sha40: sha(b) };
}

/* ----------------------------------------------------------------- renders */
async function beats(P, context, origin) {
  const dir = path.join(OUT, 'beats');
  await fs.rm(dir, { recursive: true, force: true });
  await fs.mkdir(dir, { recursive: true });
  const frames = [];
  for (let b = 0; b <= 80; b++) {
    const t = b * 0.5;
    const name = `b${String(b).padStart(2, '0')}-t${t.toFixed(1).padStart(4, '0')}.jpg`;
    await fs.writeFile(path.join(dir, name), await capture(P, t, 'jpeg', 92));
    frames.push({ src: `/out/beats/${name}`, label: `B${b} · ${t.toFixed(1)} s`, sub: `bar ${Math.min(20, Math.floor(b / 4) + 1)}` });
  }
  const sheets = [];
  for (let s = 0; s < 4; s++) {
    const part = frames.slice(s * 20, s * 20 + 20 + (s === 3 ? 1 : 0));
    const file = path.join(OUT, `beats-${s + 1}.jpg`);
    await sheet(context, origin, part, file, { cols: 4, tileW: 470, title: `BLOGLIST SHOWREEL · BEATS ${s * 20}–${s * 20 + part.length - 1} · BARS ${s * 5 + 1}–${s * 5 + 5} (ONE ROW PER BAR)` });
    sheets.push(file);
  }
  const loop = await loopCheck(P, context, origin);
  sheets.push(path.join(OUT, 'beats-loop.jpg'));
  console.log(`beats: 81 frames in ${dir}`);
  sheets.forEach((f) => console.log('  sheet', f));
  console.log(`loop: t=0.0 vs t=40.0 ${loop.identical ? 'byte-identical' : 'DIFFERENT'} (max channel difference ${loop.maxDiff})`);
  return loop;
}

async function renderMaster(pages, wav, crf) {
  const total = FPS * DUR * SUB;
  const timeOf = (i) => {
    let t = Math.floor(i / SUB) / FPS + ((i % SUB) - 1) * SUB_DT;
    if (t < 0) t += DUR; // frame 0's leading subframe is the end of the loop
    return Math.round(t * 1e6) / 1e6;
  };
  const ff = spawn(ffmpegPath, [
    '-hide_banner', '-loglevel', 'warning', '-y',
    '-thread_queue_size', '64', '-f', 'image2pipe', '-framerate', String(FPS * SUB), '-c:v', 'png', '-i', 'pipe:0',
    '-i', wav,
    '-filter_complex',
    `[0:v]tmix=frames=${SUB}:weights='1 1 1',select='eq(mod(n\\,${SUB})\\,${SUB - 1})',setpts=N/(${FPS}*TB),` +
      'scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p[v]',
    '-map', '[v]', '-map', '1:a',
    '-r', String(FPS),
    '-c:v', 'libx264', '-preset', 'slow', '-crf', String(crf), '-profile:v', 'high', '-level:v', '4.2', '-pix_fmt', 'yuv420p', '-g', '120',
    '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
    '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
    '-t', String(DUR), '-movflags', '+faststart', FILES.master,
  ], { stdio: ['pipe', 'inherit', 'inherit'] });
  let failed = null;
  const exited = new Promise((ok, fail) => {
    ff.on('error', fail);
    ff.on('close', (code) => (code === 0 ? ok() : fail(new Error(`ffmpeg exited with ${code}`))));
  }).catch((e) => (failed = e));
  ff.stdin.on('error', () => {});

  const WINDOW = 4 * pages.length * SUB;
  const ready = new Map();
  let next = 0, queued = 0, written = 0, chain = Promise.resolve();
  let waiters = [];
  const wake = () => {
    const w = waiters;
    waiters = [];
    w.forEach((r) => r());
  };
  const write = (buf) => new Promise((ok) => (ff.stdin.write(buf) ? ok() : ff.stdin.once('drain', ok)));
  const flush = () => {
    while (ready.has(queued)) {
      const buf = ready.get(queued);
      ready.delete(queued);
      queued++;
      chain = chain.then(() => write(buf)).then(() => {
        written++;
        wake();
      });
    }
  };
  const started = Date.now();
  await Promise.all(pages.map(async (P) => {
    for (;;) {
      if (failed) throw failed;
      const i = next++;
      if (i >= total) return;
      while (i - written > WINDOW) await new Promise((r) => waiters.push(r));
      ready.set(i, await capture(P, timeOf(i)));
      flush();
      if (i % 720 === 719) {
        const s = (Date.now() - started) / 1000;
        console.log(`  ${i + 1}/${total} subframes · ${s.toFixed(0)} s · ~${((s / (i + 1)) * (total - i - 1)).toFixed(0)} s left`);
      }
    }
  }));
  await chain;
  ff.stdin.end();
  await exited;
  if (failed) throw failed;
  console.log(`master: ${FILES.master} (${((Date.now() - started) / 1000).toFixed(0)} s)`);
}

async function renderWeb() {
  const vf = "tmix=frames=2:weights='1 1',fps=30,scale=1280:720:flags=lanczos+accurate_rnd:in_color_matrix=bt709:out_color_matrix=bt709:in_range=tv:out_range=tv,format=yuv420p";
  for (let kbps = 1650; kbps >= 900; kbps -= 150) {
    const common = [
      '-i', FILES.master, '-vf', vf, '-c:v', 'libx264', '-preset', 'slow', '-b:v', `${kbps}k`, '-maxrate', `${Math.round(kbps * 1.6)}k`, '-bufsize', `${kbps * 2}k`,
      '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-g', '60',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-color_range', 'tv',
      '-passlogfile', path.join(OUT, 'web2pass'),
    ];
    await ffmpeg(['-loglevel', 'error', ...common, '-pass', '1', '-an', '-f', 'mp4', '/dev/null']);
    await ffmpeg(['-loglevel', 'error', ...common, '-pass', '2', '-c:a', 'aac', '-b:a', '128k', '-ar', '48000', '-ac', '2', '-movflags', '+faststart', FILES.web]);
    const { size } = await fs.stat(FILES.web);
    console.log(`web: ${FILES.web} at ${kbps} kb/s -> ${mb(size)}`);
    if (size <= WEB_LIMIT) return { kbps, size };
  }
  throw new Error('web cut over budget');
}

/* ------------------------------------------------------------------ verify */
async function verify(P, Q, context, origin, external) {
  const report = { files: {} };
  for (const [key, file] of Object.entries(FILES)) {
    if (!existsSync(file)) {
      report.files[key] = { missing: true };
      continue;
    }
    const { size } = await fs.stat(file);
    const p = await ffprobe(file);
    const v = p.streams.find((s) => s.codec_type === 'video');
    const a = p.streams.find((s) => s.codec_type === 'audio');
    const entry = { path: path.relative(repo, file), bytes: size, size: mb(size), width: v?.width, height: v?.height };
    if (key !== 'poster') {
      Object.assign(entry, {
        duration: Number(p.format.duration), fps: v.r_frame_rate, frames: Number(v.nb_frames), video: `${v.codec_name} ${v.profile} ${v.pix_fmt}`,
        color: `${v.color_space}/${v.color_primaries}/${v.color_transfer}/${v.color_range}`,
        audio: a ? `${a.codec_name} ${a.sample_rate} Hz ${a.channels} ch ${Math.round(Number(a.bit_rate) / 1000)} kb/s` : null,
        loudness: a ? await ebur128(file) : null,
      });
    }
    report.files[key] = entry;
  }
  // No static hold longer than half a second anywhere in the master.
  if (existsSync(FILES.master)) {
    const { err } = await ffmpeg(['-nostats', '-i', FILES.master, '-map', '0:v:0', '-vf', 'freezedetect=n=-60dB:d=0.5', '-f', 'null', '-']);
    report.freezes = [...err.matchAll(/freeze_start: ([\d.]+)/g)].map((m) => Number(m[1]));
  }
  // Determinism: the same timestamps on two pages, visited in different orders with seeks in between.
  const times = [0.0, 3.21, 7.75, 12.5, 16.1, 19.9, 23.4, 27.85, 31.1, 35.2, 36.9, 37.38, 38.7, 39.3];
  const first = new Map();
  for (const t of times) first.set(t, sha(await capture(P, t)));
  const mismatched = [];
  for (const t of [...times].reverse()) {
    await capture(Q, (t * 7.3) % 40);
    if (sha(await capture(Q, t)) !== first.get(t)) mismatched.push(t);
  }
  report.determinism = { samples: times.length, identical: mismatched.length === 0, mismatched };
  report.loop = await loopCheck(P, context, origin);
  report.externalRequests = external.length;
  return report;
}

function printReport(r) {
  console.log('\n=== report ===');
  for (const [key, f] of Object.entries(r.files)) {
    if (f.missing) {
      console.log(`${key}: missing`);
      continue;
    }
    console.log(`${key}: ${f.path} · ${f.size} · ${f.width}x${f.height}` + (f.duration ? ` · ${f.duration.toFixed(3)} s · ${f.fps} fps · ${f.frames} frames · ${f.video} · ${f.color}` : ''));
    if (f.audio) console.log(`  audio ${f.audio} · ${f.loudness.I} LUFS integrated · ${f.loudness.TP} dBTP true peak · LRA ${f.loudness.LRA} LU`);
  }
  if (r.freezes) console.log(`static holds >= 0.5 s: ${r.freezes.length ? r.freezes.join(', ') : 'none'}`);
  console.log(`determinism: ${r.determinism.samples} timestamps ${r.determinism.identical ? 'byte-identical across pages and seek orders' : 'MISMATCH at ' + r.determinism.mismatched.join(', ')}`);
  console.log(`loop: t=0.0 vs t=40.0 ${r.loop.identical ? 'byte-identical' : 'different'} (max channel difference ${r.loop.maxDiff})`);
  console.log(`external requests: ${r.externalRequests}`);
}

/* -------------------------------------------------------------------- main */
async function main() {
  await fs.mkdir(OUT, { recursive: true });
  if (flag('--preview')) {
    await serve(4174);
    console.log('Scrub the reel at http://127.0.0.1:4174/reel.html?scrub (or ?play, ?t=12.5)');
    return new Promise(() => {});
  }
  const server = await serve();
  const origin = `http://127.0.0.1:${server.address().port}`;
  const full = !(flag('--beats') || value('--at') || value('--range') || flag('--audio') || flag('--verify'));
  const workers = full ? Math.max(2, Math.min(Number(value('--workers') ?? 6), os.cpus().length - 2)) : flag('--verify') ? 2 : 1;
  const { browser, context, pages, external } = await launch(workers, origin);
  const covers = await pages[0].page.evaluate(() => window.__covers);
  console.log(`reel ready in ${workers} page(s) · ${covers} covers decoded · fonts loaded`);
  try {
    if (value('--at')) {
      for (const t of value('--at').split(',').map(Number)) {
        const file = path.join(OUT, `at-${t.toFixed(3)}.png`);
        await fs.writeFile(file, await capture(pages[0], t));
        console.log(file);
      }
      return;
    }
    if (value('--range')) {
      const [a, b, step] = value('--range').split(',').map(Number);
      const dir = path.join(OUT, 'range');
      await fs.rm(dir, { recursive: true, force: true });
      await fs.mkdir(dir, { recursive: true });
      const frames = [];
      for (let t = a, k = 0; t <= b + 1e-9; t += step, k++) {
        const tt = Math.round(t * 1000) / 1000;
        const name = `r${String(k).padStart(3, '0')}.jpg`;
        await fs.writeFile(path.join(dir, name), await capture(pages[0], tt, 'jpeg', 90));
        frames.push({ src: `/out/range/${name}`, label: `${tt.toFixed(3)} s` });
      }
      const file = path.join(OUT, `range-${a}-${b}.jpg`);
      await sheet(context, origin, frames, file, { cols: Number(value('--cols') ?? 5), tileW: 384, title: `RANGE ${a}–${b} s, STEP ${step}` });
      console.log('range sheet:', file);
      return;
    }
    if (flag('--beats')) {
      await beats(pages[0], context, origin);
      return;
    }
    if (flag('--audio')) {
      await renderAudio(pages[0]);
      return;
    }
    if (flag('--verify')) {
      const report = await verify(pages[0], pages[1], context, origin, external);
      await fs.writeFile(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
      printReport(report);
      return;
    }

    // Full render.
    await fs.mkdir(DOCS, { recursive: true });
    const audio = await renderAudio(pages[0]);
    await renderMaster(pages, audio.mastered, Number(value('--crf') ?? 20));
    const web = await renderWeb();
    await fs.writeFile(FILES.poster, await capture(pages[0], POSTER_T, 'jpeg', 94));
    console.log(`poster: ${FILES.poster} (t = ${POSTER_T} s)`);
    const report = await verify(pages[0], pages[1], context, origin, external);
    report.audio = { raw: audio.before, mastered: audio.after, loudnorm: audio.loudnorm, sha256: audio.sha256, page: audio.page };
    report.web = web;
    await fs.writeFile(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
    printReport(report);
  } finally {
    await browser.close();
    server.close();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
