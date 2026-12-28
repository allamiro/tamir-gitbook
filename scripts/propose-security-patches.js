#!/usr/bin/env node
// Turn a Trivy JSON report into updates of scripts/patch-vulnerable-deps.sh.
//
// Dependabot cannot see the packages nested in the GitBook engine or in the
// global npm: no manifest in this repository lists them. Trivy finds them in
// the built image, and this script adds the matching `replace` lines.
//
// Usage: propose-security-patches.js <trivy.json> <patch-script> [summary.md]
//        [--compatible-only]
// --compatible-only leaves out fixes that need a new release line, for when
// those turn out to break the image.
// Prints key=value lines in GITHUB_OUTPUT format.
'use strict';

const fs = require('fs');

const MARKER = '# --- auto-patches ---';
const NAME = /^(@[a-z0-9._~-]+\/)?[a-z0-9._~-]+$/i;
const VERSION = /^\d+\.\d+\.\d+$/;

function compare(a, b) {
    const x = a.split('.').map(Number);
    const y = b.split('.').map(Number);
    return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
}

// The part of a version that must not change for a semver-compatible update
function line(version) {
    const p = version.split('.');
    return p[0] === '0' ? `0.${p[1]}` : p[0];
}

const highest = (versions) => versions.slice().sort(compare).pop();
const lowest = (versions) => versions.slice().sort(compare)[0];

// Lowest version that fixes every advisory. All fixes must hold on one release
// line: 2.1.0 does not fix an advisory whose fixes are 1.2.0 and 2.3.0. The
// installed line is tried first, then the newer ones. null when none works.
function chooseTarget(installed, fixedLists) {
    const options = fixedLists.map((list) => list
        .split(',').map((v) => v.trim())
        .filter((v) => VERSION.test(v) && compare(v, installed) > 0));
    if (options.some((o) => o.length === 0)) return null;
    const candidates = [...new Set(options.flat().sort(compare).map(line))]
        .sort((a, b) => (b === line(installed)) - (a === line(installed)));
    for (const candidate of candidates) {
        const needed = [];
        const holds = options.every((o) => {
            const here = o.filter((v) => line(v) === candidate);
            if (here.length) { needed.push(lowest(here)); return true; }
            // No fix listed on this line: fixed only if the line is newer than
            // every listed fix
            const any = options.flat().find((v) => line(v) === candidate);
            return compare(any, highest(o)) > 0;
        });
        if (holds) return highest(needed);
    }
    return null;
}

function propose(report, script, { compatibleOnly = false } = {}) {
    const groups = new Map();
    const unfixed = [];
    for (const result of report.Results || []) {
        for (const v of result.Vulnerabilities || []) {
            const item = { name: v.PkgName, installed: v.InstalledVersion, id: v.VulnerabilityID };
            // The report is untrusted input to a shell script: accept only
            // plain package names and x.y.z versions
            if (result.Type !== 'node-pkg' || !v.FixedVersion ||
                !NAME.test(item.name) || !VERSION.test(item.installed)) {
                unfixed.push(item);
                continue;
            }
            if (compatibleOnly) {
                const target = chooseTarget(item.installed, [v.FixedVersion]);
                if (!target || line(target) !== line(item.installed)) {
                    unfixed.push(item);
                    continue;
                }
            }
            const key = `${item.name}@${item.installed}`;
            if (!groups.has(key)) groups.set(key, { ...item, ids: new Set(), fixed: [] });
            groups.get(key).ids.add(item.id);
            groups.get(key).fixed.push(v.FixedVersion);
        }
    }

    const patches = [];
    let lines = script.split('\n');
    for (const g of groups.values()) {
        const target = chooseTarget(g.installed, g.fixed);
        if (!target) {
            for (const id of g.ids) unfixed.push({ name: g.name, installed: g.installed, id });
            continue;
        }
        let direct = false;
        lines = lines.map((l) => {
            const w = l.trim().split(/\s+/);
            if (w[0] === 'replace' && w[1] === g.name) {
                if (w[2] === g.installed) { direct = true; return `replace ${g.name} ${w[2]} ${target}`; }
                if (w[3] === g.installed) return `replace ${g.name} ${w[2]} ${target}`;
            }
            if (w[0] === 'adapt' && w[1] === g.name && w[2] === g.installed) {
                return l.replace(g.installed, target);
            }
            return l;
        });
        if (!direct) {
            const at = lines.indexOf(MARKER);
            if (at < 0) throw new Error(`marker "${MARKER}" not found in the patch script`);
            lines.splice(at + 1, 0, `replace ${g.name} ${g.installed} ${target}`);
        }
        patches.push({ name: g.name, from: g.installed, to: target,
            ids: [...g.ids].sort(), major: line(g.installed) !== line(target) });
    }
    return { script: lines.join('\n'), patches, unfixed };
}

function summarize({ patches, unfixed }) {
    const out = [];
    if (patches.length) {
        out.push('| Package | From | To | Advisories |', '| --- | --- | --- | --- |');
        for (const p of patches) {
            out.push(`| ${p.name} | ${p.from} | ${p.to}${p.major ? ' (breaking release line)' : ''} | ${p.ids.join(', ')} |`);
        }
    }
    if (unfixed.length) {
        out.push('', 'No fix this job can apply:', '');
        for (const u of unfixed) out.push(`- ${u.name} ${u.installed}: ${u.id}`);
    }
    return out.join('\n') + '\n';
}

module.exports = { propose, chooseTarget, summarize };

if (require.main === module) {
    const args = process.argv.slice(2);
    const compatibleOnly = args.includes('--compatible-only');
    const [reportFile, scriptFile, summaryFile] = args.filter((a) => !a.startsWith('--'));
    const result = propose(JSON.parse(fs.readFileSync(reportFile, 'utf8')),
        fs.readFileSync(scriptFile, 'utf8'), { compatibleOnly });
    fs.writeFileSync(scriptFile, result.script);
    if (summaryFile) fs.writeFileSync(summaryFile, summarize(result));
    console.log(`changed=${result.patches.length > 0}`);
    console.log(`major=${result.patches.some((p) => p.major)}`);
    console.log(`unfixed=${result.unfixed.length}`);
}
