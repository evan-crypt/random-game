(function () {
    'use strict';
    const D = window.DHD;
    if (!D) return;
    const T = THREE, V3 = T.Vector3, U = D.util, memo = U.memo, share = U.share, M = U.M, J = U.J, at = U.at, PI = Math.PI;
    const near = (a, b) => Math.abs(a - b) < 0.012;
    const mk = (g, m) => D.mk(g, m);
    const put = (p, o, x, y, z, ry) => { o.position.set(x || 0, y || 0, z || 0); if (ry) o.rotation.y = ry; p.add(o); return o; };
    const pull = (L, c, w, h, d) => L.filter((m) => m.userData.hc === c && m.parent && (w == null || near(m.userData.sz[0], w)) && (h == null || near(m.userData.sz[1], h)) && (d == null || near(m.userData.sz[2], d)));
    const geoOf = (L, t, f) => L.filter((m) => m.isMesh && m.geometry && m.geometry.type === t && m.parent && (!f || f(m.geometry.parameters, m)));
    const gone = (l) => l.forEach((m) => m.parent && m.parent.remove(m));
    function into(m, e, dy) {
        m.geometry = D.none(); m.userData.noBatch = true; e.position.y += dy === undefined ? -(m.userData.sz ? m.userData.sz[1] / 2 : 0) : dy;
        m.add(e); return e;
    }
    const model = (id, w, h, d, ry, key, want) => D.fit(D.solid(id, key, want), w, h, d, ry);
    const uvBox = (w, h, d) => memo('uvb' + [w, h, d].map((v) => v.toFixed(2)), () => {
        const g = new T.BoxGeometry(w, h, d), u = g.attributes.uv, n = g.attributes.normal, p = g.attributes.position;
        for (let i = 0; i < u.count; i++) { const ax = Math.abs(n.getX(i)) > 0.5 ? 0 : Math.abs(n.getY(i)) > 0.5 ? 1 : 2; u.setXY(i, (ax === 0 ? p.getZ(i) : p.getX(i)) / 3.5, (ax === 1 ? p.getZ(i) : p.getY(i)) / 3.5); }
        g.userData.shared = true; return g;
    });
    const wallMat = (c) => D.surf('wall', '#' + U.hex(c, 1.75).getHexString(), { bump: 0.8 });
    const lin = (c, r) => D.surf('fabric', c, { rough: r || 0.95, side: 1 });

    // small makes
    const vaseG = () => D.lathe('trophy', [[0, 0], [0.055, 0], [0.058, 0.02], [0.03, 0.035], [0.014, 0.06], [0.012, 0.09], [0.03, 0.105], [0.075, 0.15], [0.092, 0.21], [0.098, 0.27], [0.094, 0.272], [0.085, 0.21], [0.06, 0.155], [0, 0.13]], 36);
    const earG = () => D.tube('ear', [[0.085, 0.25, 0], [0.13, 0.25, 0], [0.135, 0.2, 0], [0.1, 0.16, 0], [0.07, 0.155, 0]], 0.007);
    const cupOf = (ok) => { const g = new T.Group(), m = ok ? D.brass() : D.steel(0x6a665e); g.add(mk(vaseG(), m), mk(earG(), m)); const e = mk(earG(), m); e.rotation.y = PI; g.add(e); return g; };
    const bell = () => { const g = new T.Group(); g.add(mk(D.lathe('bellb', [[0, 0], [0.085, 0], [0.088, 0.012], [0.08, 0.02], [0, 0.022]]), D.wood(0x2a160a))); g.add(mk(D.lathe('bell', [[0.074, 0.028], [0.072, 0.045], [0.058, 0.07], [0.03, 0.086], [0.008, 0.09], [0.008, 0.1], [0.013, 0.104], [0.01, 0.112], [0, 0.113]]), D.brass())); return g; };
    const bulbs = (e, n, r, y) => { for (let k = 0; k < n; k++) { const b = mk(D.lathe('flb', [[0, 0], [0.012, 0.01], [0.016, 0.03], [0.01, 0.055], [0, 0.075]], 12), D.glow(9, 6, 3)), a = k / n * 6.283; b.position.set(Math.cos(a) * r, y, Math.sin(a) * r); b.castShadow = false; e.add(b); } };
    D.dripG = (w, h, s) => memo('drp' + [w, h].map((v) => v.toFixed(1)) + (s % 5), () => {
        const r = U.rng(s + 5), n = Math.max(2, Math.round(w / 0.12)), P = [], I = [], col = [], N = n * 10; const pk = [];
        for (let i = 0; i <= n; i++) pk.push([(i + 0.2 + r() * 0.6) / (n + 1), h * (0.35 + r() * 0.65), 0.05 + r() * 0.05]);
        for (let i = 0; i <= N; i++) { const u = i / N; let l = h * 0.14 * (1 + 0.5 * Math.sin(u * 9 + s)); pk.forEach((k) => { const q = Math.abs(u - k[0]) * w; if (q < k[2]) l = Math.max(l, k[1] * Math.pow(1 - Math.pow(q / k[2], 2.2), 0.3)); }); col.push(l); }
        const rows = 14, t = 0.02;
        for (let i = 0; i <= N; i++) for (let j = 0; j <= rows; j++) { const v = j / rows, y = h / 2 - v * col[i], e = Math.min(1, Math.min(i, N - i) / 4), b = Math.min(1, (1 - v) * 6); P.push((i / N - 0.5) * w, y, t * (0.25 + 0.75 * e) * Math.sqrt(b) * (0.5 + Math.min(1.2, col[i] / h * 1.3) * (0.7 + 0.5 * v))); }
        for (let i = 0; i < N; i++) for (let j = 0; j < rows; j++) { const a = i * (rows + 1) + j, b = a + rows + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array(P.length / 3 * 2), 2)); g.setIndex(I); g.computeVertexNormals(); g.userData.shared = true; return g;
    });
    const tar2 = () => memo('tar2', () => { const m = D.tarMat().clone(); m.side = T.DoubleSide; return share(m); });
    function tarDrips(room, L) {
        L.filter((m) => m.parent && m.userData.sz && [0x060606, 0x050505].indexOf(m.userData.hc) >= 0 && Math.min(m.userData.sz[0], m.userData.sz[2]) <= 0.06).forEach((m, i) => {
            const s = m.userData.sz, side = s[0] < s[2], w = Math.max(s[0], s[2]);
            m.geometry = D.dripG(w * 1.5, s[1], i); m.material = tar2(); m.castShadow = false;
            if (side) m.rotation.y = m.position.x < 0 ? PI / 2 : -PI / 2;
        });
    }
    const tarArm = (len) => { const g = D.solid('arms', 'open', (q) => q === 'open'); g.children.forEach((q) => { q.material = D.tarMat(); }); const e = new T.Group(); g.scale.set(1.9, 1.9, len / 0.42); e.add(g); return e; };
    const plank = (e, w, h, d, x, y, z, rz, ry) => { const p = mk(D.bev(w, h, d), D.wood(0x7a5a2a, 1.1)); p.position.set(x, y, z); p.rotation.set(0, ry || 0, rz || 0); e.add(p); };
    function crateRow(m) {
        const s = m.userData.sz, e = new T.Group(), r = U.rng(Math.round(s[0] * 91)); let x = -s[0] / 2;
        while (x < s[0] / 2 - 0.12) {
            const w = Math.min(s[0] / 2 - x, 0.95 + r() * 0.35), id = r() < 0.5 ? 'wooden_crate_01' : 'wooden_crate_02'; let y = 0;
            for (let k = 0; k < 2; k++) { const h = Math.min(s[1] - y, k ? 1.0 + r() * 0.25 : 1.1 + r() * 0.15); put(e, model(id, w - 0.03, h - 0.01, s[2] * 0.96, 0), x + w / 2, y, (r() - 0.5) * 0.1); y += h; }
            x += w;
        }
        plank(e, Math.min(s[0], 2.6), 0.16, 0.035, 0, 1.0 + r() * 0.6, s[2] / 2 + 0.06, (r() - 0.5) * 0.3); plank(e, Math.min(s[0], 2.2), 0.14, 0.035, 0, 0.6 + r() * 0.4, s[2] / 2 + 0.1, (r() - 0.5) * 0.6);
        into(m, e);
    }
    function clutter(m, i) {
        const s = m.userData.sz, k = i % 4, w = s[0], h = s[1], d = s[2];
        into(m, k === 0 ? model('wooden_crate_02', w, h, d, 0) : k === 1 && h < 1.3 ? model('vintage_suitcase', w * 0.96, h, d, 0) : k === 2 ? model('wooden_crate_01', w, h, d, 0) : model('cardboard_box_01', w, h, d, 0));
    }
    const column = (s, h, key) => memo('col' + s + h, () => {
        const g = new T.CylinderGeometry(s / 2 * 0.88, s / 2 * 0.98, h - 0.5, 72, 8, true), p = g.attributes.position;
        for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), f = 1 - 0.045 * Math.pow(Math.abs(Math.sin(a * 9)), 0.7); p.setX(i, p.getX(i) * f); p.setZ(i, p.getZ(i) * f); }
        const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 1.6, u.getY(i) * 2.4); g.computeVertexNormals(); return U.clean(g);
    });
    const torus = (r, y, k) => D.lathe('trs' + r + y, [[r * 0.86, y - k], [r * 1.0, y - k * 0.7], [r * 1.06, y], [r * 1.0, y + k * 0.7], [r * 0.86, y + k]], 48);
    function pillars(L, c, cs) {
        const st = D.surf('marble', '#cbbfa8', { rough: 0.5 });
        pull(L, c).filter((m) => m.userData.sz[1] > 4 && m.userData.sz[0] < 1).forEach((m) => { const s = m.userData.sz[0], h = m.userData.sz[1], e = new T.Group(); put(e, mk(column(s, h), st), 0, 0, 0); put(e, mk(torus(s / 2, 0, 0.07), st), 0, -h / 2 + 0.3, 0); put(e, mk(torus(s / 2 * 0.92, 0, 0.05), st), 0, h / 2 - 0.31, 0); into(m, e, 0); });
        pull(L, 0x3e352f).forEach((m) => { m.material = st; });
    }

    const TH = {
        kitchen(room, L) {
            pull(L, 0x2a2a30, 1.0, 0.95, 1.6).forEach((m) => { const f = m.position.x < 0 ? 1 : -1; into(m, model('electric_stove', 1.5, 0.98, 0.96, f * PI / 2)); });
            geoOf(L, 'CircleGeometry').forEach((m) => { m.material = memo('coil', () => share(new T.MeshBasicMaterial({ color: new T.Color(2.4, 0.35, 0.05), transparent: true, opacity: 0.5, depthWrite: false }))); m.geometry = new T.RingGeometry(0.02, 0.11, 28); m.position.y = 0.995; m.userData.noBatch = true; });
            geoOf(L, 'CylinderGeometry').forEach((m) => {
                const p = m.position, pot = p.y < 2; m.parent.remove(m);
                if (pot) { D.add(room, 'brass_pot_01', p.x, 0.985, p.z, null, 0.27, null, 1); return; }
                const e = D.solid('brass_pan_01'), g = D.fit(e, null, null, null, p.z), w = new T.Group(); const s = D.box3(e).getSize(new V3()), k = 0.52 / Math.max(s.x, s.z); g.scale.setScalar(k); g.rotation.set(PI / 2, 0, p.z % 1); w.add(g); w.position.copy(p); room.group.add(w);
                const r = mk(D.tube('hook', [[0, 0, 0], [0, 0.55, 0], [0, 0.95, 0]], 0.006), D.steel()); r.position.set(p.x, p.y, p.z); room.group.add(r);
            });
        },
        ballroom(room, L) {
            const b = pull(L, 0x111114, 1.6)[0];
            if (b) {
                const f = b.position.x < 0 ? 1 : -1, e = new T.Group(), blk = memo('lacq', () => share(M({ color: 0x060607, roughness: 0.07 }))), g = new T.Group();
                const sh = memo('pianoS', () => { const s = new T.Shape(); s.moveTo(-0.72, 0.74); s.lineTo(0.72, 0.74); s.lineTo(0.72, 0.3); s.bezierCurveTo(0.72, -0.2, 0.28, -0.1, 0.18, -0.5); s.bezierCurveTo(0.05, -0.95, -0.72, -1.0, -0.72, -0.4); s.lineTo(-0.72, 0.74); const mk2 = (h) => { const q = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 3, curveSegments: 24 }); q.rotateX(PI / 2); q.userData.shared = true; return q; }; return [mk2(0.3), mk2(0.018)]; });
                put(g, mk(sh[0], blk), 0, 0.98, 0); const lid = mk(sh[1], blk); lid.rotation.z = 0.55; put(g, lid, -0.1, 1.38, 0); put(g, mk(D.tube('lidp', [[0, 0, 0], [0, 0.4, 0], [0.02, 0.78, 0]], 0.009), blk), 0.55, 0.98, -0.02);
                put(g, mk(D.bev(1.44, 0.07, 0.3), blk), 0, 0.7, -0.84);
                put(g, mk(memo('wkeys', () => { const l = []; for (let i = 0; i < 52; i++) l.push(at(0.0232, 0.02, 0.15, -0.616 + i * 0.0242, 0, 0, 0.002)); return J(l); }), memo('ivory', () => share(M({ color: 0xe8e0cc, roughness: 0.25 })))), 0, 0.745, -0.86);
                put(g, mk(memo('bkeys', () => { const l = []; for (let i = 0; i < 51; i++) if ([1, 4].indexOf(i % 7) < 0) l.push(at(0.012, 0.02, 0.095, -0.604 + i * 0.0242, 0, 0, 0.003)); return J(l); }), blk), 0, 0.765, -0.83);
                put(g, mk(D.bev(1.0, 0.26, 0.02), blk), 0, 1.12, -0.56).rotation.x = -0.25;
                const lg = D.lathe('pleg', [[0, 0], [0.03, 0], [0.032, 0.04], [0.05, 0.08], [0.036, 0.14], [0.044, 0.4], [0.07, 0.6], [0.075, 0.68], [0, 0.69]]); [[-0.6, -0.55], [0.6, -0.55], [-0.35, 0.72]].forEach((q) => put(g, mk(lg, blk), q[0], 0, q[1]));
                put(g, mk(memo('pedl', () => J([at(0.24, 0.05, 0.08, 0, 0.13, 0, 0.01), at(0.03, 0.55, 0.03, -0.09, 0.4, 0), at(0.03, 0.55, 0.03, 0.09, 0.4, 0)])), blk), 0, 0, -0.35); put(g, mk(memo('ped2', () => J([-0.07, 0, 0.07].map((x) => at(0.022, 0.012, 0.12, x, 0.11, -0.05, 0.004)))), D.brass()), 0, 0, -0.35);
                put(g, model('Ottoman_01', 0.8, 0.46, 0.4, 0), 0, 0, -1.3); g.rotation.y = f > 0 ? -PI / 2 : PI / 2; e.add(g); into(b, e);
                gone(pull(L, 0x1c1c22)); gone(pull(L, 0xf5f5f0));
            }
            const cl = memo('cloth!', () => { const g = new T.LatheGeometry([[0, 0.86], [0.66, 0.86], [0.705, 0.85], [0.72, 0.82], [0.735, 0.6], [0.76, 0.3], [0.79, 0.04]].map((p) => new T.Vector2(p[0], p[1])), 96), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = Math.atan2(p.getZ(i), p.getX(i)), k = 1 + Math.max(0, 0.82 - y) * 0.11 * Math.sin(a * 11 + Math.sin(a * 3)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); } g.computeVertexNormals(); return U.clean(g); });
            geoOf(L, 'CylinderGeometry', (p) => near(p.radiusTop, 0.7)).forEach((m) => { const p = m.position; m.parent.remove(m); const e = new T.Group(); e.add(mk(cl, lin('#d8d0c0'))); e.position.set(p.x, 0, p.z); room.group.add(e); D.add(room, 'brass_candleholders', p.x, 0.86, p.z, null, 0.36, null, 0, 'c2', (n) => /_0[23]$/.test(n)); });
            gone(geoOf(L, 'CylinderGeometry', (p) => near(p.radiusTop, 0.08)));
            L.filter((m) => m.isGroup && m.children.length > 8 && m.position.y > 3).forEach((g) => { D.strip(g); g.add(put(new T.Group(), model('Chandelier_02', null, 1.35, null, 0), 0, -0.95, 0).parent); bulbs(g, 0, 1, 0); });
        },
        greenhouse(room, L) {
            const st = D.surf('plaster', '#8d8a7e', { bump: 1.4 }), c = geoOf(L, 'CylinderGeometry', (p) => p.radiusTop > 1)[0];
            if (c) {
                const p = c.position, e = new T.Group(); gone(geoOf(L, 'CylinderGeometry', (q) => q.radiusTop > 1 || near(q.radiusTop, 0.18)));
                e.add(mk(D.lathe('ftn', [[1.3, 0], [1.32, 0.06], [1.24, 0.1], [1.22, 0.36], [1.3, 0.44], [1.34, 0.5], [1.32, 0.56], [1.2, 0.57], [1.12, 0.53], [1.1, 0.2], [0, 0.18]], 72), st), mk(D.lathe('ftn2', [[0.26, 0.18], [0.28, 0.3], [0.17, 0.4], [0.12, 0.6], [0.15, 0.85], [0.1, 0.92], [0.22, 0.98], [0.48, 1.08], [0.52, 1.13], [0.5, 1.15], [0.4, 1.1], [0.08, 1.05], [0.07, 1.25], [0.12, 1.3], [0.05, 1.42], [0, 1.44]], 48), st));
                const w2 = mk(new T.CircleGeometry(0.45, 40).rotateX(-PI / 2), D.waterMat()); w2.position.y = 1.125; e.add(w2); e.position.set(p.x, 0, p.z); room.group.add(e);
            }
            geoOf(L, 'CircleGeometry').forEach((m) => { m.material = D.waterMat(); m.position.y = 0.46; m.userData.noBatch = true; });
            pull(L, 0x2f6a2f).forEach((m, i) => { const s = m.userData.sz; m.geometry = ivy(s[1], s[2] * 1.9, i % 5); m.material = leafMat(); m.rotation.y = m.position.x < 0 ? 0 : PI; m.castShadow = false; });
        },
        restroom(room, L) {
            pull(L, 0xe8e8e0).forEach((m) => {
                const f = m.position.x < 0 ? 1 : -1, e = new T.Group(), mb = D.surf('marble', '#ffffff', { rough: 0.3 }), wh = memo('porc', () => share(M({ color: 0xe9e6de, roughness: 0.12 })));
                put(e, mk(D.bev(0.62, 0.7, 1.3), D.wood(0x3a2412, 1.4)), -0.03, 0.42, 0); put(e, mk(D.bev(0.72, 0.045, 1.44, 0.012), mb), 0, 0.84, 0); put(e, mk(D.bev(0.03, 0.12, 1.44, 0.008), mb), -0.34, 0.92, 0);
                [-0.33, 0.33].forEach((z) => { const b = mk(D.lathe('basin', [[0.02, 0.01], [0.12, 0.02], [0.19, 0.06], [0.215, 0.115], [0.225, 0.125], [0.235, 0.12], [0.215, 0.05], [0.14, 0.0], [0, 0]], 44), wh); b.scale.z = 1.15; put(e, b, 0.05, 0.862, z); put(e, mk(D.tube('tap', [[0, 0, 0], [0, 0.16, 0], [0.03, 0.21, 0], [0.09, 0.21, 0], [0.12, 0.17, 0]], 0.011), D.steel()), -0.23, 0.86, z); [-0.07, 0.07].forEach((q) => put(e, mk(D.lathe('tapk', [[0, 0], [0.018, 0], [0.012, 0.03], [0.022, 0.045], [0.018, 0.06], [0, 0.062]], 16), D.steel()), -0.23, 0.86, z + q)); [-0.24, 0.24].forEach(() => 0); put(e, mk(D.bev(0.02, 0.56, 0.6), D.wood(0x3a2412, 1.7)), 0.285, 0.44, z); });
                e.rotation.y = f > 0 ? 0 : PI; into(m, e);
            });
            (room.mirrors || []).forEach((m) => { m.material = memo('mirr', () => share(M({ color: 0xc8d0d2, metalness: 1, roughness: 0.045 }))); m.userData.noBatch = true; const f = mk(memo('mfr', () => J([at(1.32, 0.06, 0.035, 0, 0.47, 0), at(1.32, 0.06, 0.035, 0, -0.47, 0), at(0.06, 0.94, 0.035, 0.63, 0, 0), at(0.06, 0.94, 0.035, -0.63, 0, 0)])), D.brass()); m.add(f); });
            if (room.hides[0]) { const h = room.hides[0]; D.add(room, 'WetFloorSign_01', h.exitX * 0.6, 0, h.exitZ + 0.8, null, 0.62, null, 0.5); }
        },
        office(room, L) {
            pull(L, 0x5a3a1c, 1.8, 0.1, 1.0).forEach((m) => { const e = new T.Group(); put(e, model('metal_office_desk', 1.8, 0.85, 1.0, 0), 0, -0.75, 0); put(e, model('painted_wooden_chair_01', null, 0.98, null, 0), 0.1, -0.75, 0.75, PI); put(e, model('book_encyclopedia_set_01', 0.34, null, null, 0.5), -0.62, 0.1, 0.05); into(m, e); });
            gone(pull(L, 0x3a2412, 0.08)); const wk = memo('bezel', () => share(M({ color: 0x17181a, roughness: 0.42 })));
            pull(L, 0x111111, 0.6).forEach((m) => { const e = new T.Group(); put(e, mk(memo('mon', () => J([at(0.62, 0.42, 0.035, 0, 0.21, 0, 0.008), at(0.07, 0.12, 0.03, 0, -0.02, -0.03), at(0.24, 0.015, 0.17, 0, 0.007 - 0.0, -0.02, 0.006)])), wk)); into(m, e); });
            geoOf(L, 'PlaneGeometry', (p) => near(p.width, 0.52)).forEach((m, i) => { m.material = scrMat(i % 3); m.scale.set(1.1, 1.18, 1); m.position.y -= 0.005; m.position.z -= 0.013; m.userData.noBatch = true; });
        },
        laundry(room, L) {
            const en = memo('enam', () => share(M({ color: 0xd9dad6, roughness: 0.22 })));
            pull(L, 0xe8e8e8, 0.85).forEach((m) => { const f = m.position.x < 0 ? 1 : -1, e = new T.Group(); put(e, mk(memo('wash', () => J([at(0.83, 0.98, 0.84, 0, 0.51, 0, 0.022), at(0.02, 0.13, 0.8, 0.417, 0.89, 0, 0.008)])), en)); const r = mk(D.lathe('port', [[0.2, 0.0], [0.27, 0.0], [0.285, 0.02], [0.27, 0.05], [0.225, 0.055], [0.205, 0.03], [0.2, 0]], 48), D.steel()); r.rotation.z = -PI / 2; put(e, r, 0.415, 0.5, 0); [-0.3, -0.18, 0.25].forEach((z) => { const k = mk(D.lathe('dial', [[0, 0], [0.032, 0], [0.03, 0.022], [0.026, 0.026], [0, 0.026]], 20), D.steel()); k.rotation.z = -PI / 2; put(e, k, 0.427, 0.89, z); }); e.rotation.y = f > 0 ? 0 : PI; into(m, e); });
            const gl = memo('port2', () => share(M({ color: 0x1a2228, roughness: 0.03, metalness: 0.1 })));
            (room.washers || []).forEach((m) => { m.geometry = D.lathe('dome', [[0.215, 0], [0.19, 0.035], [0.12, 0.06], [0, 0.068]].reverse(), 40).clone().rotateX(PI / 2); m.material = gl; m.userData.noBatch = true; });
            (room.sheets || []).forEach((m, i) => { m.geometry = memo('sheet' + i % 3, () => { const g = new T.PlaneGeometry(1.5, 1.7, 48, 20), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), q = (0.85 - y) / 1.7; p.setZ(k, (0.025 + q * 0.07) * Math.sin(x * 9 + i + q * 1.5) + 0.03 * Math.sin(x * 21 + i) * q); p.setY(k, y + 0.03 * Math.sin(x * 2.1) - (1 - q) * 0.05 * (1 - x * x / 0.56)); } g.computeVertexNormals(); g.userData.shared = true; return g; }); m.material = lin(['#cfc9bc', '#c4b8a2', '#a9b6c6'][i % 3]); m.castShadow = true; m.userData.noBatch = true; const r = mk(D.tube('rope', [[-3, 0.06, 0], [-1, 0, 0], [1, 0, 0], [3, 0.06, 0]], 0.006), lin('#8a7a5a')); r.position.y = 0.84; m.add(r); });
        },
        boiler(room, L) {
            const ir = memo('iron', () => { const m = D.surf('steel', '#7a5644', { metal: 0.75, rough: 1 }).clone(); m.roughness = 0.75; return share(m); });
            geoOf(L, 'CylinderGeometry', (p) => near(p.radiusTop, 0.75)).forEach((m) => {
                const p = m.position, f = p.x < 0 ? 1 : -1, e = new T.Group(); gone([m]);
                e.add(mk(D.lathe('boil', [[0.5, 0], [0.5, 0.16], [0.72, 0.2], [0.75, 0.24], [0.75, 0.5], [0.765, 0.51], [0.765, 0.57], [0.75, 0.58], [0.75, 1.5], [0.765, 1.51], [0.765, 1.57], [0.75, 1.58], [0.75, 2.1], [0.7, 2.3], [0.52, 2.46], [0.28, 2.55], [0, 2.58]], 64), ir));
                e.add(mk(memo('rivs', () => { const l = [], s = new T.SphereGeometry(0.016, 8, 6); U.clean(s); [0.54, 1.54].forEach((y) => { for (let i = 0; i < 28; i++) { const a = i / 28 * 6.283; l.push([s, [Math.cos(a) * 0.768, y, Math.sin(a) * 0.768]]); } }); return J(l); }), ir));
                const dr = new T.Group(); put(dr, mk(D.bev(0.05, 0.42, 0.46, 0.02), ir), 0.75, 1.0, 0); put(dr, mk(D.tube('bh', [[0, 0, 0], [0.05, 0, 0], [0.05, 0.12, 0], [0, 0.12, 0]], 0.012), D.steel()), 0.78, 0.92, 0.17); const ga = mk(D.lathe('gau', [[0, 0], [0.09, 0], [0.1, 0.03], [0.09, 0.05], [0.08, 0.04], [0, 0.04]], 32), D.brass()); ga.rotation.z = -PI / 2; put(dr, ga, 0.75, 1.72, 0.1); dr.rotation.y = f > 0 ? 0 : PI; e.add(dr); e.position.set(p.x, 0, p.z); D.freeze(e); room.group.add(e);
            });
            geoOf(L, 'CylinderGeometry', (p) => near(p.radiusTop, 0.12)).forEach((m) => { m.geometry = new T.CylinderGeometry(0.11, 0.11, m.geometry.parameters.height, 28); m.material = ir; });
            geoOf(L, 'CircleGeometry').forEach((m) => { m.material = D.glow(7, 1.7, 0.25); m.geometry = memo('slits', () => J([-0.09, -0.03, 0.03, 0.09].map((y) => at(0.24, 0.026, 0.01, 0, y, 0.03, 0.002)))); m.userData.noBatch = true; m.castShadow = false; });
            pipes(L, ir);
            D.add(room, 'power_box_01', -(room.W / 2 - 0.16), 1.3, room.z0 - 1.6, null, 0.8, null, PI / 2);
        },
        gallery(room, L) {
            const mb = D.surf('marble', '#e6dfd0', { rough: 0.4 });
            pull(L, 0xe8e2d0, 0.7).forEach((m) => { into(m, mk(memo('pdst', () => J([at(0.7, 0.12, 0.7, 0, 0.06, 0, 0.02), at(0.6, 0.05, 0.6, 0, 0.145, 0, 0.02), at(0.52, 0.8, 0.52, 0, 0.56, 0, 0.012), at(0.6, 0.05, 0.6, 0, 0.98, 0, 0.02), at(0.68, 0.1, 0.68, 0, 1.05, 0, 0.02)])), mb)); });
            (room.statues || []).forEach((h) => { D.strip(h); put(h, model('marble_bust_01', null, 0.86, null, 0), 0, -0.45, 0); });
            geoOf(L, 'CylinderGeometry', (p) => near(p.radiusTop, 0.05)).forEach((m) => { m.geometry = D.lathe('stan', [[0.16, -0.475], [0.165, -0.46], [0.14, -0.44], [0.03, -0.42], [0.022, -0.4], [0.022, 0.38], [0.036, 0.39], [0.036, 0.41], [0.02, 0.42], [0.04, 0.45], [0.03, 0.48], [0, 0.49]], 28); m.material = D.brass(); });
            pull(L, 0x8a1a1a, 2.0).forEach((m) => { m.geometry = D.tube('vrope', [[-1, 0.03, 0], [-0.6, -0.17, 0], [0, -0.26, 0], [0.6, -0.17, 0], [1, 0.03, 0]], 0.026, 40); m.material = D.surf('velvet', '#a02020', { rough: 0.9 }); });
        },
        playroom(room, L) {
            const cs = [0xef4444, 0x3b82f6, 0xeab308, 0x22c55e], pt = ['#b5402f', '#3f6d9c', '#c99b36', '#4d8a52'];
            L.filter((m) => cs.indexOf(m.userData.hc) >= 0).forEach((m) => { const i = cs.indexOf(m.userData.hc), s = 0.17; m.geometry = D.bev(s, s, s, 0.012); m.position.y = s / 2; m.material = memo('toy' + i, () => { const q = D.surf('paint', pt[i], { rough: 0.55 }); return q; }); const l = letter(m); if (l) m.add(l); });
            if (room.horse) { D.strip(room.horse); put(room.horse, model('horse_statue_01', null, 1.05, null, PI / 2), 0, 0.16, 0); const k = D.tube('rk', [[-0.75, 0.24, 0], [-0.45, 0.09, 0], [0, 0.03, 0], [0.45, 0.09, 0], [0.75, 0.24, 0]], 0.028, 30); [-0.2, 0.2].forEach((z) => put(room.horse, mk(k, D.wood(0x5a3a1c, 1.3)), 0, 0, z)); put(room.horse, mk(D.bev(0.7, 0.04, 0.46), D.wood(0x5a3a1c, 1.3)), 0, 0.13, 0); }
        },
        broom(room, L) {
            geoOf(L, 'CylinderGeometry', (p) => near(p.radiusTop, 0.02)).forEach((m) => { const p = m.position, s = p.x < 0 ? 1 : -1; gone([m]); const e = D.fit(D.solid('wooden_broom'), null, 1.65, null, PI / 2), w = new T.Group(); w.add(e); w.position.set(p.x + s * 0.12, 0, p.z); w.rotation.z = s * 0.14; room.group.add(w); });
            geoOf(L, 'CylinderGeometry', (p) => near(p.radiusTop, 0.2)).forEach((m) => { const p = m.position; gone([m]); D.add(room, 'wooden_bucket_02', p.x, 0, p.z, null, 0.36, null, p.z); });
        },
        linen(room, L) {
            const g = memo('towel', () => J([0, 1, 2, 3].map((i) => at(0.38, 0.046, 0.46 - (i % 2) * 0.02, (i % 2) * 0.008, i * 0.048 + 0.024, 0, 0.018)))); const cs = ['#d6cfbf', '#a8b9c8', '#b98f86', '#c3c7b0'];
            L.filter((m) => m.userData.sz && near(m.userData.sz[0], 0.4) && near(m.userData.sz[2], 0.5)).forEach((m, i) => { m.geometry = g; m.material = lin(cs[i % 4]); m.position.y -= 0.1; });
        }
    };
    function letter(m) { const c = 'ABCDEFGHKLMNPRST', i = Math.floor(Math.abs(m.position.x * 7 + m.position.z * 3)) % c.length; const mt = memo('ltr' + i, () => { const k = document.createElement('canvas'); k.width = k.height = 64; const g = k.getContext('2d'); g.fillStyle = '#efe3c4'; g.font = 'bold 52px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(c[i], 32, 35); const t = new T.CanvasTexture(k); return share(M({ map: t, transparent: true, roughness: 0.7, depthWrite: false })); }); const p = new T.Mesh(memo('ltrg', () => { const g = new T.PlaneGeometry(0.12, 0.12); g.userData.shared = true; return g; }), mt); p.position.z = 0.0865; const q = p.clone(); q.position.set(0, 0.0865, 0); q.rotation.x = -PI / 2; const h = new T.Group(); h.add(p, q); return h; }
    const scrMat = (i) => memo('scr' + i, () => { const c = document.createElement('canvas'); c.width = 512; c.height = 320; const g = c.getContext('2d'); g.fillStyle = ['#1b3a5c', '#07140d', '#dfe3e6'][i]; g.fillRect(0, 0, 512, 320); if (i === 1) { g.fillStyle = '#4fdc8a'; g.font = '15px monospace'; for (let k = 0; k < 15; k++) g.fillText(['LUNCH HOTEL REGISTRY', 'ROOM ' + (100 + k * 7) + '  CHECKED IN   --:--', 'ROOM ' + (101 + k * 7) + '  NO CHECKOUT'][k ? 1 + k % 2 : 0], 20, 28 + k * 19); } else { g.fillStyle = i ? '#ffffff' : '#e9edf0'; g.fillRect(36, 30, 330, 250); g.fillStyle = i ? '#46627e' : '#2f5f8f'; g.fillRect(36, 30, 330, 22); g.fillStyle = '#7d868d'; for (let k = 0; k < 11; k++) g.fillRect(52, 70 + k * 18, 120 + (k * 67) % 170, 5); g.fillStyle = '#20262c'; g.fillRect(0, 300, 512, 20); } const t = new T.CanvasTexture(c); return share(M({ color: 0x050505, roughness: 0.12, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 1.5 })); });
    function pipes(L, m2) {
        L.filter((m) => m.parent && m.userData.sz && [0x4a4a52, 0x55555e].indexOf(m.userData.hc) >= 0).forEach((m) => {
            const s = m.userData.sz, a = s[0] > s[2] ? 0 : 2, len = s[a], r = s[1] / 2, e = new T.Group(), g = new T.CylinderGeometry(r, r, len, 24); g.rotateX(PI / 2); e.add(mk(g, m2));
            for (let z = -len / 2 + 1; z < len / 2; z += 2.6) { const f = new T.CylinderGeometry(r * 1.45, r * 1.45, 0.05, 24); f.rotateX(PI / 2); put(e, mk(f, m2), 0, 0, z); }
            if (a === 0) e.rotation.y = PI / 2; into(m, e, 0);
        });
    }
    D.waterMat = () => memo('water', () => share(M({ color: 0x0c1f22, roughness: 0.04, metalness: 0.15, normalMap: (D.T.plaster || {}).nm || null, normalScale: new T.Vector2(0.18, 0.18) })));
    const leafMat = () => memo('leaf', () => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), l = g.createLinearGradient(0, 0, 64, 64); l.addColorStop(0, '#3f6b2a'); l.addColorStop(1, '#1d3d17'); g.fillStyle = l; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#7f9c58'; g.lineWidth = 2; g.beginPath(); g.moveTo(32, 0); g.lineTo(32, 64); for (let i = 8; i < 60; i += 10) { g.moveTo(32, i); g.lineTo(8, i + 14); g.moveTo(32, i); g.lineTo(56, i + 14); } g.stroke(); return share(M({ map: new T.CanvasTexture(c), roughness: 0.5, side: T.DoubleSide })); });
    const ivy = (h, w, s) => memo('ivy' + h.toFixed(1) + w.toFixed(1) + s, () => {
        const r = U.rng(s * 31 + Math.round(h * 10)), P = [], Q = [], I = [], n = Math.round(h * w * 330) + 30, v = new V3(), o = new T.Object3D();
        const sh = [[0, 0.5, 0], [0.32, 0.18, 0.06], [0.44, -0.1, 0.0], [0.16, -0.16, 0.05], [0, -0.5, -0.05], [-0.16, -0.16, 0.05], [-0.44, -0.1, 0.0], [-0.32, 0.18, 0.06]];
        for (let i = 0; i < n; i++) { const y = r(), k = 0.055 + r() * 0.055; o.position.set(0.02 + r() * 0.09, (y - 0.5) * h, (r() - 0.5) * w * (0.35 + 0.65 * Math.sin(y * 3 + s))); o.rotation.set((r() - 0.5) * 1.2, PI / 2 + (r() - 0.5) * 1.3, (r() - 0.5) * 2.4); o.scale.setScalar(k); o.updateMatrix(); const b = P.length / 3; sh.forEach((p) => { v.set(p[0], p[1], p[2]).applyMatrix4(o.matrix); P.push(v.x, v.y, v.z); Q.push(p[0] + 0.5, p[1] + 0.5); }); for (let q = 1; q < 7; q++) I.push(b, b + q, b + q + 1); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(Q, 2)); g.setIndex(I); g.computeVertexNormals(); g.userData.shared = true; return g;
    });

    const PL = {
        pillars(room, L) { pillars(L, 0x6a5a48); },
        hallway(room, L) {
            pull(L, 0x6b4423, 0.5, 0.95, 1.4).forEach((m) => { const s = m.position.x < 0 ? 1 : -1, e = new T.Group(), w = D.wood(0x4a2c15, 1.4); put(e, mk(memo('hcab', () => J([at(0.46, 0.82, 1.32, -0.01, 0.46, 0, 0.006), at(0.52, 0.045, 1.46, 0.01, 0.925, 0, 0.014), at(0.5, 0.07, 1.4, 0, 0.035, 0, 0.012), at(0.02, 0.03, 1.2, 0.225, 0.86, 0, 0.004)])), w)); e.rotation.y = s > 0 ? 0 : PI; into(m, e); });
            room.drawers.forEach((d) => { if (d.mesh && d.mesh.userData.hc === 0x805230 && near(d.mesh.userData.sz[2], 0.64)) { d.mesh.geometry = D.bev(0.06, 0.44, 0.62, 0.012); d.mesh.material = D.wood(0x4a2c15, 1.7); const k = mk(D.knob ? D.lathe('hkn', [[0, 0], [0.012, 0], [0.01, 0.02], [0.022, 0.034], [0.018, 0.046], [0, 0.05]], 18) : D.none(), D.brass()); k.rotation.z = -d.face * PI / 2; k.position.x = d.face * 0.03; d.mesh.add(k); d.mesh.userData.noBatch = true; } });
            geoOf(L, 'CylinderGeometry', (p) => near(p.radiusTop, 0.1)).forEach((m, i) => { const p = m.position; gone([m]); D.add(room, ['antique_ceramic_vase_01', 'brass_vase_03', 'ceramic_vase_02'][i % 3], p.x, 0.948, p.z, null, 0.36, null, i); });
            pull(L, 0x5b3a1e, 0.95, 3.0, 1.4).forEach((m) => into(m, model('GothicCabinet_01', 1.4, 3.0, 0.95, m.position.x < 0 ? PI / 2 : -PI / 2)));
            [0x5c5048, 0x4a2c15, 0x6a5a48].forEach((c) => pull(L, c).filter((m) => m.userData.sz[2] >= 0.8 && m.userData.sz[0] >= 0.8 && m.userData.sz[1] < 0.95).forEach((m, i) => { m.geometry = rubble(m.userData.sz, i); m.material = D.surf('plaster', '#8f8577', { bump: 1.6 }); const e = new T.Group(); plank(e, m.userData.sz[0] * 1.3, 0.07, 0.14, 0, m.userData.sz[1] * 0.42, 0.1, 0.25, 0.5); m.add(e); m.userData.noBatch = true; }));
            pipes(L, D.steel(0x8a8a90));
            (room.portraits || []).forEach((p) => p.eyes.forEach((q) => { [].concat(q.e || q, q.p || []).forEach((m, i) => { if (m && m.isMesh) { if (i) m.visible = false; } }); }));
            pull(L, 0xb8901f, 0.06, 1.1, 0.85).forEach((m) => { const s = m.position.x < 0 ? 1 : -1; into(m, model('fancy_picture_frame_01', 0.95, 1.2, null, s * PI / 2), -0.6); });
            geoOf(L, 'PlaneGeometry', (p) => near(p.width, 0.7) && near(p.height, 0.9)).forEach((m) => { m.material = sitter(); m.position.x += (m.position.x < 0 ? 1 : -1) * 0.02; });
            const ball = geoOf(L, 'SphereGeometry', (p) => near(p.radius, 0.045)); ball.forEach((m) => { m.scale.setScalar(0.42); m.material = memo('peye', () => share(M({ color: 0xcfc4a4, roughness: 0.1, emissive: 0x3a3426 }))); });
        },
        lobby(room, L) {
            const z0 = room.z0, half = room.W / 2, h = room.hub;
            h.rings.forEach((r) => { r.visible = false; });
            h.tags.forEach((t) => { t.m.scale.setScalar(0.62); });
            const ck = h.tags[2]; if (ck) { ck.y = 0.66; ck.m.position.y = 0.66; ck.m.scale.setScalar(0.7); }
            pull(L, 0x8a8a96, 1.9).forEach((m) => { m.material = D.surf('steel', '#c9b78f', { metal: 0.95, rough: 0.55 }); });
            geoOf(L, 'CylinderGeometry', (p) => near(p.radiusTop, 0.11)).forEach((m) => { const ok = m.material === D.brass(); into(m, cupOf(ok), -0.15); });
            geoOf(L, 'CylinderGeometry', (p) => near(p.radiusTop, 0.12)).forEach((m) => into(m, bell(), -0.05));
            geoOf(L, 'CylinderGeometry', (p) => near(p.radiusTop, 0.3)).forEach((m) => { const p = m.position; gone([m]); U.plant(room, p.x, p.z, 1.35); });
            gone(geoOf(L, 'SphereGeometry', (p) => near(p.radius, 0.55)));
            const g = L.filter((m) => m.isMesh && m.material && m.material.opacity === 0.1); g.forEach((m) => { m.material = glass(); });
            const dk = pull(L, 0x5a3a1c, 4.2)[0]; if (dk) { const e = new T.Group(), w = D.wood(0x4a2c15, 1.35); e.add(mk(memo('fdesk', () => { const l = [at(4.12, 0.96, 1.1, 0, 0.6, 0, 0.01), at(4.2, 0.13, 1.18, 0, 0.065, 0, 0.02), at(4.2, 0.05, 1.18, 0, 1.06, 0, 0.018)]; for (let i = 0; i < 5; i++) [[0.62, 0.04, 0, 0.3], [0.62, 0.04, 0, -0.3], [0.04, 0.6, 0.31, 0], [0.04, 0.6, -0.31, 0]].forEach((q) => l.push(at(q[0], q[1], 0.03, -1.64 + i * 0.82 + q[2], 0.58 + q[3], 0.56, 0.01))); return J(l); }), w)); into(dk, e); }
            pull(L, 0x7a5430, 4.4).forEach((m) => { m.geometry = D.bev(4.4, 0.07, 1.4, 0.022); m.material = D.surf('marble', '#8c8074', { rough: 0.3 }); });
            const mo = pull(L, 0x1a1a1a, 0.7)[0]; if (mo) { const e = model('classic_laptop', 0.56, null, null, PI); into(mo, e); gone(pull(L, 0x3aff8a)); }
            [[0x2a4a7a, 0], [0x7a2a2a, PI]].forEach((q) => { const s = pull(L, q[0], 2.4, 0.6)[0]; if (s) { gone(pull(L, q[0], 2.4, 1.0)); into(s, model(q[1] ? 'sofa_03' : 'Sofa_01', 2.4, 1.0, 1.1, q[1] ? 0 : PI)); } });
            const tb = pull(L, 0x4a2c15, 1.4, 0.45)[0]; if (tb) { into(tb, model('WoodenTable_01', 1.4, 0.48, 0.8, 0)); D.add(room, 'antique_ceramic_vase_01', tb.position.x, 0.48, tb.position.z, null, 0.34, null, 0); }
            const red = memo('booth', () => share(M({ color: 0x7a0f0d, roughness: 0.28 })));
            pull(L, 0xa31515).concat(pull(L, 0x5a0f0f)).forEach((m) => {
                const s = m.userData.sz; m.material = red; if (s[1] < 2) return;
                const a = s[0] < s[2] ? s[2] : s[0], e = new T.Group(), l = [at(a, 0.4, 0.09, 0, 0.2, 0, 0.012), at(a, 0.16, 0.09, 0, 2.42, 0, 0.012), at(0.09, 2.5, 0.09, a / 2 - 0.045, 1.25, 0, 0.014), at(0.09, 2.5, 0.09, 0.045 - a / 2, 1.25, 0, 0.014)];
                for (let i = 1; i < 6; i++) l.push(at(a - 0.16, 0.03, 0.05, 0, 0.4 + i * 0.32, 0, 0.006)); [-0.22, 0.22].forEach((x) => l.push(at(0.03, 1.95, 0.05, x, 1.38, 0, 0.006)));
                e.add(mk(J(l), red)); const p = new T.Mesh(new T.PlaneGeometry(a - 0.15, 1.95), glass()); p.position.y = 1.38; e.add(p); if (s[0] < s[2]) e.rotation.y = PI / 2; into(m, e);
            });
            const ph = pull(L, 0x111111, 0.3, 0.45)[0]; if (ph) into(ph, model('korean_public_payphone_01', null, 0.62, null, -PI / 2), -0.3);
            const cb = pull(L, 0xb98a50, 0.04)[0]; if (cb) cb.material = D.surf('fabric', '#a87c4a', { rough: 1 });
            const vm = pull(L, 0x7a1f1f, 1.2, 2.3)[0]; if (vm) vm.material = memo('vend', () => share(M({ color: 0x5a1210, roughness: 0.25, metalness: 0.2 })));
            if (h.knob) { h.knob.geometry = D.lathe('bigk', [[0, -0.24], [0.16, -0.24], [0.17, -0.2], [0.07, -0.15], [0.06, -0.08], [0.17, -0.02], [0.25, 0.08], [0.25, 0.15], [0.16, 0.24], [0, 0.27]], 56); h.knob.material = D.brass(); }
            D.add(room, 'vintage_grandfather_clock_01', half - 0.35, 0, z0 - 13.2, null, 2.3, null, -PI / 2);
            D.add(room, 'vintage_suitcase', 3.5, 0, z0 - 9.0, null, 0.62, null, 0.3);
        },
        jeff(room, L) {
            pull(L, 0x6a4423, 8.4).forEach((m) => { const e = new T.Group(); e.add(mk(memo('jdesk', () => { const l = [at(8.36, 0.9, 1.12, 0, 0.53, 0, 0.01), at(8.4, 0.12, 1.2, 0, 0.06, 0, 0.02)]; for (let i = 0; i < 10; i++) l.push(at(0.74, 0.62, 0.03, -3.73 + i * 0.83, 0.54, 0.565, 0.014)); return J(l); }), D.wood(0x5a3a1c, 1.35))); into(m, e); });
            geoOf(L, 'PlaneGeometry', (p, m) => near(p.width, 1.2) && near(p.height, 0.5)).forEach((m) => { m.scale.setScalar(0.56); m.position.y = 1.25; m.position.z = room.z1 + 4.2 + 0.515; });
            D.add(room, 'CashRegister_01', 0.98, 1.1, room.z1 + 3.95, null, 0.46, null, PI);
            room.inter.filter((t) => t.kind === 'shop' && t.icon).forEach((t) => {
                const g = D.ware && D.ware(t.item); if (!g) return; const p = t.icon.position, h = new T.Group();
                t.icon.geometry = D.none(); t.icon.material = D.brass(); t.icon.userData.noBatch = true; const bb = new T.Box3().setFromObject(g), s = bb.getSize(new V3()), c = bb.getCenter(new V3()), k = Math.min(0.44 / s.y, 0.5 / Math.max(s.x, s.z));
                g.scale.multiplyScalar(k); g.position.set(-c.x * k, -bb.min.y * k + 1.41 - p.y, -c.z * k); h.add(g); t.icon.add(h);
            });
        },
        cstart(room, L) { tarDrips(room, L); if (room.pool) { room.pool.geometry = D.blob(3).clone().scale(2.8, 2.8, 1); room.pool.material = D.tarMat(); } },
        chase(room, L) {
            const o = room.chaseObs, half = room.W / 2;
            tarDrips(room, L); pillars(L, 0x5c5048);
            pull(L, 0x7a5a2a).filter((m) => m.userData.sz[1] > 2).forEach(crateRow);
            L.filter((m) => m.userData.hc === room.pal.wall && m.userData.sz[1] > 1).forEach((m) => { const s = m.userData.sz; m.geometry = uvBox(s[0], s[1], s[2]); m.material = wallMat(room.pal.wall); if (s[1] > 4) { const w = mk(D.bev(s[0] + 0.04, 1.05, s[2] + 0.04, 0.01), D.wood(0x4a2c15, 1.3)); w.position.y = -s[1] / 2 + 0.525; m.add(w); m.userData.noBatch = true; } });
            pull(L, 0x5b3a1e, 0.9, 0.9, 1.6).forEach((m) => into(m, model('vintage_wooden_drawer_01', 1.6, 0.9, 0.9, m.position.x < 0 ? PI / 2 : -PI / 2)));
            pull(L, 0x3a210f, 1.0, 0.5, 2.2).forEach((m) => { const e = new T.Group(), b = model('wooden_bookshelf_worn', 1.0, 2.2, 0.5, 0); b.rotation.x = -PI / 2; b.position.set(0, 0.25, 1.1); e.add(b); into(m, e); });
            pull(L, 0x6b4423, 0.6, 0.9, 0.6).forEach((m) => into(m, model('dining_chair_02', null, 1.05, null, 0.5)));
            [0x6b4423, 0x5a3a1c, 0x4a2c15].forEach((c, j) => pull(L, c).filter((m) => m.geometry !== D.none() && m.userData.sz[1] >= 0.85 && m.userData.sz[1] < 2.3 && m.userData.sz[0] < 2.4).forEach((m, i) => clutter(m, i + j)));
            pull(L, 0x0a0606).forEach((m) => { m.material = D.tarMat(); });
            geoOf(L, 'SphereGeometry', (p) => p.radius >= 0.3).forEach((m) => { m.geometry = new T.SphereGeometry(m.geometry.parameters.radius, 28, 20); m.material = D.tarMat(); });
            const red = geoOf(L, 'SphereGeometry', (p) => near(p.radius, 0.16)); if (red.length && D.wallEyes) red.forEach((m) => { m.geometry = D.ball(); m.scale.setScalar(0.14); m.material = D.eyeMat(8, 0.8); m.userData.noBatch = true; });
            o.chand.forEach((c) => { D.strip(c.g); put(c.g, model('Chandelier_03', null, 0.95, null, 0), 0, -0.62, 0); bulbs(c.g, 6, 0.34, -0.25); c.ring.geometry = new T.RingGeometry(0.72, 0.95, 56); });
            o.goo.forEach((g, i) => { const m = geoOf(L, 'CircleGeometry', (p, q) => near(q.position.x, g.x) && near(q.position.z, g.z))[0]; if (m) { const r = m.geometry.parameters.radius; m.geometry = D.blob(i % 4).clone().scale(r * 1.05, r * 1.05, 1); m.material = D.tarMat(); } g.hand.geometry = D.none(); g.hand.userData.noBatch = true; const a = tarArm(1.0); a.rotation.x = PI / 2; a.position.y = 0.42; g.hand.add(a); });
            o.hands.forEach((h) => { h.m.geometry = D.none(); const a = tarArm(0.42); a.rotation.y = h.side > 0 ? PI / 2 : -PI / 2; a.position.x = -h.side * 0.17; a.scale.set(1.5, 1.5, 0.85); h.m.add(a); });
            o.fakes.forEach((f) => { const w = f.w - 0.06, e = new T.Group(); e.add(mk(doorG(w), D.wood(0x4a2c15, 1.45))); into(f.dm, e); f.hand.geometry = D.none(); [-0.3, 0.1, 0.42].forEach((x, i) => { const a = tarArm(1.15); a.position.set(x, [0.25, -0.2, 0.1][i], 0.65); a.rotation.y = PI; f.hand.add(a); }); f.eyes.forEach((q) => { q.geometry = D.ball(); q.scale.setScalar(0.03); q.material = D.eyeMat(8, 1.4); q.userData.noBatch = true; }); });
            pull(L, 0x5a3418, 0.08).forEach((m) => { const e = new T.Group(), g = mk(doorG(m.userData.sz[2]), D.wood(0x4a2c15, 1.45)); g.rotation.y = PI / 2; e.add(g); into(m, e); });
            geoOf(L, 'SphereGeometry', (p) => near(p.radius, 0.05)).forEach((m) => { m.geometry = D.lathe('fkn', [[0, 0.05], [0.03, 0.042], [0.036, 0.02], [0.02, -0.01], [0.012, -0.05], [0.03, -0.055], [0, -0.06]].reverse(), 22).clone().rotateX(PI / 2); m.material = D.brass(); });
            const fg = memo('fireG', () => { const g = new T.PlaneGeometry(1, 1).translate(0, 0.42, 0); g.userData.shared = true; return g; });
            o.fire.forEach((f) => { f.cones.forEach((c, i) => { c.geometry = fg; c.material = D.flameMat(); c.position.y = 0.05; c.scale.set(0.95, 1.3, 1); c.userData.noBatch = true; c.frustumCulled = false; const c2 = new T.Mesh(fg, D.flameMat()); c2.position.set(0.28 - i * 0.2, 0, 0.15); c2.scale.set(0.7, 0.6, 1); c.add(c2); }); });
            geoOf(L, 'PlaneGeometry', (p) => near(p.width, 1.7)).forEach((m, i) => { m.geometry = D.blob(i % 4).clone().scale(0.95, 0.85, 1); m.material = memo('embr', () => share(new T.MeshBasicMaterial({ color: new T.Color(1.6, 0.34, 0.03), map: D.puff(), transparent: true, opacity: 0.8, depthWrite: false }))); m.userData.noBatch = true; });
            geoOf(L, 'CylinderGeometry', (p) => near(p.radiusTop, 0.18) && p.openEnded).forEach((m) => { m.material = lin('#8a7452'); });
            (room.guides || []).forEach((g) => { g.geometry = memo('orb', () => { const q = new T.SphereGeometry(0.075, 18, 12); q.userData.shared = true; return q; }); g.material = D.glow(1.2, 6, 20); g.userData.noBatch = true; g.castShadow = false; const s = new T.Sprite(memo('orbg', () => share(new T.SpriteMaterial({ map: D.puff(), color: new T.Color(0.12, 0.6, 1.9), transparent: true, opacity: 0.75, depthWrite: false, blending: T.AdditiveBlending })))); s.scale.setScalar(0.85); g.add(s); });
            room.lamps.forEach((l) => { l.base *= 1.35; });
            D.live.push({ g: room.group, f: () => { o.fakes.concat(o.hands).forEach((q) => { const m = q.hand || q.m; m.visible = q.hand ? m.scale.z > 0.05 : m.scale.x > 0.2; }); } });
        },
        library(room, L) {
            const wd = D.wood(0x4a2c15, 1.4);
            room.shelves.forEach((s, k) => {
                const e = new T.Group(); s.books.forEach((b, i) => { b.geometry = D.none(); b.userData.noBatch = true; });
                [-1, 1].forEach((f) => { for (let q = 0; q < 3; q++) { const r = { x: f * 0.25, z: (q - 1) * 2.333 }, h = { n: room.n, group: e }; U.casedBooks(h, r, 2.33, 3.8, 0.5, f, 1.35); } });
                s.m.material = wd; into(s.m, e); D.freeze(e);
            });
            pull(L, 0x3a2412, 0.6, 3.6).forEach((m) => { const s = m.userData.sz, e = new T.Group(), n = Math.max(1, Math.round(s[2] / 2.9)), w = s[2] / n, f = m.position.x < 0 ? 1 : -1; for (let i = 0; i < n; i++) U.casedBooks({ n: room.n, group: e }, { x: 0, z: -s[2] / 2 + w * (i + 0.5) }, w, 3.6, 0.6, f, 1.2); into(m, e); D.freeze(e); });
            pull(L, 0x5b3a1e, 0.95, 3.0, 1.7).forEach((m) => into(m, model('GothicCabinet_01', 1.7, 3.0, 0.98, m.position.x < 0 ? PI / 2 : -PI / 2)));
            gone(pull(L, 0x6e4a28, 0.06, 2.7));
            pull(L, 0x5a3a1c, 1.3, 0.9, 0.7).forEach((m) => into(m, model('side_table_01', 1.3, 0.9, 0.7, 0)));
            geoOf(L, 'CylinderGeometry', (p) => near(p.radiusTop, 0.12)).forEach((m) => into(m, bell(), -0.06));
            const gs = memo('gshade', () => share(M({ color: 0x0e4a26, roughness: 0.08, emissive: 0x2f9a56, emissiveIntensity: 0.55, side: T.DoubleSide })));
            geoOf(L, 'ConeGeometry').concat(geoOf(L, 'CylinderGeometry', (p) => near(p.radiusTop, 0.06) && p.openEnded)).forEach((m) => { m.geometry = D.lathe('bank', [[0.02, 0.07], [0.06, 0.068], [0.1, 0.045], [0.125, 0], [0.13, -0.045], [0.122, -0.045], [0.095, 0.035], [0.02, 0.058]], 36); m.scale.z = 1.5; m.material = gs; const b = mk(D.lathe('flb2', [[0, -0.02], [0.02, 0], [0.024, 0.03], [0, 0.05]], 12), D.glow(8, 7, 4.5)); b.position.y = -0.02; b.castShadow = false; m.add(b); m.userData.noBatch = true; });
            room.inter.filter((t) => t.kind === 'book').forEach((t, i) => {
                const g = t.mesh, gold = t.hint || t.mimic, b = g.children[0], gl = g.children[1]; b.geometry = memo('lbk', () => J([at(0.24, 0.008, 0.34, 0, 0.056, 0, 0.003), at(0.24, 0.008, 0.34, 0, 0.004, 0, 0.003), at(0.012, 0.056, 0.34, -0.116, 0.03, 0, 0.004)])); b.material = D.surf('leather', gold ? '#b8862a' : ['#6a2420', '#26405c', '#2f4a30'][i % 3], { rough: 0.6 }); b.position.y = -0.05;
                const p = mk(D.bev(0.222, 0.044, 0.322, 0.002), memo('pages', () => share(M({ color: 0xcbbd98, roughness: 0.95 })))); p.position.set(0.004, 0.03, 0); b.add(p); b.rotation.y = 0.3 + i;
                if (gl) { gl.geometry = D.none(); const s = new T.Sprite(memo('bglow' + !!t.mimic, () => share(new T.SpriteMaterial({ map: D.puff(), color: new T.Color(t.mimic ? 0.95 : 0.9, t.mimic ? 0.5 : 0.62, 0.22), transparent: true, opacity: 0.3, depthWrite: false, blending: T.AdditiveBlending })))); s.scale.setScalar(0.75); gl.add(s); }
            });
            if (room.fallLamp) fall(room.fallLamp.g);
        },
        cafe(room, L) {
            const gl = memo('fluo', () => share(new T.MeshBasicMaterial({ color: new T.Color(7, 8, 8.4) })));
            room.lamps.forEach((l) => { if (l.mesh && l.halo) { l.mesh.geometry = memo('tubes', () => { const a = new T.CylinderGeometry(0.02, 0.02, 1.62, 12); a.rotateX(PI / 2); U.clean(a); return J([[a, [-0.15, 0, 0]], [a, [0.15, 0, 0]]]); }); l.mesh.material = gl; l.halo.visible = false; const f = l.mesh.parent.children[0]; f.material = D.steel(0xd8dad4); } });
            const swapIn = (c, w, h, d, id, a) => pull(L, c, w, h, d).forEach((m) => { const s = m.userData.sz, f = m.position.x < 0 ? 1 : -1, tn = a === undefined ? f * PI / 2 : a, q = Math.abs(Math.sin(tn)) > 0.5; into(m, model(id, q ? s[2] : s[0], s[1], q ? s[0] : s[2], tn)); });
            swapIn(0x3a3a40, 1.3, 1.6, 1.6, 'electric_stove'); gone(pull(L, 0x15151a, 0.05));
            swapIn(0x8a6a3a, 1.2, 0.9, 1.6, 'wooden_crate_02'); swapIn(0xb08a5a, 1.2, 1.4, 1.4, 'cardboard_box_01'); swapIn(0xc09a6a, 0.9, 0.5, 0.9, 'cardboard_box_01');
            pull(L, 0x3a5a3a, 0.9, 1.0, 0.9).forEach((m) => { m.geometry = D.none(); });
            geoOf(L, 'CylinderGeometry', (p) => near(p.radiusTop, 0.47)).forEach((m) => { m.userData.sz = [0.94, 1.05, 0.94]; into(m, model('metal_trash_can', null, 1.1, null, 0)); });
            const rack = pull(L, 0x8a8f96, 1.0, 2.2, 2.0)[0]; if (rack) { into(rack, model('steel_frame_shelves_01', 2.0, 2.2, 1.0, PI / 2)); gone(pull(L, 0xb8bec6, 1.02, 0.04)); }
            swapIn(0x6b4423, 2.2, 0.85, 1.0, 'metal_office_desk', 0); gone(pull(L, 0x7d5430, 2.3, 0.05));
            const food = [0x8a5a2a, 0xd8c868, 0x6aa83a, 0xe8e0d0, 0x9a3a2a, 0xc8a050];
            L.filter((m) => food.indexOf(m.userData.hc) >= 0 && near(m.userData.sz[0], 0.6)).forEach((m, i) => { m.geometry = memo('slop' + i % 3, () => { const g = new T.PlaneGeometry(0.62, 1.08, 40, 60).rotateX(-PI / 2), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), z = p.getZ(k); p.setY(k, 0.02 + 0.014 * Math.sin(x * 23 + i) * Math.sin(z * 19) + 0.008 * Math.sin(x * 61 + z * 47 + i)); } g.computeVertexNormals(); g.userData.shared = true; return g; }); m.material = memo('slopm' + i, () => share(M({ color: new T.Color(m.userData.hc).convertSRGBToLinear ? m.userData.hc : m.userData.hc, roughness: 0.28 }))); });
            const gs = L.filter((m) => m.isMesh && m.material && m.material.opacity === 0.16); gs.forEach((m) => { m.material = glass(); });
            if (room.fallLamp) fall(room.fallLamp.g);
        }
    };
    const fall = (g) => { D.strip(g); put(g, model('Chandelier_02', null, 1.5, null, 0), 0, -1.0, 0); };
    const glass = () => memo('glass', () => share(M({ color: 0x9fb4b8, roughness: 0.04, metalness: 0.2, transparent: true, opacity: 0.14, depthWrite: false, side: T.DoubleSide })));
    const doorG = (w) => memo('fdoor' + w.toFixed(2), () => { const l = [at(w, 2.4, 0.07, 0, 1.2, 0, 0.006)], q = w / 2 - 0.13; [[0.36, 0.55], [1.08, 0.62], [1.86, 0.72]].forEach((p) => [-1, 1].forEach((s) => l.push(at(q - 0.1, p[1], 0.1, s * (q / 2 + 0.02), p[0] + 0.04, 0, 0.022)))); return J(l); });
    const rubble = (s, i) => { const g = new T.IcosahedronGeometry(1, 5), p = g.attributes.position; for (let k = 0; k < p.count; k++) { const x = p.getX(k), y = p.getY(k), z = p.getZ(k), n = 1 + 0.16 * Math.sin(x * 5 + i) * Math.cos(z * 6) + 0.12 * Math.sin(y * 11 + x * 9) + 0.06 * Math.sin(z * 23 + y * 17), f = (v) => Math.round(v * 5) / 5 * 0.45 + v * 0.55; p.setXYZ(k, f(x * n) * s[0] * 0.56, Math.max(-s[1] / 2, f(y * n) * s[1] * 0.55), f(z * n) * s[2] * 0.56); } g.computeVertexNormals(); return g; };
    const sitter = () => memo('sitter', () => {
        const c = document.createElement('canvas'); c.width = 280; c.height = 360; const g = c.getContext('2d'), r = U.rng(8), b = g.createRadialGradient(150, 130, 20, 140, 180, 240); b.addColorStop(0, '#4a3826'); b.addColorStop(1, '#120c08'); g.fillStyle = b; g.fillRect(0, 0, 280, 360);
        g.filter = 'blur(5px)'; g.fillStyle = '#0c0a0c'; g.beginPath(); g.ellipse(140, 330, 120, 130, 0, 0, 7); g.fill(); g.fillStyle = '#5c4430'; g.beginPath(); g.ellipse(140, 140, 44, 60, 0, 0, 7); g.fill(); g.fillStyle = '#1a100a'; g.beginPath(); g.ellipse(140, 98, 52, 38, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(10,6,4,.6)'; g.beginPath(); g.ellipse(160, 150, 32, 56, 0, 0, 7); g.fill(); g.filter = 'none';
        for (let i = 0; i < 1500; i++) { g.strokeStyle = r() < 0.5 ? 'rgba(255,210,150,.035)' : 'rgba(0,0,0,.09)'; const x = r() * 280, y = r() * 360, a = r() * 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 12, y + Math.sin(a) * 12); g.stroke(); }
        const t = new T.CanvasTexture(c); return share(M({ map: t, color: 0xffffff, roughness: 0.35 }));
    });
    D.chunk = function (m) { m.geometry = rubble([1.1, 0.6, 1.0], Math.floor(Math.random() * 9)); m.material = D.surf('plaster', '#a39a88', { bump: 1.6 }); const e = new T.Group(); plank(e, 1.3, 0.08, 0.13, 0.1, 0.18, 0.1, 0.3, 0.6); plank(e, 0.9, 0.05, 0.1, -0.2, 0.2, -0.2, -0.4, -0.5); m.add(e); m.castShadow = true; };
    function vend(room, L, m) {
        const c = '#' + m.material.color.getHexString(), f = L.find((q) => near(q.geometry.parameters.width || 0, 0.06)), s = f.position.x > m.position.x ? 1 : -1, e = new T.Group(), g = new T.Group();
        const pc = new T.Color(c).offsetHSL(0, -0.3, 0).multiplyScalar(0.45).getHex(), bd = memo('vb' + pc, () => share(M({ color: pc, roughness: 0.3, metalness: 0.15 }))), bk = memo('vk', () => share(M({ color: 0x0c0d0f, roughness: 0.45 })));
        put(g, mk(memo('vend1', () => J([at(0.62, 2.34, 1.28, -0.19, 1.2, 0, 0.02), at(0.4, 2.34, 0.07, 0.3, 1.2, 0.605, 0.016), at(0.4, 2.34, 0.05, 0.3, 1.2, -0.615, 0.016), at(0.4, 0.34, 1.26, 0.3, 2.2, 0, 0.016), at(0.4, 0.68, 1.26, 0.3, 0.37, 0, 0.016), at(0.4, 1.36, 0.27, 0.3, 1.36, 0.46, 0.01)])), bd));
        put(g, mk(memo('vend2', () => J([at(0.02, 0.24, 0.8, 0.5, 0.36, -0.14, 0.004), at(0.02, 0.36, 0.18, 0.505, 1.5, 0.46, 0.004), at(0.9, 0.05, 1.2, 0, 0.025, 0, 0.004)])), bk)); put(g, mk(memo('vend3', () => J([0, 1, 2, 3, 4].map((i) => at(0.32, 0.016, 0.9, 0.3, 0.76 + i * 0.255, -0.14, 0.003)))), D.steel()));
        const cs = ['#b8402a', '#d9a62e', '#3c7a4a', '#2f5f96', '#d8d0c0', '#7a3d86']; cs.forEach((q, k) => { const l = []; for (let r = 0; r < 5; r++) for (let i = 0; i < 6; i++) if ((r * 5 + i * 2) % 6 === k) for (let d = 0; d < 2; d++) { const hh = 0.13 + ((r + i) % 3) * 0.028; l.push(at(0.06, hh, 0.1, 0.4 - d * 0.12, 0.77 + r * 0.255 + hh / 2, -0.51 + i * 0.148, 0.012)); } if (l.length) { const o = mk(memo('vp' + k, () => J(l)), memo('vpm' + k, () => { const t = share(M({ color: q, roughness: 0.38, emissive: q, emissiveIntensity: 0.35 })); return t; })); o.castShadow = false; g.add(o); } });
        const tb = mk(memo('vtube', () => J([at(0.02, 1.3, 0.02, 0.44, 1.36, 0.3, 0.004), at(0.02, 1.3, 0.02, 0.44, 1.36, -0.58, 0.004)])), D.glow(6, 7, 8)); tb.castShadow = false; g.add(tb);
        const gl = new T.Mesh(new T.PlaneGeometry(0.9, 1.34), glass()); gl.rotation.y = PI / 2; put(g, gl, 0.492, 1.36, -0.14);
        g.rotation.y = s > 0 ? 0 : PI; e.add(g); e.position.set(m.position.x, 0, m.position.z); D.freeze(e); room.group.add(e);
        L.forEach((q) => { const w = q.geometry.parameters.width; if (q === m || q === f || near(w, 0.08)) gone([q]); });
    }
    D.plus = function (room, L) {
        try {
            const B = L.filter((m) => m.isMesh && m.geometry.type === 'BoxGeometry');
            const v = B.find((m) => near(m.geometry.parameters.height, 2.4) && near(m.geometry.parameters.width, 1)); if (v) { const i = L.indexOf(v); vend(room, L.slice(i, i + 4), v); }
            const P = room.pl || {}, d = P.dupe;
            if (d) { d.panel.userData.sz = [0.1, 3.25, 2.16]; const o = mk(doorG(2.14), D.wood(0x4a2c15, 1.45)); o.scale.y = 3.24 / 2.4; const e = new T.Group(); o.rotation.y = PI / 2; e.add(o); into(d.panel, e); B.forEach((m) => { const q = m.geometry.parameters; if (!q) return; if (near(q.width, 0.12) && q.height > 0.13) { m.geometry = D.bev(q.width, q.height, q.depth, 0.02); m.material = D.wood(0x4a2c15, 1.3); } else if (near(q.width, 0.12) && near(q.depth, 0.12)) { m.geometry = D.lathe('dkn', [[0, 0.07], [0.04, 0.06], [0.05, 0.03], [0.025, -0.01], [0.015, -0.06], [0.04, -0.065], [0, -0.07]].reverse(), 24).clone().rotateZ(-d.face * PI / 2); m.material = D.brass(); } }); }
            (P.giggles || []).forEach((q) => { if (q.mesh.userData.hdOn) return; q.mesh.userData.hdOn = 1; D.dress.giggle(q.mesh); });
            (P.snares || []).forEach((q) => {
                if (q.mesh.userData.hdOn) return; q.mesh.userData.hdOn = 1; D.strip(q.mesh); const st = D.steel(0x5a5650), g = q.mesh;
                g.add(mk(memo('snr', () => { const l = [], t = new T.TorusGeometry(0.42, 0.018, 8, 48); t.rotateX(PI / 2); U.clean(t); l.push([t, [0, 0.03, 0]]); const c = new T.ConeGeometry(0.028, 0.13, 5); U.clean(c); for (let i = 0; i < 18; i++) { const a = i / 18 * 6.283; l.push([c, [Math.cos(a) * 0.41, 0.1, Math.sin(a) * 0.41]]); } l.push(at(0.95, 0.03, 0.06, 0, 0.018, 0, 0.006), at(0.16, 0.02, 0.16, 0, 0.045, 0, 0.006)); return J(l); }), st));
                g.add(mk(D.tube('chn', [[0.45, 0.02, 0], [0.65, 0.015, 0.1], [0.8, 0.015, -0.05], [1.0, 0.015, 0.05]], 0.012), st));
            });
        } catch (e) { console.warn('HD plus', e); }
    };
    D.place = function (k, room, L) { const f = TH[k] || PL[k]; if (!f) return; L.forEach((m) => { if (m.userData && !m.userData.sz) m.userData.sz = [0, 0, 0]; }); try { f(room, L); } catch (e) { console.warn('HD ' + k, e); } };
})();
