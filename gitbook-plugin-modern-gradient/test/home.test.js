'use strict';

require('should');
const home = require('../lib/home');

const ARTICLES = [
    { title: 'Introduction', level: '1.1', path: 'README.md' },
    { title: 'Start', level: '1.2', path: 'start/README.md' },
    { title: 'Install', level: '1.2.1', path: 'start/install.md' },
    { title: 'Linux', level: '1.2.1.1', path: 'start/linux.md' },
    { title: 'Guides', level: '1.3', path: 'guides.md' },
    { title: 'Reference & more', level: '2.1' },
    { title: 'CLI', level: '2.1.1', path: 'ref/cli.md' },
    { title: 'Website', level: '2.2', url: 'https://example.com' }
];

const PAGES = {
    'start/README.md': { title: 'Start', description: 'Run it <fast>', icon: 'rocket' },
    'guides.md': { title: 'Guides', icon: 'unicorn' },
    'start/install.md': { title: 'Install' }
};

const FILES = {
    'guides.md': '---\nicon: unicorn\n---\n# Guides\n\n> A quote.\n\nLearn the *important* [parts](x.md).\nStill the same paragraph.\n\nSecond.\n',
    'start/install.md': '# Install\n\n' + new Array(601).join('word ')
};

function api() {
    const warnings = [];
    return {
        warnings: warnings,
        log: { warn: { ln: (msg) => warnings.push(msg) } },
        summary: { walk: (fn) => ARTICLES.forEach(fn) },
        getPageByPath: (p) => PAGES[p],
        readFileAsString: (p) => (FILES[p] == null ? Promise.reject(new Error('missing ' + p)) : Promise.resolve(FILES[p]))
    };
}

function render(page, extra) {
    const ctx = api();
    const input = Object.assign({ path: 'README.md', title: 'Introduction', recent: 0 }, page);
    return home.renderHome(input, ctx, Object.assign({ content: '<h1 id="x">My <em>book</em></h1>\n<p>Body</p>' }, extra))
        .then((html) => ({ html: html, warnings: ctx.warnings }));
}

function count(html, needle) {
    return html.split(needle).length - 1;
}

describe('home layout', function() {
    it('auto categories: one card per top-level chapter, without the home page', function() {
        return render({}).then((r) => {
            count(r.html, 'class="mg-card"').should.equal(3);
            r.html.should.containEql('Run it &lt;fast&gt;');
            r.html.should.containEql('data-mg-icon="rocket"');
            r.html.should.containEql('<a class="mg-card" href="start/README.md">');
            // the chapter's own page and the pages nested below it
            r.html.should.containEql('3 pages');
            // no page of its own: opens its first page
            r.html.should.containEql('<a class="mg-card" href="ref/cli.md">');
            r.html.should.containEql('Reference &amp; more');
            r.html.should.not.containEql('Website');
        });
    });

    it('falls back to the first paragraph and the file icon, with a warning', function() {
        return render({}).then((r) => {
            r.html.should.containEql('Learn the important parts. Still the same paragraph.');
            r.html.should.containEql('data-mg-icon="file"');
            r.warnings.length.should.equal(1);
            r.warnings[0].should.containEql('unicorn');
        });
    });

    it('categories: false hides them; a list is used as given', function() {
        return render({ categories: false }).then((r) => {
            r.html.should.not.containEql('mg-card');
            r.html.should.not.containEql('Browse');
            return render({
                categories: [
                    { title: 'One <b>', description: 'First', icon: 'cloud', link: 'start/install.md#linux' },
                    { title: 'Out', link: 'https://example.com/a?b=1&c=2' },
                    { title: 'Bad', link: 'javascript:alert(1)' },
                    null
                ]
            });
        }).then((r) => {
            r.html.should.containEql('<a class="mg-card" href="start/install.md#linux">');
            r.html.should.containEql('One &lt;b&gt;');
            r.html.should.containEql('href="https://example.com/a?b=1&amp;c=2"');
            r.html.should.not.containEql('javascript:');
            count(r.html, 'class="mg-card"').should.equal(3);
            r.html.should.not.containEql(' pages');
        });
    });

    it('hero: title and highlight, tagline, pill only when complete, quick links', function() {
        const hero = {
            title: 'Docs for', highlight: 'you & me', tagline: 'Tag <line>', badge: 'New',
            quickLinks: [{ label: 'Install', link: 'start/install.md' }, { label: 'No link' }]
        };
        return render({ hero: hero }).then((r) => {
            r.html.should.containEql('Docs for <span class="mg-hero-hl">you &amp; me</span></h1>');
            r.html.should.containEql('Tag &lt;line&gt;');
            r.html.should.not.containEql('mg-hero-pill');
            r.html.should.containEql('<a href="start/install.md">Install</a>');
            r.html.should.not.containEql('No link');
            r.html.should.containEql('data-mg-search');
            return render({ hero: Object.assign({}, hero, { badgeText: 'Node 24', search: false }) });
        }).then((r) => {
            r.html.should.containEql('mg-hero-pill');
            r.html.should.containEql('Node 24');
            r.html.should.not.containEql('data-mg-search');
        });
    });

    it('the page keeps one h1: the hero takes over the Markdown title', function() {
        return render({}).then((r) => {
            count(r.html, '<h1').should.equal(1);
            r.html.should.containEql('My book</h1>');
            r.html.should.containEql('<p>Body</p>');
            r.html.indexOf('mg-home-lead').should.be.below(r.html.indexOf('<p>Body</p>'));
            return render({}, { content: '<p>No title</p>' });
        }).then((r) => {
            r.html.should.containEql('Introduction</h1>');
            count(r.html, '<h1').should.equal(1);
        });
    });

    it('featured cards carry the reading time of the linked page', function() {
        return render({
            featured: [{ eyebrow: 'Tutorial', title: 'Install it', text: 'Five <steps>', link: 'start/install.md', icon: 'sparkle' }]
        }).then((r) => {
            r.html.should.containEql('mg-feature');
            r.html.should.containEql('Tutorial · 3 min');
            r.html.should.containEql('Five &lt;steps&gt;');
            r.html.should.containEql('href="start/install.md"');
        });
    });

    it('recently updated pages with their chapter and date', function() {
        const recentPages = () => Promise.resolve([
            { title: 'Linux', path: 'start/linux.md', level: '1.2.1.1', date: '2026-10-05' },
            { title: 'Guides', path: 'guides.md', level: '1.3', date: '2026-09-30' }
        ]);
        return render({ recent: 5 }, { recentPages: recentPages }).then((r) => {
            r.html.should.containEql('Recently updated');
            r.html.should.containEql('<time datetime="2026-10-05">5 Oct 2026</time>');
            r.html.should.containEql('Start · Install');
            return render({ recent: 5 }, { recentPages: () => Promise.resolve([]) });
        }).then((r) => {
            r.html.should.not.containEql('Recently updated');
            return render({ recent: 0 }, { recentPages: () => { throw new Error('not asked for'); } });
        }).then((r) => {
            r.html.should.not.containEql('Recently updated');
        });
    });

    it('survives nonsense front matter', function() {
        return render({ hero: 'x', categories: 'yes', featured: 'x', recent: 'many' }).then((r) => {
            r.html.should.containEql('My book</h1>');
        });
    });
});
