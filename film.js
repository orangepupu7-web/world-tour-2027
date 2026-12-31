/* ==================== 显卡 ==================== */
const cv = document.getElementById('c'), gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance' })
let W = 0, H = 0, PX = 1 // 画布多大（像素），一个 CSS 像素等于几个画布像素
function program (vs, fs) {
  const p = gl.createProgram(), add = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, '#version 300 es\nprecision highp float; precision highp int; precision highp sampler2D;\n' + src); gl.compileShader(s); gl.attachShader(p, s); return s }
  const a = add(gl.VERTEX_SHADER, vs), b = add(gl.FRAGMENT_SHADER, fs); gl.linkProgram(p); return { p, a, b, u: null }
}
function ready (P) { // 链接都放在最后一起查，浏览器可以并行编译
  if (P.u) return P
  if (!gl.getProgramParameter(P.p, gl.LINK_STATUS)) throw Error((gl.getShaderInfoLog(P.a) || '') + (gl.getShaderInfoLog(P.b) || '') + (gl.getProgramInfoLog(P.p) || ''))
  P.u = {}; for (let i = 0, n = gl.getProgramParameter(P.p, gl.ACTIVE_UNIFORMS); i < n; i++) { const q = gl.getActiveUniform(P.p, i).name.replace('[0]', ''); P.u[q] = gl.getUniformLocation(P.p, q) }
  return P
}
function texture (src, repeat = true, size) {
  const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t)
  if (size) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src)
  gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  const w = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, w); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, w)
  const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, min(8, gl.getParameter(an.MAX_TEXTURE_MAX_ANISOTROPY_EXT)))
  return t
}

let cornerBuf = null
function corners (vao) { // 每个小方片的四个角：0 1 2 3
  gl.bindVertexArray(vao); if (!cornerBuf) { cornerBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 1, 2, 3]), gl.STATIC_DRAW) } else gl.bindBuffer(gl.ARRAY_BUFFER, cornerBuf)
  gl.enableVertexAttribArray(7); gl.vertexAttribPointer(7, 1, gl.FLOAT, false, 0, 0)
}

/* ==================== 手画的纹理：四种铅笔线，和一层层压上去的笔触 ==================== */
const TS = 512
function tiled (draw) { // 画在一块能无缝拼接的方块上：跨过边的笔画从对面接着走
  const c = document.createElement('canvas'); c.width = c.height = TS; const g = c.getContext('2d', { willReadFrequently: true }); g.lineCap = g.lineJoin = 'round'
  const wrap = (x, y, r, f) => { for (const dx of [-TS, 0, TS]) for (const dy of [-TS, 0, TS]) if (x + dx > -r && x + dx < TS + r && y + dy > -r && y + dy < TS + r) { g.save(); g.translate(x + dx, y + dy); f(g); g.restore() } }
  draw(g, wrap); return g.getImageData(0, 0, TS, TS).data
}
function penStroke (g, R, len, w, a, curve) { // 一笔铅笔：起笔轻、中间重、收笔轻，还带一点抖
  const n = max(3, len / 14 | 0), bend = (R() - .5) * curve; let x = -len / 2, y = 0
  for (let i = 0; i < n; i++) { const u = (i + 1) / n, nx = -len / 2 + len * u, ny = bend * sin(u * PI) + (R() - .5) * 1.1, p = sin(PI * clamp((i + .5) / n * .92 + .06)); g.globalAlpha = a * (.35 + .65 * p) * (.8 + .4 * R()); g.lineWidth = w * (.55 + .6 * p); g.beginPath(); g.moveTo(x, y); g.lineTo(nx, ny); g.stroke(); x = nx; y = ny }
}
function inkTiles () {
  const R = rng(5), white = g => { g.fillStyle = '#fff'; g.fillRect(0, 0, TS, TS); g.strokeStyle = '#000' }
  const sky = tiled((g, wrap) => { white(g); for (let i = 0; i < 330; i++) { const l = 40 + 110 * R(), a = 1.02 + (R() - .5) * .12; wrap(R() * TS, R() * TS, l, g => { g.rotate(a); penStroke(g, R, l, .9 + 1.1 * R(), .28 + .5 * R(), 3) }) } })
  const hatch = tiled((g, wrap) => { white(g); for (let j = 0; j < 46; j++) for (let k = 0; k < 4; k++) { const l = 120 + 60 * R(), u = (k + R() * .4) * 181, v = j * 15.74 + (R() - .5) * 4, x = u * .7071 - v * .7071, y = u * .7071 + v * .7071; wrap(((x % TS) + TS) % TS, ((y % TS) + TS) % TS, l, g => { g.rotate(PI / 4 + (R() - .5) * .05); penStroke(g, R, l, 1.7 + 1.2 * R(), .5 + .35 * R(), 4) }) } })
  const cross = tiled((g, wrap) => { white(g); for (const a of [PI / 4, -PI / 4 + .12, PI / 2 + .05]) for (let i = 0; i < 230; i++) { const l = 60 + 70 * R(); wrap(R() * TS, R() * TS, l, g => { g.rotate(a + (R() - .5) * .1); penStroke(g, R, l, 1.4 + 1.2 * R(), .42 + .3 * R(), 4) }) } })
  const wave = tiled((g, wrap) => { white(g); for (let i = 0; i < 150; i++) { const l = 22 + 58 * R() * R() + 10, h = l * (.1 + .08 * R()); wrap(R() * TS, R() * TS, l, g => { g.rotate((R() - .5) * .16); const a = .45 + .5 * R(), w = 1.3 + 1.6 * R(); for (let k = 0; k < 14; k++) { const u = k / 14, v = (k + 1) / 14, f = u => [(u - .5) * l, -abs(sin(u * PI * 2)) * h * (u < .5 ? 1 : .7)]; const [x, y] = f(u), [X, Y] = f(v); g.globalAlpha = a * sin(PI * (u * .9 + .08)); g.lineWidth = w * (.5 + .7 * sin(PI * u)); g.beginPath(); g.moveTo(x, y); g.lineTo(X, Y); g.stroke() } }) } })
  const o = new Uint8Array(TS * TS * 4); for (let i = 0; i < TS * TS; i++) { o[i * 4] = sky[i * 4]; o[i * 4 + 1] = hatch[i * 4]; o[i * 4 + 2] = cross[i * 4]; o[i * 4 + 3] = wave[i * 4] } return o
}
function paintTiles () { // 红：每一笔的深浅；绿：笔毛留下的纹路和边；蓝：纸的颗粒；透明：大块的不匀
  const R = rng(9)
  const dab = tiled((g, wrap) => { // 横着的一笔一笔，互相压着
    g.fillStyle = '#808040'; g.fillRect(0, 0, TS, TS)
    for (let i = 0; i < 1500; i++) { const l = 46 + 60 * R(), w = 7 + 9 * R(), t = R() * 255 | 0, k = 1 - i / 1500 * .35; wrap(R() * TS, R() * TS, l, g => {
      g.rotate((R() - .5) * .34); g.scale(k, k); const y0 = (R() - .5) * 5
      g.globalAlpha = .96; g.strokeStyle = `rgb(${t},150,0)`; g.lineWidth = w; g.beginPath(); g.moveTo(-l / 2, 0); g.quadraticCurveTo(0, y0, l / 2, 0); g.stroke()
      for (let j = 0; j < 5; j++) { const o = (j / 4 - .5) * w * .8 + (R() - .5) * 1.4, d = R() < .5 ? 90 + 40 * R() : 185 + 60 * R(); g.globalAlpha = .5; g.strokeStyle = `rgb(${t},${d | 0},0)`; g.lineWidth = .8 + R(); g.beginPath(); g.moveTo(-l / 2 + R() * 6, o); g.quadraticCurveTo(0, y0 + o, l / 2 - R() * 12, o); g.stroke() }
      g.globalAlpha = .5; g.strokeStyle = `rgb(${t},70,0)`; g.lineWidth = 1; g.beginPath(); g.moveTo(-l / 2, w / 2); g.quadraticCurveTo(0, y0 + w / 2, l / 2, w / 2); g.stroke() }) } })
  const o = new Uint8Array(TS * TS * 4), lat = {}, vn = (x, y, n) => { const k = lat[n] || (lat[n] = Float32Array.from({ length: n * n }, R)), i = floor(x), j = floor(y), f = x - i, h = y - j, u = f * f * (3 - 2 * f), v = h * h * (3 - 2 * h), q = (a, b) => k[(((b % n) + n) % n) * n + ((a % n) + n) % n]; return mix(mix(q(i, j), q(i + 1, j), u), mix(q(i, j + 1), q(i + 1, j + 1), u), v) }
  for (let y = 0; y < TS; y++) for (let x = 0; x < TS; x++) { const i = (y * TS + x) * 4, u = x / TS, v = y / TS; o[i] = dab[i]; o[i + 1] = dab[i + 1]; o[i + 2] = 255 * clamp(.5 + (vn(u * 128, v * 128, 128) - .5) * .7 + (R() - .5) * .55 + (vn(u * 40, v * 40, 40) - .5) * .35); o[i + 3] = 255 * clamp(vn(u * 5, v * 5, 5) * .5 + vn(u * 11, v * 11, 11) * .28 + vn(u * 23, v * 23, 23) * .15 + vn(u * 47, v * 47, 47) * .1 - .01) }
  return o
}
function dropTiles () { // 溅开的点：大大小小的圆点、拖着尾巴的水滴。越亮的越早染上颜色
  const R = rng(21); return tiled((g, wrap) => { g.fillStyle = '#000'; g.fillRect(0, 0, TS, TS); for (let i = 0; i < 190; i++) { const r = 2 + 17 * pow(R(), 3.2), v = 90 + 165 * R() | 0, a = R() * TAU, tail = R() < .45 ? r * (1 + 2.4 * R()) : 0; wrap(R() * TS, R() * TS, r + tail + 4, g => { g.fillStyle = `rgb(${v},${v},${v})`; g.rotate(a); g.beginPath(); g.arc(0, 0, r, 0, TAU); g.fill(); if (tail) { g.beginPath(); g.moveTo(0, -r * .8); g.quadraticCurveTo(r * .9, -r * .2, r + tail, 0); g.quadraticCurveTo(r * .9, r * .2, 0, r * .8); g.fill() } }) } })
}
function inkDecals () { // 把各站登记的贴画画到一张大图上
  const c = document.createElement('canvas'), Z = 256; c.width = c.height = Z * 8; const g = c.getContext('2d'); for (const k in DECAL) { const d = DECAL[k]; g.save(); g.beginPath(); g.rect(d.x * Z, d.y * Z, d.w * Z, d.h * Z); g.clip(); g.translate(d.x * Z, d.y * Z); g.lineCap = g.lineJoin = 'round'; try { d.draw(g, d.w * Z, d.h * Z) } catch (e) { console.error(k, e.message) } g.restore() } gl.deleteTexture(decalT); gl.activeTexture(gl.TEXTURE9); decalT = texture(c, false); gl.activeTexture(gl.TEXTURE0)
}

/* ==================== 着色器 ====================
   先画两张底图：oPaint 是上了色的样子（透明度是颜色漫到了没有），oPen 是铅笔的样子（红 纸有多亮、绿 编号、蓝 描边轻重、透明 远近）。
   合成时编号不一样的地方描线，颜色漫到的地方换成颜料；最后一遍按镜头的快慢糊开，铺上纸纹。 */
const G_COM = `
float inv(float a, float b, float x){ return 1.-smoothstep(a,b,x); }
uniform sampler2D uInk, uPaint; uniform float uTime, uBoil; uniform vec3 uEye; uniform vec4 uHit[4], uSplat[12]; uniform float uSoft[12]; uniform int uNS; uniform vec4 uDraw; uniform float uStr[4]; uniform vec2 uFar; uniform vec4 uHaze; uniform sampler2D uDrops; uniform vec3 uInkC[4], uSpC[12]; uniform float uWet[4], uSpW[12];
layout(location=0) out vec4 oPaint; layout(location=1) out vec4 oPen;
float far8(float z){ return clamp(log2(max(z,1.))/12.,0.,1.); }
vec4 lod(sampler2D t, vec2 u, float z, float k){ float l=log2(max(z,.4)*k), f=floor(l); return mix(texture(t,u*exp2(-f)),texture(t,u*exp2(-f-1.)),smoothstep(.25,.75,l-f)); }
vec3 weak(vec3 c, float s){ float l=dot(c,vec3(.3,.55,.15)); return mix(mix(vec3(l),c,.5)*.35+.62,c,s); }
vec3 gWet=vec3(0.); float gBand=0.; // 颜色漫过来的最前沿：一道又厚又湿的颜料，是主角的颜色；前面还溅着几滴
vec2 inked(vec3 P, int g, float n, float ny){ float m=0., s=1.; if(g==4) return vec2(1.); if(g==5) return vec2(0.); bool up=abs(ny)>.6; vec2 dq=up?P.xz:vec2(P.x+P.z*.8,P.y); float dr=texture(uDrops,dq*.09).r, d2=texture(uDrops,dq*.031+.37).r; n+=max(dr,d2)*.75; float cn=up?0.:max(0.,texture(uPaint,vec2(dq.x*.17,.31)).r-.22)*.95;
  for(int i=0;i<4;i++){ if(i!=g&&i!=3) continue; vec4 H=uHit[i]; if(H.w<=0.) continue; float R=max(H.w,1.), x=(H.w-distance(P,H.xyz))/R+n*.32+max(0.,H.y-P.y)/R*cn, k=smoothstep(0.,.05,x); if(k>0.){ float bw=min(.36,9./R), b=k*(1.-smoothstep(bw*.5,bw,x))*uWet[i]; if(b>gBand){ gBand=b; gWet=uInkC[i]; } } if(k>m){ m=k; s=uStr[i]; } }
  for(int i=0;i<uNS;i++){ vec4 H=uSplat[i]; if(H.w<=0.) continue; float x=(H.w-distance(P,H.xyz))/H.w+n*.75+max(0.,H.y-P.y)/H.w*cn*1.5, k=smoothstep(0.,.06,x); if(k>0.){ float b=k*uSpW[i]; if(b>gBand){ gBand=b; gWet=uSpC[i]; } } if(k>m){ m=k; s=uSoft[i]; } } return vec2(m,s); }
vec2 inked(vec3 P, int g, float n){ return inked(P,g,n,1.); }
`
const VS_BODY = `
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aT; layout(location=3) in vec4 aA; layout(location=4) in vec4 aB; layout(location=5) in vec4 aM; layout(location=8) in vec4 iP; layout(location=9) in vec4 iR; layout(location=10) in vec4 iG;
uniform mat4 uVP; uniform float uTime; uniform float uAge[4], uOff[4]; uniform mat4 uPose; uniform vec4 uCore, uBend;
out vec3 vW, vN; out vec2 vT; flat out vec4 vA, vB, vM, vQ;
vec3 turn(vec3 p){ return vec3(p.x*iR.x+p.z*iR.y,p.y,-p.x*iR.y+p.z*iR.x); }
void main(){ vec3 P=aP, N=aN; int mv=int(aB.a+.5); float g=iG.x<0.?aM.z:iG.x, ph=iR.w, born=uAge[int(min(g,3.)+.5)]-(iG.y>0.?max(iG.y-uOff[int(min(g,3.)+.5)],0.):0.);
  vQ=iG.y<0.?vec4(0.,0.,0.,-1.):vec4(iP.xyz+vec3(floor(iG.w*.01)*iR.y,mod(iG.w,100.),floor(iG.w*.01)*iR.x)*iP.w,uAge[int(min(g,3.)+.5)]<0.||born<0.?0.:iG.z*1.3*(1.-exp(-born*7.)));
  if((mv&4)!=0){ float u=aT.x; P+=N*(sin(u*3.6-uTime*8.5+ph*3.+P.y)*.17*u+sin(u*1.7-uTime*5.+ph)*.12*u); P.y-=.05*u*u; }
  if((mv&8)!=0){ float a=uAge[int(min(g,3.)+.5)]<0.?-1.:born, b=a<0.?0.:1.5*exp(-a*3.4)*(1.-exp(-a*34.)); P+=N*b; P.y+=b*.5+sin(uTime*2.+aP.x*3.+aP.z*2.)*.02; N=N/max(length(N),1e-4); }
  if((mv&1)!=0){ float r=sin(uTime*.95+ph)*.04, q=sin(uTime*.7+ph*1.7)*.02; P.xy=vec2(P.x*cos(r)-P.y*sin(r),P.x*sin(r)+P.y*cos(r)); P.yz=vec2(P.y*cos(q)-P.z*sin(q),P.y*sin(q)+P.z*cos(q)); P.y+=sin(uTime*1.15+ph)*.16; }
  if((mv&16)!=0) P.y+=sin(floor(P.z*.33)*2.1+uTime*1.5)*.18;
  if(uCore.w>-.5) vQ=uCore; vW=(uPose*vec4(turn(P*iP.w)+iP.xyz,1.)).xyz; vN=mat3(uPose)*turn(N); if(uBend.w>0.){ float k=max(0.,(vW.y-uBend.z)/uBend.w); vW.xz+=uBend.xy*k*k; vW.y-=dot(uBend.xy,uBend.xy)/uBend.w*k*k*.42; } vT=aT; vA=aA; vB=aB; vM=vec4(mod(aM.x+iR.z,251.)+1.,aM.y,g,aM.w); gl_Position=uVP*vec4(vW,1.); }`
