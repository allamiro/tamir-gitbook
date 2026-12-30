// Home layout (front matter "layout: home" on the first page): hero, category
// cards, recently updated and featured pages above the page's own Markdown.
// Every key is optional; see themes/README.md for the schema.
var escapeHtml = require('./escape').escapeHtml;
var safeUrl = require('./escape').safeUrl;
var icons = require('../assets/js/mg-icons');
var chrome = require('./chrome');
var recent = require('./recent');

var DEFAULT_RECENT = 5;
var MAX_RECENT = 20;
var DESCRIPTION_LENGTH = 140;
var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function svgIcon(name) {
    return icons.icon(name).replace('<svg ', '<svg class="mg-i" data-mg-icon="' + name + '" ');
}

function text(value) {
    return typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
}

function objects(value) {
    return Array.isArray(value) ? value.filter(function(item) {
        return item && typeof item === 'object';
    }) : [];
}

// A bundled icon name; unknown names become "file", with a warning
function iconName(api, name, where) {
    var wanted = text(name);
    if (!wanted) return 'file';
    if (icons.has(wanted)) return wanted;
    api.log.warn.ln('modern-gradient: unknown icon "' + wanted + '" for ' + where + ', using "file"');
    return 'file';
}

function clip(value) {
    return value.length > DESCRIPTION_LENGTH ?
        value.slice(0, DESCRIPTION_LENGTH - 1).replace(/\s+\S*$/, '') + '…' : value;
}

// The first plain paragraph of a Markdown file, as text
function firstParagraph(markdown) {
    var body = markdown.replace(/^\uFEFF?---\r?\n[\s\S]*?\r?\n---\r?\n/, '').replace(/\r\n/g, '\n');
    var blocks = body.replace(/^(```|~~~)[\s\S]*?^\1[^\n]*$/gm, '').split(/\n\s*\n/);
    for (var i = 0; i < blocks.length; i++) {
        // A heading may sit directly on top of its paragraph
        var block = blocks[i].replace(/^\s*#{1,6} [^\n]*(\n|$)/, '').trim();
        if (!block || /^(#{1,6} |[>|<]|[-*+] |\d+[.)] |\{%|!\[)/.test(block)) continue;
        return clip(block
            .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
            .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
            .replace(/<[^>]*>/g, '')
            .replace(/[*_`]+/g, '')
            .replace(/\s+/g, ' ')
            .trim());
    }
    return '';
}

function readFile(api, file) {
    if (!file || typeof api.readFileAsString !== 'function') return Promise.resolve('');
    return Promise.resolve(api.readFileAsString(file)).then(String, function() { return ''; });
}

function articlesOf(api) {
    var list = [];
    if (api.summary && typeof api.summary.walk === 'function') {
        api.summary.walk(function(article) { if (article) list.push(article); });
    }
    return list;
}

// ---------------------------------------------------------------- links

