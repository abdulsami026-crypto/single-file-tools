// Zero-dependency logic tests: run with `node scripts/test.mjs`
// Loads each tool's inline script inside a tiny DOM stub and checks the pure
// functions (converters, parsers, encoders) against known answers.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import assert from 'node:assert'; // non-strict: values cross the vm realm boundary
import { webcrypto } from 'node:crypto';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const toolsDir = join(root, 'tools');

function makeEl() {
  const target = function () {};
  return new Proxy(target, {
    get(t, p) {
      if (p === Symbol.toPrimitive) return () => '';
      if (p === 'style' || p === 'dataset') return {};
      if (p === 'classList') return { add() {}, remove() {}, toggle() {}, contains() { return false; } };
      if (p === 'value') return '';
      if (p === 'checked') return false;
      if (p === 'textContent' || p === 'innerHTML' || p === 'className') return '';
      if (p === 'children') return [];
      return function () { return makeEl(); };
    },
    set() { return true; },
    apply() { return makeEl(); },
  });
}

function loadTool(fileName) {
  const html = readFileSync(join(toolsDir, fileName), 'utf8');
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  const documentStub = {
    getElementById: () => makeEl(),
    querySelector: () => makeEl(),
    querySelectorAll: () => [],
    createElement: () => makeEl(),
    createDocumentFragment: () => makeEl(),
    addEventListener() {},
    body: makeEl(),
    documentElement: makeEl(),
  };
  const sandbox = {
    console,
    document: documentStub,
    window: { isSecureContext: false, crypto: webcrypto },
    navigator: {},
    crypto: webcrypto,
    localStorage: { getItem: () => null, setItem() {} },
    matchMedia: () => ({ matches: false }),
    TextEncoder, TextDecoder, atob, btoa, URL, Blob, Intl,
    setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, clearInterval() {},
  };
  const ctx = vm.createContext(sandbox);
  for (const code of scripts) new vm.Script(code, { filename: fileName }).runInContext(ctx);
  return sandbox;
}

let passed = 0;
const failures = [];
function group(name, fn) {
  try { fn(); passed++; console.log('✓ ' + name); }
  catch (e) { failures.push(name + ': ' + e.message); console.log('✗ ' + name + ' — ' + e.message); }
}

// ---- JSON formatter --------------------------------------------------------
{
  const c = loadTool('json-formatter.html');
  group('json-formatter: sortDeep sorts object keys recursively, keeps arrays', () => {
    assert.deepEqual(c.sortDeep({ b: 1, a: { d: 1, c: 2 } }), { a: { c: 2, d: 1 }, b: 1 });
    assert.deepEqual(c.sortDeep({ z: [{ b: 1, a: 2 }], a: 1 }), { a: 1, z: [{ a: 2, b: 1 }] });
  });
  group('json-formatter: locate() reports 1-based line and column', () => {
    assert.deepEqual(c.locate('ab\ncde', 4), { line: 2, col: 2 });
  });
  group('json-formatter: friendlyError turns a position into line and column', () => {
    const text = '{\n  "a": 1,\n  "b": }';
    const msg = c.friendlyError(text, new Error('Unexpected token } in JSON at position 19'));
    assert.match(msg, /^Invalid JSON — line 3, column 8: Unexpected token \}$/);
  });
  group('json-formatter: friendlyError cleans V8 snippet-style messages', () => {
    const msg = c.friendlyError('{"a":}', new Error('Unexpected token \'}\', "{\\"a\\":}" is not valid JSON'));
    assert.equal(msg, "Invalid JSON — Unexpected token '}'");
  });
}

// ---- Base64 ----------------------------------------------------------------
{
  const c = loadTool('base64.html');
  group('base64: UTF-8 text round trips', () => {
    assert.equal(c.utf8ToBase64('hello'), 'aGVsbG8=');
    assert.equal(c.utf8ToBase64('你好'), '5L2g5aW9');
    assert.equal(c.base64ToUtf8('5L2g5aW9'), '你好');
    const s = 'Hello 🌍 — café';
    assert.equal(c.base64ToUtf8(c.utf8ToBase64(s)), s);
  });
  group('base64: URL-safe alphabet and padding', () => {
    assert.equal(c.toUrlSafe('a+b/c=='), 'a-b_c');
    assert.equal(c.toUrlSafe(c.utf8ToBase64('hi')), 'aGk');
    assert.equal(c.fromUrlSafe('aGk'), 'aGk=');
    assert.equal(c.convert('hi', 'encode', true), 'aGk');
    assert.equal(c.convert('aGk', 'decode', true), 'hi');
  });
}