const FS_DEPTH = `in vec2 vT; flat in vec4 vA; void main(){ if(int(vA.a+.5)==15&&abs(vT.y)>1.-vT.x*vT.x) discard; }`
/* 每种材质一块。硬的（房子、器物）和软的（草木、皮毛、沙雪）各编译成一个着色器，编译快，手机也省力 */
const SURF = {
  1: `ln=max(rule(q.x,.055),rule(q.y,.04))*.9; hole=.86; glow=step(.66,ri); deep=1.;`,
  2: `float a=rule(q.y,.06), b=rule(q.x,.04); ln=max(a*.62,b*.34); hole=.2*step(.62,r)*lk; glow=step(.8,r)*.75*lk*(1.-max(a,b)); A=mix(A,B,.5*r*lk);`,
  3: `ln=max(rule(q.x*3.2,.13)*.55,rule(q.y*2.1+.5*mod(floor(q.x*3.2),2.),.07)*.32);`,
  4: `vec2 s=vec2(q.x+.5*mod(floor(q.y),2.),q.y); ln=max(rule(s.x,.018)*step(.03,fract(s.y)),rule(s.y,.028))*(.26+.3*hash(floor(s)))*(1.-smoothstep(40.,130.,z)); A=mix(A,B,.35*hash(floor(s)+3.));`,
  5: `vec4 i2=lod(uInk,vec2(h.x*.5+h.y*.2,h.y*.34-h.x*.1),z,.06); dark=clamp(dark+(texture(uPaint,h*.045).a-.5)*.8,0.,1.); ln=(1.-i2.r)*.6*smoothstep(-.1,.5,dark);`,
  6: `ln=max(rule(q.y,.045)*.6,rule(h.x*.4+floor(q.y)*.37,.012)*.4);`,
  7: `float R=length(q), a=atan(q.x,q.y+1e-6), hr=a*12./6.28318, mn=a*60./6.28318; ln=max(rule(hr,.06)*step(.66,R)*step(R,.88),rule(mn,.1)*step(.8,R)*step(R,.88)*.6); ln=max(ln,1.-smoothstep(.012,.026,abs(R-.92))); ln=max(ln,(1.-smoothstep(.008,.02,abs(R-.6)))*.5);
    vec2 k=vec2(sin(uClock),cos(uClock)), k2=vec2(sin(uClock/12.),cos(uClock/12.)); float s1=dot(q,k), s2=dot(q,k2), e1=abs(dot(q,vec2(k.y,-k.x))), e2=abs(dot(q,vec2(k2.y,-k2.x))); ln=max(ln,(1.-smoothstep(.03*(1.2-s1),.045*(1.2-s1)+.004,e1))*step(-.16,s1)*step(s1,.84)); ln=max(ln,(1.-smoothstep(.055*(1.1-s2),.075*(1.1-s2)+.004,e2))*step(-.12,s2)*step(s2,.55)); ln=max(ln,1.-smoothstep(.06,.08,R)); dark*=.2;`,
  8: `dark=clamp(.12+.5*(1.-smoothstep(-.9,.2,q.y))*(.6+.8*texture(uPaint,h*.01).a),0.,1.);`,
  9: `float s=smoothstep(.5-d.x,.5+d.x,f.x)*step(.12,f.y); hole=s*.75*lk+.3*(1.-lk); ln=rule(q.x*2.,.05)*.5;`,
  10: `vec2 s=h*2.3; float fw=max(fwidth(s.x),fwidth(s.y)), near=1.-smoothstep(.16,.42,fw), best=-1., e1=0.; if(near>0.){ vec2 i0=floor(s); for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 k=i0+vec2(i,j); float r0=hash(k+vM.x), a=r0*41.; vec2 o=s-k-vec2(hash(k+7.3),hash(k+3.1)); o=vec2(o.x*cos(a)+o.y*sin(a),o.y*cos(a)-o.x*sin(a)); float e=1.-o.x*o.x*1.15-abs(o.y)*1.9; if(e>0.&&r0>best){ best=r0; e1=e; } } }
    float t=best<0.?0.:fract(best*7.7), w=best<0.?0.:near; dark=clamp(dark*.75+(texture(uPaint,h*.17).a-.42)*1.1+w*(.5-t)*.34+(1.-w)*.16*near,0.,1.); ln=w*(1.-smoothstep(.05,.13+fw*.9,e1))*.7; float cl=smoothstep(.38,.62,texture(uPaint,h*.12+vM.x*.013).a); A=mix(A,B,clamp(mix(.4,t*.95+(.5-e1)*.35,w)*.75+(cl-.5)*.7-N.y*.28+.06,0.,1.)); B=mix(A,B,.18);`,
  11: `float a=rule(q.y,.035), b=max(rule(q.x+q.y*.5,.035),rule(q.x-q.y*.5,.035)), b2=max(rule((q.x+q.y*.5)*2.,.03),max(rule((q.x-q.y*.5)*2.,.03),rule(q.y*2.,.03))); ln=max(max(a,b)*.8,b2*.32); float t=hash(vec2(floor(q.x+q.y*.5),floor(q.x-q.y*.5)+7.*floor(q.y))); hole=.1*t; A=mix(A,B,t*.7); glow=step(.86,t)*.5;`,
  12: `float s=smoothstep(.0,.1,abs(f.x-.5)-(.17+.11*sin(f.y*6.283-1.2))); hole=s*.8*lk+.35*(1.-lk); ln=(1.-abs(s*2.-1.))*.7*lk;`,
  13: `vec2 w0=vec2(textureLod(uPaint,q*.021+vM.x*.1,2.5).a,textureLod(uPaint,q*.021+.5,2.5).a)-.5, s=q+w0*3.6; float fold=textureLod(uPaint,q*vec2(.05,.016)+w0*.1,2.).a, n1=rule(s.x+s.y,.075), n2=rule(s.x-s.y,.075), far13=smoothstep(.3,.7,max(fwidth(s.x),fwidth(s.y))); ln=max(max(n1,n2)*.75,smoothstep(.47,.49,fold)*(1.-smoothstep(.505,.53,fold))*.7)*(1.-far13*.6); hole=.34*(1.-max(n1,n2))*(1.-far13)*step(.5,fold); dark=clamp(dark+(.52-fold)*1.7,0.,1.); A=mix(A,B,(1.-smoothstep(.42,.56,fold))*.7);`,
  14: `ln=rule(q.x,.13)*.5; dark=clamp(dark+.12*step(.5,f.x),0.,1.);`,
  15: `dark=.12+.3*step(.55,hash(vec2(vM.x,2.)));`,
  16: `dark=clamp((1.-sh)*.42+.06+(texture(uPaint,wT.xz*.05).a-.5)*.3,0.,1.);`,
  17: `vec4 i2=lod(uInk,h*vec2(.5,.62),z,.075); dark=clamp(dark+(texture(uPaint,wT.xz*.03).a-.5)*1.1,0.,1.); ln=max((1.-i2.a)*.6+(1.-i2.b)*.35*smoothstep(.35,.8,dark),rule(wT.y*.3+(texture(uPaint,wT.xz*.017).a-.5)*2.2,.045)*.55); A=mix(A,B,step(.52,texture(uPaint,wT.xz*.021+.3).a)*.55);`,
  18: `float w=pane(f,vec2(.07,.3),vec2(.93,.97),d), m=max(rule(f.x*2.,.03),rule(f.y*3.+.1,.03))*w; ln=max(m*.8,(1.-w)*.12); hole=w*.86; glow=w*step(.7,hash(c+vec2(vM.x,3.))); float s=step(f.y,.27)*lk; ln=max(ln,s*max(rule(f.x*7.,.12),rule(f.y*11.,.16))*.5); ln=max(ln,rule(q.y,.02)*.7); deep=w;`,
  19: `float R=length((f-.5)*vec2(1.,1.)); ln=max((1.-smoothstep(.03,.07,abs(R-.3))),rule(q.x,.02)*.4); hole=(1.-smoothstep(.24,.3,R))*.7;`,
  20: `ln=max(rule(q.x,.03),rule(q.y,.03))*.55; A=mix(A,B,.4*r);`,
  21: `vec2 s=h*vec2(1.25,1.9)+(vec2(textureLod(uPaint,h*.045,3.).a,textureLod(uPaint,h*.045+.5,3.).a)-.5)*.9, i0=floor(s), f0=fract(s); float d1=9., d2=9., t=0.; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 o=vec2(i,j), k=i0+o; o+=.5+(vec2(hash(k),hash(k+17.3))-.5)*.72-f0; float e=max(abs(o.x)*.92+abs(o.y)*.3,abs(o.y)*1.02+abs(o.x)*.26); if(e<d1){ d2=d1; d1=e; t=hash(k+5.1); } else if(e<d2) d2=e; } float fw=max(fwidth(s.x),fwidth(s.y)); ln=(1.-smoothstep(.03,.05+fw*1.4,d2-d1))*.85*(1.-smoothstep(.2,.5,fw)); dark=clamp(dark+(t-.6)*.42,0.,1.); A=mix(A,B,t*.8);`,
  22: `dark=.05; ln=rule(q.x*8.,.04)*.2;`,
  23: `ln=rule(q.y*9.+q.x*2.,.16)*.6;`,
  24: `float n1=texture(uPaint,vec2(q.y*.2,q.x*.5+vM.x*.13)).r, n2=texture(uPaint,vec2(q.y*.36+.3,q.x*1.25)).r; A=mix(A,B,smoothstep(.3,.8,n1)*.75); ln=smoothstep(.74,.8,n2)*.55; dark=clamp(dark*.9+(.5-n1)*.4,0.,1.);`,
  25: `float rp=wT.z*.8+wT.x*.22+(texture(uPaint,wT.xz*.017).a-.5)*8.+wT.y*.7; ln=rule(rp,.08)*.32*(1.-smoothstep(22.,95.,z)); dark=clamp(dark*1.15+(texture(uPaint,wT.xz*.011).a-.5)*.4,0.,1.); A=mix(A,B,smoothstep(.44,.58,texture(uPaint,wT.xz*vec2(.013,.03)+.2).a)*.55);`,
  26: `vec4 k1=lod(uInk,h*1.15,z,.1), k2=lod(uInk,h.yx*.9+.3,z,.1); float cl=texture(uPaint,h*.16+vM.x*.01).a; dark=clamp(dark*.8+(cl-.42)*1.4,0.,1.); ln=(1.-k1.b)*.55+(1.-k2.g)*.3*smoothstep(.2,.7,dark); A=mix(A,B,clamp((cl-.35)*1.8+(1.-k1.b)*.4,0.,1.));`,
  27: `vec2 s=vec2(q.x+.5*mod(floor(q.y),2.),q.y); float r1=hash(floor(s)+vM.x), st=texture(uPaint,q*vec2(.16,.3)+r1).r; ln=max(rule(s.x,.03),rule(s.y,.045))*.5; A=mix(A,B,clamp(r1*.7+(st-.5)*.5,0.,1.)); hole=step(.78,st)*.0; dark=clamp(dark*.55+r1*.25,0.,1.);`,
  28: `vec3 R0=reflect(-E/max(z,1e-3),N); float s0=clamp(.5+.5*R0.y+(dab.r-.5)*.22+.12*sin(R0.x*5.),0.,1.); dark=clamp(.85-s0*1.1,0.,1.); A=mix(B*.7,A,smoothstep(.18,.62,s0)); A=mix(A,vec3(1.,.98,.86),smoothstep(.8,.92,s0)); B=A;`,
  29: `vec2 s=vec2(q.x+.5*mod(floor(q.y),2.),q.y); float r1=hash(floor(s)+1.3); ln=max(rule(s.x,.045)*step(.05,fract(s.y)),rule(s.y,.075))*(.55+.3*r1); A=mix(A,B,r1*.75); dark=clamp(dark+(r1-.5)*.26,0.,1.);`,
  30: `float w1=texture(uPaint,h*.021).a, w2=texture(uPaint,vec2(h.y*.05,h.x*.2)+w1*.1).r, cr=rule(h.x*.26+(w1-.5)*1.5+(texture(uPaint,h*vec2(.05,.012)).a-.5)*1.3,.045), lg=rule(h.y*.13+h.x*.03+(texture(uPaint,h*.04+.4).a-.5)*1.4,.035); dark=clamp(dark+(w1-.5)*.8+(w2-.5)*.3,0.,1.); ln=max(cr*.75,lg*.5*step(.55,w2)); A=mix(A,B,clamp(w2*.75+(w1-.5)*1.4+inv(-.2,.75,N.y)*.12,0.,1.));`,
  31: `float w1=texture(uPaint,wT.xz*.0075+wT.y*.002).a, w2=texture(uPaint,h*.04).a, sn=smoothstep(.36,.44,N.y*.92+(w1-.5)*.75+(w2-.5)*.45); A=mix(B*(.75+.5*w2),A,sn); B=mix(B*.72,B*.0+A*.93,sn); dark=clamp(mix(dark+.22,dark*.7,sn),0.,1.); ln=(1.-sn)*rule(h.x*.09+h.y*.05+(w2-.5)*2.4,.05)*.6;`,
  32: `vec2 g0=abs(f-.5); float bd=step(.4,max(g0.x,g0.y)), mk=step(.56,texture(uPaint,vec2(f.x*.9,f.y*2.6)+c*.31).r)*(1.-bd)*step(.12,fract(f.y*7.)), md=1.-smoothstep(.13,.16,length(f-.5)); ln=max(rule(q.x,.02),max(bd*.12,mk*.62*(1.-md)))+md*.4*step(.5,fract(atan(f.y-.5,f.x-.5+1e-5)*1.273)); A=mix(A,B,bd*.5);`,
  34: `vec4 dc=texture(uDecal,q); A=mix(A,dc.rgb,dc.a); B=mix(B,dc.rgb*.88,dc.a); ln=dc.a*(1.-dot(dc.rgb,vec3(.3,.55,.15)))*.95;`,
  35: `vec4 dc=texture(uDecal,q); if(dc.a<.4) discard; A=dc.rgb; B=dc.rgb*.86; ln=(1.-dot(dc.rgb,vec3(.3,.55,.15)))*.9; dark*=.4;`,
  33: `vec2 s=vec2(q.x+.5*mod(floor(q.y),2.),q.y), f1=vec2(fract(s.x)-.5,fract(s.y)); float e1=length(f1*vec2(1.05,.8)); ln=(1.-smoothstep(.04,.1,abs(e1-.62)))*.6*lk; A=mix(A,B,clamp(f1.y*.9,0.,1.)); dark=clamp(dark+(.5-f1.y)*.3*lk,0.,1.);`
}
const SURF_HEAD = `
in vec3 vW, vN; in vec2 vT; flat in vec4 vA, vB, vM, vQ;
uniform vec3 uSun, uKey, uShade, uGlow, uOrg; uniform float uClock; uniform vec2 uHeat, uBurn; uniform vec4 uPud[3]; uniform vec3 uPudC[9]; uniform float uPudK[3]; uniform sampler2D uDecal; uniform vec4 uHot; uniform float uPop; uniform highp sampler2D uSM; uniform mat4 uLight; uniform vec3 uPool[3];
float hash(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.); }
float rule(float x, float w){ float f=abs(fract(x-.5)-.5), d=max(fwidth(x),1e-4); return (1.-smoothstep(w,w+d*1.3,f))*(1.-smoothstep(.22,.55,d)); }
float pane(vec2 f, vec2 a, vec2 b, vec2 d){ vec2 u=smoothstep(a-d,a+d,f)*(1.-smoothstep(b-d,b+d,f)); return u.x*u.y; }
float lit(vec3 P, float r){ vec4 q=uLight*vec4(P,1.); vec3 c=q.xyz*.5+.5; if(any(lessThan(c,vec3(.002)))||any(greaterThan(c,vec3(.998)))) return 1.; float s=0., a=r*6.28; for(int i=0;i<4;i++){ vec2 o=vec2(cos(a),sin(a))*(.35+.4*float(i))/1024.; a+=2.4; s+=step(c.z-.0016,texture(uSM,c.xy+o).r); } return s*.25; }
void main(){
  int ty=int(vA.a+.5), g=int(vM.z+.5); if(ty==15&&abs(vT.y)>1.-vT.x*vT.x) discard;
  vec3 N=vN/max(length(vN),1e-4), E=uEye-vW, wT=vW-uOrg; float z=length(E); if(dot(N,E)<0.&&ty!=15) N=-N; float edge=vM.y/255.;
  vec2 h=abs(N.y)>.7?wT.xz:abs(N.x)>abs(N.z)?wT.zy:wT.xy; vec4 ink=lod(uInk,h*.28,z,.085), dab=lod(uPaint,h.yx*vec2(.2,.17)+h*.04,z,.075);
  float nl=dot(N,uSun), up=.5+.5*N.y, pl=dot(N,vec3(-.42,.62,.66)), sh=nl>-.05?lit(vW+N*(.05+z*.0009),fract(dab.b*7.3)):0.;
  float dark=clamp(1.-(clamp(pl*.62+.46,0.,1.)*.8+.2*up)+(vM.w/255.-.5)*1.4+(1.-sh)*step(0.,nl)*.2,0.,1.), ln=0., hole=0., glow=0., deep=0.;
  vec3 A=vA.rgb/255., B=vB.rgb/255.; vec2 q=vT, c=floor(q), f=fract(q), d=max(fwidth(q),vec2(1e-4))*.75; float lk=1.-smoothstep(.3,.85,max(d.x,d.y)), r=hash(c+vM.x*1.7), ri=hash(vec2(vM.x*3.1,vM.x*1.3+floor(wT.y*.24)));
`, SURF_TAIL = `  float p=1.-smoothstep(.12,1.,dark)*.26; p*=mix(1.,ink.g,smoothstep(.4,.64,dark)*.8); p*=mix(1.,ink.b,smoothstep(.7,.94,dark)*.75); p*=1.-ln*.8; p*=1.-hole*(.62+.3*(1.-ink.b));
  float t=smoothstep(.2,.8,dab.r); vec3 C=mix(A,B,t)*(.8+.4*dab.g); /*H*/if(ty==7) C=mix(A,C,.3);/*h*/
  vec3 L=uShade*(.5+.5*up)+uKey*max(nl,0.)*sh+uKey*.15; /*S*/if(ty==15) L=uShade*.55+uKey*(.35+.65*max(nl,0.))*mix(.5,1.,sh); if(ty==10||ty==15||ty==26) L=mix(vec3(1.1,1.04,1.02),L,.42); if(ty==31) L=mix(vec3(1.04,1.03,1.08),L,.72);/*s*//*H*/if(ty==27) L=mix(vec3(1.22,1.2,1.24),L,.3); if(ty==28) L=mix(vec3(1.14,1.08,1.),L,.35);/*h*/ L*=1.+.55*smoothstep(260.,620.,z); L=mix(L,vec3(1.16,1.1,1.04)*(.86+.2*max(pl,0.)),uPop); if((int(vB.a+.5)&4)!=0) L=mix(vec3(1.12,1.04,1.),L,.35); C*=L; /*S*/if(ty==8) C=mix(B,A,smoothstep(-.7,.75,q.y+(dab.r-.5)*.7))*(.93+.14*dab.g);
  if(ty==16){ float w=dab.r*.6+texture(uPaint,vW.xz*vec2(.11,.07)).r*.4; C=mix(uPool[1],uPool[2],smoothstep(.25,.8,w))*(.8+.4*dab.g); C=mix(C*vec3(.6,.55,.95),C*1.12+uKey*.1,sh); for(int i=0;i<uNS;i++){ vec4 H=uSplat[i]; if(H.w>0.){ float k=distance(vW.xz,H.xz)/8.5+(dab.r-.5)*.55; C=mix(C,mix(uPool[0],uPool[0]*vec3(1.,.42,.62),smoothstep(.15,.75,k))*(.85+.3*dab.g)*mix(.72,1.,sh),(1.-smoothstep(.35,1.05,k))*.92); } } }
/*s*/
/*H*/  if(ty==2||ty==20){ vec3 R=reflect(-E/max(z,1e-3),N); float s=clamp(.5+.5*dot(R,uSun),0.,1.); C=mix(C,uGlow*(.75+.5*dab.r),smoothstep(.5,.96,s)*(.5+.45*r)); }
/*h*//*S*/  if(ty==22) C=mix(A,B,smoothstep(.1,.9,abs(q.x-.5)*.5+t*.6))*1.25;/*s*/
  C=mix(C,mix(vec3(.13,.13,.34),vec3(.22,.2,.5),dab.r)*(.8+.4*dab.g),hole*(.55+.4*deep)); C=mix(C,vec3(1.,.79,.36)*(.88+.34*dab.r),glow*.95*(deep>0.?hole*1.1:1.)); C*=1.-ln*.6; C=mix(C,uHaze.rgb,1.-exp(-z*uHaze.w));
  float n=(dab.r-.5)*.3+(texture(uPaint,h*.031).a-.5)*.9; vec2 m=inked(vW,vQ.w<-.5||g==5?g:9,n,N.y); if(vQ.w>0.){ float k=smoothstep(0.,.05,(vQ.w-distance(vW,vQ.xyz))/max(vQ.w,1.)+n*.32); if(ty==15) k=1.; if(k>m.x) m=vec2(k,uHeat.y<0.?uStr[min(g,3)]:uHeat.y); }
  if(gBand>0.&&ty!=15){ vec3 wc=gWet*(.72+.5*dab.g)*(.9+.3*max(pl,0.)); wc=mix(wc,vec3(1.,.99,.94),step(.8,dab.b)*step(.55,dab.r)*.6); C=mix(C,wc,gBand*(vQ.w>-.5?.12:.9)); }
  if(N.y>.5&&ty!=16&&g!=4) for(int i=0;i<3;i++){ vec4 H=uPud[i]; if(H.w<=0.||uPudK[i]<=0.||abs(vW.y-H.y)>3.5) continue; float k=distance(vW.xz,H.xz)/H.w+(dab.r-.5)*.34+(texture(uPaint,vW.xz*.05).a-.5)*.75-texture(uDrops,vW.xz*.09).r*.3, kk=(1.-smoothstep(.94,1.,k))*uPudK[i]; if(kk<=0.) continue; float kc=clamp(k+(dab.b-.5)*.3,0.,1.); vec3 pc=kc<.48?mix(uPudC[i*3],uPudC[i*3+1],smoothstep(.1,.48,kc)):mix(uPudC[i*3+1],uPudC[i*3+2],smoothstep(.48,.9,kc)); C=mix(C,pc*(.82+.36*dab.g),kk*.94); m=vec2(max(m.x,step(.02,kk)*smoothstep(0.,.3,uPudK[i])),max(m.y,.9)); }
  if(uBurn.y>0.){ float b=uBurn.x-vT.y; m=vec2(step(0.,b),1.); C=mix(C,mix(vec3(1.,.42,.06),vec3(1.,.95,.6),exp(-max(b,0.)*3.)),exp(-max(b,0.)*.9)*step(0.,b)); }
  if(uHeat.x>0.){ float hd=distance(vW,uHot.xyz)/max(uHot.w,.5), hk=uHeat.x*(1.-smoothstep(.0,.95,hd+(dab.r-.5)*.25)); C=mix(C,mix(vec3(1.,.66,.16),vec3(1.,.97,.74),1.-smoothstep(.1,.7,hd)),hk); } float dr=smoothstep(0.,.12,(uDraw.w-distance(vW,uDraw.xyz))/max(uDraw.w,1.)+n*.3); if(g==4) dr=1.;
  oPaint=vec4(weak(clamp(C,0.,1.),m.y),m.x); float fog=smoothstep(uFar.x,uFar.y,z); oPen=vec4(mix(1.,mix(p,1.,fog*.55),dr),vM.x/255.,edge*dr*(1.-.76*fog),far8(z));
}`
function surface (hard) { const own = (t, a, b) => t.replace(new RegExp('/\\*' + a + '\\*/([\\s\\S]*?)/\\*' + a.toLowerCase() + '\\*/', 'g'), b ? '$1' : ''); return G_COM + SURF_HEAD + Object.keys(SURF).filter(k => HARD.has(+k) === hard).map((k, i) => `  ${i ? 'else ' : ''}if(ty==${k}){ ${SURF[k]} }`).join('\n') + '\n' + own(own(SURF_TAIL, 'H', hard), 'S', !hard) }
const VS_WIRE = `
layout(location=0) in vec3 aA; layout(location=1) in vec3 aB; layout(location=2) in vec4 aO; layout(location=7) in float aI; uniform mat4 uVP; uniform vec2 uRes; uniform float uPx, uTime; uniform mat4 uPose; out float vS; flat out float vG; out vec3 vW;
vec3 mv(vec3 P){ int k=int(aO.z+.5); if((k&1)!=0) P.y+=sin(uTime*1.15+aO.w)*.16; return P; }
void main(){ int id=int(aI+.5); vec2 c=vec2(id&1,id>>1); vec3 A=(uPose*vec4(mv(aA),1.)).xyz, B=(uPose*vec4(mv(aB),1.)).xyz; vec4 a=uVP*vec4(A,1.), b=uVP*vec4(B,1.); float n=.12; if(a.w<n&&b.w<n){ gl_Position=vec4(2.,2.,2.,1.); return; } if(a.w<n) a=mix(a,b,(n-a.w)/(b.w-a.w)); if(b.w<n) b=mix(b,a,(n-b.w)/(a.w-b.w));
  vec2 d=(b.xy/b.w-a.xy/a.w)*uRes; float l=length(d); d=l>1e-3?d/l:vec2(1.,0.); vec4 p=mix(a,b,c.x); vW=mix(A,B,c.x); float w=aO.x*uPx*clamp(16./p.w,.28,2.6); p.xy+=vec2(-d.y,d.x)*(c.y*2.-1.)*w/uRes*p.w; p.z-=.0003*p.w; gl_Position=p; vS=c.y*2.-1.; vG=aO.y; }`
const FS_WIRE = G_COM + `in float vS; flat in float vG; in vec3 vW;
void main(){ int g=int(vG+.5); float n=(texture(uPaint,vW.xy*.031).a-.5)*.9; vec2 m=inked(vW,g,n); float z=length(vW-uEye), dr=smoothstep(0.,.12,(uDraw.w-distance(vW,uDraw.xyz))/max(uDraw.w,1.)+n*.3); if(dr<.5) discard; oPaint=vec4(.16,.1,.2,m.x); oPen=vec4(mix(.2,.75,smoothstep(uFar.x,uFar.y*1.6,z)),0.,0.,far8(z)); }`
const VS_FULL = `layout(location=7) in float aI; void main(){ int id=int(aI+.5); vec2 p=vec2(id==1?3.:-1.,id==2?3.:-1.); gl_Position=vec4(p,.99999,1.); }`
const FS_SKY = G_COM + `
uniform vec2 uRes, uFov; uniform mat3 uCam; uniform vec4 uDisc; uniform vec3 uSky[6]; uniform vec4 uAll, uFocus; uniform vec2 uPen, uHalo; uniform float uSpread;
vec3 ramp(float s){ s=clamp(s,0.,.9999)*5.; int i=int(s); return mix(uSky[i],uSky[i+1],smoothstep(0.,1.,fract(s))); }
void main(){ vec2 nd=gl_FragCoord.xy/uRes*2.-1.; vec3 d=normalize(uCam*vec3(nd*uFov,-1.)); float az=atan(d.x,-d.z)-uDisc.x, el=asin(clamp(d.y,-1.,1.)); az=mod(az+3.14159,6.28318)-3.14159;
  vec2 q=vec2(az*cos(el*.8),el-uDisc.y)+1e-5; float r=length(q), th=atan(q.y,q.x), lr=log(r+.05);
  vec4 a=texture(uPaint,vec2(lr*.62,th*.4774)), b=texture(uPaint,vec2(lr*.31+.37,th*.15915+.2)), e2=texture(uPaint,vec2(lr*1.3+.11,th*.9549+.4)); float t=mix(mix(a.r,b.r,.4),e2.r,.25);
  vec3 C=ramp(r*uSpread+(t-.5)*.4)*(.86+.28*a.g); C=mix(C,mix(C,vec3(1.,.95,.8),.55),step(.86,e2.r)*(1.-smoothstep(.2,1.4,r)));
  if(uHalo.y>0.){ float hr=(r-uHalo.x+(a.r-.5)*.03)/(uHalo.x*.2); if(abs(hr)<1.){ float w=hr*.5+.5; vec3 rb=clamp(vec3(abs(w*6.-3.)-1.,2.-abs(w*6.-2.),2.-abs(w*6.-4.)),0.,1.); rb=mix(rb.bgr,vec3(1.),.18); C=mix(C,rb,(1.-hr*hr)*.72*uHalo.y); } }
  vec2 jit=vec2(uBoil*.37,uBoil*.61); vec2 su=vec2(az,el)*2.3; vec4 i=texture(uInk,su+jit*.1), i3=texture(uInk,su*.62+jit*.17+.4); float top=smoothstep(.0,.6,el);
  if(uFocus.z>.001){ vec2 fq=vec2((mod(az+uDisc.x-uFocus.x+3.14159,6.28318)-3.14159)*cos(el*.8),el-uFocus.y)+1e-5; float fr=length(fq), ft=atan(fq.y,fq.x), fl=log(fr+.06); vec4 a1=texture(uInk,vec2(ft*.7958+fl*.28,fl*.5+uFocus.w)), a2=texture(uInk,vec2(ft*1.2732-fl*.35+.3,fl*.8+uFocus.w*1.6)); float fk=smoothstep(0.,1.,uFocus.z*1.5-fr*.32); i.r=mix(i.r,a1.r,fk); i3.r=mix(i3.r,a2.r,fk); top=mix(top,max(top,.75*(1.-smoothstep(.7,1.6,fr))+.25),fk); }
  float p=mix(1.,.86,top)-.07*(texture(uPaint,su*.17).a-.5); p*=mix(1.,i.r,.4+.5*top); p*=mix(1.,i3.r,.5*top); float id=0.;
  float dn=smoothstep(0.,.1,uPen.x-abs(el)*.8-abs(az-uPen.y)*.35+(b.a-.5)*.25), m=0., s=1.;
  if(uAll.w>0.){ float A=acos(clamp(dot(d,uAll.xyz),-1.,1.)), sp=texture(uPaint,vec2(.13,th*.4774)).r*.6+texture(uPaint,vec2(.41,th*.15915)).r*.4; m=smoothstep(0.,.03,uAll.w*(.62+.7*sp)-A+(a.r-.5)*.3+(b.a-.5)*.35); s=uStr[3]; }
  if(r<uDisc.z){ id=2./255.; C=mix(vec3(1.,.98,.86),vec3(1.,.9,.5),smoothstep(.5,1.,r/uDisc.z))*(.97+.06*a.g); p=1.; m=max(m,step(.01,uAll.w)); s=1.; } else { float g=exp(-(r-uDisc.z)*7.); C=mix(C,vec3(1.,.93,.62),g*.75); }
  oPaint=vec4(weak(C,s),m); oPen=vec4(mix(1.,p,dn),id,dn,1.); }`
