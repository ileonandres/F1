import { c, W, H, G, UPG, SL, buy, saveG } from './state.js';
import { snd } from './audio.js';
import { TRACKS, toggleTrack, pickTire } from './tracks.js';
import { init, doQuali, skipQuali, startRace, retirarEnBoxes } from './physics.js';

export function setupInput() {
  onkeydown = e => {
    const s = G.s, k = G.k;
    snd.init();
    const key = e.key.toLowerCase();
    if (key === ' ') e.preventDefault();
    if (key === ' ') {
      if (s.pitT > 0) {
        s.pitHit = true;
        return;
      }
      if (!e.repeat && s.v < 1500 && !G.menu && !G.shop && !G.stand && !G.qScreen && !G.qAsk && !G.paused && !s.over && s.cd <= 0 && !(s.spinT > 0)) {
        k[' '] = 1;
        setTimeout(() => k[' '] = 0, 220);
        return;
      }
    }
    k[key] = 1;
    if (key === 'm') {
      snd.on = !snd.on;
      return;
    }
    if (key === 'p' && !G.menu && !G.shop && !G.stand && !G.qScreen && !G.qAsk && !s.over) {
      G.paused = !G.paused;
      return;
    }
    if (key === 'l' && !G.menu && !G.shop && !G.stand && !G.qScreen && !G.qAsk && !s.over) {
      G.lightsOn = !G.lightsOn;
      return;
    }
    if (key === 'v' && !G.menu && !G.shop && !G.stand && !G.qScreen && !G.qAsk && !s.over) {
      G.camMode = (G.camMode + 1) % 6;
      return;
    }
    if (key === 'k' && !G.menu && !G.shop && !G.stand && !G.qScreen && !G.qAsk && !s.over) {
      G.showLines = !G.showLines;
      return;
    }
    if (key === 'e' && !G.menu && !G.shop && !G.stand && !G.qScreen && !G.qAsk && !s.over) {
      s.drsReq = true;
      return;
    }
    if (G.qAsk) {
      if (key === 'enter' || key === 'q') doQuali();
      if (key === 'escape' || key === 'n') skipQuali();
      return;
    }
    if (G.qScreen) {
      if (key === 'enter') startRace();
      return;
    }
    if (G.stand) {
      if (key === 'enter') {
        if (G.ch.fin) G.ch = null;
        init();
      }
      return;
    }
    if (G.shop) {
      if (key === 'arrowup' || key === 'w') G.shopSel = (G.shopSel + 4) % 5;
      if (key === 'arrowdown' || key === 's') G.shopSel = (G.shopSel + 1) % 5;
      if (key === 'enter') buy(G.shopSel);
      if (key === 'u' || key === 'escape') G.shop = false;
      return;
    }
    if (G.menu) {
      if (key === 'u' && !G.pitMode) {
        G.shop = true;
        return;
      }
      if (key === 'c' && !G.pitMode && !G.ch) {
        G.mode = (G.mode + 1) % 4;
        return;
      }
      if (G.stage && !G.pitMode) {
        if (key === 'escape' || key === 'backspace') {
          G.stage = 0;
          return;
        }
        if (key === 'arrowleft' || key === 'a') G.sel = (G.sel + 5) % 6;
        if (key === 'arrowright' || key === 'd') G.sel = (G.sel + 1) % 6;
        if ('123456'.includes(key)) pickTire(+key - 1);
        if (key === 'enter') pickTire(G.sel);
        return;
      }
      if (G.pitMode) {
        if (key === 'arrowleft' || key === 'a') G.sel = (G.sel + 5) % 6;
        if (key === 'arrowright' || key === 'd') G.sel = (G.sel + 1) % 6;
        if ('123456'.includes(key)) pickTire(+key - 1);
        if (key === 'enter') pickTire(G.sel);
        if (key === 'r') retirarEnBoxes();
        return;
      }
      if (key === 'escape' && G.ch) {
        G.ch = null;
        return;
      }
      if (key === 'arrowleft' || key === 'a') toggleTrack(-1);
      if (key === 'arrowright' || key === 'd') toggleTrack(1);
      if (key === 'enter') {
        if (G.mode > 0 && !G.ch) {
          G.ch = { len: SL[G.mode - 1], round: 0, pl: 0, rp: Array(19).fill(0) };
          G.track = 0;
        }
        G.stage = 1;
        return;
      }
      if ('123456789'.includes(key) && +key <= G.nUn && !G.ch && G.forceT == null) {
        toggleTrack((+key - 1) - G.track);
        return;
      }
    }
    if (key === 'enter' && s.over) {
      if (G.ch) G.stand = true;
      else init();
    }
    if (key === 'enter' && G.paused) {
      G.paused = false;
      init();
    }
  };

  onkeyup = e => {
    G.k[e.key.toLowerCase()] = 0;
  };

  const tch = e => {
    const s = G.s, k = G.k;
    snd.init();
    e.preventDefault();
    const r = c.getBoundingClientRect(), ts = [...e.touches];
    if (e.type === 'touchstart' && ts.length === 1) {
      const p = ts[0], tx = (p.clientX - r.left) / r.width * W, ty = (p.clientY - r.top) / r.height * H;
      if (G.qAsk) {
        if (ty > 120 && ty < 250) {
          if (tx < W / 2) doQuali();
          else skipQuali();
        }
        return;
      }
      if (G.qScreen) {
        startRace();
        return;
      }
      if (G.stand) {
        if (G.ch.fin) G.ch = null;
        init();
        return;
      }
      if (G.shop) {
        if (ty > H - 24) { G.shop = false; return; }
        const idx = Math.floor((ty - 50) / 40);
        if (idx >= 0 && idx < 5) {
          G.shopSel = idx;
          buy(idx);
        }
        return;
      }
      if (G.menu) {
        if (!G.pitMode && tx > W - 108 && ty < 34) {
          G.shop = true;
          return;
        }
        if (G.stage && !G.pitMode) {
          if (ty > 276) {
            G.stage = 0;
            return;
          }
          if (ty > 70 && ty < 252) pickTire(Math.min(5, Math.max(0, Math.floor(tx / 80))));
          return;
        }
        if (G.pitMode) {
          if (ty >= 256) {
            retirarEnBoxes();
            return;
          }
          if (ty > 70 && ty < 252) pickTire(Math.min(5, Math.max(0, Math.floor(tx / 80))));
          return;
        }
        if (tx < 120 && ty > 28 && ty < 44) {
          snd.on = !snd.on;
          return;
        }
        if (tx < 120 && ty > 44 && ty < 110) {
          if (G.ch) G.ch = null;
          else G.mode = (G.mode + 1) % 4;
          return;
        }
        if (ty > 260 && ty < 280) {
          const i = Math.floor((tx - (W / 2 - TRACKS.length * 13)) / 26);
          if (i >= 0 && i < G.nUn && !G.ch && G.forceT == null) toggleTrack(i - G.track);
          return;
        }
        if (ty > 90 && ty < 170 && tx < 90) { toggleTrack(-1); return; }
        if (ty > 90 && ty < 170 && tx > 390) { toggleTrack(1); return; }
        if (ty > 32 && ty < 224) {
          if (G.mode > 0 && !G.ch) {
            G.ch = { len: SL[G.mode - 1], round: 0, pl: 0, rp: Array(19).fill(0) };
            G.track = 0;
          }
          G.stage = 1;
          return;
        }
        return;
      }
      if (s.pitT > 0) {
        s.pitHit = true;
        return;
      }
      if (s.over) {
        if (G.ch) G.stand = true;
        else init();
        return;
      }
      if (ty < 24 && tx > 180 && tx < 330) {
        G.camMode = (G.camMode + 1) % 6;
        return;
      }
      if (ty < 24 && tx < 90) {
        s.drsReq = true;
        return;
      }
    }
    k.tl = k.tr = k.tt = k.hb = 0;
    if (ts.length >= 2) k.hb = 1;
    ts.forEach(p => {
      const fx = (p.clientX - r.left) / r.width, fy = (p.clientY - r.top) / r.height;
      if (fy < 0.35) k.tt = 1;
      else if (fx < 0.5) k.tl = 1;
      else k.tr = 1;
    });
  };

  ['touchstart', 'touchmove', 'touchend'].forEach(ev => c.addEventListener(ev, tch, { passive: false }));
}
