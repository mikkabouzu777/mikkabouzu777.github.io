import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const D=Math.PI/180, still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const S=Math.sin, lerp=(a,b,t)=>a+(b-a)*t, step=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};

/* 手紙を待つ。一回りの秒と、届く時。T は届いてからの秒 */
const LOOP=18.8, HIT=5.6;let clock=0;
function wait(c){c%=LOOP;const T=c-HIT,on=(a,b,e=.45)=>step(a,a+e,T)*(1-step(b-e,b,T)),up=(a,b)=>step(a,b,T),hop=(a,s,h)=>leap((T-a)/s)*h;
  return{T,peek:on(-4.9,-2.9),away:on(-2.7,-1.1),see:on(-1.2,.2),joy:on(.1,1,.2),air:hop(.05,1,1)+hop(1,.65,.6)+hop(2.75,.65,.6),face:up(1.18,1.42)*(1-up(2.93,3.17)),lean:on(1.55,2.7,.45),
    grab:up(1.6,2)*(1-up(10.35,10.9)),pull:up(2.1,2.65),flap:up(3.45,3.85),slide:.055*up(3.55,3.85)+.12*up(4.28,4.75),rTo:up(3.85,4.25),ahead:up(4.72,4.9),front:up(4.9,5.2),lTo:up(4.84,5.5),mid:up(5.2,5.5),
    spread:up(5.7,6.1)*(1-up(9.9,10.25)),thumbs:Math.max(on(5.58,6.22,.1),up(9.78,9.9)),read:on(6.1,9.2),glad:on(9.1,9.95,.25),shut:up(10.3,11),pray:up(10.95,11.35)*(1-up(12.3,12.8)),bow:on(11.1,12.4,.4)}}
/* 絵師の一回り。眺める → 左手の扇に「三」と書く → 巻物に二筆引いて、とんとん置く → 身を引いて見る → 扇をこちらへ見せる。canvas は絵のある向き */
const EASEL=15;
function easel(t){const c=t%EASEL,wide=innerWidth>700,on=(a,b,e=.6)=>step(a,a+e,c)*(1-step(b-e,b,c)),up=(a,b)=>step(a,b,c);
  const dab=c>8.3&&c<9.8?S(Math.PI*(c-8.3)/.5)**2:0;
  return{c,wide,dip:on(2.2,5.1),draw:on(4.5,10.5),back:on(9.9,12.3),show:on(11.7,15,.7),dab,
    line:lerp(1,-1,up(5.2,6.3)-up(6.5,7)+up(7.1,8.1))*(1-up(8.1,8.4)),lift:on(6.25,7.1,.25)+on(8,8.4,.2)}}
/* 扇に書く三本。[書き始め, 書き終わり, 要からの高さ, 長さ] */
const SAN=[[2.85,3.3,.215,.135],[3.45,3.85,.168,.105],[4,4.55,.118,.16]];
function write(c){let x=-SAN[0][3]/2,y=SAN[0][2],z=.05*(1-step(2.55,2.85,c));SAN.forEach(([a,b,h,l],i)=>{const k=step(a,b,c),n=SAN[i+1];if(c>=a){x=l*(k-.5);y=h}if(c>b){if(n){const m=step(b,n[0],c);x=lerp(l/2,-n[3]/2,m);y=lerp(h,n[2],m);z=.03*S(Math.PI*m)}else z=.05*step(b,b+.35,c)}});return[x,y,z]}
/* 映像の一回り。覗いて撮る → 目を離し、カメラの横からこちらを見てうなずく → また覗く */
const REEL=14;
function reel(t){const c=t%REEL,low=step(6.6,7.3,c)*(1-step(10.5,11.2,c));return{c,low,you:step(6.9,7.6,c)*(1-step(10.2,10.8,c)),pan:S(t*2*Math.PI/REEL*2),roll:Math.floor(t/REEL)*9.8+(c<6.8?c:Math.max(6.8,c-4.2))}}
/* 一回跳ぶ: 沈む→跳ぶ→着地で沈む。足の裏からの高さ */
function leap(t){return t<0||t>.95?0:t<.2?-.034*S(Math.PI/2*t/.2):t<.26?lerp(-.034,.0,(t-.2)/.06):t<.68?.13*S(Math.PI*(t-.26)/.42):-.036*S(Math.PI*(t-.68)/.27)}
/* 足の裏を地面に付けたまま沈む（負）／足を垂らして浮く（正） */
function legs(y){const a=y<0?Math.acos(Math.max(-1,1+y/.209))/D:0,u=y>0?Math.min(1,y/.06):0;return{thL:[-a-18*u,0,3],thR:[-a+8*u,0,-3],shL:[2*a+34*u,0,0],shR:[2*a+26*u,0,0],ftL:[-a+20*u,0,-3],ftR:[-a+20*u,0,3]}}
/* 0→1。終わりに少し行き過ぎて戻る */
const swell=x=>1+2.4*(x-1)**3+1.4*(x-1)**2;
const mix=(a,...l)=>l.reduce((v,[p,w])=>v.map((x,i)=>lerp(x,p[i],w)),a);
/* 姿勢: 骨は度（x 左右の軸、y 縦の軸、z 前後の軸）、root は体ごと */
const POSE={
  fall:t=>({root:[-18+8*S(t*.9),-24+10*S(t*.7),16*S(t*.55)-14,10*S(t*1.1)],
    uaL:[0,0,48+14*S(t*3)],uaR:[0,0,-22+16*S(t*2.6)],faL:[0,-20,20],faR:[0,20,-34],
    thL:[-58+10*S(t*2.4),0,14],thR:[26+12*S(t*2.1),0,-16],shL:[52,0,0],shR:[40,0,0],face:[-6,10*S(t*.8),6*S(t*1.2)]}),
  vr:t=>({root:[0,innerWidth>700?48:-34,0,0],waist:[0,9*S(t*.5),0],
    uaL:[0,-34+14*S(t*1.3),14+16*S(t*.9)],uaR:[0,48+14*S(t*1.1+1),-10+16*S(t*.8)],faL:[0,-20,0],faR:[0,22,0],
    thL:[-6,0,6],thR:[6,0,-6],shL:[0,0,0],shR:[0,0,0],face:[-10+8*S(t*.6),22*S(t*.75),0]}),
  live:t=>({root:[-4,-16+10*S(t*1.6),4*S(t*4.2),46*Math.abs(S(t*4.2))],
    uaL:[0,0,30+13*S(t*4.2)],uaR:[0,0,-30+13*S(t*4.2)],faL:[0,0,24],faR:[0,0,-24],
    thL:[-14*Math.abs(S(t*4.2)),0,6],thR:[-14*Math.abs(S(t*4.2)),0,-6],shL:[20,0,0],shR:[20,0,0],face:[-4,8*S(t*1.1),6*S(t*4.2)]}),
  /* フィルムに腰かけて、カメラを覗く。手は cameraman() が持ち手へ運ぶ */
  sit:t=>{const {c,low,you,pan}=reel(t),k=1-low,nod=step(8.2,8.4,c)*(1-step(9.2,9.4,c));
    return{root:[0,-34,0,0],waist:[2+2*S(t*.9)-3*low,-24+(4*pan+10*you)*1,1.5*S(t*.7)],
    uaL:[0,-60,-40],uaR:[0,60,40],faL:[0,-50,0],faR:[0,50,0],
    thL:[-82,-4,0],thR:[-82,10,0],shL:[62+16*S(t*2),0,0],shR:[62-16*S(t*2),0,0],face:[8*k+(3-4*you)*low+3*S(t*.8)*k+nod*6*S((c-8.2)*12.5),18+3*pan*k+low*(-10+34*you),(-3+6*you)*low]}},
  /* 合掌して読経する */
  pray:t=>({root:[0,30,0,0],waist:[4+3*S(t*1.6),0,0],
    uaL:[0,-98,-26],uaR:[0,98,26],faL:[0,-62,4],faR:[0,62,-4],haL:[0,24,96],haR:[0,-24,-96],
    thL:[0,0,2],thR:[0,0,-2],shL:[0,0,0],shR:[0,0,0],face:[9+4*S(t*1.6),0,2*S(t*.8)]}),
  /* あごに手を当てて絵を眺める。横の絵（狭い画面では足もとの絵）を目で追い、ときどきうなずき、こちらを見る */
  look:t=>{const wide=innerWidth>700,c=t%9,at=(a,b)=>step(a,a+.4,c)*(1-step(b-.4,b,c)),nod=at(3.8,5.4),you=at(6.6,8.4);
    return{root:[0,wide?40:-8,0,0],waist:[(wide?5:8)+2*S(t*.8)-5*you,0,2*S(t*.5)],
    uaL:[0,-66,-40],uaR:[0,66,40],faL:[0,-50,0],faR:[0,50,0],
    thL:[0,0,3],thR:[0,0,-3],shL:[0,0,0],shR:[0,0,0],face:[(wide?2:9)+nod*7*S(t*8)-(wide?2:9)*you,lerp((wide?4:0)+9*S(t*.7),wide?-34:4,you),-5+3*S(t*.45)+7*you]}},
  /* 絵の横で筆をふるう。手は painter() と board() が決める */
  paint:t=>{const {c,wide,dip,draw,back,show,dab,line}=easel(t),k=wide?1:-1,hop=x=>leap(x/.8)*.55,near=step(4.6,4.95,c)*(1-step(10.1,10.45,c)),sway=S(t*1.3),nod=step(10.6,10.9,c)*(1-step(11.5,11.8,c)),y=(wide?hop(c-4.4)+hop(c-9.9):0)-.010*dab*draw;
    return{root:[0,wide?40-26*show:18-42*draw-6*show,0,420*y,wide?56*near:0],...legs(y),waist:[1.5*S(t*1.1)+4*dip+(wide?11:10)*draw+2.5*dab-7*back-3*show,k*(3*sway*(1-draw)+(6+3*line)*draw),k*(-2*sway-3*back)],
    uaL:[0,-50,-40],uaR:[0,50,40],faL:[0,-50,0],faR:[0,50,0],
    face:[(wide?0:8)+18*dip+(wide?-9:4)*draw-4*line*draw-3*back+nod*7*S((c-10.6)*13)+2*show,k*((wide?6:8)+5*sway*(1-dip)*(1-draw)-(wide?4:14)*dip+4*draw-(wide?20:16)*show),k*(-3+2*S(t*.6)-5*draw+10*back+9*show)]}},
  /* 洗濯ばさみで頭のてっぺんを留められて揺れる。root の 5 つ目は横のずれで、留めた所を動かさない */
  hang:t=>{const a=7*S(t*1.7);return{root:[0,16,a,300*(1-Math.cos(a*D)),300*S(a*D)],
    uaL:[0,0,-62-a],uaR:[0,0,62-a],faL:[0,0,-6-a],faR:[0,0,6-a],
    thL:[5*S(t*1.7-.8),0,4-a*.7],thR:[-5*S(t*1.7-.8),0,-4-a*.7],shL:[8,0,0],shR:[4,0,0],face:[6,10*S(t*.5),-a*.25]}},
  /* 郵便受けの横で手紙を待ち、来たら読む。足は地面に付けたまま、腰から傾く。手は grasp() が物の端へ運ぶ */
  wait:t=>{const {T,peek,away,see,joy,air,face,lean,read,glad,pray,bow}=wait(clock),k=S(clock*2.2),q=(clock*.7)%1,line=read*(q<.8?lerp(9,-9,q/.8):lerp(-9,9,(q-.8)/.2)),busy=step(1,1.5,T)*(1-step(12.3,12.8,T)),idle=1-Math.max(joy,busy),y=air-.012*glad*(1-Math.cos(clock*9));
    return{root:[0,22+46*face,0,420*y],...legs(y),waist:[6*peek+20*lean-5*see*idle-4*joy+9*bow,14*peek-16*away,-9*peek+4*away+1.8*k*idle],
    uaL:[0,-66,-40],uaR:[0,66,40],faL:[0,-50,0],faR:[0,50,0],
    face:[3+8*peek-4*away-17*see*idle-7*joy-9*lean+11*busy*(1-lean)*(1-glad)-3*glad+8*bow,8*peek-26*away+16*see*idle-18*face+line,-3*peek+4*away+2*k*idle+5*S(clock*4.5)*glad]}}
};
const BONE={uaL:'upper_armL',uaR:'upper_armR',faL:'forearmL',faR:'forearmR',thL:'thighL',thR:'thighR',shL:'shinL',shR:'shinR',haL:'handL',haR:'handR',ftL:'footL',ftR:'footR',w1:'spine001',w2:'spine003',face:'face'}, FLAT=[0,0,0];

