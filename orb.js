const cars = { COLORS: {}, make() {}, studio: () => ({ draw() {} }) }; // pas de voitures sur le téléphone
// Le noyau : cœur lumineux, anneaux, étincelles et rubans, dessinés par la carte graphique (WebGL2).
// orb.set({ mode, level }) : mode = idle | listen | think | speak, level = 0..1 (micro ou voix).
const orb = (() => {
  const cv = document.getElementById('orb'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  const gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  // Par mode : vitesse, ampleur des rubans, éclat, étincelles, halo des bords, liseré, part de couleur chaude (rubans, bords)
  const MODES = {
    idle: [0.35, 0, 0.62, 0.45, 0, 0, 0, 0],
    listen: [0.8, 0.5, 0.95, 0.8, 0.75, 0.6, 1, 0],
    think: [2.1, 0, 1.05, 1.25, 0.16, 1, 0, 1],
    speak: [0.9, 0.95, 1.1, 0.85, 0.42, 0.7, 0, 1],
  };
  let asleep = false, mode = 'idle', level = 0, lv = 0, cur = [...MODES.idle], dim = 1, dimTo = 1, t = 20, spin = 0, fly = 0, speed = 0;
  let cool = [0.3, 0.72, 1], warm = [1, 0.69, 0.16];
  const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255].map((v) => (v / 255) ** 1.6); };
  const api = {
    color(a, b) { cool = rgb(a); if (b) warm = rgb(b); },
    pause(v) { asleep = v; }, work() {}, async travel(_dir, swap) { swap(); }, get view() { return null; }, mark() { return null; },
    set(s) { if (s.mode) { mode = s.mode; document.body.dataset.mode = mode; if (mode === 'idle' || mode === 'think') level = 0; } if (s.level != null) level = s.level; },
    dim(v) { dimTo = v; },
    async planet() { return false; }, async car() { return false; }, doors() { return false; }, get vehicle() { return null; }, get body() { return ''; }, async show() { return false; }, marks() {}, drag() {}, fling() {}, zoom() {}, pick() { return null; }, at() { return null; }, get place() { return null; },
    get mode() { return mode; },
  };
  if (!gl) { cv.classList.add('flat'); return api; } // pas de carte graphique : simple halo en CSS

  const HEAD = `#version 300 es
precision highp float;
uniform vec2 size, mid; uniform float R, T, spin, lv, wave, glow, spark; uniform vec3 cool, warm; uniform float hot;
float hash(float n){return fract(sin(n*127.1)*43758.5453);}
float hash2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x),mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+17.;a*=.5;}return s;}
vec4 place(vec2 p){return vec4((mid+p*R)/size*2.-1.,0,1);}
`;
  const FULL = '#version 300 es\nout vec2 uv;void main(){vec2 p=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;uv=p;gl_Position=vec4(p*2.-1.,0,1);}';
  const program = (vs, fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    gl.linkProgram(p); const u = {};
    for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
    return { p, u };
  };

  // Cœur et anneaux
  const core = program(HEAD + `out vec2 p;void main(){p=vec2(gl_VertexID&1,gl_VertexID>>1)*4.4-2.2;gl_Position=place(p);}`, HEAD + `
in vec2 p;out vec4 o;uniform float hide,pale;
float band(float r,float at,float w){float a=fwidth(r)*1.1;return 1.-smoothstep(w,w+a,abs(r-at));}
// Anneau découpé en segments inégaux qui tournent
float dash(float a,float n,float s,float k){float x=(a/6.28318+s*spin)*n,i=floor(x),f=fract(x);float keep=step(k,hash(mod(i,n)+n*3.1));return keep*smoothstep(0.,.06,f)*smoothstep(1.,.9,f);}
void main(){
  float r=length(p),a=atan(p.y,p.x)+3.14159;vec3 c=vec3(0);
  vec3 ice=mix(cool,vec3(1),pale-.33*hide*pale/.55);
  // matière à l'intérieur : filaments étirés
  float cs=cos(T*.05),sn=sin(T*.05);vec2 q=mat2(cs,-sn,sn,cs)*p;
  float warp=fbm(q*2.2+T*.12);float n=fbm(vec2(q.x*2.4,q.y*8.)+warp*2.6+vec2(T*.16,0));
  float fil=pow(1.-abs(2.*n-1.),7.);
  float in1=smoothstep(.93,.5,r);
  c+=ice*fil*in1*(.85+.8*lv)*glow;
  c+=cool*in1*(.05+.07*warp)*glow;
  // cœur, légèrement écrasé
  float rc=length(p*vec2(.82,1.12));
  c+=mix(vec3(1),ice,.25)*(exp(-rc*rc*(15.-5.*lv))*.55*(.45+.9*n)+exp(-rc*rc*60.)*1.5)*glow*(.85+.35*lv);
  // anneaux fins
  c+=ice*band(r,.44,.003)*dash(a,26.,.05,.2)*.5;
  c+=ice*band(r,.56,.006)*dash(a,60.,-.03,.35)*.55;
  c+=ice*band(r,.66,.002)*.4;
  c+=ice*band(r,.735,.018)*dash(a,120.,.02,.45)*.42;
  c+=ice*band(r,.80,.002)*.55;
  c+=ice*band(r,.865,.012)*dash(a,44.,-.045,.4)*.5;
  c+=ice*band(r,.925,.002)*.5;
  // anneau principal
  float d=abs(r-1.-.018*lv*sin(a*3.+T*3.));
  c+=mix(ice,vec3(1),.4)*(1.-smoothstep(.010,.022,d))*1.5*glow;
  c+=cool*exp(-d*16.)*.55*glow;
  c*=1.-hide;// la Terre prend la place du cœur ; la couronne autour reste
  // couronne extérieure
  c+=ice*band(r,1.10,.002)*.30;
  c+=ice*band(r,1.135,.014)*dash(a,90.,.035,.55)*.34;
  c+=ice*band(r,1.20,.002)*dash(a,12.,-.02,.4)*.45;
  // repères chauds
  c+=warm*band(r,1.20,.012)*dash(a,14.,-.02,.80)*1.1;
  c+=warm*band(r,.80,.016)*dash(a,30.,.03,.93)*1.2*(1.-hide);
  o=vec4(c,1);
}`);
  // Un astre : sa carte, sa lumière, son atmosphère, ses anneaux. kind : 0 planète, 1 Terre (nuages, mer, villes), 2 Soleil.
  // « show » le fait apparaître morceau par morceau.
  const globe = program(HEAD + `uniform float ext;out vec2 p;void main(){p=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*ext;gl_Position=place(p);}`, HEAD + `
in vec2 p;out vec4 o;uniform sampler2D dayMap,nightMap;uniform float ext,show,turn,tilt,kind,ring,airy,gain,near,pitch,reach,open_;uniform vec3 sun,air;
vec2 at(vec3 n,float a){float lon=atan(n.x,n.z)+a;return vec2(lon/6.28318+.5,.5-asin(clamp(n.y,-1.,1.))/3.14159);}
// Anneaux : bandes C, B, A séparées par la division de Cassini, et fines stries
float band(float d){float a=smoothstep(1.23,1.28,d)*.28;a=mix(a,.92,smoothstep(1.50,1.56,d));a*=1.-.93*smoothstep(1.94,1.96,d)*smoothstep(2.04,2.02,d);a=mix(a,min(a,.62),smoothstep(2.02,2.04,d));
  return a*smoothstep(2.28,2.25,d)*(.72+.28*noise(vec2(d*46.,3.)))*(.8+.2*noise(vec2(d*130.,9.)));}
void main(){
  float r=length(p),px=max(fwidth(p.x),fwidth(p.y));vec3 c=vec3(0);float alpha=0.;
  float cs=cos(tilt),sn=sin(tilt);
  if(r<1.+px){
    vec3 n=vec3(p,sqrt(max(0.,1.-r*r)));
    vec3 g=vec3(cs*n.x+sn*n.y,-sn*n.x+cs*n.y,n.z);
    if(ring>.5){float t=open_;g=vec3(g.x,cos(t)*g.y+sin(t)*g.z,-sin(t)*g.y+cos(t)*g.z);}
    float pc=cos(pitch),ps=sin(pitch);g=vec3(g.x,pc*g.y+ps*g.z,-ps*g.y+pc*g.z);
    vec2 uv=at(g,turn);
    // Dérivées prises sans le saut à 180°, sinon une couture apparaît
    vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
    vec3 s,day=pow(textureGrad(dayMap,uv,dx,dy).rgb,vec3(1.9))*gain;
    float l=dot(n,sun),lit=smoothstep(-.12,.35,l),rim=pow(1.-n.z,2.6);
    if(kind>1.5){
      vec2 q=vec2(fbm(g.xy*4.+T*.05),fbm(g.yx*4.-T*.04))-.5;
      s=pow(textureGrad(dayMap,uv+q*.035,dx,dy).rgb,vec3(1.3))*vec3(1.5,1.15,.8)*(1.05+.35*lv);
      s+=vec3(1.,.55,.15)*rim*.8+vec3(1.,.8,.4)*pow(n.z,3.)*.22;
    }else if(kind>.5){
      vec2 cv=at(g,turn*1.12);vec3 m=textureGrad(nightMap,uv,dx,dy).rgb;
      float cloud=textureGrad(nightMap,cv,dx,dy).b,shade=textureGrad(nightMap,cv+vec2(.004,.003),dx,dy).b,sea=smoothstep(.4,.7,m.g);
      cloud*=1.-.96*near;shade*=1.-near;
      day*=1.+near*(fbm(uv*vec2(1400.,700.))-.47)*.5*(1.-sea); // de près, un grain léger remplace le détail que la carte n'a pas
      day=mix(day,day*vec3(.75,.95,1.25)+vec3(.0,.012,.035),sea);
      s=day*(1.-.45*shade*(1.-cloud));
      float spec=pow(max(0.,dot(reflect(-sun,n),vec3(0,0,1))),40.)*sea*(1.-cloud);
      s=mix(s,vec3(1.05),cloud*.88)*(.02+1.15*lit*(.35+.65*max(l,0.)));
      s+=vec3(1.,.93,.78)*spec*.42*lit*(1.-.93*near);
      s+=vec3(1.,.68,.30)*pow(m.r,1.3)*1.7*(1.-smoothstep(-.15,.12,l))*(1.-cloud*.7);
    }else s=day*(.025+1.2*smoothstep(-.08,.30,l)*(.30+.70*max(l,0.)));
    if(ring>.5){ // ombre des anneaux sur Saturne
      vec3 N=vec3(-sn*cos(open_),cs*cos(open_),sin(open_));float k=-dot(N,n)/dot(N,sun);
      if(k>0.)s*=1.-.75*band(length(n+sun*k));
    }
    if(kind<1.5)s+=air*airy*rim*(.18+1.05*smoothstep(-.35,.5,l))*(1.+.8*lv);
    // Apparition : la surface se révèle depuis des taches, avec un liseré brûlant
    float k=fbm(g.xy*3.+g.z*2.)*.75+.25*(1.-r)+.08,cutoff=1.15-show*1.25,seen=smoothstep(cutoff,cutoff+.03,k),burn=smoothstep(.10,0.,abs(k-cutoff))*(1.-show*show);
    s*=mix(1.,.13+.87*smoothstep(2.1,.95,length(gl_FragCoord.xy-mid)/reach),near); // le pays reste éclairé, le tour s'assombrit pour garder le texte lisible
    alpha=smoothstep(1.+px,1.-px,r)*seen;c=s*alpha+mix(cool,warm,.35)*burn*1.6*smoothstep(1.,.96,r);
  }
  float far=max(0.,r-1.),edge=smoothstep(0.,2.*px,r-1.+px);
  if(kind>1.5){
    float a=atan(p.y,p.x),rays=.65+.7*fbm(vec2(a*2.6,far*1.2-T*.18))*fbm(vec2(a*7.+3.,T*.1));
    c+=(vec3(1.,.62,.22)*exp(-far*4.2)*.85*rays+vec3(1.,.36,.08)*exp(-far*1.7)*.24)*edge*show*(1.+1.1*lv)*smoothstep(ext,ext*.6,r);
  }else{
    float side=.30+.70*smoothstep(-.6,.7,dot(p/max(r,.001),normalize(sun.xy+vec2(.0001))));
    c+=air*airy*edge*(exp(-far*20.)*.75+exp(-far*5.5)*.20)*side*show*(1.+1.5*lv);
  }
  if(ring>.5){
    vec3 N=vec3(-sn*cos(open_),cs*cos(open_),sin(open_));if(abs(N.z)<.02)N.z=.02;float z=-dot(N.xy,p)/N.z;vec3 q=vec3(p,z);float d=length(q);
    if(r>1.||z>0.){
      float a=band(d)*smoothstep(0.,.9,show),k=dot(q,sun);
      float dark=k<0.&&length(q-sun*k)<1.?.10:1.;
      vec3 col=mix(vec3(.62,.50,.36),vec3(1.,.90,.72),noise(vec2(d*30.,1.)))*(.55+.3*lv)*dark;
      c=mix(c,col,a);alpha=max(alpha,a);
    }
  }
  o=vec4(c,alpha);
}`);
  // Frontières du pays montré : des traits de lumière posés sur le globe
  const border = program(HEAD + `layout(location=0) in vec2 ll;uniform float turn,tilt,pitch;uniform vec2 nudge;out float v;
void main(){float a=ll.x-turn;vec3 g=vec3(cos(ll.y)*sin(a),sin(ll.y),cos(ll.y)*cos(a));
float pc=cos(pitch),ps=sin(pitch),cs=cos(tilt),sn=sin(tilt);g=vec3(g.x,pc*g.y-ps*g.z,ps*g.y+pc*g.z);
vec2 q=vec2(cs*g.x-sn*g.y,sn*g.x+cs*g.y);v=g.z;gl_Position=vec4((mid+q*R+nudge)/size*2.-1.,0,1);}`, HEAD + 'in float v;out vec4 o;uniform float show;void main(){if(v<.02)discard;o=vec4(mix(cool,vec3(1),.45)*show*(.85+.35*sin(T*2.2)+lv),0);}');
  // Repère d'une ville : un point et des ondes
  const pin = program(HEAD + 'out vec2 p;void main(){p=(vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.)*.34;gl_Position=place(p);}', HEAD + `in vec2 p;out vec4 o;uniform float show;
void main(){float r=length(p),w=fwidth(r)*1.3,s=0.;for(int i=0;i<2;i++){float k=fract(T*.45+float(i)*.5);s+=smoothstep(w,0.,abs(r-k*.30)-.002)*(1.-k);}
s+=smoothstep(.026+w,.026,r)*1.6+exp(-r*r*900.)*.8;o=vec4(mix(warm,vec3(1),.35)*s*show*1.3,0);}`);
  // Orbites : une fine ellipse par planète, plus claire derrière elle
  const path = program(HEAD + `uniform vec2 orbit;uniform float roll,from,head;out float a;
void main(){float v=(from+float(gl_VertexID)/96.)*3.14159,cs=cos(roll),sn=sin(roll);vec2 e=vec2(cos(v)*orbit.x,sin(v)*orbit.y);
gl_Position=vec4((mid+vec2(cs*e.x-sn*e.y,sn*e.x+cs*e.y))/size*2.-1.,0,1);a=fract((head-v)/6.28318);a=.16+.55*pow(1.-a,5.);}`, HEAD + 'in float a;out vec4 o;uniform float show;void main(){o=vec4(mix(cool,vec3(1),.35)*a*show*.55,0);}');
  // Rubans : nappes de lignes entre un anneau et une forme qui ondule
  const ribbon = program(HEAD + `uniform vec2 count;out vec4 c;
void main(){
  float a=float(gl_VertexID)/count.x*6.28318,k=floor(float(gl_InstanceID)/count.y),u=mod(float(gl_InstanceID),count.y)/(count.y-1.);
  float ph=k*2.3,s=T*(.75+.13*k)*(mod(k,2.)*2.-1.);
  float d=sin(a*2.+s+ph+u*1.1)*.52+sin(a*3.-s*.8+ph*1.7+u*.8)*.30+sin(a+s*.5+ph)*.28;
  float amp=wave*(.32+1.05*lv);
  float inner=1.06+amp*.10*sin(a*2.-s*.6+ph),outer=1.08+amp*(.56+.52*d);
  float r=mix(inner,outer,u);
  gl_Position=place(vec2(cos(a),sin(a))*r);
  float edge=pow(abs(u*2.-1.),6.);
  vec3 col=mix(mix(cool,vec3(1),.22),warm,hot);
  c=vec4(col*(.16+.95*edge)*smoothstep(0.,.12,wave)*(.75+.6*lv),1);
}`, '#version 300 es\nprecision mediump float;in vec4 c;out vec4 o;void main(){o=c;}');
  // Étincelles : petits traits projetés autour de l'anneau ; quelques poussières plus loin
  const sparks = program(HEAD + `out vec4 c;
void main(){
  float i=float(gl_VertexID>>1),e=float(gl_VertexID&1),h=hash(i),h2=hash(i+91.7),h3=hash(i*1.7+7.);
  bool far=h3>.9;float a=h*6.28318+spin*(.10+.2*h2)*(far?.15:1.);
  float life=fract(T*(far?.012:.05+.12*h2)+h2);
  float r=far?1.3+life*2.4:1.03+pow(life,1.6)*(.42+.35*h3)*(.8+wave*.9+lv*.5);
  float len=far?.008:.012+.055*h*h*spark;
  vec2 dir=vec2(cos(a),sin(a));gl_Position=place(dir*(r+e*len));
  float fade=smoothstep(0.,.12,life)*(1.-life);
  vec3 col=mix(mix(cool,vec3(1),.6),warm,step(.93-hot*.35,h2));
  c=vec4(col*fade*spark*(far?.7:1.15),1);
}`, '#version 300 es\nprecision mediump float;in vec4 c;out vec4 o;void main(){o=c;}');
  const blur = program(FULL, '#version 300 es\nprecision mediump float;in vec2 uv;out vec4 o;uniform sampler2D src;uniform vec2 dir;void main(){vec3 s=texture(src,uv).rgb*.227;s+=(texture(src,uv+dir*1.385).rgb+texture(src,uv-dir*1.385).rgb)*.316;s+=(texture(src,uv+dir*3.231).rgb+texture(src,uv-dir*3.231).rgb)*.0703;o=vec4(s,1);}');
  // Assemblage : lumière diffuse, halo des bords, tons
  const final = program(FULL, HEAD + `in vec2 uv;out vec4 o;uniform sampler2D scene,b1,b2;uniform float dim,halo,rim,edgeHot,px;
void main(){
  vec3 c=texture(scene,uv).rgb+texture(b1,uv).rgb*.5+texture(b2,uv).rgb*.75;c*=dim;
  vec2 f=uv*size,e=min(f,size-f);float m=min(size.x,size.y),d=min(e.x,e.y)/m;
  float n=fbm(f/m*3.2+vec2(T*.10,-T*.07));
  float corner=exp(-length(e)/m*3.4);
  float g=smoothstep(.05+.17*n+.14*corner,0.,d)*(.55+.6*n);
  vec3 ec=mix(mix(cool,cool*.5+.5,.25),warm,edgeHot);
  c+=ec*(g*halo*(.75+.5*lv)*1.25+smoothstep(3.*px,0.,min(e.x,e.y))*rim*.9);
  c=vec3(.012,.014,.018)+1.-exp(-c*1.35);
  c+=(hash2(f+fract(T))-.5)/255.;
  o=vec4(pow(c,vec3(.88)),1);
}`);
  // Voyage dans l'espace : les étoiles naissent au loin, foncent vers nous et sortent de l'écran. « trail » : traînées, selon la vitesse
  const SKY = HEAD + `uniform float px,dim,fly,trail,slid,gust;uniform vec2 ball;out vec3 c;out float big;
void main(){
  float i=TRAIL?float(gl_VertexID>>1):float(gl_VertexID),end=TRAIL?float(gl_VertexID&1):0.;
  float way=hash(i+3.3)+fly*(.75+.5*hash(i*1.9+5.)),lap=floor(way),z=1.-fract(way)*.95;
  float s=i+lap*61.7,h2=hash(s*1.3+51.),h3=hash(s*2.1+17.),m=pow(h3,9.);
  vec2 at=(vec2(fract(hash(s*.7+29.)-slid),hash(s*1.1+83.))-.5)*size*1.15;at.x+=end*gust*size.x*.055; // de côté, les étoiles proches filent plus vite
  vec2 p=at/(z+end*trail*z);float d=length(mid+p-ball);
  gl_Position=vec4((mid+p)/size*2.-1.,0,1);
  float near=1./z-1.;
  big=step(.72,m);
  gl_PointSize=px*min(26.,1.6+1.3*m+min(near,7.)*.42+big*(9.+12.*(m-.72)/.28+near*1.6));
  float show=smoothstep(1.,.86,z)*smoothstep(.05,.09,z),tw=.8+.2*sin(T*(.5+1.9*h2)+h3*40.);
  vec3 col=h2>.93?mix(warm,vec3(1),.45):mix(cool,vec3(1),.45+.5*h3);
  c=col*(.24+.55*h3*h3+.5*m+.35*big+min(near,5.)*.13)*tw*show*smoothstep(1.12,1.75,d/R)*mix(.35,1.,dim);
  if(TRAIL)c*=mix(.75,0.,end)*max(smoothstep(.02,.16,trail),smoothstep(.02,.5,abs(gust)));
}`;
  const trails = program(SKY.replaceAll('TRAIL', 'true'), '#version 300 es\nprecision highp float;in vec3 c;out vec4 o;void main(){o=vec4(c,1);}');
  const stars = program(SKY.replaceAll('TRAIL', 'false'), `#version 300 es
precision highp float;in vec3 c;in float big;out vec4 o;
void main(){
  vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);
  float dot_=smoothstep(1.,.1,r);
  float ray=1.2*exp(-r*60.)+.16*exp(-r*7.)+.5*exp(-abs(q.x)*22.-abs(q.y)*4.)+.5*exp(-abs(q.y)*22.-abs(q.x)*4.);
  o=vec4(c*mix(dot_,ray*(1.-r*.5),big),1);
}`);
  gl.bindVertexArray(gl.createVertexArray());
  const half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
  const target = () => ({ tex: gl.createTexture(), fb: gl.createFramebuffer(), w: 0, h: 0 });
  const scene = target(), A = target(), B = target(), C = target(), D = target();
  function fit(o, w, h) {
    if (o.w === w && o.h === h) return; o.w = w; o.h = h;
    gl.bindTexture(gl.TEXTURE_2D, o.tex);
    half ? gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null) : gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
    gl.bindFramebuffer(gl.FRAMEBUFFER, o.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, o.tex, 0);
  }
  const into = (o) => { gl.bindFramebuffer(gl.FRAMEBUFFER, o ? o.fb : null); gl.viewport(0, 0, o ? o.w : cv.width, o ? o.h : cv.height); };
  const bind = (o, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, o.tex); };
  // Espace Code : la sphère nue, d'une autre couleur, posée à un endroit de la page. job : { x, y, r (pixels), dim, tint }, null pour revenir
  let job = null; const spot = { k: 0, x: 0, y: 0, r: 0 };
  api.work = (j) => { if (j && !job) { Object.assign(spot, { x: j.x, y: j.y, r: j.r }); dim = Math.max(j.dim, 0.5); } else if (!j && job) dim = dimTo; job = j && { ...j, tint: j.tint.map(rgb) }; if (j) aura = job.tint; };
  // Voyage de côté entre deux vues : ce qui est affiché sort d'un bord, les étoiles filent, la suite arrive par l'autre. dir : 1 vers la droite
  let trip = null, slid = 0, gust = 0, aside = 0; const TRIP = 1500;
  api.travel = (dir, swap) => new Promise((done) => {
    if (calm.matches) { swap(); return done(); }
    trip = { dir, t0: performance.now() }; setTimeout(swap, TRIP * 0.46); setTimeout(() => { trip = null; aside = gust = 0; done(); }, TRIP);
  });
  function glide(dt) { // aside : décalage de la scène, en largeurs d'écran ; gust : vitesse des étoiles
    if (!trip) return; const k = Math.min(1, (performance.now() - trip.t0) / TRIP), a = k / 0.46, b = Math.min(1, (k - 0.46) / 0.54);
    aside = a < 1 ? -trip.dir * 1.15 * a ** 2.6 : trip.dir * 1.15 * (1 - b) ** 2.6; gust = trip.dir * Math.sin(Math.PI * k) ** 2 * 1.5; slid += gust * dt;
  }
  function use({ p, u }, W, H, unit) {
    gl.useProgram(p); const [, wave, glow, spark, , , hot] = cur;
    gl.uniform2f(u.size, W, H); job ? gl.uniform2f(u.mid, spot.x * ratio + aside * W, H - spot.y * ratio) : gl.uniform2f(u.mid, W / 2 + aside * W, H * 0.5); gl.uniform1f(u.R, unit); gl.uniform1f(u.T, t); gl.uniform1f(u.spin, spin); gl.uniform1f(u.lv, lv);
    gl.uniform1f(u.wave, wave); gl.uniform1f(u.glow, glow); gl.uniform1f(u.spark, spark); gl.uniform1f(u.hot, hot); gl.uniform3fv(u.cool, aura[0]); gl.uniform3fv(u.warm, aura[1]);
  }
  function soften(from, a, b, w, h, spread) {
    fit(a, w, h); fit(b, w, h); gl.useProgram(blur.p); gl.uniform1i(blur.u.src, 0);
    for (const [src, dst, x, y] of [[from, a, spread, 0], [a, b, 0, spread]]) { into(dst); bind(src, 0); gl.uniform2f(blur.u.dir, x / w, y / h); gl.drawArrays(gl.TRIANGLES, 0, 3); }
  }

  // ---------- système solaire ----------
  // La planète choisie prend la place du noyau, les autres tournent autour. Changer de planète emballe toutes les orbites,
  // la nouvelle fonce vers le centre pendant que l'ancienne repart sur son orbite.
  // couleurs de l'aura (principale, seconde), taille au centre, taille en orbite, inclinaison, vitesse de rotation, air (couleur, force), éclat, orbite (rang, vitesse)
  const BODIES = {
    soleil: { tint: ['#ff8a1f', '#ffa62e'], big: 0.86, small: 0, tilt: 0.13, day: 0.05, air: [1, 0.6, 0.2], airy: 1, gain: 1, kind: 2, ext: 2.6 },
    mercure: { tint: ['#b7a79d', '#e8dcd2'], big: 0.9, small: 0.085, tilt: 0, day: 0.06, air: [0.7, 0.65, 0.6], airy: 0.35, gain: 1.6, rank: 0, year: 0.42 },
    venus: { tint: ['#ff9f2e', '#ffd98a'], big: 0.98, small: 0.125, tilt: 0.05, day: -0.05, air: [1, 0.72, 0.35], airy: 0.8, gain: 1.35, rank: 1, year: 0.33 },
    terre: { tint: ['#3f9bff', '#86e6ff'], big: 1.02, small: 0.135, tilt: 0.409, day: 0.16, air: [0.22, 0.5, 1], airy: 1, gain: 1.55, kind: 1, rank: 2, year: 0.27 },
    mars: { tint: ['#ff5a2c', '#ffa477'], big: 0.94, small: 0.105, tilt: 0.44, day: 0.15, air: [1, 0.5, 0.28], airy: 0.45, gain: 1.75, rank: 3, year: 0.22 },
    jupiter: { tint: ['#e5a56a', '#ffdcb0'], big: 1.06, small: 0.3, tilt: 0.054, day: 0.3, air: [0.9, 0.7, 0.5], airy: 0.35, gain: 0.95, rank: 4, year: 0.15 },
    saturne: { tint: ['#eeb452', '#ffe3a3'], big: 0.72, small: 0.2, tilt: -0.3, day: 0.28, air: [1, 0.85, 0.6], airy: 0.3, gain: 0.88, ring: 1, rank: 5, year: 0.12, ext: 2.35 },
    uranus: { tint: ['#5fe3e6', '#c4ffff'], big: 0.98, small: 0.17, tilt: 1.7, day: -0.14, air: [0.45, 0.9, 1], airy: 0.7, gain: 0.95, rank: 6, year: 0.095 },
    neptune: { tint: ['#335fff', '#86a8ff'], big: 0.98, small: 0.165, tilt: 0.49, day: 0.15, air: [0.2, 0.4, 1], airy: 0.9, gain: 1.6, rank: 7, year: 0.08 },
    lune: { tint: ['#b9c4d6', '#ffffff'], big: 0.94, small: 0.045, tilt: 0.03, day: 0.05, air: [0.7, 0.75, 0.85], airy: 0.35, gain: 0.92, moon: true },
  };
  const NAMES = Object.keys(BODIES), LIGHT = [-0.70, 0.38, 0.55].map((v) => v / Math.hypot(0.70, 0.38, 0.55));
  NAMES.forEach((n, i) => Object.assign(BODIES[n], { f: 0, turn: n === 'terre' ? 0.55 : i, angle: i * 2.4 + 0.6 }));
  const ease = (x) => x * x * (3 - 2 * x), mix = (a, b, x) => a + (b - a) * x;
  let ratio = 1, maps = null, loading = null, focus = '', sys = 0, sysTo = 0, whirl = 0, sunny = 0, aura = [cool, warm]; // couleurs du moment : celles des réglages, ou celles de la planète au centre
  const SHADES = Object.fromEntries(NAMES.map((n) => [n, BODIES[n].tint.map(rgb)]));
  // Caméra au-dessus de la Terre : near = 0 (planète entière) à 1 (au-dessus du lieu)
  const cam = { near: 0, lat: 0, size: 1, job: null, want: 1 }, hand = { vx: 0, vy: 0, rest: 0, x: 0, y: 0, busy: 0 }, RAD = Math.PI / 180, edges = gl.createVertexArray();
  let goal = null, shapes = null, glowOf = 0, tagOf = 0, held = 'terre'; // held : l'astre que la caméra suit
  const home = gl.createVertexArray(); gl.bindVertexArray(home);
  function outline({ r }) { // contours en petits écarts successifs, en centièmes de degré
    if (shapes) { gl.deleteBuffer(shapes.buf); shapes = null; } if (!r) return;
    const all = [], parts = [];
    for (const q of r) { let x = 0, y = 0; const from = all.length / 2; for (let i = 0; i < q.length; i += 2) { x += q[i]; y += q[i + 1]; all.push(x / 100 * RAD, y / 100 * RAD); } parts.push([from, q.length / 2]); }
    const buf = gl.createBuffer(); gl.bindVertexArray(edges); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(all), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(home);
    shapes = { buf, parts };
  }
  // Villes à montrer : des points et des noms, posés par-dessus le globe
  const board = document.getElementById('map'); let marks = [], drawn = false;
  api.marks = (list) => {
    marks = list.map((m) => { const node = document.createElement('span'), name = document.createElement('b'); name.textContent = m.n; node.append(name); if (m.main || m.title) node.className = m.title ? 'title' : 'main'; return { ...m, node, g: 0 }; });
    board.replaceChildren(...marks.map((m) => m.node));
    for (const m of marks) { m.w = m.node.firstChild.offsetWidth + 14; m.h = m.node.firstChild.offsetHeight; }
  };
  function project(lat, lon, T) { // latitude, longitude -> point de l'écran, et z > 0 si on le voit
    const la = lat * RAD, a = lon * RAD - T.turn, tilt = T.tilt * (1 - cam.near), pc = Math.cos(cam.lat), ps = Math.sin(cam.lat), cs = Math.cos(tilt), sn = Math.sin(tilt);
    const gx = Math.cos(la) * Math.sin(a), g1 = Math.sin(la), g2 = Math.cos(la) * Math.cos(a), gy = pc * g1 - ps * g2;
    return [T.x + (cs * gx - sn * gy) * T.R, T.y + (sn * gx + cs * gy) * T.R, ps * g1 + pc * g2];
  }
  function label(W, H, T) {
    const on = tagOf > 0.02 && marks.length > 0; if (!on && !drawn) return;
    drawn = on; board.style.opacity = on ? tagOf * Math.min(1, dim * 1.2) : 0; if (!on) return;
    const w = W / ratio, h = H / ratio, taken = [];
    for (const m of marks) { // les plus importantes d'abord : une étiquette qui en recouvrirait une autre est cachée, son point reste
      const [px, py, gz] = project(m.y, m.x, T), x = px / ratio, y = h - py / ratio;
      const seen = gz > 0.15 && x > 8 && x < w - 8 && y > 44 && y < h - 118 && !(y < 130 && x < 250) && !(y < 90 && x > w - 460) && !(x > w - 52 && y < 374); m.node.style.display = seen ? '' : 'none'; m.sx = seen ? x : null; m.sy = y; if (!seen) continue;
      const spot = (left) => [left ? x - m.w : x, y - m.h / 2 + 2, left ? x : x + m.w, y + m.h / 2 - 2], ok = (b) => b[0] > 4 && b[2] < w - 4 && !taken.some((t) => b[0] < t[2] && b[2] > t[0] && b[1] < t[3] && b[3] > t[1]);
      const side = !!m.left, left = ok(spot(side)) ? side : ok(spot(!side)) ? !side : side, box = spot(left), free = ok(box); m.left = left; // à droite du point, sinon à gauche
      m.node.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; m.node.classList.toggle('left', left); m.node.classList.toggle('mute', !free); m.hid = !free;
      taken.push(free ? box : [x - 4, y - 4, x + 4, y + 4]);
    }
  }
  async function picture(name) {
    const bmp = await createImageBitmap(new Blob([await window.api.texture(name)]), { colorSpaceConversion: 'none' }), tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB8, gl.RGB, gl.UNSIGNED_BYTE, bmp); bmp.close();
    gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const an = gl.getExtension('EXT_texture_filter_anisotropic'); if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    return { tex };
  }
  // Met un astre au centre ('' : retour au noyau). Renvoie faux si les images ne se chargent pas.
  api.planet = async (name) => { leave(); return centre(name); };
  function leave() {
    goal = null; hand.vx = hand.vy = hand.rest = 0;
    if (cam.near || cam.lat || cam.size !== 1) cam.job = { from: { ...cam }, near: 0, lat: 0, size: 1, t: 0, time: 2.2 };
  }
  function hold(name) { if (held === name) return; held = name; Object.assign(cam, { near: 0, lat: 0, size: 1, want: 1, job: null }); }
  // ---------- voitures ----------
  // La voiture prend la place du noyau : elle se dévoile de l'avant vers l'arrière, et repart de même.
  const TINTS = { noir: '#5f8fd0', blanc: '#a9c8ff', gris: '#86a3c4', argent: '#a5bdd8', marron: '#c98a55', sable: '#d8b477' }, ride = { spec: null, next: null, car: null, show: 0, yaw: 0.6, pitch: 0.2, size: 1, want: 1, wheel: 0, roll: 0, rest: 0, vx: 0, vy: 0, door: 0, doorTo: 0 };
  let shop = null, paste = null;
  let asked = 0; const park = () => { asked++; ride.next = null; ride.spec = null; api.onvehicle?.(null); };
  // spec : { kind, color, seed }. Une nouvelle couleur sur la même voiture s'applique sans la faire disparaître.
  api.car = async (spec) => {
    leave(); await centre('');
    try { shop ||= cars.studio(gl, half); paste ||= program(FULL, '#version 300 es\nprecision highp float;in vec2 uv;out vec4 o;uniform sampler2D src;void main(){vec4 c=texture(src,uv);o=vec4(c.rgb*.5,c.a);}'); } catch (e) { console.error(e); return false; }
    const now = ride.car, mine = asked, set = (tint) => { ride.spec = { ...spec, tint }; api.onvehicle?.(ride.spec); };
    if (now && !spec.again && ride.show > 0.5 && now.kind === spec.kind && now.seed === spec.seed) { now.c.color = spec.color; ride.next = now; set(now.tint); return true; }
    let made; try { made = spec.kind === 'objet' ? { ...await shelf.model(spec.seed) } : cars.make(spec.kind, spec); } catch (e) { console.error(e); return false; } if (mine !== asked) return true;
    made.c = { ...made.c, color: spec.color ?? made.c.color }; ride.doorTo = 0; ride.next = { ...made, kind: spec.kind, seed: spec.seed }; set(made.tint); return true;
  };
  Object.defineProperty(api, 'vehicle', { get: () => ride.spec }); Object.defineProperty(api, 'paintable', { get: () => ride.next?.paintable !== false });
  // Ouvre (vrai) ou ferme les portes. Renvoie faux si ce véhicule n'en a pas.
  api.doors = (v) => { if (!ride.next?.doors?.length) return false; ride.doorTo = v ? 1 : 0; return true; };
  Object.defineProperty(api, 'opened', { get: () => ride.doorTo > 0 });
  function drive(dt) {
    const r = ride; if (r.next !== r.car) { r.want = 1; r.show = Math.max(0, r.show - dt / 0.8); if (!r.show) { r.car = r.next; if (r.car) { r.roll = 14; r.yaw = 0.62; r.pitch = 0.2; r.size = r.want = 1; r.vx = r.vy = 0; r.door = 0; } } } else if (r.car) r.show = Math.min(1, r.show + dt / 1.7);
    if (r.next === r.car && r.show > 0.85) r.door += Math.max(-dt / 1.1, Math.min(dt / 1.4, r.doorTo - r.door)); r.rest = Math.max(0, r.rest - dt); r.yaw += r.vx * dt; r.pitch += r.vy * dt; const k = Math.exp(-dt * 3); r.vx *= k; r.vy *= k; r.size *= Math.exp(Math.log(r.want / r.size) * Math.min(1, dt * 8));
    if (!r.rest) { r.yaw -= dt * 0.28; r.pitch += (0.2 - r.pitch) * Math.min(1, dt * 0.8); } r.pitch = Math.max(0.04, Math.min(1.2, r.pitch)); r.roll *= Math.exp(-dt * 0.9); r.wheel += r.roll * dt;
  }
  const tintOf = (c) => rgb(TINTS[c] || cars.COLORS[c] || (c?.[0] === '#' ? c : '#86a3c4')).map((v, i, a) => v / Math.max(...a) * 0.95);
  const onCar = () => ride.car && ride.car === ride.next && ride.show > 0.7;
  function garage(W, H, unit) { return shop.draw(ride.car, W, H, { yaw: ride.yaw, pitch: ride.pitch, size: unit * 4.1 / Math.max(ride.car.c.L, 4.1) * ride.size, cx: W / 2 + aside * W, cy: H * 0.5, show: ride.show, door: ride.door, wheel: ride.wheel, glow: aura[0], power: 1 + lv * 1.2, t }); }
  // ---------- à la main ----------
  // Prendre l'astre : déplacements en pixels. Le point attrapé suit la souris, même de très près.
  function push(dx, dy) {
    const b = BODIES[held], R = b.R / ratio, tilt = b.ring ? 0 : b.tilt * (1 - cam.near), u = Math.cos(tilt) * dx - Math.sin(tilt) * dy, v = Math.sin(tilt) * dx + Math.cos(tilt) * dy; // selon l'axe penché
    b.turn -= u / (R * Math.max(0.25, Math.cos(cam.lat))); cam.lat = Math.max(-1.45, Math.min(1.45, cam.lat + v / R)); if (goal) goal.moved = true;
  }
  const ready = () => sysTo && sys > 0.6 && BODIES[focus].f > 0.7;
  api.drag = (dx, dy) => { if (onCar()) { ride.yaw -= dx * 0.008; ride.pitch += dy * 0.006; ride.vx = ride.vy = 0; ride.rest = 5; return; } if (!ready()) return; hold(focus); cam.job = null; cam.want = cam.size; hand.vx = hand.vy = 0; hand.rest = 5; hand.busy = 0.3; push(dx, dy); };
  api.fling = (vx, vy) => { if (onCar()) { ride.vx = -vx * 0.006; ride.vy = vy * 0.004; ride.rest = 5; return; } if (ready()) { hold(focus); hand.vx = vx; hand.vy = vy; } }; // élan au relâchement, en pixels par seconde
  // factor > 1 : on s'approche, vers le point (x, y) s'il est donné
  api.zoom = (factor, x, y) => {
    if (onCar()) { ride.want = Math.max(0.6, Math.min(3, ride.want * factor)); ride.rest = 5; return false; }
    if (!ready()) return false; hold(focus); if (cam.job) { cam.job = null; cam.want = cam.size; }
    const full = held === 'terre' && factor > 1 && cam.want >= 13.9; // déjà au plus près : à l'appelant d'entrer dans la ville
    cam.want = Math.max(0.7, Math.min(held === 'terre' ? 14 : held === 'soleil' ? 3 : 4.5, cam.want * factor)); hand.rest = 5; hand.x = x ?? null; hand.y = y ?? null; if (goal) goal.moved = true; return full;
  };
  // Ce qu'on regarde sur la Terre, et de quelle hauteur
  Object.defineProperty(api, 'view', { get: () => (sysTo && focus === 'terre' && held === 'terre' ? { size: cam.size, lat: cam.lat / RAD, lon: ((BODIES.terre.turn / RAD + 540) % 360 + 360) % 360 - 180, busy: !!cam.job || !!goal && !goal.go } : null) });
  // Ville dont le point ou le nom est sous la souris
  api.mark = (x, y) => { if (tagOf < 0.5) return null; for (const m of marks) if (!m.title && m.sx != null && Math.abs(y - m.sy) < 11 && (m.left ? x > m.sx - m.w && x < m.sx + 9 : x > m.sx - 9 && x < m.sx + (m.hid ? 9 : m.w))) return m; return null; };
  api.at = (n) => { const b = BODIES[n]; return sysTo && sys > 0.6 && b?.R > 1 ? { x: b.x / ratio, y: (cv.height - b.y) / ratio, r: b.R / ratio, centre: n === focus } : null; }; // où se trouve un astre à l'écran
  // Ce qu'il y a sous la souris : { body } pour une planète autour, { lat, lon, centre } sur l'astre du milieu
  api.pick = (x, y) => {
    if (onCar()) { const u = Math.min(cv.width * 0.17, cv.height * 0.205) * ride.size; return Math.hypot((x * ratio - cv.width / 2) / (u * 1.9), (cv.height - y * ratio - cv.height * 0.5) / (u * 0.95)) < 1 ? { centre: true, body: 'voiture' } : null; }
    if (!ready()) return null; const px = x * ratio, py = cv.height - y * ratio;
    let near = null; // d'abord l'astre vraiment sous la souris, sinon le plus proche à quelques pixels
    for (const n of [...NAMES].sort((a, b) => BODIES[b].z - BODIES[a].z)) {
      const b = BODIES[n]; if (!(b.R > 1)) continue; const dx = px - b.x, dy = py - b.y, r = Math.hypot(dx, dy);
      if (n !== focus) { if (r <= b.R) return { body: n }; const gap = r - b.R; if (r < Math.max(b.R * 1.15, 15 * ratio) && (!near || gap < near.gap)) near = { body: n, gap }; continue; }
      if (r > b.R) continue;
      const own = n === held, tilt = b.tilt * (own ? 1 - cam.near : 1), la = own ? cam.lat : 0, cs = Math.cos(tilt), sn = Math.sin(tilt), u = dx / b.R, v = dy / b.R, w = Math.sqrt(Math.max(0, 1 - u * u - v * v));
      const gx = cs * u + sn * v, g1 = -sn * u + cs * v, gy = Math.cos(la) * g1 + Math.sin(la) * w, gz = -Math.sin(la) * g1 + Math.cos(la) * w, lon = (Math.atan2(gx, gz) + b.turn) / RAD;
      return { centre: true, body: n, lat: Math.asin(Math.max(-1, Math.min(1, gy))) / RAD, lon: ((lon + 540) % 360 + 360) % 360 - 180 };
    }
    return near && { body: near.body };
  };
  function byHand(dt) {
    hand.rest = Math.max(0, hand.rest - dt); hand.busy = Math.max(0, hand.busy - dt); if (cam.job) { cam.want = cam.size; return; }
    if (hand.vx || hand.vy) { push(hand.vx * dt, hand.vy * dt); const k = Math.exp(-dt * 3.2); hand.vx *= k; hand.vy *= k; if (Math.hypot(hand.vx, hand.vy) < 4) hand.vx = hand.vy = 0; }
    if (Math.abs(cam.want / cam.size - 1) > 0.001) {
      const b = BODIES[held], old = b.R, s = Math.exp(Math.log(cam.want / cam.size) * Math.min(1, dt * 9)); cam.size *= s;
      if (hand.x != null && cam.size > 1.1) { // garder sous la souris l'endroit visé
        const k = (1 - 1 / s), x = (hand.x * ratio - b.x) * k, y = (cv.height - hand.y * ratio - b.y) * k; if (Math.hypot(x, y) < old) { b.turn += x / (old * Math.max(0.25, Math.cos(cam.lat))); cam.lat = Math.max(-1.45, Math.min(1.45, cam.lat + y / old)); }
      }
    } else cam.size = cam.want;
    if (goal && !goal.go) return;
    cam.near = Math.max(0, Math.min(1, Math.log(cam.size) / Math.log(2.1))); if (goal?.moved && cam.size < 1.02) goal = null; // revenu à la planète entière
    if (!goal && !hand.rest && cam.size <= 1.02 && cam.lat) { cam.lat *= Math.exp(-dt * 1.5); if (Math.abs(cam.lat) < 0.002) cam.lat = 0; } // lâché : elle se redresse
  }
  // Survole un lieu : { y: latitude, x: longitude, w: largeur en degrés, r: contours }
  api.show = async (p) => {
    if (goal && goal.n === p.n && goal.w === p.w && !goal.moved && api.place) return true; // déjà au-dessus
    const there = sysTo && focus === 'terre'; if (!(await centre('terre'))) return false;
    hold('terre'); hand.vx = hand.vy = 0;
    goal = { ...p, wait: there ? 0 : 1.5 }; cam.job = null; return true;
  };
  Object.defineProperty(api, 'place', { get: () => (sysTo && focus === 'terre' ? goal : null) });
  const centre = async (name) => {
    park();
    if (name && !BODIES[name]) return false;
    if (name && !maps) {
      loading ||= Promise.all([...NAMES, 'nuit'].map(async (n) => [n, await picture(n)]));
      try { maps = Object.fromEntries(await loading); } catch (e) { console.error(e); loading = null; return false; }
    }
    if (!name) { sysTo = 0; whirl = 1; return true; }
    if (sys < 0.02) { for (const n of NAMES) BODIES[n].f = n === name ? 1 : 0; } // il sort du noyau, déjà au centre
    if (focus !== name || !sysTo) { // après l'élan, la Terre s'arrête côté Europe et la Lune montre sa face visible
      whirl = 1; const face = { terre: 0.95, lune: 0.25 }[name]; if (face != null) BODIES[name].turn = face + 4.7;
    }
    focus = name; sysTo = 1; return true;
  };
  Object.defineProperty(api, 'body', { get: () => (sysTo ? focus : '') });
  const moving = () => !!cam.job || hand.busy > 0 || !!hand.vx || !!hand.vy || cam.want !== cam.size || !!goal?.wait || sys !== sysTo || whirl > 0.01 || NAMES.some((n) => BODIES[n].f !== (n === focus ? 1 : 0));

  Object.defineProperty(api, 'settled', { get: () => !cam.job && !goal?.wait && (!goal || goal.go === true) });
  function fly_to(dt) {
    const T = BODIES.terre;
    if (goal?.wait && (goal.wait = Math.max(0, goal.wait - dt)) === 0) goal.go = false;
    if (goal && !goal.wait && !goal.go) {
      goal.go = true; outline({ r: goal.r || goal.inside }); glowOf = 0;
      const lon = goal.x * RAD, gap = ((lon - T.turn) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI, lat = goal.y * RAD, way = Math.hypot(gap, lat - cam.lat);
      cam.job = { from: { ...cam, turn: T.turn }, near: 1, lat, turn: T.turn + gap, size: Math.max(1.12, Math.min(goal.near || 7.5, 0.82 / Math.sin(Math.min(80, goal.w) * RAD / 2))), t: 0, time: Math.min(3.8, 2.2 + way * 0.6), hop: cam.near > 0.5 ? Math.min(0.6, way * 0.9) : 0 };
    }
    const j = cam.job;
    if (j) {
      j.t += dt; const k = Math.min(1, j.t / j.time), e = ease(k), z = j.turn == null ? e : ease(Math.max(0, (k - 0.25) / 0.75)); // on tourne d'abord, on plonge ensuite
      cam.near = mix(j.from.near, j.near, e); cam.lat = mix(j.from.lat, j.lat, e);
      cam.size = Math.exp(mix(Math.log(j.from.size), Math.log(j.size), j.hop ? e : z)) * (1 - (j.hop || 0) * Math.sin(Math.PI * k));
      if (j.turn != null) T.turn = mix(j.from.turn, j.turn, e); if (k === 1) cam.job = null;
    }
    glowOf += ((goal?.go && (!cam.job || cam.job.t > cam.job.time * 0.6) ? 1 : 0) - glowOf) * Math.min(1, dt * 3);
    // Les noms restent aussi quand on se promène à la main, tant qu'on est assez près
    tagOf += (((goal ? goal.go && (!cam.job || cam.job.t > cam.job.time * 0.6) : sysTo && focus === 'terre' && held === 'terre' && !cam.job && cam.size >= 3) ? 1 : 0) - tagOf) * Math.min(1, dt * 3);
  }
  function advance(dt) {
    fly_to(dt); byHand(dt);
    sys += Math.max(-dt / 1.8, Math.min(dt / 2.6, sysTo - sys)); whirl *= Math.exp(-dt / 0.95); if (whirl < 0.01) whirl = 0;
    sunny += ((focus === 'soleil' && sysTo ? 1 : 0) - sunny) * Math.min(1, dt * 2);
    for (const n of NAMES) {
      const b = BODIES[n], to = n === focus ? 1 : 0;
      b.f += Math.max(-dt / 1.9, Math.min(dt / 2.3, to - b.f));
      if (n !== held || !(goal?.go || hand.rest)) b.turn -= dt * (1 - (n === held ? cam.near : 0)) * (b.day + whirl * 5 * Math.sign(b.day));
      b.angle += dt * ((b.moon ? 0.5 : b.year * 0.55) + whirl * (b.moon ? 3 : 2.2 + 1.6 * (b.year || 0)));
    }
  }
  function solar(W, H, unit) {
    const cx = W / 2 + aside * W, cy = H * 0.5, show = ease(sys), wide = W < H ? 2.35 : Math.min(3.15, W * 0.465 / unit), roll = 0.10, FLAT = W < H ? 0.9 : 0.43;
    const orbit = (b) => { const r = unit * mix(1.62, wide, b.rank / 7) * mix(0.25, 1, show) * (1 + cam.near * 0.9); return [r, r * FLAT]; };
    const items = [];
    for (const n of NAMES) {
      const b = BODIES[n], e = ease(b.f); let x, y, z, size;
      if (b.moon) { // la Lune suit la Terre
        const T = BODIES.terre, r = T.R * mix(2.3, 1.62, ease(T.f)); x = T.x + Math.cos(b.angle) * r; y = T.y + Math.sin(b.angle) * r * 0.28; z = T.z - Math.sin(b.angle) * 0.02 - 0.001 * Math.sign(Math.sin(b.angle)); size = mix(b.small, 0.17, ease(T.f));
      } else if (b.rank == null) { x = cx; y = cy; z = 0; size = 0; } else {
        const [rx, ry] = orbit(b), ex = Math.cos(b.angle) * rx, ey = Math.sin(b.angle) * ry;
        x = cx + ex * Math.cos(roll) - ey * Math.sin(roll); y = cy + ex * Math.sin(roll) + ey * Math.cos(roll);
        z = -Math.sin(b.angle); size = b.small * (1 + 0.28 * z); // en bas : devant nous, donc plus grosse
      }
      const lift = Math.sin(b.f * Math.PI) * (n === focus ? 1 : -1); // celle qui arrive passe devant, celle qui part derrière
      b.x = mix(x, cx, e); b.y = mix(y, cy, e) + lift * unit * (n === focus ? -0.25 : 0.35); b.z = mix(z, 0, e) + lift * 1.5;
      b.R = unit * mix(size * (n === focus ? 1 : show * (1 - cam.near)), b.big * (n === held ? cam.size : 1), e);
      items.push([n, b]);
    }
    items.sort((p, q) => p[1].z - q[1].z);
    const lines = (from) => {
      gl.useProgram(path.p); use(path, W, H, unit); gl.uniform1f(path.u.roll, roll); gl.uniform1f(path.u.from, from); gl.uniform1f(path.u.show, show * (1 - cam.near));
      for (const n of NAMES) { const b = BODIES[n]; if (b.rank == null) continue; gl.uniform2f(path.u.orbit, ...orbit(b)); gl.uniform1f(path.u.head, b.angle); gl.drawArrays(gl.LINE_STRIP, 0, 97); }
    };
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); lines(0); let front = false;
    for (const [n, b] of items) {
      if (b.R < 0.6) continue;
      if (!front && b.z > 0.02) { front = true; lines(1); }
      use(globe, W, H, b.R); const u = globe.u; gl.uniform2f(u.mid, b.x, b.y);
      // Éclairage : un soleil fixe, ou le vrai quand il est au centre
      const v = [cx - b.x, cy - b.y, -b.z * unit * 1.6], d = Math.hypot(...v) || 1, k = sunny * (1 - ease(b.f)), s = LIGHT.map((c, i) => mix(mix(c, [-0.3, 0.35, 0.88][i], n === held ? cam.near : 0), v[i] / d, k)), q = Math.hypot(...s) || 1;
      gl.uniform3f(u.sun, s[0] / q, s[1] / q, s[2] / q); bind(maps[n], 3); bind(maps.nuit, 4); gl.uniform1i(u.dayMap, 3); gl.uniform1i(u.nightMap, 4);
      gl.uniform1f(u.show, n === focus ? show : 1); gl.uniform1f(u.turn, b.turn); const own = n === held, near = own ? cam.near : 0, pitch = own ? cam.lat : 0; gl.uniform1f(u.tilt, b.tilt * (1 - near * (b.ring || n === 'uranus' ? 0.4 : 1))); gl.uniform1f(u.near, near); gl.uniform1f(u.pitch, b.ring ? 0 : pitch); gl.uniform1f(u.open_, Math.max(-1.45, Math.min(1.45, 0.42 + pitch))); gl.uniform1f(u.reach, unit); gl.uniform1f(u.kind, b.kind || 0); gl.uniform1f(u.ring, b.ring || 0);
      gl.uniform1f(u.airy, b.airy); gl.uniform1f(u.gain, b.gain); gl.uniform1f(u.ext, b.ext || 1.6); gl.uniform3fv(u.air, b.air); gl.uniform1f(u.lv, b.f > 0.5 ? lv : 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (!front) lines(1);
    const T = BODIES.terre; label(W, H, T);
    if (glowOf > 0.01 && goal) {
      if (shapes) {
        const near = (p, g) => { use(p, W, H, T.R); const u = p.u; gl.uniform2f(u.mid, T.x, T.y); gl.uniform1f(u.turn, T.turn); gl.uniform1f(u.tilt, T.tilt * (1 - cam.near)); gl.uniform1f(u.pitch, cam.lat); gl.uniform1f(u.show, g); };
        near(border, glowOf * (goal.r ? 0.42 : 0.2)); gl.bindVertexArray(edges);
        for (const [x, y] of [[0, 0], [0.8, 0], [-0.8, 0], [0, 0.8], [0, -0.8]]) { gl.uniform2f(border.u.nudge, x * ratio, y * ratio); for (const [from, count] of shapes.parts) gl.drawArrays(gl.LINE_STRIP, from, count); }
        gl.bindVertexArray(home);
      }
      if (!goal.r && goal.w <= 7 && !marks.some((m) => !m.main)) { use(pin, W, H, unit); { const [x, y, z] = project(goal.y, goal.x, T); gl.uniform2f(pin.u.mid, z > 0 ? x : -9999, y); } gl.uniform1f(pin.u.show, glowOf); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
    }
  }
  function draw(dt) {
    const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return;
    ratio = Math.min(devicePixelRatio || 1, 1.5);
    const W = Math.round(w * ratio), H = Math.round(h * ratio); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
    glide(dt); const k = Math.min(1, dt * 3.2); cur = cur.map((v, i) => v + (MODES[mode][i] - v) * k);
    lv += (level - lv) * Math.min(1, dt * (level > lv ? 14 : 6)); dim += ((job ? job.dim * (mode === 'idle' ? 1 : job.dim < 1 ? 1.6 : 1) : dimTo) - dim) * Math.min(1, dt * 4); if (job) for (const q of ['x', 'y', 'r']) spot[q] += (job[q] - spot[q]) * Math.min(1, dt * 5);
    // Vitesse du voyage : tranquille au repos, plus vite quand il parle, accélération quand il réfléchit ; ralenti pendant la lecture
    speed = calm.matches ? 0.002 : (0.04 + 0.05 * Math.max(0, cur[0] - 0.35) + 0.03 * lv) * (0.35 + 0.65 * dim); fly += dt * speed;
    if (sys || sysTo) advance(dt); else if (drawn) label(W, H, BODIES.terre);
    if (ride.car || ride.next) drive(dt); const tinted = ride.spec && tintOf(ride.spec.color || ride.spec.tint);
    const paint = job ? job.tint : tinted ? [tinted, tinted.map((v) => v + (1 - v) * 0.55)] : sysTo && focus ? SHADES[focus] : [cool, warm]; aura = aura.map((c, i) => c.map((v, j) => v + (paint[i][j] - v) * Math.min(1, dt * 2.2)));
    t += dt * (0.6 + cur[0] * 0.5); spin += dt * cur[0];
    const unit = (job ? spot.r * ratio : Math.min(W * (W < H ? mix(0.31, 0.235, ease(sys)) : 0.17), H * 0.205)) * (1 + lv * 0.05), showing = job ? 0 : 1; // les planètes et les voitures attendent dans l'autre vue
    const parked = showing && ride.car && ride.show > 0 && dim > 0.02 && garage(W, H, unit); if (parked) gl.bindVertexArray(home); const gone = showing * Math.max(ease(sys), ease(ride.show));
    fit(scene, W, H); into(scene); gl.disable(gl.BLEND); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
    if (dim > 0.02) {
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);
      const crown = () => {
        use(core, W, H, unit); gl.uniform1f(core.u.hide, Math.min(1, gone * 1.6)); gl.uniform1f(core.u.pale, job ? 0.2 : 0.55); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        if (cur[1] > 0.02) { use(ribbon, W, H, unit); gl.uniform2f(ribbon.u.count, 200, 38); gl.drawArraysInstanced(gl.LINE_STRIP, 0, 201, 114); }
        use(sparks, W, H, unit); gl.drawArrays(gl.LINES, 0, 1500);
      };
      const over = showing && cam.near > 0.02; // au-dessus d'un pays, l'anneau passe devant le globe
      if (!over) crown();
      if (showing && maps && sys > 0.001) solar(W, H, unit);
      if (over) { gl.blendFunc(gl.ONE, gl.ONE); crown(); }
      if (parked) { gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.useProgram(paste.p); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, parked); gl.uniform1i(paste.u.src, 5); gl.drawArrays(gl.TRIANGLES, 0, 3); }
      gl.disable(gl.BLEND);
    }
    soften(scene, A, B, W >> 2 || 1, H >> 2 || 1, 1.3); soften(B, C, D, W >> 4 || 1, H >> 4 || 1, 1.7);
    into(null); use(final, W, H, unit); const u = final.u;
    bind(scene, 0); bind(B, 1); bind(D, 2); gl.uniform1i(u.scene, 0); gl.uniform1i(u.b1, 1); gl.uniform1i(u.b2, 2);
    gl.uniform1f(u.dim, dim); gl.uniform1f(u.halo, cur[4]); gl.uniform1f(u.rim, cur[5]); gl.uniform1f(u.edgeHot, cur[7]); gl.uniform1f(u.px, ratio);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE);     const n = Math.min(1600, Math.round(w * h / 850));
    for (const [sky, kind, count] of [[trails, gl.LINES, n * 2], [stars, gl.POINTS, n]]) {
      if (sky === trails && speed < 0.05 && !gust) continue;
      use(sky, W, H, showing && cam.near > 0.01 ? Math.max(unit, BODIES[held].R) : unit * (1 + 0.75 * showing * ride.show * Math.max(1, ride.size))); { const f = job ? [spot.x * ratio + aside * W, H - spot.y * ratio] : [W / 2 + aside * W, H * 0.5]; gl.uniform2f(sky.u.ball, ...f); gl.uniform2f(sky.u.mid, W / 2, H * 0.5); gl.uniform1f(sky.u.slid, slid); gl.uniform1f(sky.u.gust, gust); } gl.uniform3fv(sky.u.cool, job ? job.tint[0] : cool); gl.uniform3fv(sky.u.warm, job ? job.tint[1] : warm); gl.uniform1f(sky.u.px, ratio); gl.uniform1f(sky.u.dim, dim); gl.uniform1f(sky.u.fly, fly); gl.uniform1f(sky.u.trail, speed * 0.9); gl.drawArrays(kind, 0, count);
    }
    gl.disable(gl.BLEND);
  }
  // Fluide quand il se passe quelque chose, économe au repos, à l'arrêt quand la fenêtre est cachée.
  let last = 0, lost = false; const cover = document.getElementById('big') || {}; // la vue musique cache tout : on lui laisse la carte graphique
  cv.addEventListener('webglcontextlost', (e) => { e.preventDefault(); lost = true; });
  cv.addEventListener('webglcontextrestored', () => location.reload());
  requestAnimationFrame(function loop(now) {
    requestAnimationFrame(loop); if (lost || asleep) return;
    const quiet = !trip && mode === 'idle' && (job ? Math.abs(spot.r - job.r) < 1 : Math.abs(dim - dimTo) < 0.01) && !((sys || sysTo) && moving()) && !((ride.car || ride.next) && (ride.car !== ride.next || ride.show < 1 || ride.door !== ride.doorTo || ride.rest > 3 || ride.roll > 0.5)) && cur[4] < 0.02;
    if (now - last < (cover.open ? 1000 : !quiet ? 15 : calm.matches ? 1000 : document.hasFocus() ? 31 : 80)) return;
    draw(Math.min(0.08, (now - last) / 1000)); last = now;
  });
  return api;
})();
