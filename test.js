const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

function loadColorEngine() {
  const htmlPath = path.join(__dirname, "index.html");
  const html = fs.readFileSync(htmlPath, "utf8");
  const match = html.match(/<script id="color-engine">([\s\S]*?)<\/script>/);
  assert.ok(match, "Could not find <script id=\"color-engine\"> in index.html");

  const factory = new Function(
    `${match[1]}
    return {
      clamp,
      hexToRgb,
      rgbToHex,
      rgbToHsl,
      hslToRgb,
      parseColor,
      formatRgb,
      formatHsl,
      relativeLuminance,
      contrastRatio,
      evaluateWcag,
      apcaLuminance,
      apcaContrast,
      evaluateApca,
      simulateColorBlindness,
      suggestForeground,
      suggestAccessiblePair,
      buildCssVariables,
    };`
  );
  return factory();
}

const engine = loadColorEngine();

let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  ok - ${name}`);
  } catch (err) {
    console.error(`  FAIL - ${name}`);
    throw err;
  }
}

console.log("Running color-contrast tests...\n");

test("hex, rgb, and hsl parsing and formatting", () => {
  assert.deepEqual(engine.hexToRgb("#000000"), [0, 0, 0]);
  assert.deepEqual(engine.hexToRgb("#fff"), [255, 255, 255]);
  assert.deepEqual(engine.hexToRgb("9ECE6A"), [158, 206, 106]);
  assert.equal(engine.hexToRgb("#12"), null);
  assert.equal(engine.hexToRgb("#gggggg"), null);

  assert.deepEqual(engine.parseColor("#9ece6a"), [158, 206, 106]);
  assert.deepEqual(engine.parseColor("rgb(158, 206, 106)"), [158, 206, 106]);
  assert.deepEqual(engine.parseColor("rgb(22 25 35)"), [22, 25, 35]);
  assert.deepEqual(engine.parseColor("hsl(0, 100%, 50%)"), [255, 0, 0]);
  assert.deepEqual(engine.parseColor("hsl(120deg 100% 50%)"), [0, 255, 0]);

  assert.equal(engine.parseColor("rgb(256, 0, 0)"), null);
  assert.equal(engine.parseColor("hsl(361, 50%, 50%)"), null);
  assert.equal(engine.parseColor("hsl(120, 101%, 50%)"), null);
  assert.equal(engine.parseColor("not-a-color"), null);

  assert.equal(engine.rgbToHex([158, 206, 106]), "#9ece6a");
  assert.equal(engine.formatRgb([158, 206, 106]), "rgb(158, 206, 106)");
  assert.equal(engine.formatHsl([255, 0, 0]), "hsl(0, 100%, 50%)");

  const hsl = engine.rgbToHsl([158, 206, 106]);
  const roundtrip = engine.hslToRgb(hsl);
  assert.ok(Math.abs(roundtrip[0] - 158) <= 1);
  assert.ok(Math.abs(roundtrip[1] - 206) <= 1);
  assert.ok(Math.abs(roundtrip[2] - 106) <= 1);
});

test("WCAG 2.1 relative luminance, contrast ratios, and thresholds", () => {
  assert.equal(engine.relativeLuminance([0, 0, 0]), 0);
  assert.equal(engine.relativeLuminance([255, 255, 255]), 1);

  const bw = engine.contrastRatio([0, 0, 0], [255, 255, 255]);
  assert.equal(bw, 21);
  assert.equal(engine.contrastRatio([255, 255, 255], [0, 0, 0]), 21);
  assert.equal(engine.contrastRatio([120, 120, 120], [120, 120, 120]), 1);

  // WebAIM canonical #767676 on #ffffff minimum AA gray (~4.54:1)
  const grayRatio = engine.contrastRatio([118, 118, 118], [255, 255, 255]);
  assert.ok(Math.abs(grayRatio - 4.54) < 0.02, `Expected ~4.54, got ${grayRatio}`);

  const wcagGray = engine.evaluateWcag(grayRatio);
  assert.equal(wcagGray.aaNormal, true);
  assert.equal(wcagGray.aaLarge, true);
  assert.equal(wcagGray.ui, true);
  assert.equal(wcagGray.aaaLarge, true);
  assert.equal(wcagGray.aaaNormal, false);

  const wcagLow = engine.evaluateWcag(2.5);
  assert.equal(wcagLow.ui, false);
  assert.equal(wcagLow.aaLarge, false);
  assert.equal(wcagLow.aaNormal, false);
});

test("default Sage Night pair passes WCAG AAA and APCA Large/Content", () => {
  const fg = engine.hexToRgb("#9ece6a");
  const bg = engine.hexToRgb("#161923");
  const ratio = engine.contrastRatio(fg, bg);
  const wcag = engine.evaluateWcag(ratio);
  const lc = engine.apcaContrast(fg, bg);
  const apca = engine.evaluateApca(lc);

  assert.ok(ratio > 9, `Expected default ratio > 9, got ${ratio}`);
  assert.equal(wcag.aaaNormal, true);
  assert.ok(lc < -65, `Expected default Lc < -65, got ${lc}`);
  assert.equal(apca.polarity, "Light on Dark");
  assert.equal(apca.large, true);
});

test("APCA W3 0.0.98G-4g contrast math and polarity", () => {
  const bow = engine.apcaContrast([0, 0, 0], [255, 255, 255]);
  assert.ok(Math.abs(bow - 106.04) < 0.2, `Expected ~106.04, got ${bow}`);

  const wob = engine.apcaContrast([255, 255, 255], [0, 0, 0]);
  assert.ok(Math.abs(wob - -107.88) < 0.2, `Expected ~-107.88, got ${wob}`);

  // #888888 on #ffffff is ~Lc 63.0
  const mid = engine.apcaContrast([136, 136, 136], [255, 255, 255]);
  assert.ok(Math.abs(mid - 63.0) < 0.5, `Expected ~63.0, got ${mid}`);

  const evalMid = engine.evaluateApca(mid);
  assert.equal(evalMid.polarity, "Dark on Light");
  assert.equal(evalMid.large, true);
  assert.equal(evalMid.body, false);

  assert.equal(engine.apcaContrast([100, 100, 100], [100, 100, 100]), 0);
});

test("color-blindness simulation preserves neutrals and transforms primaries", () => {
  for (const mode of ["normal", "protanopia", "deuteranopia", "tritanopia"]) {
    assert.deepEqual(engine.simulateColorBlindness([0, 0, 0], mode), [0, 0, 0]);
    assert.deepEqual(engine.simulateColorBlindness([255, 255, 255], mode), [255, 255, 255]);
    const gray = engine.simulateColorBlindness([128, 128, 128], mode);
    assert.ok(Math.abs(gray[0] - 128) <= 1 && Math.abs(gray[1] - 128) <= 1 && Math.abs(gray[2] - 128) <= 1);
  }

  const protanRed = engine.simulateColorBlindness([255, 0, 0], "protanopia");
  assert.ok(protanRed[0] < 150, `Protanopia red should attenuate L-cone response: ${protanRed}`);

  const deutanGreen = engine.simulateColorBlindness([0, 255, 0], "deuteranopia");
  assert.ok(deutanGreen[0] > 180, `Deuteranopia green should shift toward yellow/red: ${deutanGreen}`);

  const tritanBlue = engine.simulateColorBlindness([0, 0, 255], "tritanopia");
  assert.ok(tritanBlue[1] > 80 && tritanBlue[2] < 200, `Tritanopia blue should shift toward teal: ${tritanBlue}`);

  assert.throws(() => engine.simulateColorBlindness([0, 0, 0], "unknown"));
});

test("accessible foreground & pair suggestions reach target ratios", () => {
  // Light background with failing light gray text -> darkens foreground
  const fgFixed = engine.suggestForeground([180, 180, 180], [255, 255, 255], 4.5);
  assert.ok(fgFixed !== null);
  assert.ok(engine.contrastRatio(engine.hexToRgb(fgFixed), [255, 255, 255]) >= 4.5);

  // Dark background with failing dark blue text -> lightens foreground
  const darkFixed = engine.suggestForeground([40, 55, 90], [18, 22, 32], 4.5);
  assert.ok(darkFixed !== null);
  assert.ok(engine.contrastRatio(engine.hexToRgb(darkFixed), [18, 22, 32]) >= 4.5);

  // Mid-gray background cannot reach AAA (7.0) with foreground alone
  assert.equal(engine.suggestForeground([120, 120, 120], [118, 118, 118], 7.0), null);

  // Joint accessible pair suggestion resolves even mid-gray AAA cases
  const pairFix = engine.suggestAccessiblePair([120, 120, 120], [118, 118, 118], 7.0);
  assert.equal(pairFix.changed, true);
  assert.ok(pairFix.ratio >= 7.0);
  assert.ok(
    engine.contrastRatio(engine.hexToRgb(pairFix.fg), engine.hexToRgb(pairFix.bg)) >= 7.0
  );

  // Already passing pair returns unchanged
  const noopFix = engine.suggestAccessiblePair([0, 0, 0], [255, 255, 255], 4.5);
  assert.equal(noopFix.changed, false);
  assert.equal(noopFix.fg, "#000000");
  assert.equal(noopFix.bg, "#ffffff");
});

test("CSS variables export formats valid custom properties", () => {
  const css = engine.buildCssVariables([158, 206, 106], [22, 25, 35]);
  assert.match(css, /--color-fg:\s*#9ece6a;/);
  assert.match(css, /--color-bg:\s*#161923;/);
  assert.match(css, /--color-fg-rgb:\s*158, 206, 106;/);
  assert.match(css, /--color-bg-hsl:\s*hsl\(/);
});

console.log(`\nAll ${passed} tests passed.`);
