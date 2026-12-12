/* Squeegee hero: drag across the soaped glass to wipe it clean. */
(function () {
  'use strict';
  class DCLogic { constructor(props) { this.props = props || {}; } setState(s) { Object.assign(this.state, s); if (this.onState) this.onState(); } }
  class Component extends DCLogic {
    constructor(props) {
      super(props);
      this.state = { wiped: false };
      // squeegee cutout geometry, measured off the image (fractions of its square side)
      this.CX = 0.3824; this.CY = 0.4516; this.BL = 0.893;
      this.BX = 0.309; this.BY = -0.951; this.REST = 0.314;
      this.segs = []; this.sparks = []; this.trail = [];
      this.down = false; this.ang = 0; this.lastSpark = 0; this.raf = 0; this.ready = false;
      this.setHero = (el) => { this.hero = el; };
      this.setCv = (el) => { this.cv = el; };
      this.setFx = (el) => { this.fx = el; };
      this.setSq = (el) => { this.sq = el; };
      this.setPlate = (el) => { this.plate = el; };
      this.setBand = (el) => { this.band = el; };
      this.onAsset = () => this.init();
      this.onDown = (e) => this.pDown(e);
      this.onMove = (e) => this.pMove(e);
      this.onUp = () => this.pUp();
      this.onResize = () => { if (this.ready) { this.paint(); this.place(); } };
      this.reset = () => { this.segs = []; this.sparks = []; this.paint(); this.rest(); this.setState({ wiped: false }); };
    }
    componentDidMount() {
      window.addEventListener('resize', this.onResize);
      this.init();
    }
    componentWillUnmount() {
      window.removeEventListener('resize', this.onResize);
      cancelAnimationFrame(this.raf);
    }
    renderVals() {
      return {
        setHero: this.setHero, setCv: this.setCv, setFx: this.setFx, setSq: this.setSq,
        setPlate: this.setPlate, setBand: this.setBand, onAsset: this.onAsset,
        onDown: this.onDown, onMove: this.onMove, onUp: this.onUp, reset: this.reset,
        wiped: this.state.wiped, fresh: !this.state.wiped,
      };
    }
    loaded(img) { return img && img.complete && img.naturalWidth > 0; }
    geom() {
      const r = this.hero.getBoundingClientRect();
      const iw = this.plate.naturalWidth, ih = this.plate.naturalHeight;
      const s = Math.max(r.width / iw, r.height / ih);
      const dw = iw * s, dh = ih * s;
      return { w: r.width, h: r.height, dw: dw, dh: dh, ox: (r.width - dw) / 2, oy: (r.height - dh) / 2, left: r.left, top: r.top };
    }
    bladeLen(g) { return Math.max(110, Math.min(320, g.dh * 0.34)); }
    init() {
      if (this.ready || !this.hero || !this.cv || !this.fx || !this.loaded(this.plate) || !this.loaded(this.band)) return;
      this.ready = true;
      this.paint();
      this.plate.style.visibility = 'hidden';
      this.cv.style.visibility = 'visible';
      this.rest();
    }
    paint() {
      const g = this.geom();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      [this.cv, this.fx].forEach((c) => { c.width = Math.round(g.w * dpr); c.height = Math.round(g.h * dpr); });
      const ctx = this.cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(this.plate, g.ox, g.oy, g.dw, g.dh);
      ctx.globalCompositeOperation = 'destination-out';
      ctx.drawImage(this.band, g.ox, g.oy, g.dw, g.dh);
      ctx.globalCompositeOperation = 'source-over';
      this.ctx = ctx;
      this.fctx = this.fx.getContext('2d');
      this.fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      for (let i = 0; i < this.segs.length; i++) this.wipe(g, this.segs[i]);
    }
    rest() {
      this.pos = { u: 0.925, v: 0.44 };
      this.ang = 0;
      this.place();
    }
    place() {
      if (!this.sq || !this.pos) return;
      const g = this.geom();
      const side = this.bladeLen(g) / this.BL;
      const x = g.ox + this.pos.u * g.dw, y = g.oy + this.pos.v * g.dh;
      this.sq.style.width = side + 'px';
      this.sq.style.height = side + 'px';
      this.sq.style.transform = 'translate(' + (x - this.CX * side) + 'px,' + (y - this.CY * side) + 'px) rotate(' + this.ang + 'rad)';
      this.sq.style.visibility = 'visible';
    }
    ends(g, u, v, ang, lf) {
      const cx = g.ox + u * g.dw, cy = g.oy + v * g.dh;
      const c = Math.cos(ang), s = Math.sin(ang);
      const bx = this.BX * c - this.BY * s, by = this.BX * s + this.BY * c;
      const h = lf * g.dw / 2;
      return [cx - bx * h, cy - by * h, cx + bx * h, cy + by * h];
    }
    wipe(g, sg) {
      const ctx = this.ctx;
      const a = this.ends(g, sg.u0, sg.v0, sg.a0, sg.l), b = this.ends(g, sg.u1, sg.v1, sg.a1, sg.l);
      // erase the swath between the blade's last position and this one, with a slightly soft edge
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.shadowColor = '#000'; ctx.shadowBlur = 5;
      ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]); ctx.lineTo(a[2], a[3]); ctx.lineTo(b[2], b[3]); ctx.lineTo(b[0], b[1]); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }
    pt(e, g) {
      return { u: (e.clientX - g.left - g.ox) / g.dw, v: (e.clientY - g.top - g.oy) / g.dh, x: e.clientX, y: e.clientY };
    }
    pDown(e) {
      if (!this.ready) return;
      const t = e.target;
      if (t && t.closest && t.closest('a,button,input,select,textarea,label')) return;
      const g = this.geom();
      const p = this.pt(e, g);
      this.down = true;
      this.prev = { u: p.u, v: p.v, x: p.x, y: p.y, a: this.ang };
      this.pos = { u: p.u, v: p.v };
      this.trail = [];
      this.flip = null;
      this.place();
      if (this.hero.setPointerCapture && e.pointerId !== undefined) { try { this.hero.setPointerCapture(e.pointerId); } catch (err) {} }
      if (e.pointerType !== 'touch' && e.preventDefault) e.preventDefault();
      if (!this.state.wiped) this.setState({ wiped: true });
    }
    pMove(e) {
      if (!this.down) return;
      const g = this.geom();
      const p = this.pt(e, g);
      const dx = p.x - this.prev.x, dy = p.y - this.prev.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d < 3) return;
      // the blade stays square to the direction of travel; of the two ways round, keep the one nearer its current pose
      const base = Math.atan2(dy, dx) - this.REST;
      const wrap = (x) => Math.atan2(Math.sin(x), Math.cos(x));
      if (this.flip === null) this.flip = Math.abs(wrap(base - this.ang)) <= Math.PI / 2 ? 0 : Math.PI;
      let diff = wrap(base + this.flip - this.ang);
      this.ang += diff * Math.min(1, 0.18 + d / 70);
      const sg = { u0: this.prev.u, v0: this.prev.v, a0: this.prev.a, u1: p.u, v1: p.v, a1: this.ang, l: this.bladeLen(g) / g.dw };
      this.segs.push(sg);
      if (this.segs.length > 2400) this.segs.shift();
      this.wipe(g, sg);
      this.prev = { u: p.u, v: p.v, x: p.x, y: p.y, a: this.ang };
      this.pos = { u: p.u, v: p.v };
      this.place();
      this.trail.push({ u: p.u, v: p.v, a: this.ang });
      if (this.trail.length > 40) this.trail.shift();
      const now = performance.now();
      if (now - this.lastSpark > 320 && this.trail.length > 8) { this.spark(1, g); this.lastSpark = now; }
    }
    pUp() {
      if (!this.down) return;
      this.down = false;
      if (this.trail.length > 4) this.spark(4, this.geom());
    }
    spark(n, g) {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const usable = Math.max(1, this.trail.length - 5);
      const lf = this.bladeLen(g) / g.dw;
      for (let i = 0; i < n; i++) {
        const t = this.trail[Math.floor(Math.random() * usable)];
        const e = this.ends(g, t.u, t.v, t.a, lf * 0.8);
        const k = Math.random();
        this.sparks.push({
          x: e[0] + (e[2] - e[0]) * k, y: e[1] + (e[3] - e[1]) * k,
          born: performance.now() + i * 90, life: 620 + Math.random() * 380,
          size: 7 + Math.random() * 11, rot: (Math.random() - 0.5) * 0.5,
        });
      }
      if (!this.raf) this.raf = requestAnimationFrame(() => this.tick());
    }
    tick() {
      const ctx = this.fctx, now = performance.now();
      ctx.clearRect(0, 0, this.fx.width, this.fx.height);
      this.sparks = this.sparks.filter((s) => now - s.born < s.life);
      for (let i = 0; i < this.sparks.length; i++) {
        const s = this.sparks[i];
        const k = (now - s.born) / s.life;
        if (k < 0) continue;
        const e = Math.sin(k * Math.PI);
        const r = s.size * (0.35 + 0.65 * e);
        ctx.save();
        ctx.translate(s.x, s.y); ctx.rotate(s.rot + k * 0.5);
        ctx.globalAlpha = e * 0.95;
        ctx.shadowColor = 'rgba(150,215,255,0.95)'; ctx.shadowBlur = 10;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        for (let j = 0; j < 8; j++) {
          const rr = j % 2 === 0 ? r : r * 0.16;
          const an = j * Math.PI / 4;
          ctx.lineTo(Math.cos(an) * rr, Math.sin(an) * rr);
        }
        ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      this.raf = this.sparks.length ? requestAnimationFrame(() => this.tick()) : 0;
    }
  }

  function start() {
    var q = function (n) { return document.querySelector('[data-r="' + n + '"]'); };
    var hero = q('hero');
    if (!hero || !q('cv') || !q('cv').getContext) return;
    var c = new Component({});
    c.setHero(hero); c.setCv(q('cv')); c.setFx(q('fx')); c.setSq(q('sq')); c.setPlate(q('plate')); c.setBand(q('band'));
    var fresh = q('hintFresh'), wiped = q('hintWiped'), reset = q('reset');
    c.onState = function () { if (fresh) fresh.hidden = c.state.wiped; if (wiped) wiped.hidden = !c.state.wiped; };
    hero.addEventListener('pointerdown', c.onDown);
    hero.addEventListener('pointermove', c.onMove);
    hero.addEventListener('pointerup', c.onUp);
    hero.addEventListener('pointercancel', c.onUp);
    q('plate').addEventListener('load', c.onAsset);
    q('band').addEventListener('load', c.onAsset);
    if (reset) reset.addEventListener('click', c.reset);
    c.componentDidMount();
  }

  /* Quote form: no server yet, so it opens the visitor's email app with the details filled in. */
  function form() {
    var f = document.getElementById('quote-form');
    if (!f) return;
    f.addEventListener('submit', function (e) {
      e.preventDefault();
      var v = function (n) { return (f.elements[n] && f.elements[n].value || '').trim(); };
      var body = 'Business or building: ' + v('business') + '\nAddress: ' + v('address') + '\nPhone: ' + v('phone') + '\nWhat needs cleaning: ' + v('service');
      window.location.href = 'mailto:affordablewindowc1186@gmail.com?subject=' + encodeURIComponent('Quote request') + '&body=' + encodeURIComponent(body);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { start(); form(); });
  else { start(); form(); }
})();