const cv=document.getElementById('bouzu');
const gl=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true});
const BOX=800, UNIT=BOX/1.75;                       /* 坊主を描く四角の一辺と、その中での身長（px） */
const scene=new THREE.Scene(), cam=new THREE.PerspectiveCamera(24,1,10,20000);cam.position.z=BOX/2/Math.tan(12*D);
scene.add(new THREE.HemisphereLight(0xffffff,0xecd8c0,1.7));
const key=new THREE.DirectionalLight(0xffffff,2.1);key.position.set(-.6,1,1.2);scene.add(key);

/* 居場所はページの中の座標で持つ。坊主の絵はページに貼り付くので、スクロールしても揺れない */
const seats=[...document.querySelectorAll('[data-pose]')];
const letter=document.querySelector('.mail'),bird=document.querySelector('.bird'),wing=document.querySelector('.wing'),posts=[...document.querySelectorAll('.post')],post=posts[0];let home={x:0,y:0,sx:0,sy:0};   /* 最後のページの左上と、ポストの差し入れ口 */
let spot=[];
function survey(){
  spot=seats.map(s=>{const r=s.getBoundingClientRect();return{x:r.left+scrollX+r.width/2,y:r.top+scrollY+r.height/2,h:r.height,p:innerWidth<=700&&s.dataset.narrow||s.dataset.pose}});
  const px=Math.round(Math.min(1200,BOX*Math.max(...spot.map(s=>s.h))/UNIT*Math.min(devicePixelRatio,2)));
  if(cv.width!==px)gl.setSize(px,px,false);
  const e=post.parentElement.getBoundingClientRect(),q=post.parentElement.querySelector('[data-pose]').getBoundingClientRect();
  const m=q.height*.512/206,c=q.left+q.width/2-e.left+q.height*.36;home={x:e.left+scrollX,y:e.top+scrollY,w:e.width,sx:c+7*m,sy:q.bottom-e.top-174*m};letter.parentElement.style.height=home.sy+'px';
}
survey();new ResizeObserver(survey).observe(document.body);addEventListener('resize',survey);

const tones=new THREE.DataTexture(new Uint8Array([218,242,255]),3,1,THREE.RedFormat);
tones.minFilter=tones.magFilter=THREE.NearestFilter;tones.needsUpdate=true;
const toon=c=>new THREE.MeshToonMaterial({color:c,gradientMap:tones});

const place=new THREE.Group(), turn=new THREE.Group();place.add(turn);scene.add(place);
const TALL=1.43, bones={};
const twice=f=>f().catch(()=>new Promise(r=>setTimeout(r,900)).then(f));   /* 通信が一度切れても、坊主だけは必ず出す */
const [data,tex]=await Promise.all([
  twice(()=>fetch('m/bouzu.glb').then(r=>r.ok?r.arrayBuffer():Promise.reject(r.status))),
  twice(()=>new THREE.TextureLoader().loadAsync('m/bouzu.png'))]);
tex.flipY=false;tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
const model=(await new GLTFLoader().parseAsync(data,'')).scene;
model.traverse(o=>{if(o.isMesh){o.material=toon(0xffffff);o.material.map=tex;o.frustumCulled=false}});
model.position.y=-TALL/2;turn.add(model);
model.updateWorldMatrix(true,true);
const inv=model.getWorldQuaternion(new THREE.Quaternion()).invert();
for(const k in BONE){
  const b=model.getObjectByName(BONE[k]);if(!b)continue;
  bones[k]={b,rest:b.quaternion.clone(),up:inv.clone().multiply(b.parent.getWorldQuaternion(new THREE.Quaternion()))};
}

/* 小道具 */
function carry(name,g,at){const b=model.getObjectByName(name),m=new THREE.Matrix4().copy(b.matrixWorld).invert().multiply(new THREE.Matrix4().multiplyMatrices(model.matrixWorld,new THREE.Matrix4().makeTranslation(...at)));
  const h=new THREE.Group();h.applyMatrix4(m);h.add(g);b.add(h);return g}
const box=(w,h,d,r)=>{const s=new THREE.Shape(),x=w/2,y=h/2;s.moveTo(-x+r,-y);s.lineTo(x-r,-y);s.quadraticCurveTo(x,-y,x,-y+r);s.lineTo(x,y-r);s.quadraticCurveTo(x,y,x-r,y);s.lineTo(-x+r,y);s.quadraticCurveTo(-x,y,-x,y-r);s.lineTo(-x,-y+r);s.quadraticCurveTo(-x,-y,-x+r,-y);
  return new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:true,bevelSize:.018,bevelThickness:.018,bevelSegments:3,curveSegments:8})};
