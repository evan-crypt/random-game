(function () {
    'use strict';
    const D = window.DHD;
    if (!D) return;
    const V3 = THREE.Vector3, U = D.util, memo = U.memo, share = U.share, M = U.M, T = THREE;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    const JP = { spine: 'hips', neck: 'spine', jaw: 'neck' };
    ['1', '-1'].forEach((s) => { JP['sh' + s] = 'spine'; JP['el' + s] = 'sh' + s; JP['hd' + s] = 'el' + s; JP['hip' + s] = 'hips'; JP['kn' + s] = 'hip' + s; JP['ft' + s] = 'kn' + s; });

    // helpers
    D.rig = function (root, id) {
        const R = {}, J = ['hips', 'spine', 'neck', 'jaw', 'sh1', 'el1', 'hd1', 'hip1', 'kn1', 'ft1', 'sh-1', 'el-1', 'hd-1', 'hip-1', 'kn-1', 'ft-1'];
        J.forEach((n) => { R[n] = new T.Group(); (JP[n] ? R[JP[n]] : root).add(R[n]); });
        D.body(R, id, root);
        return R;
    };
    D.bake = function (id, pose, want) {
        return memo('bake' + id + JSON.stringify(pose) + (want || ''), () => {
            const c = D.C[id], root = new T.Group(), R = {};
            const J = c.jn; J.forEach((n) => { R[n] = new T.Group(); });
            J.forEach((n) => { const p = JP[n], a = c.j[n], b = p ? c.j[p] : [0, 0, 0]; R[n].position.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); const r = pose[n]; if (r) R[n].rotation.set(r[0], r[1], r[2]); (p ? R[p] : root).add(R[n]); });
            root.updateMatrixWorld(true);
            const mats = J.map((n) => new T.Matrix4().multiplyMatrices(R[n].matrixWorld, new T.Matrix4().makeTranslation(-c.j[n][0], -c.j[n][1], -c.j[n][2])));
            const keep = want ? new Set(want.map((n) => J.indexOf(n))) : null, org = want ? new V3().setFromMatrixPosition(R[want[0]].matrixWorld) : new V3();
            const out = [], v = new V3(), n = new V3(), a = new V3(), b = new V3();
            c.parts[0].g.forEach((q) => {
                const g = D.primOf(q), P = g.attributes.position.array, N = g.attributes.normal.array, S = g.attributes.skinIndex.array, W = g.attributes.skinWeight.array, cnt = P.length / 3;
                const p2 = new Float32Array(P.length), n2 = new Float32Array(P.length), ok = new Uint8Array(cnt);
                for (let i = 0; i < cnt; i++) {
                    v.set(0, 0, 0); n.set(0, 0, 0); let kw = 0;
                    for (let k = 0; k < 4; k++) { const w = W[i * 4 + k] / 255; if (!w) continue; const m = mats[S[i * 4 + k]]; if (keep && keep.has(S[i * 4 + k])) kw += w; v.addScaledVector(a.fromArray(P, i * 3).applyMatrix4(m), w); n.addScaledVector(b.fromArray(N, i * 3).transformDirection(m), w); }
                    ok[i] = !keep || kw > 0.5 ? 1 : 0; v.sub(org).toArray(p2, i * 3); n.normalize().toArray(n2, i * 3);
                }
                const I = g.index.array, I2 = [];
                for (let i = 0; i < I.length; i += 3) if (ok[I[i]] && ok[I[i + 1]] && ok[I[i + 2]]) I2.push(I[i], I[i + 1], I[i + 2]);
                if (!I2.length) return;
                const h = new T.BufferGeometry(); h.setAttribute('position', new T.BufferAttribute(p2, 3)); h.setAttribute('normal', new T.BufferAttribute(n2, 3)); h.setAttribute('uv', g.attributes.uv); h.setIndex(I2); h.userData.shared = true;
                out.push({ g: h, n: c.mats[q.m].n, q: q });
            });
            return out;
        });
    };
    function skinOf(id, n) { const c = D.C[id]; return memo('sm' + id + n, () => { const m = D.matOf(c, c.mats.find((x) => x.n === n)).clone(); m.skinning = false; return share(m); }); }
    function figure(id, pose, want, over) {
        const g = new T.Group();
        D.bake(id, pose, want).forEach((p) => { const mt = over ? over(p.n) : undefined; if (mt === null) return; const m = D.mk(p.g, mt || skinOf(id, p.n)); m.frustumCulled = false; g.add(m); });
        return g;
    }
    D.live = [];
    D.tick = function (dt) {
        for (let i = D.live.length - 1; i >= 0; i--) { const l = D.live[i]; if (!l.g.parent) { D.live.splice(i, 1); continue; } try { l.f(dt); } catch (e) { console.warn('live', e); D.live.splice(i, 1); } }
        if (D.S) dust(dt);
    };
    const live = (g, f) => D.live.push({ g: g, f: f });
    const cam = () => D.cam;
    function seen(g, r) { const c = cam(), v = g.getWorldPosition(new V3()); return Math.hypot(v.x - c.position.x, v.z - c.position.z) < (r || 25); }
    const puffTex = () => memo('pufft', () => {
        const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), d = g.createImageData(n, n), r = U.rng(4);
        const o = []; for (let i = 0; i < 26; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * 34; o.push([64 + Math.cos(a) * q, 64 + Math.sin(a) * q, 10 + r() * 20, 0.25 + r() * 0.5]); }
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { let v = 0; o.forEach((p) => { const q = Math.hypot(x - p[0], y - p[1]) / p[2]; if (q < 1) v += (1 - q * q) * (1 - q * q) * p[3]; }); const e = clamp(1 - Math.hypot(x - 64, y - 64) / 63, 0, 1), i = (y * n + x) * 4, a = clamp(v * 0.8, 0, 1) * Math.min(1, e * 2.2); d.data[i] = d.data[i + 1] = d.data[i + 2] = 130 + 125 * clamp(v - 0.2, 0, 1); d.data[i + 3] = a * 255; }
        g.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.userData = { shared: true }; return t;
    });
    D.puff = puffTex;
    const smoke = (c, o) => new T.SpriteMaterial({ map: puffTex(), color: c, transparent: true, opacity: o, depthWrite: false, rotation: Math.random() * 6.3 });

    // eyes
    const eyeTex = (hue) => memo('eyet' + hue, () => {
        const n = 512, c = document.createElement('canvas'); c.width = n; c.height = n / 2; const g = c.getContext('2d'), r = U.rng(hue + 3), cx = n / 2, cy = n / 4;
        const l = g.createLinearGradient(0, 0, n, 0); l.addColorStop(0, '#7a3a30'); l.addColorStop(0.28, '#c9a596'); l.addColorStop(0.42, '#e2d8cb'); l.addColorStop(0.58, '#e2d8cb'); l.addColorStop(0.72, '#c9a596'); l.addColorStop(1, '#7a3a30');
        g.fillStyle = l; g.fillRect(0, 0, n, n / 2);
        for (let i = 0; i < 120; i++) { let a = r() * 6.28, q = 118 + r() * 40, x = cx + Math.cos(a) * q, y = cy + Math.sin(a) * q * 0.95; g.strokeStyle = 'rgba(' + (130 + r() * 60 | 0) + ',20,18,' + (0.1 + r() * 0.35) + ')'; g.lineWidth = 0.5 + r() * 1.4; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { q -= 5 + r() * 4; if (q < 50) break; a += (r() - 0.5) * 0.16; g.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q * 0.95); } g.stroke(); }
        const R = 40, ir = g.createRadialGradient(cx, cy, 8, cx, cy, R); ir.addColorStop(0, 'hsl(' + hue + ',60%,52%)'); ir.addColorStop(0.55, 'hsl(' + hue + ',55%,34%)'); ir.addColorStop(0.9, 'hsl(' + hue + ',45%,14%)'); ir.addColorStop(1, 'rgba(20,14,10,.0)');
        g.fillStyle = ir; g.beginPath(); g.arc(cx, cy, R + 2, 0, 7); g.fill();
        for (let i = 0; i < 220; i++) { const a = r() * 6.28; g.strokeStyle = r() < 0.5 ? 'hsla(' + (hue + 14) + ',70%,72%,.22)' : 'rgba(0,0,0,.22)'; g.lineWidth = 0.8; g.beginPath(); g.moveTo(cx + Math.cos(a) * 16, cy + Math.sin(a) * 16); g.lineTo(cx + Math.cos(a + (r() - 0.5) * 0.1) * (28 + r() * 10), cy + Math.sin(a + (r() - 0.5) * 0.1) * (28 + r() * 10)); g.stroke(); }
        g.fillStyle = '#020101'; g.beginPath(); g.arc(cx, cy, 15, 0, 7); g.fill();
        const t = new T.CanvasTexture(c); t.userData = { shared: true }; t.anisotropy = 8; return t;
    });
    const eyeMat = (hue, glow) => memo('eyem' + hue + glow, () => share(M({ map: eyeTex(hue), roughness: 0.07, metalness: 0, emissive: 0xffffff, emissiveMap: eyeTex(hue), emissiveIntensity: glow })));
    const ballGeo = () => memo('ball', () => { const g = new T.SphereGeometry(1, 30, 20); g.rotateY(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), q = Math.hypot(p.getX(i), p.getY(i)); if (z > 0 && q < 0.5) p.setZ(i, z + 0.07 * (1 - (q / 0.5) * (q / 0.5))); } g.computeVertexNormals(); g.userData.shared = true; return g; });
    const lidGeo = () => memo('lid', () => { const g = new T.TorusGeometry(1.0, 0.34, 14, 34), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)); p.setY(i, p.getY(i) * (0.8 + 0.05 * Math.sin(a * 5))); p.setX(i, p.getX(i) * 1.12); p.setZ(i, p.getZ(i) * 0.75 + Math.sin(a * 9) * 0.03); } g.computeVertexNormals(); g.userData.shared = true; return g; });
    const flesh = () => memo('flesh', () => share(M({ color: 0x4a1f1c, roughness: 0.32, normalMap: (D.T.plaster || {}).nm || null, normalScale: new T.Vector2(1.4, 1.4) })));
    D.wallEyes = function (room, pts) {
        const n = pts.length, hue = 34, a = new T.InstancedMesh(ballGeo(), eyeMat(hue, 0.35), n), l = new T.InstancedMesh(lidGeo(), flesh(), n), o = new T.Object3D(), nrm = [];
        pts.forEach((p, i) => {
            const w = room.W / 2, dx = w - Math.abs(p.x), dy = room.H - p.y, dz = p.z - room.z1, m = Math.min(dx, dy, dz), s = 0.095 * p.s;
            const N = m === dx ? [p.x < 0 ? 1 : -1, 0, 0] : m === dy ? [0, -1, 0] : [0, 0, 1]; nrm.push(N);
            const q = m === dx ? [-N[0] * w, p.y, p.z] : m === dy ? [p.x, room.H, p.z] : [p.x, p.y, room.z1 + 0.25]; p.q = q;
            o.position.set(q[0] + N[0] * s * 0.25, q[1] + N[1] * s * 0.25, q[2] + N[2] * s * 0.25); o.scale.setScalar(s); o.lookAt(o.position.x + N[0], o.position.y + N[1], o.position.z + N[2] + (N[1] ? 0.001 : 0)); o.rotateZ((i * 2.4) % 6.28 * 0.12); o.updateMatrix(); l.setMatrixAt(i, o.matrix);
        });
        [a, l].forEach((m) => { m.frustumCulled = false; m.userData.noBatch = true; m.userData.hdSet = true; m.receiveShadow = true; room.group.add(m); });
        const bl = pts.map((p, i) => 1 + (i * 1.7) % 5), v = new V3(), q0 = new T.Quaternion(), q1 = new T.Quaternion(); let t = 0;
        const upd = (dt) => {
            if (!room.group.visible) return; t += dt; const c = cam().position;
            pts.forEach((p, i) => {
                const N = nrm[i], s = 0.095 * p.s; bl[i] -= dt; if (bl[i] < -0.16) bl[i] = 2 + Math.random() * 6;
                o.position.set(p.q[0] + N[0] * s * 0.3, p.q[1] + N[1] * s * 0.3, p.q[2] + N[2] * s * 0.3);
                o.lookAt(o.position.x + N[0], o.position.y + N[1], o.position.z + N[2] + (N[1] ? 0.001 : 0)); q0.copy(o.quaternion);
                o.lookAt(c); q1.copy(o.quaternion); const an = q0.angleTo(q1); o.quaternion.copy(q0).slerp(q1, an > 0.95 ? 0.95 / an : 1);
                o.scale.set(s, s * (bl[i] < 0 ? 0.12 : 1), s); o.updateMatrix(); a.setMatrixAt(i, o.matrix);
            });
            a.instanceMatrix.needsUpdate = true;
        };
        upd(0.01); live(a, upd);
    };
    D.eyeSwarm = function (g) {
        const kids = g.children.slice();
        const lump = memo('lump', () => { const q = new T.SphereGeometry(1, 40, 28), p = q.attributes.position, v = new V3(); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const k = 1 + 0.16 * Math.sin(v.x * 5 + v.y * 3) + 0.12 * Math.sin(v.y * 8 + v.z * 5) + 0.06 * Math.sin(v.z * 17 + v.x * 11); v.multiplyScalar(k); p.setXYZ(i, v.x, v.y, v.z); } q.computeVertexNormals(); q.userData.shared = true; return q; });
        const m = D.mk(lump, memo('lumpm', () => share(M({ color: 0x2a0f1c, roughness: 0.22, normalMap: (D.T.plaster || {}).nm || null, normalScale: new T.Vector2(1.6, 1.6) })))); m.scale.set(0.82, 0.72, 0.82); g.add(m);
        kids.forEach((s) => {
            if (!s.isGroup) { g.remove(s); return; }
            D.strip(s); const b = D.mk(ballGeo(), eyeMat(278, 0.22)); b.scale.setScalar(0.26); s.add(b);
            const d = s.position.clone().normalize().multiplyScalar(0.72 + s.scale.x * 0.12); s.position.copy(d);
        });
        for (let i = 0; i < 16; i++) { const a = i * 2.39, y = 1 - i / 8, r = Math.sqrt(Math.max(0, 1 - y * y)), s = new T.Group(), k = 0.1 + (i % 4) * 0.035; s.position.set(Math.cos(a) * r * 0.86, y * 0.76, Math.sin(a) * r * 0.86); const b = D.mk(ballGeo(), eyeMat(278, 0.22)); b.scale.setScalar(k); s.add(b); g.add(s); }
        const l = new T.PointLight(0x8a3cff, 26, 14, 2); l.userData.hd = true; g.add(l);
        live(g, () => { m.scale.x = 0.82 + Math.sin(performance.now() * 0.003) * 0.02; });
    };

    // people
    const lerp = (o, k, v, a) => { o[k] += (v - o[k]) * a; };
    D.dress = {
        mrsc(g) {
            const R = g.userData.rig, tag = g.userData.tag; D.strip(g, (m) => m === tag); const s = D.body(R, 'mrsc', g), up = R.update;
            if (!s) return g;
            const pale = share(s.eye.material.clone()); pale.color.setHex(0xf4f0e8); pale.map = null; pale.roughness = 0.12; s.eye.material = pale;
            R.update = function (st, dt, sp) { up(st, dt, sp); const wide = st === 'scream' || st === 'run' && R.angry; lerp(R.jaw.rotation, 'x', wide ? 0.42 : 0.02 + Math.max(0, Math.sin(R.t * 1.7)) * 0.03, Math.min(1, dt * 10)); };
            return g;
        },
        mrsg(w) {
            const R = w.userData.rig, tag = w.userData.tag, g = w.children[0], ld = R.ladle; const own = new Set(); ld.traverse((m) => own.add(m));
            D.strip(w, (m) => m === tag || own.has(m)); const s = D.body(R, 'mrsg', g), up = R.update;
            if (!s) return w;
            D.strip(ld); const l1 = D.mk(D.tube('ladle', [[0, 0.12, 0], [0, -0.3, 0], [0, -0.6, 0.02], [0, -0.7, 0.05]], 0.012), D.steel()), l2 = D.mk(D.lathe('ladb', [[0, -0.09], [0.06, -0.08], [0.1, -0.04], [0.115, 0.01], [0.108, 0.012], [0.09, -0.035], [0, -0.075]]), D.steel()); l2.position.set(0, -0.72, 0.12); ld.add(l1, l2); ld.position.set(0, -0.14, 0.05); ld.rotation.x = 0.15;
            const e = share(s.eye.material.clone()); e.emissiveMap = e.map; s.eye.material = e;
            R.update = function (st, dt, sp) { up(st, dt, sp); const mad = st === 'run' || st === 'scream' || R.angry; e.emissive.setHex(mad ? 0xff3a20 : 0x000000); e.emissiveIntensity = mad ? 5 : 0; lerp(R.jaw.rotation, 'x', st === 'scream' ? 0.5 : mad ? 0.34 : 0.02, Math.min(1, dt * 9)); };
            return w;
        },
        alex(w) {
            const R = w.userData.rig, g = w.children[0], pud = R.puddle; D.strip(w, (m) => m === pud); const s = D.body(R, 'alex', g), up = R.update;
            if (!s) return w;
            pud.material = D.tarMat(); pud.geometry = memo('pud', () => blob(1.2, 5)); pud.position.y = 0.012;
            const e = share(s.eye.material.clone()); e.emissiveMap = e.map; e.emissive.setHex(0xffa028); e.emissiveIntensity = 9; s.eye.material = e;
            const top = D.C.alex.h - D.C.alex.j.neck[1];
            const hat = D.mk(memo('toque', () => { const q = new T.LatheGeometry([[0.2, 0], [0.208, 0.02], [0.206, 0.2], [0.2, 0.22], [0.26, 0.27], [0.31, 0.36], [0.31, 0.45], [0.25, 0.54], [0.12, 0.58], [0, 0.585]].map((p) => new T.Vector2(p[0], p[1])), 64), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const a = Math.atan2(p.getZ(i), p.getX(i)), y = p.getY(i), k = y > 0.24 ? 1 + 0.07 * Math.sin(a * 13) + 0.05 * Math.sin(a * 5 + y * 9) : 1; p.setXYZ(i, p.getX(i) * k, y - (y > 0.3 ? 0.07 * Math.sin(a + 1) : 0), p.getZ(i) * k); } q.computeVertexNormals(); q.userData.shared = true; return q; }), D.surf('fabric', '#8d8678', { side: 1 }));
            hat.position.set(0.02, top - 0.17, -0.02); hat.rotation.set(-0.16, 0, 0.14); hat.scale.setScalar(1.02); R.neck.add(hat);
            const drip = memo('drip', () => { const q = new T.LatheGeometry([[0, -0.34], [0.016, -0.33], [0.022, -0.3], [0.012, -0.24], [0.007, -0.12], [0.012, -0.03], [0.03, 0], [0, 0.01]].map((p) => new T.Vector2(p[0], p[1])), 12); q.userData.shared = true; return q; });
            R.drips = [['neck', 0.05, 0.12, 0.17], ['spine', 0.22, 0.3, 0.1], ['spine', -0.24, 0.36, 0.08], ['el1', 0, -0.5, 0.02], ['el-1', 0, -0.55, 0.02], ['hd1', 0.02, -0.32, 0], ['hd-1', 0, -0.34, 0.02], ['jaw', 0, -0.06, 0.16]].map((d) => { const m = D.mk(drip, D.tarMat()); m.position.set(d[1], d[2], d[3]); R[d[0]].add(m); return m; });
            const li = new T.PointLight(0xff8a30, 5, 5, 2); li.position.set(0, 0.3, 0.5); R.neck.add(li);
            R.update = function (st, dt, sp) { up(st, dt, sp); const o = st === 'run' ? 0.42 + Math.sin(R.t * 9) * 0.1 + (R.reach ? 0.16 : 0) : st === 'roar' ? 0.7 : 0.16; lerp(R.jaw.rotation, 'x', o, Math.min(1, dt * 10)); ['1', '-1'].forEach((k) => { R['hd' + k].rotation.x = st === 'run' ? -0.35 : 0; }); };
            return w;
        },
        jan(g) {
            const mop = g.userData.mop; D.strip(g); const R = D.rig(g, 'jan'); D.strip(mop);
            const b = D.solid('wooden_broom'), h = D.fit(b, null, 1.75, null, 0); mop.add(h); mop.position.set(-0.42, 0, 0.42); mop.rotation.z = -0.08;
            const e = share(R.skin.eye.material.clone()); e.emissiveMap = e.map; e.emissive.setHex(0xfff0b0); e.emissiveIntensity = 3; R.skin.eye.material = e;
            const o = new V3().copy(g.position); let ph = 0;
            const cap = D.mk(D.lathe('jcap', [[0.135, 0], [0.137, 0.03], [0.133, 0.07], [0.1, 0.1], [0, 0.112]]), D.surf('fabric', '#2c3a34')); cap.position.set(0, 0.245, 0.0); R.neck.add(cap);
            live(g, (dt) => {
                const sp = Math.min(6, Math.hypot(g.position.x - o.x, g.position.z - o.z) / Math.max(dt, 0.004)); o.copy(g.position); ph += dt * Math.max(0.6, sp) * 2.6; const s = Math.sin(ph), a = clamp(sp / 2, 0, 1) * 0.42, c = Math.cos(ph);
                R.hip1.rotation.x = s * a; R['hip-1'].rotation.x = -s * a; R.kn1.rotation.x = 0.1 + Math.max(0, c) * a * 1.7; R['kn-1'].rotation.x = 0.1 + Math.max(0, -c) * a * 1.7;
                R.spine.rotation.set(0.32, -s * 0.05, 0); R.neck.rotation.set(-0.22, Math.sin(ph * 0.21) * 0.15, 0.12);
                R['sh-1'].rotation.set(-0.85, 0, 0); R['el-1'].rotation.x = -0.75; R.sh1.rotation.x = -0.15 + s * 0.12; R.el1.rotation.x = -0.3;
            });
            return g;
        }
    };

    // keep them blocky
    D.toy = function (g) {
        g.traverse((m) => {
            if (!m.isMesh || !m.material || m.material.transparent || m.material.map) return;
            const p = m.geometry.parameters || {}, old = m.material;
            if (m.geometry.type === 'BoxGeometry') m.geometry = D.bev(p.width, p.height, p.depth, Math.min(0.02, Math.min(p.width, p.height, p.depth) * 0.12));
            m.material = M({ color: old.color.clone().multiplyScalar(0.86), roughness: old.isMeshBasicMaterial ? 0.2 : 0.5 }); m.userData.noBatch = true;
            m.castShadow = m.receiveShadow = true;
        });
        return g;
    };

    // tar
    D.tarMat = () => memo('tar', () => share(M({ color: 0x0b0908, roughness: 0.09, metalness: 0, normalMap: (D.T.plaster || {}).nm || null, normalScale: new T.Vector2(0.5, 0.5) })));
    function blob(r, s) { const g = new T.CircleGeometry(r, 48), p = g.attributes.position; for (let i = 1; i < p.count; i++) { const a = Math.atan2(p.getY(i), p.getX(i)), k = 0.8 + 0.12 * Math.sin(a * 3 + s) + 0.09 * Math.sin(a * 7 + s * 2) + 0.05 * Math.sin(a * 13 + s * 3); p.setXY(i, p.getX(i) * k, p.getY(i) * k); } g.userData.shared = true; return g; }
    D.blob = (i) => memo('blob' + i, () => blob(1, i * 1.7 + 1));

    const ghoul = (id, c) => (n) => n === 'hair' || n === 'lash' || n === 'brow' || n === 'suit' || n === 'shoe' ? null : n === 'eye' ? memo('voideye', () => share(M({ color: 0x050404, roughness: 0.05 }))) : n === 'skin' ? memo('gh' + id + c, () => { const m = skinOf(id, 'skin').clone(); m.color.set(c); m.roughness = 0.34; m.side = T.DoubleSide; return share(m); }) : n === 'teeth' ? memo('ghteeth', () => { const m = skinOf('jan', 'teeth').clone(); m.color.setHex(0xb8a070); return share(m); }) : undefined;
    const armSet = (n) => { const g = D.solid('arms', n, (q) => q === n); g.children.slice().forEach((m) => { if (m.material.name === 'sleeve') g.remove(m); }); return g; };
    D.dress.rush = function (g, amb) {
        const ps = g.userData.puffs, f0 = g.userData.face, face = new T.Group(), c = amb ? 0x9fc4a4 : 0xcfc4bb;
        D.strip(g); face.position.copy(f0.position); face.rotation.copy(f0.rotation); face.position.z = -0.9; g.add(face); g.userData.face = face;
        g.userData.puffs = ps.map((p) => { const s = new T.Sprite(smoke(amb ? 0x0a120b : 0x0b0908, 0.72)), k = p.userData.o.tail ? 3.4 : 2.3; s.userData.o = p.userData.o; g.add(s); s.userData.k = k; return s; });
        const hd = figure(amb ? 'mrsc' : 'jan', { jaw: [0.62, 0, 0] }, ['neck', 'jaw'], ghoul(amb ? 'mrsc' : 'jan', c)), k = amb ? 5.6 : 6.4; hd.scale.set(k * 0.92, k * 1.12, k); hd.position.y = -0.95; face.add(hd);
        const pale = memo('rarm' + amb, () => { const m = D.solid('arms', 'open', (q) => q === 'open').children[0].material.clone(); m.color.setHex(amb ? 0x7c9a80 : 0xa89a90); m.roughness = 0.45; return share(m); }), arms = [];
        for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + 0.35, m = armSet('open'), w = new T.Group(); m.children.forEach((q) => { q.material = pale; q.castShadow = false; }); m.rotation.y = Math.PI; m.scale.set(i % 2 ? 3.4 : -3.4, 3.4, 4.2); w.add(m); w.position.set(Math.cos(a) * 1.35, Math.sin(a) * 1.05, 0.55 + (i % 3) * 0.3); w.rotation.set(-Math.sin(a) * 0.35, Math.cos(a) * 0.35, a); w.userData.a = a; face.add(w); arms.push(w); }
        const l = new T.PointLight(amb ? 0x66ff99 : 0xffc9a0, 11, 9, 2); l.position.set(0.5, -1.6, 2.9); face.add(l);
        let t = 0;
        live(g, (dt) => { t += dt; g.userData.puffs.forEach((s) => { const q = s.scale.x; s.scale.setScalar(s.userData.k * (0.85 + (q % 1) * 0.3)); s.material.rotation += dt * (0.8 + s.userData.o.ph * 0.2); }); arms.forEach((w, i) => { w.rotation.x = -Math.sin(w.userData.a) * 0.35 + Math.sin(t * 13 + i * 2) * 0.22; w.position.z = 0.6 + (i % 3) * 0.3 + Math.sin(t * 9 + i * 1.3) * 0.3; }); hd.rotation.set(Math.sin(t * 21) * 0.05, Math.sin(t * 17) * 0.09, Math.sin(t * 25) * 0.07); });
        return g;
    };
    D.dress.screech = function (g) {
        D.strip(g);
        const hd = figure('mrsg', { jaw: [0.6, 0, 0] }, ['neck', 'jaw'], ghoul('mrsg', 0x6a5a5e)); hd.scale.setScalar(1.05); hd.position.y = -0.42; g.add(hd);
        const legs = [], mt = memo('sarm', () => { const m = D.solid('arms', 'open', (q) => q === 'open').children[0].material.clone(); m.color.setHex(0x4a3f42); m.roughness = 0.3; return share(m); });
        for (let i = 0; i < 6; i++) { const s = i % 2 ? 1 : -1, m = armSet('open'), w = new T.Group(); m.children.forEach((q) => { q.material = mt; }); m.scale.set(s * 1.5, 1.5, 2.0); m.position.set(0, 0.1, -0.5); m.rotation.set(0.35, 0, 0); w.add(m); w.position.set(s * 0.1, -0.2, -0.12 + (i >> 1) * 0.08); w.rotation.set(0, s * (-0.75 - (i >> 1) * 0.55), 0); g.add(w); legs.push(w); }
        const l = new T.PointLight(0xd8c8ff, 3.2, 4, 2); l.position.set(0.15, 0.3, 1); g.add(l); let t = 0;
        live(g, (dt) => { t += dt; hd.rotation.z = Math.sin(t * 2.1) * 0.2; hd.rotation.x = Math.sin(t * 3.3) * 0.08; legs.forEach((w, i) => { w.rotation.x = Math.sin(t * 7 + i * 1.9) * 0.22; }); });
        return g;
    };
    D.dress.giggle = function (g) {
        D.strip(g); const pc = memo('porcl', () => { const m = skinOf('mrsc', 'skin').clone(); m.color.set(0xf2ece4); m.roughness = 0.16; m.side = T.DoubleSide; return share(m); });
        const hd = figure('mrsc', { jaw: [0.34, 0, 0] }, ['neck', 'jaw'], (n) => n === 'skin' ? pc : n === 'suit' || n === 'shoe' ? null : undefined); hd.scale.set(2.1, 2.0, 2.1); hd.position.y = -0.42; g.add(hd); const legs = [];
        for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.78, m = armSet('open'), w = new T.Group(); m.children.forEach((q) => { q.material = pc; }); m.scale.set(1.2, 1.2, 1.5); m.position.z = -0.1; m.rotation.x = Math.PI / 2.4; w.add(m); w.position.set(Math.cos(a) * 0.16, 0.12, Math.sin(a) * 0.16); w.rotation.y = -a + Math.PI / 2; g.add(w); legs.push(w); }
        let t = Math.random() * 9; live(g, (dt) => { t += dt; hd.rotation.z = Math.sin(t * 0.9) * 0.35; legs.forEach((w, i) => { w.rotation.x = Math.sin(t * 5 + i * 1.6) * 0.1; }); }); return g;
    };
    const ghostMat = () => memo('ghost', () => share(new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: { t: { value: 0 } }, vertexShader: 'varying vec3 n,v,p;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;v=-m.xyz;p=position;gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform float t;varying vec3 n,v,p;void main(){float f=pow(1.-abs(dot(normalize(n),normalize(v))),1.7);float w=.6+.4*sin(p.y*46.+t*7.+sin(p.x*20.+t*2.)*2.);gl_FragColor=vec4(vec3(.18,.62,1.)*(f*2.4+.09)*w*smoothstep(.05,.9,p.y),1.);}' })));
    D.dress.halt = function (g) {
        D.strip(g); const b = figure('jan', { spine: [0.18, 0, 0], neck: [0.1, 0, 0.35], jaw: [0.5, 0, 0], sh1: [-1.25, 0, 0.18], 'sh-1': [-1.25, 0, -0.18], el1: [-0.25, 0, 0], 'el-1': [-0.25, 0, 0], hd1: [-0.5, 0, 0], 'hd-1': [-0.5, 0, 0] }, null, (n) => n === 'lash' || n === 'brow' ? null : ghostMat());
        b.scale.setScalar(1.25); b.traverse((m) => { m.castShadow = false; }); g.add(b); const l = new T.PointLight(0x58b8ff, 40, 12, 2); l.position.set(0, 1.9, 0.9); g.add(l); let t = 0;
        live(g, (dt) => { t += dt; ghostMat().uniforms.t.value = t; b.position.y = 0.12 + Math.sin(t * 1.6) * 0.07; l.intensity = 34 + Math.sin(t * 9) * 8; });
        return g;
    };

    // jumpscares in 3D
    const J = { on: 0 };
    D.jump = function (by, secs) {
        if (!D.on) return false;
        if (!J.sc) { J.sc = new T.Scene(); J.cam = new T.PerspectiveCamera(46, 1, 0.05, 20); J.k = new T.PointLight(0xffe2c4, 9, 8, 2); J.k.position.set(0.35, -0.45, 0.35); J.r = new T.PointLight(0xff3018, 9, 8, 2); J.r.position.set(-0.9, 0.5, -1.2); J.sc.add(J.k, J.r); J.h = new T.Group(); J.sc.add(J.h); }
        while (J.h.children.length) J.h.remove(J.h.children[0]);
        const id = { alex: 'alex', mrsc: 'mrsc', mrsg: 'mrsg', janitor: 'jan', ambush: 'mrsc', screech: 'mrsg', eyes: 'eyes', timothy: 'spider' }[by] || 'jan', real = by === 'alex' || by === 'mrsc' || by === 'mrsg' || by === 'janitor';
        let f;
        if (id === 'eyes') { f = new T.Group(); D.eyeSwarm(f); f.scale.setScalar(0.5); f.children.forEach((c) => { if (c.isGroup) c.lookAt(0, 0, 3); }); }
        else if (id === 'spider') f = spider();
        else { f = figure(id, { jaw: [0.72, 0, 0] }, ['neck', 'jaw'], real ? null : ghoul(id, by === 'ambush' ? 0x9fc4a4 : 0xcabfb6)); const s = 1.75 / D.C[id].h * 1.55; f.scale.setScalar(s * 0.92); f.position.y = -0.17 * s * 0.92 + 0.02; }
        J.h.add(f); J.t = 0; J.on = J.len = secs || 0.75; return true;
    };
    function spider() {
        const g = new T.Group(), fur = memo('fur', () => share(M({ color: 0x1b120d, roughness: 0.85, normalMap: (D.T.velvet || {}).nm || null, normalScale: new T.Vector2(2, 2) })));
        const ab = D.mk(D.lathe('spab', [[0, -0.2], [0.09, -0.17], [0.15, -0.08], [0.165, 0.02], [0.13, 0.13], [0.05, 0.19], [0, 0.2]]), fur); ab.rotation.x = 1.3; ab.position.set(0, 0.05, -0.25); g.add(ab);
        const hd = D.mk(new T.SphereGeometry(0.11, 24, 16), fur); hd.scale.set(1, 0.75, 1.1); g.add(hd);
        for (let i = 0; i < 8; i++) { const e = D.mk(new T.SphereGeometry(i < 2 ? 0.024 : 0.013, 14, 10), memo('spe', () => share(M({ color: 0x040303, roughness: 0.04 })))); e.position.set((i % 2 ? 1 : -1) * (0.028 + (i >> 1) * 0.018), 0.03 + (i >> 1) * 0.012, 0.112 - (i >> 1) * 0.012); g.add(e); const s = i % 2 ? 1 : -1, k = (i >> 1) - 1.5, w = [[s * 0.07, 0, k * 0.05], [s * 0.26, 0.2, 0.05 + k * -0.14], [s * 0.42, 0.12, 0.08 - k * 0.26], [s * 0.5, -0.22, 0.1 - k * 0.34]]; g.add(D.mk(D.tube('spl' + i, w, 0.013), fur)); }
        [-1, 1].forEach((s) => g.add(D.mk(D.tube('spf' + s, [[s * 0.03, -0.03, 0.1], [s * 0.035, -0.07, 0.14], [s * 0.015, -0.12, 0.13]], 0.011), fur)));
        return g;
    }
    D.jumpDraw = function (R, aspect, env) {
        if (!(J.on > 0)) return;
        const now = performance.now() / 1000; J.on -= Math.min(0.1, Math.max(0, now - (J.t || now))); J.t = now; const p = 1 - Math.max(0, J.on) / J.len, z = -0.95 + Math.min(1, p * 5) * 0.42, sh = 0.02 * (1 - p * 0.5);
        J.h.position.set((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh, z); J.h.rotation.set((Math.random() - 0.5) * 0.06, (Math.random() - 0.5) * 0.08, (Math.random() - 0.5) * 0.1);
        J.cam.aspect = aspect; J.cam.updateProjectionMatrix(); J.sc.environment = env; R.clearDepth(); R.render(J.sc, J.cam);
        if (J.on <= 0) while (J.h.children.length) J.h.remove(J.h.children[0]);
    };

    const flame = () => memo('flame', () => share(new T.ShaderMaterial({
        transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { t: { value: 0 } },
        vertexShader: 'varying vec2 u;void main(){u=uv;vec4 m=modelViewMatrix*vec4(0.,0.,0.,1.);vec2 s=vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz));m.xy+=position.xy*s;gl_Position=projectionMatrix*m;}',
        fragmentShader: 'uniform float t;varying vec2 u;float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){float y=u.y;float w=(n(vec2(y*3.-t*3.5,t*.7))-.5)*.34*y*y+(n(vec2(y*7.-t*6.,4.))-.5)*.1*y;float x=(u.x-.5+w)*2.;float r=.40*pow(max(y,0.),.42)*pow(max(1.-y,0.),.75)*1.6;float d=abs(x)/max(r,.001);float b=smoothstep(1.,.25,d)*smoothstep(0.,.06,y);float c=smoothstep(.75,.0,d)*smoothstep(1.,.25,y);vec3 k=mix(vec3(2.6,.62,.06),vec3(6.,3.6,1.25),c);k=mix(vec3(.12,.3,1.5),k,smoothstep(.02,.26,y));gl_FragColor=vec4(k*b*1.5,b);}' })));
    D.flameMat = flame;
    const hmat = (c, r, m, o) => share(M(Object.assign({ color: c, roughness: r, metalness: m || 0 }, o || {})));
    D.ware = (id) => { const g = D.HI && D.HI[id]; if (!g) return null; const c = g.clone(true); c.visible = true; c.position.set(0, 0, 0); c.rotation.set(0, 0, 0); c.scale.setScalar(1); c.traverse((m) => { m.visible = true; m.userData = {}; }); const k = []; c.traverse((m) => { if (m.material && m.material.isShaderMaterial) k.push(m); }); k.forEach((m) => m.parent.remove(m)); return c; };
    D.ball = ballGeo; D.eyeMat = eyeMat;
    D.hands = function (H, texOf) {
        D.HI = H.items;
        const S = H.scene; [H.R, H.L].forEach((A) => {
            D.toy(A.arm); A.arm.traverse((m) => { m.castShadow = m.receiveShadow = false; });
        });
        S.remove(H.amb); S.remove(H.dir); S.remove(H.pl); H.lp = [0, 1, 2].map(() => { const l = new T.PointLight(0xffffff, 0, 17, 2); S.add(l); return l; });
        const probe = new T.LightProbe(); probe.sh.coefficients[0].set(1, 0, 0); S.add(probe); H.env = probe; H.pl.decay = 2; H.pl.distance = 2; S.add(H.pl);
        const I = H.items, brass = hmat(0xd9ac55, 0.28, 1), steel = hmat(0xc4c8cc, 0.22, 1), black = hmat(0x101012, 0.5), put = (id, o, x, y, z, rx, ry, rz) => { o.position.set(x || 0, y || 0, z || 0); o.rotation.set(rx || 0, ry || 0, rz || 0); I[id].add(o); return o; };
        const model = (id, name, size, x, y, z, rx, ry, rz, want) => { const g = D.solid(name, want ? 'h' : '', want), e = D.fit(g, null, size, null, 0), w = new T.Group(); const bb = D.box3(g); e.position.y = -size / 2; w.add(e); return put(id, w, x, y, z, rx, ry, rz); };
        const wipe = (id) => { const g = I[id]; D.strip(g, (m) => m === H.revGlow || m === H.beam); return g; };
        const L = (k, p, s) => D.lathe('h' + k, p, s || 32), mk = (g, m) => D.mk(g, m);
        wipe('lighter'); { const g = D.parts('vintage_lighter'), bb = new T.Box3().setFromObject(g), s = bb.getSize(new V3()), k = 0.062 / Math.max(0.001, s.y > s.x ? s.y * 0.62 : s.y), w = new T.Group(); const c = bb.getCenter(new V3()); g.scale.setScalar(k); g.position.set(-c.x * k, -bb.min.y * k - 0.028, -c.z * k); w.add(g); put('lighter', w, 0.0, 0.004, 0, 0, 0.35, 0);
            const f = new T.Mesh(new T.PlaneGeometry(1, 1).translate(0, 0.5, 0), flame()); f.scale.set(0.038, 0.062, 1); f.frustumCulled = false; const fl = new T.Group(); fl.position.set(-0.004, 0.035, 0); fl.add(f); I.lighter.add(fl); H.flame = null; H.flameHD = fl; }
        wipe('flashlight'); { const g = D.solid('small_plastic_torch'), bb = D.box3(g), s = bb.getSize(new V3()), c = bb.getCenter(new V3()), w = new T.Group(), k = 0.19 / Math.max(s.x, s.y, s.z), ax = s.x > s.z ? 1 : 0; g.scale.setScalar(k); g.position.set(-c.x * k, -c.y * k, -c.z * k); w.add(g); put('flashlight', w, 0, 0, -0.03, 0, ax ? -Math.PI / 2 : 0, 0);
            H.lens = null; const ln = mk(L('len', [[0, 0], [0.021, 0], [0.021, 0.002], [0, 0.003]]), D.glow(22, 19, 13)); put('flashlight', ln, 0, 0, -0.126, Math.PI / 2); H.lensHD = ln; }
        wipe('stopwatch'); model('stopwatch', 'pocket_watch', 0.082, -0.01, 0.045, 0, 0, 0, 0); H.watchHand = null;
        wipe('bandage'); model('bandage', 'medical_tape', 0.045, -0.005, 0.03, 0, 0, 0.4, 0.2);
        wipe('book'); { const g = mk(D.bev(0.028, 0.2, 0.145, 0.004), D.surf('leather', '#7a2a20', { rough: 0.7 })), p = mk(D.bev(0.022, 0.192, 0.139, 0.001), hmat(0xd8c9a0, 0.95)); put('book', g, 0, 0.07, 0); put('book', p, 0, 0.07, 0.005); }
        wipe('key'); put('key', mk(U.keyGeo(), brass), 0, 0.01, 0, 0, 0, Math.PI / 2).scale.setScalar(0.34);
        wipe('skeleton'); put('skeleton', mk(U.keyGeo(), steel), 0, 0.01, 0, 0, 0, Math.PI / 2).scale.setScalar(0.38);
        wipe('crucifix'); { const w = D.wood(0x4a2c15, 1.3); put('crucifix', mk(D.bev(0.018, 0.17, 0.012, 0.003), w), 0, 0.055, 0); put('crucifix', mk(D.bev(0.09, 0.018, 0.012, 0.003), w), 0, 0.098, 0); put('crucifix', mk(D.bev(0.007, 0.13, 0.006, 0.002), brass), 0, 0.06, 0.007); put('crucifix', mk(D.bev(0.066, 0.006, 0.006, 0.002), brass), 0, 0.098, 0.007); }
        const lab = (id, r, h, y, t, bg, fg) => { const m = new T.Mesh(new T.CylinderGeometry(r, r, h, 36, 1, true), M({ map: texOf(t, bg, fg), roughness: 0.55 })); m.frustumCulled = false; put(id, m, 0, y, 0, 0, -1.2); };
        wipe('vitamins'); put('vitamins', mk(L('vb', [[0, -0.038], [0.024, -0.038], [0.027, -0.035], [0.027, 0.03], [0.02, 0.042], [0.02, 0.046]]), hmat(0xc4560c, 0.18, 0, { transparent: true, opacity: 0.82 })), 0, 0.03, 0); put('vitamins', mk(L('vc', [[0.0225, 0], [0.024, 0.002], [0.024, 0.018], [0.022, 0.02], [0, 0.02]], 40), hmat(0xeeebe2, 0.45)), 0, 0.072, 0); lab('vitamins', 0.0274, 0.042, 0.026, 'VITAMINS', '#f2efe6', '#b34a10');
        wipe('battery'); put('battery', mk(L('bt', [[0, -0.034], [0.0165, -0.034], [0.017, -0.033], [0.017, 0.012]]), hmat(0x15161a, 0.3, 0.5)), 0, 0.02, 0); put('battery', mk(L('bt2', [[0.0171, 0.012], [0.0171, 0.032], [0.016, 0.034], [0.006, 0.034], [0.006, 0.038], [0, 0.038]]), hmat(0xb87333, 0.25, 1)), 0, 0.02, 0);
        wipe('lockpick'); put('lockpick', mk(D.tube('lp', [[0, -0.04, 0], [0, 0.05, 0], [0, 0.085, 0], [0.006, 0.095, 0], [0.012, 0.09, 0]], 0.0016), steel), -0.004, 0.02, 0); put('lockpick', mk(D.tube('lp2', [[0, -0.04, 0], [0, 0.06, 0], [0.012, 0.075, 0]], 0.0014), steel), 0.006, 0.02, 0.003); put('lockpick', mk(D.bev(0.014, 0.05, 0.008, 0.003), black), 0, -0.005, 0);
        wipe('smoothie'); put('smoothie', mk(L('sm', [[0, -0.05], [0.026, -0.05], [0.035, 0.05], [0.0365, 0.052]]), hmat(0xd96f8c, 0.25, 0, { transparent: true, opacity: 0.93 })), 0, 0.04, 0); put('smoothie', mk(L('sm2', [[0.037, 0.05], [0.038, 0.054], [0.035, 0.066], [0.02, 0.078], [0, 0.081]]), hmat(0xe8eef0, 0.08, 0, { transparent: true, opacity: 0.4 })), 0, 0.04, 0); put('smoothie', mk(D.tube('straw', [[0, 0, 0], [0.004, 0.09, 0], [0.012, 0.14, 0], [0.03, 0.155, 0]], 0.0032), hmat(0xc03030, 0.4)), 0, 0.06, 0);
        wipe('flare'); put('flare', mk(L('fl', [[0, -0.07], [0.0125, -0.07], [0.013, -0.068], [0.013, 0.07]]), hmat(0xa81a14, 0.75)), 0, 0.03, 0); put('flare', mk(L('fl2', [[0.0136, 0.05], [0.0142, 0.052], [0.0142, 0.082], [0.012, 0.085], [0, 0.085]]), hmat(0x1c1a18, 0.6)), 0, 0.03, 0);
        wipe('revive'); put('revive', mk(L('rv', [[0, -0.035], [0.016, -0.034], [0.018, -0.028], [0.018, 0.02], [0.008, 0.032], [0.008, 0.044]]), hmat(0xcfe8f4, 0.03, 0, { transparent: true, opacity: 0.35 })), 0, 0.03, 0); put('revive', mk(L('rv2', [[0, -0.03], [0.015, -0.03], [0.015, 0.016], [0, 0.018]]), D.glow(0.5, 2.6, 6)), 0, 0.03, 0); put('revive', mk(L('rv3', [[0.0085, 0.036], [0.0095, 0.038], [0.0095, 0.05], [0, 0.052]]), hmat(0x6a4a2c, 0.9)), 0, 0.03, 0);
        if (I.meatball) { wipe('meatball'); }
        Object.keys(I).forEach((k) => { I[k].position.y = k === 'flashlight' ? 0.014 : 0.03; I[k].scale.setScalar(k === 'flashlight' ? 1.1 : 1.25); });
        H.scene.traverse((m) => { m.frustumCulled = false; });
    };
    D.handsTick = function (H, eq, pool, cam, scene, S) {
        const fl = eq === 'flashlight';
        H.scene.environment = scene.environment; H.env.sh.coefficients[0].copy(D.L.lp.sh.coefficients[0]); H.env.sh.coefficients[0].y = 0;
        const near = pool.filter((l) => l.intensity > 0).sort((a, b) => a.position.distanceToSquared(cam.position) / a.intensity - b.position.distanceToSquared(cam.position) / b.intensity);
        H.lp.forEach((l, i) => { const p = near[i]; if (!p) { l.intensity = 0; return; } l.position.copy(p.position); l.color.copy(p.color); l.intensity = p.intensity * 0.85; });
        const lit = eq === 'lighter' && !S.P.hidden, t = S.time; H.pl.intensity = lit ? 0.055 + Math.sin(t * 13) * 0.008 : eq === 'revive' ? 0.03 : 0; H.pl.color.setRGB(lit ? 1 : 0.3, lit ? 0.5 : 0.7, lit ? 0.18 : 1);
        if (H.flameHD) { H.flameHD.visible = lit; flame().uniforms.t.value = t; H.flameHD.updateWorldMatrix(true, false); if (lit) { H.pl.position.setFromMatrixPosition(H.flameHD.matrixWorld); H.pl.position.y += 0.03; } else H.pl.position.setFromMatrixPosition(H.holder.matrixWorld); }
        if (H.lensHD) H.lensHD.visible = !!(S.flashOn && fl && S.battery > 0); if (H.beam) H.beam.visible = false;
    };

    let mote = null;
    function dust(dt) {
        if (!D.root || D.lv < 1) return;
        if (!mote || mote.parent !== D.root) {
            const n = 240, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { p[i * 3] = (Math.random() - 0.5) * 12; p[i * 3 + 1] = Math.random() * 4.2; p[i * 3 + 2] = (Math.random() - 0.5) * 12; }
            const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.userData.shared = true;
            mote = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { c: { value: new V3() }, t: { value: 0 }, l: { value: [new T.Vector4(), new T.Vector4(), new T.Vector4()] }, h: { value: 1 } }, vertexShader: 'uniform vec3 c;uniform float t,h;uniform vec4 l[3];varying float a;void main(){vec3 p=position+vec3(sin(t*.11+position.y*3.),sin(t*.07+position.x*2.)*.4,cos(t*.09+position.x))*.6;p.xz=mod(p.xz-c.xz+6.,12.)-6.+c.xz;p.y=mod(p.y,4.2)+.05;a=0.;for(int i=0;i<3;i++){float d=distance(p,l[i].xyz);a+=l[i].w/(1.+d*d);}vec4 m=viewMatrix*vec4(p,1.);a*=smoothstep(.25,.9,-m.z)*smoothstep(6.,3.,-m.z);gl_PointSize=clamp(h*.0042/-m.z,1.,5.);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(1.,.8,.55)*a*.02*smoothstep(.5,.1,d),1.);}' }));
            mote.frustumCulled = false; mote.userData.noBatch = true; D.root.add(mote);
        }
        const u = mote.material.uniforms; u.t.value += dt; u.c.value.copy(cam().position); u.h.value = D.F.h || 700;
        D.pool().slice(0, 3).forEach((p, i) => u.l.value[i].set(p.position.x, p.position.y, p.position.z, p.intensity));
    }
})();
