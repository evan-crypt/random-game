(function () {
    'use strict';
    const D = window.DHD;
    if (!D || typeof SoundEngine === 'undefined') return;
    const B = {}, last = {}, rr = (a, b) => a + Math.random() * (b - a), P = SoundEngine.prototype;
    let busy = false, ok = false, loops = null;
    const eng = () => (typeof sound !== 'undefined' && sound.ctx && sound.hd ? sound : null);
    function decode(b64) {
        const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
        return new Promise((y, n) => { const p = eng().ctx.decodeAudioData(a.buffer, y, n); if (p && p.catch) p.catch(() => 0); });
    }
    function prep() {
        const names = Object.keys(D.Z || {});
        if (busy || ok || !names.length || !eng()) return; busy = true;
        Promise.all(names.map((n) => decode(D.Z[n]).then((b) => { B[n] = b; D.Z[n] = null; }, () => 0))).then(() => { ok = true; D.Z = {}; });
    }
    function any(n) {
        const l = Object.keys(B).filter((k) => k.replace(/\d+$/, '') === n);
        if (!l.length) return null;
        let k = l[Math.floor(Math.random() * l.length)]; if (k === last[n] && l.length > 1) k = l[(l.indexOf(k) + 1) % l.length];
        last[n] = k; return B[k];
    }
    // one-shot sound
    D.sfx = function (n, o) {
        o = o || {}; const s = eng(), b = s && (B[n] || any(n)); if (!b) return false;
        const c = s.ctx, t = c.currentTime + (o.d || 0), q = c.createBufferSource(), g = c.createGain(); q.buffer = b; q.playbackRate.value = (o.r || 1) * rr(0.95, 1.05);
        g.gain.value = o.v === undefined ? 0.6 : o.v; let e = q;
        if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = o.lp; e.connect(f); e = f; }
        e.connect(g); e = g; if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan)); e.connect(p); e = p; }
        e.connect(s.dest); if (s.verb) { const w = c.createGain(); w.gain.value = o.wet === undefined ? 0.25 : o.wet; e.connect(w); w.connect(s.verb); }
        q.start(t); if (o.len) { g.gain.setValueAtTime(g.gain.value, t + o.len * 0.7); g.gain.linearRampToValueAtTime(0, t + o.len); q.stop(t + o.len + 0.05); } return true;
    };
    const st = () => window.__doorsState, room = () => { const s = st(); return s && s.rooms && s.rooms[s.cur]; };
    const TILE = /cafeteria|kitchen|restroom|laundry|boiler/;
    const hard = (r) => r && (r.isCaf || TILE.test(r.theme || ''));
    let side = 1, rush = 0, rushT = 0, amb = 0;
    const X = {
        drStep(v) { side = -side; v = Math.min(1, (v || 0.06) * 8.5); const s = st(), r = room(), on = r && !hard(r) && s && Math.abs(s.P.x - (r.rugX || 0)) < 1.5; const n = hard(r) ? 'tile' : on ? 'soft' : 'wood'; D.sfx(n, { v: v * (on ? 1.1 : 0.8), pan: side * 0.14, r: rr(0.92, 1.06), wet: 0.12 }); if (!on && !hard(r) && Math.random() < 0.05) D.sfx('creak', { v: v * 0.22, r: rr(0.7, 0.9), len: 0.6, pan: side * 0.3 }); return true; },
        drStomp(v) { v = v || 0.4; D.sfx('thud', { v: v * 1.7, r: rr(0.5, 0.65), lp: 500 + v * 3000, wet: 0.45 }); return D.sfx('boom', { v: v * 0.7, r: 1.3, len: 0.9, lp: 400 }); },
        drCreak() { return D.sfx('creak', { v: 0.6, r: rr(0.86, 1.05), wet: 0.4 }); },
        drSlam() { D.sfx('thud', { v: 0.6, r: 0.6 }); return D.sfx('slam', { v: 1.1, r: rr(0.85, 1), wet: 0.6 }); },
        drDrawer() { return D.sfx('draw', { v: 0.7, wet: 0.15 }); },
        drLocked() { return D.sfx('lock', { v: 0.8 }); },
        drUnlock() { return D.sfx('unlock', { v: 0.8 }); },
        drCoin() { return D.sfx('coin', { v: 0.6, wet: 0.12 }); },
        drBuy() { return D.sfx('till', { v: 0.5 }); },
        drHeart() { return D.sfx('heart', { v: 0.85, wet: 0 }); },
        drWhisper() { return D.sfx('wh', { v: 0.7, pan: rr(0.4, 0.9) * (Math.random() < 0.5 ? -1 : 1), wet: 0.7 }); },
        drPsst() { return D.sfx('psst', { v: 1, pan: Math.random() < 0.5 ? -0.8 : 0.8, wet: 0.35 }); },
        drScream(v) { v = v || 0.18; if (v < 0.13) return D.sfx('hurt', { v: 0.75 }); D.sfx('sting', { v: 0.6 }); D.sfx('boom', { v: 0.8, len: 1.4 }); return D.sfx('scr', { v: Math.min(1.25, v * 5), r: rr(0.82, 1), wet: 0.5 }); },
        drRoar() { D.sfx('growl', { v: 0.6, r: 0.75 }); return D.sfx('roar', { v: 1.1, r: rr(0.78, 0.92), wet: 0.6 }); },
        drWhoosh(d, v) { rush = Math.max(rush, Math.min(1, v || 0.5)); rushT = Math.max(rushT, (d || 0.3) * 1.5); if ((v || 0) > 0.7 && Math.random() < 0.12) D.sfx('hiss', { v: 0.5, r: 0.7 }); return !!loops; },
        drAmbush(d) { rush = Math.max(rush, 0.75); amb = 0.6; rushT = Math.max(rushT, (d || 0.3) * 1.5); if (Math.random() < 0.15) D.sfx('moan', { v: 0.8, r: rr(1.1, 1.4), wet: 0.6 }); return !!loops; }
    };
    Object.keys(X).forEach((k) => { const old = P[k]; P[k] = function () { if (ok && window.doorsActive && this.hd) { try { if (X[k].apply(this, arguments)) return; } catch (e) { /* synth */ } } if (old) return old.apply(this, arguments); }; });
    // looping beds
    function start() {
        const s = eng(), c = s.ctx; loops = {};
        Object.keys(B).filter((k) => k[0] === 'L').forEach((k) => { const q = c.createBufferSource(), g = c.createGain(); q.buffer = B[k]; q.loop = true; q.loopStart = 0.06; q.loopEnd = B[k].duration - 0.06; g.gain.value = 0; q.connect(g); let e = g; if (k === 'L_rain' || k === 'L_wind') { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = k === 'L_rain' ? 1500 : 900; g.connect(f); e = f; } e.connect(s.master); q.start(0, Math.random() * 3); loops[k] = g; });
    }
    let thun = 25, eq = '', fo = false, tk = performance.now();
    function mix() {
        const now = performance.now(), dt = Math.min(0.5, (now - tk) / 1000); tk = now;
        const s = eng(); if (!s) return; if (!ok) { prep(); return; } if (!loops) start();
        const S = st(), on = window.doorsActive && S && S.running && !S.dead && !S.paused, r = on ? room() : null, t = s.ctx.currentTime, th = r ? (r.theme || '') : '', g = {};
        if (r) {
            const chase = !!S.chase, win = r.n % 3 !== 1 && !r.isCaf, P0 = S.P;
            g.L_tone = 0.75; g.L_wind = 0.22 + 0.12 * Math.sin(now / 7000); g.L_rain = win ? 0.3 : 0.12;
            if (r.clock || r.kind === 'lobby' || r.isLibrary) g.L_clock = r.isLibrary ? 0.45 : 0.35;
            if (/restroom|greenhouse/.test(th)) g.L_drip = 0.9; if (/boiler|laundry/.test(th)) g.L_boil = 0.8; if (r.isCaf || /kitchen|office/.test(th)) g.L_fluo = r.isCaf ? 0.45 : 0.2;
            if (r.chasePattern === 'fire') g.L_fire = 1; g.L_drone = chase ? 0.8 : r.dark ? 0.35 : S.library && S.library.mrc ? 0.4 : 0.05;
            thun -= dt; if (thun < 0) { thun = rr(35, 90); if (!r.isCaf) D.sfx('thun', { v: rr(0.25, 0.6), lp: rr(500, 1600), pan: rr(-0.7, 0.7), wet: 0.5 }); }
            if (P0 && P0.hidden && rush > 0.3 && Math.random() < dt * 0.4) D.sfx('breath', { v: 0.5, wet: 0.05 });
        }
        rushT -= dt; amb = Math.max(0, amb - dt); if (rushT < 0) rush = Math.max(0, rush - dt * 2.2);
        g.L_train = rush * 1.7; g.L_tun = rush * 0.9; if (amb > 0) g.L_wind = 1.2;
        Object.keys(loops).forEach((k) => loops[k].gain.setTargetAtTime(g[k] || 0, t, k === 'L_train' || k === 'L_tun' ? 0.09 : 0.8));
        if (s.toneG) s.toneG.gain.cancelScheduledValues(t), s.toneG.gain.setTargetAtTime(0, t, 0.2);
    }
    setInterval(() => { try { mix(); } catch (e) { /* ignore */ } }, 90);
    D.held = function (id, flash) {
        if (id !== eq) { if (eq !== '' && id) { const n = { lighter: 'zip', book: 'page', vitamins: 'pill', key: 'coin', skeleton: 'coin', lockpick: 'coin' }[id]; if (n) D.sfx(n, { v: 0.45, wet: 0.05 }); } eq = id || ' '; }
        if (flash !== fo) { fo = flash; D.sfx('click', { v: 0.6, wet: 0.05 }); }
    };
    D.snds = B;
})();