const goggles=new THREE.Group();
{const a=new THREE.Mesh(box(.5,.23,.13,.09),toon(0x1c1a19));a.position.z=.17;
 const f=new THREE.Mesh(box(.42,.15,.004,.06),toon(0xf6a51c));f.position.z=.32;
 /* レンズに、まっすぐな線の「三」 */
 const san=new THREE.Group(),ink=new THREE.MeshBasicMaterial({color:0x141211});san.position.z=.344;
 for(const [y,w] of [[.056,.15],[0,.125],[-.056,.18]]){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,.024),ink);m.position.y=y;san.add(m)}
 goggles.add(a,f,san)}
carry('face',goggles,[0,1.07,-.0]);
const lamp=new THREE.Group();
for(const s of [1,-1]){const l=new THREE.Mesh(new THREE.CapsuleGeometry(.024,.34,4,10),new THREE.MeshBasicMaterial({color:0xffc64a}));l.rotation.z=90*D;l.position.x=.16*s;
  carry(s>0?'handL':'handR',l,[.45*s,.62,.02]);(lamp.userData.l??=[]).push(l)}

const peg=new THREE.Group();
for(const s of [1,-1]){const m=new THREE.Mesh(box(.012,.12,.05,.004),toon(0xe4502b));m.position.set(.062*s,0,-.025);peg.add(m)}
carry('face',peg,[0,1.44,0]);

/* 絵師の道具。毛筆は右手、扇は左手の、つまむ所を原点にして付ける。手の中の向きは、x=指の向き y=手の甲 z=親指の側（右手は左右を返す） */
const PEN={at:[0.0724,-0.0554,0.0351],u:[0.7863,-0.6035,-0.1324],tip:.34,c:[[[0,-13.8,-14.4],-45.2,-45.7],[[0,9.1,-45],-31.8,-40.4],[-61,-47.8,-54.4],[-65,-45.8,-45.4],[[8.3,-21.5,-41.1],[0,2.5,-26.6],-5.9]]};
const brush=new THREE.Group(),hair=toon(0x1d1b20),fan=new THREE.Group(),PIVOT=.066,WET=new THREE.Color(0x1d1b20),DRY=new THREE.Color(0x85808a),PAPER=new THREE.Color(0xfffaf0);
{const put=(g,m,y)=>{m.position.y=y;g.add(m)},wood=toon(0xf3e3c4);
 const rod=(a,b,y0,y1,m)=>put(brush,new THREE.Mesh(new THREE.CylinderGeometry(b,a,y1-y0,14),m),(y0+y1)/2),bamboo=toon(0xe3bd6e),knot=toon(0xb98a3c),T=PEN.tip;   /* 下の太さ、上の太さ、下の端、上の端 */
 rod(.0115,.0115,-.058,T-.135,bamboo);for(const y of [-.04,.06,T-.15])rod(.0128,.0128,y-.003,y+.003,knot);rod(.0115,.0165,T-.14,T-.118,toon(0x3a2a22));   /* 竹の軸と節、根もとの留め。握る所の太さは、指の形に合わせてある */
 const tuft=(a,m,y)=>put(brush,new THREE.Mesh(new THREE.LatheGeometry(a.map(p=>new THREE.Vector2(...p)),16),m),y);
 tuft([[.0165,0],[.0225,.016],[.0235,.034],[.0205,.052]],toon(0xfbf6ea),T-.118);tuft([[.0205,0],[.0155,.022],[.009,.044],[.0035,.06],[0,.066]],hair,T-.066);   /* 白い毛と、墨を含む穂先 */
 const loop=new THREE.Mesh(new THREE.TorusGeometry(.0085,.0026,6,16),toon(0xe4502b));put(brush,loop,-.066);
 brush.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),new THREE.Vector3(-PEN.u[0],PEN.u[1],PEN.u[2]).normalize());
 carry('handR',brush,[-.4023-PEN.at[0],.6154+PEN.at[1],.0277+PEN.at[2]]);
}
/* フィルムカメラ。覗き窓の目が当たる所が原点、レンズは +z。取っ手は両手で重ねて握る。f と g は、覗く時と下ろした時の指の向き。e はひじの出し方とゆとり */
const FANTURN={wide:-.305,slim:-.302};
const cine=new THREE.Group(),spools=[],GRIP={up:[-.432,.873,.228],R:{o:[-.006,-.38,.007],f:[.781,-.353,.514],g:[.481,-.433,.762],e:[.341,1],at:[.0467,-.0192,0],u:[-.1797,-.1642,.9699],c:[[-66.7,-47.6,-17.4],[-59.3,-61.1,-21.2],[-49.5,-66.3,-18.8],[-57,-54.4,-11.9],[[2.4,-19.8,-30.1],[0,-12.9,-43.9],-15.4]]},
  L:{o:[.036,-.463,-.015],f:[-.567,-.823,-.034],g:[-.164,-.92,.356],e:[.65,1.036],at:[.0584,-.0234,0],u:[-.1536,-.1627,.9747],c:[[-61.8,-59.3,-12.3],[-57.6,-63.8,-12],[-57.6,-56.4,-11.8],[-50.1,-50.7,-12],[[-6.9,-21.6,-31.7],[0,19.7,-38.1],-5]]}};
{const ink=toon(0x24232a),grey=toon(0x5b606b),gold=toon(0xf6a51c),add=(g,m,x,y,z,rx=0,rz=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,0,rz);cine.add(o);return o},tube=(a,b,z0,z1,m,x=0,y=0)=>add(new THREE.CylinderGeometry(b,a,z1-z0,22),m,x,y,(z0+z1)/2,90*D);
 tube(.05,.034,0,.035,ink);tube(.024,.024,.03,.14,grey);                                       /* 目当てと覗き窓 */
 add(new THREE.BoxGeometry(.11,.255,.22),ink,0,-.105,.23);add(new THREE.BoxGeometry(.116,.15,.13),gold,0,-.125,.235);
 tube(.05,.05,.335,.395,grey,0,-.07);tube(.044,.044,.395,.44,ink,0,-.07);tube(.046,.066,.44,.49,ink,0,-.07);add(new THREE.CircleGeometry(.05,24),new THREE.MeshBasicMaterial({color:0x2f7fc1}),0,-.07,.481);
 const ring=(R,n)=>{const e=new THREE.Shape();e.absarc(0,0,R,0,Math.PI*2);for(let k=0;k<n;k++){const a=k/n*Math.PI*2,h=new THREE.Path();h.absarc(R*.6*Math.cos(a),R*.6*S(a),R*.21,0,Math.PI*2);e.holes.push(h)}return new THREE.ExtrudeGeometry(e,{depth:.03,bevelEnabled:false,curveSegments:28})};
 for(const [R,y,z] of [[.095,.118,.165],[.08,.105,.335]]){const g=new THREE.Group(),m=new THREE.Mesh(ring(R,5),ink);m.position.z=-.015;const h=new THREE.Mesh(new THREE.CylinderGeometry(R*.2,R*.2,.05,14),gold);h.rotation.x=90*D;g.add(m,h);const t=new THREE.Group();t.rotation.y=90*D;t.position.set(0,y,z);t.add(g);cine.add(t);spools.push(g)}   /* 上の二つの巻き枠 */
 const up=new THREE.Vector3(...GRIP.up),a=new THREE.Vector3(...GRIP.R.o).addScaledVector(up,(-.2-GRIP.R.o[1])/up.y),b=new THREE.Vector3(...GRIP.L.o).addScaledVector(up,-.036),rod=new THREE.Mesh(new THREE.CylinderGeometry(.0145,.0145,a.distanceTo(b),16),grey);rod.position.copy(a).add(b).multiplyScalar(.5);rod.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),up.clone().normalize()); cine.add(rod);
 const arm=new THREE.Mesh(new THREE.BoxGeometry(.034,.034,.16-a.z+.02),grey);arm.position.set(a.x,a.y,(a.z-.02+.16)/2);cine.add(arm);   /* 胴と取っ手をつなぐ金具 */
 const cap=new THREE.Mesh(new THREE.SphereGeometry(.0155,14,10),ink);cap.position.copy(b);cine.add(cap);
 const red=new THREE.Mesh(new THREE.SphereGeometry(.014,10,8),new THREE.MeshBasicMaterial({color:0xe4502b}));red.position.set(.03,.03,.34);cine.add(red);cine.userData.red=red;
 cine.visible=false;model.add(cine)}