/* 水：格子铺在屏幕上再投到水面。uAmp：近处的浪高、远处的浪高、从哪到哪长起来 */
const VS_SEA = `layout(location=0) in vec2 aG; uniform mat4 uVP; uniform vec3 uEye; uniform vec2 uFov; uniform mat3 uCam; uniform float uTime, uHz, uLevel; uniform vec4 uAmp, uWave; out vec3 vW; out vec4 vS;
vec4 wav(vec2 p){ float A=mix(uAmp.x,uAmp.y,smoothstep(uAmp.z,uAmp.w,-p.y)), D2=dot(p-uEye.xz,p-uEye.xz), f=A/(1.+D2*.00002); float a=dot(p,vec2(.05,.155))+uTime*1.15, b=dot(p,vec2(-.13,.21))+uTime*1.5, c=dot(p,vec2(.34,.3))+uTime*2.1, d=dot(p,vec2(-.4,.62))+uTime*2.7; float s1=sin(a), s2=sin(b), s3=sin(c), s4=sin(d);
  float e=0., g=0.; if(uWave.y>.01){ float q=(p.y-uWave.x-1.6*sin(p.x*.11+.7))/(uWave.z*(p.y>uWave.x?.75:1.6)); e=exp(-q*q)*uWave.y*(1.+.13*sin(p.x*.24+1.)+.07*sin(p.x*.6)); g=-2.*q/uWave.z*e; }
  return vec4((s1*.55+s2*.26+s3*.12+s4*.07)*f+e, (cos(a)*.55*vec2(.05,.155)+cos(b)*.26*vec2(-.13,.21)+cos(c)*.12*vec2(.34,.3)+cos(d)*.07*vec2(-.4,.62))*f+vec2(0.,g*.35), e/max(uWave.y,1.)); }
void main(){ vec2 u=aG; float y=mix(uHz,uWave.y>.01?-13.:-3.2,u.y*u.y*.86+u.y*.14); vec3 d=uCam*vec3((u.x*2.9-1.45)*uFov.x*(1.+u.y),y*uFov.y,-1.); d.y=min(d.y,-2e-4); float h=max(uEye.y-uLevel,.4); float t=min(h/-d.y,3600.); vec3 P=uEye+d*t; P.y=uLevel; vec4 w=wav(P.xz); P.y+=w.x; vW=P; vS=vec4(w.yz,w.x-w.w*max(uWave.y,1.),w.w); gl_Position=uVP*vec4(P,1.); }`
const FS_SEA = G_COM + `in vec3 vW; in vec4 vS; uniform vec3 uSea[5]; uniform vec4 uSeaR[4]; uniform vec4 uDisc; uniform float uFlow, uSwell, uGlit; uniform vec3 uGold[2]; uniform vec2 uSide; uniform vec4 uMir[2]; uniform vec3 uMirC[2]; uniform float uWake, uGlass;
void main(){ float z=length(vW-uEye); vec2 w=vec2(dot(vW.xz,uSide),dot(vW.xz,vec2(-uSide.y,uSide.x)))+vec2(0.,uFlow); vec4 i=lod(uInk,w*vec2(.085,.15),z,.085), a=lod(uPaint,w*vec2(.075,.125)+vec2(uTime*.004,vS.x*.25),z,.055), b=texture(uPaint,w*vec2(.014,.03)), c2=lod(uPaint,w*vec2(.17,.3)+.31,z,.055); float sl=vS.y*1.5+vS.x*.7, big=smoothstep(.1,.45,vS.w), hi=vS.z/max(uSwell,.3), cr=max(smoothstep(.62,.9,hi+(c2.r-.5)*.45+(b.a-.5)*.8)*smoothstep(.5,1.,uSwell)*(1.-big)*step(.56,c2.r+hi*.12),smoothstep(.74,.93,vS.w+(c2.r-.5)*.22+(b.a-.5)*.3));
  float far=smoothstep(60.,900.,z), p=1.-.04*far-clamp(sl,0.,.5)*.4; p*=mix(1.,i.a,mix(.95,.5,far)); p*=mix(1.,lod(uInk,w*.2,z,.085).g,smoothstep(.1,.34,sl)*.7); p=mix(p,1.,cr*.7);
  float s=clamp(.0+a.r*.42+c2.r*.36+(b.a-.5)*.6-clamp(sl*1.4,-.34,.34)*(1.-big)+big*(.1-.3*vS.w)+clamp(hi,-.8,.8)*.1*smoothstep(.5,1.,uSwell),0.,.9999)*4.; int k=int(s); vec3 C=mix(uSea[k],uSea[k+1],smoothstep(.15,.85,fract(s)))*(.8+.4*a.g); C=mix(C,uSea[4]*(.9+.2*c2.g),cr*step(.34,c2.r+cr*.25)); C=mix(C,uSea[2],far*.35); if(uGlass>0.&&c2.r*.6+a.r*.4<uGlass+.12*(1.-smoothstep(8.,60.,z))) discard;
  for(int j=0;j<2;j++){ vec4 R=uMir[j]; if(R.z<=0.) continue; float d0=distance(vW.xz,R.xy)/R.z, q0=step(d0*.8+.18,c2.r*.6+a.g*.4+(b.a-.5)*.4)*(1.-smoothstep(.75,1.1,d0)); C=mix(C,weak(uMirC[j]*(.75+.45*a.g),R.w),q0*.9); }
  { float nx=abs(vW.x-uEye.x), tr=texture(uPaint,vec2(w.y*.085,w.x*.62)).r*.62+texture(uPaint,vec2(w.y*.05+.4,w.x*1.4)).r*.38, nr=(1.-smoothstep(7.,30.,z))*uWake*(1.-big); C=mix(C,mix(uSea[3],uSea[4],b.r),step(.76-.12*exp(-nx*nx*.3),tr)*nr); }
  float az=atan(vW.x-uEye.x,-(vW.z-uEye.z))-uDisc.x; az=mod(az+3.14159,6.28318)-3.14159; float wd=.05+.12*exp(-z*.03), gl=1.-smoothstep(0.,1.3,abs(az+vS.x*.25+(b.a-.5)*wd*.9)/wd), g2=smoothstep(.56,.6,a.r*.55+c2.r*.35+gl*.42-sl*.3-.15*(1.-far))*step(.02,gl)*step(1.-uGlit,log2(z+1.)/8.+(b.a-.5)*.2)*step(.001,uGlit)*(1.-big)*step(.5,smoothstep(8.,60.,z)+(c2.r-.5)*.8); C=mix(C,mix(uGold[0],uGold[1],a.r)*(.86+.28*a.g),g2); C=mix(C,uHaze.rgb,1.-exp(-z*uHaze.w));
  float n=(a.r-.5)*.34+(b.a-.5)*.8, m=0., st=1.; for(int j=0;j<4;j++){ vec4 S=uSeaR[j]; if(S.z<=0.) continue; float q=smoothstep(0.,.05,(S.z-distance(vW.xz,S.xy))/max(S.z,1.)+n*.45); if(q>m){ m=q; st=uStr[j]; } } for(int j=0;j<uNS;j++){ vec4 H=uSplat[j]; if(H.w<=0.) continue; float q=smoothstep(0.,.06,(H.w-distance(vW,H.xyz))/H.w+n*.8); if(q>m){ m=q; st=uSoft[j]; } }
  float dr=smoothstep(0.,.12,(uDraw.w-distance(vW,uDraw.xyz))/max(uDraw.w,1.)+n*.3); oPaint=vec4(weak(C,st),m); oPen=vec4(mix(1.,p,dr),3./255.,uGlass>0.?dr*.1:dr,far8(z)); }`
/* 浪头扑到镜头上：满屏的水，颜色流干，露出下一站 */
const C_COM = G_COM + `uniform vec2 uRes, uC; uniform float uT; uniform vec3 uSea[5]; uniform int uStyle;
float hash(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*7.); }
float isle(vec2 q){ float l=length(q)+.02, t=atan(q.y,q.x+1e-6); return texture(uPaint,q*vec2(.7,1.1)+.13).a*.5+texture(uPaint,vec2(log(l)*.55,t*.6366)+.57).a*.5; }
`
const FS_COMP = `uniform sampler2D uP, uQ, uPaint; uniform vec2 uRes; uniform float uPx, uBoil, uLine; out vec4 o;
void main(){ vec2 uv=gl_FragCoord.xy/uRes, s=gl_FragCoord.xy/uPx; vec4 n=texture(uPaint,s*.0061+uBoil*.173), n2=texture(uPaint,s*.0023+vec2(.5,uBoil*.31)); vec2 wb=(vec2(n.a,n2.a)-.5)*uPx*2.8; float th=uPx*uLine*(.55+.7*n2.b);
  vec4 c=texture(uP,uv+wb*.35/uRes), k=texture(uQ,uv); vec2 u1=(gl_FragCoord.xy+wb)/uRes, u2=(gl_FragCoord.xy-wb*.8+uPx*vec2(.9,-.7))/uRes; vec4 q0=texture(uQ,u1), r0=texture(uQ,u2); float e=0., e2=0.;
  for(int i=0;i<6;i++){ float a=float(i)*1.0472+.4; vec2 d=vec2(cos(a),sin(a))*th/uRes; vec4 q=texture(uQ,u1+d); e+=step(.0019,abs(q.g-q0.g))*max(q.b,q0.b); if(i<3){ vec4 r=texture(uQ,u2+d*1.1); e2+=step(.0019,abs(r.g-r0.g))*max(r.b,r0.b); } }
  float ln=clamp(e/3.4,0.,1.), l2=clamp(e2/2.6,0.,1.), gr=texture(uPaint,s*.0043).b, press=.6+.52*smoothstep(.25,.75,n2.a); ln=max(ln*press,l2*.42*press); ln*=.72+.5*smoothstep(.2,.65,gr);
  float g=k.r; vec3 pap=vec3(.972,.962,.938), pen=mix(vec3(.15,.15,.18),pap,clamp(g+(gr-.5)*.16*(1.-g)*2.,0.,1.)); pen=mix(pen,vec3(.1,.1,.13),clamp(ln,0.,1.)*.94);
  vec3 col=mix(c.rgb,vec3(.11,.07,.16),clamp(ln*1.05,0.,1.)*.84); float m=c.a, rim=m*(1.-m)*4.; vec3 f=mix(pen,col,m); f=mix(f,c.rgb*.62,rim*.5); o=vec4(f,k.a); }`
/* 按镜头动得多快把画面糊开，再铺纸纹 */
const FS_POST = `float inv(float a, float b, float x){ return 1.-smoothstep(a,b,x); }
uniform sampler2D uT, uPaint; uniform vec2 uRes, uFov; uniform float uPx, uFlash, uBlur; uniform mat3 uCam; uniform vec3 uEye; uniform mat4 uPrev; uniform vec4 uTint, uIce; out vec4 o;
vec3 icy(vec3 c, float n){ float l=dot(c,vec3(.3,.55,.15)); vec3 k=mix(vec3(.16,.4,.78),vec3(.55,.86,.98),smoothstep(.12,.55,l)); k=mix(k,vec3(.95,1.,1.),smoothstep(.5,.86,l+n*.3)); return mix(k,c,.12); }
void main(){ vec2 uv=gl_FragCoord.xy/uRes; vec4 c=texture(uT,uv); vec3 f=c.rgb; if(uBlur>0.){ float z=exp2(c.a*12.); vec3 d=normalize(uCam*vec3((uv*2.-1.)*uFov,-1.)); vec4 p=uPrev*vec4(uEye+d*z,1.); vec2 v=(uv-(p.xy/max(p.w,.05)*.5+.5))*uBlur; float l=length(v*uRes)/uRes.y; v*=min(1.,.075/max(l,1e-5)); if(l*uRes.y>1.6*uPx){ float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5; float w=1.; for(int i=0;i<8;i++){ float t=(float(i)+.5+j*.9)/8.-.5; f+=texture(uT,clamp(uv+v*t,vec2(.001),vec2(.999))).rgb; w+=1.; } f/=w; } }
  vec2 s=gl_FragCoord.xy/uPx; float gr=texture(uPaint,s*.0043).b; f*=.965+.07*gr; vec2 e=uv-.5; f*=1.-dot(e,e)*.26; if(uIce.z>0.){ vec2 q=(gl_FragCoord.xy-uIce.xy)/uRes.y; float fr=length(q), n=texture(uPaint,q*.9).a-.5, n2=texture(uPaint,vec2(log(fr+.05)*.8,atan(q.y,q.x+1e-6)*.6366)).r-.5, k=smoothstep(0.,.04,uIce.z-fr+n*.35+n2*.12)*uIce.w, rim=smoothstep(.07,0.,abs(uIce.z-fr+n*.35+n2*.12))*uIce.w; float fz=smoothstep(.62,.66,texture(uPaint,q*vec2(2.2,1.3)+.3).a+n2*.35); f=mix(f,icy(f,n2),k); f=mix(f,vec3(1.),k*fz*.55); f=mix(f,vec3(1.),rim*.8); } f=mix(f,uTint.rgb,uTint.a); f=mix(f,vec3(1.,.97,.9),uFlash); o=vec4(f,1.); }`
/* 飞起来的颜料。类别：0 往外射的细线，1 打着转飘下来的花瓣，2 成束甩出去、落在别处的一股 */
const VS_DAB = `layout(location=0) in vec4 aC; layout(location=1) in vec4 aD; layout(location=2) in vec4 aE; layout(location=3) in vec4 aK; layout(location=7) in float aI; uniform mat4 uVP; uniform vec2 uRes; uniform float uNow, uPx; out vec2 vU; out vec3 vK; out float vA, vS; flat out float vY;
vec3 at(float t){ float k=aE.z; if(aK.a>1.5&&aK.a<2.5){ float u=clamp(t/aD.w,0.,1.), e=u*(1.7-.7*u); vec3 p=mix(aC.xyz,aC.xyz+aD.xyz,e); p.y+=aE.w*4.*e*(1.-e); float s=fract(aE.x*713.7), q=fract(aE.y*917.3); p+=vec3(cos(s*6.28),sin(s*6.28),sin(q*6.28))*aE.z*(.25+e*1.1)*q; return p; } vec3 p=aC.xyz+aD.xyz*(1.-exp(-k*t))/k; p.y-=aE.w*t*t*.5; if(aK.a>.5&&aK.a<1.5) p+=vec3(sin(t*3.+aE.x*90.),0.,cos(t*2.6+aE.x*70.))*.35*t; return p; }
void main(){ float t=uNow-aC.w, life=aD.w*(aK.a>1.5&&aK.a<2.5?1.25:1.); int id=int(aI+.5); vec2 c=vec2(id&1,id>>1); vY=aK.a; vK=aK.rgb; vS=fract(aC.w*7.3+aE.x*91.7+aD.x*3.1); if(t<0.||t>life){ gl_Position=vec4(2.,2.,2.,1.); return; } float u=t/life; vA=1.;
  if(aK.a>.5&&aK.a<1.5){ vec4 a=uVP*vec4(at(t),1.); if(a.w<.3){ gl_Position=vec4(2.,2.,2.,1.); return; } float r=t*(3.+vS*5.)+vS*40., f=abs(cos(t*(4.+vS*3.)+vS*9.))*.75+.25, w=min(aE.x*uRes.y/a.w,uPx*40.)*(1.-smoothstep(.75,1.,u)); vec2 q=(c*2.-1.)*vec2(1.,.5*f)*w; q=vec2(q.x*cos(r)-q.y*sin(r),q.x*sin(r)+q.y*cos(r)); gl_Position=vec4(a.xy/a.w+q/uRes,0.,1.); vU=c*2.-1.; return; }
  bool blob=aK.a>2.5; float tl=aK.a>1.5&&!blob?aE.y*(1.-.4*u):aE.y; vec4 a=uVP*vec4(at(max(0.,t-tl)),1.), b=uVP*vec4(at(t),1.); if(a.w<.3||b.w<.3){ gl_Position=vec4(2.,2.,2.,1.); return; } vec2 A=a.xy/a.w*uRes, B=b.xy/b.w*uRes, d=B-A; float l=length(d); d=l>1e-3?d/l:vec2(1.,0.); float w=min(fract(aE.x)*uRes.y/b.w,uPx*(blob?30.:14.)); w=max(w,uPx*(blob?1.6:.7))*(1.-smoothstep(blob?.8:.6,1.,u)); l=clamp(l,w*(blob?2.1:3.),blob?w*5.5:uRes.y*.6); vec2 P=B-d*l*(1.-c.x)+vec2(-d.y,d.x)*(c.y*2.-1.)*w; gl_Position=vec4(P/uRes,0.,1.); vU=vec2(c.x,c.y*2.-1.); }`
const FS_DAB = `in vec2 vU; in vec3 vK; in float vA, vS; flat in float vY; uniform sampler2D uPaint; out vec4 o; void main(){ if(vY>.5&&vY<1.5){ float e=abs(vU.y)-(1.-vU.x*vU.x); float a=(1.-smoothstep(-.05,.12,e)); vec3 c=vK*(.86+.3*texture(uPaint,vU*.05+vS*7.).g); c=mix(c,c*.55,(1.-smoothstep(0.,.12,abs(vU.y)))*.35); o=vec4(c,1.)*a; return; }
  if(vY>2.5){ float x=vU.x, hr=.42, y=abs(vU.y), hw=x>1.-hr?sqrt(max(0.,1.-(x-1.+hr)*(x-1.+hr)/(hr*hr))):pow(max(x,0.)/(1.-hr),1.5)*(1.-.0*x); hw*=.86; float d=hw-y, a=smoothstep(-.03,.09,d); vec3 c=vK*(.86+.24*texture(uPaint,vU*.06+vS*7.).g); c=mix(c*.42,c,smoothstep(.02,.26,d)); c=mix(c,vec3(1.),(1.-smoothstep(.05,.13,length((vU-vec2(.72,.3))*vec2(1.3,.55))))*.85); o=vec4(c,1.)*a*step(.02,x); return; }
  float x=vU.x, y=vU.y; vec4 n=texture(uPaint,vec2(x*.4+vS*3.1,y*.05+vS*5.3)); float hw=x>.86?sqrt(max(0.,1.-(x-.86)*(x-.86)*51.)):mix(.25,1.,smoothstep(0.,.6,x)); float a=smoothstep(0.,.3,hw-abs(y))*smoothstep(0.,.2,x*1.5+(n.g-.52)*1.3-.05); o=vec4(vK*(.82+.4*n.g),1.)*a*vA; }`
const VS_Q = `layout(location=7) in float aI; uniform vec2 uRes; uniform vec4 uBox; uniform float uRot; out vec2 vU; void main(){ int id=int(aI+.5); vec2 c=vec2(id&1,id>>1)*2.-1.; vU=c; float a=cos(uRot), b=sin(uRot); vec2 p=vec2(a*c.x*uBox.z-b*c.y*uBox.w,b*c.x*uBox.z+a*c.y*uBox.w)+uBox.xy; gl_Position=vec4(p/uRes*2.-1.,0.,1.); }`
const FS_STAR = `in vec2 vU; float sd(float w,float x){ return 1.-smoothstep(-w,w,x); } float hs(float x){ return fract(sin(x*12.9898+4.1)*43758.5453); } uniform float uBoil, uA; out vec4 o; void main(){ // 火星：白热的芯，外面一圈长短不齐、跳个不停的铅笔芒
  float r=length(vU), a=atan(vU.y,vU.x+1e-6)/6.28318+.5, b=a*11.+uBoil*.37, i=floor(b), f=abs(fract(b)-.5)*2., e=mix(.11,.26+.26*hs(i+uBoil*3.),pow(max(f,0.),2.8)); float k1=sd(.014,r-e), k0=sd(.02,r-e-.035);
  float b2=a*17.+uBoil*.61, i2=floor(b2), g=(abs(fract(b2)-.5))*r*.37, s0=.36+.14*hs(i2+uBoil*7.), s1=s0+.12+.3*hs(i2*1.7+uBoil*5.), w=.013*(1.-.5*smoothstep(s0,s1,r)); float ray=sd(.006,g-w)*smoothstep(s0-.02,s0+.02,r)*(1.-smoothstep(s1-.03,s1+.02,r));
  float gl=pow(max(0.,1.-r),2.2)*.55; vec4 k=vec4(vec3(.1,.08,.1),1.)*max(k0,ray); vec3 c=mix(vec3(1.,.72,.16),vec3(1.,1.,.96),1.-smoothstep(.06,.3,r)); k=mix(k,vec4(c,1.),k1); o=(k+vec4(vec3(1.,.62,.14)*gl,gl*.3)*(1.-k.a))*uA; }`
const FS_RING = `in vec2 vU; float sd(float w,float x){ return 1.-smoothstep(-w,w,x); } uniform sampler2D uPaint; uniform float uBoil, uA, uW, uOw; uniform vec3 uC, uO; out vec4 o; void main(){ float r=length(vU), a=atan(vU.y,vU.x+1e-6); vec4 n=texture(uPaint,vec2(a*.4774,uBoil*.17+.1)); float R=.86+(n.a-.5)*.03, w=uW*(.85+.3*n.b), d=abs(r-R)-w, h=d-uW*uOw, f=max(fwidth(r),1e-3)*.9; float k=sd(f,d), k2=sd(f,h); o=(vec4(uC,1.)*k+vec4(uO,1.)*k2*(1.-k))*uA; }`
const VS_LINE = `layout(location=0) in vec4 aQ; uniform vec2 uRes; out vec2 vU; void main(){ vU=aQ.zw; gl_Position=vec4(aQ.xy/uRes*2.-1.,0.,1.); }`
const FS_LINE = `in vec2 vU; float ds(float x){ return 1.-smoothstep(.45,1.,x); } uniform sampler2D uPaint; uniform float uBoil, uA, uHead; uniform vec3 uC; out vec4 o; void main(){ vec4 n=texture(uPaint,vec2(vU.x*.0021,vU.y*.05+uBoil*.23)); float e=ds(abs(vU.y)+(n.a-.5)*.8), hot=1.-smoothstep(0.,190.,uHead-vU.x); vec3 c=mix(vec3(.13,.12,.15),uC,hot); o=vec4(c,1.)*e*(.8+.35*n.b)*uA*(.25+.75*hot); }`

/* ==================== 换景 ====================
   每扇门都由上一站眼前的东西变过来。uT 是离这一拍过了几秒，还没到是负的。都画进底图，所以一样有铅笔线和颜料。 */
