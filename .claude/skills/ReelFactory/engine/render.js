// Usage: node render.js <slug> [--check]. --check renders a few stills per scene; without it, the full MP4.
const { chromium } = require('playwright');
const { execFileSync } = require('child_process');
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..'), slug = process.argv[2], check = process.argv.includes('--check');
const out = path.join(root, 'out', slug), FPS = 30, WORKERS = 4;
const tl = JSON.parse(fs.readFileSync(path.join(out, 'timeline.json')));
const ff = a => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a], { stdio: 'inherit' });
(async () => {
  const dir = path.join(out, check ? 'check' : 'frames');
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const times = check
    ? tl.scenes.flatMap(s => [0.12, 0.55, 0.93].map(k => s.start + (s.end - s.start) * k))
    : Array.from({ length: Math.round(tl.duration * FPS) }, (_, i) => i / FPS);
  const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
  let next = 0; const problems = new Set();
  await Promise.all(Array.from({ length: WORKERS }, async () => {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
    page.on('pageerror', e => problems.add('page error: ' + e.message));
    await page.goto('file://' + path.join(__dirname, 'stage.html'));
    await page.evaluate(([tl, base]) => window.load(tl, base), [tl, 'file://' + path.join(root, 'reels', slug) + '/']);
    while (next < times.length) {
      const i = next++;
      for (const p of await page.evaluate(t => window.seek(t), times[i])) problems.add(p);
      await page.screenshot({ path: path.join(dir, String(i).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 93 });
    }
  }));
  await browser.close();
  for (const p of problems) console.log('PROBLEM', p);
  if (check) {
    ff(['-i', path.join(dir, '%05d.jpg'), '-vf', 'scale=360:-1,tile=6x' + Math.ceil(times.length / 6), '-frames:v', '1', path.join(out, 'check.jpg')]);
    console.log('stills: ' + path.join(out, 'check.jpg'));
  } else {
    ff(['-framerate', String(FPS), '-i', path.join(dir, '%05d.jpg'), '-i', path.join(out, 'voice.wav'),
      '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11,aresample=48000', '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-vf', 'scale=out_range=tv:out_color_matrix=bt709,format=yuv420p',
      '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', path.join(out, slug + '.mp4')]);
    fs.rmSync(dir, { recursive: true });
    console.log('video: ' + path.join(out, slug + '.mp4'));
  }
  if (problems.size) process.exitCode = 1;
})();