/* 扇。要の下を左手で握る。x=横 y=上 z=表。「三」は筆の動きに合わせて左から伸びる */
const marks=[];
{const h=toon(0x7a4a24),gold=toon(0xe2b64a),paperC=new THREE.MeshToonMaterial({color:0xfffaf0,gradientMap:tones,side:THREE.DoubleSide}),R0=.082,R1=.262,A=64*D,put=(g,m,x,y,z,rz=0)=>{const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.z=rz;fan.add(o);return o};
 put(new THREE.CylinderGeometry(.0115,.0105,PIVOT+.04,12),h,0,(PIVOT-.04)/2,0);put(new THREE.CylinderGeometry(.0085,.0085,.03,12),gold,0,PIVOT,0).rotation.x=90*D;   /* 握る所と要 */
 for(let k=0;k<=8;k++){const a=(k/4-1)*A,e=k%8===0;put(new THREE.BoxGeometry(e?.011:.0065,e?R1:R0+.02,.003),h,-S(a)*(e?R1:R0+.02)/2,PIVOT+Math.cos(a)*(e?R1:R0+.02)/2,e?.0015:-.002,a)}   /* 骨。両端の親骨は長い */
 const sec=(a,b)=>{const g=new THREE.RingGeometry(a,b,32,1,90*D-A,2*A);return g};put(sec(R0,R1),paperC,0,PIVOT,0);put(sec(R1-.007,R1+.002),new THREE.MeshToonMaterial({color:0xe2b64a,gradientMap:tones,side:THREE.DoubleSide}),0,PIVOT,.0006);
 for(let k=1;k<8;k++){const a=(k/4-1)*A,l=R1-R0-.01;put(new THREE.PlaneGeometry(.0016,l),new THREE.MeshBasicMaterial({color:0xded3bd}),-S(a)*(R0+l/2),PIVOT+Math.cos(a)*(R0+l/2),.0008,a)}   /* 折り目 */
 for(const [,,y,l] of SAN){const e=new THREE.Shape();e.moveTo(0,.006);e.quadraticCurveTo(.012,.0115,.024,.0075);e.lineTo(l-.022,.0055);e.quadraticCurveTo(l-.006,.0125,l,.001);e.quadraticCurveTo(l-.008,-.0105,l-.024,-.0062);e.lineTo(.022,-.0055);e.quadraticCurveTo(.006,-.0115,0,-.004);const m=put(new THREE.ShapeGeometry(e,6),new THREE.MeshBasicMaterial({color:0x1d1b20}),-l/2,PIVOT+y,.0016);marks.push(m)}
 const g=GRIP.L,u=new THREE.Vector3(...g.u).normalize(),q=[.3992+g.at[0],.6166+g.at[1],.0254+g.at[2]];fan.userData.turn=a=>{const e=new THREE.Vector3(1,0,0).addScaledVector(u,-u.x).normalize(),n=e.clone().multiplyScalar(Math.cos(a)).addScaledVector(u.clone().cross(e),S(a));fan.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(u.clone().cross(n),u,n))};carry('handL',fan,q)}
/* 封筒と便せん。封筒は、相手に見える面・便せん・本人側の面の順に重なり、ふたは本人側から上へ開く。便せんは上下と左右に折れる */
const paper=(w,h,c)=>new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshToonMaterial({color:c,gradientMap:tones,side:THREE.DoubleSide}));
const EW=.25,EH=.165,PW=.125,PH=.15,envl=new THREE.Group(),flap=new THREE.Group(),sheet=new THREE.Group(),halves=[],tops=[];
{const line=(g,x,y,w,a,z,c=0xb9b1a4,t=.005)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,t),new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide}));m.position.set(x,y,z);m.rotation.z=a;g.add(m)};
 const front=paper(EW,EH,0xffffff),back=paper(EW,EH,0xe9e2d5);front.position.z=.005;back.position.z=-.005;envl.add(front,back,flap);
 for(const y of [1,-1])line(envl,0,y*EH/2,EW,0,.0056);for(const x of [1,-1])line(envl,x*EW/2,0,EH,90*D,.0056);
 for(const [x,y,w] of [[-.035,.012,.1],[-.02,-.014,.13]])line(envl,x,y,w,0,.0058);const stamp=paper(.03,.036,0xe4502b);stamp.position.set(.095,.052,.0058);envl.add(stamp);
 const f=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[-EW/2,0],[EW/2,0],[0,-.1]].map(p=>new THREE.Vector2(...p)))),new THREE.MeshToonMaterial({color:0xf3ece0,gradientMap:tones,side:THREE.DoubleSide}));flap.position.set(0,EH/2,-.006);flap.add(f);
 const a=Math.atan2(.1,EW/2),l=Math.hypot(.1,EW/2);for(const k of [1,-1])for(const z of [.0008,-.0008])line(flap,k*EW/4,-.05,l,k*a,z);
 /* 便せんは四つの面。左右の面は中央の折り目、上の面は横の折り目で折れる。持つのは下の面 */
 for(const k of [1,-1]){const h=new THREE.Group(),up=new THREE.Group(),page=(g,y)=>{const p=paper(PW,PH,0xffffff);p.position.set(k*PW/2,y,0);g.add(p);for(let i=0;i<3;i++)line(g,k*(PW/2-.008),y+.04-.042*i,PW-.016,0,.0012,0xc9c1b4,.006);line(g,k*PW,y,PH,90*D,.0012,0xd8d0c2,.003)};
  page(h,0);up.position.y=PH/2;page(up,PH/2);line(up,k*PW/2,PH,PW,0,.0012,0xd8d0c2,.003);h.add(up);sheet.add(h);halves.push(h);tops.push(up)}
 envl.visible=sheet.visible=false;model.add(envl,sheet)}   /* 足元が原点 */
let face;model.traverse(o=>{if(o.isMesh&&o.morphTargetInfluences)face=o});
/* 片目をつぶる形。まばたきの形から、左目だけを取り出す */
const WINK=face.morphTargetInfluences.length;{const m=face.geometry.morphAttributes.position,q=m[face.morphTargetDictionary.close].clone(),p=face.geometry.attributes.position;for(let i=0;i<p.count;i++)if(p.getX(i)<0)q.setXYZ(i,0,0,0);m.push(q);face.morphTargetInfluences.push(0)}

/* 腕・手・持ち物を、顔と体に入れない。頭の中心から見た向きごとに、表面までの長さを持っておく */
const V=(...a)=>new THREE.Vector3(...a), HEAD=V(0,.95,.03), NU=48, NV=24, hull=new Float32Array(NU*NV);
const bind=n=>{const i=face.skeleton.bones.findIndex(b=>b.name===n);return{b:face.skeleton.bones[i],i,m:face.skeleton.boneInverses[i]}}, skull=bind('face');
{const {position:p,skinIndex:j,skinWeight:w}=face.geometry.attributes,raw=new Float32Array(NU*NV),d=V();
 for(let i=0;i<p.count;i++){let k=0;for(let c=0;c<4;c++)if(j.getComponent(i,c)===skull.i)k+=w.getComponent(i,c);
   if(k<.5)continue;d.fromBufferAttribute(p,i).sub(HEAD);const l=d.length(),u=Math.floor((Math.atan2(d.x,d.z)/Math.PI/2+.5)*NU)%NU,v=Math.min(NV-1,Math.floor(Math.acos(d.y/l)/Math.PI*NV));raw[v*NU+u]=Math.max(raw[v*NU+u],l)}
 for(let v=0;v<NV;v++)for(let u=0;u<NU;u++)for(const [a,c] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])hull[v*NU+u]=Math.max(hull[v*NU+u],raw[Math.min(NV-1,Math.max(0,v+c))*NU+(u+a+NU)%NU])}
const shell=d=>{const u=(Math.atan2(d.x,d.z)/Math.PI/2+.5)*NU-.5+NU,v=Math.min(NV-1,Math.max(0,Math.acos(d.y/d.length())/Math.PI*NV-.5)),a=Math.floor(u),c=Math.floor(v),e=Math.min(NV-1,c+1);
  return lerp(lerp(hull[c*NU+a%NU],hull[c*NU+(a+1)%NU],u-a),lerp(hull[e*NU+a%NU],hull[e*NU+(a+1)%NU],u-a),v-c)};
/* 体の形。縦の軸から見た、高さと向きごとの半径 */
const chest=bind('spine003'), BY0=.14, BY1=.62, BV=12, BU=36, trunk=new Float32Array(BU*BV);
{const {position:p,skinIndex:j,skinWeight:w}=face.geometry.attributes,ok=face.skeleton.bones.map(b=>/^(spine|spine001|spine003|breast.*|pelvis.*|thigh[LR])$/.test(b.name)),raw=new Float32Array(BU*BV);
 for(let i=0;i<p.count;i++){let k=0;for(let c=0;c<4;c++)if(ok[j.getComponent(i,c)])k+=w.getComponent(i,c);const y=p.getY(i);if(k<.6||y<BY0||y>=BY1)continue;
   const x=p.getX(i),z=p.getZ(i)-.03,u=Math.floor((Math.atan2(x,z)/Math.PI/2+.5)*BU)%BU,v=Math.floor((y-BY0)/(BY1-BY0)*BV);raw[v*BU+u]=Math.max(raw[v*BU+u],Math.hypot(x,z))}
 for(let v=0;v<BV;v++)for(let u=0;u<BU;u++)for(const [a,c] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])trunk[v*BU+u]=Math.max(trunk[v*BU+u],raw[Math.min(BV-1,Math.max(0,v+c))*BU+(u+a+BU)%BU])}