/* 最后一下：朝阳直照镜头，满屏是光；光往中间收成一道缝，就是合着的窗帘漏进来的那一线 */
const FS_GLARE = C_COM + `void main(){ vec2 s=(gl_FragCoord.xy-.5*uRes)/uRes.y; float asp=uRes.x/uRes.y; vec3 C;
  if(uT<0.){ vec2 d=s-(uC-.5)*vec2(asp,1.); float r=length(d)+1e-4, th=atan(d.y,d.x+1e-6), g=smoothstep(-.46,-.01,uT); g*=g; float ray=texture(uPaint,vec2(r*.25-uT*1.4,th*.9549)).r; if(r>g*(.35+1.9*ray)*1.3) discard; vec4 a=texture(uPaint,vec2(r*.5-uT*2.,th*.6366)); C=mix(vec3(1.,.74,.24),vec3(1.,.98,.86),smoothstep(.0,.8,g*1.3-r*.7+(a.r-.5)*.6))*(.93+.14*a.g); }
  else { float k=1.-pow(1.-clamp((uT-.16)/1.,0.,1.),3.), n=texture(uPaint,vec2(s.x*.16+uT*.12,s.y*.62)).a*.75+texture(uPaint,vec2(s.x*.5,s.y*1.3+uT*.2)).a*.25, w=mix(asp*.68,.0,k), q=abs(s.x)+(n-.5)*.42*(1.-k*.8); if(q>w||w<.004) discard; vec4 a=texture(uPaint,vec2(s.y*.8,s.x*1.2)); C=mix(vec3(1.,.8,.34),vec3(1.,.985,.88),smoothstep(0.,.4,(w-q)/max(w,.02)+(a.r-.5)*.4))*(.95+.1*a.g); }
  oPaint=vec4(C,1.); oPen=vec4(1.,200./255.,.0,1.); }`
/* 迎面涌来的云：四层，从远处小小的一团放大到擦过镜头；手指拂过的地方散开。uMask：拂开了多少 */
const FS_WIPE = C_COM + `uniform sampler2D uMask; uniform float uThick; void main(){ vec2 s=(gl_FragCoord.xy-.5*uRes)/uRes.y; float wp=texture(uMask,gl_FragCoord.xy/uRes).r, th=uThick*mix(1.5,.42,smoothstep(.13,.3,s.y))-wp*1.75; if(th<=0.) discard; float best=-1e3, id=0.; vec2 bo=vec2(0.); float tk=uTime*.42;
  for(int l=0;l<4;l++){ float fl=float(l), z=fract(tk+fl*.25), n=floor(tk+fl*.25), Z=.075*exp(z*2.75), gw=smoothstep(0.,.16,z)*(1.-smoothstep(.7,.98,z)); vec2 sh=vec2(fl*7.31+n*3.7,fl*3.17+n*5.3), p=(s-vec2(.02*sin(uTime*.7),-.03))/Z+sh, c0=floor(p); for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 k=c0+vec2(i,j); float h1=hash(k+fl*13.1), h2=hash(k+9.7+fl); vec2 ce=k+.5+(vec2(h1,h2)-.5)*.6, o=p-ce; float a=atan(o.y,o.x+1e-6), R=(.5+.42*h2)*gw*clamp(th-.22*h1,0.,1.)*(1.+.05*abs(sin(a*2.5+h1*20.))+.035*abs(sin(a*4.5+h2*9.))-.04); if(R<.13) continue; if(length(o)<R){ float od=z*10.+h1*1.6; if(od>best){ best=od; bo=o/R; id=hash(floor(k*.5)+fl*3.3+n); } } } }
  if(best<-9e2) discard; vec4 a=texture(uPaint,bo*.2+id*7.); float lt=clamp(.5+.58*bo.y+.12*bo.x+(a.r-.5)*.3,0.,1.), p1=1.-.2*inv(0.,.62,lt); p1*=mix(1.,texture(uInk,s*2.1+id).g,inv(.04,.42,lt)*.75); oPaint=vec4(1.,1.,1.,0.); oPen=vec4(p1,(20.+floor(id*220.))/255.,.8,1.); }`
/* 风筝拖着的一幅字：一块布，两根轴，两条线牵到风筝上。uK：展开了多少、歪多少、左右晃多少；uC：风筝在屏幕上哪里 */
const FS_SCROLL = C_COM + `uniform sampler2D uMask; uniform vec4 uBox, uK; uniform vec3 uKey; uniform float uThick; float seg(vec2 p, vec2 a, vec2 b){ vec2 q=p-a, d=b-a; return length(q-d*clamp(dot(q,d)/max(dot(d,d),1.),0.,1.)); }
void main(){ float U=uThick; vec2 c=uBox.xy+uBox.zw*.5+vec2(uK.z*U*10.,0.), g=gl_FragCoord.xy; float ca=cos(uK.y), sa=sin(uK.y); vec2 top=c+vec2(0.,uBox.w*.5+26.*U), q=g-top; q=vec2(ca*q.x+sa*q.y,-sa*q.x+ca*q.y); vec2 hs=vec2(uBox.z*.5+17.*U,uBox.w+52.*U); float H=hs.y*uK.x, wv=sin(q.y/hs.y*7.+uTime*3.4)*3.2*U*clamp(-q.y/(60.*U),0.,1.); q.x+=wv; float y=-q.y;
  float rod=min(max(abs(q.x)-hs.x-9.*U,abs(y)-5.5*U),max(abs(q.x)-hs.x-9.*U,abs(y-H)-6.5*U)), knob=min(length(vec2(abs(q.x)-hs.x-12.*U,y)),length(vec2(abs(q.x)-hs.x-12.*U,y-H)))-8.*U; vec4 n=texture(uPaint,q/uRes.y*vec2(1.1,2.3));
  if(knob<0.){ oPaint=vec4(mix(vec3(.96,.26,.14),vec3(.7,.1,.14),n.r),1.); oPen=vec4(.8,210./255.,1.,1.); return; } if(rod<0.){ oPaint=vec4(mix(vec3(.72,.42,.22),vec3(.46,.24,.16),n.r),1.); oPen=vec4(.7,190./255.,1.,1.); return; }
  if(y>0.&&y<H&&abs(q.x)<hs.x){ float fo=sin(q.x/uRes.y*26.+q.y/uRes.y*5.+uTime*2.6)*.5+sin(q.x/uRes.y*61.-uTime*3.7)*.2, bd=min(hs.x-abs(q.x),min(y,hs.y-y))/U; vec3 C=mix(vec3(1.,.985,.93),vec3(.97,.92,.82),smoothstep(.3,.8,n.r)); if(bd<9.) C=mix(vec3(.16,.5,.72),vec3(.1,.34,.58),n.r); else if(bd<11.5) C=vec3(.98,.8,.34); C*=1.+.055*fo; vec2 u=vec2(q.x+uBox.z*.5,uBox.w-(y-26.*U))/uBox.zw; float ink1=0.; if(all(greaterThan(u,vec2(0.)))&&all(lessThan(u,vec2(1.)))){ vec2 jit=(vec2(n.a,n.b)-.5)*vec2(.002,.0015); ink1=smoothstep(.42,.58,texture(uMask,vec2(u.x,1.-u.y)+jit).r); } C=mix(C,uKey*(.86+.28*n.g),ink1); oPaint=vec4(C,1.); oPen=vec4(1.,170./255.,1.,1.); return; }
  vec2 k=uC*uRes, l1=top+vec2(ca,sa)*(-hs.x), l2=top+vec2(ca,sa)*hs.x; if(min(seg(g,l1,k),seg(g,l2,k))<1.1*U){ oPaint=vec4(.2,.16,.24,0.); oPen=vec4(.2,150./255.,.0,1.); return; } discard; }`
/* 画在天上的一张字：贴在底图里，云能挡住它 */
const FS_TEXT = C_COM + `uniform sampler2D uMask; uniform vec4 uBox; uniform float uThick, uShow; uniform vec3 uKey, uKey2; void main(){ vec2 u=(gl_FragCoord.xy-uBox.xy)/uBox.zw; if(any(lessThan(u,vec2(0.)))||any(greaterThan(u,vec2(1.)))) discard; vec4 n=texture(uPaint,gl_FragCoord.xy/uRes.y*2.1+uBoil*.17); vec2 jit=(vec2(n.a,n.r)-.5)*vec2(.004,.003); vec3 k=texture(uMask,vec2(u.x,1.-u.y)+jit*.5).rgb; if(k.r<.5||k.g/k.r>uShow+(n.r-.5)*.03) discard; oPaint=vec4(mix(uKey,uKey2,step(.5,k.b/k.r))*(.85+.3*n.g),clamp(uThick,0.,1.)); oPen=vec4(.22+.2*n.b,4./255.,0.,1.); }`

/* ---------- 碎冰：按真的裂纹把画面切成一片片，每一片印着被冻住的那片海 ---------- */
const FS_SHARD = `in vec2 vU; in float vE, vL; uniform sampler2D uT, uPaint; uniform float uA; out vec4 o; vec3 icy(vec3 c, float n){ float l=dot(c,vec3(.3,.55,.15)); vec3 k=mix(vec3(.16,.4,.78),vec3(.55,.86,.98),smoothstep(.12,.55,l)); k=mix(k,vec3(.95,1.,1.),smoothstep(.5,.86,l+n*.3)); return mix(k,c,.12); } void main(){ vec3 c=icy(texture(uT,vU).rgb,0.); float e=1.-smoothstep(.0,.07,vE); c=mix(c,vec3(.86,.97,1.),.16+.3*max(vL,0.)); c*=1.+.35*vL; c=mix(c,vec3(1.),e*.85); c=mix(c,vec3(.1,.2,.42),(1.-smoothstep(0.,.018,vE))*.8); o=vec4(c,1.)*uA; }`
const VS_SHARD = `layout(location=0) in vec4 aP; layout(location=1) in vec4 aC; uniform float uC, uAsp; out vec2 vU; out float vE, vL; mat3 rot(vec3 a, float t){ float c=cos(t), s=sin(t); vec3 k=a*(1.-c); return mat3(k.x*a.x+c,k.x*a.y+a.z*s,k.x*a.z-a.y*s,k.y*a.x-a.z*s,k.y*a.y+c,k.y*a.z+a.x*s,k.z*a.x+a.y*s,k.z*a.y-a.x*s,k.z*a.z+c); }
void main(){ vec2 p=aP.xy, c=aC.xy; float h1=aC.z, h2=aC.w, t=max(0.,uC-length(c)*.05), e=1.-exp(-t*3.2); vec3 ax=normalize(vec3(h1-.5,h2-.5,.35*(h1+h2-1.)+.05)); mat3 R=rot(ax,t*(2.6+6.*h2)*(h1>.5?1.:-1.)); vec3 l=R*vec3(p-c,0.); vec3 w=vec3(c,0.)+l+vec3(normalize(c+1e-3)*e*(.35+.9*h1),0.); w.z+=e*(.15+1.05*h2); w.y-=1.5*t*t*(.5+h2); float D=1.55, k=D/max(D-w.z,.06); gl_Position=vec4(w.x*k*2./uAsp,w.y*k*2.,0.,1.); vU=vec2(p.x/uAsp+.5,p.y+.5); vE=aP.z; vL=(R*vec3(0.,0.,1.)).y*min(1.,t*6.); }`
const FS_CRACK = `in float vE; uniform float uA; out vec4 o; void main(){ float a=1.-smoothstep(.35,1.,abs(vE)); o=vec4(mix(vec3(.08,.2,.45),vec3(1.),step(-.1,vE)),1.)*a*uA; }`
const VS_CRACK = `layout(location=0) in vec4 aP; uniform float uC, uAsp; out float vE; void main(){ vE=aP.z; gl_Position=vec4(aP.x*2./uAsp,aP.y*2.,0.,1.); if(aP.w>uC) gl_Position=vec4(2.,2.,2.,1.); }`
const ICE = { vao: null }
function cutIce (asp, hit = [0, .06]) { // 把屏幕按裂纹切开：离敲的地方越近，碎得越细
  const R = rng(2027), pts = [], w = asp / 2 + .06, h = .56; for (let i = 0; i < 128; i++) { const a = i * 2.39996 + R() * .5, r = .03 + 1.05 * pow(i / 128, .78); pts.push([hit[0] + cos(a) * r * (.8 + .4 * R()), hit[1] + sin(a) * r * (.8 + .4 * R())]) }
  const tri = [], lines = []; for (const c of pts) { if (abs(c[0]) > w + .25 || abs(c[1]) > h + .25) continue; let P = [[-w, -h], [w, -h], [w, h], [-w, h]]; for (const d of pts) { if (d === c) continue; const m = [(c[0] + d[0]) / 2, (c[1] + d[1]) / 2], n = [d[0] - c[0], d[1] - c[1]], out = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], da = (a[0] - m[0]) * n[0] + (a[1] - m[1]) * n[1], db = (b[0] - m[0]) * n[0] + (b[1] - m[1]) * n[1]; if (da <= 0) out.push(a); if (da * db < 0) { const t = da / (da - db); out.push([mix(a[0], b[0], t), mix(a[1], b[1], t)]) } } P = out; if (P.length < 3) break }
    if (P.length < 3) continue; const g = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]), h1 = R(), h2 = R(), q = [...g, h1, h2]; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; tri.push(...g, 1, 0, ...q, ...a, 0, 0, ...q, ...b, 0, 0, ...q); const d = hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [-(b[1] - a[1]) / d, (b[0] - a[0]) / d], k = .0034, when = hypot((a[0] + b[0]) / 2 - hit[0], (a[1] + b[1]) / 2 - hit[1]); const v = [[a, 1], [a, -1], [b, 1], [b, 1], [a, -1], [b, -1]]; for (const [p, s] of v) lines.push(p[0] + n[0] * k * s, p[1] + n[1] * k * s, s, when) } }
  if (!ICE.vao) { ICE.vao = gl.createVertexArray(); ICE.b = gl.createBuffer(); ICE.lv = gl.createVertexArray(); ICE.lb = gl.createBuffer() } gl.bindVertexArray(ICE.vao); gl.bindBuffer(gl.ARRAY_BUFFER, ICE.b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(tri), gl.STATIC_DRAW); [0, 1].forEach(l => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 32, l * 16) }); gl.bindVertexArray(ICE.lv); gl.bindBuffer(gl.ARRAY_BUFFER, ICE.lb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(lines), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null); ICE.n = tri.length / 8; ICE.ln = lines.length / 4; ICE.asp = asp
}
function snap () { // 留下这一刻的画面，印到碎冰上
  if (!ICE.t || ICE.w !== W || ICE.h !== H) { if (ICE.t) gl.deleteTexture(ICE.t); ICE.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, ICE.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, H); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); ICE.w = W; ICE.h = H }
  gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, ICE.t); gl.bindFramebuffer(gl.FRAMEBUFFER, G.g); gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, null)
}
function cracks (c) { if (!ICE.vao || abs(ICE.asp - W / H) > .01) cutIce(W / H); const Q = P.crack; gl.useProgram(Q.p); gl.uniform1f(Q.u.uC, c); gl.uniform1f(Q.u.uAsp, ICE.asp); gl.uniform1f(Q.u.uA, .92); gl.bindVertexArray(ICE.lv); gl.drawArrays(gl.TRIANGLES, 0, ICE.ln) }
function shards (c) { if (!ICE.vao || abs(ICE.asp - W / H) > .01) cutIce(W / H); const Q = P.shard; gl.useProgram(Q.p); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, ICE.t); gl.uniform1i(Q.u.uT, 6); gl.uniform1i(Q.u.uPaint, 1); gl.uniform1f(Q.u.uC, c); gl.uniform1f(Q.u.uAsp, ICE.asp); gl.uniform1f(Q.u.uA, 1 - ss(.9, 1.25, c)); gl.bindVertexArray(ICE.vao); gl.drawArrays(gl.TRIANGLES, 0, ICE.n) }

