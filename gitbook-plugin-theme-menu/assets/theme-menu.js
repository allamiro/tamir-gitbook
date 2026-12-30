require(['gitbook', 'jquery'], function(gitbook, $) {
    var KEY = 'theme-menu';
    var HERE = 'gitbook/gitbook-plugin-theme-menu/';
    var local = /^(localhost|127\.0\.0\.1|\[::1\]|0\.0\.0\.0)$/.test(location.hostname);

    var data = null;
    var extra = [];      // themes that another plugin adds, such as unlocked ones
    var original = null; // the <link> of the theme set in book.json
    var preview = null;  // our own <link>, for the theme picked in the menu
    var picked = null;
    var shown = { link: null, id: null }; // the preview that is on the page now

    function url(path) {
        return new URL(gitbook.state.basePath + '/' + path, location.href).href;
    }

    function themes() {
        return (local ? data.themes : data.readers).concat(extra);
    }

    function find(id) {
        return themes().filter(function(theme) { return theme.id === id; })[0];
    }

    function currentId() {
        if (picked) return picked;
        var active = extra.filter(function(theme) { return theme.active; })[0];
        return active ? active.id : data.current.replace(/^.*\//, '').replace(/\.css$/, '');
    }

    // Swap the stylesheet. The page itself does not change.
    function use(id, keep) {
        var theme = find(id);
        if (!theme) return;

        if (!original && data.current) {
            original = $('link[rel="stylesheet"]').filter(function() {
                return this.href.split('?')[0] === url(data.current);
            })[0];
        }

        var link = document.createElement('link');
        link.rel = 'stylesheet';
        link.href = url(theme.css);
        link.className = 'theme-menu-preview';
        // Take the old theme away only when the new one is ready, so nothing flashes
        link.onload = function() {
            if (preview !== link) return link.remove(); // another theme was picked meanwhile
            $('.theme-menu-preview').not(link).remove();
            if (original) original.disabled = true;
            extra.forEach(function(other) { if (other.off) other.off(); });
            if (theme.on) theme.on();
            shown = { link: link, id: id };
        };
        // Without the new theme, the one on the page stays
        link.onerror = function() {
            link.remove();
            if (preview !== link) return;
            preview = shown.link;
            picked = shown.id;
            gitbook.storage.set(KEY, picked);
            draw();
        };
        preview = link;
        document.head.appendChild(link);

        picked = id;
        if (keep !== false) gitbook.storage.set(KEY, id);
        draw();
    }

    function button(text, className, onClick) {
        return $('<button>', { type: 'button', text: text, 'class': className }).on('click', function(e) {
            e.stopPropagation(); // GitBook would close the menu
            onClick.call(this, e);
        });
    }

    function copy(text, $button) {
        function done(message) {
            $button.text(message);
        }
        if (!navigator.clipboard) return done(text);
        navigator.clipboard.writeText(text).then(function() {
            done('Copied. Paste it into book.json');
        }, function() {
            done(text);
        });
    }

    function draw() {
        if (!data) return;
        var list = themes();
        var shop = local && data.unlock;
        var $menu = $('.book-header .font-settings .dropdown-menu');
        $menu.find('.theme-menu').remove();
        if (!$menu.length || (list.length < 2 && !shop)) return;

        var now = currentId();
        var $group = $('<div>', { 'class': 'theme-menu', role: 'group', 'aria-label': 'Themes' });

        list.forEach(function(theme) {
            button(theme.name, '', function() { use(theme.id); focusOn(theme.name); })
                .attr('aria-pressed', String(theme.id === now))
                .appendTo($group);
        });

        if (local && picked) {
            var theme = find(picked);
            if (theme && theme.id !== data.current.replace(/^.*\//, '').replace(/\.css$/, '')) {
                button('Keep ' + theme.name, 'theme-menu-keep', function() {
                    copy(theme.keep || '"styles": { "website": "' + theme.css + '" }', $(this));
                }).appendTo($group);
            }
        }

        if (shop) button('Unlock more themes', 'theme-menu-unlock', openShop).appendTo($group);
        $menu.append($group);
    }

    // Drawing the list again would drop the keyboard focus
    function focusOn(name) {
        $('.theme-menu button').filter(function() { return $(this).text() === name; }).trigger('focus');
    }

    /* ---- Unlock more themes ---- */

    var STYLE = [
        ':host { all: initial; }',
        'dialog { box-sizing: border-box; width: min(920px, calc(100vw - 24px)); max-height: calc(100dvh - 24px); margin: auto; padding: 0; border: 0; border-radius: 14px; background: #fff; color: #17181c; font: 16px/1.5 system-ui, sans-serif; overflow: auto; }',
        'dialog::backdrop { background: rgb(10 11 14 / 0.6); }',
        'header { display: flex; align-items: start; justify-content: space-between; gap: 16px; padding: 28px 28px 20px; }',
        'h2 { margin: 0; font-size: 26px; line-height: 1.2; letter-spacing: -0.015em; }',
        'p { margin: 6px 0 0; color: #55585f; }',
        'ul { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 340px), 1fr)); gap: 28px 24px; margin: 0; padding: 4px 28px 28px; list-style: none; }',
        'img { display: block; width: 100%; height: auto; aspect-ratio: 16 / 10; border: 1px solid #d9dbe0; border-radius: 8px; background: #f1f2f4; object-fit: cover; object-position: top; }',
        '.row { display: flex; align-items: center; justify-content: space-between; gap: 16px; margin-top: 12px; }',
        'h3 { margin: 0; font-size: 17px; line-height: 1.3; }',
        '.row p { margin: 2px 0 0; font-size: 14px; }',
        '.buy, .close { box-sizing: border-box; min-height: 44px; border-radius: 8px; font: inherit; font-weight: 600; cursor: pointer; }',
        '.buy { display: inline-flex; flex: none; align-items: center; padding: 0 16px; background: #17181c; color: #fff; text-decoration: none; white-space: nowrap; }',
        '.close { padding: 0 14px; border: 1px solid #8a8d95; background: #fff; color: inherit; }',
        '.state { flex: none; color: #55585f; font-size: 14px; font-weight: 600; }',
        'footer { padding: 16px 28px 24px; border-top: 1px solid #e3e4e8; font-size: 14px; color: #55585f; }',
        'footer a { color: #17181c; }',
        ':focus-visible { outline: 3px solid #2458e6; outline-offset: 2px; }',
        '@media (hover: hover) { .buy:hover { background: #33353c; } .close:hover { background: #f1f2f4; } }',
        '@media (max-width: 480px) { header { padding: 20px 16px 16px; } ul { padding: 4px 16px 20px; } footer { padding: 16px; } h2 { font-size: 22px; } }'
    ].join('\n');

    function el(tag, attributes, children) {
        var node = document.createElement(tag);
        Object.keys(attributes || {}).forEach(function(name) { node.setAttribute(name, attributes[name]); });
        [].concat(children || []).forEach(function(child) {
            node.appendChild(typeof child === 'string' ? document.createTextNode(child) : child);
        });
        return node;
    }

    function isWeb(link) {
        return /^https:\/\//.test(link || '');
    }

    function openShop() {
        var shop = data.unlock;
        var host = el('div');
        var root = host.attachShadow({ mode: 'open' });
        var selling = shop.themes.some(function(theme) { return isWeb(theme.link); });

        var cards = shop.themes.map(function(theme) {
            var owned = extra.some(function(mine) { return mine.id === theme.id; });
            var action = owned ? el('span', { 'class': 'state' }, 'Yours') :
                isWeb(theme.link) ? el('a', { 'class': 'buy', href: theme.link, target: '_blank', rel: 'noopener', 'aria-label': 'Unlock ' + theme.name + ' for ' + shop.price }, 'Unlock for ' + shop.price) :
                    el('span', { 'class': 'state' }, 'Coming soon');
            return el('li', {}, [
                el('img', { src: url(HERE + 'gallery/' + theme.id + '.webp'), alt: theme.name + ' theme on a sample page', width: 960, height: 600, loading: 'lazy' }),
                el('div', { 'class': 'row' }, [
                    el('div', {}, [el('h3', {}, theme.name), el('p', {}, theme['for'])]),
                    action
                ])
            ]);
        });

        var close = el('button', { type: 'button', 'class': 'close' }, 'Close');
        var dialog = el('dialog', { 'aria-labelledby': 'title' }, [
            el('header', {}, [
                el('div', {}, [
                    el('h2', { id: 'title' }, 'More themes for your book'),
                    el('p', {}, selling ? 'Pay once for each theme. Your pages stay as they are.' : 'These themes are not on sale yet.')
                ]),
                close
            ]),
            el('ul', {}, cards)
        ]);
        if (isWeb(shop.recover) || /^mailto:/.test(shop.recover)) {
            dialog.appendChild(el('footer', {}, ['Bought one before? ', el('a', { href: shop.recover, target: '_blank', rel: 'noopener' }, 'Get it again with your email')]));
        }

        root.appendChild(el('style', {}, STYLE));
        root.appendChild(dialog);
        document.body.appendChild(host);

        // GitBook turns pages with the arrow keys. Not while this is open.
        ['keydown', 'keypress', 'keyup'].forEach(function(type) {
            host.addEventListener(type, function(e) { e.stopPropagation(); });
        });
        close.addEventListener('click', function() { dialog.close(); });
        dialog.addEventListener('click', function(e) { if (e.target === dialog) dialog.close(); });
        dialog.addEventListener('close', function() {
            host.remove();
            $('.theme-menu-unlock').trigger('focus');
        });
        dialog.showModal();
    }

    /* ---- Start ---- */

    // Other plugins add themes here: { id, name, css, active, keep, on, off }
    gitbook.themeMenu = {
        add: function(list) {
            extra = extra.concat(list);
            if (data) restore();
        },
        openShop: function() { if (data && data.unlock) openShop(); },
        use: function(id) { if (data) use(id); }
    };

    function restore() {
        var saved = gitbook.storage.get(KEY, null);
        if (saved && saved !== currentId() && find(saved)) use(saved, false);
        else draw();
    }

    gitbook.events.bind('start', function() {
        $.getJSON(url(HERE + 'themes.json')).done(function(result) {
            data = result;
            restore();
        });
    });

    // GitBook rebuilds its toolbar on every page
    gitbook.events.bind('page.change', draw);
});