const girth=q=>{const y=(q.y-BY0)/(BY1-BY0)*BV-.5;if(y<-.5||y>BV-.5)return 0;const u=(Math.atan2(q.x,q.z)/Math.PI/2+.5)*BU-.5+BU,a=Math.floor(u),c=Math.max(0,Math.floor(y)),e=Math.min(BV-1,c+1),g=Math.max(0,y-c);
  return lerp(lerp(trunk[c*BU+a%BU],trunk[c*BU+(a+1)%BU],u-a),lerp(trunk[e*BU+a%BU],trunk[e*BU+(a+1)%BU],u-a),g)};
/* ゴーグルのベルトは頭の表面に沿わせる */
{const q=[];for(let n=0;n<28;n++){const t=n/28*2*Math.PI,d=V(S(t),.36,Math.cos(t)).normalize();q.push(d.multiplyScalar(shell(d)-.004).add(HEAD).sub(V(0,1.07,0)).setY(.0))}
 const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q,true),96,.026,8,true),toon(0x1c1a19));goggles.add(m)}
/* ねじり鉢巻。頭の丸みに沿う輪を二本よじり、額の横で結ぶ */
const cap=new THREE.Group();
{const axis=V(.1,1,-.16).normalize(),ex=V(1,0,0).addScaledVector(axis,-axis.x).normalize(),ez=ex.clone().cross(axis),o=V(0,1.3,-.03),A=42*D,N=160,TW=11;
 const at=a=>ex.clone().multiplyScalar(S(a)).addScaledVector(ez,Math.cos(a)),dir=a=>axis.clone().multiplyScalar(Math.cos(A)).addScaledVector(at(a),S(A)).normalize();
 const mid=a=>{let r=0;for(let k=-4;k<5;k++)r+=shell(dir(a+k*5*D))/9;return dir(a).multiplyScalar(r+.004)};   /* 頭の丸みをならして、ぴったり沿わせる */
 for(const [f,c] of [[0,0xffffff],[Math.PI,0x3f63a8]]){const q=[];for(let i=0;i<N;i++){const a=i/N*2*Math.PI,d=dir(a),u=axis.clone().addScaledVector(d,-axis.dot(d)).normalize(),w=a*TW+f;q.push(mid(a).addScaledVector(u,.017*Math.cos(w)).addScaledVector(d,.012*S(w)).add(HEAD).sub(o))}
  cap.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q,true),260,.0185,8,true),toon(c)))}
 const ka=-38*D,k=mid(ka).add(HEAD).sub(o),d=dir(ka),kn=new THREE.Mesh(new THREE.SphereGeometry(.036,14,10),toon(0xffffff));kn.scale.set(1,.92,.9);kn.position.copy(k).addScaledVector(d,.016);cap.add(kn);
 const side=d.clone().cross(axis).normalize();for(const [x,z,t] of [[.9,.75,0],[-.5,1,1]]){const e=new THREE.Mesh(new THREE.LatheGeometry([[.008,0],[.02,.03],[.034,.075],[.036,.092],[.026,.1],[0,.098]].map(p=>new THREE.Vector2(...p)),14),toon(t?0x3f63a8:0xffffff)),v=axis.clone().multiplyScalar(z).addScaledVector(side,x).addScaledVector(d,.25).normalize();
  e.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(v.clone().cross(d).normalize(),v,v.clone().cross(d).normalize().cross(v)));e.scale.z=.38;e.position.copy(kn.position).addScaledVector(v,.014);cap.add(e)}   /* 結び目から出た端 */
 carry('face',cap,o.toArray())}
/* 当たりを見る点: [骨か物, 位置, 太さ] */
const arms=['L','R'].map(s=>{const k=s==='L'?1:-1,fa=bind('forearm'+s),ha=bind('hand'+s),at=(o,x,y,z,r)=>[o.b,V(k*x,y,z).applyMatrix4(o.m),r];
  return{side:k,up:bones['ua'+s].b,fa:bones['fa'+s],ha:bones['ha'+s],fingers:['f_index','f_middle','f_ring','f_pinky','thumb'].flatMap((n,m)=>[1,2,3].map(i=>{const b=model.getObjectByName(`${n}0${i}${s}`);return{b,i:i-1,n:m,rest:b.quaternion.clone(),up:inv.clone().multiply(b.parent.getWorldQuaternion(new THREE.Quaternion()))}})),palm:at(ha,.5,.612,.03),own:[at(fa,.31,.62,.02,.05),at(fa,.37,.62,.025,.045),at(ha,.43,.62,.03,.035),at(ha,.5,.622,.03,.035),at(ha,.57,.616,.035,.02)],
    sleeve:model.getObjectByName(`upper_arm${s}001`),cloth:[['002',.5,.05],['003',.4,.05],['003',.3,.05],['003',.22,.04]].map(([n,y,r])=>at(bind(`upper_arm${s}${n}`),.285,y,.035,r)),
    held:s==='L'?[[lamp.userData.l[0],[-.19,0,.19].map(y=>[lamp.userData.l[0],V(0,y,0),.03])]]
      :[[lamp.userData.l[1],[-.19,0,.19].map(y=>[lamp.userData.l[1],V(0,y,0),.03])]]}});
const toHead=new THREE.Matrix4(), out=new THREE.Matrix4(), toBody=new THREE.Matrix4(), outB=new THREE.Matrix4(), PQ=new THREE.Quaternion(), RQ=new THREE.Quaternion(), pw=V(), ph=V(), hitP=V(), hitN=V(), piv=V(), ax=V(), DOWN=V(0,-1,0), NONE=new THREE.Quaternion();
/* 骨を、いちばん深く入った点が外へ出る向きに少し回す。もう入っていなければ false */
function ease(bone,size,inHead,inBody,side){let deep=.002;
  for(const [o,at,r] of inHead){pw.copy(at).applyMatrix4(o.matrixWorld);ph.copy(pw).applyMatrix4(toHead).sub(HEAD);const d=shell(ph)+r-ph.length();if(d>deep){deep=d;hitP.copy(pw);hitN.copy(ph).normalize().transformDirection(out)}}
  for(const [o,at,r] of inBody){pw.copy(at).applyMatrix4(o.matrixWorld);ph.copy(pw).applyMatrix4(toBody);ph.z-=.03;const g=girth(ph),d=g+r*.8-Math.hypot(ph.x,ph.z);if(g&&d>deep){deep=d;hitP.copy(pw);ph.y=0;if(side)ph.x=side*Math.max(.1,side*ph.x);hitN.copy(ph).normalize().transformDirection(outB)}}
  if(deep===.002)return false;
  piv.setFromMatrixPosition(bone.matrixWorld);hitP.sub(piv);const l=hitP.length();ax.crossVectors(hitP,hitN);const s=ax.length()/l;if(s<.05)return false;
  RQ.setFromAxisAngle(ax.normalize(),Math.min(.4,deep*size/l/Math.max(.35,s)));bone.parent.getWorldQuaternion(PQ);
  bone.quaternion.premultiply(PQ).premultiply(RQ).premultiply(PQ.invert());bone.updateWorldMatrix(false,true);return true}
/* 手の向き: 指の向きと、手のひらの向きから */
const basis=new THREE.Matrix4(), aim=(k,f,p)=>{const x=f.clone().normalize().multiplyScalar(k),y=p.clone().addScaledVector(f,-p.dot(f)/f.lengthSq()).normalize().negate(),z=x.clone().cross(y);return new THREE.Quaternion().setFromRotationMatrix(basis.makeBasis(x,y,z))};
/* 指の曲げ: 人差し指・中指・薬指・小指・親指の順に、付け根・中・先。HOOK は長さの違う指が、どれも紙の手前で曲がって先が触れる */
const HOOK={1:[[0,-98,-6],[0,-105,-6],[0,-101,-6],[0,-92,-4],[-82,-6,0]],[-1]:[[0,-98,-6],[0,-96,-6],[0,-93,-6],[0,-92,-4],[-82,-6,0]]}, AWAY=[-168,-4,0], same=(f,t)=>[f,f,f,f,t], FLAT5=same([-2,-3,-2],[-6,4,4]), REST5=same([-14,-18,-12],[-24,-6,0]);
/* 板の左右の端を持つ手。指は端の外を通って相手側へ回り、親指は本人側を押さえる。左右で指の長さが違うので、手首の置き場所も違う */
const edgeGrip=(k,obj,half,y,z=.006)=>({p:V(k*(half+.015),y,z-(k>0?.085:.071)).applyQuaternion(obj.quaternion).add(obj.position),q:obj.quaternion.clone().multiply(aim(k,V(0,0,1),V(-k,0,0))),c:HOOK[k]});
/* 持ち替え: 指を開き、手を外へ逃がして動かし、指を閉じる。親指は裏を滑らせる */
const between=(a,b,w,out=0,open=0)=>{const m=open?step(.2,.8,w):w,o=open?step(0,.22,w)*(1-step(.78,1,w)):0;
  return{e:lerp(a.e||0,b.e||0,w),l:lerp(a.l||1,b.l||1,w),p:a.p.clone().lerp(b.p,m).add(V(out*(open?o:4*w*(1-w)),0,0)),q:a.q.clone().slerp(b.q,m),c:a.c.map((f,i)=>f.map((v,j)=>lerp(v,b.c[i][j],m)*(i<4?1-open*o:1)))}};