/* ==================== 舞台：把一站画出来 ==================== */
const P = {}, GX = 72, GY = 96, SMS = 1536
let G = null, inkT, paintT, dropsT, decalT, quality = 1, lineBuf, lineVao, quadVao, seaVao, CW = 390, CH = 844
function target () { // 两张底图加深度，再加一张合成好的
  if (G) { gl.deleteFramebuffer(G.f); gl.deleteFramebuffer(G.g); [G.a, G.b, G.c].forEach(t => gl.deleteTexture(t)); gl.deleteRenderbuffer(G.d) }
  const tex = lin => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, H); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, lin ? gl.LINEAR : gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t }
  G = { f: gl.createFramebuffer(), g: gl.createFramebuffer(), a: tex(true), b: tex(false), c: tex(true), d: gl.createRenderbuffer() }; gl.bindRenderbuffer(gl.RENDERBUFFER, G.d); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH24_STENCIL8, W, H)
  gl.bindFramebuffer(gl.FRAMEBUFFER, G.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, G.a, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, G.b, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_STENCIL_ATTACHMENT, gl.RENDERBUFFER, G.d); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1])
  gl.bindFramebuffer(gl.FRAMEBUFFER, G.g); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, G.c, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null)
}
function resize () { CW = innerWidth || 390; CH = innerHeight || 844; PX = min(2, max(1, window.devicePixelRatio || 1)) * quality; const w = max(2, Math.round(CW * PX)), h = max(2, Math.round(CH * PX)); if (w === W && h === H && G) return; W = cv.width = w; H = cv.height = h; target() }
function tools () { // 着色器、纹理、公用的小片
  const top = VS_FULL.replace('.99999', '0.'), defs = { hard: [VS_BODY, surface(true)], soft: [VS_BODY, surface(false)], shade: [VS_BODY, FS_DEPTH], mask: [VS_BODY, 'void main(){}'], far: [VS_FULL.replace('.99999', '1.'), 'void main(){}'], wire: [VS_WIRE, FS_WIRE], sky: [VS_FULL, FS_SKY], sea: [VS_SEA, FS_SEA], comp: [VS_FULL, FS_COMP], post: [VS_FULL, FS_POST], dab: [VS_DAB, FS_DAB], star: [VS_Q, FS_STAR], ring: [VS_Q, FS_RING], line: [VS_LINE, FS_LINE], glare: [top, FS_GLARE], wipe: [top, FS_WIPE], text: [VS_FULL, FS_TEXT], scroll: [top, FS_SCROLL], shard: [VS_SHARD, FS_SHARD], crack: [VS_CRACK, FS_CRACK] }
  for (const k in defs) P[k] = program(...defs[k])
  inkT = texture(inkTiles(), true, TS); paintT = texture(paintTiles(), true, TS); dropsT = texture(dropTiles(), true, TS); decalT = texture(new Uint8Array(4), false, 1)
  lineVao = gl.createVertexArray(); gl.bindVertexArray(lineVao); lineBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf); gl.bufferData(gl.ARRAY_BUFFER, 4096 * 4, gl.DYNAMIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0)
  quadVao = gl.createVertexArray(); corners(quadVao)
  { const p = [], q = []; for (let j = 0; j <= GY; j++) for (let i = 0; i <= GX; i++) { p.push(i / GX, j / GY); if (i < GX && j < GY) { const a = j * (GX + 1) + i, b = a + GX + 1; q.push(a, b, a + 1, a + 1, b, b + 1) } } seaVao = gl.createVertexArray(); gl.bindVertexArray(seaVao); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(p), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(q), gl.STATIC_DRAW) }
  gl.bindVertexArray(null)
}
const arm = () => { for (const k in P) ready(P[k]) } // 着色器在后台编译，等场景搭好了再来收
function load (p) { // 把后台搭好的一件东西送进显卡
  const buf = (type, data) => { const b = gl.createBuffer(); gl.bindBuffer(type, b); gl.bufferData(type, data, gl.STATIC_DRAW); return b }, own = [], M = { hard: p.hard, soft: p.soft, inst: p.inst, wires: p.wires, verts: p.verts, own, big: p.ib.BYTES_PER_ELEMENT === 4 }
  M.vao = gl.createVertexArray(); gl.bindVertexArray(M.vao); own.push(buf(gl.ARRAY_BUFFER, p.vb)); [[0, 3, gl.FLOAT, 0], [1, 3, gl.FLOAT, 12], [2, 2, gl.FLOAT, 24], [3, 4, gl.UNSIGNED_BYTE, 32], [4, 4, gl.UNSIGNED_BYTE, 36], [5, 4, gl.UNSIGNED_BYTE, 40]].forEach(([l, s, t, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, t, false, 44, o) })
  own.push(buf(gl.ARRAY_BUFFER, p.iv)); [8, 9, 10].forEach((l, j) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 48, j * 16); gl.vertexAttribDivisor(l, 1) }); own.push(buf(gl.ELEMENT_ARRAY_BUFFER, p.ib))
  if (p.wires) { M.wv = gl.createVertexArray(); gl.bindVertexArray(M.wv); own.push(buf(gl.ARRAY_BUFFER, p.wv)); [[0, 3, 0], [1, 3, 12], [2, 4, 24]].forEach(([l, s, o]) => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 40, o); gl.vertexAttribDivisor(l, 1) }); corners(M.wv) }
  gl.bindVertexArray(null); return M
}
function free (S) { for (const M of S.meshes || []) { M.own.forEach(b => gl.deleteBuffer(b)); gl.deleteVertexArray(M.vao); if (M.wv) gl.deleteVertexArray(M.wv) } if (S.sm) { shades.push(S.sm); S.sm = null } S.meshes = null; S.ready = false }
const part = (M, hard) => { const n = hard ? M.hard : M.soft; if (n) gl.drawElementsInstanced(gl.TRIANGLES, n, M.big ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, hard ? 0 : M.hard * (M.big ? 4 : 2), M.inst) }, shades = []
/* 镜头：eye 在哪、at 看哪、fov 竖着张多大、roll 歪多少 */
function lensOf (eye, at, fov, roll = 0, near = .25, far = 4000) {
  const f = V.norm(V.sub(at, eye)), wide = CW / CH, ty = tan(fov * PI / 360), tx = ty * wide, r0 = V.norm([-f[2], 0, f[0]]), u0 = V.cross(r0, f), cr = cos(roll), sr = sin(roll), r = V.add(V.mul(r0, cr), V.mul(u0, sr)), u = V.add(V.mul(u0, cr), V.mul(r0, -sr)), a = -(far + near) / (far - near), b = -2 * far * near / (far - near), vp = new Float32Array(16)
  for (let i = 0; i < 3; i++) { vp[i * 4] = r[i] / tx; vp[i * 4 + 1] = u[i] / ty; vp[i * 4 + 2] = -f[i] * a; vp[i * 4 + 3] = f[i] } vp[12] = -V.dot(r, eye) / tx; vp[13] = -V.dot(u, eye) / ty; vp[14] = V.dot(f, eye) * a + b; vp[15] = -V.dot(f, eye)
  const pitch = Math.asin(f[1]); return { eye, f, r, u, vp, tan: [tx, ty], cam: new Float32Array([...r, ...u, ...V.mul(f, -1)]), hz: clamp(-tan(pitch) / ty + .02 + abs(roll) * tx / ty * 1.5, -3, 1.6), at (q) { const x = vp[0] * q[0] + vp[4] * q[1] + vp[8] * q[2] + vp[12], y = vp[1] * q[0] + vp[5] * q[1] + vp[9] * q[2] + vp[13], w = vp[3] * q[0] + vp[7] * q[1] + vp[11] * q[2] + vp[15]; return [(x / w * .5 + .5) * W, (y / w * .5 + .5) * H, w] } }
}
/* 阳光投影：场景不动，开场前算一次就够 */
function bakeShade (S) {
  const { c, r, h } = S.shadow, L = S.sunDir, x = V.norm(V.cross([0, 1, 0], L)), y = V.cross(L, x), m = new Float32Array(16); for (let i = 0; i < 3; i++) { m[i * 4] = x[i] / r; m[i * 4 + 1] = y[i] / h; m[i * 4 + 2] = -L[i] / S.shadow.d; m[i * 4 + 3] = 0 } m[12] = -V.dot(x, c) / r; m[13] = -V.dot(y, c) / h; m[14] = V.dot(L, c) / S.shadow.d; m[15] = 1; S.light = m
  let t = shades.pop(); if (!t) { t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, SMS, SMS) } gl.bindTexture(gl.TEXTURE_2D, t); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE)
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); gl.viewport(0, 0, SMS, SMS); gl.enable(gl.DEPTH_TEST); gl.depthMask(true); gl.clearDepth(1); gl.clear(gl.DEPTH_BUFFER_BIT); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3)
  const Q = P.shade; gl.useProgram(Q.p); gl.uniformMatrix4fv(Q.u.uVP, false, m); gl.uniform1f(Q.u.uTime, 0); gl.uniform1fv(Q.u.uAge, [-1, -1, -1, -1]); gl.uniform1fv(Q.u.uOff, [0, 0, 0, 0]); gl.uniformMatrix4fv(Q.u.uPose, false, STAY); gl.uniform4fv(Q.u.uCore, NONE); gl.uniform4f(Q.u.uBend, 0, 0, 0, 0); for (const M of S.meshes) if (!M.noShade) { gl.bindVertexArray(M.vao); part(M, true); part(M, false) } gl.disable(gl.POLYGON_OFFSET_FILL); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(f); S.sm = t
}
/* 画一站进底图。q：这一刻的状态 */
const none8 = [0, 0, 0, 0, 0, 0, 0, 0], none6 = [0, 0, 0, 0, 0, 0]
let sky_ = null; function skyClouds () { const M = new Mesh(); cloudShapes(M, [[-.26, .5, .13, 6], [.24, .62, .14, 11], [.02, .88, .15, 35], [.43, .36, .09, 17], [-.56, .33, .11, 27], [.66, .56, .13, 41], [-.92, .52, .14, 44], [.98, .4, .12, 52], [-1.35, .4, .13, 57], [1.4, .5, .14, 61], [-.62, .82, .13, 66], [.6, .95, .13, 71]], { group: 5, ...pal('#fff8ee', '#ffb9b0') }, 1450); return load(M.pack()) }
const UNLIT = new Float32Array([0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 9, 9, 9, 1]), ORG0 = [0, 0, 0]
function world (S, L, q) {
  const boil = floor(q.wall * 7) % 16, com = Q => { gl.useProgram(Q.p); const u = Q.u; gl.uniform1i(u.uInk, 0); gl.uniform1i(u.uPaint, 1); gl.uniform1f(u.uTime, q.wet); gl.uniform1f(u.uBoil, boil); gl.uniform3fv(u.uEye, L.eye); gl.uniform4fv(u.uHit, q.hit); gl.uniform4fv(u.uSplat, q.splat); gl.uniform1i(u.uNS, q.ns); gl.uniform1fv(u.uSoft, q.soft); gl.uniform1i(u.uDrops, 8); gl.uniform3fv(u.uInkC, q.ink || ONES); gl.uniform1fv(u.uWet, q.wetK || NONE4); gl.uniform3fv(u.uSpC, q.spc || ONES36); gl.uniform1fv(u.uSpW, q.spw || ZERO12); gl.uniform1fv(u.uStr, q.str); gl.uniform1fv(u.uAge, q.age); gl.uniform1fv(u.uOff, q.off); gl.uniform4fv(u.uDraw, q.draw); gl.uniform2fv(u.uFar, S.far); gl.uniform4f(u.uHaze, ...S.haze); gl.uniformMatrix4fv(u.uVP, false, L.vp); gl.uniform2f(u.uRes, W, H); gl.uniform2fv(u.uFov, L.tan); gl.uniformMatrix3fv(u.uCam, false, L.cam); gl.uniform4fv(u.uDisc, q.disc); return u }
  let u; for (const M of S.meshes) M.now = M.act ? M.act(q) : null
  if (S.sky && !S.indoors) { if (!sky_) sky_ = skyClouds(); const a = q.all, R = 2900 * sin(min(a[3] * .95, 3.1) / 2); sky_.now = { pose: new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, L.eye[0], L.eye[1], L.eye[2], 1]), core: [L.eye[0] + a[0] * 1450, L.eye[1] + a[1] * 1450, L.eye[2] + a[2] * 1450, max(0, R)], str: q.str[3], far: 1 } }
  const all_ = S.sky && !S.indoors ? S.meshes.concat(sky_) : S.meshes
  for (const hard of [true, false]) { u = com(hard ? P.hard : P.soft); gl.uniform3fv(u.uSun, S.sunDir); gl.uniform3fv(u.uKey, S.key); gl.uniform3fv(u.uShade, S.shade); gl.uniform3fv(u.uGlow, S.glow); gl.uniform3fv(u.uPool, S.pool.flat()); gl.uniform1f(u.uClock, S.clock ? S.clock(q) : 0); gl.uniform4fv(u.uPud, q.pud || ZERO12); gl.uniform3fv(u.uPudC, q.pudc || ONES27); gl.uniform1fv(u.uPudK, q.pudk || [0, 0, 0]); gl.uniform1i(u.uDecal, 9); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, S.sm); gl.uniform1i(u.uSM, 5); gl.uniformMatrix4fv(u.uLight, false, S.light); gl.uniform3fv(u.uOrg, ORG0)
    for (const M of all_) { const m = M.now, Z = m && m.lit; if (!(hard ? M.hard : M.soft) || (m && (m.gone || m.mask))) continue; if (Z) { gl.uniform3fv(u.uSun, Z.sunDir); gl.uniform3fv(u.uKey, Z.key); gl.uniform3fv(u.uShade, Z.shade); gl.uniform3fv(u.uGlow, Z.glow); gl.uniformMatrix4fv(u.uLight, false, UNLIT); gl.uniform3fv(u.uOrg, m.org) } if (m && m.far) gl.uniform4f(u.uHaze, 1, 1, 1, 0); gl.uniformMatrix4fv(u.uPose, false, m && m.pose || STAY); gl.uniform4fv(u.uCore, m && m.core || NONE); gl.uniform2f(u.uHeat, m && m.heat || 0, m && m.str !== undefined ? m.str : -1); gl.uniform4fv(u.uHot, m && (m.hot || m.core) || NONE); gl.uniform1f(u.uPop, m && m.pop || 0); gl.uniform4fv(u.uBend, m && m.bend || NONE4); gl.uniform2f(u.uBurn, m && m.burn !== undefined ? m.burn : 0, m && m.burn !== undefined ? 1 : 0); gl.bindVertexArray(M.vao); part(M, hard); if (Z) { gl.uniform3fv(u.uSun, S.sunDir); gl.uniform3fv(u.uKey, S.key); gl.uniform3fv(u.uShade, S.shade); gl.uniform3fv(u.uGlow, S.glow); gl.uniformMatrix4fv(u.uLight, false, S.light); gl.uniform3fv(u.uOrg, ORG0) } if (m && m.far) gl.uniform4f(u.uHaze, ...S.haze) } }
  u = com(P.wire); gl.uniform1f(u.uPx, PX); for (const M of S.meshes) if (M.wires && !(M.now && (M.now.gone || M.now.mask))) { gl.uniformMatrix4fv(u.uPose, false, M.now && M.now.pose || STAY); gl.bindVertexArray(M.wv); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, M.wires) }
  if (S.sea) { u = com(P.sea); gl.uniform1f(u.uHz, L.hz); gl.uniform1f(u.uLevel, S.level || 0); gl.uniform4fv(u.uAmp, S.amp); gl.uniform4fv(u.uWave, q.wave); gl.uniform1f(u.uSwell, max(S.amp[0], S.amp[1])); { const Z = q.wave_ && q.pal.sea ? q.pal : S; gl.uniform3fv(u.uSea, Z.sea.flat()); gl.uniform3fv(u.uGold, Z.gold.flat()) } gl.uniform4fv(u.uSeaR, q.seaR); gl.uniform1f(u.uFlow, q.wet * (S.flow === undefined ? .5 : S.flow)); gl.uniform2fv(u.uSide, S.side || [1, 0]); gl.uniform1f(u.uGlit, q.glit); gl.uniform1f(u.uGlass, S.glass || 0); gl.uniform1f(u.uWake, S.wake || 0); gl.uniform4fv(u.uMir, S.mirror ? S.mirror(q).flat() : none8); gl.uniform3fv(u.uMirC, S.mirrorC || none6); gl.bindVertexArray(seaVao); gl.drawElements(gl.TRIANGLES, GX * GY * 6, gl.UNSIGNED_SHORT, 0) }
  u = com(P.sky); const Y = q.pal || S; gl.uniform3fv(u.uSky, Y.sky.flat()); gl.uniform4fv(u.uAll, q.all); gl.uniform2fv(u.uPen, q.pen); gl.uniform1f(u.uSpread, Y.spread || 1.12); gl.uniform4fv(u.uFocus, q.focus); gl.uniform2fv(u.uHalo, q.halo || [0, 0]); gl.bindVertexArray(quadVao); gl.drawArrays(gl.TRIANGLES, 0, 3)
}
function beyond (S, L, q, N, L2, q2) { // S 里开了洞的地方（act 返回 { mask: 1 } 的那件东西自己不画，只开洞），画上下一站 N
  const open_ = S.meshes.filter(M => M.now && M.now.mask && !M.now.gone); if (!open_.length) return; gl.enable(gl.STENCIL_TEST); gl.stencilMask(255); gl.stencilFunc(gl.ALWAYS, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.REPLACE); gl.colorMask(false, false, false, false); gl.depthMask(false); gl.enable(gl.DEPTH_TEST)
  let u = P.mask.u; gl.useProgram(P.mask.p); gl.uniformMatrix4fv(u.uVP, false, L.vp); gl.uniform1f(u.uTime, q.wet); gl.uniform1fv(u.uAge, q.age); gl.uniform1fv(u.uOff, q.off); gl.uniform4fv(u.uCore, NONE); for (const M of open_) { gl.uniformMatrix4fv(u.uPose, false, M.now.pose || STAY); gl.uniform4fv(u.uBend, M.now.bend || NONE4); gl.bindVertexArray(M.vao); part(M, true); part(M, false) }
  gl.stencilFunc(gl.EQUAL, 1, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.KEEP); gl.depthMask(true); gl.depthFunc(gl.ALWAYS); gl.useProgram(P.far.p); gl.bindVertexArray(quadVao); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.depthFunc(gl.LEQUAL); gl.colorMask(true, true, true, true); world(N, L2, q2); gl.disable(gl.STENCIL_TEST)
}
function veil (S, L, q) { // 盖在最前面的：天上的字、云、换景
  let u; const com = Q => { gl.useProgram(Q.p); const u = Q.u; gl.uniform1i(u.uInk, 0); gl.uniform1i(u.uPaint, 1); gl.uniform1i(u.uDrops, 8); gl.uniform1f(u.uTime, q.wet); gl.uniform1f(u.uBoil, floor(q.wall * 7) % 16); gl.uniform2f(u.uRes, W, H); return u }; gl.bindVertexArray(quadVao); gl.disable(gl.DEPTH_TEST)
  if (q.text) { u = com(P.text); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, q.text.t); gl.uniform1i(u.uMask, 7); gl.uniform4fv(u.uBox, q.text.box); gl.uniform1f(u.uThick, q.text.a); gl.uniform1f(u.uShow, q.text.show === undefined ? 2 : q.text.show); gl.uniform3fv(u.uKey, q.text.c); gl.uniform3fv(u.uKey2, q.text.c2 || q.text.c); gl.drawArrays(gl.TRIANGLES, 0, 3) }
  if (q.scroll) { const k = q.scroll; u = com(P.scroll); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, k.t); gl.uniform1i(u.uMask, 7); gl.uniform4fv(u.uBox, k.box); gl.uniform4fv(u.uK, k.k); gl.uniform1f(u.uThick, PX); gl.uniform3fv(u.uKey, k.c); gl.uniform2fv(u.uC, k.at); gl.drawArrays(gl.TRIANGLES, 0, 3) }
  if (q.wipe) { u = com(P.wipe); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, q.wipe.t); gl.uniform1i(u.uMask, 7); gl.uniform1f(u.uThick, q.wipe.thick); gl.uniform3fv(u.uSea, q.wipe.sea.flat()); gl.uniform2f(u.uC, .5, .5); gl.drawArrays(gl.TRIANGLES, 0, 3) }
  for (const c of q.covers) { u = com(P[c.kind]); gl.uniform1f(u.uT, c.t); gl.uniform1i(u.uStyle, c.style || 0); gl.uniform3fv(u.uSea, (c.sea || S.sea || WHITE5).flat()); gl.uniform2fv(u.uC, c.at || [.5, .47]); gl.drawArrays(gl.TRIANGLES, 0, 3) } gl.enable(gl.DEPTH_TEST)
}
const WHITE5 = ['#ffffff', '#ffffff', '#f4f0e8', '#e8e4ee', '#ffffff'].map(rgb)
const NONE4 = [0, 0, 0, 0], ONES = new Array(12).fill(1), ONES36 = new Array(36).fill(1), ONES27 = new Array(27).fill(1), ZERO12 = new Array(12).fill(0)
function begin () { gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, inkT); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, paintT); gl.activeTexture(gl.TEXTURE8); gl.bindTexture(gl.TEXTURE_2D, dropsT); gl.activeTexture(gl.TEXTURE9); gl.bindTexture(gl.TEXTURE_2D, decalT); gl.bindFramebuffer(gl.FRAMEBUFFER, G.f); gl.viewport(0, 0, W, H); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.depthMask(true); gl.clearColor(1, 1, 1, 1); gl.disable(gl.STENCIL_TEST); gl.stencilMask(255); gl.clearStencil(0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT) }
function finish_ (q, L, prev) { // 描线合成，再按镜头的快慢糊开
  gl.disable(gl.DEPTH_TEST); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, G.a); gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, G.b); gl.bindFramebuffer(gl.FRAMEBUFFER, G.g); let u = P.comp.u; gl.useProgram(P.comp.p); gl.uniform1i(u.uP, 2); gl.uniform1i(u.uQ, 3); gl.uniform1i(u.uPaint, 1); gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uPx, PX); gl.uniform1f(u.uBoil, floor(q.wall * 7) % 16); gl.uniform1f(u.uLine, 1); gl.bindVertexArray(quadVao); gl.drawArrays(gl.TRIANGLES, 0, 3)
  gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, G.c); u = P.post.u; gl.useProgram(P.post.p); gl.uniform1i(u.uT, 4); gl.uniform1i(u.uPaint, 1); gl.uniform2f(u.uRes, W, H); gl.uniform2fv(u.uFov, L.tan); gl.uniform1f(u.uPx, PX); gl.uniform1f(u.uFlash, q.flash || 0); gl.uniform1f(u.uBlur, prev ? 1 : 0); gl.uniformMatrix3fv(u.uCam, false, L.cam); gl.uniform3fv(u.uEye, L.eye); gl.uniformMatrix4fv(u.uPrev, false, prev ? prev.vp : L.vp); gl.uniform4fv(u.uTint, q.tint || NONE4); gl.uniform4fv(u.uIce, q.ice || NONE4); gl.drawArrays(gl.TRIANGLES, 0, 3)
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
}

/* ==================== 云海里的字 ==================== */
const FONT = '"Tada Hand","PingFang SC","Microsoft YaHei",sans-serif', SKYTEXT = { t: null, key: '', box: NONE4 }
const SEG = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('zh', { granularity: 'word' }) : null
function wrap_ (g, text, room) { // 折行：按一句一句断开，一句太长就在词和词之间断得匀一些，标点不放在行首
  const wide = s => g.measureText(s).width, out = [], push = s => { s = s.trim(); if (s) out.push(s) }, parts = []
  for (const c of text.match(/[^，。！？；、,.!?;…~～\n]*[，。！？；、,.!?;…~～”’」』）)\n]*/g).filter(Boolean)) {
    const w = wide(c); if (w <= room) { parts.push(c); continue }
    const words = []; for (const q of SEG ? [...SEG.segment(c)].map(q => q.segment) : [...c]) { if (words.length && /^[，。！？；、,.!?;…~～”’」』）)\s]+$/.test(q)) words[words.length - 1] += q; else if (wide(q) > room) words.push(...q); else words.push(q) }
    const goal = w / Math.ceil(w / room); let line = ''; for (const q of words) { if (line && (wide(line + q) > room || (wide(line) + wide(q) * .5 > goal * 1.02))) { const m = /^(.+)([和与跟把被给在向从对让为])$/.exec(line); if (m && wide(m[2] + q) <= room) { parts.push(m[1]); line = m[2] + q } else { parts.push(line); line = q } } else line += q } if (line) parts.push(line)
  }
  let line = ''; for (const c of parts) { const end = /[。！？!?…\n]\s*$/.test(line); if (line && wide(line + c) <= room * (end ? .72 : 1)) line += c; else { push(line); line = c } } push(line); return out
}
function skyLetter () { // 送礼人的话写在风筝拖着的那幅布上，尽量大
  const key = [W, H, message].join(); if (SKYTEXT.key === key) return; SKYTEXT.key = key; const c = document.createElement('canvas'), g = c.getContext('2d'), k = clamp(1180 / W, .5, 2.6), w = Math.round(min(W * .8, PX * 540) * k), max_ = H * .36 * k; let size = min(w / 5.6, PX * 56 * k), rows = []; for (; size > 12; size *= .94) { g.font = `400 ${size}px ${FONT}`; rows = wrap_(g, message, w * .98); if ((rows.length + 2.1) * size * 1.42 < max_ + size * 2.4 && rows.every(r => g.measureText(r).width <= w * 1.06)) break }
  const lh = size * 1.42, hd = size * .78, h = Math.round(lh * (rows.length + .4) + hd * 3.5); c.width = w; c.height = h; g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.font = `400 ${hd}px ${FONT}`; g.fillText(toName + '：', size * .1, hd * .9); g.font = `400 ${size}px ${FONT}`; const wide = Math.max(...rows.map(r => g.measureText(r).width)); rows.forEach((r, i) => g.fillText(r, (w - wide) / 2, hd * 1.9 + lh * (i + .5))); g.font = `400 ${hd}px ${FONT}`; g.textAlign = 'right'; g.fillText('— ' + fromName, w - size * .1, h - hd * .85)
  if (SKYTEXT.t) gl.deleteTexture(SKYTEXT.t); gl.activeTexture(gl.TEXTURE7); SKYTEXT.t = texture(c, false); gl.activeTexture(gl.TEXTURE0); const bw = w / k, bh = h / k; SKYTEXT.box = [(W - bw) / 2, H * .455 - bh / 2, bw, bh]
}
const MIST = { w: 72, h: 156, a: null, t: null, thick: 1, done: 0, at: null, fresh: true }
function mist (x, y) { // 手指拂过的地方，云散开。x y 是屏幕上的零到一
  const m = MIST, asp = CW / CH, r = .115; for (let j = max(0, floor((y - r) * m.h)); j < min(m.h, (y + r) * m.h); j++) for (let i = max(0, floor((x - r / asp) * m.w)); i < min(m.w, (x + r / asp) * m.w); i++) { const d = hypot((i / m.w - x) * asp, j / m.h - y) / r; if (d < 1) m.a[j * m.w + i] = min(1, m.a[j * m.w + i] + (1 - d * d) * .55) } m.fresh = true
}
if (typeof FUJI !== 'undefined') Object.assign(FUJI, {
  reset () { MIST.a = new Float32Array(MIST.w * MIST.h); MIST.thick = 0; MIST.done = 0; MIST.fresh = true; MIST.at = null },
  live (t, dt) { const m = MIST; if (!m.a) this.reset(); if (t > 10.4) return; let s = 0; for (let i = 0; i < m.a.length; i += 7) s += m.a[i]; s /= m.a.length / 7; if (s > .34) m.done = 1; if (t > .7 && t < 4.3 && !m.done) m.thick = min(1, m.thick + dt * .9); else if (t > 2 && (m.done || t > 4.3)) m.thick = max(0, m.thick - dt * (m.done ? .75 : .5)) },
  pose_ (t) { this.reset(); MIST.thick = t < 4.3 ? ss(.7, 1.8, t) : 1 - ss(4.3, 6.3, t); if (t > 2.6) for (let i = 0; i < 14; i++) mist(.2 + .045 * i, .5 + .06 * sin(i)) },
  page (t, L) { const m = MIST; if (!m.a) this.reset(); skyLetter(); gl.activeTexture(gl.TEXTURE7); if (!m.t) { m.t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, m.t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, m.w, m.h); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); m.fresh = true } if (m.fresh) { gl.bindTexture(gl.TEXTURE_2D, m.t); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, m.w, m.h, gl.RED, gl.UNSIGNED_BYTE, Uint8Array.from(m.a, v => v * 255)); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); m.fresh = false }
    const open = ss(.95, 1.75, t) * (1 - ss(8.45, 9.05, t)), k = L.at(kiteAt(t, L)); return { scroll: open > .01 && t < 9.1 ? { t: SKYTEXT.t, box: SKYTEXT.box, k: [open, .022 * sin(now * 1.25) + .012 * sin(now * 2.1), 1.1 * sin(now * .9), 0], at: [k[0] / W, k[1] / H - .035], c: [.86, .24, .08] } : null, wipe: m.thick > .01 && t < 9.4 ? { t: m.t, thick: m.thick, sea: WHITE5 } : null } },
  down (e, t) { if (t > .3 && t < 9.8) { MIST.at = [e.clientX / CW, 1 - e.clientY / CH]; mist(...MIST.at); whoosh(.5); return true } }, move (e, t) { if (!MIST.at || t > 9.8) return; const p = [e.clientX / CW, 1 - e.clientY / CH], q = MIST.at, n = max(1, Math.ceil(hypot(p[0] - q[0], p[1] - q[1]) / .03)); for (let i = 1; i <= n; i++) mist(mix(q[0], p[0], i / n), mix(q[1], p[1], i / n)); whoosh(min(1, hypot(p[0] - q[0], p[1] - q[1]) * 9)); MIST.at = p }, lift_ () { MIST.at = null },
  say: t => t > 1.5 && t < 5.4 && !MIST.done && MIST.thick > .4 ? '用手指把云拨开' : ''
})

