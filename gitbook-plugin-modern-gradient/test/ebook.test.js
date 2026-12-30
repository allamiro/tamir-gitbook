'use strict';

require('should');
var plugin = require('../index.js');
var forEbook = require('../lib/ebook').forEbook;

function page(content) {
    var ctx = { output: { name: 'ebook' }, config: { get: function(key, def) { return def; } } };
    return plugin.hooks.page.call(ctx, { path: 'a.md', content: content }).content;
}

describe('e-book output', function() {
    it('prints every tab under its title', function() {
        var html = forEbook('<div class="mg-tabs" data-sync="A|B"><div class="mg-tablist" role="tablist">' +
            '<button type="button" class="mg-tab"><svg class="mg-i"><path/></svg>A</button></div>' +
            '<div class="mg-tabpanel" role="tabpanel" data-panel="a" data-title="A"><p>one</p></div>' +
            '<div class="mg-tabpanel" role="tabpanel" data-panel="b" data-title="B &amp; C" hidden><p>two</p></div></div>');
        html.should.equal('<div class="mg-tabs" data-sync="A|B">' +
            '<div class="mg-tabpanel"><p class="mg-tab-title"><strong>A</strong></p><p>one</p></div>' +
            '<div class="mg-tabpanel"><p class="mg-tab-title"><strong>B &amp; C</strong></p><p>two</p></div></div>');
    });

    it('has callouts without icons, which GitBook would convert with svgexport', function() {
        var html = page('<blockquote>\n<p>[!WARNING]\nCareful</p>\n</blockquote>');
        html.should.containEql('mg-callout-warning');
        html.should.containEql('<strong>Warning</strong>');
        html.should.containEql('Careful');
        html.should.not.containEql('<svg');
    });

    it('keeps an image the author drew', function() {
        forEbook('<svg viewBox="0 0 1 1"><path/></svg>').should.equal('<svg viewBox="0 0 1 1"><path/></svg>');
    });

    it('writes checkboxes as characters', function() {
        var html = page('<ul>\n<li>[ ] Do</li>\n<li>[x] Done</li>\n</ul>');
        html.should.containEql('\u2610 <span>Do</span>');
        html.should.containEql('\u2611 <span>Done</span>');
        html.should.not.containEql('<input');
    });

    it('drops the code header but keeps its title', function() {
        page('<pre><code class="lang-js">x</code></pre>').should.not.containEql('mg-code-head');
        forEbook('<div class="mg-code-head"><span class="mg-lang">JSON</span><span class="mg-code-title">' +
            '<svg class="mg-i"></svg>book.json</span></div>')
            .should.equal('<p class="mg-code-title"><strong>book.json</strong></p>');
    });
});
