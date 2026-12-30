'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { propose, chooseTarget } = require('./propose-security-patches.js');

const SCRIPT = [
    'replace body-parser 1.14.2 1.20.6',
    'replace body-parser 1.20.3 1.20.6',
    '# --- auto-patches ---',
    'adapt domutils 4.1.2 \\',
    "    'code'",
    '',
].join('\n');
const report = (...vulns) => ({ Results: [{ Type: 'node-pkg',
    Vulnerabilities: vulns.map(([PkgName, InstalledVersion, FixedVersion], i) =>
        ({ PkgName, InstalledVersion, FixedVersion, VulnerabilityID: `CVE-${i}` })) }] });

test('stays in the installed release line when a fix exists there', () => {
    assert.strictEqual(chooseTarget('1.20.6', ['2.4.0, 1.20.9']), '1.20.9');
});
test('covers every advisory, changing release line only when needed', () => {
    assert.strictEqual(chooseTarget('7.5.22', ['7.5.24', '8.0.0', '8.0.2']), '8.0.2');
});
test('never picks a version an advisory still affects on another line', () => {
    assert.strictEqual(chooseTarget('1.0.0', ['1.2.0, 2.3.0', '2.1.0']), '2.3.0');
    assert.strictEqual(chooseTarget('1.0.0', ['1.2.0, 3.0.0', '2.1.0']), '3.0.0');
});
test('compares versions numerically', () => {
    assert.strictEqual(chooseTarget('1.9.0', ['1.10.0', '1.9.5']), '1.10.0');
});
test('retargets existing replacements and patches the package itself', () => {
    const r = propose(report(['body-parser', '1.20.6', '2.4.0, 1.20.9']), SCRIPT);
    assert.match(r.script, /^replace body-parser 1\.14\.2 1\.20\.9$/m);
    assert.match(r.script, /^replace body-parser 1\.20\.3 1\.20\.9$/m);
    assert.match(r.script, /auto-patches ---\nreplace body-parser 1\.20\.6 1\.20\.9$/m);
    assert.strictEqual(r.patches[0].major, false);
});
test('keeps adapters on the version they are applied to', () => {
    const r = propose(report(['domutils', '4.1.2', '4.1.3']), SCRIPT);
    assert.match(r.script, /^adapt domutils 4\.1\.3 \\$/m);
});
test('a 0.x minor bump counts as a breaking release line', () => {
    assert.strictEqual(propose(report(['ws', '0.7.5', '0.8.3']), SCRIPT).patches[0].major, true);
});
test('compatible-only mode takes what the release line offers and reports the rest', () => {
    const r = propose(report(['tar', '7.5.22', '7.5.24'], ['tar', '7.5.22', '8.0.0']), SCRIPT, { compatibleOnly: true });
    assert.deepStrictEqual(r.patches.map((p) => [p.to, p.major]), [['7.5.24', false]]);
    assert.strictEqual(r.unfixed.length, 1);
});
test('is a no-op for findings without a fix and for OS packages', () => {
    const os = { Results: [{ Type: 'alpine', Vulnerabilities: [
        { PkgName: 'busybox', InstalledVersion: '1.37.0-r31', FixedVersion: '1.37.0-r35', VulnerabilityID: 'C' }] }] };
    for (const input of [report(['promzard', '4.0.0', '']), os]) {
        const r = propose(input, SCRIPT);
        assert.strictEqual(r.script, SCRIPT);
        assert.strictEqual(r.unfixed.length, 1);
    }
});
test('never writes shell metacharacters into the patch script', () => {
    const r = propose(report(['x; rm -rf /', '1.0.0', '1.0.1'], ['y', '1.0.0', '1.0.1$(id)']), SCRIPT);
    assert.strictEqual(r.script, SCRIPT);
});