/* ==================== 最后那扇窗 ==================== */
const HOMETEXT = { t: null, key: '', box: NONE4 }
function homeWords () { // 天空里的字：收礼人的名字、新年快乐、那句话、落款。r 是笔画，g 是第几个写出来，b 是用哪种颜色
  const T = HOMETEXT, boxed = document.documentElement.classList.contains('framed'), key = [W, H, boxed, SILL.cover, homeTitle, homeTo, homeMessage, homeFrom].join(); if (T.key === key) return T; T.key = key; const L = lensOf(SEAT, V.add(SEAT, [0, sin(6 * PI / 180), -cos(6 * PI / 180)]), 2 * atan(tan(PI / 6) * mix(1, HOME.wide, clamp((CW / CH - .6) / 1))) * 180 / PI), px = H / CH, y0 = SILL.cover ? 122 : boxed ? (CH < 521 ? 46 : CW > 899 ? 34 : 98) : max(16, CH * .03), y1 = CH - L.at([0, 19.4, -90])[1] / px - 8, side = L.at([.46, 2.6, .06])[0] / px - CW / 2, wide = min(side * 2, CW * .86, 620), least = CH < 521 ? 11 : 13, room = max(CH < 521 ? 90 : 120, y1 - y0), c = document.createElement('canvas'), g = c.getContext('2d'), k = clamp(2.2 * px, 1, 4)
  let q = 1, A, rows; const pen = s => { g.font = `400 ${s}px ${FONT}` }; for (; q > .3; q *= .95) { A = { big: 72 * q, name: 42 * q, say: max(least, 25 * q), sign: max(least, 23 * q) }; pen(A.big); let n = g.measureText(homeTitle).width; if (n > wide) A.big *= wide / n; pen(A.name); n = g.measureText(homeTo).width; if (n > wide) A.name *= wide / n; pen(A.say); rows = wrap_(g, homeMessage, wide * .92); A.h = A.big * 1.2 + A.name * 1.24 + A.say * .32 + rows.length * A.say * 1.42 + A.sign * 1.45; if (A.h <= room) break }
  c.width = Math.round(wide * k); c.height = Math.round(A.h * k); g.scale(k, k); g.fillStyle = '#000'; g.fillRect(0, 0, wide, A.h); g.textBaseline = 'middle'; g.globalCompositeOperation = 'source-over'; let y = 0; const put = (t, s, x, from, to, b, right) => { pen(s); const w = g.measureText(t).width, X = right ? wide - w - 2 : x === null ? (wide - w) / 2 : x, G = g.createLinearGradient(X, 0, X + w, 0), v = f => `rgb(255,${Math.round(f * 255)},${b})`; G.addColorStop(0, v(from)); G.addColorStop(1, v(to)); g.fillStyle = G; g.fillText(t, X, y) }
  y = A.big * .6; put(homeTitle, A.big, null, .02, .28, 0); y = A.big * 1.2 + A.name * .6; put(homeTo, A.name, null, .3, .44, 0); y = A.big * 1.2 + A.name * 1.24 + A.say * (.32 + .7); pen(A.say); const mw = Math.max(...rows.map(r => g.measureText(r).width)); rows.forEach((r, i) => { put(r, A.say, (wide - mw) / 2, .46 + .4 * i / rows.length, .46 + .4 * (i + 1) / rows.length, 255); y += A.say * 1.42 }); y = A.h - A.sign * .7; put('— ' + homeFrom, A.sign, null, .9, .98, 255, true)
  if (T.t) gl.deleteTexture(T.t); gl.activeTexture(gl.TEXTURE7); T.t = texture(c, false); gl.activeTexture(gl.TEXTURE0); const top = y0 + max(0, room - A.h) * .45; T.box = [(CW - wide) / 2 * px, (CH - top - A.h) * px, wide * px, A.h * px]; return T
}
if (typeof HOME !== 'undefined') Object.assign(HOME, {
  reset () { $('hint').classList.remove('tag'); Object.assign(SILL, { o: 0, to: 0, v: 0, grab: null, open: null, idle: 0, pat: {}, name: '', nameT: -9 }) },
  live (t, dt) { const s = SILL; if (t > 1.9) bed(); s.idle += dt; if (!s.grab && s.open === null && s.idle > 11) s.to = min(1, s.to + dt * .5); const a = (s.to - s.o) * (s.open === null ? 60 : 26) - s.v * (s.open === null ? 15 : 8.4); s.v += a * dt; s.o = clamp(s.o + s.v * dt, 0, 1.04); if (s.open === null && s.o > .62) { s.open = t; s.to = 1; s.grab = null; splashy(1); flash = .22 } if (s.open !== null && t > s.open + 5.4) if (!document.body.classList.contains('end')) { document.body.classList.add('end'); score() } },
  down (e, t) { const s = SILL; if (t < .35) return false; if (t < .9) return true; s.idle = 0; if (s.open === null) { s.grab = { x: e.clientX, o: s.to, far: 0 }; return true } if (t < s.open + 2) return true; const px = W / CW, x = e.clientX * px, y = H - e.clientY * px, L = last.L; let best = null; TOYS.forEach((T, i) => { const c = toyAt(i), p = L.at([c[0], c[1] + 2.6, c[2]]), d = hypot(p[0] - x, p[1] - y); if (d < 44 * px && (!best || d < best.d)) best = { d, i, n: T[0], p: [c[0], c[1] + 2.6, c[2]], c: T[6] } }); [-13, 4.4, 13].forEach((X, i) => { const p = L.at([X, 12, -90]), d = hypot((p[0] - x) * 1.3, (p[1] - y) * .7); if (d < 46 * px && (!best || d < best.d)) best = { d, i: 'n' + i, n: '', p: [X, 12, -88], c: STRIPES[i * 4 + 1] } }); if (!best) return false; s.pat[best.i] = t; if (best.n) { s.name = best.n; s.nameT = t; const q = L.at([best.p[0], best.p[1] + 1.5, best.p[2]]), h = $('hint'); h.classList.add('tag'); h.style.setProperty('--x', clamp(q[0] / px, 58, CW - 58) + 'px'); h.style.setProperty('--y', CH - q[1] / px + 'px') } burst(best.p, 7, 150, 40, [best.c, '#ffffff', '#ffd84a'], now, [0, .3, .2], hypot(...V.sub(L.eye, best.p)), 1.2); splashy(1); return true },
  move (e) { const g = SILL.grab; if (!g) return; const d = abs(e.clientX - g.x); g.far = max(g.far, d); SILL.idle = 0; SILL.to = clamp(g.o + d / (min(CW, 560) * .5), 0, 1) },
  lift_ () { const s = SILL, g = s.grab; if (!g) return; s.grab = null; if (s.open !== null) return; if (g.far < 10) { s.to = min(1, g.o + .24); s.v += 1.2 } else if (s.to > .3) s.to = 1 },
  say: t => { const s = SILL; return s.open === null ? t > 2.4 && s.o < .5 ? '往两边划，拉开窗帘' : '' : t - s.nameT < 1.7 ? s.name : '' },
  pose_ (t) { this.reset(); if (t > 3) SILL.o = SILL.to = .4; if (t > 4) { SILL.open = 4; SILL.o = 1 } }
})
function score () { // 窗台上报个数：一共点出了几个 Perfect
  const e = $('score'), n = bestOf(), b = document.createElement('b'); e.hidden = !tapped; e.textContent = 'Perfect'; b.textContent = '0'; e.append(b, ` / ${HITS.length}`); let k = 0; const up = () => { k = min(n, k + max(1, Math.ceil(n / 24))); b.textContent = k; if (k < n && document.body.classList.contains('end')) setTimeout(up, 38) }; if (n) setTimeout(up, 500)
}

/* ==================== 泼颜料 ====================
   一下炸开分三层：四散的细丝和水滴；几大股成束的颜料甩成弧线；砸到地上、墙上再溅开，颜色从那里淌出来。颜料只落在场景里，不粘在屏幕上。 */
const DABS = 14000, F16 = 16; let B = null
function dabBox () { const a = new Float32Array(DABS * F16), v = gl.createVertexArray(), b = gl.createBuffer(); gl.bindVertexArray(v); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, a.byteLength, gl.DYNAMIC_DRAW); [0, 1, 2, 3].forEach(l => { gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 4, gl.FLOAT, false, 64, l * 16); gl.vertexAttribDivisor(l, 1) }); corners(v); return { a, v, b, n: 0, last: -99, lo: 1e9, hi: -1 } }
const wash = () => { B.n = 0; B.last = -99; B.a.fill(0); B.lo = 0; B.hi = DABS - 1 }
/* 一笔：从哪、什么时候、多快、活多久、多粗、多长（秒）、阻力、重力、颜色、种类。种类 0 细丝 1 花瓣纸片 2 沿弧线甩出去的 3 圆头水滴 */
function put (p, t, v, life, size, len, drag, g, col, type) { const i = B.n++ % DABS, o = i * F16, a = B.a; a[o] = p[0]; a[o + 1] = p[1]; a[o + 2] = p[2]; a[o + 3] = t; a[o + 4] = v[0]; a[o + 5] = v[1]; a[o + 6] = v[2]; a[o + 7] = life; a[o + 8] = min(size, .98); a[o + 9] = len; a[o + 10] = drag; a[o + 11] = g; a[o + 12] = col[0]; a[o + 13] = col[1]; a[o + 14] = col[2]; a[o + 15] = type; if (i < B.lo) B.lo = i; if (i > B.hi) B.hi = i; if (t > B.last) B.last = t }
function sendDabs () { if (B.hi < B.lo) return; gl.bindBuffer(gl.ARRAY_BUFFER, B.b); gl.bufferSubData(gl.ARRAY_BUFFER, B.lo * F16 * 4, B.a.subarray(B.lo * F16, (B.hi + 1) * F16)); B.lo = 1e9; B.hi = -1 }
const ballDir = R => { const a = R() * TAU, z = R() * 2 - 1, q = sqrt(1 - z * z); return [cos(a) * q, z, sin(a) * q] }
function burst (p, r, n, petals, cols, t, bias = [0, 0, 0], D = r, hole = r * .05) { // 在 p 处炸开，大约飞出去 r 米；D 是离镜头多远，线在屏幕上一样粗；hole：中间留空多大，别盖住主角
  const R = Math.random, c = cols.map(rgb), pick = k => c[min(c.length - 1, pow(R(), k) * c.length | 0)]
  for (let i = 0; i < n * .58; i++) { const d = V.add(ballDir(R), bias), k = 5.5 + 3 * R(), reach = r * (.3 + 1.15 * pow(R(), 1.4)); put(V.add(p, V.mul(d, hole)), t + R() * .03, V.mul(d, reach * k), .3 + .45 * R(), D * (.0013 + .0066 * R() * R() * R()), .035 + .08 * R(), k, r * (.5 + 1.1 * R()), pick(1.25), 0) }
  for (let i = 0; i < n * .3; i++) { const d = V.add(ballDir(R), bias), k = 3.4 + 2.2 * R(), reach = r * (.45 + 1.1 * R()); put(V.add(p, V.mul(d, hole)), t + R() * .04, V.mul(d, reach * k), .45 + .5 * R(), D * (.0042 + .012 * pow(R(), 2.2)), .026 + .02 * R(), k, r * (1.6 + 1.6 * R()), pick(1.3), 3) }
  for (let i = 0; i < petals; i++) { const d = V.add(ballDir(R), bias), k = 2.6 + 1.4 * R(), reach = r * (.35 + .95 * R()); put(V.add(p, V.mul(d, r * .1)), t + R() * .05, V.mul(d, reach * k), 1.1 + 1.7 * R(), D * (.006 + .009 * R()), 0, k, min(1.4, r * .16) * (.5 + R()), c[R() * c.length | 0], 1) }
}
function comet (a, b, lift, cols, t, life = .5, n = 230, fat = 1) { // 一大股颜料：几百根细笔触成一束，沿弧线甩过去，头上散成水滴
  const R = Math.random, c = cols.map(rgb), D = hypot(...V.sub(b, a)), d = V.sub(b, a), w = max(.012, D * .0021) * fat; for (let i = 0; i < n; i++) { const e = pow(R(), 1.35); put(a, t + e * .24, d, life * (.95 + .1 * R()), w * (.45 + R() * 1.25), .13 + .13 * R(), D * .072 * fat, lift * (.86 + .28 * R()), c[min(c.length - 1, pow(R(), 1.55) * c.length | 0)], 2) }
}
function landing (p, r, cols, t, D, n = 60) { // 砸到了：往上溅一圈
  const R = Math.random, c = cols.map(rgb); for (let i = 0; i < n; i++) { const a = R() * TAU, u = .25 + .9 * R(), d = [cos(a) * (1.1 - u * .5), u, sin(a) * (1.1 - u * .5)], k = 4 + 3 * R(), big = R() < .3; put(p, t + R() * .05, V.mul(d, r * (.4 + .9 * R()) * k), .28 + .4 * R(), D * (big ? .003 + .008 * R() * R() : .0014 + .004 * R() * R()), big ? .024 : .04 + .05 * R(), k, r * (2.2 + 2 * R()), c[min(c.length - 1, pow(R(), 1.3) * c.length | 0)], big ? 3 : 0) }
}
const FAN = [[202, 1.95, -.25, .2], [158, 1.75, .1, .5], [116, 1.6, -.1, .55], [66, 1.7, .1, .55], [24, 1.85, -.15, .45], [-20, 1.9, -.35, .2]] // 没指定落点时，朝哪几个方向甩：角度、多远、离镜头近还是远、抛多高
function pour (h, p, L, m) { // 几大股颜料甩出去，落地的地方溅开、上色
  const q = h.q, R = Math.random, stop = STOPS[h.stop], D = hypot(...V.sub(L.eye, p)), r = q.r * 1.02, low = q.floor !== undefined ? q.floor : q.mid ? q.mid[1] : p[1] - r * .7, fwd = V.norm([L.f[0], 0, L.f[2]]), cols = q.jetCols || q.cols
  const to = (typeof q.pour === 'function' ? q.pour(seen_(stop)) : q.pour) || q.jets || FAN.slice(0, q.streams === undefined ? 6 : q.streams).map(([a, l, z, k]) => { const c = a * PI / 180 + (R() - .5) * .22, x = V.add(p, V.add(V.mul(L.r, cos(c) * r * l), V.add([0, sin(c) * r * l, 0], V.mul(fwd, z * r * 2)))); x[1] = a > 40 && a < 140 ? x[1] : max(low + .1, x[1]); if (x[1] < low) x[1] = low + .1; x.k = k; return x })
  to.forEach((b, i) => { const life = .4 + .1 * R(), t = now + i * .011; comet(p, b, b.k !== undefined ? r * b.k : q.lift || r * .4, cols, t, life, 230 * m | 0, q.fat || 1); landing(b, r * .5, cols, t + life * .97, D, 46 * m | 0); splats.push({ stop, p: b, r: r * (.75 + .35 * R()), t: t + life * .95, h, c: rgb(cols[min(cols.length - 1, 1 + i % 2)]) }) })
}
function spray (m, L, cols) { // 拍到镜头上的水花
  const R = Math.random, c = cols.map(rgb), at = (x, y, d) => V.add(L.eye, V.add(V.mul(L.f, d), V.add(V.mul(L.r, x * d * L.tan[0]), V.mul(L.u, y * d * L.tan[1])))); [[-.4, .1, 11, 0], [.55, .3, 12, .02], [0, -.35, 13, .04]].forEach(([x, y, d, w]) => { const p = at(x, y, d); for (let i = 0; i < 260 * m; i++) { const v = ballDir(R), q = V.add(v, V.mul(L.f, -.35)), k = 3.6, big = i % 4 === 0; put(p, now + w + R() * .02, V.mul(q, (4 + 13 * R()) * k), .26 + .3 * R(), big ? .05 + .12 * R() * R() : .02 + .06 * R() * R(), big ? .03 : .04 + .05 * R(), k, 5, c[R() * c.length | 0], big ? 3 : 0) } })
}
let owed = 0, embersOwed = 0
function drift (S, dt) { // 一直飘着的：雪花、纸片。在镜头前面随便哪里落下来
  if (!last || !last.stop) return; const d = typeof S.snow === 'function' ? S.snow(now - last.stop.zero) : S.snow, L = last && last.L; if (!d || !L) return; owed += dt * d.rate; const R = Math.random, c = d.cols.map(rgb); while (owed > 1) { owed--; const z = d.z ? mix(d.z[0], d.z[1], R()) : 4 + 30 * R(), p = V.add(L.eye, V.add(V.mul(L.f, z), V.add(V.mul(L.r, (R() - .5) * z * L.tan[0] * 2.6), V.mul(L.u, (R() * 1.3 - .1) * z * L.tan[1])))); put(p, now, [(R() - .5) * 2 + (d.wind || 0), -1.2 * (d.fall || 1), (R() - .5) * 2], 1.8 + R(), z * .0045 * (.6 + R()) * (d.size || .05) * 20, 0, .35, .2, c[R() * c.length | 0], 1) }
}
function embers (p, dt, D, hot = 1) { // 火星一路往下掉渣
  if (!p) return; embersOwed += dt * 110 * hot; const R = Math.random; while (embersOwed > 1) { embersOwed--; const d = ballDir(R), k = 3; put(p, now - R() * dt, V.mul([d[0], d[1] * .7 + .25, d[2]], D * (.05 + .13 * R()) * k), .16 + .3 * R(), D * (.0011 + .0022 * R()), .03 + .03 * R(), k, D * .5, R() < .3 ? [1, .98, .8] : R() < .6 ? [1, .72, .16] : [1, .4, .08], 0) }
}

