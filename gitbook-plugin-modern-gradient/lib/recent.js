// Pages ordered by when they last changed, for the home layout. Dates come
// from git when the book folder is a checkout, otherwise from the files.
var childProcess = require('child_process');
var fs = require('fs');
var path = require('path');

var PARALLEL = 8;
var GIT_TIMEOUT_MS = 10000;

// Commit date of one file, '' when git has none. A read-only query: the
// folder is trusted for this command only, no git configuration is changed.
function commitDate(root, file) {
    return new Promise(function(resolve, reject) {
        var args = ['-c', 'safe.directory=' + root, 'log', '-1', '--format=%cI', '--', file];
        childProcess.execFile('git', args, { cwd: root, timeout: GIT_TIMEOUT_MS }, function(err, stdout) {
            if (err) reject(err);
            else resolve(String(stdout).trim());
        });
    });
}

function modifiedDate(root, file) {
    return new Promise(function(resolve) {
        fs.stat(path.join(root, file), function(err, stat) {
            resolve(err ? '' : stat.mtime.toISOString());
        });
    });
}

// work(item) for every item, a few at a time; results in order
function mapLimit(items, limit, work) {
    var results = [];
    var next = 0;
    function worker() {
        if (next >= items.length) return Promise.resolve();
        var i = next++;
        return work(items[i]).then(function(value) {
            results[i] = value;
            return worker();
        });
    }
    var workers = [];
    for (var w = 0; w < Math.min(limit, items.length); w++) workers.push(worker());
    return Promise.all(workers).then(function() { return results; });
}

// Pages of the book, once each (an article may point into another's page)
function pagesOf(api) {
    var seen = {};
    var pages = [];
    api.summary.walk(function(article) {
        if (!article || !article.path || seen[article.path]) return;
        seen[article.path] = true;
        pages.push({ title: String(article.title || ''), path: article.path, level: String(article.level || '') });
    });
    return pages;
}

// The n pages changed last: [{title, path, level, date: 'YYYY-MM-DD'}].
// Empty when every page has the same day, as in a fresh copy of the files:
// such dates say nothing about the content.
function recentPages(api, root, n) {
    if (!(n > 0)) return Promise.resolve([]);
    var pages = pagesOf(api);
    var files = pages.map(function(page) { return page.path; });
    var useGit = fs.existsSync(path.join(root, '.git'));

    var dates = useGit ?
        mapLimit(files, PARALLEL, function(file) { return commitDate(root, file); }).catch(function() {
            return mapLimit(files, PARALLEL, function(file) { return modifiedDate(root, file); });
        }) :
        mapLimit(files, PARALLEL, function(file) { return modifiedDate(root, file); });

    return dates.then(function(list) {
        var dated = pages.map(function(page, i) {
            return { page: page, time: Date.parse(list[i]), day: String(list[i]).slice(0, 10) };
        }).filter(function(item) { return !isNaN(item.time); });

        var differ = dated.some(function(item) { return item.day !== dated[0].day; });
        if (!differ) return [];

        return dated.sort(function(a, b) { return b.time - a.time; }).slice(0, n).map(function(item) {
            return { title: item.page.title, path: item.page.path, level: item.page.level, date: item.day };
        });
    });
}

module.exports = { recentPages: recentPages };
