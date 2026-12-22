(function () {
    'use strict';
    if (typeof THREE === 'undefined') return;
    const BASE = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '');
    const PACKS = ['t0', 't1', 'm0', 'm1', 'm2', 'm3', 'm4', 'm5', 'm6', 'm7', 'c0', 'c1', 'pic', 's0'];
    const D = window.DHD = { on: false, ready: false, lv: 2, M: {}, T: {}, C: {}, Z: {}, P: [], n: 0 };
    const V3 = THREE.Vector3;
    const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
    let rend = null;

    // loading
    let jobs = [];
    function bytes(b) {
        const s = atob(b), n = s.length, a = new Uint8Array(n);
        for (let i = 0; i < n; i++) a[i] = s.charCodeAt(i);
        return a;
    }
    function mkTex(b64, o) {
        const im = new Image(), t = new THREE.Texture(im);
        const url = URL.createObjectURL(new Blob([bytes(b64)], { type: 'image/webp' }));
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.userData = { shared: true };
        im.src = url;
        const done = () => { t.needsUpdate = true; t.anisotropy = D.aniso || 8; if (D.half) shrink(t); URL.revokeObjectURL(url); };
        jobs.push(new Promise((r) => { im.onload = r; im.onerror = r; }).then(done, done));
        if (o) Object.assign(t, o);
        return t;
    }
    function shrink(t) {
        const im = t.image, w = im.naturalWidth >> 1, h = im.naturalHeight >> 1;
        if (w < 200) return;
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        c.getContext('2d').drawImage(im, 0, 0, w, h); t.image = c;
    }
    D.put = function (p) {
        for (const k in p.t || {}) { const s = p.t[k], o = D.T[k] = {}; for (const c in s) o[c] = mkTex(s[c]); }
        for (const k in p.m || {}) addModel(D.M, k, p.m[k]);
        for (const k in p.c || {}) addModel(D.C, k, p.c[k]);
        for (const k in p.s || {}) D.Z[k] = p.s[k];
        for (const k of p.pic || []) D.P.push(mkTex(k));
    };
    function addModel(to, k, m) {
        const im = {};
        for (const i in m.img) im[i] = mkTex(m.img[i]);
        m.img = im; to[k] = m;
    }
    function script(n) {
        return new Promise((res, rej) => {
            const s = document.createElement('script');
            s.src = BASE + n + '.js?v=1'; s.async = true;
            s.onload = () => res(); s.onerror = () => { s.remove(); rej(new Error('pack ' + n)); };
            document.head.appendChild(s);
        });
    }
    D.load = function (step) {
        if (D.ready) return Promise.resolve(true);
        if (D.loading) return D.loading;
        let n = 0;
        const need = D.quick || PACKS;
        D.half = D.lv < 2;
        const tick = () => { n++; if (step) step(n / (need.length + 1)); };
        D.loading = Promise.all(need.map((p) => script(p).then(tick))).then(() => Promise.all(jobs)).then(() => {
            jobs = []; D.ready = true; tick(); return true;
        }).catch((e) => { console.warn('HD assets missing, using the classic look:', e.message); D.failed = true; D.loading = null; return false; });
        return D.loading;
    };
    D.more = function (p) { return script(p).then(() => Promise.all(jobs)).then(() => { jobs = []; }); };

    // models
    function prim(g) {
        if (g.geo) return g.geo;
        const b = g.b, n = g.v, geo = new THREE.BufferGeometry();
        const p = new Uint16Array(bytes(g.p).buffer), nn = new Int8Array(bytes(g.n).buffer), t = new Uint16Array(bytes(g.t).buffer);
        const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
        for (let i = 0; i < n; i++) {
            for (let k = 0; k < 3; k++) { pos[i * 3 + k] = b[k] + p[i * 3 + k] / 65535 * (b[k + 3] - b[k]); nor[i * 3 + k] = nn[i * 3 + k] / 127; }
            for (let k = 0; k < 2; k++) uv[i * 2 + k] = b[6 + k] + t[i * 2 + k] / 65535 * (b[8 + k] - b[6 + k]);
        }
        geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
        geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
        geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
        geo.setIndex(new THREE.BufferAttribute(new Uint16Array(bytes(g.i).buffer), 1));
        if (g.s) {
            geo.setAttribute('skinIndex', new THREE.BufferAttribute(bytes(g.s), 4));
            geo.setAttribute('skinWeight', new THREE.BufferAttribute(bytes(g.w), 4, true));
        }
        geo.userData.shared = true;
        g.p = g.n = g.t = g.i = g.s = g.w = null;
        return (g.geo = geo);
    }
    const toS = (x) => Math.pow(Math.max(0, x), 1 / 2.2);
    function mdMat(m, d) {
        if (d.mat) return d.mat;
        const o = { roughness: 1, metalness: 0 };
        if (d.d) o.map = m.img[d.d];
        if (d.nm) o.normalMap = m.img[d.nm];
        if (d.a) { o.roughnessMap = o.metalnessMap = m.img[d.a]; o.metalness = 1; }
        if (d.mr) { o.metalness = d.mr[0]; o.roughness = d.mr[1]; }
        const r = new THREE.MeshStandardMaterial(o);
        if (d.c) { r.color.setRGB(toS(d.c[0]), toS(d.c[1]), toS(d.c[2])); if (d.c[3] < 1) { r.transparent = true; r.opacity = d.c[3]; r.depthWrite = false; } }
        if (d.al === 'M') { r.alphaTest = 0.45; r.side = THREE.DoubleSide; }
        if (d.al === 'B' && !r.transparent) { r.transparent = true; r.side = THREE.DoubleSide; if (/glass/i.test(d.n)) { r.opacity = 0.22; r.depthWrite = false; } }
        if (d.e) { r.emissiveMap = m.img[d.e]; r.emissive.setHex(0xffffff); }
        r.userData.shared = true; r.name = d.n;
        return (d.mat = r);
    }
    // one upload a frame
    D.primOf = prim; D.matOf = mdMat;
    D.warm = [];
    D.queue = function (root) {
        root.traverse((o) => { const m = o.material; if (m) ['map', 'normalMap', 'roughnessMap'].forEach((k) => { const t = m[k]; if (t && t.image && !(t.userData && t.userData.up)) { t.userData = Object.assign({}, t.userData, { up: true }); D.warm.push(t); } }); });
    };
    function mk(geo, m, cast) {
        const me = new THREE.Mesh(geo, m);
        me.userData.noBatch = true;
        me.castShadow = cast !== false && !m.transparent; me.receiveShadow = true;
        return me;
    }
    D.mk = mk;
    D.parts = function (id, want) {
        const m = D.M[id], out = {}, g = new THREE.Group();
        if (!m) return null;
        m.parts.forEach((p) => {
            if (want && !want(p.n)) return;
            const h = new THREE.Group(); h.position.fromArray(p.o);
            p.g.forEach((q) => h.add(mk(prim(q), mdMat(m, m.mats[q.m]))));
            out[p.n] = h; g.add(h);
        });
        g.userData.parts = out;
        return g;
    };
    D.solid = function (id, key, want) {
        const m = D.M[id];
        if (!m) return null;
        const k = key || '*', c = m.sol || (m.sol = {});
        if (!c[k]) {
            const by = {};
            m.parts.forEach((p) => { if (!want || want(p.n)) p.g.forEach((q) => (by[q.m] = by[q.m] || []).push([prim(q), p.o])); });
            c[k] = Object.keys(by).map((i) => ({ g: join(by[i]), m: mdMat(m, m.mats[i]) }));
            const bb = new THREE.Box3();
            c[k].forEach((x) => { x.g.computeBoundingBox(); bb.union(x.g.boundingBox); });
            c[k].bb = bb;
        }
        const g = new THREE.Group();
        c[k].forEach((x) => g.add(mk(x.g, x.m)));
        g.userData.bb = c[k].bb;
        return g;
    };
    function join(list) {
        if (list.length === 1 && !list[0][1].some((x) => x)) return list[0][0];
        let v = 0, i = 0;
        list.forEach((l) => { v += l[0].attributes.position.count; i += l[0].index.count; });
        const P = new Float32Array(v * 3), N = new Float32Array(v * 3), U = new Float32Array(v * 2), I = v > 65535 ? new Uint32Array(i) : new Uint16Array(i);
        let a = 0, b = 0;
        list.forEach((l) => {
            const g = l[0], o = l[1], p = g.attributes.position.array, c = p.length / 3;
            for (let k = 0; k < c; k++) for (let q = 0; q < 3; q++) P[(a + k) * 3 + q] = p[k * 3 + q] + o[q];
            N.set(g.attributes.normal.array, a * 3); U.set(g.attributes.uv.array, a * 2);
            for (let k = 0; k < g.index.count; k++) I[b + k] = g.index.array[k] + a;
            a += c; b += g.index.count;
        });
        const r = new THREE.BufferGeometry();
        r.setAttribute('position', new THREE.BufferAttribute(P, 3)); r.setAttribute('normal', new THREE.BufferAttribute(N, 3)); r.setAttribute('uv', new THREE.BufferAttribute(U, 2));
        r.setIndex(new THREE.BufferAttribute(I, 1)); r.userData.shared = true;
        return r;
    }
    D.join = join;
    D.box3 = function (g) { return g.userData.bb || (g.userData.bb = new THREE.Box3().setFromObject(g)); };
    D.fit = function (g, w, h, d, ry) {
        const bb = D.box3(g), s = bb.getSize(new V3()), c = bb.getCenter(new V3());
        const k = [w && w / s.x, h && h / s.y, d && d / s.z], any = k.filter((x) => x);
        const u = any.length ? Math.min.apply(0, any) : 1;
        const e = new THREE.Group();
        g.scale.set(k[0] || u, k[1] || u, k[2] || u);
        g.position.set(-c.x * g.scale.x, -bb.min.y * g.scale.y, -c.z * g.scale.z);
        e.add(g); e.rotation.y = ry || 0;
        return e;
    };
    D.add = function (room, id, x, y, z, w, h, d, ry, key, want) {
        const g = D.solid(id, key, want);
        if (!g) return null;
        const e = D.fit(g, w, h, d, ry);
        e.position.set(x, y, z);
        freeze(e); room.group.add(e);
        return e;
    };
    function freeze(e) { e.updateMatrix(); e.traverse((o) => { if (o !== e) { o.updateMatrix(); o.matrixAutoUpdate = false; } }); }
    D.freeze = freeze;

    // skinned people
    D.body = function (R, id, root) {
        const c = D.C[id];
        if (!c) return null;
        const J = c.j, set = (n, p) => {
            const o = R[n], a = J[n], b = p ? J[p] : [0, 0, 0];
            if (!o) return;
            o.position.set(a[0] - b[0], a[1] - b[1], a[2] - b[2]); o.rotation.set(0, 0, 0);
        };
        const grp = (n, par) => { if (!R[n]) { R[n] = new THREE.Group(); R[par].add(R[n]); } };
        grp('jaw', 'neck'); ['1', '-1'].forEach((s) => { grp('hd' + s, 'el' + s); grp('ft' + s, 'kn' + s); });
        set('hips'); set('spine', 'hips'); set('neck', 'spine'); set('jaw', 'neck');
        ['1', '-1'].forEach((s) => { set('sh' + s, 'spine'); set('el' + s, 'sh' + s); set('hd' + s, 'el' + s); set('hip' + s, 'hips'); set('kn' + s, 'hip' + s); set('ft' + s, 'kn' + s); });
        const bones = c.jn.map((n) => R[n]);
        const inv = c.jn.map((n) => new THREE.Matrix4().makeTranslation(-J[n][0], -J[n][1], -J[n][2]));
        const sk = new THREE.Skeleton(bones, inv), out = {};
        c.parts[0].g.forEach((q) => {
            const md = c.mats[q.m], m = mdMat(c, md);
            m.skinning = true;
            const me = new THREE.SkinnedMesh(prim(q), m);
            me.frustumCulled = false; me.userData.noBatch = true;
            me.castShadow = md.n !== 'lash' && md.n !== 'brow'; me.receiveShadow = true;
            me.bind(sk, new THREE.Matrix4());
            root.add(me); out[md.n] = me;
        });
        R.skin = out;
        return out;
    };
    D.strip = function (o, keep) {
        const kill = [];
        o.traverse((m) => { if ((m.isMesh || m.isSprite) && !(keep && keep(m))) kill.push(m); });
        kill.forEach((m) => { if (m.parent) m.parent.remove(m); });
    };

    // shader patches
    (function () {
        const C = THREE.ShaderChunk, on = (a, b) => '\n#ifdef PHYSICALLY_CORRECT_LIGHTS\n' + a + '\n#else\n' + (b || '') + '\n#endif\n';
        const pw = (x) => `pow(max(${x}, vec3(0.0)), vec3(2.2))`;
        C.map_fragment = on(`diffuseColor.rgb = ${pw('diffuseColor.rgb')};`) + C.map_fragment.replace('diffuseColor *= texelColor;', on(`texelColor.rgb = ${pw('texelColor.rgb')};`) + 'diffuseColor *= texelColor;');
        C.map_particle_fragment = on(`diffuseColor.rgb = ${pw('diffuseColor.rgb')};`) + C.map_particle_fragment.replace('vec4 mapTexel = texture2D( map, uv );', 'vec4 mapTexel = texture2D( map, uv );\n' + on(`mapTexel.rgb = ${pw('mapTexel.rgb')};`));
        C.emissivemap_fragment = on(`totalEmissiveRadiance = ${pw('totalEmissiveRadiance')};`) + C.emissivemap_fragment.replace('totalEmissiveRadiance *=', on(`emissiveColor.rgb = ${pw('emissiveColor.rgb')};`) + 'totalEmissiveRadiance *=');
        C.fog_fragment = C.fog_fragment.replace('fogColor, fogFactor', on(`${pw('fogColor')}`, 'fogColor') + ', fogFactor');
        C.roughnessmap_fragment = C.roughnessmap_fragment.replace('roughnessFactor *= texelRoughness.g;', 'roughnessFactor *= texelRoughness.g;\n' + on('diffuseColor.rgb *= mix(1.0, texelRoughness.r, 0.75);'));
        // probe = room data
        C.lights_fragment_begin = C.lights_fragment_begin.replace('irradiance += getLightProbeIrradiance( lightProbe, geometry );', on('', 'irradiance += getLightProbeIrradiance( lightProbe, geometry );'));
        let e = C.envmap_physical_pars_fragment.split('envMapColor.rgb * envMapIntensity;').join('envMapColor.rgb * envMapIntensity' + '\n' + on('* lightProbe[0].x') + ';');
        e = e.replace('float specularMIPLevel =', on(`if (lightProbe[0].y > 0.5) {
                vec3 wp = (-vViewPosition - viewMatrix[3].xyz) * mat3(viewMatrix);
                vec3 rd = reflectVec + vec3(1e-5);
                vec3 a = (lightProbe[2] - wp) / rd, b = (lightProbe[1] - wp) / rd, mx = max(a, b);
                float t = max(min(min(mx.x, mx.y), mx.z), 0.0);
                reflectVec = normalize(mix(wp + rd * t - lightProbe[3], reflectVec, roughness * roughness));
            }`) + 'float specularMIPLevel =');
        C.envmap_physical_pars_fragment = e;
        const L = THREE.ShaderLib.physical;
        L.fragmentShader = L.fragmentShader.replace('#include <envmap_physical_pars_fragment>\n', '').replace('#include <lights_pars_begin>', '#include <lights_pars_begin>\n#include <envmap_physical_pars_fragment>');
    })();

    const F = D.F = { w: 0, h: 0, ok: false, t: 0, exp: 1, hurt: 0 };
    const VS = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
    const sm = (fs, u, o) => new THREE.ShaderMaterial(Object.assign({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false }, o || {}));
    const AO = `uniform sampler2D tD; uniform vec2 uR; uniform vec4 uP; uniform vec2 uN; varying vec2 vUv;
        float lz(vec2 u){ float d = texture2D(tD, u).x * 2.0 - 1.0; return 2.0 * uN.x * uN.y / (uN.y + uN.x - d * (uN.y - uN.x)); }
        vec3 vp(vec2 u){ float z = lz(u); return vec3((u * 2.0 - 1.0) * uP.xy * z, -z); }
        float h(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }
        void main(){
            vec3 p = vp(vUv);
            if (-p.z > 24.0) { gl_FragColor = vec4(1.0); return; }
            vec2 px = 1.0 / uR;
            vec3 r = vp(vUv + vec2(px.x, 0.0)), l = vp(vUv - vec2(px.x, 0.0)), u = vp(vUv + vec2(0.0, px.y)), d = vp(vUv - vec2(0.0, px.y));
            vec3 dx = abs(r.z - p.z) < abs(l.z - p.z) ? r - p : p - l, dy = abs(u.z - p.z) < abs(d.z - p.z) ? u - p : p - d;
            vec3 n = normalize(cross(dx, dy));
            float a = h(gl_FragCoord.xy) * 6.2831, o = 0.0, rad = 0.62;
            for (int i = 0; i < 14; i++) {
                float f = (float(i) + 0.5) / 14.0, t = a + float(i) * 2.39996;
                vec2 s = vec2(cos(t), sin(t)) * f * rad / (uP.xy * 2.0 * -p.z);
                vec3 v = vp(vUv + s) - p; float vv = dot(v, v), vn = dot(v, n) - 0.012 * -p.z * 0.25;
                o += max(0.0, vn) / (vv + 0.02) * max(0.0, 1.0 - vv / (rad * rad));
            }
            o = clamp(1.0 - o * 0.2, 0.0, 1.0);
            gl_FragColor = vec4(o, clamp(-p.z / 30.0, 0.0, 1.0), 0.0, 1.0);
        }`;
    const AOB = `uniform sampler2D t; uniform vec2 uD; varying vec2 vUv;
        void main(){ vec2 c = texture2D(t, vUv).rg; float s = c.r, w = 1.0;
        for (int i = -3; i <= 3; i++) { if (i == 0) continue; vec2 q = texture2D(t, vUv + uD * float(i)).rg; float k = max(0.0, 1.0 - abs(q.g - c.g) * 90.0); s += q.r * k; w += k; }
        gl_FragColor = vec4(s / w, c.g, 0.0, 1.0); }`;
    const AOM = `uniform sampler2D t; varying vec2 vUv; void main(){ float o = texture2D(t, vUv).r; gl_FragColor = vec4(vec3(mix(0.1, 1.0, o * o)), 1.0); }`;
    const DOWN = `uniform sampler2D t; uniform vec2 px; uniform float uK; varying vec2 vUv;
        vec3 g(vec2 o){ vec3 c = texture2D(t, vUv + o * px).rgb; c = min(c, vec3(24.0)); return c; }
        void main(){ vec3 c = g(vec2(-1.0,-1.0)) + g(vec2(1.0,-1.0)) + g(vec2(-1.0,1.0)) + g(vec2(1.0,1.0)); c *= 0.25;
        if (uK > 0.0) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uK, uK * 2.4, l); } gl_FragColor = vec4(c, 1.0); }`;
    const UP = `uniform sampler2D t; uniform vec2 px; uniform float uA; varying vec2 vUv;
        void main(){ vec3 c = texture2D(t, vUv).rgb * 4.0;
        c += (texture2D(t, vUv + vec2(px.x, 0.0)).rgb + texture2D(t, vUv - vec2(px.x, 0.0)).rgb + texture2D(t, vUv + vec2(0.0, px.y)).rgb + texture2D(t, vUv - vec2(0.0, px.y)).rgb) * 2.0;
        c += texture2D(t, vUv + px).rgb + texture2D(t, vUv - px).rgb + texture2D(t, vUv + vec2(px.x, -px.y)).rgb + texture2D(t, vUv + vec2(-px.x, px.y)).rgb;
        gl_FragColor = vec4(c / 16.0 * uA, 1.0); }`;
    const FIN = `uniform sampler2D t; uniform sampler2D tB; uniform vec2 uR; uniform float uT, uE, uBl, uSat, uFx, uGrain; uniform vec3 uTint; varying vec2 vUv;
        vec3 film(vec3 x){ const mat3 a = mat3(0.59719,0.076,0.0284,0.35458,0.90834,0.13383,0.04823,0.01566,0.83777); const mat3 b = mat3(1.60475,-0.10208,-0.00327,-0.53108,1.10813,-0.07276,-0.07367,-0.00605,1.07602);
            x = a * x; x = (x * (x + 0.0245786) - 0.000090537) / (x * (0.983729 * x + 0.432951) + 0.238081); return clamp(b * x, 0.0, 1.0); }
        float hs(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
        vec3 px(vec2 u){ return min(texture2D(t, u).rgb, vec3(40.0)); }
        float lu(vec3 c){ c = c / (1.0 + c); return dot(c, vec3(0.299, 0.587, 0.114)); }
        vec3 aa(vec2 u){ vec2 p = 1.0 / uR; vec3 m = px(u); float a = lu(px(u - p)), b = lu(px(u + vec2(p.x, -p.y))), c = lu(px(u + vec2(-p.x, p.y))), d = lu(px(u + p)), e = lu(m);
            float lo = min(e, min(min(a, b), min(c, d))), hi = max(e, max(max(a, b), max(c, d))); if (hi - lo < 0.03) return m;
            vec2 r = vec2(-((a + b) - (c + d)), (a + c) - (b + d)); r = clamp(r / (min(abs(r.x), abs(r.y)) + max((a + b + c + d) * 0.03125, 0.0078)), -8.0, 8.0) * p;
            vec3 A = 0.5 * (px(u + r * -0.1667) + px(u + r * 0.1667)), B = A * 0.5 + 0.25 * (px(u - r * 0.5) + px(u + r * 0.5)); float l = lu(B); return l < lo || l > hi ? A : B; }
        void main(){
            vec2 cc = vUv - 0.5; float r2 = dot(cc, cc);
            vec3 c = uFx > 0.5 ? aa(vUv) : px(vUv);
            vec2 o = cc * r2 * 0.006; c.r = px(vUv + o).r * 0.6 + c.r * 0.4; c.b = px(vUv - o).b * 0.6 + c.b * 0.4;
            c = mix(c, texture2D(tB, vUv).rgb, uBl);
            c *= uE * uTint * (1.0 - r2 * 0.75);
            c = film(c * 1.35);
            float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = mix(vec3(l), c, uSat);
            c = pow(max(c, vec3(0.0)), vec3(1.0 / 2.2));
            float g = hs(gl_FragCoord.xy + fract(uT) * 611.0) + hs(gl_FragCoord.yx + fract(uT * 1.7) * 433.0) - 1.0;
            c += g * uGrain * (0.35 + 0.65 * (1.0 - l));
            gl_FragColor = vec4(c, 1.0); }`;
    function rt(o) { return new THREE.WebGLRenderTarget(4, 4, Object.assign({ minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: F.type, depthBuffer: false, stencilBuffer: false, generateMipmaps: false }, o || {})); }
    function initF() {
        const gl2 = rend.capabilities.isWebGL2, x = rend.extensions;
        if (!gl2 || !(x.get('EXT_color_buffer_float') || x.get('EXT_color_buffer_half_float'))) return false;
        F.type = THREE.HalfFloatType;
        const o = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, type: F.type, depthBuffer: true, stencilBuffer: false };
        F.ms = D.lv >= 2;
        F.main = F.ms ? new THREE.WebGLMultisampleRenderTarget(4, 4, o) : new THREE.WebGLRenderTarget(4, 4, o);
        if (F.ms) F.main.samples = 4;
        F.main.depthTexture = new THREE.DepthTexture(4, 4); F.main.depthTexture.type = THREE.UnsignedIntType;
        F.a1 = rt({ type: THREE.UnsignedByteType }); F.a2 = rt({ type: THREE.UnsignedByteType });
        F.b = [0, 1, 2, 3, 4].map(() => rt());
        const v2 = () => ({ value: new THREE.Vector2(1, 1) }), nl = () => ({ value: null });
        F.mAO = sm(AO, { tD: nl(), uR: v2(), uP: { value: new THREE.Vector4() }, uN: v2() });
        F.mAB = sm(AOB, { t: nl(), uD: v2() });
        F.mAM = sm(AOM, { t: nl() }, { blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendEquation: THREE.AddEquation, transparent: true });
        F.mDn = sm(DOWN, { t: nl(), px: v2(), uK: { value: 0 } });
        F.mUp = sm(UP, { t: nl(), px: v2(), uA: { value: 1 } }, { blending: THREE.AdditiveBlending, transparent: true });
        F.mFi = sm(FIN, { t: nl(), tB: nl(), uR: v2(), uT: { value: 0 }, uE: { value: 1 }, uBl: { value: 0.07 }, uSat: { value: 1 }, uFx: { value: 0 }, uGrain: { value: 0.028 }, uTint: { value: new V3(1, 1, 1) } });
        F.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), F.mFi); F.q.frustumCulled = false;
        F.sc = new THREE.Scene(); F.sc.add(F.q); F.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
        F.w = 0; F.ok = true;
        return true;
    }
    const sz = new THREE.Vector2();
    function sizeF() {
        rend.getDrawingBufferSize(sz);
        const w = Math.max(16, sz.x | 0), h = Math.max(16, sz.y | 0);
        if (w === F.w && h === F.h) return;
        F.w = w; F.h = h; F.main.setSize(w, h);
        F.a1.setSize(w >> 1, h >> 1); F.a2.setSize(w >> 1, h >> 1);
        F.b.forEach((b, i) => b.setSize(Math.max(2, w >> (i + 1)), Math.max(2, h >> (i + 1))));
        F.mFi.uniforms.uR.value.set(w, h);
    }
    function pass(m, to) { F.q.material = m; rend.setRenderTarget(to); rend.render(F.sc, F.cam); }
    D.draw = function (scn, cam) {
        if (!D.on || F.bad) return false;
        rend = renderer;
        try {
            if (!F.ok && !initF()) { F.bad = true; return false; }
            sizeF();
            F.t += 0.0167;
            const ac = rend.autoClear;
            rend.autoClear = true;
            rend.setRenderTarget(F.main); rend.render(scn, cam);
            rend.autoClear = false;
            if (D.lv >= 1) {
                const u = F.mAO.uniforms, f = Math.tan(cam.fov * Math.PI / 360);
                u.tD.value = F.main.depthTexture; u.uR.value.set(F.w, F.h); u.uP.value.set(f * cam.aspect, f, 0, 0); u.uN.value.set(cam.near, cam.far);
                pass(F.mAO, F.a1);
                F.mAB.uniforms.t.value = F.a1.texture; F.mAB.uniforms.uD.value.set(2 / F.w, 0); pass(F.mAB, F.a2);
                F.mAB.uniforms.t.value = F.a2.texture; F.mAB.uniforms.uD.value.set(0, 2 / F.h); pass(F.mAB, F.a1);
                F.mAM.uniforms.t.value = F.a1.texture; pass(F.mAM, F.main);
                rend.setRenderTarget(F.main);
            }
            if (window.__afterRender) { try { window.__afterRender(); } catch (e) { /* ignore */ } }
            if (D.jumpDraw) D.jumpDraw(rend, cam.aspect, scn.environment);
            let src = F.main.texture, sw = F.w, sh = F.h;
            const n = D.lv >= 2 ? 5 : 4;
            for (let i = 0; i < n; i++) {
                F.mDn.uniforms.t.value = src; F.mDn.uniforms.px.value.set(1 / sw, 1 / sh); F.mDn.uniforms.uK.value = 0;
                pass(F.mDn, F.b[i]); src = F.b[i].texture; sw = F.b[i].width; sh = F.b[i].height;
            }
            for (let i = n - 1; i > 0; i--) {
                F.mUp.uniforms.t.value = F.b[i].texture; F.mUp.uniforms.px.value.set(1 / F.b[i].width, 1 / F.b[i].height); F.mUp.uniforms.uA.value = 1;
                pass(F.mUp, F.b[i - 1]);
            }
            const u = F.mFi.uniforms;
            u.t.value = F.main.texture; u.tB.value = F.b[0].texture; u.uT.value = F.t; u.uFx.value = F.ms ? 0 : 1; u.uE.value = F.exp; u.uBl.value = 0.07 / n;
            pass(F.mFi, null);
            rend.autoClear = ac;
            if (D.warm.length && rend.initTexture) rend.initTexture(D.warm.shift());
            return true;
        } catch (e) {
            console.error('HD frame off:', e); F.bad = true; rend.setRenderTarget(null); rend.autoClear = true;
            return false;
        }
    };
    D.F.reset = function () { if (!F.ok) return; [F.main, F.a1, F.a2].concat(F.b).forEach((r) => r.dispose()); F.ok = false; };
})();
