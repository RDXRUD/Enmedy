/* Enmedy, single-scroll version: the scenes that follow the scroll position.
   Header, menu, music and enquiry form come from ../assets/js/main.js
   The Germany versions (germany/ and germany/updated/) use the same file. Their opening differs: the logo itself flies into the steel. */
(function () {
    'use strict';

    var root = document.documentElement;
    var $ = function (s, c) { return (c || document).querySelector(s); };
    var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
    var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
    /* how far p has come between a and b, from 0 to 1 */
    var part = function (p, a, b) { return clamp((p - a) / (b - a), 0, 1); };
    var ease = function (t) { return t * t * (3 - 2 * t); };
    // both are set in the head of the page: "play" when the film can run, "live" when scenes may move
    var play = root.classList.contains('play'), live = root.classList.contains('live');

    /* ---------------------------------------------------------------- scroll
       Every scene knows where it starts and how long it lasts. Its position
       follows the page with a short delay, which makes a mouse wheel feel soft. */
    var scenes = [], running = false, last = 0, seenWidth = 0, seenHeight = 0;

    function add(s) { s.now = null; scenes.push(s); }

    function measure() {
        seenWidth = window.innerWidth;
        seenHeight = $('.film__stage').offsetHeight;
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
       At the end a laser writes the logo along a recorded path.
       Where movement is not wanted, the first picture dissolves into the last one instead.
       "mark" is the place of the logo in the last picture: left, top, width, height; "sign" the same for the German logo. */
    var FILM = {
        wide: { frames: 111, ratio: 16 / 9, mark: [.23984, .14028, .46016, .37986], sign: [.27305, .15278, .37109, .38472], heart: [.458, .33] },
        tall: { frames: 83, ratio: 3 / 5, mark: [.2, .3, .53981, .3], sign: [.22593, .35389, .47037, .16056], heart: [.46, .43] }
    };
    var FLIGHT = .60, WRITTEN = .90;                    // share of the scene for flight and engraving
    var DARK = '5,10,23';                               // the colour around the picture
    var DIM = .56;                                      // Germany: how far the light goes down while the logo lands and is engraved

    function film() {
        var el = $('.film'), canvas = $('.film__canvas'), g = canvas.getContext('2d', { alpha: false });
        var room = $('.film__view'), still = $('.film__still'), open = $('.film__open'), mark = $('.film__mark');
        var upright = window.matchMedia('(orientation: portrait)');
        var thrifty = (navigator.connection || {}).saveData;            // data saver: every second step will do
        var mask = document.createElement('canvas'), m = mask.getContext('2d');
        // Germany: the logo in the middle of the first screen, which flies into the steel. Its pictures lie in a folder of their own,
        // and so does the first part of the film, where the instruments come into focus and carry no logo yet
        var sign = $('.film__logo'), lamp = sign && document.createElement('canvas'), home = null, landed = 0;
        var FROM = el.dataset.film || 'images/film/', OWN = el.dataset.sign || FROM, first = (el.dataset.own || '0,0').split(',');
        var sets = {}, wanted = null, shown = null;                     // pictures for this window shape, pictures on the canvas
        var dpr = 1, at = 0, writing = 0, light = 0, box = {}, words = {};

        var scene = { el: el, stage: $('.film__stage'), lag: 110, draw: draw, size: size, alive: function () { return writing > 0 && writing < 1; } };
        add(scene);
        var strokes = fetch(OWN + (sign ? 'logo.json' : 'engraving.json')).then(function (r) { return r.json(); });
        if (sign) {
            for (var f in FILM) FILM[f].mark = FILM[f].sign;
            FILM.tall.hang = .1;                    // below the logo the lower arm of the instrument needs room as well
            FILM.tall.near = .14;                   // on phones the camera comes closer, so that GERMANY stays easy to read
            // when the logo has appeared, its masks can go. In the updated version light writes it, stroke by stroke
            var written = function () { root.classList.add('is-written'); }, stroke = $('.ink--6', sign);
            if (stroke) stroke.addEventListener('animationend', written);
            setTimeout(written, stroke ? 6000 : 2600);
        }

        /* loading: a rough version of the flight first, then the steps in between */
        function load(name) {
            var s = { name: name, dir: FROM + name, own: +first[name === 'wide' ? 0 : 1], spec: FILM[name], files: [], maps: [], queue: [], busy: 0, lost: 0, broken: 0, start: null, end: null, mark: null, light: null, pen: null, fly: null };
            ['start', 'end', 'mark'].concat(sign ? 'light' : []).forEach(function (key) { fetchStill(s, key); });
            strokes.then(function (d) { s.pen = pen(sign ? d[name].pen : d[name], s.spec.ratio); s.fly = d[name].fly; refresh(); }).catch(function () { });
            if (live) for (var step = 16, i; step >= (thrifty ? 2 : 1); step /= 2) for (i = 0; i < s.spec.frames; i += step) if (s.queue.indexOf(i) < 0) s.queue.push(i);
            return s;
        }
        function fetchStill(s, key) {
            var p = new Image();
            p.onload = function () {
                (p.decode ? p.decode() : Promise.resolve()).catch(function () { }).then(function () { s[key] = p; refresh(); });
            };
            p.onerror = function () { again(s, function () { fetchStill(s, key); }); };
            p.fetchPriority = 'high';                                   // without the logo picture the steel would stay blank
            p.src = (key === 'end' ? s.dir : OWN + s.name) + '-' + key + '.webp';
        }
        function pump(s) {
            while (s === wanted && s.busy < 6 && s.queue.length && s.broken < 3) fetchStep(s, s.queue.shift());
        }
        function fetchStep(s, n) {
            var done = function () { s.busy--; pump(s); };
            s.busy++;
            fetch((n < s.own ? OWN + s.name : s.dir) + '/' + ('00' + n).slice(-3) + '.avif', { priority: 'low' }).then(function (r) {
                if (!r.ok) throw new Error(r.status);
                return r.arrayBuffer();
            }).then(function (b) { s.files[n] = new Blob([b], { type: 'image/avif' }); keep(s); done(); }, function () { s.queue.unshift(n); again(s, done); });
        }
        /* a weak connection is no reason to give up: try again, each time after a longer pause */
        function again(s, job) { if (++s.lost < 40) setTimeout(job, Math.min(600 * Math.pow(1.4, s.lost), 12000)); }

        /* only the pictures around the current step stay unpacked in memory */
        function keep(s) {
            var step = Math.round(at * (s.spec.frames - 1)), near = s === wanted ? 14 : s === shown ? 3 : -1;
            s.files.forEach(function (file, i) {
                var far = Math.abs(i - step), map = s.maps[i];
                if (far <= near || (s === wanted && i % 16 === 0)) {
                    if (map) return;
                    s.maps[i] = 'busy';
                    createImageBitmap(file).then(function (b) {
                        s.maps[i] = b;
                        if (s === wanted || s === shown) refresh(); else keep(s);
                    }, function () { s.maps[i] = 'broken'; s.broken++; refresh(); });
                } else if (map && map.close && (near < 0 || far > near + 6)) {
                    map.close();
                    s.maps[i] = null;
                }
            });
        }
        function ready(s, i) { return s.maps[i] && s.maps[i].close ? s.maps[i] : null; }
        function closest(s, i, reach) {
            for (var d = 0; d <= reach; d++) {
                if (ready(s, i - d)) return ready(s, i - d);
                if (ready(s, i + d)) return ready(s, i + d);
            }
            return null;
        }
        function refresh() { scene.dirty = true; wake(); }

        /* the writing path as one list with running length; the arcs are drawn faster than the letters */
        function pen(strokes, ratio) {
            var list = [], sum = 0;
            strokes.forEach(function (s, k) {
                s.forEach(function (p, i) {
                    if (i) sum += Math.hypot(p[0] - s[i - 1][0], (p[1] - s[i - 1][1]) / ratio) * (k > 2 ? .5 : 1);
                    list.push({ x: p[0], y: p[1], r: p[2], at: sum, first: !i });
                });
            });
            list.total = sum;
            return list;
        }

        function size() {
            var w = canvas.clientWidth, h = canvas.clientHeight, name = upright.matches ? 'tall' : 'wide';
            if (!w || !h) return;
            dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (w * h)));
            canvas.width = Math.round(w * dpr);
            canvas.height = Math.round(h * dpr);
            var a = room.getBoundingClientRect(), b = still.getBoundingClientRect();
            box = { y: (b.top - a.top) * dpr, h: b.height * dpr };      // the opening picture lies where the still picture lies
            words = { top: mark.offsetTop * dpr, left: mark.offsetLeft * dpr };
            if (sign) home = { x: open.offsetLeft + sign.offsetLeft, y: open.offsetTop + sign.offsetTop, w: sign.offsetWidth, h: sign.offsetHeight };
            if (!sets[name]) sets[name] = load(name);
            wanted = sets[name];
            pump(wanted);
            scene.dirty = true;
        }

        function draw(p, time) {
            var out = part(p, .02, .17), say = sign ? .80 : FLIGHT + .07, show = ease(part(p, say, say + .1));
            el.style.setProperty('--open', (1 - ease(out)).toFixed(3));
            el.style.setProperty('--shade', (1 - ease(part(p, .06, .3)) * (sign ? 1 : .9)).toFixed(3));
            el.style.setProperty('--mark', show.toFixed(3));
            open.classList.toggle('is-away', out === 1);
            mark.classList.toggle('is-away', show === 0);
            if (sign) {
                landed = part(p, FLIGHT + .002, FLIGHT + .02);
                root.classList.toggle('is-signed', p > .84);            // now the small logo in the header takes over
            }
            if (wanted) paint(part(p, 0, FLIGHT), part(p, FLIGHT + .02, WRITTEN), time);
        }

        /* what a set can show at step t of the flight: one picture, or two and the share of the second */
        function view(s, t, strict) {
            var last = s.spec.frames - 1, pos = t * last, step = Math.round(pos), flies = live && s.broken < 3, pic;
            if (step === 0) return s.start && { a: s.start };
            if (step === last && s.end) return { a: s.end };
            pic = flies && closest(s, step, strict ? 8 : last);
            if (pic) {
                // sharp stills take over softly at both ends of the flight
                if (pos < 2 && s.start) return { a: pic, b: s.start, share: 1 - pos / 2 };
                if (pos > last - 3 && s.end) return { a: pic, b: s.end, share: ease((pos - last + 3) / 3) };
                return { a: pic };
            }
            if (strict && flies) return null;
            if (s.start && s.end) return { a: s.start, b: s.end, share: ease(part(t, .3, .9)), dissolve: true };
            return s.start && { a: s.start };
        }

        function paint(t, w, time) {
            at = t;
            keep(wanted);
            // in a new window shape the old pictures stay until the new ones have arrived
            if (shown !== wanted && (!shown || (view(wanted, t, true) && (!w || wanted.mark)))) { var old = shown; shown = wanted; if (old) keep(old); }
            if (shown !== wanted) keep(shown);
            var s = shown, v = view(s, t);
            if (!v) return;
            root.classList.add('is-playing');

            // without the flight there are only two places, the first and the last
            var flies = live && s.broken < 3, q = place(s.spec, flies ? t : Math.round(t), w);
            if (v.dissolve) { lay(v.a, place(s.spec, 0, 0), 1); lay(v.b, place(s.spec, 1, w), v.share); }
            else { lay(v.a, q, 1); if (v.b) lay(v.b, q, v.share); }

            var dim = 0;
            if (sign) {
                if (!s.light || !s.mark) w = landed = 0;                // the logo waits on the steel until its pictures are there
                // the light stays low during the flight, goes down once more for the landing and comes up when the logo is finished
                dim = DIM * (.72 * ease(part(t, .1, .42)) + .28 * ease(part(t, .5, .95))) * (1 - ease(part(w, .74, 1)));
                fly(s, t, q, !s.light ? 0 : v.dissolve ? part(v.share, 0, .42) : flies ? landed : Math.round(t));      // in a dissolve one logo goes before the other comes
            }
            writing = w;
            if (w > 0 && s.mark) {
                if (w >= 1 || !s.pen) stamp(s, s.mark, q, 1);
                else engrave(s, w, q.x, q.y, q.b, q.h, time, dim);
            } else if (sign) {
                darken(dim);
                if (s.light && s.mark) hover(s, s.light, v.dissolve ? place(s.spec, 1, w) : q, v.dissolve ? part(v.share, .5, 1) : flies ? +(t === 1) : Math.round(t));
            }
        }

        /* a picture of the logo at its place on the steel */
        function stamp(s, pic, q, share) {
            var c = s.spec.mark;
            if (!share) return;
            g.globalAlpha = share;
            g.drawImage(pic, q.x + c[0] * q.b, q.y + c[1] * q.h, c[2] * q.b, c[3] * q.h);
            g.globalAlpha = 1;
        }
        /* the logo as light, just above the steel, on which it throws a close shadow */
        function hover(s, pic, q, share) {
            g.shadowColor = 'rgba(3,8,20,.8)';
            g.shadowBlur = q.b * .009;
            g.shadowOffsetX = q.b * .0008;
            g.shadowOffsetY = q.b * .0022;
            stamp(s, pic, q, share);
            g.shadowColor = 'transparent';
        }
        function darken(share) {
            if (!share) return;
            g.fillStyle = 'rgba(' + DARK + ',' + share.toFixed(3) + ')';
            g.fillRect(0, 0, canvas.width, canvas.height);
        }

        /* Germany: the four corners of the logo travel from the middle of the screen to their place on the steel. That place
           moves with the camera ("fly" holds it for 23 moments of the flight), so in the end the logo lies on the metal. */
        function fly(s, t, q, gone) {
            var e = ease(part(t, .02, .95)), move = '', i = 0;
            if (home && s.fly && e && live && s.broken < 3) {
                var far = t * (s.fly.length - 1), n = Math.min(Math.floor(far), s.fly.length - 2), k = far - n, at = function (j) { return s.fly[clamp(j, 0, s.fly.length - 1)]; };
                var corner = [[0, 0], [home.w, 0], [home.w, home.h], [0, home.h]].map(function (c) {
                    var to = [0, 1].map(function (axis) {
                        var a = at(n - 1)[i], b = at(n)[i], d = at(n + 1)[i], f = at(n + 2)[i]; i++;
                        var on = b + .5 * k * (d - a + k * (2 * a - 5 * b + 4 * d - f + k * (3 * (b - d) + f - a)));
                        return axis ? (q.y + on * q.h) / dpr - home.y : (q.x + on * q.b) / dpr - home.x;
                    });
                    return [c[0] + (to[0] - c[0]) * e, c[1] + (to[1] - c[1]) * e];
                });
                move = tilt(home.w, home.h, corner);
            }
            sign.style.transform = move;
            sign.style.setProperty('--glow', (1 - ease(part(t, .25, .85))).toFixed(3));      // updated version: near the steel the light of the logo fades
            sign.style.opacity = (1 - gone).toFixed(3);
            sign.classList.toggle('is-away', gone >= 1);
        }
        /* the matrix that puts a rectangle onto any four corners, with true perspective */
        function tilt(w, h, c) {
            var ax = c[1][0] - c[2][0], ay = c[1][1] - c[2][1], bx = c[3][0] - c[2][0], by = c[3][1] - c[2][1];
            var sx = c[0][0] - c[1][0] - bx, sy = c[0][1] - c[1][1] - by, det = ax * by - bx * ay;
            var u = (sx * by - bx * sy) / det, v = (ax * sy - sx * ay) / det;
            return 'matrix3d(' + [
                (c[1][0] - c[0][0] + u * c[1][0]) / w, (c[1][1] - c[0][1] + u * c[1][1]) / w, 0, u / w,
                (c[3][0] - c[0][0] + v * c[3][0]) / h, (c[3][1] - c[0][1] + v * c[3][1]) / h, 0, v / h,
                0, 0, 1, 0, c[0][0], c[0][1], 0, 1
            ].map(function (x) { return x.toFixed(9); }) + ')';
        }

        /* Where the picture lies on the canvas. It fills the stage; during the engraving the camera keeps
           moving in by a few per cent. On very narrow or very low screens the picture moves and shrinks
           as far as needed, so that the whole logo stays visible between the header and the words. */
        function place(spec, t, w) {
            var W = canvas.width, H = canvas.height, r = spec.ratio, k = spec.mark, more = live ? spec.near || .05 : 0, z = 1 + more, deep = k[3] + (spec.hang || 0);
            var full = Math.max(H, W / r), top = 84 * dpr, side = Math.max(14 * dpr, W * .035), right = W - side, floor = H - 12 * dpr;
            if (upright.matches) floor = words.top - 10 * dpr;
            else if (words.top < top + full * k[3] * z * .9) right = words.left - 20 * dpr;       // low: logo beside the words
            var fit = clamp(Math.min((right - side) / (full * r * k[2] * z), (floor - top) / (full * deep * z)), .3, 1);

            // the last picture, with the logo as it lies at the end of the engraving
            var h1 = full * fit, fill = W / r;                           // "fill" reaches from side to side
            if (upright.matches) h1 = Math.max(h1, Math.min(fill / z, h1 * 1.1));                     // rather a little larger than a gap
            if (h1 < fill && h1 * z > fill - .01) { z = h1 * z / fill; more = z - 1; h1 = fill; }     // closer from the start, same end
            var b1 = h1 * r, x1 = (W - b1) / 2, y1 = Math.min((H - h1) / 2, 0);
            var lx = x1 + b1 * (k[0] * z - more * spec.heart[0]), ly = y1 + h1 * (k[1] * z - more * spec.heart[1]);
            x1 += clamp(lx, side, Math.max(side, right - b1 * k[2] * z)) - lx;
            y1 += clamp(ly, top, Math.max(top, floor - h1 * deep * z)) - ly;

            // the first picture, then the whole stage, then the last picture. Where that one leaves a side of the window
            // empty, the stage stays full for the first half of the flight
            var gap = x1 > .5 || x1 + b1 < W - .5;
            var h0 = Math.max(box.h, W / r), y0 = box.y + (box.h - h0) / 2, grow = ease(part(t, 0, .4)), e = ease(part(t, gap ? .5 : 0, 1));
            var h = h0 + (full - h0) * grow, y = y0 + ((H - full) / 2 - y0) * grow, x = (W - h * r) / 2;
            x += (x1 - (W - full * r) / 2) * e;
            y += (y1 - (H - full) / 2) * e;
            h += (h1 - full) * e;
            var zoom = 1 + ease(w) * more;
            return { x: x - h * r * (zoom - 1) * spec.heart[0], y: y - h * (zoom - 1) * spec.heart[1], b: h * r * zoom, h: h * zoom };
        }

        /* the picture, and where it ends before the stage does, a soft edge into the dark */
        function lay(pic, q, share) {
            var W = canvas.width, H = canvas.height, r = q.x + q.b, d = q.y + q.h;
            g.globalAlpha = share;
            if (q.x > .5 || q.y > .5 || r < W - .5 || d < H - .5) { g.fillStyle = 'rgb(' + DARK + ')'; g.fillRect(0, 0, W, H); }
            g.drawImage(pic, q.x, q.y, q.b, q.h);
            if (q.y > .5) edge(0, q.y, 0, Math.min(q.y, q.h * .16));
            if (d < H - .5) edge(0, d, 0, -Math.min(H - d, q.h * .2));
            if (q.x > .5) edge(q.x, 0, Math.min(q.x, q.b * .3), 0);
            if (r < W - .5) edge(r, 0, -Math.min(W - r, q.b * .3), 0);
            g.globalAlpha = 1;
        }
        function edge(x, y, dx, dy) {
            var f = g.createLinearGradient(x, y, x + dx, y + dy);
            f.addColorStop(0, 'rgba(' + DARK + ',1)');
            f.addColorStop(.5, 'rgba(' + DARK + ',.5)');
            f.addColorStop(1, 'rgba(' + DARK + ',0)');
            g.fillStyle = f;
            if (dx) g.fillRect(Math.min(x, x + dx) - 1, 0, Math.abs(dx) + 2, canvas.height);
            else g.fillRect(0, Math.min(y, y + dy) - 1, canvas.width, Math.abs(dy) + 2);
        }

        function engrave(s, w, X, Y, b, h, time, dim) {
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
            if (sign) {
                // Germany: where the laser has not been yet, the logo still lies on the steel as light
                var l = lamp.getContext('2d');
                if (lamp.width !== mask.width) { lamp.width = mask.width; lamp.height = mask.height; }
                l.globalCompositeOperation = 'copy';
                l.drawImage(s.light, 0, 0);
                l.globalCompositeOperation = 'destination-out';
                // it arrived flat, the engraving follows the curve of the steel: the laser clears a little more than it writes
                [[0, 0], [-6, 0], [6, 0], [0, -6], [0, 6]].forEach(function (o) { l.drawImage(mask, o[0] * k0 / 2560, o[1] * k0 / 2560); });
            }
            m.globalCompositeOperation = 'source-in';
            m.drawImage(s.mark, 0, 0);
            g.drawImage(mask, X + c[0] * b, Y + c[1] * h, c[2] * b, c[3] * h);
            if (sign) { darken(dim); hover(s, lamp, { x: X, y: Y, b: b, h: h }, 1); }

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
            glow(x, y, b * .15, [255, 214, 150], (.20 + .3 * dim) * light);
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

        // some phones empty the canvas while the page is in the background
        canvas.addEventListener('contextrestored', refresh);
        document.addEventListener('visibilitychange', refresh);
        window.addEventListener('pageshow', refresh);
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

        /* products pass sideways on large screens and wherever a mouse is used, elsewhere they are swiped */
        var show = $('.show'), rail = $('.show__rail'), pieces = $$('.piece'), pictures = pieces.map(function (p) { return $('.piece__pic', p); });
        var large = window.matchMedia('(min-width: 1000px) and (min-height: 640px)');
        var passing = window.matchMedia('(min-width: 1000px) and (min-height: 640px), (hover: hover) and (pointer: fine) and (min-height: 640px)');
        var way = 0, lefts = [], view = 0;
        var row = {
            el: show, stage: $('.show__stage'), lag: 110,
            size: function () {
                way = 0;
                if (!passing.matches) { show.style.removeProperty('--show-h'); set(show, '--x', 0); return; }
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
            var x = clamp(lefts[i] - view * (view < 1000 ? .06 : .36), 0, way);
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

    if (play) {
        film();
        if (live) others();
        measure();
        window.addEventListener('scroll', wake, { passive: true });
        window.addEventListener('resize', function () {
            // phones change the height all the time when the address bar slides away; the film does not, so its size decides
            if (window.innerWidth === seenWidth && $('.film__stage').offsetHeight === seenHeight && window.matchMedia('(pointer: coarse)').matches) { wake(); return; }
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