// Links in front matter start at the book root, as in SUMMARY.md. GitBook
// turns the .md ones into page addresses afterwards.
function linker(page) {
    return function(link) {
        var value = text(link);
        if (!value) return '';
        if (/^[a-z][a-z0-9+.-]*:|^\/\//i.test(value)) return safeUrl(value);
        if (value.charAt(0) === '#') return value;
        var hash = value.indexOf('#');
        var file = hash === -1 ? value : value.slice(0, hash);
        return chrome.relativeURL(page.path || '', file) + (hash === -1 ? '' : value.slice(hash));
    };
}

// ---------------------------------------------------------------- hero

function renderHero(hero, title, toURL) {
    var badge = text(hero.badge);
    var badgeText = text(hero.badgeText);
    var highlight = text(hero.highlight);
    var html = '<div class="mg-hero">';

    if (badge && badgeText) {
        html += '<p class="mg-hero-pill"><b>' + escapeHtml(badge) + '</b> ' + escapeHtml(badgeText) + '</p>';
    }
    html += '<h1 id="mg-home">' + escapeHtml(title) +
        (highlight ? ' <span class="mg-hero-hl">' + escapeHtml(highlight) + '</span>' : '') + '</h1>';
    if (text(hero.tagline)) html += '<p class="mg-hero-tagline">' + escapeHtml(text(hero.tagline)) + '</p>';

    if (hero.search !== false) {
        html += '<button type="button" class="mg-search-btn mg-hero-search" data-mg-search ' +
            'aria-label="Search docs and commands (Ctrl K)">' + svgIcon('search') +
            '<span>Search docs and commands</span><kbd>Ctrl K</kbd></button>';
    }

    var quick = objects(hero.quickLinks).map(function(item) {
        var url = toURL(item.link);
        return url && text(item.label) ? '<a href="' + escapeHtml(url) + '">' + escapeHtml(text(item.label)) + '</a>' : '';
    }).join('');
    if (quick) html += '<p class="mg-quick"><span>Popular:</span>' + quick + '</p>';
    return html + '</div>';
}

// ---------------------------------------------------------------- categories

function card(item, i) {
    var tag = item.url ? 'a' : 'div';
    return '<' + tag + ' class="mg-card"' + (item.url ? ' href="' + escapeHtml(item.url) + '"' : '') + '>' +
        '<span class="mg-card-icon">' + svgIcon(item.icon) + '</span>' +
        '<h3 id="mg-home-category-' + (i + 1) + '">' + escapeHtml(item.title) + '</h3>' +
        (item.description ? '<p>' + escapeHtml(item.description) + '</p>' : '') +
        (item.count ? '<span class="mg-card-count">' + item.count + (item.count === 1 ? ' page' : ' pages') + '</span>' : '') +
        '</' + tag + '>';
}

// Chapters: entries at the top level of SUMMARY ("1.3"; the first number is
// the part), with the pages nested below them
function chaptersOf(articles, homePath) {
    return articles.filter(function(article) {
        return String(article.level || '').split('.').length === 2 && article.path !== homePath;
    }).map(function(chapter) {
        var paths = [];
        articles.forEach(function(article) {
            var level = String(article.level || '');
            var inside = level === String(chapter.level) || level.indexOf(chapter.level + '.') === 0;
            if (inside && article.path && paths.indexOf(article.path) === -1) paths.push(article.path);
        });
        return { title: text(chapter.title), path: chapter.path, first: chapter.path || paths[0], count: paths.length };
    }).filter(function(chapter) { return chapter.first; });
}

function autoCategories(api, page, toURL) {
    return Promise.all(chaptersOf(articlesOf(api), page.path).map(function(chapter) {
        var info = (chapter.path && typeof api.getPageByPath === 'function' && api.getPageByPath(chapter.path)) || {};
        var description = text(info.description);
        return (description ? Promise.resolve(description) : readFile(api, chapter.path).then(firstParagraph))
            .then(function(summary) {
                return {
                    title: chapter.title,
                    description: summary,
                    icon: iconName(api, info.icon, chapter.path),
                    url: toURL(chapter.first),
                    count: chapter.count
                };
            });
    }));
}

function listedCategories(api, list, toURL) {
    return Promise.resolve(objects(list).filter(function(item) { return text(item.title); }).map(function(item) {
        return {
            title: text(item.title),
            description: text(item.description),
            icon: iconName(api, item.icon, 'category "' + text(item.title) + '"'),
            url: toURL(item.link)
        };
    }));
}

function renderCategories(api, page, toURL) {
    if (page.categories === false) return Promise.resolve('');
    var items = Array.isArray(page.categories) ?
        listedCategories(api, page.categories, toURL) : autoCategories(api, page, toURL);
    return items.then(function(list) {
        if (!list.length) return '';
        return '<h2 id="mg-home-categories">Browse by category</h2><div class="mg-cards">' + list.map(card).join('') + '</div>';
    });
}

// ---------------------------------------------------------------- recent

function displayDate(day) {
    var parts = day.split('-');
    return Number(parts[2]) + ' ' + MONTHS[Number(parts[1]) - 1] + ' ' + parts[0];
}

// "Chapter · Section" above a page
function parentTitles(articles, level) {
    var titles = [];
    articles.forEach(function(article) {
        var own = String(article.level || '');
        if (own.split('.').length > 1 && level.indexOf(own + '.') === 0) titles.push(text(article.title));
    });
    return titles.join(' · ');
}

function renderRecent(api, page, toURL, findRecent) {
    var n = page.recent == null ? DEFAULT_RECENT : Math.min(MAX_RECENT, Math.floor(Number(page.recent)));
    if (!(n > 0)) return Promise.resolve('');
    var root = typeof api.resolve === 'function' ? api.resolve('') : '.';
    return findRecent(api, root, n).then(function(list) {
        if (!list.length) return '';
        var articles = articlesOf(api);
        return '<div class="mg-home-col"><h2 id="mg-home-recent">Recently updated</h2><ul class="mg-recent">' + list.map(function(item) {
            var parents = parentTitles(articles, item.level);
            return '<li><a href="' + escapeHtml(toURL(item.path)) + '"><span class="mg-recent-text"><b>' +
                escapeHtml(item.title) + '</b>' + (parents ? '<small>' + escapeHtml(parents) + '</small>' : '') +
                '</span><time datetime="' + escapeHtml(item.date) + '">' + displayDate(item.date) + '</time></a></li>';
        }).join('') + '</ul></div>';
    }, function(err) {
        api.log.warn.ln('modern-gradient: no "Recently updated" list: ' + err.message);
        return '';
    });
}

// ---------------------------------------------------------------- featured

function renderFeatured(api, page, toURL) {
    var list = objects(page.featured).filter(function(item) { return text(item.title); });
    if (!list.length) return Promise.resolve('');
    return Promise.all(list.map(function(item, i) {
        var link = text(item.link);
        var file = /\.md(#|$)/i.test(link) && !/^[a-z][a-z0-9+.-]*:|^\/\//i.test(link) ? link.split('#')[0] : '';
        return readFile(api, file).then(function(markdown) {
            var url = toURL(link);
            var tag = url ? 'a' : 'div';
            var eyebrow = [text(item.eyebrow), markdown ? chrome.readingTime(markdown) + ' min' : '']
                .filter(Boolean).join(' · ');
            return '<' + tag + ' class="mg-feature"' + (url ? ' href="' + escapeHtml(url) + '"' : '') + '>' +
                (eyebrow ? '<span class="mg-feature-eyebrow">' +
                    svgIcon(iconName(api, item.icon || 'sparkle', 'featured "' + text(item.title) + '"')) +
                    escapeHtml(eyebrow) + '</span>' : '') +
                '<h3 id="mg-home-featured-' + (i + 1) + '">' + escapeHtml(text(item.title)) + (url ? svgIcon('arrow-right') : '') + '</h3>' +
                (text(item.text) ? '<p>' + escapeHtml(text(item.text)) + '</p>' : '') +
                '</' + tag + '>';
        });
    })).then(function(cards) {
        return '<div class="mg-home-col"><h2 id="mg-home-featured">Featured</h2><div class="mg-features">' + cards.join('') + '</div></div>';
    });
}

// ---------------------------------------------------------------- page

function plainText(html) {
    return html.replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
        .replace(/&#39;/g, '\'').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
}

// -> Promise<html>: the generated sections, then the page's own content.
// The hero has the page's only <h1>: hero.title, else the Markdown title.
// Generated headings carry ids of their own, so they never take the id of a
// heading the author wrote.
function renderHome(page, api, options) {
    var opts = options || {};
    var content = String(opts.content == null ? page.content || '' : opts.content);
    var hero = page.hero && typeof page.hero === 'object' ? page.hero : {};
    var toURL = linker(page);

    var h1 = /^\s*<h1\b[^>]*>([\s\S]*?)<\/h1>\s*/i.exec(content);
    var title = text(hero.title) || (h1 && plainText(h1[1])) || text(page.title);
    if (h1) content = content.slice(h1[0].length);

    return Promise.all([
        renderCategories(api, page, toURL),
        renderRecent(api, page, toURL, opts.recentPages || recent.recentPages),
        renderFeatured(api, page, toURL)
    ]).then(function(sections) {
        var split = sections[1] + sections[2];
        return '<div class="mg-home-lead no-glossary">' + renderHero(hero, title, toURL) +
            '<div class="mg-home-sections">' + sections[0] +
            (split ? '<div class="mg-home-split">' + split + '</div>' : '') +
            '</div></div>\n' + content;
    });
}

module.exports = { renderHome: renderHome };
