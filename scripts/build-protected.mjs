/**
 * Royal E-Invites — Production Secure Build & Obfuscation Pipeline
 *
 * 1. Obfuscates & minifies all client JS engines (`studio-engine/*.js`, `designs.js`).
 * 2. Obfuscates inline <script> blocks across `portal/`, `partner/`, `admin/`, and `design-1`..`design-23`.
 * 3. Outputs public static build into `dist/` (removing raw unprotected `design-1`..`design-23` source
 *    and replacing public `/design-XX/` routes with a paid-gate loader shell if accessed directly, OR serving
 *    paid templates exclusively through `/api/invite/render` backed by `functions/protected-templates/`).
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const JavaScriptObfuscator = require('javascript-obfuscator');

const ROOT = path.resolve(process.cwd());
const DIST = path.join(ROOT, 'dist');
const PROTECTED = path.join(ROOT, 'functions', 'protected-templates');

const OBFUSCATE_OPTS = {
  compact: true,
  controlFlowFlattening: true,
  controlFlowFlatteningThreshold: 0.55,
  deadCodeInjection: false,
  identifierNamesGenerator: 'hexadecimal',
  renameGlobals: false,
  selfDefending: false,
  splitStrings: true,
  splitStringsChunkLength: 10,
  stringArray: true,
  stringArrayEncoding: ['base64'],
  stringArrayThreshold: 0.75,
  transformObjectKeys: true,
  unicodeEscapeSequence: false
};

function cleanDir(dir) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}

function copyDir(src, dst) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dst, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dst, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else fs.copyFileSync(s, d);
  }
}

function obfuscateJs(code) {
  if (!code || !code.trim()) return code;
  return JavaScriptObfuscator.obfuscate(code, OBFUSCATE_OPTS).getObfuscatedCode();
}

function obfuscateHtmlInlineScripts(html, { injectAntiInspect = true, assetPrefix = '../' } = {}) {
  let out = html.replace(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/gi, (full, attrs, body) => {
    if (!body || !body.trim() || /type\s*=\s*["']text\/tailwindcss["']/i.test(attrs)) {
      return full;
    }
    try {
      const obf = obfuscateJs(body);
      return `<script${attrs}>${obf}</script>`;
    } catch (_e) {
      return full;
    }
  });

  if (injectAntiInspect && !out.includes('anti-inspect.js')) {
    out = out.replace('</body>', `  <script src="${assetPrefix}studio-engine/anti-inspect.js?v=20261127s"></script>\n</body>`);
  }
  return out;
}

function writeLockedGateStub(designId) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Royal E-Invites — Protected Invitation</title>
  <style>
    body { margin:0; font-family:-apple-system,BlinkMacSystemFont,sans-serif; background:#190509; color:#fffdfb; display:flex; align-items:center; justify-content:center; min-height:100vh; padding:16px; text-align:center; }
    .card { max-width:390px; width:100%; background:#2a0810; border:1px solid rgba(246,217,146,.35); border-radius:24px; padding:20px; box-shadow:0 18px 46px rgba(0,0,0,.45); }
    .media { position:relative; border-radius:16px; overflow:hidden; aspect-ratio:9/16; background:#140307; margin-bottom:14px; }
    .media video, .media img { width:100%; height:100%; object-fit:cover; display:block; }
    .overlay { position:absolute; inset:0; background:linear-gradient(to top,rgba(20,3,7,.92),rgba(20,3,7,.15) 48%,rgba(20,3,7,.5)); display:flex; flex-direction:column; justify-content:flex-end; padding:18px; }
    h1 { font-size:20px; color:#f6d992; margin:0 0 6px; }
    p { font-size:12.5px; color:#f8e1e5; line-height:1.5; margin:0 0 12px; }
    a.btn { display:inline-block; background:#8e1d30; color:#fff; text-decoration:none; padding:10px 20px; border-radius:999px; font-size:12px; font-weight:600; }
  </style>
</head>
<body>
  <div class="card" id="gate-box">
    <div id="preview-media" class="media" style="display:none;">
      <video autoplay muted loop playsinline poster="/assets/previews/${designId}.jpg">
        <source src="/assets/motion/${designId}.mp4" type="video/mp4" />
      </video>
      <div class="overlay">
        <h1 id="pv-couple">Watermarked Free Preview</h1>
        <p id="pv-meta">${designId.toUpperCase()} &bull; Pay to Unlock Full Interactive Template</p>
      </div>
    </div>
    <h1 id="gate-title">Protected Invitation (${designId.toUpperCase()})</h1>
    <p id="gate-msg">Template source is server-locked. Open via a paid share link or preview inside Try to Free Design.</p>
    <a class="btn" href="/portal/">Open Try to Free Design</a>
  </div>
  <script>
    (function(){
      var qs = new URLSearchParams(window.location.search);
      var id = qs.get('invite');
      var previewId = qs.get('preview');
      if (id) {
        window.location.replace('/api/invite/render?id=' + encodeURIComponent(id) + '&token=' + encodeURIComponent(id));
        return;
      }
      if (previewId) {
        var media = document.getElementById('preview-media');
        if (media) media.style.display = 'block';
        document.getElementById('gate-title').textContent = 'Locked Motion Preview';
        document.getElementById('gate-msg').textContent = 'Interactive HTML/JS source stays hidden on the server until Rs. 999 payment completes.';
        try {
          var invs = JSON.parse(localStorage.getItem('royal_saas_invites_v1') || '[]');
          var found = invs.find(function(x){ return x.id === previewId; });
          if (found) {
            document.getElementById('pv-couple').textContent = found.groom + ' & ' + found.bride;
            document.getElementById('pv-meta').textContent = found.dateText + ' • ' + found.venue;
          }
        } catch (e) {}
      }
    })();
  </script>
  <script src="/studio-engine/anti-inspect.js?v=20261127s"></script>
</body>
</html>`;
}

console.log('Building obfuscated dist/ and server-protected templates...');
cleanDir(DIST);
cleanDir(PROTECTED);

// 1. Copy static assets cleanly
copyDir(path.join(ROOT, 'assets'), path.join(DIST, 'assets'));
copyDir(path.join(ROOT, 'terms'), path.join(DIST, 'terms'));
copyDir(path.join(ROOT, 'privacy'), path.join(DIST, 'privacy'));

// 2. Obfuscate all shared JS files into dist/
fs.mkdirSync(path.join(DIST, 'studio-engine'), { recursive: true });
for (const file of fs.readdirSync(path.join(ROOT, 'studio-engine'))) {
  const src = path.join(ROOT, 'studio-engine', file);
  const dst = path.join(DIST, 'studio-engine', file);
  if (file.endsWith('.js')) {
    fs.writeFileSync(dst, obfuscateJs(fs.readFileSync(src, 'utf8')), 'utf8');
  } else if (fs.statSync(src).isFile()) {
    fs.copyFileSync(src, dst);
  }
}
fs.writeFileSync(path.join(DIST, 'designs.js'), obfuscateJs(fs.readFileSync(path.join(ROOT, 'designs.js'), 'utf8')), 'utf8');

// 3. Process root & portals into dist/ with obfuscated inline scripts + anti-inspect
const rootHtml = obfuscateHtmlInlineScripts(fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8'), { assetPrefix: './' });
fs.writeFileSync(path.join(DIST, 'index.html'), rootHtml, 'utf8');

for (const portal of ['portal', 'partner', 'admin']) {
  const outDir = path.join(DIST, portal);
  fs.mkdirSync(outDir, { recursive: true });
  const rawHtml = fs.readFileSync(path.join(ROOT, portal, 'index.html'), 'utf8');
  fs.writeFileSync(path.join(outDir, 'index.html'), obfuscateHtmlInlineScripts(rawHtml, { assetPrefix: '../' }), 'utf8');
}

// 4. Move full interactive templates (with obfuscated inline JS) ONLY into functions/protected-templates/
//    and put locked paid-gate redirect shells in public dist/design-XX/
let protectedCount = 0;
for (let i = 1; i <= 23; i++) {
  const id = `design-${i}`;
  const rawTpl = fs.readFileSync(path.join(ROOT, id, 'index.html'), 'utf8');
  const obfTpl = obfuscateHtmlInlineScripts(rawTpl, { assetPrefix: '../' });

  const protDir = path.join(PROTECTED, id);
  fs.mkdirSync(protDir, { recursive: true });
  fs.writeFileSync(path.join(protDir, 'index.html'), obfTpl, 'utf8');

  const distDir = path.join(DIST, id);
  fs.mkdirSync(distDir, { recursive: true });
  fs.writeFileSync(path.join(distDir, 'index.html'), writeLockedGateStub(id), 'utf8');
  protectedCount++;
}

console.log(`Secure build complete: ${protectedCount} protected templates bundled for Cloud Functions + obfuscated dist/ ready.`);