const Q1=new THREE.Quaternion(), Q2=new THREE.Quaternion(), modelQ=new THREE.Quaternion(), worldTurn=(b,q)=>{b.parent.getWorldQuaternion(PQ);b.quaternion.premultiply(PQ).premultiply(q).premultiply(PQ.invert());b.updateWorldMatrix(false,true)};
const wpos=b=>V().setFromMatrixPosition(b.matrixWorld);
/* 手首を p へ、手を q の向きへ。ひじは下と外へ曲がる。届かない分だけ腕を伸ばす */
function reach(a,{p,q,c,e:fore=0,l:slack=1},w){   /* fore: ひじを前へ出す　slack: 腕のゆとり。大きいほどひじが曲がる */
  const {up,fa,ha,side:k}=a;let S0=wpos(up),E0=wpos(fa.b),W0=wpos(ha.b),T=model.localToWorld(p.clone());T=W0.clone().lerp(T,w);
  let l1=E0.distanceTo(S0),l2=W0.distanceTo(E0),d=T.distanceTo(S0);const s=Math.min(1.6,Math.max(1,d*slack/((l1+l2)*.985)));a.stretch=s;
  if(s>1){fa.b.position.multiplyScalar(s);ha.b.position.multiplyScalar(s);up.updateWorldMatrix(false,true);l1*=s;l2*=s;E0=wpos(fa.b)}
  const dir=T.clone().sub(S0).normalize(),pole=V(k*(1.25-.15*fore),-.75-.35*fore,-.05+.65*fore).applyQuaternion(turn.getWorldQuaternion(Q1)).lerp(E0.clone().sub(S0).normalize(),1-w);pole.addScaledVector(dir,-pole.dot(dir)).normalize();
  d=Math.min(d,(l1+l2)*.999);const x=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-x*x)),E1=S0.clone().addScaledVector(dir,x).addScaledVector(pole,h);
  worldTurn(up,Q1.setFromUnitVectors(E0.sub(S0).normalize(),E1.clone().sub(S0).normalize()));
  const e=wpos(fa.b);worldTurn(fa.b,Q1.setFromUnitVectors(wpos(ha.b).sub(e).normalize(),T.clone().sub(e).normalize()));
  model.getWorldQuaternion(modelQ);const goal=ha.b.getWorldQuaternion(new THREE.Quaternion()).slerp(modelQ.clone().multiply(q).multiply(ha.up).multiply(ha.rest),w);
  /* 手首のねじれを、前腕に半分わける */
  const ax1=wpos(ha.b).sub(wpos(fa.b)).normalize(),side=(qw,o)=>{const v=V(0,0,1).applyQuaternion(qw.clone().multiply(o.up.clone().multiply(o.rest).invert()));return v.addScaledVector(ax1,-v.dot(ax1)).normalize()},v1=side(fa.b.getWorldQuaternion(Q2),fa),v2=side(goal,ha);
  worldTurn(fa.b,Q1.setFromAxisAngle(ax1,.5*Math.atan2(v1.clone().cross(v2).dot(ax1),v1.dot(v2))));
  ha.b.quaternion.copy(ha.b.parent.getWorldQuaternion(PQ).invert().multiply(goal));
  for(const f of a.fingers){const r=c[f.n][f.i],[x,y,z]=r.length?r:[0,0,r];Q.setFromEuler(E.set(x*w*D,y*k*w*D,z*k*w*D));U.copy(f.up).invert();f.b.quaternion.copy(U).multiply(Q).multiply(f.up).multiply(f.rest)}
  ha.b.updateWorldMatrix(false,true)}
/* 手のひらを合わせる。指先を前へ倒し、手首を折らない */
const PRAY=k=>({e:1,p:V(k*.021,.5,.262),q:aim(k,V(0,.34,.94),V(-k,0,0)),c:FLAT5});
/* 両手を上げる。ひじを曲げ、手のひらは正面 */
const CHEER=k=>({l:1.25,p:V(k*.43,.78,.08),q:aim(k,V(k*.22,1,0),V(0,0,1)),c:same([-4,-4,-2],[6,0,0])});
/* 握った手をあごの下に当てる。体に付き、頭の動きには半分だけ付いていく */
function chin(k){const M=model.matrixWorld.clone().invert(),A=M.clone().multiply(outB),B=M.multiply(out),at=V(k*.055,.595,.265),q=new THREE.Quaternion().setFromRotationMatrix(A);
  const h=at.clone().applyMatrix4(B),p=at.applyMatrix4(A);p.y=lerp(p.y,h.y,.8);p.x=lerp(p.x,h.x,.25);return{l:1.2,p,q:q.multiply(aim(k,V(-k*.2,1,.12),V(0,.1,-1))),c:same([-30,-70,-40],[-24,-14,0])}}
/* おなかに手を添える。体の曲げに付いていく */
function belly(k){const m=model.matrixWorld.clone().invert().multiply(outB),q=new THREE.Quaternion().setFromRotationMatrix(m);return{p:V(k*.17,.5,.235).applyMatrix4(m),q:q.multiply(aim(k,V(-k*.72,-.62,.12),V(0,.1,-1))),c:REST5}}
/* 棒を持つ手。棒の上で、つまむ所から l だけ先の点を P に置き、棒を u、指を f の向きへ */
function hold(k,{at,u:a,c},P,l,u,f){const mir=v=>V(k*v.x,v.y,v.z),n=V(...a).normalize(),R=frame(mir(u),mir(f)).multiply(frame(n,V(1,0,0)).invert());
  return{p:P.clone().sub(mir(V(...at).addScaledVector(n,l).applyQuaternion(R))),q:aim(k,mir(V(1,0,0).applyQuaternion(R)),mir(V(0,-1,0).applyQuaternion(R))),c}}
/* カメラを目に当てる／顔の前へ離す。両手は取っ手へ */
const EYE=V(-.0905,1.057,.29), LOW=[[-.019,1.022,.362],[2,6]];
function film(t){const {c,low,roll}=reel(t),m=model.matrixWorld.clone().invert(),h=m.clone().multiply(out),b=body(),q1=new THREE.Quaternion().setFromRotationMatrix(h),q2=new THREE.Quaternion().setFromRotationMatrix(b).multiply(new THREE.Quaternion().setFromEuler(E.set(LOW[1][0]*D,LOW[1][1]*D,0)));
  cine.position.copy(EYE).applyMatrix4(h).lerp(V(...LOW[0]).applyMatrix4(b),low);cine.quaternion.copy(q1).slerp(q2,low);spools.forEach((g,i)=>g.rotation.z=-roll*(i?3.1:2.6));cine.userData.red.visible=low<.5&&c%1<.6}