// ---- URL encoder -----------------------------------------------------------
{
  const c = loadTool('url-encoder.html');
  group('url-encoder: component vs full URL vs decode', () => {
    assert.equal(c.convert('a b&c', 'encodeComp', false), 'a%20b%26c');
    assert.equal(c.convert('https://x.com/a b?q=1&r=2', 'encodeUri', false), 'https://x.com/a%20b?q=1&r=2');
    assert.equal(c.convert('a%20b', 'decode', false), 'a b');
    assert.equal(c.convert('a+b', 'decode', true), 'a b');
  });
}

// ---- Hash ------------------------------------------------------------------
{
  const c = loadTool('hash-generator.html');
  group('hash-generator: toHex pads bytes to two hex chars', () => {
    assert.equal(c.toHex(new Uint8Array([0, 15, 255]).buffer), '000fff');
  });
}

// ---- Timestamp -------------------------------------------------------------
{
  const c = loadTool('timestamp-converter.html');
  group('timestamp: parses seconds, milliseconds and ISO strings', () => {
    assert.equal(c.parseStamp('1700000000').date.getTime(), 1700000000000);
    assert.equal(c.parseStamp('1700000000000').date.getTime(), 1700000000000);
    assert.equal(c.parseStamp('2026-12-24T00:00:00Z').date.toISOString(), '2026-12-24T00:00:00.000Z');
    assert.equal(c.parseStamp('definitely not a date'), null);
    assert.equal(c.parseStamp(''), null);
  });
  group('timestamp: relative() describes past and future', () => {
    assert.match(c.relative(Date.now() - 3600 * 1000), /hour.*ago/);
    assert.match(c.relative(Date.now() + 2 * 86400 * 1000), /day.*from now/);
  });
}

