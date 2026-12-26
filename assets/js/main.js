/* Enmedy Medical Systems INC. No libraries, no tracking. */
(function () {
    'use strict';

    var root = document.documentElement;
    var $ = function (s, c) { return (c || document).querySelector(s); };
    var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };

    // Browsers can block storage (private mode), so every access is guarded
    function store(kind, key, value) {
        try {
            if (value === undefined) return window[kind].getItem(key);
            window[kind].setItem(key, value);
        } catch (e) { return null; }
    }

    /* Header turns solid once the page moves */
    var head = $('.head');
    function onScroll() { head.classList.toggle('is-solid', window.scrollY > 24); }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* Links within the page glide. Only after loading: browsers also glide back to the last place when a page is reloaded,
       and on a slow connection they would roll down from the top and stop somewhere else */
    window.addEventListener('load', function () { setTimeout(function () { root.classList.add('glides'); }, 300); });

    /* Mobile menu */
    var menu = $('.menu'), nav = $('.nav'), still;
    function setMenu(open) {
        // it fades when it is used, but not when the window passes the width at which the menu button appears
        if (nav.classList.contains('is-open') !== open) {
            nav.classList.add('is-moving');
            clearTimeout(still);
            still = setTimeout(function () { nav.classList.remove('is-moving'); }, 400);
        }
        menu.setAttribute('aria-expanded', String(open));
        menu.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
        nav.classList.toggle('is-open', open);
        root.classList.toggle('nav-open', open);
        ['main', '.foot'].forEach(function (s) { $(s).inert = open; });
    }
    menu.addEventListener('click', function () { setMenu(menu.getAttribute('aria-expanded') !== 'true'); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setMenu(false); });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); menu.focus(); }
    });
    window.matchMedia('(min-width: 901px)').addEventListener('change', function (m) { if (m.matches) setMenu(false); });

    /* Content rises gently into view */
    var rise = $$('.rise');
    if ('IntersectionObserver' in window) {
        var seen = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (e.isIntersecting) { e.target.classList.add('is-in'); seen.unobserve(e.target); }
            });
        }, { rootMargin: '0px 0px -8% 0px' });
        rise.forEach(function (el) { seen.observe(el); });
    } else {
        rise.forEach(function (el) { el.classList.add('is-in'); });
    }

    /* Products: mark the area currently in view */
    var jump = $('.jump');
    if (jump && 'IntersectionObserver' in window) {
        var links = {};
        $$('a', jump).forEach(function (a) { links[a.hash.slice(1)] = a; });
        var spy = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (!e.isIntersecting) return;
                var list = $('ul', jump), a = links[e.target.id];
                Object.keys(links).forEach(function (id) {
                    var on = id === e.target.id;
                    links[id].classList.toggle('is-on', on);
                    if (on) links[id].setAttribute('aria-current', 'true'); else links[id].removeAttribute('aria-current');
                });
                list.scrollTo({ left: a ? a.offsetLeft - list.offsetLeft - 40 : 0, behavior: 'smooth' });
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        $$('.intro, .item').forEach(function (s) { spy.observe(s); });
    }

    /* Background music: starts by itself where the browser allows it, otherwise
       with the first click or key press. The visitor's choice is remembered. */
    var audio = $('#bgMusic'), btn = $('.music'), label = $('.music__label');
    if (audio && btn) {
        var wanted = store('localStorage', 'enmedy-music') !== 'off';
        var fade;
        btn.hidden = false;

        var show = function (on) {
            btn.setAttribute('aria-pressed', String(on));
            label.textContent = on ? 'Pause music' : 'Play music';
        };
        var fadeTo = function (to, done) {
            clearInterval(fade);
            fade = setInterval(function () {
                var v = audio.volume + (to > audio.volume ? .05 : -.1);
                audio.volume = Math.min(1, Math.max(0, v));
                if ((to === 1 && v >= 1) || (to === 0 && v <= 0)) { clearInterval(fade); if (done) done(); }
            }, 60);
        };
        var play = function () {
            var at = parseFloat(store('sessionStorage', 'enmedy-music-at'));
            if (at && audio.currentTime === 0) audio.currentTime = at;
            audio.volume = 0;
            return audio.play().then(function () { show(true); fadeTo(1); });
        };
        var arm = function () { ['click', 'keydown'].forEach(function (t) { document.addEventListener(t, first); }); };
        var disarm = function () { ['click', 'keydown'].forEach(function (t) { document.removeEventListener(t, first); }); };
        var first = function (e) {
            if (e.target.closest && e.target.closest('.music')) return;
            play().then(disarm, function () { });
        };

        btn.addEventListener('click', function () {
            disarm();
            var on = btn.getAttribute('aria-pressed') === 'true';
            store('localStorage', 'enmedy-music', on ? 'off' : 'on');
            if (on) { show(false); fadeTo(0, function () { audio.pause(); }); }
            else play().catch(function () { show(false); });
        });
        // Carry on from the same moment on the next page
        window.addEventListener('pagehide', function () { store('sessionStorage', 'enmedy-music-at', String(audio.currentTime)); });

        if (wanted) play().catch(arm);
    }

    /* Enquiry form */
    var form = $('#enquiry');
    if (form) {
        // Web3Forms access key. Public by design: it only delivers enquiries to the
        // inbox it was created for (https://web3forms.com)
        var ACCESS_KEY = '6fdc9a09-df0e-48db-9b8a-aefaca403f0c';
        var send = $('button[type="submit"]', form), msg = $('#form-msg');
        var subject = $('#subject'), area = $('#area'), otherField = $('#other-field'), other = $('#other');

        var asked = new URLSearchParams(location.search).get('area');
        if (asked && $$('option', area).some(function (o) { return o.value === asked; })) area.value = asked;

        var syncOther = function () {
            var on = subject.value === 'Other';
            otherField.hidden = !on;
            other.required = on;
        };
        subject.addEventListener('change', syncOther);
        syncOther();

        var check = function (el) {
            var ok = el.checkValidity() && (!el.required || el.value.trim() !== '');
            if (ok) el.removeAttribute('aria-invalid'); else el.setAttribute('aria-invalid', 'true');
            return ok;
        };
        var fields = $$('input:not([type="checkbox"]), textarea', form);
        fields.forEach(function (el) {
            el.addEventListener('input', function () { if (el.hasAttribute('aria-invalid')) check(el); });
        });

        var say = function (kind, text) {
            msg.hidden = false;
            msg.dataset.kind = kind;
            msg.textContent = text;
            msg.focus({ preventScroll: true });
            msg.scrollIntoView({ block: 'nearest' });
        };

        form.addEventListener('submit', function (e) {
            e.preventDefault();
            var bad = fields.filter(function (el) { return !check(el); });
            if (bad.length) { bad[0].focus(); return; }

            var topic = subject.value === 'Other' ? other.value.trim() : subject.value;
            send.disabled = true;
            send.textContent = 'Sending…';
            msg.hidden = true;

            fetch('https://api.web3forms.com/submit', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
                body: JSON.stringify({
                    access_key: ACCESS_KEY,
                    from_name: 'Enmedy Website',
                    subject: 'Website enquiry: ' + topic,
                    name: $('#name').value.trim(),
                    email: $('#email').value.trim(),
                    product_area: area.value ? area.options[area.selectedIndex].text : 'Not specified',
                    message: $('#message').value.trim(),
                    botcheck: $('#botcheck').checked
                })
            }).then(function (r) {
                return r.json().then(function (d) { if (!r.ok || d.success === false) throw new Error(d.message || r.status); });
            }).then(function () {
                form.reset();
                syncOther();
                say('ok', 'Thank you. Your enquiry has been sent, and we will reply within 24 hours.');
            }).catch(function (err) {
                // What the visitor typed stays in the form
                console.error('Enquiry not sent:', err);
                say('bad', 'Your enquiry could not be sent. Please try again, call +91 88591 11132 or email enmedypharmacy@gmail.com.');
            }).then(function () {
                send.disabled = false;
                send.textContent = 'Send enquiry';
            });
        });
    }
})();