function cameraman(k,t){const g=k>0?GRIP.L:GRIP.R,low=reel(t).low,q=new THREE.Quaternion().setFromRotationMatrix(body());return{e:g.e[0],l:g.e[1],...hold(k,g,V(...g.o).applyQuaternion(cine.quaternion).add(cine.position),0,V(...GRIP.up).applyQuaternion(cine.quaternion),V(...blend([[g.f,1-low],[g.g,low]])).applyQuaternion(q))}}
/* 絵の向き canvas・高さ・こちら向き で場所を書く。x y z の順 */
const frame=(a,b)=>{const x=a.clone().normalize(),y=b.clone().addScaledVector(x,-b.dot(x)).normalize();return new THREE.Quaternion().setFromRotationMatrix(basis.makeBasis(x,y,x.clone().cross(y)))};
const STUDIO={wide:{c:V(.77,0,.64),v:V(-.64,0,.77)},slim:{c:V(-.82,0,.57),v:V(.57,0,.82)}};
const put=(s,a)=>V(0,a[1],0).addScaledVector(s.c,a[0]).addScaledVector(s.v,a[2]), blend=l=>l[0][0].map((_,i)=>l.reduce((n,[a,w])=>n+a[i]*w,0));
const body=()=>model.matrixWorld.clone().invert().multiply(outB);
/* 筆先の場所 tip、筆の向き u、指の向き f から、筆を持つ右手を決める。体の曲げに付いていく */
const HOLD={wide:{see:[[.474,.822,.284],[.932,.361,.042],[-.682,.075,.728]],dip:[[.3,.475,.3],[.803,-.1,-.587],[.88,-.037,.474]],draw:[[.482,.66,.302],[.997,.026,.07],[-.956,.115,.27]],show:[[.41,.792,.228],[.911,.299,-.285],[.67,.615,.416]]},
  slim:{see:[[.749,.587,.097],[.981,-.082,.173],[.792,.48,.376]],dip:[[.21,.475,.37],[-.597,.005,.802],[.766,.179,.618]],draw:[[.602,.264,.207],[.629,-.664,.405],[.787,-.038,.616]],show:[[.627,.906,-.104],[.578,.572,-.582],[.691,.721,-.061]]}};
function painter(t){const {wide,c,dip,draw,show,dab,line,lift}=easel(t),s=STUDIO[wide?'wide':'slim'],H=HOLD[wide?'wide':'slim'],l=i=>[[H.see[i],1-draw-show],[H.draw[i],draw],[H.show[i],show]];
  const a=blend(l(0)),q=body(),Qb=new THREE.Quaternion().setFromRotationMatrix(q);
  if(wide){a[0]+=draw*(.03*dab-.04*lift+.012*(1-line*line));a[1]+=draw*.05*line}else{a[0]+=draw*(.045*line+.02*dab);a[1]+=draw*(-.028*dab+.035*lift)}
  const [wx,wy,wz]=write(c),paperTip=model.worldToLocal(fan.localToWorld(V(wx,PIVOT+wy,.003+wz))),tip=put(s,a).applyMatrix4(q).lerp(paperTip,dip);   /* 書く時は、穂先を扇の上へ */
  const way=i=>put(s,blend([[blend(l(i)),1-dip],[H.dip[i],dip]])).applyQuaternion(Qb);
  return hold(-1,PEN,tip,PEN.tip,way(1),way(2))}
/* 扇を持つ左手。[握る所, 扇の上, 指の向き] を、ふだんと、こちらへ見せる時の二組。FANTURN は手の中での扇の向き */
let TURN=null;
const FAN={wide:[[.292,.387,.045],[.228,.945,.234],[.35,-.753,.557],[.242,.42,.159],[.193,.966,.169],[.412,-.73,.545]],slim:[[-.015,.429,.348],[.418,.863,.282],[.401,-.855,.329],[.003,.507,.376],[.088,.91,.404],[.417,-.854,.312]]};
function fanner(t){const {wide,show,dip}=easel(t),s=STUDIO[wide?'wide':'slim'],F=FAN[wide?'wide':'slim'],q=body(),_=fan.userData.turn(TURN??FANTURN[wide?'wide':'slim']),Qb=new THREE.Quaternion().setFromRotationMatrix(q),v=i=>put(s,blend([[F[i],1-show],[F[i+3],show]])),a=v(0);a.y+=.006*S(t*1.3)*(1-dip);
  return hold(1,GRIP.L,a.applyMatrix4(q),0,v(1).applyQuaternion(Qb),v(2).applyQuaternion(Qb))}
/* 封筒と便せんを動かし、手をその端へ運ぶ */
function grasp(wWait,wPray,wLook,wPaint,t,wSit){
  for(const a of arms){a.stretch=1;for(const f of a.fingers)f.b.quaternion.copy(f.rest)}
  if(wPray>.001)for(const a of arms)reach(a,PRAY(a.side),wPray);
  if(wLook>.001)for(const a of arms)reach(a,a.side<0?chin(-1):belly(1),wLook);
  if(wPaint>.001)for(const a of arms)reach(a,a.side<0?painter(t):fanner(t),wPaint);
  if(wSit>.001){film(t);for(const a of arms)reach(a,cameraman(a.side,t),wSit)}
  envl.visible=sheet.visible=false;if(wWait<.001)return;
  const {T,joy,grab,pull,flap:open,slide,rTo,ahead,front,lTo,mid,spread,thumbs,shut,pray}=wait(clock),lean=14*D*pull,n=V(0,-S(lean),Math.cos(lean)),u=V(0,Math.cos(lean),S(lean));
  envl.position.set(0,lerp(.52,.45-.03*step(4.28,4.75,T),pull),lerp(.47,.315,pull)-.03*step(4.6,4.9,T));envl.rotation.set(lean,0,0);flap.rotation.x=Math.PI*.96*open;
  const out=envl.position.clone().addScaledVector(u,slide),rd=V(0,lerp(.405,.495,shut),lerp(.325,.355,shut));sheet.position.copy(out).addScaledVector(n,.035*ahead).lerp(rd,front);sheet.rotation.set(lean+8*D*spread,0,0);
  const left=swell(1-step(.12,1,shut)),w=lerp(.9,1,step(4.35,4.7,T))*left,ps=step(.1,.8,shut)*38*D;   /* 読み終えたら、寄せた両手の間で縮んで消える */
  halves.forEach((h,i)=>{h.rotation.y=(i?1:-1)*ps;h.position.z=-PW*S(ps)});sheet.scale.set(w||1e-4,left||1e-4,left||1e-4);for(const u of tops)u.rotation.x=-Math.PI*.985*(1-spread);
  const near=wWait>.98;envl.visible=near&&T>1.5&&T<5.36;envl.scale.setScalar(Math.max(1e-4,1-step(4.98,5.36,T)));sheet.visible=near&&T>3.4&&T<11;   /* 空の封筒は便せんの後ろで縮む */
  for(const a of arms){const k=a.side,half=Math.max(.006,PW*w*Math.cos(ps)),onEnv=edgeGrip(k,envl,EW/2,k>0?-.01:.01),onSheet=edgeGrip(k,sheet,half,k>0?0:lerp(.045,0,mid),.0015);
    let g=k>0?between(onEnv,onSheet,lTo,.035,.8):between(onEnv,onSheet,rTo,-.035,.8);
    g.c=g.c.map((f,i)=>i<4?f:f.map((v,j)=>lerp(v,AWAY[j],thumbs)));if(shut>0)g.e=shut;if(shut>0)g.c=g.c.map((f,i)=>i<4?f.map((v,j)=>lerp(v,FLAT5[i][j],step(0,.3,shut))):shut<.3?[lerp(f[0],-366,step(.02,.3,shut)),f[1],f[2]]:FLAT5[4]);   /* 親指は外側を回して伸ばす */
    g=T<8?between(joy>0?between(belly(k),CHEER(k),joy,k*.15):belly(k),g,grab,k*.07,1):pray<.999||T<11.6?(T<11.6?between(g,PRAY(k),pray):between(belly(k),PRAY(k),pray,k*.055,.3)):PRAY(k);
    reach(a,g,wWait)}}
function clear(){
  for(const a of arms){a.sleeve.quaternion.copy(a.hang??=a.sleeve.quaternion.clone());a.fa.b.position.copy(a.f0??=a.fa.b.position.clone());a.ha.b.position.copy(a.h0??=a.ha.b.position.clone())}
  place.updateWorldMatrix(false,true);out.multiplyMatrices(skull.b.matrixWorld,skull.m);toHead.copy(out).invert();outB.multiplyMatrices(chest.b.matrixWorld,chest.m);toBody.copy(outB).invert();const size=out.getMaxScaleOnAxis();
  for(const {up,own,held,sleeve,cloth,side} of arms){const pts=[...own,...held.filter(([o])=>o.scale.x>.5).flatMap(h=>h[1])],body=own.slice(1);
    for(let n=0;n<14&&ease(up,size,pts,body);n++);}
}
/* 袖は重さで下へ垂れ、体に入らない */
function drape(size){for(const {sleeve,cloth,side} of arms){
    piv.setFromMatrixPosition(sleeve.matrixWorld);hitP.copy(cloth[3][1]).applyMatrix4(cloth[3][0].matrixWorld).sub(piv).normalize();RQ.setFromUnitVectors(hitP,DOWN).slerp(NONE,.25);
    sleeve.parent.getWorldQuaternion(PQ);sleeve.quaternion.premultiply(PQ).premultiply(RQ).premultiply(PQ.invert());sleeve.updateWorldMatrix(false,true);
    for(let n=0;n<10&&ease(sleeve,size,[],cloth,side);n++);}
}
const shut=face.morphTargetDictionary.close;
/* まばたき: すばやく閉じ、ゆっくり開く。間は 2〜6 秒で不ぞろい、ときどき 2 回続ける */
let next=2;
const blink=t=>{const d=t-next;if(d<0)return 0;if(d>.3){next=t+(Math.random()<.2?.12:2+Math.random()*4);return 0}
  return d<.08?step(0,.08,d):d<.12?1:1-step(.12,.3,d)};