/* ==================== 这份礼物里要填的话 ==================== */
const toName = (window.TADA && window.TADA.toName) || '最好的旅伴', message = (window.TADA && window.TADA.message) || '世界很大，以后有空，咱们一站一站慢慢逛完。不用赶时间，去哪都挺好。', fromName = (window.TADA && window.TADA.fromName) || '陪你出发的我', homeTitle = (window.TADA && window.TADA.homeTitle) || '新年快乐', homeTo = (window.TADA && window.TADA.homeTo) || '亲爱的，', homeMessage = (window.TADA && window.TADA.homeMessage) || '新的一年也要天天开心哦！', homeFrom = (window.TADA && window.TADA.homeFrom) || '爱你的我'
const ASK = location.search + location.hash, SEEK = /[?&#]t=(-?[\d.]+)/.exec(ASK), STILL = !!SEEK, MODEL = /[?&]model=/.test(ASK)
const $ = id => document.getElementById(id)

/* ==================== 时间表 ==================== */
const STOPS = FILM.map((sc, i) => ({ sc, i, zero: sc.step * S16 }))
const HITS = STOPS.flatMap(s => (s.sc.hits || []).map((q, k) => ({ stop: s.i, k, q, at: q.step * S16, t: null, full: 0, up: null, w0: 1 }))).sort((a, b) => a.at - b.at).map((h, i) => Object.assign(h, { i }))
const LEAD = -3.1191, END = 448 * S16
/* 换景：第 k 站从哪一刻开始露出来 */
const DOORS = STOPS.slice(1).map(s => { const h = HITS.find(h => h.stop === s.i - 1 && h.q.door), d = h ? h.q.door : s.sc.enter; return { to: s.i, h, d, at: h ? h.at : d.step * S16 } })
const since = d => !d.h ? now - d.at : d.h.t !== null ? now - d.h.t : min(now - d.at, -1e-3) // 离换景的那一下过了几秒：没点下去之前一直憋着
const creep = p => .15 * p + .0425 * (1 - exp(-p / .05))
const crossing = (D, T) => { // 换景时两站共用的钟：离那一拍过了几秒。没点就悬着；点早点晚都在换过去之前补齐
  const h = D.h.t, wait = T <= D.at ? T - D.at : creep(T - D.at); if (h === null || T < h) return wait; const c = T - h, from = h <= D.at ? h - D.at : creep(h - D.at); return c + from * (1 - ss(0, max(.1, D.d.cut * .8), c))
}
const clock = (stop, T) => { // 这一站自己的时间
  const D = DOORS[stop.i], I = stop.i ? DOORS[stop.i - 1] : null; let t = T - stop.zero
  if (I && I.d.sync && I.h) { const c = crossing(I, T); t = I.h.t === null ? c : mix(c, t, ss(I.d.cut, 1.4, T - I.h.t)) } // 刚进来：先跟着上一站一起走，再慢慢赶上音乐
  return D && D.h && (T > D.at || D.h.t !== null && T >= D.h.t) ? D.at - stop.zero + crossing(D, T) : t
}
let now = LEAD - .4, wall = 0, wet = 0, drawn = 0, flash = 0, splats = [], shown = 0, tapped = 0
const age = (h, T = now) => h.t === null ? -1 : T - h.t, off = h => h.t === null ? 0 : h.t - h.at
const force = h => h.t === null ? 0 : mix(h.full ? 1 : .28, 1, h.up === null ? 0 : ss(0, .18, now - h.up)) // 踩准的浓，漏掉的淡，补上一下就变浓
const wind = (h, T = now) => h.t !== null && T >= h.t ? 1 : clamp((T - h.at + h.q.dive * S16) / (h.q.dive * S16)) // 光钻进去以后，憋到几成了
const seen_ = (stop, T = now) => ({ t: clock(stop, T), T, stop: stop.i, wall, hs: HITS.filter(h => h.stop === stop.i).map(h => ({ a: h.t === null ? min(T - h.at, -1e-4) : T - h.t, w: wind(h, T), str: force(h) })) }) // 给主角们看的：炸了多久、憋了几成

/* ==================== 镜头：沿着轨迹走；主角憋住的时候跟着吸一口气，炸开时往后一顿 ==================== */
function lens (stop, T) {
  const S = stop.sc, t = clock(stop, T), k = S.cam(t), turn = (S.cam(t + .16)[3] - S.cam(t - .16)[3]) / .32 * PI / 180, D = PI / 180
  let eye = [k[0], k[1], k[2]], yaw = k[3] * D, pitch = k[4] * D, fov = k[5], back = 0, jit = 0
  for (const h of HITS) { const a = h.t === null ? -1 : T - h.t, br = h.q.breath === undefined ? 6 : h.q.breath, here = h.stop === stop.i || h.q.door && h.stop === stop.i - 1; if (a < 0) { if (here && T < h.at + .3) { const w = clamp((T - h.at + h.q.dive * S16) / (h.q.dive * S16)); fov -= br * ss(0, 1, w); jit += .0022 * w * w } continue } if (a > 1.5) continue; const g = h.full || h.up !== null ? 1 : .35, u = a / .085; if (here) fov -= br * ss(0, 1, h.w0) * exp(-a * 26); back += g * h.q.knock * (h.best ? 1.3 : 1) * u * exp(1 - u); jit += g * (h.best ? 1.35 : 1) * exp(-a * 9) * (h.i ? .012 : .02) * (h.q.quake || 1); fov += g * 5 * u * exp(1 - u) * (h.i ? 1 : 0) }
  const wide = CW / CH, kw = clamp((wide - .6) / 1), kf = mix(1, S.wide || .58, kw); if (S.lift && kw) pitch += kw * S.lift(t)
  yaw += jit * sin(T * 83 + 1); pitch += jit * sin(T * 71); const f = [sin(yaw) * cos(pitch), sin(pitch), -cos(yaw) * cos(pitch)], sea = S.sway ? S.sway(t) : .25; eye = V.add(eye, V.mul(f, -back)); eye[1] += sea * .07 * sin(wall * 1.15)
  fov = 2 * atan(tan(clamp(fov, 30, 112) * PI / 360) * kf) * 180 / PI; return lensOf(eye, V.add(eye, f), fov, clamp(-turn * .062, -.21, .21) + sea * .012 * sin(wall * .8) + (S.roll ? S.roll(t) : 0))
}
const I_LEN = 1.5
const shade3 = c => { const [a, b, d] = c, m = max(a, b, d), n = min(a, b, d); return [clamp((b + n) * .42 + .12), clamp(n * .5 + .06), clamp((m * .55 + d) * .55 + .2)] } // 一滩颜料的外圈：压暗，往紫蓝里走
function state (stop, L) { // 这一刻哪些地方有颜色
  const S = stop.sc, Q = seen_(stop), hit = new Array(16).fill(0), str = [1, 1, 1, 1], sea = new Array(16).fill(0), ages = [-1, -1, -1, -1], offs = [0, 0, 0, 0], sp = new Array(48).fill(0), soft = new Array(12).fill(1), ink = new Array(12).fill(1), wetK = [0, 0, 0, 0], spc = new Array(36).fill(1), spw = new Array(12).fill(0), pud = new Array(12).fill(0), pudc = new Array(27).fill(1), pudk = [0, 0, 0]; let last_ = null, next = null
  for (const h of HITS) { if (h.stop !== stop.i) continue; const q = h.q, g = q.g, a = age(h); if (h.t === null) { if (!next) next = h } else last_ = h; if (g === undefined || g < 0) continue
    const late = g === 3 || q.now ? 0 : .3, k = a < late ? 0 : 1 - exp(-(a - late) * q.rate * (late ? 1.45 : 1)), z = g === 3 ? k : 1, R = (r0, r1) => a < late ? 0 : mix(r0 || 0, r1 || 0, k * z); hit.splice(g * 4, 4, ...(q.mid || [0, 0, 0]), R(q.r0, q.grow)); // 先是主角身边一圈，等颜料落了地，才往远处漫
     str[g] = force(h); sea.splice(g * 4, 4, ...(q.sc || [0, 0]), R(q.s0, q.sea), 0); ages[g] = a; offs[g] = off(h)
    if (a >= 0 && q.cols) { ink.splice(g * 3, 3, ...rgb(q.cols[min(1, q.cols.length - 1)])); wetK[g] = exp(-max(0, a - late) * 1.7) * (h.full || h.up !== null ? 1 : .3); if (g < 3 && !q.dry) { const c = q.core(Q), y = q.floor !== undefined ? q.floor : (q.mid || c)[1], f = force(h), c1 = rgb(q.cols[0]); pud.splice(g * 4, 4, c[0], y, c[2], q.r * (q.pud || 1.25) * (1 - exp(-max(0, a - .05) * 6))); pudk[g] = (1 - ss(1.3, 3, a)) * f; pudc.splice(g * 9, 9, ...V.mix(c1, [1, .93, .55], .55), ...c1, ...shade3(c1)) } } }
  const live = splats.filter(s => s.stop === stop && now >= s.t).slice(-12); live.forEach((s, i) => { sp.splice(i * 4, 4, ...s.p, s.r * (1 - exp(-(now - s.t) * 7))); soft[i] = force(s.h); if (s.c) { spc.splice(i * 3, 3, ...s.c); spw[i] = exp(-(now - s.t) * 2.2) } })
  const I = stop.i ? DOORS[stop.i - 1] : null, ic = I && I.d.kind === 'over' ? since(I) : 9; let X = null // 刚翻过来：天还是上一站的颜色，往太阳那边退掉
  if (ic < I_LEN) { const A = STOPS[stop.i - 1], QA = seen_(A), e = A.sc.disc(QA.t, QA), u = max(0, e[1]), k = 1 - ss(I.d.cut, 1.2, ic), g3 = HITS.find(h => h.stop === A.i && h.q.g === 3); X = { pal: A.sc, wave_: I.d.wave, disc: [e[0], mix(-.4, e[1], ss(.1, 1, k)), e[2] * ss(.03, .3, k), 0], all: [sin(e[0]) * cos(u), sin(u), -cos(e[0]) * cos(u), 2.1 * pow(k, 1.25)] }; if (g3) str[3] = force(g3); if (I.d.wave && S.crest) { sea.splice(8, 4, S.crest[0], S.crest[2] + 2, 24 * (1 - ss(1.05, 1.45, ic)), 0); str[2] = force(I.h) } }
  const d = S.disc(Q.t, Q), fin = HITS.find(h => h.stop === stop.i && h.q.g === 3), a3 = ages[3], w3 = fin ? wind(fin) : 0, up = max(0, d[1]), covers = []
  for (const D of DOORS) { const c = since(D) - (D.d.shift || 0); if (D.d.kind !== 'ice' && P[D.d.kind] && c >= -(D.d.pre || 0) - (D.d.shift || 0) && c < D.d.len) covers.push({ kind: D.d.kind, t: c, style: D.d.style, sea: D.d.sea, at: D.d.at && c < 0 && D.h && D.h.stop === stop.i && L ? (p => [p[0] / W, p[1] / H])(L.at((D.d.at === 1 ? D.h.q.core : D.d.at)(Q))) : null }) }
  let focus = NONE4; const aim = next && !next.q.calm && wind(next) > 0 && now < next.at + .3 ? next : last_ && !last_.q.calm && age(last_) < .4 ? last_ : null; if (aim && L) { const p = V.sub(aim.q.core(Q), L.eye), l = hypot(...p), top = aim.q.g === 3 ? 1 : .72; focus = [atan2(p[0], -p[2]), Math.asin(clamp(p[1] / l, -1, 1)), aim === next ? ss(0, .8, wind(aim)) * top : top * exp(-age(aim) * 13), wall * .9] }
  return { ...Q, wet, hit, str, seaR: sea, age: ages, off: offs, splat: sp, ns: live.length, soft, ink, wetK, spc, spw, pud, pudc, pudk, focus, covers, draw: [0, 3, 0, !stop.i && drawn < 1 ? 1 + pow(drawn, 2.4) * 1500 : 1e6], disc: [...d, 0], all: [sin(d[0]) * cos(up), sin(up), -cos(d[0]) * cos(up), a3 < 0 ? .16 * w3 : .16 + 3.8 * (1 - exp(-a3 * 2.9))], pen: [!stop.i && drawn < 1 ? drawn * 4 - .4 : 9, 0], wave: S.wave ? S.wave(Q.t, Q) : [0, 0, 1, 0], glit: a3 < 0 ? 0 : ss(.05, .7, a3), flash, ice: S.ice && L ? S.ice(Q, L) : null, ...(S.extra ? S.extra(Q, L) : {}), ...X }
}
function fire (h, k = 1) { // 这一下炸开了：主角炸，几大股颜料甩出去，别的安静上色。k：Perfect 最重，漏掉最轻
  const stop = STOPS[h.stop], q = h.q, L = lens(stop, now); if (stop.i !== shown) return; h.fk = k
  if (q.spray) return spray(max(.5, k), L, q.spray); const Q = seen_(stop)
  if (q.n && q.g !== undefined && q.g >= 0 && q.g < 3) splats.push({ stop, p: q.core(Q), r: q.r * 1.15, t: now, h, c: rgb(q.cols[0]) })
  if (q.n) for (const [i, c] of (q.burstAt || [q.core(Q)]).entries()) { let p = c; if (q.far) p = V.add(L.eye, V.mul(V.norm(V.sub(c, L.eye)), q.far)); burst(p, q.r * (k > .5 ? 1 : .7) * (i ? .8 : 1), q.n * k * (i ? .6 : 1) | 0, q.petals * k | 0, q.cols, now, V.add(V.mul(V.norm(V.sub(L.eye, p)), .22), q.blow || [0, 0, 0]), hypot(...V.sub(L.eye, p)), q.hole); if (!i && !q.calm && q.g !== 3 && q.streams !== 0) pour(h, p, L, k > .5 ? min(1.15, k) : .35) }
  for (const s of q.pools || []) splats.push({ stop, p: s.p, r: s.r, t: now + (s.d || 0), h })
}

/* ==================== 画一帧 ==================== */
let last = null
const curStop = () => { let k = 0; for (const D of DOORS) if (since(D) >= D.d.cut) k = D.to; return STOPS[k] }
function arrive (stop, live) { // 换到下一站。飞在半空的颜料不丢：换算到新镜头里同样的位置，接着飞
  if (stop.i === shown + 1) { if (live && DOORS[shown].d.kind === 'ice') snap(); const A = lens(STOPS[shown], now), Z = lens(stop, now), a = B.a, kx = Z.tan[0] / A.tan[0], ky = Z.tan[1] / A.tan[1], tr = (o, e, f) => { const x = a[o] - e[0], y = a[o + 1] - e[1], z = a[o + 2] - e[2], X = (x * A.r[0] + y * A.r[1] + z * A.r[2]) * kx, Y = (x * A.u[0] + y * A.u[1] + z * A.u[2]) * ky, G_ = x * A.f[0] + y * A.f[1] + z * A.f[2]; for (let i = 0; i < 3; i++) a[o + i] = f[i] + Z.r[i] * X + Z.u[i] * Y + Z.f[i] * G_ }, O = [0, 0, 0]; for (let i = 0; i < min(B.n, DABS); i++) { const o = i * F16; if (now - a[o + 3] > a[o + 7] * 1.3) continue; tr(o, A.eye, Z.eye); tr(o + 4, O, O); if (i < B.lo) B.lo = i; if (i > B.hi) B.hi = i } } else wash(); shown = stop.i
}
function render () {
  const stop = curStop(); if (stop.i !== shown) arrive(stop, true)
  const S = stop.sc; if (!S.ready) finishStop(stop.i); const L = lens(stop, now), q = state(stop, L), D = stop.i ? DOORS[stop.i - 1] : null, P0 = !D || D.d.sync || since(D) - D.d.cut > .03 ? lens(stop, now - 1 / 46) : null; last = { L, i: stop.i, stop, q }
  begin(); world(S, L, q); const N = DOORS[stop.i], cN = N ? since(N) : -99; if (N && N.d.kind === 'thru' && cN >= -N.d.peek && STOPS[N.to].sc.ready) { const nx = STOPS[N.to], L2 = lens(nx, now); beyond(S, L, q, nx.sc, L2, state(nx, L2)) } veil(S, L, q); finish_(q, L, P0)
  const u = P.dab.u; gl.useProgram(P.dab.p); gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uNow, now); gl.uniform1f(u.uPx, PX); gl.uniform1i(u.uPaint, 1); gl.uniformMatrix4fv(u.uVP, false, L.vp)
  sendDabs(); if (B.n && now - B.last < 3.2) { gl.bindVertexArray(B.v); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, min(B.n, DABS)) }
  for (const D of DOORS) if (D.d.kind === 'ice') { const c = since(D); if (stop.i === D.to - 1 && c > -D.d.pre && c < .1) cracks(pow(clamp((c + D.d.pre) / D.d.pre), 1.6) * 1.3); if (stop.i === D.to && c < 1.3) shards(c) }
  if (S.over) S.over(q, L); guide(L, q)
}
/* ==================== 搭景的人：在后台线程里一站一站搭好送过来，这边只管往显卡里搬 ==================== */
const crew = { w: null, bench: STOPS.map(() => null), asked: new Set(), kept: [] }
const built = k => { if (!crew.kept[k]) { const o = crew.kept[k] = []; STOPS[k].sc.build((p, name, meta, noShade) => o.push({ k, p, name, meta, noShade })) } return crew.kept[k].slice() } // 没有后台线程时在这边搭，搭好的留着，重看不用再搭
async function stock () { if (crew.w) return; for (let k = 0; k < STOPS.length; k++) if (STOPS[k].sc.build) { built(k); await nap(16) } } // 下载到电脑里双击打开，浏览器不给后台线程：趁等着点的工夫全部搭好，演的时候就不卡
const place = (S, m) => { const M = load(m.p); M.act = m.name ? S.acts[m.name] && (q => S.acts[m.name](q, m.meta)) : null; M.noShade = m.noShade; S.meshes.push(M) }
function hire () { try { const src = $('lib').src ? null : $('lib').textContent; crew.w = src === null ? new Worker($('lib').src) : new Worker(URL.createObjectURL(new Blob([src], { type: 'text/javascript' }))); crew.w.onmessage = e => { crew.heard = true; const m = e.data, b = crew.bench[m.k]; if (!b) return; if (m.done) b.done = true; else b.box.push(m) }; crew.w.onerror = e => { e.preventDefault && e.preventDefault(); alone() } } catch (e) { crew.w = null } }
function alone () { // 后台线程用不了，或者半路没了：还没搭完的几站改在这边搭
  if (!crew.w) return; try { crew.w.terminate() } catch (e) {} crew.w = null
  for (const k of [...crew.asked]) { if (crew.bench[k] && crew.bench[k].done) continue; const S = STOPS[k].sc; crew.asked.delete(k); crew.bench[k] = null; if ((S.meshes || []).length) free(S); ask(k) }
}
function ask (k) { const S = STOPS[k].sc; if (!S.build || S.ready || crew.asked.has(k)) return; crew.asked.add(k); crew.bench[k] = { box: [], done: false }; S.meshes = []; if (crew.w) crew.w.postMessage(k); else { const b = crew.bench[k]; b.box = built(k); b.done = true } }
function haul (ms) { // 每一帧搬一点，不卡画面
  const t0 = performance.now(); for (const k of crew.asked) { const b = crew.bench[k], S = STOPS[k].sc; while (b && b.box.length) { place(S, b.box.shift()); if (performance.now() - t0 > ms) return false } if (b && b.done && !b.box.length) { arm(); bakeShade(S); S.ready = true; crew.asked.delete(k); crew.bench[k] = null; if (performance.now() - t0 > ms) return false } } return crew.asked.size === 0
}
function finishStop (k) { // 真来不及的时候，当场搭完
  const S = STOPS[k].sc; if (S.ready) return; if (!S.build) { S.meshes = S.meshes || []; S.ready = true; if (S.shadow) bakeShade(S); return } const b = crew.bench[k]; if (b && b.done) { while (b.box.length) place(S, b.box.shift()) } else { (S.meshes || []).length && free(S); S.meshes = []; S.build((p, name, meta, noShade) => place(S, { p, name, meta, noShade })) } crew.asked.delete(k); crew.bench[k] = null; arm(); bakeShade(S); S.ready = true
}

/* ==================== 带路的火星 ====================
   火星永远骑在一样东西上：缆绳、鸟、鱼、风筝、河水。它沿着一条路走，走到主角跟前钻进去；外面一个圈匀速合拢，合到白圈上的那一刻就是拍子。 */
const val = (x, Q) => typeof x === 'function' ? x(Q) : x
const hop = h => ({ t0: h.i ? h.at - h.q.leave * S16 : LEAD, t1: h.at - h.q.dive * S16 }) // 什么时候出发、什么时候钻进去
const pace = x => { x = clamp(x); return x * x * (3 - 2 * x) * .35 + x * .65 }
function roadOf (h, Q) { if (h.rf === now && h.rd) return h.rd; h.rf = now; return h.rd = makeRoad(h, Q) } // 同一帧里只算一次
function makeRoad (h, Q) { const q = h.q, prev = HITS[h.i - 1], a = q.from ? val(q.from, Q) : prev && prev.stop === h.stop ? prev.q.core(Q) : V.add(q.core(Q), [0, 12, 0]); return route([a, ...(val(q.way, Q) || []), q.land ? val(q.land, Q) : q.core(Q)]) }
function spot (h, Q, T = now) { // 火星这一刻在哪、朝哪走。u：走了几成，没出发是负的，到了以后大于 1
  const { t0, t1 } = hop(h), u = (T - t0) / (t1 - t0); if (h.q.track) { const S = STOPS[h.stop], f = x => h.q.track(x - S.zero, lens(S, x)), p = f(min(T, t1)), b = f(min(T, t1) - .03); return { u, e: clamp(u), p, d: V.norm(V.sub(p, b)), len: 9, gone: T - t1, wait: t0 - T } } const e = (h.q.pace || pace)(u), r = roadOf(h, Q); return { u, e, p: r.at(e), d: r.dir(e), len: r.len, gone: T - t1, wait: t0 - T }
}
const hitOf = (q, k) => HITS.find(h => h.stop === q.stop && h.k === k)
const steer = (p, d, s = 1, bank = 0, up = [0, 1, 0]) => { const f = V.norm(d), r0 = V.norm(V.cross(up, f)), u0 = V.cross(f, r0), c = cos(bank), k = sin(bank), r = V.add(V.mul(r0, c), V.mul(u0, k)), u = V.add(V.mul(u0, c), V.mul(r0, -k)); return new Float32Array([r[0] * s, r[1] * s, r[2] * s, 0, u[0] * s, u[1] * s, u[2] * s, 0, f[0] * s, f[1] * s, f[2] * s, 0, p[0], p[1], p[2], 1]) } // 把一个头朝 +z 的模型摆到 p，朝 d
/* 驮着火星走的东西（鸟、鱼、风筝……）：给 acts 用。模型搭在原点，头朝 +z。
   s 多大；off 模型比火星偏多少 [右, 上, 前]；early 提前几秒出现在起点；after 到了以后还飞多久；rise 到了以后往上飞多快；bank 拐弯时歪多少 */
function rider (q, k, { s = 1, off = [0, 0, 0], early = .5, after = 1.1, rise = 5, bank = 1.6, level = 0, flip = 0, wob = 0 } = {}) {
  const h = hitOf(q, k); if (!h) return { gone: 1 }; const S = spot(h, q), sp = S.len / max(.2, hop(h).t1 - hop(h).t0); if (S.wait > early || S.gone > after) return { gone: 1 }
  const nxt = spot(h, q, now + .08), T = V.sub(nxt.d, S.d), side = V.norm(V.cross([0, 1, 0], S.d)); let p = S.p, d = [S.d[0], S.d[1] * (1 - level), S.d[2]]; if (S.gone > 0) { d = V.norm([S.d[0], abs(S.d[1]) * .3 + .25, S.d[2]]); p = V.add(p, V.add(V.mul(d, sp * .85 * S.gone), [0, rise * S.gone * S.gone, 0])) }
  const m = steer(p, d, s * outBack(clamp((early - S.wait) / .22), 1.6) * (1 - ss(after - .25, after, S.gone)), clamp(-V.dot(T, side) * bank * 6, -.9, .9) + wob * sin(now * 7)); const o = off; for (let i = 0; i < 3; i++) m[12 + i] += m[i] / s * o[0] + m[4 + i] / s * o[1] + m[8 + i] / s * o[2]
  return { pose: m, core: [...p, 1e3], str: 1, pop: .6, u: S.u }
}
/* 一站只用一样东西带路：从头飞到尾，不换。ks 是它要去的几拍；到了一个主角跟前就在那儿盘一下，再接着飞。keep：飞远了也保持看得见（占离镜头距离的几成） */
function chain (q, ks, o = {}) {
  const { s = 1, off = [0, 0, 0], early = .4, after = .9, lift = 1.4, level = 0, wob = 0, keep = 0 } = o, H = ks.map(k => hitOf(q, k)).filter(Boolean); if (!H.length) return { gone: 1 }
  let r = null; for (let i = 0; i < H.length && !r; i++) { const { t0, t1 } = hop(H[i]); if (now < t0 && i) { const A = spot(H[i - 1], q), Z = spot(H[i], q, t0 + .02), e = hop(H[i - 1]).t1, g = clamp((now - e) / (t0 - e)), k = ss(0, 1, g), d = V.norm(V.add(V.mul(A.d, 1 - k), V.add(V.mul(Z.d, k), [1e-3, 0, 0]))), p = lerp3(A.p, Z.p, k); p[1] += lift * s * sin(PI * g); r = { pose: steer(p, [d[0], d[1] * (1 - level), d[2]], s, .5 * sin(PI * g) + wob * sin(now * 7)), core: [...p, 1e3], str: 1, pop: .6, u: 1 }; for (let j = 0; j < 3; j++) r.pose[12 + j] += r.pose[j] / s * off[0] + r.pose[4 + j] / s * off[1] + r.pose[8 + j] / s * off[2] } else if (now <= t1 || i === H.length - 1) r = rider(q, ks[i], { ...o, early: i ? 99 : early, after }) }
  if (!r.gone && keep) { const c = lens(STOPS[q.stop], q.T).eye, m = r.pose, z = max(1, hypot(m[12] - c[0], m[13] - c[1], m[14] - c[2]) * keep / s); if (z > 1) { r = { ...r, pose: m.slice() }; for (let j = 0; j < 12; j++) r.pose[j] *= z } } return r
}
const ride = (q, k, o) => Array.isArray(k) ? chain(q, k, o) : rider(q, k, o)
/* 固定在那里的一条线（缆绳、索道、河、城墙边）：火星走过的一段烧着、上色。L 是这条线的真实长度 */
const burnt = (q, k, L) => { const h = hitOf(q, k); if (!h) return null; const S = spot(h, q); return { burn: S.u <= 0 ? 0 : S.u >= 1 ? 1e4 : L * S.e } }
const passed = (q, k, at) => { const h = hitOf(q, k); if (!h) return -1; const S = spot(h, q), { t0, t1 } = hop(h); let lo = 0, hi = 1; const f = h.q.pace || pace; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (f(m) < at) lo = m; else hi = m } return now - mix(t0, t1, lo) } // 火星经过路上 at（0 到 1）那一处以后过了几秒

/* ---------- 圈、火星、判定 ---------- */
const GRACE = .15, LEADIN = .76 // 晚多少还算数；圈提前多久出现，每一下都一样，快慢才好认
const quad = (Q, x, y, w, h, rot, set) => { gl.useProgram(Q.p); gl.uniform2f(Q.u.uRes, W, H); gl.uniform4f(Q.u.uBox, x, y, w, h); gl.uniform1f(Q.u.uRot, rot); gl.uniform1i(Q.u.uPaint, 1); gl.uniform1f(Q.u.uBoil, floor(wall * 12) % 16); set(Q.u); gl.bindVertexArray(quadVao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4) }
const ringAt = (x, y, r, w, a, c, o = [1, .985, .95], ow = .55) => quad(P.ring, x, y, r / .86, r / .86, 0, u => { gl.uniform1f(u.uA, a); gl.uniform1f(u.uW, w / r * .43); gl.uniform1f(u.uOw, ow); gl.uniform3f(u.uC, ...c); gl.uniform3f(u.uO, ...o) })
const starAt = (x, y, r, a, wx = 1, wy = 1) => quad(P.star, x, y, r * 2.1 * wx, r * 2.1 * wy, a, u => gl.uniform1f(u.uA, 1))
let marks = [] // 点完以后留在圈上的反馈：炸开的圈、灰掉的圈
function guide (L, Q) {
  const wait = now < LEAD + .001 && !STILL, n = HITS.find(h => h.t === null)
  for (const m of marks) { const e = now - m.t; if (e < 0 || e > m.life) continue; const u = e / m.life; if (m.kind === 'good') { for (let j = 0; j < 2; j++) { const v = clamp((e - j * .045) / .32); if (v > 0 && v < 1) ringAt(m.x, m.y, PX * mix(40, 128 + j * 74, outExpo(v)), PX * (m.best ? 11 : 7) * pow(1 - v, 1.5), 1 - v, j ? [1, .82, .3] : [1, 1, .94], [1, .5, .12]) } } else if (m.kind === 'miss') ringAt(m.x + PX * 5 * sin(e * 60) * exp(-e * 9), m.y - PX * 70 * u * u, PX * 40, PX * 5 * (1 - u * .5), (1 - u) * .8, [.55, .54, .58], [.9, .89, .87]) }
  if (marks.length > 12) marks = marks.filter(m => now - m.t < m.life)
  for (const h of HITS) { if (h.stop !== last.i || !h.q.rings) continue; for (let j = 0; j < h.q.rings; j++) { const e = age(h) - j * .13; if (h.t === null || e < 0 || e > .55) continue; const c = L.at(h.q.core(Q)); if (c[2] < .3) continue; ringAt(c[0], c[1], PX * mix(34, 215, outExpo(e / .55)), PX * 4 * (1 - e), (1 - e / .55) * .8, [1, .95, .78]) } } // 手鼓那样一圈圈的声波
  last.head = last.spark = null; if (!n || n.stop !== last.i) return
  const { t0, t1 } = hop(n), w = wind(n), core = n.q.core(Q), C = L.at(core), R = PX * (n.q.ring || 38), left = n.at - now
  if (!wait && C[2] > .3) { // 白圈不动，红圈合过来，碰上的那一下点
    const lead = n.i ? LEADIN : 1.5, k = left / lead; if (k < 1.18) { const on = ss(1.18, .9, k), hit = abs(left) < .075, pop = hit ? 1.14 : 1 + .05 * sin(now * 18) * (k < .4 ? 1 : 0); ringAt(C[0], C[1], R * pop, PX * (hit ? 8.5 : 5), on, hit ? [1, .86, .2] : [1, 1, .97], [.13, .09, .17], .5); if (k < 1) { const r = k > 0 ? R * (1 + 2.35 * k) : R * (1 + 1.1 * k); ringAt(C[0], C[1], max(PX * 6, r), PX * 6.4, k > 0 ? ss(1, .84, k) : 1 - ss(0, -.2, k), k > -.01 ? [.95, .21, .06] : [.5, .48, .52]) } }
  }
  if (now < t0 && !wait) return; const I_ = last.i ? DOORS[last.i - 1] : null; if (I_ && I_.d.kind === 'over' && since(I_) < .78) return // 还没翻过山脊，火星先不露面
  if (now >= t1) { const g = n.q.glint || [1, 1], c = C; if (c[2] > .3) { starAt(c[0], c[1], mix(PX * 15, R * .92, w * w) + PX * 4 * sin(now * 60) * w, .12 * sin(now * 47) * w, mix(1, g[0], ss(0, .35, w)), mix(1, g[1], ss(0, .35, w))); last.head = c; last.spark = core; last.hot = 2 } return } // 憋在主角里面，越撑越大
  const S = spot(n, Q, wait ? t0 : now), c = L.at(S.p); if (c[2] < .3) return; const tail = [], s0 = max(0, S.e - (n.q.tail === undefined ? .16 : n.q.tail)), r = n.q.track ? null : roadOf(n, Q); if (r) for (let i = 0; i <= 14; i++) { const q = L.at(r.at(mix(s0, S.e, i / 14))); if (q[2] > .3) tail.push([q[0], q[1]]) }
  if (!wait && tail.length > 3) ribbon(tail, 5 * PX, .95); const near = clamp(16 / c[2], .75, 1.5), born = n.i ? ss(0, .1, S.u) : 1; starAt(c[0], c[1], PX * (n.i ? 19 * near * born : mix(10, 21, ss(.05, .7, S.u))) * (1 + .12 * sin(wall * 31)) + PX * 26 * flare, 0); last.head = c; last.spark = S.p; last.hot = 1
}
function ribbon (pts, w, a) {
  const o = []; let l = 0; for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[min(i + 1, pts.length - 1)], r = pts[max(0, i - 1)], dx = q[0] - r[0], dy = q[1] - r[1], d = hypot(dx, dy) || 1, k = w * i / (pts.length - 1); if (i) l += hypot(p[0] - r[0], p[1] - r[1]); o.push(p[0] - dy / d * k, p[1] + dx / d * k, l / PX, 1, p[0] + dy / d * k, p[1] - dx / d * k, l / PX, -1) }
  gl.useProgram(P.line.p); const u = P.line.u; gl.uniform2f(u.uRes, W, H); gl.uniform1i(u.uPaint, 1); gl.uniform1f(u.uBoil, floor(wall * 9) % 16); gl.uniform1f(u.uA, a); gl.uniform1f(u.uHead, l / PX); gl.uniform3f(u.uC, 1, .5, .1); gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf); gl.bufferSubData(gl.ARRAY_BUFFER, 0, new Float32Array(o)); gl.bindVertexArray(lineVao); gl.drawArrays(gl.TRIANGLE_STRIP, 0, o.length / 4)
}
let sayT = 0
function judge (h, kind) { // 圈上给一个看得见的结果。只有踩准了才写字：Perfect
  const Q = last && last.q, L = last && last.L; if (!L || !Q) return; const c = h && h.stop === last.i ? L.at(h.q.core(Q)) : null, x = c && c[2] > .3 ? clamp(c[0], W * .16, W * .84) : W / 2, y = c && c[2] > .3 ? clamp(c[1], H * .2, H * .84) : H * .55
  marks.push({ kind: kind === 'miss' ? 'miss' : 'good', best: kind === 'best', x, y, t: now, life: kind === 'miss' ? .5 : .56 }); const el = $('judge'); if (!el || kind !== 'best') return; el.textContent = 'Perfect!'; el.className = ''; void el.offsetWidth; const half = el.offsetWidth / 2 * 1.24 + 6; el.style.left = clamp(x / W * CW, half, max(half, CW - half)) + 'px'; el.style.top = clamp(1 - y / H, .3, .86) * 100 + '%'; el.className = 'on ' + kind; clearTimeout(sayT); sayT = setTimeout(() => { el.className = '' }, 620)
}

