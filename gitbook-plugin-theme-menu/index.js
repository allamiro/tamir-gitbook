// Adds a list of themes to the reading settings menu (the "A" button).
//
// Opt in from book.json:
//
//   "plugins": ["theme-menu"]
//
// While you work on a book at localhost, the menu lists every stylesheet in
// the book's themes/ folder, plus "Unlock more themes". On a published site it
// stays hidden, unless you let readers choose between some of them:
//
//   "pluginsConfig": {
//     "theme-menu": { "readers": ["themes/handbook.css", "themes/dracula.css"] }
//   }
//
// "unlock": false removes "Unlock more themes" from your preview too.
var fs = require('fs');

var FOLDER = 'themes';
var UPPER = { api: 'API', github: 'GitHub' };

// themes/api-reference.css -> API Reference
function nameOf(file) {
    return file.replace(/^.*\//, '').replace(/\.css$/, '').split('-').map(function(word) {
        return UPPER[word] || word.charAt(0).toUpperCase() + word.slice(1);
    }).join(' ');
}

function toTheme(file) {
    return { id: file.replace(/^.*\//, '').replace(/\.css$/, ''), name: nameOf(file), css: file };
}

function isStylesheet(file) {
    return typeof file === 'string' && /^[\w./-]+\.css$/.test(file) && file.indexOf('..') === -1;
}

module.exports = {
    book: {
        assets: './assets',
        js: ['theme-menu.js'],
        css: ['theme-menu.css']
    },

    hooks: {
        // The menu reads this file when it is first needed
        finish: function() {
            var config = this.config.get('pluginsConfig.theme-menu', {});
            var found = [];
            try {
                found = fs.readdirSync(this.resolve(FOLDER)).map(function(name) {
                    return FOLDER + '/' + name;
                });
            } catch (err) {
                // A book without a themes/ folder still gets "Unlock more themes"
            }

            var data = {
                current: this.config.get('styles.website', ''),
                themes: found.filter(isStylesheet).map(toTheme).sort(function(a, b) { return a.name < b.name ? -1 : 1; }),
                readers: [].concat(config.readers || []).filter(isStylesheet).map(toTheme),
                unlock: config.unlock === false ? null : require('./catalog.json')
            };

            return this.output.writeFile('gitbook/gitbook-plugin-theme-menu/themes.json', JSON.stringify(data));
        }
    }
};