const MOUTH={fall:t=>[4,1],vr:t=>[2,.5+.5*S(t*.9)],live:t=>[0,Math.abs(S(t*4.2))],sit:t=>{const {low,you}=reel(t);return you>.5?[0,.8]:low>.5?[4,.4]:[1,.45]},pray:t=>[S(t*1.1)>0?0:4,.3+.7*Math.abs(S(t*5.2))],look:t=>[S(t*.9)>.3?1:4,.45],paint:t=>{const {dip,draw,show}=easel(t);return show>.5?[0,.75]:draw>.5?[4,.55]:dip>.5?[1,.5]:[S(t*.9)>.3?1:4,.45]},hang:t=>[1,.6],wait:t=>{const {joy,see,read,glad}=wait(clock);return joy+glad>.4?[0,.6+.4*Math.abs(S(t*9))]:read>.5?[S(t*1.3)>0?0:4,.15+.45*Math.abs(S(t*4.6))]:see>.5?[4,.8]:[1,.4]}};

const E=new THREE.Euler(), Q=new THREE.Quaternion(), U=new THREE.Quaternion();
const part=(P,k)=>k==='w1'||k==='w2'?P.waist?P.waist.map(v=>v/2):FLAT:P[k]||FLAT;   /* 腰の曲げは背骨の二か所に分ける */
function pose(a,b,w,t){
  const A=POSE[a](t),B=POSE[b](t);
  for(const k in bones){
    const o=bones[k],p=part(A,k),q=part(B,k);
    Q.setFromEuler(E.set(lerp(p[0],q[0],w)*D,lerp(p[1],q[1],w)*D,lerp(p[2],q[2],w)*D));
    U.copy(o.up).invert();o.b.quaternion.copy(U).multiply(Q).multiply(o.up).multiply(o.rest);
  }
  const r=[0,1,2,3,4].map(i=>lerp(A.root[i]||0,B.root[i]||0,w));
  turn.rotation.set((r[0]-360*w)*D,r[1]*D,r[2]*D);
  return r;
}
/* 手紙: 鳥が上から運んできて、郵便受けの真上で落とす。郵便受けは受け取ってはずみ、旗が上がる */
const flag=document.querySelector('.flag'),lid=document.querySelector('.lid');
function send(h,near){
  const c=clock%LOOP,go=HIT-.5,come=1-step(go-2,go-.35,c),d=Math.max(0,Math.min(1,(c-go)/.5)),off=Math.max(0,c-go-.12)**2*.9,f=c-HIT,b=f>0?Math.exp(-5*f)*Math.cos(17*f)*.1:0;
  const on=near>.98&&c>go-2,flap=S(c*(off?30:24)),x=home.sx+h*(.17*come+.2*off),y=home.sy-h*(.5+.6*come+off-.012*flap),turn=1-2*step(go+.05,go+.3,c);
  bird.style.opacity=on&&off<1?1:0;bird.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%) scaleX(${turn.toFixed(3)}) rotate(${(6*come+14*Math.min(1,off*4)).toFixed(1)}deg)`;
  wing.style.transform=`rotate(${(8-34*flap).toFixed(1)}deg) scaleY(${(.86+.14*flap).toFixed(3)})`;
  letter.style.opacity=on&&d<1?1:0;
  letter.style.transform=`translate(${lerp(d?home.sx:x,home.sx,d).toFixed(1)}px,${(d?lerp(home.sy-h*.37,home.sy+h*.08,d*d):y+h*.13).toFixed(1)}px) rotate(${(5*S(c*5)*(1-d)).toFixed(1)}deg) translate(-50%,-50%)`;
  for(const p of posts)p.style.transform=b?`scale(${(1+b*.6).toFixed(3)},${(1-b).toFixed(3)})`:'';flag.classList.toggle('up',near>.98&&f>0&&f<1.6);const reachIn=near>.98&&f>1.5&&f<3;lid.classList.toggle('open',reachIn);posts[1].classList.toggle('over',reachIn)}
let since=0;
let wear=null,ahead=true;                            /* wear: ゴーグルの出ぐあい 0〜1　ahead: 下へ進んでいるか */
let way=null,last=0;                                 /* way: 何番目の居場所にいるか（1.5 なら 1 と 2 のあいだ） */
function draw(ms){
  const t=still?0:ms/1000,mid=scrollY+innerHeight/2,n=spot.length;
  let i=0;while(i<n-2&&spot[i+1].y<=mid)i++;
  const end=scrollY+innerHeight>=document.documentElement.scrollHeight-4;
  const to=end?n-1:i+step(.3,.74,1-(spot[i+1].y-mid)/Math.min(spot[i+1].y-spot[i].y,innerHeight*1.35));   /* 次の居場所の手前でだけ飛ぶ */
  const dt=Math.min(.1,(ms-last)/1000);if(way!==null&&to!==way)ahead=to>way;
  way=way===null||still?to:to+(way-to)*Math.exp(-dt*13);last=ms;
  if(Math.abs(way-to)<.0005)way=to;
  i=Math.min(n-2,Math.floor(way));const w=way-i,a=spot[i],b=spot[i+1],pa=a.p,pb=b.p;
  const h=lerp(a.h,b.h,w)*(1-(innerWidth<700?.5:.3)*S(Math.PI*w)),k=h/UNIT,x=lerp(a.x,b.x,w),y=lerp(a.y,b.y,w);
  cv.style.transform=`translate3d(${x-BOX*k/2}px,${y-BOX*k/2}px,0) scale(${k})`;
  if(y+BOX*k/2<scrollY-200||y-BOX*k/2>scrollY+innerHeight+200)return;
  const near=(pa==='wait'?1-w:0)+(pb==='wait'?w:0);since=near<.98?t:since;clock=t-since;
  const r=pose(pa,pb,w,t);place.position.set(r[4]*UNIT/600,r[3]*UNIT/600,0);place.scale.setScalar(UNIT/TALL);
  const on=n=>Math.max(.0001,(pa===n?1-w:0)+(pb===n?w:0));
  /* ゴーグルは、宙返りで顔が向こうを向いたら、頭の中からにゅっと出る。外す時も同じところで引っ込む。速く回る時は、正面を向く前に終わらせる */
  const worn=(w<(ahead?.3:.7)?pa:pb)==='vr',spin=(ahead?w-.3:.7-w)/.5;wear=wear===null||still?+worn:worn?Math.min(1,Math.max(spin-.2,wear+dt/.34)):Math.max(0,Math.min(1-spin,wear-dt/.34));
  goggles.visible=wear>0;goggles.scale.setScalar(lerp(.7,1,swell(step(0,1,wear))));peg.scale.setScalar(Math.max(.0001,step(.9,1,on('hang'))));   /* 紐から離れたら洗濯ばさみは外れる */
  const kit=swell(step(.55,1,on('paint')));for(const g of [cap,brush,fan]){g.visible=kit>0;g.scale.setScalar(Math.max(.0001,kit))}if(innerWidth>700)cap.scale.x*=-1;   /* かぶり物は、いつも見る人の側へ傾ける */
  {const z=swell(step(.55,1,on('sit')));cine.visible=z>0;cine.scale.setScalar(Math.max(.0001,z))}
  {const c=t%EASEL;hair.color.copy(DRY).lerp(WET,c<2.8?1:1-step(5.5,13,c)*(1-step(13.2,14.8,c)));marks.forEach((m,i)=>{const k=step(SAN[i][0],SAN[i][1],c);m.visible=k>0;m.scale.set(Math.max(.001,k),1.6,1);m.material.color.copy(WET).lerp(PAPER,step(14.1,14.9,c))})}   /* 穂先の墨は、描くうちにかすれる。「三」は、次の一回りの前に消える */
  lamp.userData.l.forEach(l=>l.scale.setScalar(on('live')));
  const f=face.morphTargetInfluences;f.fill(0);for(const [n,k] of [[pa,1-w],[pb,w]]){const [i,v]=MOUTH[n](t);f[i]+=v*k}
  f[shut]=still?0:blink(t);f[WINK]=on('sit')>.9?(1-reel(t).low)*(1-f[shut]):0;
  clear();grasp(near,on('pray'),on('look'),on('paint'),t,on('sit'));drape(place.scale.x);send(h,near);gl.render(scene,cam);
}

cv.classList.add('on');
gl.setAnimationLoop(draw);
