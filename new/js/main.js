/* Enmedy, single-scroll version: the scenes that follow the scroll position.
   Header, menu, music and enquiry form come from ../assets/js/main.js */
(function () {
    'use strict';

    var root = document.documentElement;
    var $ = function (s, c) { return (c || document).querySelector(s); };
    var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
    var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
    /* how far p has come between a and b, from 0 to 1 */
    var part = function (p, a, b) { return clamp((p - a) / (b - a), 0, 1); };
    var ease = function (t) { return t * t * (3 - 2 * t); };
    var live = root.classList.contains('live');

    /* ---------------------------------------------------------------- scroll
       Every scene knows where it starts and how long it lasts. Its position
       follows the page with a short delay, which makes a mouse wheel feel soft. */
    var scenes = [], running = false, last = 0, seenWidth = 0;

    function add(s) { s.now = null; scenes.push(s); }

    function measure() {
        seenWidth = window.innerWidth;
        scenes.forEach(function (s) { if (s.size) s.size(); });
        scenes.forEach(function (s) {
            s.top = s.el.getBoundingClientRect().top + window.scrollY;
            s.height = s.el.offsetHeight;
            s.span = Math.max(s.height - (s.stage ? s.stage.offsetHeight : 0), 1);
            s.now = s.drawn = null;
        });
        wake();
    }

    function frame(time) {
        var dt = Math.min(time - last, 60), y = window.scrollY, vh = window.innerHeight, busy = false;
        last = time;
        scenes.forEach(function (s) {
            var goal = clamp(s.goal ? s.goal(y, vh, s) : (y - s.top) / s.span, 0, 1);
            // jump instead of gliding when the scene is far away
            var near = y + vh * 2 > s.top && y < s.top + s.height + vh;
            if (s.now === null || !near || !s.lag) s.now = goal;
            else s.now += (goal - s.now) * (1 - Math.exp(-dt / s.lag));
            if (Math.abs(goal - s.now) < .0003) s.now = goal; else busy = true;
            if (s.now !== s.drawn || s.dirty) { s.dirty = false; s.drawn = s.now; s.draw(s.now, time); }
            if (near && s.alive && s.alive()) { busy = s.dirty = true; }
        });
        if (busy) requestAnimationFrame(frame); else running = false;
    }

    function wake() {
        if (running) return;
        running = true;
        last = performance.now();
        requestAnimationFrame(frame);
    }

    /* ------------------------------------------------------------------ film
       A rendered camera flight, one picture per step, painted on a canvas.
       At the end a laser writes the logo along a recorded path. */
    var FILM = {
        wide: { frames: 111, ratio: 16 / 9, mark: [.23984, .14028, .46016, .37986], heart: [.458, .33] },
        tall: { frames: 83, ratio: 3 / 5, mark: [.2, .3, .53981, .3], heart: [.46, .43] }
    };
    var FLIGHT = .60, WRITTEN = .90;                    // share of the scene for flight and engraving

    function film() {
        var el = $('.film'), canvas = $('.film__canvas'), g = canvas.getContext('2d', { alpha: false });
        var still = $('.film__still img'), open = $('.film__open'), mark = $('.film__mark');
        var upright = window.matchMedia('(orientation: portrait)');
        var mask = document.createElement('canvas'), m = mask.getContext('2d');
        var set = null, name, dpr = 1, writing = 0, light = 0;

        var scene = { el: el, stage: $('.film__stage'), lag: 110, draw: draw, size: size, alive: function () { return writing > 0 && writing < 1; } };
        add(scene);

        /* loading: a rough version of the flight first, then the steps in between */
        function load() {
            var spec = FILM[name], dir = 'images/film/' + name, mine;
            set = mine = { spec: spec, files: [], maps: [], failed: 0, start: null, end: null, mark: null, pen: null };
            var picture = function (key, file) {
                var i = new Image();
                i.onload = function () {
                    (i.decode ? i.decode() : Promise.resolve()).catch(function () { }).then(function () { mine[key] = i; refresh(mine); });
                };
                i.src = dir + '-' + file + '.webp';
            };
            picture('end', 'end');
            picture('mark', 'mark');
            fetch('images/film/engraving.json').then(function (r) { return r.json(); }).then(function (d) { mine.pen = pen(d[name]); refresh(mine); }).catch(function () { });

            var order = [], step = 16, i;
            for (; step >= 1; step /= 2) for (i = 0; i < spec.frames; i += step) if (order.indexOf(i) < 0) order.push(i);
            var next = function () {
                if (mine !== set || !order.length || mine.failed > 2) return;
                var n = order.shift();
                fetch(dir + '/' + ('00' + n).slice(-3) + '.avif').then(function (r) {
                    if (!r.ok) throw new Error(r.status);
                    return r.arrayBuffer();
                }).then(function (b) { mine.files[n] = new Blob([b], { type: 'image/avif' }); keep(mine); }).catch(function () { }).then(next);
            };
            for (i = 0; i < 6; i++) next();
        }

        /* only the pictures around the current step stay unpacked in memory */
        function keep(s) {
            var at = Math.round(part(scene.now || 0, 0, FLIGHT) * (s.spec.frames - 1));
            s.files.forEach(function (file, i) {
                var far = Math.abs(i - at), needed = far <= 14 || i % 16 === 0;
                if (needed && !s.maps[i]) {
                    s.maps[i] = 'busy';
                    createImageBitmap(file).then(function (b) {
                        if (s !== set) { b.close(); return; }
                        s.maps[i] = b;
                        refresh(s);
                    }, function () { s.maps[i] = 'broken'; s.failed++; refresh(s); });
                } else if (!needed && far > 20 && s.maps[i] && s.maps[i].close) {
                    s.maps[i].close();
                    s.maps[i] = null;
                }
            });
        }
        function ready(s, i) { return s.maps[i] && s.maps[i].close ? s.maps[i] : null; }
        function closest(s, i) {
            for (var d = 0; d < s.spec.frames; d++) {
                if (ready(s, i - d)) return ready(s, i - d);
                if (ready(s, i + d)) return ready(s, i + d);
            }
            return null;
        }
        function refresh(s) { if (s === set) { scene.dirty = true; wake(); } }

        /* the writing path as one list with running length; the arcs are drawn faster than the letters */
        function pen(strokes) {
            var list = [], sum = 0;
            strokes.forEach(function (s, k) {
                s.forEach(function (p, i) {
                    if (i) sum += Math.hypot(p[0] - s[i - 1][0], (p[1] - s[i - 1][1]) / set.spec.ratio) * (k > 2 ? .5 : 1);
                    list.push({ x: p[0], y: p[1], r: p[2], at: sum, first: !i });
                });
            });
            list.total = sum;
            return list;
        }

        function size() {
            var w = canvas.clientWidth, h = canvas.clientHeight, want = upright.matches ? 'tall' : 'wide';
            dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (w * h)));
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            if (want !== name) { name = want; load(); }
            scene.dirty = true;
        }

        function draw(p, time) {
            var out = part(p, .02, .17), show = ease(part(p, FLIGHT + .07, FLIGHT + .17));
            el.style.setProperty('--open', (1 - ease(out)).toFixed(3));
            el.style.setProperty('--shade', (1 - ease(part(p, .06, .3)) * .9).toFixed(3));
            el.style.setProperty('--mark', show.toFixed(3));
            open.classList.toggle('is-away', out === 1);
            mark.classList.toggle('is-away', show === 0);
            paint(part(p, 0, FLIGHT), part(p, FLIGHT + .02, WRITTEN), time);
        }

        function paint(t, w, time) {
            var s = set, W = canvas.width, H = canvas.height, spec = s.spec;
            var pos = t * (spec.frames - 1), step = Math.round(pos), pic = null, over = null, a = 0;
            keep(s);
            if (still.complete && still.naturalWidth) s.start = still;
            if (step === 0) pic = s.start;
            else if (step >= spec.frames - 1 && s.end) pic = s.end;
            else if (s.failed > 2 && s.start && s.end) { pic = s.start; over = s.end; a = ease(part(t, .3, .9)); }   // older browser without AVIF: one long dissolve
            else {
                pic = closest(s, step) || s.start;
                // sharp stills take over softly at both ends of the flight
                if (pos < 2 && s.start) { over = s.start; a = 1 - pos / 2; }
                if (pos > spec.frames - 4 && s.end) { over = s.end; a = ease((pos - spec.frames + 4) / 3); }
            }
            if (!pic) return;
            root.classList.add('is-playing');

            // fill the stage; during the engraving the camera keeps moving in by a few per cent
            var zoom = 1 + ease(w) * .05, hx = spec.heart[0], hy = spec.heart[1];
            var h = Math.max(H, W / spec.ratio), b = h * spec.ratio;
            var X = (W - b) / 2 - b * (zoom - 1) * hx, Y = (H - h) / 2 - h * (zoom - 1) * hy;
            // on low screens the picture slides down a little, so that the logo stays clear of the header
            var low = Math.max(0, 84 * dpr - Y - spec.mark[1] * h * zoom) * ease(t);
            Y += low;
            b *= zoom; h *= zoom;
            if (Y > 0) { g.fillStyle = '#050a17'; g.fillRect(0, 0, W, Y + 1); }
            g.globalAlpha = 1;
            g.drawImage(pic, X, Y, b, h);
            if (over) { g.globalAlpha = a; g.drawImage(over, X, Y, b, h); g.globalAlpha = 1; }

            writing = w;
            if (w > 0 && s.mark) {
                if (w >= 1 || !s.pen) g.drawImage(s.mark, X + spec.mark[0] * b, Y + spec.mark[1] * h, spec.mark[2] * b, spec.mark[3] * h);
                else engrave(s, w, X, Y, b, h, time);
            }
        }

        function engrave(s, w, X, Y, b, h, time) {
            var c = s.spec.mark, list = s.pen, to = w * list.total, i, p, q, k, tip = list[0];
            var k0 = s.mark.naturalWidth / c[2];                     // stencil pixels per picture width
            if (mask.width !== s.mark.naturalWidth) { mask.width = s.mark.naturalWidth; mask.height = s.mark.naturalHeight; }
            var hh = mask.height / c[3];
            m.globalCompositeOperation = 'source-over';
            m.clearRect(0, 0, mask.width, mask.height);
            m.lineCap = 'round';

            // 1. everything the laser has passed becomes the engraved picture
            for (i = 1; i < list.length; i++) {
                q = list[i - 1]; p = list[i];
                if (q.at >= to) break;
                if (p.first) { tip = p; continue; }
                k = Math.min(1, (to - q.at) / (p.at - q.at || 1));
                tip = { x: q.x + (p.x - q.x) * k, y: q.y + (p.y - q.y) * k };
                m.lineWidth = (Math.max(p.r, q.r) * 2 + .0036) * k0;
                m.beginPath();
                m.moveTo((q.x - c[0]) * k0, (q.y - c[1]) * hh);
                m.lineTo((tip.x - c[0]) * k0, (tip.y - c[1]) * hh);
                m.stroke();
            }
            m.globalCompositeOperation = 'source-in';
            m.drawImage(s.mark, 0, 0);
            g.drawImage(mask, X + c[0] * b, Y + c[1] * h, c[2] * b, c[3] * h);

            // 2. the metal behind the laser is still glowing: painted on the spare canvas, then added as light
            var warm = list.total * .1, x = X + tip.x * b, y = Y + tip.y * h, f;
            m.globalCompositeOperation = 'source-over';
            m.clearRect(0, 0, mask.width, mask.height);
            for (i = 1; i < list.length && list[i - 1].at < to; i++) {
                q = list[i - 1]; p = list[i];
                k = 1 - (to - q.at) / warm;
                if (k <= 0 || p.first) continue;
                var e = p.at > to ? tip : p;
                f = k * k * .92;
                m.strokeStyle = 'rgb(' + [255 * f, (92 + 128 * k) * f, (16 + 120 * k * k) * f].map(Math.round) + ')';
                m.lineWidth = Math.max(p.r * 1.7 * k0, 1);
                m.beginPath();
                m.moveTo((q.x - c[0]) * k0, (q.y - c[1]) * hh);
                m.lineTo((e.x - c[0]) * k0, (e.y - c[1]) * hh);
                m.stroke();
            }
            g.globalCompositeOperation = 'lighter';
            g.drawImage(mask, X + c[0] * b, Y + c[1] * h, c[2] * b, c[3] * h);

            // 3. beam, spot and its light on the steel; it fades at the very start and end
            light = Math.min(1, w / .02, (1 - w) / .025) * (.86 + .14 * Math.sin(time * .047) * Math.sin(time * .031));
            glow(x, y, b * .15, [255, 214, 150], .20 * light);
            glow(x, y, b * .030, [255, 220, 160], .55 * light);
            glow(x, y, b * .0085, [255, 250, 240], light);
            var bx = x + b * .085, by = y - b * .42, ray = g.createLinearGradient(x, y, bx, by);
            ray.addColorStop(0, 'rgba(255,236,200,' + (.8 * light).toFixed(3) + ')');
            ray.addColorStop(.35, 'rgba(255,214,150,' + (.26 * light).toFixed(3) + ')');
            ray.addColorStop(1, 'rgba(255,200,130,0)');
            g.strokeStyle = ray;
            g.lineCap = 'round';
            [[.0045, .16], [.0011, 1]].forEach(function (v) {
                g.globalAlpha = v[1];
                g.lineWidth = Math.max(v[0] * b, 1);
                g.beginPath(); g.moveTo(x, y); g.lineTo(bx, by); g.stroke();
            });
            g.globalAlpha = 1;
            g.globalCompositeOperation = 'source-over';
        }

        function glow(x, y, r, c, a) {
            var f = g.createRadialGradient(x, y, 0, x, y, r);
            f.addColorStop(0, 'rgba(' + c + ',' + a.toFixed(3) + ')');
            f.addColorStop(.4, 'rgba(' + c + ',' + (a * .32).toFixed(3) + ')');
            f.addColorStop(1, 'rgba(' + c + ',0)');
            g.fillStyle = f;
            g.fillRect(x - r, y - r, r * 2, r * 2);
        }

        still.addEventListener('load', function () { scene.dirty = true; wake(); });
    }

    /* -------------------------------------------------------- the other scenes */
    function set(el, name, value) { el.style.setProperty(name, value); }

    function others() {
        /* reading progress */
        var read = $('.read');
        add({ el: document.body, goal: function (y, vh, s) { return y / Math.max(s.height - vh, 1); }, draw: function (p) { set(read, '--read', p.toFixed(4)); } });

        /* the statement lights up as it is read */
        var say = $('.say__text');
        add({ el: say, lag: 120, goal: function (y, vh, s) { return (y + vh * .82 - s.top) / (s.height + vh * .30); }, draw: function (p) { set(say, '--say', p.toFixed(4)); } });

        /* products pass sideways on large screens, elsewhere they are swiped */
        var show = $('.show'), rail = $('.show__rail'), pieces = $$('.piece'), pictures = pieces.map(function (p) { return $('.piece__pic', p); });
        var large = window.matchMedia('(min-width: 1000px) and (min-height: 640px)'), way = 0, lefts = [], view = 0;
        var row = {
            el: show, stage: $('.show__stage'), lag: 110,
            size: function () {
                way = 0;
                if (!large.matches) { show.style.removeProperty('--show-h'); set(show, '--x', 0); return; }
                view = root.clientWidth;
                way = Math.max(rail.scrollWidth - view, 0);
                lefts = pieces.map(function (p) { return p.offsetLeft; });
                set(show, '--show-h', Math.round(way / 1.15 + window.innerHeight) + 'px');
            },
            draw: function (p) {
                if (!way) return;
                set(show, '--x', (p * way).toFixed(1));
                set(show, '--done', p.toFixed(4));
                pictures.forEach(function (el, i) {
                    if (el) set(el, '--shift', clamp((lefts[i] + 220 - p * way) / view * 2 - 1, -1, 1).toFixed(3));
                });
            }
        };
        add(row);
        // keyboard: bring the product that receives focus into view
        show.addEventListener('focusin', function (e) {
            var i = pieces.indexOf(e.target.closest('.piece'));
            if (!way || i < 0 || !e.target.matches(':focus-visible')) return;
            var x = clamp(lefts[i] - view * .36, 0, way);
            window.scrollTo({ top: row.top + x / way * row.span, behavior: 'instant' });
        });

        /* the photograph opens to full size */
        var gate = $('.gate');
        add({
            el: gate, stage: $('.gate__stage'), lag: 90,
            draw: function (p) { var o = ease(part(p, .04, .72)); set(gate, '--gate', o.toFixed(4)); set(gate, '--veil', part(o, 0, .28).toFixed(3)); }
        });

        /* line beside the four steps */
        var path = $('.path');
        add({ el: path, lag: 120, goal: function (y, vh, s) { return (y + vh * .66 - s.top) / s.height; }, draw: function (p) { set(path, '--path', p.toFixed(4)); } });

        /* Berlin gives way to Mumbai */
        var cities = $('.cities'), mumbai = $('.city--mumbai');
        var pair = { el: cities, stage: $('.cities__stage'), lag: 90, draw: function (p) { set(cities, '--wipe', ((1 - ease(part(p, .2, .84))) * 100).toFixed(2) + '%'); } };
        add(pair);
        cities.addEventListener('focusin', function (e) {
            if (!large.matches || !e.target.matches(':focus-visible')) return;
            window.scrollTo({ top: pair.top + (mumbai.contains(e.target) ? .95 : 0) * pair.span, behavior: 'instant' });
        });
    }

    if (live) {
        film();
        others();
        measure();
        window.addEventListener('scroll', wake, { passive: true });
        window.addEventListener('resize', function () {
            // phones change the height all the time when the address bar slides away
            if (window.innerWidth === seenWidth && window.matchMedia('(pointer: coarse)').matches) { wake(); return; }
            measure();
        });
        window.addEventListener('load', measure);
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
    }

    /* ------------------------------------------------------------- navigation */
    var links = $$('.nav a[href^="#"]');
    if ('IntersectionObserver' in window) {
        var spy = new IntersectionObserver(function (entries) {
            entries.forEach(function (e) {
                if (!e.isIntersecting) return;
                links.forEach(function (a) {
                    if (a.hash === '#' + e.target.id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
                });
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        $$('main > section').forEach(function (s) { spy.observe(s); });
    }

    /* "Enquire" on a product fills in the product area of the form */
    document.addEventListener('click', function (e) {
        var a = e.target.closest('a[data-area]');
        if (a) $('#area').value = a.dataset.area;
    });

    /* Time in both cities */
    var clocks = $$('.city__time');
    function tick() {
        clocks.forEach(function (c) {
            var t = new Intl.DateTimeFormat('en-GB', { timeZone: c.dataset.zone, hour: '2-digit', minute: '2-digit' }).format(new Date());
            $('time', c).textContent = t;
            $('time', c).setAttribute('datetime', t);
            c.hidden = false;
        });
    }
    try { tick(); setInterval(tick, 15000); } catch (e) { /* very old browser: no clocks */ }

    /* Imprint and privacy open on this page. The text is fetched from the real
       pages, so there is only one version of it; without script the links just work. */
    var sheet = $('.sheet'), body = $('.sheet__body');
    if (sheet && sheet.showModal && window.fetch) {
        document.addEventListener('click', function (e) {
            var a = e.target.closest('a[data-sheet]');
            if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
            e.preventDefault();
            fetch(a.href).then(function (r) {
                if (!r.ok) throw new Error(r.status);
                return r.text();
            }).then(function (t) {
                var page = new DOMParser().parseFromString(t, 'text/html');
                $('#sheet-title').textContent = $('.legal h1', page).textContent;
                body.textContent = '';
                [$('.legal .lead', page), $('.legal__body', page)].forEach(function (n) { body.appendChild(document.importNode(n, true)); });
                sheet.showModal();
                sheet.scrollTop = 0;
                root.style.overflow = 'hidden';
            }).catch(function () { window.location.href = a.href; });
        });
        sheet.addEventListener('click', function (e) { if (e.target === sheet || e.target.closest('.sheet__close')) sheet.close(); });
        sheet.addEventListener('close', function () { root.style.overflow = ''; });
    }
})();
