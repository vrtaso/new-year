(() => {
  const name = (new URLSearchParams(location.search).get('name') || '').trim().slice(0, 40);
  const who = document.getElementById('recipient');
  if (name) { who.textContent = name; document.title = 'С Новым годом, ' + name + '!'; }

  const open = document.getElementById('open');
  if (open) open.onclick = () => { document.getElementById('letter').hidden = false; open.remove(); };

  const card = document.querySelector('.card');
  // Сначала карточка — стеклянная капсула, по нажатию раскрывается
  const enter = document.createElement('button');
  enter.type = 'button';
  enter.className = 'enter';
  enter.textContent = 'Открыть';
  card.prepend(enter);
  card.classList.add('closed');
  enter.onpointermove = e => {
    const r = enter.getBoundingClientRect();
    enter.style.setProperty('--mx', (e.clientX - r.left) / r.width * 100 + '%');
    enter.style.setProperty('--my', (e.clientY - r.top) / r.height * 100 + '%');
  };
  // Конверт: из него сразу выезжает письмо с полным поздравлением
  enter.onclick = () => {
    enter.disabled = true;
    card.classList.add('gone');
    const sheet = document.createElement('article');
    sheet.className = 'sheet';
    for (const sel of ['h1', '.ornament', '.message', '.signature']) sheet.append(card.querySelector(sel).cloneNode(true));
    sheet.querySelector('#recipient').removeAttribute('id');
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      sheet.classList.add('final', 'glassed');
      return document.body.append(sheet);
    }
    const env = document.createElement('div');
    env.className = 'env';
    env.innerHTML = '<i class="back"></i><i class="front"></i><i class="flap"></i><b class="seal">✦</b>';
    const [, , flap, seal] = env.children;
    sheet.classList.add('final');
    sheet.style.visibility = 'hidden';
    document.body.append(env, sheet);
    const last = sheet.getBoundingClientRect();
    Object.assign(sheet.style, { top: last.top + 'px', bottom: 'auto', margin: '0 auto' });
    const k = env.offsetWidth * .9 / last.width, ph = env.offsetHeight * .86;
    const move = (el, frames, duration, delay = 0) =>
      el.animate(frames, { duration, delay, fill: 'forwards', easing: 'cubic-bezier(.45,0,.2,1)' });
    move(env, [{ opacity: 0, translate: '-50% 20%', rotate: '-8deg' }, { opacity: 1, translate: '-50% -50%', rotate: '0deg' }], 900);
    move(seal, [{ scale: 1, opacity: 1 }, { scale: 1.6, opacity: 0 }], 450, 1100);
    setTimeout(() => {                                  // золотые искры из печати
      for (let i = 0; i < 24; i++) {
        const dot = document.createElement('u'), a = i / 24 * 6.283, r = 60 + Math.random() * 90;
        env.append(dot);
        move(dot, [{ translate: '0 0', opacity: 1 }, { translate: `${Math.cos(a)*r}px ${Math.sin(a)*r}px`, opacity: 0 }], 900);
      }
    }, 1100);
    move(flap, [{ transform: 'rotateX(0)' }, { transform: 'rotateX(180deg)' }], 900, 1500);
    setTimeout(() => { flap.style.zIndex = 0; flap.classList.add('open'); }, 1950);
    setTimeout(() => {
      const e = env.getBoundingClientRect(), cut = e.top + e.height * .55;
      const x = e.left + e.width * .05 - last.left;
      const at = y => ({ transformOrigin: '0 0', transform: `translate(${x}px, ${y - last.top}px) scale(${k})`, height: ph / k + 'px' });
      const out = move(sheet, [at(e.top + e.height * .07), at(cut - ph - 8)], 1200);
      sheet.dataset.cut = cut;
      sheet.style.visibility = '';
      sheet.classList.add('glassed');                 // то же стекло, что у капсулы
      const clip = () => {                            // низ письма скрыт в конверте
        if (!sheet.dataset.cut) return void (sheet.style.clipPath = '');
        const hidden = Math.max(0, sheet.getBoundingClientRect().bottom - cut) / k;
        sheet.style.clipPath = `inset(0 0 ${hidden}px 0)`;
        requestAnimationFrame(clip);
      };
      clip();
      out.onfinish = () => {
        delete sheet.dataset.cut;
        move(sheet, [at(cut - ph - 8), { transformOrigin: '0 0', transform: 'none', height: last.height + 'px' }], 1100)
          .onfinish = () => { sheet.getAnimations().forEach(a => a.cancel()); sheet.removeAttribute('style'); };
        move(env, [{ opacity: 1 }, { opacity: 0 }], 700).onfinish = () => env.remove();
      };
    }, 2400);
  };
  const canvas = document.createElement('canvas');
  canvas.id = 'glass';
  canvas.setAttribute('aria-hidden', 'true');
  const gl = canvas.getContext('webgl');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Без WebGL остаётся CSS-стекло и простой снег
  function fallback() {
    canvas.remove();
    document.documentElement.classList.remove('gl');
    const snow = document.getElementById('snow');
    if (snow.children.length || still) return;
    for (let i = 0; i < 60; i++) {
      const f = document.createElement('i');
      f.className = 'flake';
      f.style.cssText = `left:${Math.random()*100}vw;animation-duration:${8+Math.random()*12}s;animation-delay:${-Math.random()*20}s`;
      snow.appendChild(f);
    }
  }
  return fallback();  // везде простое матовое стекло: так выглядит лучше

  const frag = `
precision highp float;
uniform sampler2D img;
uniform vec2 res, size, light;
uniform vec4 box;
uniform float dpr, time, radius;
uniform vec3 tint;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
float snow(vec2 p){
  float s = 0.;
  for (int i=0;i<4;i++){
    float f = float(i), c = 55. + 32.*f;
    vec2 q = p + vec2(sin(time*.4+f*2.)*24., -time*(18.+13.*f));
    vec2 id = floor(q/c);
    vec2 o = vec2(hash(id+f), hash(id+f+9.))*.7+.15;
    vec2 v = q - (id+o)*c;
    float r = length(v);
    if (i < 2) s += smoothstep(2.+f, 0., r) * (.5+.2*f);
    else if (hash(id+f+3.) > .35) {                  // шестилучевые снежинки
      float R = 5. + 3.*f;
      float a = mod(atan(v.y, v.x+1e-4) + time*(hash(id)-.5), 1.0472) - .5236;
      vec2 k = r*vec2(cos(a), abs(sin(a)));
      float arm = smoothstep(1.3, .2, k.y) * step(k.x, R);
      float twig = smoothstep(1.1, .2, abs(k.y - (k.x-R*.55)*.9)) * step(R*.55, k.x) * step(k.x, R*.85);
      s += max(arm, twig) * .9;
    }
  }
  return s;
}
vec3 scene(vec2 p){
  float k = max(res.x/size.x, res.y/size.y);
  vec3 c = texture2D(img, (p-res*.5)/(size*k)+.5).rgb;
  float halo = exp(-length((p - vec2(res.x*.5, 0.)) / res.y) * 2.6);
  float spark = pow(max(0., sin(time*1.7 + hash(floor(p/90.))*40.)), 12.)
    * smoothstep(2.2, 0., length(fract(p/90.) - .5)*90.) * step(.82, hash(floor(p/90.)+5.));
  return c*.72 + snow(p)*.85 + vec3(1.,.82,.52) * (halo*.3 + spark);
}
float sdf(vec2 p){
  vec2 q = abs(p-box.xy) - box.zw + radius;
  return length(max(q,0.)) + min(max(q.x,q.y),0.) - radius;
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, res.y*dpr - gl_FragCoord.y)/dpr;
  float d = sdf(p);
  if (d > 0.){
    float shadow = .35*exp(-max(sdf(p-vec2(0,16)),0.)/30.);
    float glow = exp(-max(sdf(p-vec2(0,5)),0.)/9.) * smoothstep(box.y, box.y+box.w, p.y);
    gl_FragColor = vec4(scene(p)*(1.-shadow) + vec3(.7,.82,1.)*glow*.45, 1.);
    return;
  }
  vec2 n = normalize(vec2(sdf(p+vec2(1,0))-sdf(p-vec2(1,0)), sdf(p+vec2(0,1))-sdf(p-vec2(0,1))) + 1e-5);
  float edge = 1. - clamp(-d/24., 0., 1.);
  vec2 q0 = p - n * edge*edge*30.;
  float blur = mix(14., 2., edge*edge);              // матовый центр, чистый край
  vec3 col = vec3(0);
  for (int i=0;i<24;i++){
    float a = float(i)*2.39996, r = sqrt((float(i)+.5)/24.)*blur;
    col += scene(q0 + vec2(cos(a),sin(a))*r);
  }
  col = mix(col/24., vec3(.82,.86,.92), .2);         // молочный оттенок
  col = mix(col, tint, .1);
  float low = .5 + .5*n.y;                           // нижний край светлее
  float outer = smoothstep(-2., -.5, d);
  float inner = exp(-pow((d+7.)/1.2, 2.));
  col += outer*(.35+.45*low) + inner*(.15+.4*low);
  col += vec3(.7,.82,1.) * exp(d/14.) * low*low * .35;
  gl_FragColor = vec4(col, 1.);
}`;

  const program = gl.createProgram();
  for (const [type, src] of [
    [gl.VERTEX_SHADER, 'attribute vec2 a; void main(){ gl_Position = vec4(a,0,1); }'],
    [gl.FRAGMENT_SHADER, frag]
  ]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    gl.attachShader(program, s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return fallback();
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const u = n => gl.getUniformLocation(program, n);
  const tint = document.body.classList.contains('her') ? [.28,.08,.16] : [.09,.07,.1];
  let light = [-.6, -.8];
  addEventListener('pointermove', e => {
    light = [e.clientX / innerWidth - .5, e.clientY / innerHeight - .5];
  });

  const img = new Image();
  img.onerror = fallback;
  img.onload = () => {
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, img); }
    catch (e) { return fallback(); }
    for (const p of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, p, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    document.body.prepend(canvas);
    const over = document.createElement('canvas'), o = over.getContext('2d');
    over.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:3';
    document.body.append(over);
    document.documentElement.classList.add('gl');
    const draw = t => {
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      const w = canvas.clientWidth, h = canvas.clientHeight;
      if (canvas.width !== Math.round(w*dpr) || canvas.height !== Math.round(h*dpr)) {
        canvas.width = Math.round(w*dpr); canvas.height = Math.round(h*dpr);
        gl.viewport(0, 0, canvas.width, canvas.height);
      }
      const sheet = document.querySelector('.sheet.glassed');
      const target = sheet || card;
      const r = target.getBoundingClientRect();
      gl.uniform2f(u('res'), canvas.width/dpr, canvas.height/dpr);
      gl.uniform2f(u('size'), img.width, img.height);
      gl.uniform2f(u('light'), light[0], light[1] - .01);
      gl.uniform4f(u('box'), !sheet && card.classList.contains('gone') ? -9999 : r.left + r.width/2, r.top + r.height/2, r.width/2, r.height/2);
      gl.uniform1f(u('dpr'), dpr);
      gl.uniform1f(u('time'), still ? 0 : t/1000);
      gl.uniform1f(u('radius'), parseFloat(getComputedStyle(target).borderTopLeftRadius) * r.width / target.offsetWidth);
      gl.uniform3fv(u('tint'), tint);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      // копия стекла поверх конверта, только в границах письма
      if (over.width !== canvas.width || over.height !== canvas.height) { over.width = canvas.width; over.height = canvas.height; }
      o.clearRect(0, 0, over.width, over.height);
      if (sheet) {
        const k = r.width / target.offsetWidth, cut = +sheet.dataset.cut || h;
        o.save();
        o.beginPath(); o.rect(0, 0, over.width, cut * dpr); o.clip();
        o.beginPath(); o.roundRect(r.left * dpr, r.top * dpr, r.width * dpr, r.height * dpr, 56 * k * dpr); o.clip();
        o.drawImage(canvas, 0, 0);
        o.restore();
      }
      requestAnimationFrame(draw);
    };
    requestAnimationFrame(draw);
  };
  img.src = 'assets/winter-train.jpg';
})();

