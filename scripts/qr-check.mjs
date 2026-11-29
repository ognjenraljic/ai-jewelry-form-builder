// Provjera QR generatora (public/qr.js): pravi SVG za URL-ove raznih dužina, crta ih u PNG i dekodira OpenCV-om.
// Treba /usr/bin/python3 sa cv2 4.8+ (QRCodeDetectorAruco; stariji QRCodeDetector zna omašiti ispravan kod pri nekim veličinama). Pokretanje: node scripts/qr-check.mjs
import { qrSvg } from '../public/qr.js';
import { writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';

const dir = mkdtempSync(join(tmpdir(), 'qr-'));
const cases = [5, 17, 32, 53, 78, 106, 134, 154, 178, 213].map((n) => (`https://jewelrylead.com/p/${'abcdefghij0123456789'.repeat(12)}`).slice(0, n).padEnd(n, 'x'));
cases.push('https://jewelrylead.com/p/9w2k4v6x8z0b2d4f6h8j0lmn');
const list = [];
cases.forEach((t, i) => { const f = join(dir, `q${i}.svg`); writeFileSync(f, qrSvg(t, { size: 400 })); list.push({ f, t }); });
writeFileSync(join(dir, 'list.json'), JSON.stringify(list));
const py = `
import json, sys, re, cv2, numpy as np
items = json.load(open(sys.argv[1]))
bad = 0
for it in items:
    svg = open(it['f']).read()
    vb = [float(x) for x in re.search(r'viewBox="([^"]+)"', svg).group(1).split()]
    n = int(vb[2]); s = 10
    img = np.full((n*s, n*s), 255, np.uint8)
    d = re.search(r'<path d="([^"]+)"', svg).group(1)
    for m in re.finditer(r'M(\\d+) (\\d+)h(\\d+)v1h-\\d+z', d):
        x, y, w = map(int, m.groups()); img[y*s:(y+1)*s, x*s:(x+w)*s] = 0
    res, _, _ = cv2.QRCodeDetectorAruco().detectAndDecode(img)
    ok = res == it['t']
    bad += 0 if ok else 1
    print('OK  ' if ok else 'FAIL', len(it['t']), 'modules', n - 8)
sys.exit(1 if bad else 0)
`;
writeFileSync(join(dir, 'dec.py'), py);
try { console.log(execFileSync('/usr/bin/python3', [join(dir, 'dec.py'), join(dir, 'list.json')]).toString()); console.log('QR OK'); }
catch (e) { console.log(String(e.stdout || '')); console.log('QR FAIL'); process.exit(1); }