/* ==================== 声音 ====================
   原曲一直是原曲。每一下重拍的低音由手来敲：点中了，原曲的低音放出来，再垫一声很轻的低频；漏掉了，那一下就是空的，不另外出声。 */
let A = null, soundOn = true, T0a = 0
async function bytes (el) { // 音乐写成文字放在 song.js 里：双击打开网页时浏览器不准取别的文件，但准许引脚本
  if (el.dataset.src) await new Promise((yes, no) => { const s = document.createElement('script'), timer = setTimeout(() => no(new Error('song load timeout')), 12000); s.src = el.dataset.src; s.onload = () => { clearTimeout(timer); yes() }; s.onerror = () => { clearTimeout(timer); no(new Error('song did not load')) }; document.head.append(s) }); const s = atob(el.textContent.trim()), b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); el.textContent = ''; return b.buffer }
const ROOTS = { A: 55, B: 61.74, E: 41.2, C: 69.3 }, rootOf = step => { const b = floor(step / 16) % 4, late = step % 16 >= 10; return ROOTS[['A', 'E', 'A', 'E'][b]] && (late ? ['B', 'C', 'B', 'E'][b] : ['A', 'E', 'A', 'E'][b]) } // 这一拍原曲是什么和弦，鼓就定在那个音上
function lowOf (X, f0) { // 点中：一声很低、很软的闷响，跟着这一拍的和弦走。没有脆头，没有噪声
  const sr = X.sampleRate, n = sr * .62 | 0, w = X.createBuffer(1, n, sr), o = w.getChannelData(0), F0 = f0 < 50 ? f0 * 2 : f0; let ph = 0, pk = 0
  for (let i = 0; i < n; i++) { const t = i / sr, a = t < .007 ? .5 - .5 * cos(PI * t / .007) : 1; ph += F0 * (1 + .5 * exp(-t * 32)) / sr; o[i] = (sin(TAU * ph) * exp(-t * 7.5) + .34 * sin(TAU * 2 * ph) * exp(-t * 10) + .09 * sin(TAU * 3 * ph) * exp(-t * 15)) * a * min(1, (n - i) / (sr * .12)); pk = max(pk, abs(o[i])) }
  for (let i = 0; i < n; i++) o[i] /= pk; return w
}
async function band () { // 先解码好，真正出声要等第一下点击
  const K = window.AudioContext || window.webkitAudioContext; if (!K) return
  try { if (navigator.audioSession) navigator.audioSession.type = 'playback' } catch (e) {} // iPhone 开着静音键也照样响，和看视频一样
  try {
    const X = new K({ latencyHint: 'interactive' }), out = X.createGain(), bus = X.createDynamicsCompressor(), low = X.createBiquadFilter(), song = X.createGain(), fx = X.createGain(); bus.threshold.value = -6; bus.knee.value = 4; bus.ratio.value = 12; bus.attack.value = .002; bus.release.value = .13; low.type = 'lowshelf'; low.frequency.value = 190; low.gain.value = 0; song.gain.value = .92; low.connect(song); song.connect(bus); fx.connect(bus); bus.connect(out); out.connect(X.destination); A = { X, out, bus, low, fx, song: null, src: null, bed: null, tune: song }
    const b = await bytes($('song')), s = await new Promise((yes, no) => { const p = X.decodeAudioData(b, yes, no); if (p && p.then) p.then(yes, no) }), d = s.getChannelData(0); let i = 0; while (i < d.length && abs(d[i]) < .01) i++
    A.drop = i / s.sampleRate - LEAD; A.song = s; A.kit = {}; for (const k in ROOTS) { await nap(0); A.kit[k] = lowOf(X, ROOTS[k]) } for (const h of HITS) h.cut = false; if (phase === 'play' && !singing) join() // 慢网先出发后音乐下好自动无缝接上
  } catch (e) { if (A) A.bad = true; console.error(e.message || e) }
}
const lag = () => A ? clamp(A.X.outputLatency || A.X.baseLatency || 0, 0, .3) + .006 : 0 // 最后那 6 毫秒是压缩器自己的延迟
function volume () { if (A) A.out.gain.setTargetAtTime(soundOn ? .9 : 0, A.X.currentTime, .03); $('snd').setAttribute('aria-pressed', soundOn); $('snd').classList.toggle('off', !soundOn) }
function sing (at) { // 从故事的第 at 秒唱起
  if (!A || !A.song) return false; hush(); const s = A.src = A.X.createBufferSource(), from = max(0, A.drop + at), when = A.X.currentTime + .06; s.buffer = A.song; s.connect(A.low); s.start(when, from); T0a = when - (from - A.drop); return true
}
function hush () { for (const k of ['src', 'bed']) if (A && A[k]) { try { A[k].stop() } catch (e) {} A[k] = null } if (A && A.low) { A.low.gain.cancelScheduledValues(0); A.low.gain.setValueAtTime(0, A.X.currentTime) } }
function bed () { // 结尾：原曲安静的那四小节，轻轻地循环
  if (!A || !A.song || A.bed || A.X.state !== 'running') return; const s = A.bed = A.X.createBufferSource(), g = A.X.createGain(), t = A.X.currentTime; s.buffer = A.song; s.loop = true; s.loopStart = A.drop + 64 * S16; s.loopEnd = A.drop + 128 * S16 - .004; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.8, t + 2.6); s.connect(g); g.connect(A.tune); s.start(t + .05, A.drop + 76 * S16)
}
const alive = () => A && A.kit && A.X.state === 'running'
function strike (buf, gain, when = 0, rate = 1) { if (!alive() || !buf) return; const s = A.X.createBufferSource(), g = A.X.createGain(); s.buffer = buf; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g); g.connect(A.fx); s.start(max(A.X.currentTime, when)) }
function boom (h, best) { // 点中：早到的那一点点等到拍子上再响，听着正好压在拍上
  if (!alive()) return; const at = singing ? T0a + h.at : 0, t = A.X.currentTime; A.low.gain.cancelScheduledValues(t); A.low.gain.setTargetAtTime(0, t, .006); h.cut = true; strike(A.kit[rootOf(h.q.step)], best ? .74 : .5, at > t && at - t < .13 ? at : t)
}
function thin () { // 还没点中的重拍，先把原曲那一下的低音收住；手一到就放开
  if (!alive() || !singing || !tapped) return; const t = A.X.currentTime; for (const h of HITS) { if (h.cut || h.t !== null) continue; const at = T0a + h.at; if (at - t > .3) break; h.cut = true; const g = A.low.gain; g.setTargetAtTime(-26, max(t, at - .03), .007); g.setTargetAtTime(0, max(t, at + .3), .06) }
}
function splashy (good) { if (alive() && good) strike(A.kit.B, .2) } // 云海、窗帘那些没有拍子的地方，手碰到时轻轻应一声
let airAt = 0
function whoosh (k) { // 拨开云的风声
  if (!alive() || k < .06) return; const X = A.X, t = X.currentTime; if (t - airAt < .09) return; airAt = t; if (!A.air) { const n = X.sampleRate, b = X.createBuffer(1, n, n), o = b.getChannelData(0); let a = 0, c = 0; for (let i = 0; i < n; i++) { a += (Math.random() * 2 - 1 - a) * .12; c += (a - c) * .02; o[i] = (a - c) * 2.2 } A.air = b } const s = X.createBufferSource(), g = X.createGain(); s.buffer = A.air; s.playbackRate.value = .8 + .5 * Math.random(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.34 * k, t + .06); g.gain.setTargetAtTime(0, t + .07, .09); s.connect(g); g.connect(A.fx); s.start(t, Math.random() * .4, .6)
}

/* ==================== 故事的钟：跟着音乐走，音乐没出来就自己走 ==================== */
let phase = 'load', zero = 0, singing = false, frames = 0, spent = 0, lateBy = [], loaded = null
const perf = () => performance.now() / 1000
function tick () {
  const p = perf(); if (phase !== 'play') return
  if (singing && A.X.state === 'running' && now < END + .5) { const a = A.X.currentTime - lag() - T0a, e = a - (p - zero); if (abs(e) > .12) zero = p - a; else zero -= e * .05 } // 声音的钟一格一格跳，慢慢靠过去就不抖
  now = p - zero
}
async function go () { // 第一下：先给加载反馈，最多等一小会儿，绝不让弱网卡死在开场画面
  if (phase !== 'wait') return; phase = 'start'; singing = false; const askEl = $('ask').firstChild, origText = askEl.textContent; document.body.classList.add('starting'); askEl.textContent = '正在准备出发…'; try { const wake = A ? limit(A.X.resume().catch(() => {}), 900) : 0; await wake; if (readyAssets) await limit(readyAssets, 3500); if (soundTask) await limit(soundTask, 2800); if (A && A.song && A.X.state === 'running') singing = sing(LEAD) } catch (e) { console.error(e.message || e) } document.body.classList.remove('starting'); document.body.classList.add('go'); askEl.textContent = origText; zero = perf() - LEAD + (singing ? .06 + lag() : 0); now = LEAD; phase = 'play'; drawn = 1; volume()
  // ready/play state transitioned above
}
function join () { if (!A || singing || phase !== 'play' || now > END - 1) return; A.X.resume().then(() => { if (singing || phase !== 'play') return; if (sing(now + .06 + lag())) { singing = true; volume() } }).catch(() => {}) } // 一开始没出来的声音，后来放行了就从半路接上
function again () { hush(); HITS.forEach(h => { h.t = h.up = null; h.full = 0; h.you = false; h.best = false; h.cut = false }); splats = []; marks = []; lateBy = []; tapped = 0; frames = spent = 0; now = LEAD - .01; flash = 0; shown = 0; if (B) wash(); FILM.forEach(S => S.reset && S.reset()); document.body.className = 'ready'; phase = 'wait' }

/* ==================== 点拍 ==================== */
const EARLY = .2, LATE = .19, BEST = .09, median = a => { const b = [...a].sort((x, y) => x - y); return b.length ? b[b.length >> 1] : 0 }, bestOf = () => HITS.filter(h => h.best).length
const spark = h => { flash = h.i === 0 ? .5 : h.q.flash !== undefined ? h.q.flash : h.q.g === 3 ? .28 : h.q.door ? .16 : .1; if (h.best) flash = min(.6, flash * 1.35 + .06) }
function steps (auto) { // 到点了还没人点的重拍：没人玩就自己炸开；有人玩就憋着等一小会儿，真漏了才淡淡地散掉
  for (const h of HITS) { if (h.t !== null || now < h.at) continue; const full = auto(h); if (!full && now < h.at + GRACE + .03) continue; h.t = full ? h.at : now; h.full = full ? 1 : 0; h.w0 = 1; fire(h, full ? 1 : .3); if (full) spark(h); else if (phase === 'play' && !STILL) judge(h, 'miss') }
}
function tap (e) {
  const p = perf(), stamp = e.timeStamp / 1000, when = (abs(stamp - p) < .5 ? stamp : p) - zero, bias = lateBy.length > 3 ? clamp(median(lateBy), -.1, .14) * .8 : 0
  let h = null, d = 0; for (const x of HITS) { const v = when - bias - x.at; if (v < LATE && v > -.42 && !x.you) { h = x; d = v; break } } // 离手指最近、还没点过的那一拍
  if (!h || h.stop !== last.i || (h.t !== null && now - h.t > .2)) { if (window.__log) console.log('stray tap at', when.toFixed(3)); return free_(e, .4) }
  if (d < -EARLY) { if (window.__log) console.log('early tap', h.i, Math.round(d * 1000)); return } // 圈还远着呢，不算，也不罚
  tapped++; h.you = true; lateBy.push(when - h.at); if (lateBy.length > 24) lateBy.shift(); if (window.__log) console.log('tap', h.i, Math.round((when - h.at) * 1000)); h.best = abs(d) <= BEST; boom(h, h.best); try { navigator.vibrate && navigator.vibrate(h.best ? 28 : 14) } catch (_) {}
  if (h.t === null) { h.w0 = wind(h); h.t = now; h.full = 1 } else { h.up = now; h.full = 1 } fire(h, h.best ? 1.25 : 1); spark(h); judge(h, h.best ? 'best' : 'good')
}
function free_ (e, k = 1) { // 没踩在拍子上、或者演完以后：手指底下溅一小把颜色
  const L = last && last.L; if (!L) return; const x = e.clientX / CW * 2 - 1, y = 1 - e.clientY / CH * 2, c = L.cam, d = V.norm([0, 1, 2].map(i => c[i] * x * L.tan[0] + c[3 + i] * y * L.tan[1] - c[6 + i])), hs = last.stop.sc.hits.filter(h => h.cols); burst(V.add(L.eye, V.mul(d, 26)), 5 * k + 1.5, 90 * k + 20 | 0, 30 * k | 0, hs.length ? hs[(tapped + frames) % hs.length].cols : ['#ffd23f', '#ff8a3c', '#fff3d6'], now, [0, 0, 0], 26); splashy(.4)
}

/* ==================== 每一帧 ==================== */
let flare = 0, seen = 0, slow = 16, late = 0, held = 0, was = null, fixed = false
function frame (t) {
  requestAnimationFrame(frame); if (document.hidden || !innerWidth) { held = 0; return }
  const gap = held ? t - held : 0; held = t; if (!gap) return; const dt = min(.1, gap / 1000); wall += dt; if (phase !== 'play') drawn = min(1, drawn + dt / 1.9)
  tick(); const S = last && last.stop.sc; wet += dt * (S && S.still ? 1 - S.still(now - last.stop.zero) : 1); if (phase === 'play') { frames++; spent += gap; steps(h => !tapped); thin(); keepUp() } haul(phase === 'play' ? 2.5 : 9)
  flare *= exp(-dt * 5); flash *= exp(-dt * 11); if (flash < .004) flash = 0
  if (++seen > 20) { slow = mix(slow, min(gap, 120), .06); late = mix(late, gap > 24 ? 1 : 0, .06); if (!fixed && slow > 23 && late > .55) { if (was && slow > was.slow * .93) { quality = was.q; fixed = true } else { was = { slow, q: quality }; quality = max(.5, quality * .8); if (quality <= .5) fixed = true } seen = 0; slow = 16; late = 0; resize() } }
  if (innerWidth !== CW || innerHeight !== CH) resize()
  hints(); if (S && phase === 'play') { drift(S, dt); if (last.spark) embers(last.spark, dt, hypot(...V.sub(last.spark, last.L.eye)), last.hot) } if (S && S.live) S.live(now - last.stop.zero, dt); if (phase === 'wait' && WARM.length && last && last.q) rehearse(WARM.shift()); render()
}
const WARM = ['wipe', 'text', 'scroll', 'glare', 'ice'] // 换景用的着色器，等着点的时候悄悄先画一遍，真用到时就不卡
function rehearse (k) {
  if (k === 'ice') { if (!ICE.vao) cutIce(W / H); snap(); gl.enable(gl.BLEND); cracks(0); shards(9); return }
  const S = last.stop.sc, off_ = [-W * 2, -H * 2, W, H]; begin(); world(S, last.L, last.q); veil(S, last.L, { ...last.q, scroll: k === 'scroll' ? { t: paintT, box: off_, k: [0, 0, 0, 0], at: [9, 9], c: [1, 1, 1] } : null, covers: k === 'wipe' || k === 'text' || k === 'scroll' ? [] : [{ kind: k, t: -.01 }], text: k === 'text' ? { t: paintT, box: off_, a: 1, c: [1, 1, 1] } : null, wipe: k === 'wipe' ? { t: paintT, thick: 1, sea: WHITE5 } : null })
}
function keepUp () { const k = curStop().i; for (let j = k; j <= min(k + 3, STOPS.length - 1); j++) ask(j); for (let j = 2; j < k; j++) if (STOPS[j].sc.ready && since(DOORS[k - 1]) > 1.5) free(STOPS[j].sc) } // 提前三站搭好，走过的站拆掉；开头两站一直留着，方便重看
let saying = ''
function hint (s) { if (s === saying) return; saying = s; if (s) $('hint').firstChild.textContent = s; $('hint').classList.toggle('on', !!s) }
function hints () { if (phase !== 'play') return hint(''); const S = last && last.stop.sc; hint(now > LEAD + .7 && now < HITS[2].at && lateBy.length < 4 && bestOf() < 2 ? '红圈合到白圈上的那一下，点屏幕' : S && S.say ? S.say(now - last.stop.zero) : '') }
addEventListener('pointerdown', e => { if (e.target.closest && e.target.closest('button')) return; if (phase === 'wait') { flare = 1; return } if (phase !== 'play') return; const S = last && last.stop.sc; if (S && S.down && S.down(e, now - last.stop.zero)) return; now > END + .4 ? free_(e) : tap(e) })
addEventListener('pointermove', e => { const S = phase === 'play' && last && last.stop.sc; if (S && S.move) S.move(e, now - last.stop.zero) })
for (const k of ['pointerup', 'pointercancel']) addEventListener(k, e => { const S = phase === 'play' && last && last.stop.sc; if (S && S.lift_) S.lift_(e, now - last.stop.zero) })
for (const k of ['pointerup', 'touchend', 'click']) addEventListener(k, e => { if (e.target.closest && e.target.closest('button')) return; if (phase === 'wait') go(); else join() })
$('snd').addEventListener('click', () => { soundOn = !soundOn; volume() }); $('again').addEventListener('click', () => { again(); go() })
document.addEventListener('visibilitychange', () => { if (!A || phase !== 'play') return; document.hidden ? A.X.suspend() : A.X.resume() }); addEventListener('contextmenu', e => e.preventDefault())
addEventListener('pagehide', e => { if (e.persisted) return; try { crew.w && crew.w.terminate(); A && A.X.close(); const x = gl && gl.getExtension('WEBGL_lose_context'); x && x.loseContext() } catch (_) {} }) // 制作页每改一处字就换一个新窗口：旧的当场放手，不占着手机的内存
for (const k of ['touchmove', 'gesturestart']) document.addEventListener(k, e => { if (!(e.target.closest && e.target.closest('button'))) e.preventDefault() }, { passive: false })

/* ==================== 开场 ==================== */
let readyAssets = null, soundTask = null; const limit = (p, ms) => Promise.race([Promise.resolve(p).catch(() => {}), nap(ms)]); const nap = (ms = 0) => new Promise(r => setTimeout(r, ms)), tell = s => { try { if (window.parent !== window) window.parent.postMessage({ tada: s }, '*') } catch (e) {} }
async function open () {
  const T_ = [performance.now()], mark = n => T_.push(n, Math.round(performance.now() - T_[0])), look = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4))
  hire(); ask(0); ask(1); await nap(); tools(); mark('tools'); resize(); B = dabBox(); soundTask = band(); while (!STOPS[0].sc.ready) { haul(40); await nap(4); if (crew.w && !crew.heard && performance.now() - T_[0] > 9000) alone() } mark('harbour'); again(); drawn = 0; render(); look(); mark('first'); tell('ready')
  document.body.classList.add('ready'); requestAnimationFrame(frame); readyAssets = (async () => { const t1 = performance.now(); while (!STOPS[1].sc.ready && performance.now() - t1 < 5000) { haul(14); await nap(8) } mark('bund'); await limit(document.fonts.load('40px "Tada Hand"', toName + message + fromName + homeTitle + homeTo + homeMessage + homeFrom), 2200); inkDecals(); await nap(16); if (typeof FUJI !== 'undefined') skyLetter(); await nap(16); if (typeof HOME !== 'undefined') homeWords(); mark('words'); document.fonts.ready.then(() => { SKYTEXT.key = ''; HOMETEXT.key = ''; if (typeof FUJI !== 'undefined') skyLetter(); if (typeof HOME !== 'undefined') homeWords() }).catch(() => {}) })(); loaded = (async () => {
    await readyAssets; await limit(soundTask, 15000); mark('song'); await stock(); mark('stock'); if (window.__log) console.log('opening ' + T_.slice(1).join(' ')); for (let k = 2; k < min(5, STOPS.length); k++) ask(k)
  })(); loaded.catch(e => { console.error(e.message || e) })
}
cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => location.reload())
if (window.parent !== window) document.documentElement.classList.add('framed')
if (!STILL && !MODEL) { if (!gl) { $('oops').hidden = false; tell('ready') } else open().catch(e => { console.error(e.stack || e.message || e); $('oops').hidden = false; tell('ready') }) }