// Крупные снежинки поверх страницы: обычный 2D-canvas, работает и без WebGL
(() => {
  const c = document.createElement('canvas'), x = c.getContext('2d');
  c.setAttribute('aria-hidden', 'true');
  c.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:3';
  document.body.append(c);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flakes = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: 4 + Math.random() ** 2 * 11, v: .025 + Math.random() * .05, p: Math.random() * 7 }));
  const draw = ms => {
    const t = still ? 0 : ms / 1000, w = c.clientWidth, h = c.clientHeight, d = devicePixelRatio || 1;
    if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = w * d; c.height = h * d; }
    x.setTransform(d, 0, 0, d, 0, 0);
    x.clearRect(0, 0, w, h);
    x.strokeStyle = '#fff';
    x.lineCap = 'round';
    for (const f of flakes) {
      x.save();
      x.translate(f.x * w + Math.sin(t * .6 + f.p) * 22, ((f.y + t * f.v) % 1) * (h + 40) - 20);
      x.rotate(t * .4 * Math.sin(f.p) + f.p);
      x.globalAlpha = .45 + f.r / 30;
      x.lineWidth = Math.max(1, f.r / 8);
      x.beginPath();
      for (let i = 0; i < 6; i++) {
        x.rotate(Math.PI / 3);
        x.moveTo(0, 0); x.lineTo(f.r, 0);
        x.moveTo(f.r * .55, 0); x.lineTo(f.r * .8, f.r * .25);
        x.moveTo(f.r * .55, 0); x.lineTo(f.r * .8, -f.r * .25);
      }
      x.stroke();
      x.restore();
    }
    if (!still) requestAnimationFrame(draw);
  };
  requestAnimationFrame(draw);
})();
