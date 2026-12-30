// 验证 phone.html 里的二维码是合法 QR：用 qrcode 库生成同一字符串，比对矩阵一致
const fs = require("fs");
const path = require("path");
const QRCode = require("qrcode");

const ROOT = path.resolve(__dirname, "..");
const html = fs.readFileSync(path.join(ROOT, "phone.html"), "utf8");
// 优先取"公网地址"，其次局域网地址
const url = (html.match(/公网地址（任意网络）<\/b>([^<]+)/) || [])[1]
  || (html.match(/局域网（同一 WiFi）<\/b>([^<]+)/) || [])[1]
  || (html.match(/手机浏览器输入<\/b>([^<]+)/) || [])[1];
console.log("phone.html 中的地址:", url);
if (!url) { console.log("✗ 没找到地址"); process.exit(1); }

// 用库的模块矩阵比对页面里 svg 的 path（页面内每个模块应为一个 h/v 方块）
const q = QRCode.create(url, { errorCorrectionLevel: "M" });
const n = q.modules.size;
const data = q.modules.data;
const cell = 8, margin = 2;
const box = (html.match(/<svg[\s\S]*?<\/svg>/) || [""])[0];
const dAttr = (box.match(/<path d="([^"]*)"/) || [])[1] || "";
const segs = dAttr.match(/M\d+ \d+h\d+v\d+h-\d+z/g) || [];
const expected = [];
for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (data[r * n + c]) expected.push(`M${(c + margin) * cell} ${(r + margin) * cell}h${cell}v${cell}h-${cell}z`);
console.log(`模块数: 页面 ${segs.length} / 期望 ${expected.length} (${n}×${n})`);
const ok = segs.length === expected.length && segs.every(s => expected.includes(s));
console.log(ok ? "✓ 二维码矩阵与 qrcode 库完全一致（可扫）" : "✗ 二维码矩阵不一致");
process.exit(ok ? 0 : 1);