// ---- UUID ------------------------------------------------------------------
{
  const c = loadTool('uuid-generator.html');
  group('uuid: v4 format and version / variant bits', () => {
    for (let i = 0; i < 50; i++) {
      assert.match(c.uuidv4(), /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    }
  });
  group('uuid: formatting options', () => {
    assert.equal(c.formatUuid('abcd-ef', { hyphens: false, upper: true, braces: true }), '{ABCDEF}');
    assert.equal(c.formatUuid('abcd-ef', { hyphens: true, upper: false, braces: false }), 'abcd-ef');
  });
}

// ---- Password --------------------------------------------------------------
{
  const c = loadTool('password-generator.html');
  group('password: length, character classes and entropy', () => {
    const all = c.generatePassword({ length: 24, lower: true, upper: true, digits: true, symbols: true, noAmb: false });
    assert.equal(all.password.length, 24);
    assert.match(all.password, /[a-z]/);
    assert.match(all.password, /[A-Z]/);
    assert.match(all.password, /[0-9]/);
    assert.equal(all.pool, 86); // 26 lower + 26 upper + 10 digits + 24 symbols
    assert.ok(Math.abs(all.entropy - 24 * Math.log2(86)) < 1e-9);
    const noAmb = c.generatePassword({ length: 64, lower: true, upper: true, digits: true, symbols: true, noAmb: true });
    assert.doesNotMatch(noAmb.password, /[0O1lI|`'"]/);
    assert.ok(c.generatePassword({ length: 12, lower: false, upper: false, digits: false, symbols: false, noAmb: false }).error);
  });
  group('password: strength labels', () => {
    assert.equal(c.strengthInfo(20).label, 'Weak');
    assert.equal(c.strengthInfo(50).label, 'Fair');
    assert.equal(c.strengthInfo(70).label, 'Good');
    assert.equal(c.strengthInfo(100).label, 'Strong');
  });
}

// ---- Color -----------------------------------------------------------------
{
  const c = loadTool('color-converter.html');
  group('color: hex <-> rgb, hsl, hsv', () => {
    assert.deepEqual(c.hexToRgb('#fff'), { r: 255, g: 255, b: 255 });
    assert.deepEqual(c.hexToRgb('#2f5bea'), { r: 47, g: 91, b: 234 });
    assert.equal(c.hexToRgb('#12'), null);
    assert.equal(c.rgbToHex(255, 0, 128), '#FF0080');
    assert.deepEqual(c.rgbToHsl(255, 0, 0), { h: 0, s: 100, l: 50 });
    assert.deepEqual(c.rgbToHsl(0, 255, 0), { h: 120, s: 100, l: 50 });
    assert.deepEqual(c.rgbToHsv(0, 0, 255), { h: 240, s: 100, v: 100 });
  });
  group('color: parseColor and WCAG contrast', () => {
    assert.deepEqual(c.parseColor('rgb(47, 91, 234)'), { r: 47, g: 91, b: 234 });
    assert.deepEqual(c.parseColor(' #2F5BEA '), { r: 47, g: 91, b: 234 });
    assert.equal(c.parseColor('nope'), null);
    assert.ok(Math.abs(c.contrastRatio({ r: 255, g: 255, b: 255 }, { r: 0, g: 0, b: 0 }) - 21) < 0.01);
    assert.ok(Math.abs(c.contrastRatio({ r: 255, g: 255, b: 255 }, { r: 255, g: 255, b: 255 }) - 1) < 0.0001);
  });
}

// ---- Text tools ------------------------------------------------------------
{
  const c = loadTool('text-tools.html');
  group('text-tools: word splitting and case conversions', () => {
    assert.deepEqual(c.splitWords('helloWorld foo_bar-baz'), ['hello', 'World', 'foo', 'bar', 'baz']);
    assert.equal(c.converters.upper('abc'), 'ABC');
    assert.equal(c.converters.lower('ABC'), 'abc');
    assert.equal(c.converters.title('hello world'), 'Hello World');
    assert.equal(c.converters.sentence('hello. world'), 'Hello. World');
    assert.equal(c.converters.camel('hello world'), 'helloWorld');
    assert.equal(c.converters.pascal('hello world'), 'HelloWorld');
    assert.equal(c.converters.snake('helloWorld foo'), 'hello_world_foo');
    assert.equal(c.converters.kebab('Hello World'), 'hello-world');
    assert.equal(c.converters.constant('hello world'), 'HELLO_WORLD');
  });
}

// ---- Diff ------------------------------------------------------------------
{
  const c = loadTool('diff-checker.html');
  group('diff: LCS marks equal, removed and added lines', () => {
    const ops = c.diffLines(['a', 'b', 'c'], ['a', 'x', 'c']);
    assert.equal(ops.filter((o) => o.t === '=').length, 2);
    assert.deepEqual(ops.filter((o) => o.t === '-').map((o) => o.v), ['b']);
    assert.deepEqual(ops.filter((o) => o.t === '+').map((o) => o.v), ['x']);
  });
  group('diff: identical input is all "=" and empty side is all "+"', () => {
    assert.ok(c.diffLines(['x', 'y'], ['x', 'y']).every((o) => o.t === '='));
    const addOnly = c.diffLines([], ['new']);
    assert.deepEqual(addOnly.map((o) => o.t + o.v), ['+new']);
  });
}

// ---- Regex -----------------------------------------------------------------
{
  const c = loadTool('regex-tester.html');
  group('regex: global matches, capture groups and named groups', () => {
    const r = c.runRegex('(\\w+)@(\\w+)', 'g', 'a@b c@d');
    assert.equal(r.matches.length, 2);
    assert.deepEqual(r.matches[0].groups, ['a', 'b']);
    assert.equal(r.matches[0].index, 0);
    const n = c.runRegex('(?<year>\\d{4})', '', 'in 2026');
    assert.equal(n.matches[0].named.year, '2026');
  });
  group('regex: invalid pattern reports an error, zero-length matches terminate', () => {
    assert.ok(c.runRegex('(', '', 'x').error);
    const z = c.runRegex('a*', 'g', 'baa');
    assert.ok(z.matches.length >= 3);
  });
}

// ---- JWT -------------------------------------------------------------------
{
  const c = loadTool('jwt-decoder.html');
  group('jwt: decodes header and payload, rejects malformed tokens', () => {
    const b64u = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const token = b64u({ alg: 'HS256', typ: 'JWT' }) + '.' + b64u({ sub: '42', exp: 1700000000 }) + '.sig';
    const res = c.decodeJwt(token);
    assert.equal(res.header.alg, 'HS256');
    assert.equal(res.payload.sub, '42');
    assert.equal(res.signature, 'sig');
    assert.equal(c.b64urlDecode('eyJhbGciOiJIUzI1NiJ9'), '{"alg":"HS256"}');
    assert.throws(() => c.decodeJwt('a.b'));
    assert.throws(() => c.decodeJwt('...'));
    assert.throws(() => c.decodeJwt('!!!.???'));
  });
}

// ---- Image to Base64 -------------------------------------------------------
{
  const c = loadTool('image-to-base64.html');
  group('image-to-base64: byte formatting', () => {
    assert.equal(c.fmtBytes(512), '512 B');
    assert.equal(c.fmtBytes(1536), '1.5 KB');
    assert.equal(c.fmtBytes(1048576), '1.00 MB');
  });
}

// ---- Number base -----------------------------------------------------------
{
  const c = loadTool('number-base.html');
  group('number-base: prefixes, explicit bases, negatives and BigInt', () => {
    assert.equal(c.parseNumber('255', 'auto').value, 255n);
    assert.equal(c.parseNumber('0xff', 'auto').value, 255n);
    assert.equal(c.parseNumber('0b1010', 'auto').value, 10n);
    assert.equal(c.parseNumber('0o17', 'auto').value, 15n);
    assert.equal(c.parseNumber('ff', '16').value, 255n);
    assert.equal(c.parseNumber('1a', '15').value, 25n); // 'a' = 10 → 1*15 + 10
    assert.equal(c.parseNumber('-42', '10').value, -42n);
    assert.equal(c.parseNumber('zz', '36').value, 1295n);
    assert.equal(c.parseNumber('123456789012345678901234567890', 'auto').value, 123456789012345678901234567890n);
    assert.ok(c.parseNumber('102', '2').error);
    assert.ok(c.parseNumber('xyz', '10').error);
    assert.equal(c.parseNumber('', 'auto').empty, true);
  });
  group('number-base: chunkRight grouping', () => {
    assert.equal(c.chunkRight('11011011', 4), '1101 1011');
    assert.equal(c.chunkRight('101', 4), '101');
    assert.equal(c.chunkRight('FFEEDDCC', 4), 'FFEE DDCC');
  });
}

// ---- Image resizer ---------------------------------------------------------
{
  const c = loadTool('image-resizer.html');
  group('image-resizer: fitDimensions keeps aspect ratio and never upscales by default', () => {
    assert.deepEqual(c.fitDimensions(4000, 3000, 1920, 1080), { width: 1440, height: 1080 });
    assert.deepEqual(c.fitDimensions(3000, 100, 1000, 1000), { width: 1000, height: 33 });
    assert.deepEqual(c.fitDimensions(100, 3000, 1000, 1000), { width: 33, height: 1000 });
    assert.deepEqual(c.fitDimensions(5000, 5000, 1000, 1000), { width: 1000, height: 1000 });
    assert.deepEqual(c.fitDimensions(800, 600, 1920, 1080), { width: 800, height: 600 });
    assert.deepEqual(c.fitDimensions(1920, 1080, 1920, 1080), { width: 1920, height: 1080 });
  });
  group('image-resizer: fitDimensions upscales only when asked, and rejects bad inputs', () => {
    assert.deepEqual(c.fitDimensions(800, 600, 1920, 1080, true), { width: 1440, height: 1080 });
    assert.equal(c.fitDimensions(0, 600, 1920, 1080), null);
    assert.equal(c.fitDimensions(800, -1, 1920, 1080), null);
    assert.equal(c.fitDimensions(800, 600, 0, 1080), null);
    assert.equal(c.fitDimensions(NaN, 600, 1920, 1080), null);
    assert.equal(c.fitDimensions(800, 600, Infinity, 1080), null);
  });
  group('image-resizer: formatBytes, mime and file names', () => {
    assert.equal(c.formatBytes(512), '512 B');
    assert.equal(c.formatBytes(1536), '1.5 KB');
    assert.equal(c.formatBytes(1048576), '1.00 MB');
    assert.equal(c.formatBytes(-5), '0 B');
    assert.equal(c.mimeForFormat('webp'), 'image/webp');
    assert.equal(c.mimeForFormat('jpeg'), 'image/jpeg');
    assert.equal(c.mimeForFormat('png'), 'image/jpeg');
    assert.equal(c.extensionForFormat('webp'), 'webp');
    assert.equal(c.extensionForFormat('jpeg'), 'jpg');
    assert.equal(c.outputFileName('photo.png', 'jpeg'), 'photo-resized.jpg');
    assert.equal(c.outputFileName('my.holiday.photo.webp', 'webp'), 'my.holiday.photo-resized.webp');
    assert.equal(c.outputFileName('', 'jpeg'), 'image-resized.jpg');
  });
}

// ---- summary ---------------------------------------------------------------
console.log('');
if (failures.length) {
  console.error(`${failures.length} test group(s) failed:`);
  for (const f of failures) console.error('  - ' + f);
  process.exit(1);
}
console.log(`All ${passed} test groups passed.`);