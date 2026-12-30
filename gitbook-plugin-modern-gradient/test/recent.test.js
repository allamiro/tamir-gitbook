'use strict';

require('should');
const childProcess = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const recentPages = require('../lib/recent').recentPages;

function api(articles) {
    return { summary: { walk: (fn) => articles.forEach(fn) } };
}

const ARTICLES = [
    { title: 'Intro', level: '1.1', path: 'README.md' },
    { title: 'Setup', level: '1.2', path: 'guide/setup.md' },
    { title: 'Usage', level: '1.3', path: 'guide/usage.md' },
    { title: 'Part of usage', level: '1.3.1', path: 'guide/usage.md', anchor: '#part' },
    { title: 'No page', level: '1.4' },
    { title: 'Elsewhere', level: '1.5', url: 'https://example.com' }
];

describe('recentPages', function() {
    const realExecFile = childProcess.execFile;
    let root;
    let calls;

    function write(file, isoDate) {
        const full = path.join(root, file);
        if (!fs.existsSync(path.dirname(full))) fs.mkdirSync(path.dirname(full));
        fs.writeFileSync(full, '# x\n');
        if (isoDate) fs.utimesSync(full, new Date(isoDate), new Date(isoDate));
    }

    function stubGit(dates) {
        fs.mkdirSync(path.join(root, '.git'));
        childProcess.execFile = function(cmd, args, options, done) {
            calls.push([cmd].concat(args));
            const date = dates[args[args.length - 1]];
            process.nextTick(() => (date instanceof Error ? done(date, '', '') : done(null, (date || '') + '\n', '')));
        };
    }

    beforeEach(function() {
        root = fs.mkdtempSync(path.join(os.tmpdir(), 'mg-recent-'));
        calls = [];
        write('README.md', '2026-01-01T10:00:00Z');
        write('guide/setup.md', '2026-03-01T10:00:00Z');
        write('guide/usage.md', '2026-02-01T10:00:00Z');
    });

    afterEach(function() {
        childProcess.execFile = realExecFile;
        ['README.md', 'guide/setup.md', 'guide/usage.md'].forEach((f) => fs.unlinkSync(path.join(root, f)));
        fs.rmdirSync(path.join(root, 'guide'));
        if (fs.existsSync(path.join(root, '.git'))) fs.rmdirSync(path.join(root, '.git'));
        fs.rmdirSync(root);
    });

    it('sorts by commit date, newest first, one entry per file', function() {
        stubGit({
            'README.md': '2026-10-01T10:00:00+02:00',
            'guide/setup.md': '2026-10-03T10:00:00+02:00',
            'guide/usage.md': '2026-10-05T10:00:00+02:00'
        });
        return recentPages(api(ARTICLES), root, 2).then((list) => {
            list.should.eql([
                { title: 'Usage', path: 'guide/usage.md', level: '1.3', date: '2026-10-05' },
                { title: 'Setup', path: 'guide/setup.md', level: '1.2', date: '2026-10-03' }
            ]);
            calls.length.should.equal(3);
            calls[0].should.eql(['git', '-c', 'safe.directory=' + root, 'log', '-1', '--format=%cI', '--', 'README.md']);
        });
    });

    it('leaves out files git does not know', function() {
        stubGit({ 'README.md': '2026-10-01T10:00:00Z', 'guide/setup.md': '2026-10-03T10:00:00Z' });
        return recentPages(api(ARTICLES), root, 5).then((list) => {
            list.map((p) => p.title).should.eql(['Setup', 'Intro']);
        });
    });

    it('falls back to modification times without .git', function() {
        return recentPages(api(ARTICLES), root, 5).then((list) => {
            list.map((p) => p.title + ' ' + p.date).should.eql([
                'Setup 2026-03-01', 'Usage 2026-02-01', 'Intro 2026-01-01']);
        });
    });

    it('falls back to modification times when git cannot run', function() {
        const missing = new Error('spawn git ENOENT');
        stubGit({ 'README.md': missing, 'guide/setup.md': missing, 'guide/usage.md': missing });
        return recentPages(api(ARTICLES), root, 1).then((list) => {
            list.map((p) => p.title).should.eql(['Setup']);
        });
    });

    it('returns nothing when every page has the same day', function() {
        // files copied into an image or a fresh checkout, milliseconds apart
        write('README.md', '2026-05-05T10:00:00.100Z');
        write('guide/setup.md', '2026-05-05T10:00:00.900Z');
        write('guide/usage.md', '2026-05-05T10:00:01.000Z');
        return recentPages(api(ARTICLES), root, 5).then((list) => { list.should.eql([]); });
    });

    it('returns nothing for 0', function() {
        return recentPages(api(ARTICLES), root, 0).then((list) => { list.should.eql([]); });
    });
});
