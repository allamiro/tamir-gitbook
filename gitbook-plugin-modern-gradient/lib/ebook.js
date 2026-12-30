// PDF and EPUB have neither the website's scripts nor its styles, and GitBook
// turns every inline <svg> there into a PNG with a tool the image does not
// have (svgexport), which stops the whole export. So the blocks lose their
// icons, every tab is printed under its title, and controls become text.
// assets/css/ebook.css has the few styles this markup needs.

function strong(cls, title) {
    return '<p class="' + cls + '"><strong>' + title + '</strong></p>';
}

// html: the "page" hook's content after the block transforms. Titles in it
// are escaped already. Only the theme's own markup is touched: author code
// is escaped text, and other <svg> images are the author's.
function forEbook(html) {
    return String(html)
        .replace(/<span class="mg-callout-icon">[\s\S]*?<\/span>/g, '')
        .replace(/<svg class="mg-i"[\s\S]*?<\/svg>/g, '')
        .replace(/<span class="mg-callout-title">([\s\S]*?)<\/span>/g, function(m, title) {
            return strong('mg-callout-title', title);
        })
        .replace(/<div class="mg-tablist"[^>]*>[\s\S]*?<\/div>/g, '')
        .replace(/<div class="mg-tabpanel"([^>]*)>/g, function(m, attrs) {
            var title = /\sdata-title="([^"]*)"/.exec(attrs);
            return '<div class="mg-tabpanel">' + (title ? strong('mg-tab-title', title[1]) : '');
        })
        .replace(/<div class="mg-code-head">([\s\S]*?)<\/div>/g, function(m, head) {
            var title = /<span class="mg-code-title">([\s\S]*?)<\/span>/.exec(head);
            return title ? strong('mg-code-title', title[1]) : '';
        })
        .replace(/<input type="checkbox" disabled( checked)?>/g, function(m, checked) {
            return (checked ? '\u2611' : '\u2610') + ' ';
        });
}

module.exports = { forEbook: forEbook };
