{
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
document.documentElement.classList.add('js');

/* Navigazione */
const nav = document.querySelector('.nav'), menu = nav.querySelector('.menu');
const chiudi = () => { nav.classList.remove('aperto'); menu.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; };
menu.addEventListener('click', () => {
  const a = nav.classList.toggle('aperto');
  menu.setAttribute('aria-expanded', a);
  document.body.style.overflow = a ? 'hidden' : '';
});
addEventListener('keydown', e => e.key === 'Escape' && chiudi());
$$('.voci a').forEach(a => a.addEventListener('click', chiudi));

/* Frasi che si accendono parola per parola con lo scorrimento */
const frasi = calmo ? [] : $$('.accendi');
frasi.forEach(f => {
  const w = document.createTreeWalker(f, NodeFilter.SHOW_TEXT), nodi = [];
  while (w.nextNode()) nodi.push(w.currentNode);
  nodi.forEach(n => {
    const fr = document.createDocumentFragment();
    n.textContent.split(/(\s+)/).forEach(t => {
      if (!t.trim()) return fr.append(t);
      const s = document.createElement('span'); s.className = 'p'; s.textContent = t; fr.append(s);
    });
    n.replaceWith(fr);
  });
  f._p = $$('.p', f);
});
const tocco = matchMedia('(hover: none)').matches;
const lucide = $$('.lucida');
const scorri = () => {
  /* sul touch il riflesso segue lo scorrimento */
  if (tocco && !calmo) lucide.forEach(l => {
    const r = l.getBoundingClientRect();
    if (r.width && r.bottom > 0 && r.top < innerHeight) l.style.setProperty('--luce-x', (100 - 100 * r.bottom / (innerHeight + r.height)).toFixed(1) + '%');
  });
  nav.classList.toggle('su', scrollY > 40);
  frasi.forEach(f => {
    const r = f.getBoundingClientRect(), H = innerHeight;
    if (!r.height || r.bottom < -200 || r.top > H + 200) return;
    const t = Math.min(1, Math.max(0, (H * .95 - r.top) / (H * .4 + r.height * .5))) * (f._p.length + 4);
    f._p.forEach((p, i) => p.style.setProperty('--o', Math.min(1, Math.max(.25, (t - i) / 4)).toFixed(2)));
  });
};
let inAttesa = false;
addEventListener('scroll', () => { if (!inAttesa) { inAttesa = true; requestAnimationFrame(() => { inAttesa = false; scorri(); }); } }, { passive: true });
addEventListener('resize', () => { if (innerWidth > 960) chiudi(); scorri(); });

/* Riflesso di lacca che segue il puntatore */
if (!calmo && !tocco) addEventListener('pointermove', e => {
  $$('.lucida').forEach(l => {
    const r = l.getBoundingClientRect();
    if (r.width && r.bottom > 0 && r.top < innerHeight)
      l.style.setProperty('--luce-x', Math.min(100, Math.max(0, 50 + (e.clientX - r.left - r.width / 2) / innerWidth * 90)) + '%');
  });
}, { passive: true });

/* Corsi: la foto fissa viene "stesa" come uno smalto quando cambia il corso */
$$('.corsi').forEach(c => {
  const foto = $$('.palco img', c), articoli = $$('.corso', c);
  let ora = 0; foto[0].classList.add('sotto');
  const occhio = new IntersectionObserver(es => es.forEach(e => {
    const i = articoli.indexOf(e.target);
    if (!e.isIntersecting || i === ora) return;
    foto.forEach((f, n) => { f.classList.toggle('sotto', n === ora); f.classList.toggle('sopra', n === i); });
    ora = i;
  }), { rootMargin: '-64% 0px -36% 0px' });
  articoli.forEach(a => occhio.observe(a));
});

/* Seta dorata (WebGL). Se non disponibile resta lo sfondo sfumato del CSS. */
const vs = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const fs = `precision highp float;uniform vec2 r;uniform float t;uniform vec2 m;
void main(){
  vec2 u=gl_FragCoord.xy/r;vec2 p=(gl_FragCoord.xy-.5*r)/r.y;
  p+=(m-.5)*.12;
  p=mat2(.86,-.5,.5,.86)*p*1.5;
  float s=t*.11;
  for(int i=1;i<5;i++){float f=float(i);
    p.x+=.42/f*sin(f*1.7*p.y+s*1.3+f*1.1);
    p.y+=.36/f*cos(f*1.5*p.x-s+f*2.3);}
  float h=sin(p.x*2.4+p.y*1.6);
  float piega=pow(.5+.5*h,2.2);
  float filo=pow(1.-abs(sin(p.x*1.9-p.y*2.2)),9.);
  vec3 c=mix(vec3(.110,.082,.063),vec3(.235,.176,.125),.5+.5*h);
  float zona=smoothstep(.12,1.,u.x*.72+u.y*.42);
  c+=vec3(.54,.39,.15)*piega*.62*zona;
  c+=vec3(.97,.87,.65)*filo*.42*zona;
  c+=vec3(.89,.70,.36)*exp(-5.*length(u-m))*.13;
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5)-.5)*.018;
  gl_FragColor=vec4(c,1.);}`;
$$('.seta').forEach(cv => {
  let gl, u, vivo = false, m = [.7, .6], v = [.7, .6];
  const avvia = () => {
    gl = cv.getContext('webgl', { antialias: false, alpha: false });
    if (!gl) { cv.remove(); return false; }
    const pr = gl.createProgram();
    [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(([k, src]) => { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(pr, s); });
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return false; }
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a');
    gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
    u = ['r', 't', 'm'].map(n => gl.getUniformLocation(pr, n));
    return true;
  };
  const scala = innerWidth <= 960 ? .5 : .75;
  let prima = 0;
  const passo = ms => {
    if (!vivo) return;
    /* su telefono e tablet circa 30 fotogrammi al secondo, per non consumare batteria */
    if (innerWidth <= 960 && ms - prima < 30 && !calmo) return requestAnimationFrame(passo);
    prima = ms;
    const w = Math.round(cv.clientWidth * scala), h = Math.round(cv.clientHeight * scala);
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    v = v.map((x, i) => x + (m[i] - x) * .04);
    gl.uniform2f(u[0], w, h); gl.uniform1f(u[1], ms / 1000 + 20); gl.uniform2f(u[2], v[0], v[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (!calmo) requestAnimationFrame(passo);
  };
  cv.parentElement.addEventListener('pointermove', e => { const r = cv.getBoundingClientRect(); m = [(e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height]; });
  const vista = new IntersectionObserver(([e]) => {
    if (e.isIntersecting && !vivo) { if (!gl && !avvia()) return vista.disconnect(); vivo = true; requestAnimationFrame(passo); }
    else if (!e.isIntersecting) vivo = false;
  });
  vista.observe(cv);
});

/* Solo nella versione a pagina unica: cambio pagina con #nome */
const pagine = $$('[data-pagina]');
if (pagine.length) {
  const mostra = () => {
    const n = location.hash.slice(1), p = pagine.find(x => x.dataset.pagina === n) || pagine[0];
    const f = () => {
      pagine.forEach(x => x.hidden = x !== p);
      $$('.voci a').forEach(a => a.getAttribute('href') === '#' + p.dataset.pagina ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
      scrollTo({ top: 0, behavior: 'instant' }); scorri();
    };
    document.startViewTransition && !calmo ? document.startViewTransition(f) : f();
  };
  addEventListener('hashchange', mostra);
  mostra();
}
scorri();
}
