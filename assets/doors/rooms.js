(function () {
    'use strict';
    const D = window.DHD;
    if (!D) return;
    const V3 = THREE.Vector3, M = (o) => new THREE.MeshStandardMaterial(o);
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const cache = {}, memo = (k, f) => cache[k] || (cache[k] = f());
    const share = (m) => { m.userData.shared = true; return m; };
    const hex = (c, k) => { const o = new THREE.Color(c); o.multiplyScalar(k); o.r = Math.min(1, o.r); o.g = Math.min(1, o.g); o.b = Math.min(1, o.b); return o; };
    const rng = (s) => { let a = (s * 2654435761) >>> 0 || 7; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
    let H = null;

    // materials
    D.surf = function (tex, color, o) {
        o = o || {};
        const k = tex + '|' + (color || 0) + '|' + JSON.stringify(o);
        return memo(k, () => {
            const t = D.T[tex] || {}, p = { color: color === undefined ? 0xffffff : color, map: t.d || null, normalMap: t.nm || null, roughness: 1, metalness: 0 };
            if (t.a) { p.roughnessMap = t.a; if (o.metal) { p.metalnessMap = null; p.metalness = o.metal; } }
            if (o.rough !== undefined) p.roughness = o.rough;
            const m = M(p);
            if (o.bump !== undefined) m.normalScale.set(o.bump, o.bump);
            if (o.side) m.side = THREE.DoubleSide;
            if (o.noCast) m.userData.noCast = true;
            return share(m);
        });
    };
    const WOOD = new Set([0x5b3a1e, 0x6e4a28, 0x4a2c15, 0x3a210f, 0x6b4423, 0x7d5430, 0x805230, 0x7a4f2a, 0x5a3a1c, 0x8a6a3a, 0x7a5a2a, 0x6a4a1f, 0x3a2412, 0x6a3a1f, 0x8a5a2a, 0x7c4a21, 0x2a160a, 0x7a5430, 0x6a4423, 0x8a5c30, 0x9a7a4a]);
    const GOLD = new Set([0xb8901f, 0xc9a227, 0xd4a017, 0xd4af37, 0xffd54a, 0x8a6a1f]);
    const STEEL = new Set([0xc0c0c8, 0x9a9aa4, 0x7a7a82, 0x9a9aa2, 0x4a4a52, 0x55555e, 0x8a8a92, 0x8a8a96, 0xb8bec6, 0x3a3a40, 0xc8ced4]);
    D.wood = (c, k) => D.surf('wood', '#' + hex(c, k || 1.5).getHexString(), { rough: 0.62, bump: 0.7 });
    D.brass = () => memo('brass!', () => share(M({ color: 0xd9ac55, metalness: 1, roughness: 0.55, roughnessMap: (D.T.brass || {}).a || null, normalMap: (D.T.brass || {}).nm || null })));
    D.steel = (c) => D.surf('steel', c || 0xb8bcc2, { metal: 0.95, rough: 0.7 });
    D.mat = function (color, em) {
        if (em === 0xffd27a || em === 0xffc870) return D.shadeMat();
        if (GOLD.has(color)) return D.brass();
        if (WOOD.has(color) && !em) return D.wood(color);
        if (STEEL.has(color)) return D.steel(color);
        return memo('m' + color + '_' + (em || 0), () => {
            const c = new THREE.Color(color), l = c.r * 0.3 + c.g * 0.6 + c.b * 0.1;
            const m = M({ color: color, roughness: l < 0.1 ? 0.38 : 0.7, metalness: 0, emissive: em || 0 });
            if (em) m.emissiveIntensity = 1.6;
            const t = D.T[l > 0.55 ? 'fabric' : 'leather'];
            if (t && l > 0.1) { m.normalMap = t.nm; m.normalScale.set(0.35, 0.35); }
            return share(m);
        });
    };
    D.shadeMat = () => memo('shade', () => share(M({ color: 0xd8b98a, map: (D.T.fabric || {}).d || null, normalMap: (D.T.fabric || {}).nm || null, emissive: 0xffa95a, emissiveMap: (D.T.fabric || {}).d || null, emissiveIntensity: 1.9, roughness: 0.95, side: THREE.DoubleSide })));
    D.glow = (r, g, b) => memo('glow' + r + g + b, () => { const m = new THREE.MeshBasicMaterial({ fog: false }); m.color.setRGB(Math.pow(r, 1 / 2.2), Math.pow(g, 1 / 2.2), Math.pow(b, 1 / 2.2)); return share(m); });
    const RUG = { 0x6a1a1a: 0, 0x1a3a6a: 1, 0x4a1a5a: 1, 0x1f4a2a: 2, 0x6a4a14: 0 };
    D.tmat = function (tex, key, rx, ry, color) {
        let m = null, a = rx, b = ry, w;
        const r = (v) => Math.max(0.5, Math.round(v * 2) / 2);
        if ((w = /^wp(\d+)$/.exec(key))) m = () => D.surf('wall', '#' + hex(+w[1], 1.75).getHexString(), { bump: 0.8, noCast: 1 });
        else if ((w = /^wood(\d)$/.exec(key))) m = () => D.surf('floor' + w[1], ['#c9a27c', '#b98a62', '#a88462'][+w[1]], { rough: [0.72, 0.62, 0.66][+w[1]], bump: 0.8, noCast: 1 });
        else if (key === 'ceil') m = () => D.surf('plaster', '#c9b697', { bump: 1.2, noCast: 1 });
        else if (key === 'wains') m = () => D.wood(0x4a2c15, 1.35);
        else if (key === 'grain') m = () => D.wood(color, 1.1);
        else if (/^carpet/.test(key)) {
            const c = +key.slice(6); b = Math.max(1, Math.round(ry / 2));
            m = () => memo('rug' + c, () => { const i = RUG[c] || 0, t = D.T.carpet || {}, x = M({ map: D.T['rug' + i].d, roughness: 1, normalMap: null, bumpMap: D.T['rug' + i].d, bumpScale: 0.012 }); x.userData.noCast = true; return share(x); });
        } else if (key === 'check') { a = rx * 0.8; b = ry * 0.8; m = () => D.surf('check', '#ffffff', { rough: 0.45, noCast: 1 }); }
        else if (key === 'tile') { a = rx / 1.1; b = ry / 1.1; m = () => D.surf('tile', '#e4ecec', { rough: 0.5, noCast: 1 }); }
        else if (key === 'caffloor') { a = rx * 0.7; b = ry * 0.7; m = () => D.surf('check', '#d8e2e2', { rough: 0.5, noCast: 1 }); }
        else if (key === 'kitchenfloor') m = () => D.surf('tile', '#b87a5c', { rough: 0.6, noCast: 1 });
        else if (/^door/.test(key)) m = () => D.wood(0x4a2c15, 1.5);
        a = r(a); b = r(b);
        return memo('t' + key + '|' + a + '|' + b + '|' + (color || 0), () => {
            let base = m && m();
            if (/^wp/.test(key)) { a *= 0.62; b *= 0.62; }
            if (!base) { base = M({ map: tex, color: color === undefined ? 0xffffff : color, roughness: 0.8, bumpMap: tex, bumpScale: 0.01 }); }
            const c = base.clone(); share(c); c.userData.rep = [a, b]; c.userData.noCast = base.userData.noCast || /ceil|floor|cinder/.test(key);
            return c;
        });
    };

    // geometry
    D.bev = function (w, h, d, c0) {
        w = Math.max(0.004, w); h = Math.max(0.004, h); d = Math.max(0.004, d);
        const k = 'b' + [w, h, d].map((v) => v.toFixed(3)).join('x') + (c0 || '');
        return memo(k, () => {
            const s = [w / 2, h / 2, d / 2], c = Math.min(c0 || 0.011, Math.min(w, h, d) * 0.24), P = [], N = [], U = [], I = [];
            const long = w >= h && w >= d ? 0 : h >= d ? 1 : 2;
            const uvOf = (p, ax) => { const a = ax === 0 ? 2 : 0, b = ax === 1 ? 2 : 1, q = b === long ? [p[b], p[a]] : [p[a], p[b]]; return [q[0] / 1.6 + s[ax] * 0.7, q[1] / 1.6 + (p[ax] > 0 ? 0.31 : 0)]; };
            const poly = (pts, ns, ax) => {
                const o = P.length / 3, e1 = new V3().fromArray(pts[1]).sub(new V3().fromArray(pts[0])), e2 = new V3().fromArray(pts[2]).sub(new V3().fromArray(pts[0]));
                const f = e1.cross(e2), flip = f.dot(new V3().fromArray(ns[0]).add(new V3().fromArray(ns[1])).add(new V3().fromArray(ns[2]))) < 0;
                pts.forEach((p, i) => { P.push(p[0], p[1], p[2]); N.push(ns[i][0], ns[i][1], ns[i][2]); const u = uvOf(p, ax); U.push(u[0], u[1]); });
                for (let i = 1; i < pts.length - 1; i++) { if (flip) I.push(o, o + i + 1, o + i); else I.push(o, o + i, o + i + 1); }
            };
            const at = (sg, ax) => { const p = [0, 0, 0]; for (let i = 0; i < 3; i++) p[i] = sg[i] * (i === ax ? s[i] : s[i] - c); return p; };
            const nm = (ax, sg) => { const n = [0, 0, 0]; n[ax] = sg; return n; };
            for (let ax = 0; ax < 3; ax++) for (const sg of [-1, 1]) {
                const a = (ax + 1) % 3, b = (ax + 2) % 3, q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((v) => { const g = [0, 0, 0]; g[ax] = sg; g[a] = v[0]; g[b] = v[1]; return at(g, ax); });
                poly(q, q.map(() => nm(ax, sg)), ax);
            }
            for (let ax = 0; ax < 3; ax++) { const a = (ax + 1) % 3, b = (ax + 2) % 3; for (const i of [-1, 1]) for (const j of [-1, 1]) { const g = (e) => { const v = [0, 0, 0]; v[ax] = e; v[a] = i; v[b] = j; return v; }; poly([at(g(-1), a), at(g(1), a), at(g(1), b), at(g(-1), b)], [nm(a, i), nm(a, i), nm(b, j), nm(b, j)], a); } }
            for (const i of [-1, 1]) for (const j of [-1, 1]) for (const l of [-1, 1]) { const g = [i, j, l]; poly([at(g, 0), at(g, 1), at(g, 2)], [nm(0, i), nm(1, j), nm(2, l)], 0); }
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
            g.userData.shared = true; return g;
        });
    };
    const J = (list) => D.join(list);
    const at = (w, h, d, x, y, z, c) => [D.bev(w, h, d, c), [x, y, z]];
    function clean(g) {
        if (!g.index) { const n = g.attributes.position.count, a = []; for (let i = 0; i < n; i++) a.push(i); g.setIndex(a); }
        g.userData.shared = true; return g;
    }
    D.lathe = (k, pts, seg) => memo('l' + k, () => clean(new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), seg || 28)));
    D.tube = (k, pts, r, seg) => memo('tb' + k, () => clean(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new V3(p[0], p[1], p[2]))), seg || 24, r, 10, false)));
    function sweep(key, prof, len) {
        return memo('s' + key + len.toFixed(2), () => {
            const P = [], N = [], U = [], I = []; let v = 0;
            for (let i = 0; i < prof.length - 1; i++) {
                const a = prof[i], b = prof[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, n = [dy / l, -dx / l], o = P.length / 3;
                [[a, -1, v], [a, 1, v], [b, 1, v + l], [b, -1, v + l]].forEach((q) => { P.push(q[0][0], q[0][1], q[1] * len / 2); N.push(n[0], n[1], 0); U.push(q[1] * len / 3.2, q[2] / 1.6); });
                I.push(o, o + 2, o + 1, o, o + 3, o + 2); v += l;
            }
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
            g.userData.shared = true; return g;
        });
    }
    const arc = (cx, cy, r, a, b, n) => { const o = []; for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; o.push([cx + Math.cos(t) * r, cy + Math.sin(t) * r]); } return o; };
    const PRO = {
        base: [[0.045, 0], [0.045, 0.13], [0.04, 0.142]].concat(arc(0.018, 0.142, 0.022, 0, Math.PI / 2, 4), [[0.016, 0.19], [0, 0.196]]),
        rail: [[0, -0.05], [0.02, -0.046]].concat(arc(0.026, -0.022, 0.024, -Math.PI / 2, 0, 4), [[0.058, -0.012], [0.07, 0]], arc(0.056, 0.014, 0.016, 0, Math.PI / 2, 4), [[0, 0.034]]),
        crown: [[0, -0.2], [0.02, -0.19], [0.022, -0.17]].concat(arc(0.17, -0.17, 0.145, Math.PI, Math.PI / 2, 7), [[0.175, -0.018], [0.2, -0.014], [0.205, 0]])
    };
    function wains(len) {
        return memo('w' + len.toFixed(2), () => {
            const L = [], n = Math.max(1, Math.round(len / 0.86)), w = len / n;
            L.push(at(0.02, 1.06, len, 0.01, 0.53, 0, 0.002), at(0.036, 0.13, len, 0.018, 0.255, 0, 0.004), at(0.036, 0.11, len, 0.018, 1.03, 0, 0.004));
            for (let i = 0; i <= n; i++) L.push(at(0.035, 0.68, 0.1, 0.0175, 0.65, clamp(-len / 2 + i * w, -len / 2 + 0.05, len / 2 - 0.05), 0.004));
            for (let i = 0; i < n; i++) { const z = -len / 2 + (i + 0.5) * w; L.push(at(0.034, 0.52, w - 0.25, 0.017, 0.645, z, 0.026)); }
            return J(L);
        });
    }
    const ROT = { 'x+': 0, 'x-': Math.PI, 'z+': -Math.PI / 2, 'z-': Math.PI / 2 };

    function shell(room, list) {
        const hw = room.W / 2;
        list.forEach((m) => {
            const p = m.geometry && m.geometry.parameters;
            m.receiveShadow = true;
            if (!p || !p.depth) return;
            const side = p.depth > 2 && Math.abs(p.height - 0.2) > 0.01 || p.depth > 2 && p.width < 0.5;
            const x = m.position.x, z = m.position.z, sg = x < 0 ? -1 : 1, near = (a, b) => Math.abs(a - b) < 0.02;
            const put = (g, mt, y, len) => { m.geometry = g; m.material = mt; m.position.y = y; if (side) { m.position.x = sg * hw; m.rotation.y = ROT[sg < 0 ? 'x+' : 'x-']; } else { m.position.z = z > room.z1 + 0.1 ? room.z1 + 0.25 : z; m.rotation.y = ROT['z+']; } m.castShadow = false; };
            const w = side ? p.width : p.depth, len = side ? p.depth : p.width;
            const wood = D.wood(0x4a2c15, 1.35), dark = D.wood(0x3a2412, 1.3);
            if (near(p.height, 1.1) && w < 0.2) put(wains(len), wood, 0);
            else if (near(p.height, 0.075) && w < 0.2) put(sweep('r', PRO.rail, len), wood, 1.1);
            else if (near(p.height, 0.175) && w < 0.25) put(sweep('b', PRO.base, len), dark, 0);
            else if (near(p.height, 0.2) && w < 0.3 && m.position.y > 3) put(sweep('c', PRO.crown, len), D.surf('plaster', '#cdbb9d', { bump: 0.5 }), room.H);
        });
        const add = (g, mt, x, y, z, ry) => { const m = new THREE.Mesh(g, mt); m.position.set(x, y, z); m.rotation.y = ry || 0; m.receiveShadow = true; m.userData.trim = true; room.group.add(m); return m; };
        const zc = (room.z0 + room.z1) / 2, W = room.W, H0 = room.H;
        if (room.kind !== 'cafeteria' && room.kind !== 'library' && room.kind !== 'boss') {
            const n = Math.max(1, Math.round(room.D / 3.4)), bm = D.surf('wood', '#' + hex(0x3a2412, 1.35).getHexString(), { rough: 1.15, bump: 0.7 });
            for (let i = 0; i <= n; i++) { const z = room.z0 - 0.35 - i * (room.D - 0.7) / n; add(D.bev(W, 0.16, 0.2, 0.02), bm, 0, H0 - 0.08, z); }
            if (W > 9) [-1, 1].forEach((s) => add(D.bev(0.16, 0.12, room.D, 0.018), bm, s * W / 6, H0 - 0.06, zc));
        }
    }

    function leaf(w, h) {
        return memo('leaf' + w + h, () => {
            const L = [], t = 0.09, s = 0.16;
            L.push(at(w, h, 0.05, 0, h / 2, 0, 0.004), at(s, h, t, -w / 2 + s / 2, h / 2, 0, 0.008), at(s, h, t, w / 2 - s / 2, h / 2, 0, 0.008), at(0.13, h - 0.3, t - 0.004, 0, h / 2, 0, 0.008));
            const rails = [[0.13, 0.26], [1.18, 0.2], [2.32, 0.13], [h - 0.08, 0.16]];
            rails.forEach((r) => L.push(at(w - s * 2 + 0.02, r[1], t - 0.002, 0, r[0], 0, 0.008)));
            const cw = (w - s * 2 - 0.13) / 2;
            for (let i = 0; i < 3; i++) { const y0 = rails[i][0] + rails[i][1] / 2, y1 = rails[i + 1][0] - rails[i + 1][1] / 2; [-1, 1].forEach((q) => L.push(at(cw - 0.05, y1 - y0 - 0.05, 0.085, q * (cw / 2 + 0.065), (y0 + y1) / 2, 0, 0.03))); }
            return J(L);
        });
    }
    const KNOB = [[0, 0.085], [0.022, 0.084], [0.036, 0.074], [0.041, 0.058], [0.034, 0.042], [0.018, 0.032], [0.014, 0.018], [0.034, 0.01], [0.038, 0.002], [0.038, 0]];
    function knob(p, x, y, z, s) { const k = D.mk(D.lathe('knob', KNOB), D.brass()); k.rotation.x = s * Math.PI / 2; k.position.set(x, y, z); p.add(k); return k; }
    D.knob = knob;
    function door(room, list) {
        const d = room.door, dp = room.doorParts || [];
        if (!d) return;
        const fm = D.wood(0x3a210f, 1.5), dw = 2.2, dh = 3.3;
        const arch = (w, h) => J([at(w, h, 0.62, 0, 0, 0, 0.01), at(w + 0.05, h, 0.06, 0, 0, 0.3, 0.02), at(w + 0.05, h, 0.06, 0, 0, -0.3, 0.02)]);
        dp.slice(0, 2).forEach((m, i) => { m.geometry = memo('jamb', () => arch(0.2, 3.4)); m.material = fm; });
        if (dp[2]) { dp[2].geometry = memo('head', () => J([at(2.6, 0.22, 0.62, 0, 0, 0, 0.01), at(2.72, 0.24, 0.07, 0, 0, 0.3, 0.02), at(2.72, 0.24, 0.07, 0, 0, -0.3, 0.02), at(2.84, 0.06, 0.8, 0, 0.13, 0, 0.02)])); dp[2].material = fm; }
        const pv = d.pivot, kids = pv.children.slice();
        const wd = D.wood(0x5b3a1e, 1.7);
        const dm = kids[0]; dm.geometry = leaf(dw - 0.05, dh - 0.03); dm.material = wd; dm.position.y = 0; dm.userData.noBatch = true;
        kids.slice(1, 5).forEach((m) => pv.remove(m));
        const pg = memo('dplate', () => J([at(0.075, 0.3, 0.012, 0, 0, 0, 0.005)]));
        [1, -1].forEach((s) => { const pl = D.mk(pg, D.brass()); pl.position.set(dw - 0.13, 1.32, s * 0.048); pv.add(pl); knob(pv, dw - 0.13, 1.35, s * 0.052, s); });
        if (d.lockMesh) { D.strip(d.lockMesh); const b = D.mk(D.bev(0.13, 0.12, 0.04, 0.012), D.brass()); d.lockMesh.add(b); const u = D.mk(D.tube('shk', [[-0.04, 0.05, 0], [-0.042, 0.1, 0], [-0.02, 0.135, 0], [0.02, 0.135, 0], [0.042, 0.1, 0], [0.04, 0.05, 0]], 0.008), D.steel()); d.lockMesh.add(u); const h = D.mk(D.bev(0.42, 0.045, 0.012), D.steel(0x7a7a82)); h.position.set(-0.1, 0.07, -0.03); d.lockMesh.add(h); d.lockMesh.position.set(dw - 0.36, 1.06, 0.1); }
        if (d.spill) d.spill.material = D.spillMat();
        const pl = D.mk(D.bev(0.86, 0.36, 0.03, 0.012), D.brass());
        [1, -1].forEach((s) => { const q = new THREE.Mesh(pl.geometry, pl.material); q.position.set(room.doorX || 0, dh + 0.42, room.z1 + s * 0.352); room.group.add(q); (room.doorParts || []).push(q); });
    }
    D.spillMat = () => memo('spill', () => share(new THREE.MeshBasicMaterial({ color: 0xffb870, transparent: true, opacity: 0.012, depthWrite: false })));

    // furniture
    const faceY = (f) => f > 0 ? Math.PI / 2 : -Math.PI / 2;
    const wipe = (room, list) => list.forEach((m) => { if (m.parent === room.group) room.group.remove(m); });
    const ref = (room, list, g) => { const s = new Set(list); room.col.forEach((c) => { if (c.m && s.has(c.m)) c.m = g; }); room.inter.forEach((i) => { if (i.body && s.has(i.body)) i.body = g; }); };
    function swap(room, list, g) { ref(room, list, g); wipe(room, list); return g; }
    const pickN = (room, arr, salt) => arr[Math.floor(rng(room.n * 131 + room.group.children.length * 7 + (salt || 0))() * arr.length)];
    const lastDrawers = (room, list) => room.drawers.filter((d) => list.indexOf(d.mesh) >= 0);
    function drawerSwap(room, list, r, w, h, d, rowsPer) {
        const ds = lastDrawers(room, list), f = r.x < 0 ? 1 : -1;
        const g = D.parts('vintage_wooden_drawer_01'), P = g.userData.parts, e = new THREE.Group();
        const bb = memo('dwbb', () => D.box3(D.solid('vintage_wooden_drawer_01', 'b', (n) => /body/.test(n))).clone()), s = bb.getSize(new V3()), c = bb.getCenter(new V3());
        const sx = w / s.x, sy = h / s.y, sz = d / s.z;
        g.scale.set(sx, sy, sz); g.position.set(-c.x * sx, -bb.min.y * sy, -c.z * sz);
        e.add(g); e.rotation.y = faceY(f); e.position.set(r.x, 0, r.z);
        room.group.add(e); e.updateMatrixWorld(true);
        const keep = new Set(ds.map((q) => q.mesh));
        swap(room, list.filter((m) => !keep.has(m)), e);
        const names = Object.keys(P).filter((n) => /drawer0\d$/.test(n));
        ds.forEach((q) => { q.mesh.geometry = D.none(); q.mesh.visible = true; q.mesh.userData.noBatch = true; q.mesh.updateMatrixWorld(true); });
        const v = new V3(), box = new THREE.Box3();
        names.forEach((n) => {
            const o = P[n]; box.setFromObject(o); box.getCenter(v); room.group.worldToLocal(v);
            let best = ds[0], bd = 1e9; ds.forEach((q) => { const dd = Math.abs(q.mesh.position.z - v.z); if (dd < bd) { bd = dd; best = q; } });
            const mine = names.filter((k) => k !== n && best.hdN);
            if (best && !best.hdN && Math.abs(v.y - 0.55) < 0.32) { best.hdN = n; best.mesh.attach(o); }
        });
        return e;
    }
    D.none = () => memo('none', () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0, 0, 0, 0], 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 0, 0, 0, 0], 2)); g.setIndex([0, 1, 2]); g.userData.shared = true; return g; });
    function bookRow(len, seed) {
        return memo('bk' + len.toFixed(1) + seed, () => {
            const r = rng(seed + 11), sets = { a: [], b: [], c: [], d: [], p: [] }, ks = ['a', 'b', 'c', 'd'];
            let z = -len / 2 + 0.03;
            while (z < len / 2 - 0.07) {
                const t = 0.028 + r() * 0.04, h = 0.24 + r() * 0.16, d = 0.17 + r() * 0.05, k = ks[Math.floor(r() * 4)];
                if (r() < 0.05) { z += 0.08 + r() * 0.12; continue; }
                sets[k].push([D.bev(d, h, t, 0.008), [-(0.23 - d) / 2, h / 2, z + t / 2]]);
                sets.p.push([D.bev(d - 0.018, h - 0.012, t * 0.72, 0.001), [-(0.23 - d) / 2 - 0.012, h / 2 + 0.008, z + t / 2]]);
                z += t + 0.002;
            }
            const o = {}; for (const k in sets) if (sets[k].length) o[k] = J(sets[k]); return o;
        });
    }
    const BOOKC = { a: 0x5a1c18, b: 0x20324a, c: 0x2c3a24, d: 0x5c4326, p: 0xc9b88e };
    function books(p, len, seed, x, y, z, ry) {
        const o = bookRow(len, seed % 9), g = new THREE.Group();
        for (const k in o) { const m = D.mk(o[k], k === 'p' ? D.surf('fabric', '#cbb98f', { bump: 0.3 }) : D.surf('leather', '#' + hex(BOOKC[k], 1.6).getHexString(), { rough: 0.8 })); g.add(m); }
        g.position.set(x, y, z); g.rotation.y = ry || 0; p.add(g); return g;
    }
    D.books = books;
    function casedBooks(room, r, w, h, d, f, dark) {
        const e = new THREE.Group(), n = 5, wd = D.wood(0x4a2c15, dark || 1.5);
        const g = memo('case' + [w, h, d], () => { const L = [at(0.05, h, w, -d / 2 + 0.03, h / 2, 0, 0.004), at(d, h, 0.06, 0, h / 2, -w / 2 + 0.03, 0.01), at(d, h, 0.06, 0, h / 2, w / 2 - 0.03, 0.01), at(d - 0.02, h, 0.045, 0, h / 2, 0, 0.008), at(d + 0.08, 0.07, w + 0.12, 0.01, h - 0.035, 0, 0.02), at(d + 0.04, 0.1, w + 0.06, 0.01, h - 0.13, 0, 0.03), at(d + 0.04, 0.16, w + 0.04, 0.01, 0.08, 0, 0.02)]; for (let i = 0; i <= n; i++) L.push(at(d - 0.04, 0.035, w - 0.08, 0.01, 0.17 + i * (h - 0.36) / n, 0, 0.006)); return J(L); });
        e.add(D.mk(g, wd));
        for (let i = 0; i < n; i++) [-1, 1].forEach((s, k) => books(e, w / 2 - 0.1, Math.abs(Math.round(r.z * 7)) + i * 3 + k, d / 2 - 0.15, 0.19 + i * (h - 0.36) / n, s * w / 4, 0));
        e.position.set(r.x, 0, r.z); e.rotation.y = f > 0 ? 0 : Math.PI; D.freeze(e); room.group.add(e); return e;
    }
    function plant(room, x, z, k) {
        const s = pickN(room, [0, 1, 2], 3), e = s < 2 ? D.add(room, 'potted_plant_02', x, 0, z, null, k || 1.25, null, x * 3 + z) : D.add(room, 'pachira_aquatica_01', x, 0.32, z, null, (k || 1.25) * 1.35, null, x + z);
        if (s === 2) D.add(room, 'planter_pot_clay', x, 0, z, null, 0.42, null, 0);
        return e;
    }
    function coins(g, n) {
        const c = D.lathe('coin', [[0, 0.011], [0.028, 0.011], [0.031, 0.013], [0.036, 0.013], [0.038, 0.01], [0.038, 0.003], [0.036, 0], [0, 0]], 22), r = rng(n + 3);
        for (let i = 0; i < 9; i++) { const m = D.mk(c, D.coinMat()), a = r() * 6.3, q = i < 5 ? 0.02 : 0.05 + r() * 0.05; m.position.set(Math.cos(a) * q, i < 5 ? i * 0.0135 : 0.002, Math.sin(a) * q); m.rotation.set(i < 5 ? 0 : (r() - 0.5) * 0.15, r() * 6, i < 5 ? 0 : (r() - 0.5) * 0.15); m.scale.setScalar(1.35); g.add(m); }
    }
    D.coinMat = () => memo('coin!', () => share(M({ color: 0xf0c050, metalness: 1, roughness: 0.32, normalMap: (D.T.brass || {}).nm || null, emissive: 0x4a3000, emissiveIntensity: 0.6 })));
    function keyGeo() {
        return memo('keyg', () => { const L = [], T = (r, t) => clean(new THREE.TorusGeometry(r, t, 10, 24)); L.push([T(0.045, 0.011), [0, 0, 0]], [T(0.024, 0.008), [0.062, 0.02, 0]], [T(0.024, 0.008), [0.062, -0.02, 0]]); const sh = clean(new THREE.CylinderGeometry(0.0095, 0.0095, 0.26, 12)); sh.rotateZ(Math.PI / 2); L.push([sh, [0.2, 0, 0]]); L.push(at(0.03, 0.055, 0.012, 0.31, -0.03, 0, 0.003), at(0.014, 0.04, 0.012, 0.275, -0.024, 0, 0.003), at(0.012, 0.03, 0.022, 0.09, 0, 0, 0.004)); return J(L); });
    }
    function painting(room, list) {
        const pnt = list[2], fr = list[0];
        if (!pnt) return;
        const w = pnt.geometry.parameters.width, h = pnt.geometry.parameters.height, s = pnt.position.x < 0 ? -1 : 1, i = D.pn = ((D.pn || 0) + 1) % Math.max(1, D.P.length);
        const id = i % 2 ? 'fancy_picture_frame_01' : 'fancy_picture_frame_02', g = D.solid(id, 'fr', () => true);
        const e = new THREE.Group(), bb = D.box3(g), z = bb.getSize(new V3());
        const f = D.fit(g, w + 0.24, h + 0.24, 0.07, 0);
        g.children.forEach((m) => { if (/canvas/.test(m.material.name)) m.material = D.picMat(i); });
        e.add(f); e.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2; e.position.set(s * (room.W / 2 - 0.035), pnt.position.y - h / 2 - 0.12, pnt.position.z);
        D.freeze(e); room.group.add(e); wipe(room, list);
    }
    D.picMat = (i) => memo('pic' + i, () => share(M({ map: D.P[i] || null, color: D.P[i] ? 0xffffff : 0x3a2a1c, roughness: 0.42, normalMap: (D.T.jacquard || {}).nm || null, normalScale: new THREE.Vector2(0.35, 0.35) })));
    function tint(e, id, c) { e.traverse((m) => { if (m.isMesh) m.material = memo('tn' + m.material.uuid + c, () => { const q = m.material.clone(); q.color.set(c); return share(q); }); }); }
    function curtain(w, h) {
        return memo('cur' + w + h, () => { const g = new THREE.PlaneGeometry(w, h, 40, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w + 0.5, v = 0.5 - p.getY(i) / h; p.setZ(i, Math.sin(u * 34) * 0.035 * (0.6 + v * 0.6) + Math.sin(u * 13 + v * 2) * 0.018); p.setX(i, p.getX(i) * (1 - 0.16 * Math.sin(v * Math.PI * 0.9))); } g.computeVertexNormals(); g.userData.shared = true; return g; });
    }
    const LAMP = { hot: new Set(['kitchen', 'restroom', 'laundry', 'boiler', 'office', 'broom', 'linen', 'hall-service']) };

    const FIX = {
        shell: shell, door: door, painting: painting,
        wardrobe(room, L, r) { const f = r.face; swap(room, L, D.add(room, 'GothicCabinet_01', r.x, 0, r.z, 1.72, 2.9, 0.98, faceY(f))); },
        locker(room, L, r) {
            const c = L[0].material.color ? L[0].userData.hc : 0x41607a, f = r.face, e = new THREE.Group(), m = D.surf('paint', '#' + hex(c || 0x41607a, 1.5).getHexString(), { rough: 0.7, metal: 0.25 });
            e.add(D.mk(memo('lk', () => J([at(0.78, 2.46, 0.8, -0.015, 1.27, 0, 0.012), at(0.03, 2.34, 0.7, 0.385, 1.27, 0, 0.012), at(0.76, 0.05, 0.78, -0.01, 0.025, 0, 0.004)])), m));
            const sl = D.mk(memo('lks', () => { const q = []; for (let i = 0; i < 6; i++) { q.push(at(0.016, 0.02, 0.36, 0.402, 1.98 + i * 0.055, 0, 0.005), at(0.016, 0.02, 0.36, 0.402, 0.32 + i * 0.055, 0, 0.005)); } return J(q); }), D.mat(0x111114)); e.add(sl);
            const h = D.mk(memo('lkh', () => J([at(0.02, 0.2, 0.05, 0.405, 1.2, 0.25, 0.006), at(0.035, 0.09, 0.02, 0.42, 1.2, 0.25, 0.006)])), D.steel()); e.add(h);
            e.position.set(r.x, 0, r.z); e.rotation.y = f > 0 ? 0 : Math.PI; D.freeze(e); room.group.add(e);
            const tag = L[L.length - 1]; swap(room, L.filter((q) => q !== tag), e); tag.position.x = r.x + f * 0.412; tag.position.y = 2.36; tag.scale.setScalar(0.5);
        },
        bed(room, L, r) { swap(room, L, D.add(room, 'GothicBed_01', r.x, 0, r.z, 2.0, 2.0, 3.0, faceY(r.face))); },
        dresser(room, L, r) {
            const vase = L.find((m) => m.geometry.type === 'CylinderGeometry'), z = vase && vase.position.z;
            const e = drawerSwap(room, L, r, 1.72, 1.02, 0.64);
            if (vase) D.add(room, pickN(room, ['antique_ceramic_vase_01', 'brass_vase_03', 'ceramic_vase_02']), r.x, 1.02, z, null, 0.32, null, 1);
            return e;
        },
        table(room, L, r, a) {
            const big = a[0];
            if (!big) return swap(room, L, D.add(room, 'WoodenTable_01', r.x, 0, r.z, 1.7, 0.92, 1.0, 0));
            const e = D.add(room, 'dining_table', r.x, 0, r.z, 1.5, 0.92, 3.0, 0);
            if (D.box3(D.solid('dining_table')).getSize(new V3()).x > 1.2) { room.group.remove(e); }
            const t = e.parent ? e : D.add(room, 'dining_table', r.x, 0, r.z, 3.0, 0.92, 1.5, 0);
            [-1, 1].forEach((s) => [-0.45, 0.45].forEach((q) => D.add(room, 'dining_chair_02', r.x + s * 1.85, 0, r.z + q, null, 1.12, null, -s * Math.PI / 2 + q * 0.3)));
            [-0.8, 0.8].forEach((q) => D.add(room, 'brass_candleholders', r.x + q, 0.92, r.z, null, 0.42, null, 0, 'c2', (n) => /_0[23]$/.test(n)));
            swap(room, L, t);
        },
        bookshelf(room, L, r) { swap(room, L, casedBooks(room, r, 2.4, 3.4, 0.5, r.x < 0 ? 1 : -1)); },
        couch(room, L, r) {
            const f = r.x < 0 ? 1 : -1, id = pickN(room, ['Sofa_01', 'sofa_02', 'sofa_03']);
            swap(room, L, D.add(room, id, r.x, 0, r.z, 2.35, 0.98, 1.02, faceY(f)));
        },
        plant(room, L) { const p = L[0].position; const e = plant(room, p.x, p.z); swap(room, L, e); },
        crates(room, L) {
            const a = L[0].position, k = pickN(room, [0, 1, 2]);
            const e = D.add(room, k ? 'wooden_crate_01' : 'wooden_crate_02', a.x, 0, a.z, 1.02, 0.9, 1.0, k === 2 ? 0 : Math.PI / 2);
            if (L[1]) D.add(room, k === 1 ? 'cardboard_box_01' : 'wooden_crate_02', L[1].position.x, 0.9, L[1].position.z, 0.72, k === 1 ? 0.5 : 0.55, 0.66, 0.35);
            swap(room, L, e);
        },
        chest(room, L) {
            const a = L[0].position, f = a.x < 0 ? 1 : -1, g = D.parts('treasure_chest'), e = new THREE.Group(), bb = D.box3(D.solid('treasure_chest')), s = bb.getSize(new V3());
            g.scale.set(1.05 / s.x, 0.72 / s.y, 0.74 / s.z); g.position.y = -bb.min.y * g.scale.y; e.add(g); e.rotation.y = 0; e.position.set(a.x, 0, a.z); room.group.add(e);
            swap(room, L, e); e.userData.lid = g.userData.parts.treasure_chest_lid; const it = room.inter[room.inter.length - 1]; if (it && it.kind === 'chest') it.hdLid = e.userData.lid;
        },
        gold(room, L) { const g = L[0]; if (g) { D.strip(g); coins(g, Math.round(g.position.x * 10)); } },
        key(room, L) { const g = L[0]; if (!g) return; const gl = g.children[2]; D.strip(g, (m) => m === gl); const k = D.mk(keyGeo(), D.coinMat()); k.rotation.x = -Math.PI / 2 + 0.12; g.add(k); },
        rug(room, L) { const m = L[0]; if (m) { m.receiveShadow = true; m.position.y = 0.014; const p = m.geometry.parameters; if (p) { const b = new THREE.Mesh(D.bev(p.width, 0.012, p.height, 0.004), D.mat(0x2a1a12)); b.position.set(m.position.x, 0.006, m.position.z); room.group.add(b); } } },
        window(room, L) {
            if (L.length < 4) return;
            const p = L[1].position, s = p.x < 0 ? -1 : 1, z = p.z, x = s * (room.W / 2), e = new THREE.Group(), fc = L[5] && L[5].userData.hc || 0x6a1a1a;
            wipe(room, L);
            const fr = memo('win', () => { const q = [at(0.09, 0.09, 1.72, 0.03, 0.95, 0, 0.012), at(0.09, 0.09, 1.72, 0.03, -0.95, 0, 0.012), at(0.09, 1.9, 0.09, 0.03, 0, 0.8, 0.012), at(0.09, 1.9, 0.09, 0.03, 0, -0.8, 0.012), at(0.06, 1.85, 0.05, 0.035, 0, 0, 0.01), at(0.18, 0.05, 1.9, 0.07, -1.02, 0, 0.015)]; [-0.32, 0.32].forEach((y) => q.push(at(0.05, 0.035, 1.6, 0.035, y, 0, 0.008))); return J(q); });
            e.add(D.mk(fr, D.wood(0x4a2c15, 1.4)));
            const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.86), D.nightMat()); pane.rotation.y = Math.PI / 2; pane.position.x = 0.012; e.add(pane);
            const cg = curtain(0.62, 2.55), cm = D.surf('velvet', '#' + hex(fc, 1.5).getHexString(), { side: 1, rough: 0.95 });
            [-1, 1].forEach((k) => { const c = D.mk(cg, cm); c.rotation.y = Math.PI / 2; c.position.set(0.14, -0.05, k * 0.93); e.add(c); });
            const rod = D.mk(memo('crod', () => { const c = clean(new THREE.CylinderGeometry(0.018, 0.018, 2.7, 12)); c.rotateX(Math.PI / 2); return J([[c, [0, 0, 0]], [D.lathe('fin', [[0, -0.04], [0.03, -0.02], [0.035, 0], [0.03, 0.02], [0, 0.04]], 14), [0, 0, 1.38]], [D.lathe('fin'), [0, 0, -1.38]]]); }), D.brass()); rod.position.set(0.14, 1.24, 0); e.add(rod);
            e.position.set(x, 2.25, z); e.rotation.y = s < 0 ? 0 : Math.PI; D.freeze(e); room.group.add(e);
        },
        clock(room, L) {
            if (L.length < 4) return;
            const a = L[0].position, f = a.x < 0 ? 1 : -1, g = D.parts('vintage_grandfather_clock_01', null), e = new THREE.Group(), bb = D.box3(D.solid('vintage_grandfather_clock_01')), s = bb.getSize(new V3()), k = 2.5 / s.y;
            g.scale.setScalar(k); g.position.y = -bb.min.y * k; e.add(g); e.rotation.y = faceY(f); e.position.set(a.x, 0, a.z); room.group.add(e);
            const pend = room.clock && room.clock.pend; swap(room, L.filter((m) => m !== pend), e);
            if (pend) { pend.geometry = D.lathe('pend', [[0, 0.01], [0.05, 0.008], [0.062, 0], [0.05, -0.008], [0, -0.01]], 20); pend.material = D.brass(); pend.rotation.z = Math.PI / 2; pend.position.x = a.x + f * 0.13; pend.position.y = 1.05; }
        },
        chairs(room, L) {
            for (let i = 0; i + 5 < L.length; i += 6) { const a = L[i].position, s = Math.sign(L[i + 1].position.x - a.x) || 1; swap(room, L.slice(i, i + 6), D.add(room, 'dining_chair_02', a.x, 0, a.z, null, 1.08, null, -s * Math.PI / 2)); }
        },
        endtable(room, L) {
            if (L.length < 3) return;
            const a = L[0].position, sh = L[2], l = room.lamps[room.lamps.length - 1];
            swap(room, [L[0], L[1]], D.add(room, 'side_table_01', a.x, 0, a.z, 0.6, 0.7, 0.6, faceY(a.x < 0 ? 1 : -1)));
            const b = D.mk(D.lathe('tlb', [[0, 0], [0.085, 0], [0.09, 0.012], [0.05, 0.03], [0.02, 0.05], [0.035, 0.09], [0.062, 0.14], [0.05, 0.2], [0.018, 0.25], [0.012, 0.36], [0, 0.36]]), D.brass()); b.position.set(a.x, 0.7, a.z); room.group.add(b);
            sh.geometry = D.lathe('tls', [[0.2, -0.12], [0.196, -0.11], [0.12, 0.12], [0.116, 0.125]], 28); sh.material = D.shadeMat(); sh.position.y = 1.13; sh.userData.noBatch = true;
            if (l) { l.hb = 0.02; l.halo.scale.setScalar(0.5); l.y = 1.2; }
        },
        counter(room, L, r) {
            const wood = L[0].userData.hc === 0x6b4423, f = r.x < 0 ? 1 : -1, ds = lastDrawers(room, L), e = new THREE.Group();
            const m = wood ? D.wood(0x6b4423) : D.surf('steel', '#b9bec2', { metal: 0.9, rough: 0.6 });
            e.add(D.mk(memo('cnt', () => J([at(0.86, 0.84, 2.4, 0, 0.52, 0, 0.008), at(0.76, 0.1, 2.3, -0.03, 0.05, 0, 0.004), at(0.02, 0.74, 0.03, 0.435, 0.52, 0, 0.004)])), m));
            e.add(D.mk(D.bev(0.96, 0.045, 2.46, 0.014), wood ? D.surf('marble', '#ffffff', { rough: 0.35 }) : D.steel(0xd0d4d8))); e.children[1].position.y = 0.962;
            e.position.set(r.x, 0, r.z); e.rotation.y = f > 0 ? 0 : Math.PI; D.freeze(e); room.group.add(e);
            const keep = new Set(ds.map((q) => q.mesh));
            ds.forEach((q) => { q.mesh.geometry = D.bev(0.05, 0.3, 0.98, 0.01); q.mesh.position.y = 0.72; q.mesh.material = m; q.mesh.userData.noBatch = true; const h = D.mk(memo('pull', () => D.tube('pul', [[0, 0, -0.12], [0.035, 0, -0.1], [0.035, 0, 0.1], [0, 0, 0.12]], 0.008)), wood ? D.brass() : D.steel()); h.rotation.y = f > 0 ? 0 : Math.PI; h.position.set(f * 0.025, 0, 0); q.mesh.add(h); });
            swap(room, L.filter((q) => !keep.has(q)), e);
            const it = pickN(room, wood ? ['brass_pot_01', 'long_life_food', 'CashRegister_01'] : ['brass_pot_01', 'brass_pan_01', 'long_life_food']);
            const hh = { brass_pot_01: 0.24, brass_pan_01: 0.07, long_life_food: 0.24, CashRegister_01: 0.42 }[it];
            D.add(room, it, r.x - f * 0.12, 0.985, r.z + 0.6 * (r.z % 1 > 0.5 ? 1 : -1), null, hh, null, faceY(f));
        },
        tallhide(room, L, r, a) {
            const lab = a[0] || '', w = a[3] || 0.9, f = r.face, e = new THREE.Group();
            if (/crate/.test(lab)) { return swap(room, L, D.add(room, 'wooden_crate_01', r.x, 0, r.z, 1.0, 2.5, w, 0)); }
            if (/coat|closet/.test(lab)) return swap(room, L, D.add(room, /coat/.test(lab) ? 'vintage_cabinet_01' : 'GothicCabinet_01', r.x, 0, r.z, 1.15, 2.6, w, faceY(f)));
            const fr = /fridge/.test(lab), m = fr ? D.surf('steel', '#d4d8dc', { metal: 0.92, rough: 0.55 }) : D.surf('paint', '#8fa3ad', { rough: 0.7, metal: 0.15 });
            e.add(D.mk(memo('th' + w + fr, () => J([at(w - 0.06, 2.6, 0.92, -0.03, 1.3, 0, 0.02), at(0.06, fr ? 2.42 : 2.2, 0.84, w / 2 - 0.03, 1.32, 0, 0.022), at(w - 0.1, 0.08, 0.86, -0.03, 0.04, 0, 0.004)])), m));
            e.add(D.mk(memo('thh' + w, () => D.tube('thh' + w, [[w / 2, 0.95, 0.3], [w / 2 + 0.06, 1.0, 0.3], [w / 2 + 0.06, 1.55, 0.3], [w / 2, 1.6, 0.3]], 0.014)), D.steel()));
            e.position.set(r.x, 0, r.z); e.rotation.y = f > 0 ? 0 : Math.PI; D.freeze(e); room.group.add(e); swap(room, L, e);
        },
        lamp(room, L) {
            const g = L[0], l = room.lamps[room.lamps.length - 1];
            if (!g || !l) return;
            const hot = LAMP.hot.has(room.theme) || /Locker|Storage|Pantry|Meat/.test(room.title || ''), big = room.kind === 'lobby' || room.theme === 'ballroom';
            const id = hot ? 'hanging_industrial_lamp' : big || room.n % 3 === 0 ? 'Chandelier_02' : room.n % 3 === 1 ? 'lantern_chandelier_01' : 'Chandelier_03';
            D.strip(g, (m) => m === l.halo || m === l.mesh);
            if (l.cone) { g.remove(l.cone); l.cone = null; }
            l.mesh.visible = false; l.mesh.geometry = D.none();
            const h = big ? 1.5 : hot ? 0.95 : 1.15, s = D.solid(id), e = D.fit(s, null, h, null, room.n * 0.7);
            const bulbs = new THREE.Group(), warm = D.glow(14, 8.2, 3.6);
            s.children.slice().forEach((m) => { m.castShadow = false; if (/bulb|_lamp$/.test(m.material.name) && !/industrial/.test(m.material.name)) { m.material = warm; l.bulb = m; } });
            if (hot || id === 'Chandelier_03') { const b = new THREE.Mesh(memo('blb', () => { const q = clean(new THREE.SphereGeometry(0.045, 14, 10)); return q; }), D.glow(16, 10, 5)); b.position.y = hot ? -h + 0.17 : -h * 0.62; g.add(b); l.bulb = b; b.userData.noBatch = true; if (!hot) { b.scale.setScalar(0.5); } }
            e.traverse((m) => { if (m.isMesh && !m.material.isMeshBasicMaterial) m.material = memo('dim' + m.material.uuid, () => { const q = m.material.clone(); q.color.multiplyScalar(0.36); q.normalMap = null; q.roughness = Math.max(q.roughness, 0.9); q.emissive.setHex(0); return share(q); }); });
            e.position.y = -h; g.add(e); D.freeze(e);
            g.userData.noBatch = true; g.traverse((m) => { m.userData.noBatch = true; m.userData.hdSet = true; m.castShadow = false; });
            l.halo.position.y = -h * 0.6; l.halo.scale.setScalar(big ? 3 : 2); l.hb = 0.035; l.y = 4.4 - h * (hot ? 0.95 : 0.8);
        },
        sconce(room, L) {
            const g = L[0], l = room.lamps[room.lamps.length - 1];
            if (!g || !l) return;
            const s = g.position.x < 0 ? 1 : -1, sh = l.mesh;
            D.strip(g, (m) => m === l.halo || m === sh);
            const pl = D.mk(D.lathe('scp', [[0, 0.03], [0.03, 0.028], [0.045, 0.018], [0.07, 0.012], [0.075, 0]], 24), D.brass()); pl.rotation.z = -s * Math.PI / 2; pl.scale.set(1.9, 1, 1); pl.position.x = -s * 0.1; g.add(pl);
            const ar = D.mk(D.tube('sca', [[0, 0, 0], [0.09, -0.07, 0], [0.18, -0.06, 0], [0.2, 0.02, 0]], 0.009), D.brass()); ar.position.x = -s * 0.09; ar.rotation.y = s > 0 ? 0 : Math.PI; g.add(ar);
            const cup = D.mk(D.lathe('scc', [[0, 0], [0.02, 0.002], [0.034, 0.02], [0.036, 0.032], [0.014, 0.034], [0.014, 0.1], [0, 0.1]], 18), D.brass()); cup.position.set(s * 0.11, 0.0, 0); g.add(cup);
            sh.geometry = D.lathe('scs', [[0.115, -0.08], [0.112, -0.078], [0.07, 0.075], [0.068, 0.078]], 26); sh.material = D.shadeMat(); sh.position.set(s * 0.11, 0.13, 0); sh.userData.noBatch = true;
            l.halo.position.set(s * 0.11, 0.12, 0); l.halo.scale.setScalar(0.6); l.hb = 0.03; l.x = g.position.x + s * 0.32; l.y = 2.5;
            g.traverse((m) => { m.castShadow = false; m.userData.noBatch = true; m.userData.hdSet = true; });
        }
    };
    D.nightMat = () => memo('night', () => {
        const c = document.createElement('canvas'); c.width = 128; c.height = 160; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 0, 160);
        l.addColorStop(0, '#0b1626'); l.addColorStop(0.6, '#1c2c44'); l.addColorStop(1, '#070b12'); g.fillStyle = l; g.fillRect(0, 0, 128, 160);
        const r = rng(9); g.fillStyle = '#05070b'; for (let i = 0; i < 26; i++) { const x = r() * 128, h = 20 + r() * 70; g.beginPath(); g.moveTo(x - 9 - r() * 8, 160); g.lineTo(x, 160 - h); g.lineTo(x + 9 + r() * 8, 160); g.fill(); }
        g.fillStyle = 'rgba(190,210,235,.35)'; for (let i = 0; i < 130; i++) { g.fillRect(r() * 128, r() * 160, 0.7, 1 + r() * 3); }
        const t = new THREE.CanvasTexture(c); t.userData = { shared: true };
        return share(M({ color: 0x20262e, roughness: 0.06, metalness: 0, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.75 }));
    });
    D.fix = function (type, room, list, r, a) {
        const f = FIX[type];
        if (!f || !list.length) return;
        try { f(room, list, r, a || []); } catch (e) { console.warn('HD ' + type, e); }
    };
    D.FIX = FIX; D.util = { memo, J, at, clean, hex, rng, faceY, wipe, swap, share, M, plant, coins, keyGeo, casedBooks, curtain, tint };

    D.box = function (m, w, h, d, color, em) {
        m.geometry = D.bev(w, h, d); m.material = D.mat(color, em); m.userData.hc = color;
    };
    D.finish = function (room) {
        D.queue(room.group);
        room.group.traverse((o) => {
            if (!o.isMesh || o.userData.hdSet) return;
            const m = o.material; o.userData.hdSet = true;
            o.receiveShadow = true;
            if (m && !Array.isArray(m)) o.castShadow = o.castShadow || !(m.transparent || m.isMeshBasicMaterial || m.userData.noCast || o.userData.trim || room.slab && room.slab.indexOf(o) >= 0 || (o.geometry.type === 'PlaneGeometry'));
            if (o.parent && o.parent.userData.lampG) o.castShadow = false;
        });
    };

    // light rig
    const L = { probe: null, sh: null, last: [], env: 0, room: null, face: 6, sig: '' };
    D.enter = function (h) {
        H = h; const r = h.renderer, s = h.scene; D.S = h.S; D.cam = h.camera; D.pool = h.pool;
        L.keep = { phys: r.physicallyCorrectLights, sm: r.shadowMap.enabled, ty: r.shadowMap.type, env: s.environment, lam: THREE.MeshLambertMaterial };
        r.physicallyCorrectLights = true; r.shadowMap.enabled = D.lv >= 2; r.shadowMap.type = THREE.PCFShadowMap;
        THREE.MeshLambertMaterial = class extends THREE.MeshStandardMaterial { constructor(p) { p = Object.assign({}, p); const e = p.emissive; super({ roughness: 0.62, metalness: 0 }); delete p.shininess; delete p.specular; this.setValues(p); } };
        D.aniso = Math.min(8, r.capabilities.getMaxAnisotropy());
        L.lp = new THREE.LightProbe(); s.add(L.lp);
        L.room = null; L.env = 0; L.sig = '';
        redo(s); document.body.classList.add('hd-on');
        D.F.bad = false;
    };
    D.leave = function () {
        if (!H) return;
        const r = H.renderer, s = H.scene, k = L.keep;
        r.physicallyCorrectLights = k.phys; r.shadowMap.enabled = k.sm; r.shadowMap.type = k.ty; s.environment = k.env; THREE.MeshLambertMaterial = k.lam;
        s.remove(L.lp); redo(s); document.body.classList.remove('hd-on'); D.F.reset(); H = null;
    };
    function redo(s) { s.traverse((o) => { const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => { x.needsUpdate = true; }); }); }
    D.lightSetup = function (pool) {
        pool.forEach((l, i) => {
            l.decay = 2; l.distance = 17; l.userData.k = 0; l.userData.lamp = null;
            if (i < 2 && D.lv >= 2) { l.castShadow = true; l.shadow.mapSize.set(512, 512); l.shadow.camera.near = 0.12; l.shadow.camera.far = 17; l.shadow.bias = -0.004; l.shadow.normalBias = 0.03; l.shadow.radius = 2.6; l.shadow.autoUpdate = false; l.shadow.needsUpdate = true; }
        });
        const sp = H.spot(); if (sp) { sp.decay = 2; sp.distance = 34; sp.angle = 0.46; sp.penumbra = 0.85; if (D.lv >= 2) { sp.castShadow = true; sp.shadow.mapSize.set(1024, 1024); sp.shadow.camera.near = 0.2; sp.shadow.bias = -0.0015; sp.shadow.normalBias = 0.02; sp.shadow.radius = 1.6; sp.shadow.autoUpdate = false; } }
        const li = H.lighter(); if (li) { li.decay = 2; li.distance = 14; }
        const fx = H.fx(); if (fx) { fx.decay = 2; fx.distance = 26; }
    };
    const C = new THREE.Color(), dir = new V3();
    let fr = 0;
    D.lights = function (pool, now) {
        const S = H.S, cam = H.camera.position, dt = Math.min(0.1, Math.max(0.001, now - (L.t || now))); L.t = now; fr++; D.root = S.root; D.tick(dt);
        const cand = [];
        for (let n = S.cur - 1; n <= S.cur + 1; n++) {
            const r = S.rooms[n];
            if (!r || !r.group.visible || r.dark) continue;
            r.lamps.forEach((l) => { if (!l.broken && l.base > 0) { const d = Math.hypot(l.x - cam.x, l.z - cam.z); cand.push({ l: l, d: d + (n === S.cur ? 0 : 4) + (l.sconce ? 1.5 : 0) }); } });
        }
        cand.sort((a, b) => a.d - b.d);
        const top = cand.slice(0, pool.length).map((c) => c.l), big = cand.filter((c) => !c.l.sconce).slice(0, 2).map((c) => c.l), wantOf = new Set(top);
        const held = new Set();
        pool.forEach((p, i) => { const c = p.userData.lamp, ok = c && !c.broken && (i < 2 ? big.indexOf(c) >= 0 : wantOf.has(c) && big.indexOf(c) < 0); if (ok) held.add(c); else p.userData.drop = true; });
        const dyn = S.ents.length || S.chase && S.chase.phase !== 'done' || isLive(S);
        pool.forEach((p, i) => {
            const u = p.userData;
            if (u.drop) {
                u.k -= dt * 5;
                if (u.k <= 0 || !u.lamp) { u.k = 0; u.drop = false; const nx = (i < 2 ? big : top.filter((l) => big.indexOf(l) < 0)).find((l) => !held.has(l)); u.lamp = nx || null; if (nx) { held.add(nx); p.position.set(nx.x, nx.y, nx.z); if (p.castShadow) p.shadow.needsUpdate = true; } }
            } else u.k = Math.min(1, u.k + dt * 4);
            const l = u.lamp;
            if (!l) { p.intensity = 0; return; }
            p.position.set(l.x, l.y, l.z);
            let k = l.base;
            if (S.flicker > 0 && !(Math.sin(S.time * 47 + i * 5.1) + Math.sin(S.time * 23.3 + i) > 0.4)) k *= 0.05;
            if (S.tint) C.setHex(S.tint).convertSRGBToLinear(); else if (l.col) C.setHex(l.col).convertSRGBToLinear().lerp(new THREE.Color(1, 0.74, 0.46), 0.25); else C.setRGB(1, 0.7, 0.4);
            p.color.copy(C); p.intensity = k * u.k * (l.sconce ? 15 : 27) * D.gain * (S.rooms[S.cur] && S.rooms[S.cur].isCaf ? 0.6 : 1);
            if (p.castShadow && dyn && (fr + i) % (i ? 6 : 3) === 0 && Math.hypot(l.x - cam.x, l.z - cam.z) < 14) p.shadow.needsUpdate = true;
        });
        const P = S.P, eq = H.equipped(), d = H.lookDir(), hid = !!P.hidden, li = H.lighter(), sp = H.spot(), fx = H.fx();
        li.position.set(cam.x + d.x * 0.45 - d.z * 0.2, cam.y - 0.12, cam.z + d.z * 0.45 + d.x * 0.2);
        li.color.setRGB(1, 0.56, 0.22);
        li.intensity = eq === 'lighter' && !hid ? 4.6 + Math.sin(S.time * 9) * 0.35 + Math.sin(S.time * 23.7) * 0.25 : 0;
        const on = S.flashOn && eq === 'flashlight' && S.battery > 0 && !hid;
        sp.position.set(cam.x - d.z * 0.22, cam.y - 0.16, cam.z + d.x * 0.22);
        sp.target.position.set(cam.x + d.x * 12, cam.y + d.y * 12, cam.z + d.z * 12);
        sp.color.setRGB(1, 0.9, 0.74); sp.intensity = on ? 260 * (S.battery < 12 ? 0.55 + Math.sin(S.time * 31) * 0.2 : 1) : 0;
        if (sp.castShadow && on) sp.shadow.needsUpdate = true;
        if (fx && fx.intensity !== fx.userData.v) { fx.intensity *= 34; fx.userData.v = fx.intensity; }
        H.ambient.color.setRGB(0.8, 0.85, 1); H.ambient.intensity = 0.022 * D.gain;
        probe(S, top);
    };
    D.gain = 2.6;
    const isLive = (S) => { const r = S.rooms[S.cur]; return !!(r && (r.kind === 'library' || r.kind === 'cafeteria' || r.kind === 'boss' || r.hub)); };
    D.dirty = function () { if (!H) return; H.pool().forEach((p) => { if (p.castShadow) p.shadow.needsUpdate = true; }); L.sig = ''; };
    function probe(S, top) {
        const r = S.rooms[S.cur], sh = L.lp.sh.coefficients;
        if (!r) return;
        let lit = 0; H.pool().forEach((p) => { if (p.userData.lamp) lit += p.intensity; });
        const full = L.lit || 1;
        sh[0].set(L.env ? clamp(lit / full, 0.04, 1.3) * 1.7 : 0, r.kind === 'library' || r.kind === 'cafeteria' ? 0 : 1, 0);
        sh[1].set(-r.W / 2, 0, r.z1); sh[2].set(r.W / 2, r.H || 4.4, r.z0);
        const sig = S.cur + '|' + r.lamps.filter((l) => l.broken).length + (r.dark ? 'd' : '') + (S.tint || 0);
        if (sig !== L.sig && L.face >= 6 && !(S.flicker > 0) && H.pool().every((p) => !p.userData.lamp || p.userData.k > 0.95)) { L.sig = sig; L.face = 0; L.lit2 = 0; }
        if (L.face >= 6) return;
        const R = H.renderer;
        if (!L.rt) {
            L.rt = new THREE.WebGLCubeRenderTarget(D.lv >= 2 ? 128 : 64, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false });
            L.cam = new THREE.CubeCamera(0.15, 45, L.rt); L.cam.renderTarget = L.rt;
            L.pm = new THREE.PMREMGenerator(R);
            const al = L.pm._allocateTargets; let hold = null; L.pm._allocateTargets = function (t) { return hold || (hold = al.call(this, t)); };
        }
        const z = clamp(H.camera.position.z, r.z1 + 3, r.z0 - 3), zc = r.D > 26 ? z : (r.z0 + r.z1) / 2;
        if (L.face === 0) { L.pos = new V3((r.entryX + r.doorX || 0) / 3, 1.75, zc); L.cam.position.copy(L.pos); L.cam.updateMatrixWorld(true); L.lit2 = lit; }
        const keep = R.getRenderTarget(), fog = H.scene.fog, x0 = sh[0].x, y0 = sh[0].y, wasE = H.scene.environment;
        sh[0].x = L.env && L.room === S.cur ? 0.45 : 0; sh[0].y = 0;
        const hide = []; (S.ents || []).forEach((e) => { if (e.mesh && e.mesh.visible) { hide.push(e.mesh); e.mesh.visible = false; } });
        const step = L.env ? 1 : 6;
        const cams = L.cam.children, se = R.shadowMap.autoUpdate; H.scene.fog = null;
        for (let i = 0; i < step && L.face < 6; i++, L.face++) { R.setRenderTarget(L.rt, L.face); R.clear(); R.render(H.scene, cams[L.face]); }
        H.scene.fog = fog; hide.forEach((m) => { m.visible = true; }); sh[0].x = x0; sh[0].y = y0;
        if (L.face >= 6) { const t = L.pm.fromCubemap(L.rt.texture); H.scene.environment = t.texture; L.env = 1; L.room = S.cur; L.lit = Math.max(0.5, L.lit2); sh[3].copy(L.pos); }
        R.setRenderTarget(keep);
    }
    D.L = L;
})();
