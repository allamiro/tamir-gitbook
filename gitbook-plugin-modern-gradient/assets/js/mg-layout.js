/* Modern Gradient layout: collapsible chapters, the resizable sidebar, the
 * navigation drawer on narrow screens and focus mode.
 *
 * theme-default replaces the whole .book element on in-app navigation, so
 * state that must survive it lives on <html> (classes mg-drawer-open and
 * mg-focus-mode, the --tg-sidebar-w variable) and in MG.store. Listeners are
 * delegated and registered once; per-page set-up runs through MG.onPage.
 */
(function(window, document) {
    'use strict';

    if (!window.MG || window.MG.layout) return;

    var MG = window.MG;
    var html = document.documentElement;

    // Same breakpoint as components.css
    var narrow = window.matchMedia ? window.matchMedia('(max-width: 919px)') : { matches: false };

    function byId(id) {
        return document.getElementById(id);
    }

    function closest(e, selector) {
        return e.target && e.target.closest ? e.target.closest(selector) : null;
    }

    function pluginConfig() {
        var state = window.gitbook && window.gitbook.state;
        return (state && state.config && state.config.pluginsConfig &&
            state.config.pluginsConfig['modern-gradient']) || {};
    }

    // ------------------------------------------------------------ chapters
    // Collapsed chapters are remembered by level ("1.4"): paths in the
    // sidebar are relative to the page, so they differ from page to page.

    function collapsedLevels() {
        try {
            var list = JSON.parse(MG.store.get('collapsed', '[]'));
            return Array.isArray(list) ? list : [];
        } catch (e) {
            return [];
        }
    }

    function rememberCollapsed(level, collapsed) {
        var list = collapsedLevels().filter(function(item) { return item !== level; });
        if (collapsed) list.push(level);
        MG.store.set('collapsed', JSON.stringify(list));
    }

    function setExpanded(btn, expanded) {
        var list = byId(btn.getAttribute('aria-controls'));
        btn.setAttribute('aria-expanded', expanded ? 'true' : 'false');
        if (list) list.hidden = !expanded;
    }

    function childList(li) {
        for (var i = 0; i < li.children.length; i++) {
            if (li.children[i].tagName === 'UL') return li.children[i];
        }
        return null;
    }

    function initChapters(root) {
        var active = root.querySelectorAll('.book-summary li.chapter.active > a');
        for (var a = 0; a < active.length; a++) active[a].setAttribute('aria-current', 'page');

        // expandable-chapters does the same job; index.js warns at build time
        if (pluginConfig().expandableChapters) return;

        var collapsed = collapsedLevels();
        var chapters = root.querySelectorAll('.book-summary li.chapter');
        for (var i = 0; i < chapters.length; i++) {
            var li = chapters[i];
            var list = childList(li);
            if (!list || !list.children.length) continue;
            var level = li.getAttribute('data-level') || String(i);
            var title = li.firstElementChild ? li.firstElementChild.textContent.replace(/\s+/g, ' ').trim() : '';

            list.id = 'mg-chapter-' + level.replace(/[^\w-]+/g, '-');
            var btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'mg-tree-btn';
            btn.setAttribute('aria-label', 'Pages in ' + title);
            btn.setAttribute('aria-controls', list.id);
            btn.setAttribute('data-mg-level', level);
            btn.innerHTML = MG.icon('chevron');
            li.insertBefore(btn, list);
            li.classList.add('mg-has-children');
            // The way to the current page is always open
            setExpanded(btn, !!list.querySelector('li.active') || collapsed.indexOf(level) === -1);
        }
    }

    document.addEventListener('click', function(e) {
        var btn = closest(e, '.mg-tree-btn');
        if (!btn) {
            // A chapter without a page of its own: its title is the toggle too
            var label = closest(e, '.book-summary li.mg-has-children > span');
            btn = label && label.parentNode.querySelector('.mg-tree-btn');
        }
        if (!btn) return;
        var expanded = btn.getAttribute('aria-expanded') !== 'true';
        setExpanded(btn, expanded);
        rememberCollapsed(btn.getAttribute('data-mg-level'), !expanded);
    });

    // ------------------------------------------------------------ width

    var MIN = 220;
    var MAX = 420;
    var STEP = 16;

    function sidebarWidth() {
        return parseInt(window.getComputedStyle(html).getPropertyValue('--tg-sidebar-w'), 10) || 272;
    }

    function syncHandle() {
        var el = document.querySelector('.mg-resize');
        if (el) el.setAttribute('aria-valuenow', String(sidebarWidth()));
    }

    function setWidth(px, persist) {
        var width = Math.max(MIN, Math.min(MAX, Math.round(px)));
        html.style.setProperty('--tg-sidebar-w', width + 'px');
        if (persist) MG.store.set('sidebar-w', width);
        syncHandle();
    }

    function resetWidth() {
        html.style.removeProperty('--tg-sidebar-w');
        MG.store.set('sidebar-w', '');
        syncHandle();
    }

    // The window-splitter pattern: a focusable separator with a value
    function addHandle(root) {
        if (root.querySelector('.mg-resize') || !root.querySelector('.book-summary')) return;
        var el = document.createElement('div');
        el.className = 'mg-resize';
        el.tabIndex = 0;
        el.title = 'Drag or use the arrow keys to resize. Double-click to reset.';
        el.setAttribute('role', 'separator');
        el.setAttribute('aria-orientation', 'vertical');
        el.setAttribute('aria-label', 'Resize sidebar');
        el.setAttribute('aria-controls', 'mg-sidebar');
        el.setAttribute('aria-valuemin', String(MIN));
        el.setAttribute('aria-valuemax', String(MAX));

        el.addEventListener('pointerdown', function(e) {
            if (e.button !== 0) return;
            e.preventDefault();
            el.focus();
            el.setPointerCapture(e.pointerId);
            html.classList.add('mg-resizing');
        });
        el.addEventListener('pointermove', function(e) {
            if (html.classList.contains('mg-resizing')) setWidth(e.clientX - root.getBoundingClientRect().left, false);
        });
        var stop = function() {
            if (!html.classList.contains('mg-resizing')) return;
            html.classList.remove('mg-resizing');
            // A plain click changes nothing and must not pin the default width
            if (html.style.getPropertyValue('--tg-sidebar-w')) MG.store.set('sidebar-w', sidebarWidth());
        };
        el.addEventListener('pointerup', stop);
        el.addEventListener('pointercancel', stop);
        el.addEventListener('lostpointercapture', stop);
        el.addEventListener('dblclick', resetWidth);

        root.insertBefore(el, root.querySelector('.book-body'));
        syncHandle();
    }

    // Capture phase on window: theme-default turns the page on Left/Right
    window.addEventListener('keydown', function(e) {
        if (e.altKey || e.ctrlKey || e.metaKey || !closest(e, '.mg-resize')) return;
        var width;
        if (e.key === 'ArrowLeft') width = sidebarWidth() - STEP;
        else if (e.key === 'ArrowRight') width = sidebarWidth() + STEP;
        else if (e.key === 'Home') width = MIN;
        else if (e.key === 'End') width = MAX;
        else return;
        e.preventDefault();
        e.stopPropagation();
        setWidth(width, true);
    }, true);

    // ------------------------------------------------------------ drawer

    var scrim = null;

    function drawerOpen() {
        return html.classList.contains('mg-drawer-open');
    }

    function setBehind(inert) {
        var body = document.querySelector('.book-body');
        if (body) body.inert = inert;
    }

    function openDrawer() {
        var summary = byId('mg-sidebar');
        if (!summary || drawerOpen()) return;
        html.classList.add('mg-drawer-open');
        summary.setAttribute('role', 'dialog');
        summary.setAttribute('aria-modal', 'true');
        summary.setAttribute('aria-label', 'Navigation');
        var menu = byId('mg-menu');
        if (menu) menu.setAttribute('aria-expanded', 'true');
        // Not the search field: that would raise the on-screen keyboard
        var first = summary.querySelector('li.active > a') || summary.querySelector('.mg-drawer-close');
        if (first) first.focus();
        setBehind(true);
    }

    function closeDrawer(returnFocus) {
        if (!drawerOpen()) return;
        html.classList.remove('mg-drawer-open');
        setBehind(false);
        var summary = byId('mg-sidebar');
        if (summary) {
            summary.removeAttribute('role');
            summary.removeAttribute('aria-modal');
            summary.removeAttribute('aria-label');
        }
        var menu = byId('mg-menu');
        if (!menu) return;
        menu.setAttribute('aria-expanded', 'false');
        if (returnFocus) menu.focus();
    }

    function addDrawerParts(root) {
        if (!scrim) {
            scrim = document.createElement('div');
            scrim.className = 'mg-scrim';
            scrim.addEventListener('click', function() { closeDrawer(true); });
            document.body.appendChild(scrim);
        }
        var summary = root.querySelector('.book-summary');
        if (!summary || summary.querySelector('.mg-drawer-close')) return;
        var btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'mg-icon-btn mg-drawer-close';
        btn.setAttribute('aria-label', 'Close navigation');
        btn.innerHTML = MG.icon('close');
        summary.insertBefore(btn, summary.firstChild);
    }

    document.addEventListener('click', function(e) {
        if (closest(e, '#mg-menu')) openDrawer();
        else if (closest(e, '.mg-drawer-close')) closeDrawer(true);
    });

    // Capture phase: theme-default stops the click on its own page links. A
    // link to this page's own headings never loads a page, so close here too.
    document.addEventListener('click', function(e) {
        if (drawerOpen() && closest(e, '.book-summary li a')) closeDrawer(false);
    }, true);

    // Results of the sidebar search show in the page, behind the drawer
    document.addEventListener('keydown', function(e) {
        if (e.key === 'Enter' && drawerOpen() && closest(e, '#book-search-input')) closeDrawer(true);
    });

    var onWidth = function() { if (!narrow.matches) closeDrawer(false); };
    if (narrow.addEventListener) narrow.addEventListener('change', onWidth);
    else if (narrow.addListener) narrow.addListener(onWidth);

    // ------------------------------------------------------------ focus mode

    function focusMode() {
        return html.classList.contains('mg-focus-mode');
    }

    function syncFocusButton() {
        var btn = byId('mg-focus');
        if (btn) btn.setAttribute('aria-pressed', focusMode() ? 'true' : 'false');
    }

    function setFocusMode(on) {
        if (on === focusMode()) return;
        html.classList.toggle('mg-focus-mode', on);
        syncFocusButton();
        // The control that started it may just have been hidden (TOC action)
        var btn = byId('mg-focus');
        if (btn) btn.focus();
        if (on) MG.toast('Focus mode is on. Press Esc to leave.');
    }

    document.addEventListener('click', function(e) {
        if (closest(e, '#mg-focus')) setFocusMode(!focusMode());
    });

    // Capture phase, so an open search dialog is still open here and keeps
    // its own Esc
    window.addEventListener('keydown', function(e) {
        if (e.key !== 'Escape' || html.classList.contains('mg-search-open')) return;
        if (drawerOpen()) closeDrawer(true);
        else if (focusMode()) setFocusMode(false);
    }, true);

    // ------------------------------------------------------------ font settings
    // theme-default puts a reader's saved font settings on .book as classes.
    // Their button is hidden here, so a choice made under another theme on
    // the same site would stick with no way back.

    function dropFontSettings() {
        var book = document.querySelector('.book');
        if (book) book.className = book.className.replace(/(^|\s)(color-theme|font-size|font-family)-\S+/g, '');
    }

    // ------------------------------------------------------------ set-up

    MG.layout = { setFocusMode: setFocusMode, openDrawer: openDrawer, closeDrawer: closeDrawer };

    var saved = parseInt(MG.store.get('sidebar-w', ''), 10);
    if (saved) setWidth(saved, false);

    if (window.gitbook && window.gitbook.events) {
        // After every plugin's own "start" handler has run
        window.gitbook.events.on('start', function() { window.setTimeout(dropFontSettings, 0); });
    }

    MG.onPage(function(root) {
        closeDrawer(false);
        addDrawerParts(root);
        addHandle(root);
        initChapters(root);
        syncFocusButton();
        dropFontSettings();
    });
})(window, document);
