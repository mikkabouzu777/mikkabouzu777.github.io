import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const D=Math.PI/180, still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const S=Math.sin, lerp=(a,b,t)=>a+(b-a)*t, step=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};

/* 手紙を待つ。一回りの秒と、届く時。届いてからの順: 跳ぶ→開けて取る→両手で持つ→封を開く→紙を引き出す→封筒をしまう→広げて読む→しまう */
const LOOP=17.4, HIT=5.6;let clock=0;
function wait(c){c%=LOOP;const T=c-HIT,on=(a,b,e=.45)=>step(a,a+e,T)*(1-step(b-e,b,T)),up=(a,b)=>step(a,b,T);
  return{T,peek:on(-4.9,-2.9),away:on(-2.7,-1.1),see:on(-1.2,.2),joy:on(.1,1,.2),air:leap(T-.05),take:on(1,2.3,.4),holdL:on(1.65,11),holdR:on(1.8,10.25),pull:on(3,4.25,.55),hide:on(3.65,4.55,.42)+on(10.05,10.95,.42),
    grab:up(1.5,1.72),shift:up(1.65,2.1),flap:up(2.45,2.95),free:up(2.98,3.06),spread:up(4.6,5.1)*(1-up(9.55,9.95)),read:on(5,8.7),glad:on(8.6,9.7,.3),swap:up(9.98,10.06)}}
/* 一回跳ぶ: 沈む→跳ぶ→着地で沈む。足の裏からの高さ */
function leap(t){return t<0||t>.95?0:t<.2?-.034*S(Math.PI/2*t/.2):t<.26?lerp(-.034,.0,(t-.2)/.06):t<.68?.13*S(Math.PI*(t-.26)/.42):-.036*S(Math.PI*(t-.68)/.27)}
/* 足の裏を地面に付けたまま沈む（負）／足を垂らして浮く（正） */
function legs(y){const a=y<0?Math.acos(Math.max(-1,1+y/.209))/D:0,u=y>0?Math.min(1,y/.06):0;return{thL:[-a-18*u,0,3],thR:[-a+8*u,0,-3],shL:[2*a+34*u,0,0],shR:[2*a+26*u,0,0],ftL:[-a+20*u,0,-3],ftR:[-a+20*u,0,3]}}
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
  sit:t=>({root:[0,-22,0,0],
    uaL:[0,-14,-56],uaR:[0,14,56],faL:[0,-30,0],faR:[0,30,0],
    thL:[-82,-8,0],thR:[-82,8,0],shL:[62+16*S(t*2),0,0],shR:[62-16*S(t*2),0,0],face:[14+3*S(t*.9),16*S(t*.45),0]}),
  /* 合掌して読経する */
  pray:t=>({root:[0,30,0,0],waist:[4+3*S(t*1.6),0,0],
    uaL:[0,-98,-26],uaR:[0,98,26],faL:[0,-62,4],faR:[0,62,-4],haL:[0,24,96],haR:[0,-24,-96],
    thL:[0,0,2],thR:[0,0,-2],shL:[0,0,0],shR:[0,0,0],face:[9+4*S(t*1.6),0,2*S(t*.8)]}),
  /* 袖を広げてこちらを向く */
  open:t=>({root:[0,-10,0,0],
    uaL:[0,0,6+7*S(t*2.2)],uaR:[0,0,-6-7*S(t*2.2)],faL:[0,0,26+6*S(t*2.2-.6)],faR:[0,0,-26-6*S(t*2.2-.6)],
    thL:[0,0,3],thR:[0,0,-3],shL:[0,0,0],shR:[0,0,0],face:[-2+2*S(t*2.2),5*S(t*.7),6*S(t*1.1)]}),
  /* 洗濯ばさみで頭のてっぺんを留められて揺れる。root の 5 つ目は横のずれで、留めた所を動かさない */
  hang:t=>{const a=7*S(t*1.7);return{root:[0,16,a,300*(1-Math.cos(a*D)),300*S(a*D)],
    uaL:[0,0,-62-a],uaR:[0,0,62-a],faL:[0,0,-6-a],faR:[0,0,6-a],
    thL:[5*S(t*1.7-.8),0,4-a*.7],thR:[-5*S(t*1.7-.8),0,-4-a*.7],shL:[8,0,0],shR:[4,0,0],face:[6,10*S(t*.5),-a*.25]}},
  /* 郵便受けの横で手紙を待ち、来たら読む。足は地面に付けたまま、腰から傾く */
  wait:t=>{const {peek,away,see,joy,air,take,holdL,holdR,pull,hide,read,glad}=wait(clock),k=S(clock*2.2),q=(clock*.7)%1,line=read*(q<.8?lerp(10,-10,q/.8):lerp(-10,10,(q-.8)/.2)),idle=1-Math.max(joy,take,holdL);
    return{root:[0,22,0,420*(air-.012*glad*(1-Math.cos(clock*9)))],...legs(air-.012*glad*(1-Math.cos(clock*9))),
    waist:[7*peek+5*take+4*holdL-5*see*idle-4*joy,16*peek-16*away+16*take-7*hide,-11*peek+4*away-15*take+1.8*k*idle],
    uaL:mix([0,-66,-44+1.5*k],[[0,0,32],joy],[[0,4,-3],take],[[0,-85,-20],holdL],[[0,-85,-46],pull*(1-Math.min(1,hide))],[[0,66,-50],hide]),uaR:mix([0,66,44-1.5*k],[[0,0,-32],joy],[[0,0,54],take],[[0,85,20],holdR],[[0,85,-6],pull]),
    faL:mix([0,-60,0],[[0,0,16],joy],[[0,0,0],take],[[0,-25,0],holdL],[[0,58,0],hide]),faR:mix([0,60,0],[[0,0,-16],joy],[[0,0,0],take],[[0,25,0],holdR]),
    face:[3+9*peek-4*away-12*see*idle-7*joy+7*take+14*holdL-14*glad,8*peek-26*away+16*see*idle+10*take*(1-holdL)+line,-3*peek+4*away+2*k*idle+5*S(clock*4.5)*glad]}}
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
const letter=document.querySelector('.mail'),post=document.querySelector('.post');let home={x:0,y:0,sx:0,sy:0};   /* 最後のページの左上と、ポストの差し入れ口 */
let spot=[];
function survey(){
  spot=seats.map(s=>{const r=s.getBoundingClientRect();return{x:r.left+scrollX+r.width/2,y:r.top+scrollY+r.height/2,h:r.height,p:innerWidth<=700&&s.dataset.narrow||s.dataset.pose}});
  const px=Math.round(Math.min(1200,BOX*Math.max(...spot.map(s=>s.h))/UNIT*Math.min(devicePixelRatio,2)));
  if(cv.width!==px)gl.setSize(px,px,false);
  const e=post.parentElement.getBoundingClientRect(),q=post.parentElement.querySelector('[data-pose]').getBoundingClientRect();
  home={x:e.left+scrollX,y:e.top+scrollY,w:e.width,sx:q.left+q.width/2-e.left+q.height*(.45+.6*.5/206),sy:q.bottom-e.top-q.height*.6*(206-43)/206};home.bx=home.sx;home.by=q.bottom-e.top-q.height*.6*(206-60)/206;letter.parentElement.style.height=home.sy+'px';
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

/* 封筒と、二つ折りの便せん。封筒は背・便せん・前の順に重なり、便せんは内側からせり上がる */
const sheetOf=(w,h,c)=>new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshToonMaterial({color:c,gradientMap:tones,side:THREE.DoubleSide}));
const envl=new THREE.Group(),flap=new THREE.Group(),sheet=new THREE.Group(),lower=new THREE.Group();
{const line=(g,x,y,w,a,z,c=0xb9b1a4,t=.006)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,t),new THREE.MeshBasicMaterial({color:c,side:THREE.DoubleSide}));m.position.set(x,y,z);m.rotation.z=a;g.add(m)};
 const back=sheetOf(.28,.18,0xe4dccd),front=sheetOf(.28,.18,0xffffff);back.position.z=-.012;front.position.z=.012;envl.add(back,front,flap);
 for(const y of [.088,-.088])line(envl,0,y,.28,0,.0135);for(const x of [.138,-.138])line(envl,x,0,.18,90*D,.0135);
 const f=new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape([[-.14,0],[.14,0],[0,-.105]].map(p=>new THREE.Vector2(...p)))),new THREE.MeshToonMaterial({color:0xf3ece0,gradientMap:tones,side:THREE.DoubleSide}));flap.position.set(0,.09,.016);flap.add(f);
 line(flap,-.07,-.0525,.172,-36.9*D,.001);line(flap,.07,-.0525,.172,36.9*D,.001);
 const seal=new THREE.Mesh(new THREE.CircleGeometry(.019,24),new THREE.MeshBasicMaterial({color:0xe4502b,side:THREE.DoubleSide}));seal.position.set(0,-.088,.003);flap.add(seal);
 const page=g=>{const p=sheetOf(.25,.15,0xffffff);p.position.y=-.075;g.add(p);for(let i=0;i<3;i++)line(g,0,-.035-.042*i,.19,0,.002,0xc9c1b4,.007)};
 page(sheet);page(lower);lower.position.y=-.15;sheet.add(lower);for(const x of [.124,-.124]){line(sheet,x,-.075,.15,90*D,.002,0xd8d0c2,.004);line(lower,x,-.075,.15,90*D,.002,0xd8d0c2,.004)}line(lower,0,-.149,.25,0,.002,0xd8d0c2,.004);
 turn.add(envl,sheet)}
/* 手の位置から封筒と便せんを置く。手より先に動かないので、必ず持って見える */
const boxAt=new THREE.Vector3();
function letterInHand(near){
  const {T,grab,shift,flap:open,free,spread,hide,swap}=wait(clock),show=near>.98;envl.visible=show&&T>1.5&&T<4.12;sheet.visible=show&&T>2.45&&T<10.62;if(!envl.visible&&!sheet.visible)return;
  turn.updateWorldMatrix(false,true);const [L,R]=arms.map(a=>turn.worldToLocal(a.palm[1].clone().applyMatrix4(a.palm[0].matrixWorld))),W=.128;
  const inL=L.clone().add(V(hide<.5?lerp(lerp(0,-W,shift),.02,hide*2):lerp(.02,-.06,hide*2-1),-.05*hide,0)),e=turn.worldToLocal(boxAt.clone()).lerp(inL,grab),lean=lerp(0,16*D,shift);
  envl.position.copy(e);envl.rotation.set(lean*(1-hide),70*D*hide,0);envl.scale.setScalar(1-step(3.98,4.12,T));flap.rotation.x=-Math.PI*.97*open;
  const inR=R.clone().add(V(W,0,0)),rise=Math.max(0,R.y-L.y)*free/Math.cos(lean),p=T<9?e.clone().add(V(0,rise*Math.cos(lean),rise*S(lean))).lerp(inR,step(3.62,3.85,T)):inR.lerp(inL,swap),put=T>9?hide:0;
  sheet.position.set(p.x,p.y+.075*Math.cos(lean),p.z+.075*S(lean));sheet.rotation.set(lean*(1-put),70*D*put,0);sheet.scale.setScalar(1-step(10.48,10.62,T));lower.rotation.x=Math.PI*.985*(1-spread)}

let face;model.traverse(o=>{if(o.isMesh&&o.morphTargetInfluences)face=o});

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
/* 当たりを見る点: [骨か物, 位置, 太さ] */
const arms=['L','R'].map(s=>{const k=s==='L'?1:-1,fa=bind('forearm'+s),ha=bind('hand'+s),at=(o,x,y,z,r)=>[o.b,V(k*x,y,z).applyMatrix4(o.m),r];
  return{side:k,up:bones['ua'+s].b,palm:at(ha,.5,.612,.03),own:[at(fa,.31,.62,.02,.05),at(fa,.37,.62,.025,.045),at(ha,.43,.62,.03,.035),at(ha,.5,.622,.03,.035),at(ha,.57,.616,.035,.02)],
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
function clear(){
  for(const a of arms)a.sleeve.quaternion.copy(a.hang??=a.sleeve.quaternion.clone());
  place.updateWorldMatrix(false,true);out.multiplyMatrices(skull.b.matrixWorld,skull.m);toHead.copy(out).invert();outB.multiplyMatrices(chest.b.matrixWorld,chest.m);toBody.copy(outB).invert();const size=out.getMaxScaleOnAxis();
  for(const {up,own,held,sleeve,cloth,side} of arms){const pts=[...own,...held.filter(([o])=>o.scale.x>.5).flatMap(h=>h[1])],body=own.slice(1);
    for(let n=0;n<14&&ease(up,size,pts,body);n++);
    /* 袖は重さで下へ垂れる */
    piv.setFromMatrixPosition(sleeve.matrixWorld);hitP.copy(cloth[3][1]).applyMatrix4(cloth[3][0].matrixWorld).sub(piv).normalize();RQ.setFromUnitVectors(hitP,DOWN).slerp(NONE,.25);
    sleeve.parent.getWorldQuaternion(PQ);sleeve.quaternion.premultiply(PQ).premultiply(RQ).premultiply(PQ.invert());sleeve.updateWorldMatrix(false,true);
    for(let n=0;n<10&&ease(sleeve,size,[],cloth,side);n++);}
}
const shut=face.morphTargetDictionary.close;
/* まばたき: すばやく閉じ、ゆっくり開く。間は 2〜6 秒で不ぞろい、ときどき 2 回続ける */
let next=2;
const blink=t=>{const d=t-next;if(d<0)return 0;if(d>.3){next=t+(Math.random()<.2?.12:2+Math.random()*4);return 0}
  return d<.08?step(0,.08,d):d<.12?1:1-step(.12,.3,d)};
const MOUTH={fall:t=>[4,1],vr:t=>[2,.5+.5*S(t*.9)],live:t=>[0,Math.abs(S(t*4.2))],sit:t=>[1,.3],pray:t=>[S(t*1.1)>0?0:4,.3+.7*Math.abs(S(t*5.2))],open:t=>[1,.6],hang:t=>[1,.6],wait:t=>{const {joy,see,read,glad}=wait(clock);return joy+glad>.4?[0,.6+.4*Math.abs(S(t*9))]:read>.5?[S(t*1.3)>0?0:4,.15+.45*Math.abs(S(t*4.6))]:see>.5?[4,.8]:[1,.4]}};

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
/* 手紙: 右から舞いこみ、差し入れ口へ落ちる。郵便受けは受け取ってはずみ、旗が上がる */
const flag=document.querySelector('.flag'),lid=document.querySelector('.lid'),inbox=document.querySelector('.inbox');
function send(h,near){
  const c=clock%LOOP,u=step(HIT-1.35,HIT-.22,c),d=Math.max(0,Math.min(1,(c-HIT+.22)/.22)),f=c-HIT,b=f>0?Math.exp(-5*f)*Math.cos(17*f)*.1:0;
  letter.style.opacity=near>.98&&u>0&&d<1?1:0;
  letter.style.transform=`translate(${lerp(home.w+h*.3,home.sx,u).toFixed(1)}px,${(home.sy-h*(.13+.2*S(Math.PI*u)-.21*d*d+.02*S(c*13)*(1-u))).toFixed(1)}px) rotate(${((1-u)*(16+10*S(c*9))).toFixed(1)}deg) translate(-50%,-50%)`;
  post.style.transform=b?`scale(${(1+b*.6).toFixed(3)},${(1-b).toFixed(3)})`:'';flag.classList.toggle('up',near>.98&&f>0&&f<1.6);lid.classList.toggle('open',near>.98&&f>1.15&&f<2.3);inbox.classList.toggle('in',near>.98&&f>0&&f<1.5)}
let since=0;
let way=null,last=0;                                 /* way: 何番目の居場所にいるか（1.5 なら 1 と 2 のあいだ） */
function draw(ms){
  const t=still?0:ms/1000,mid=scrollY+innerHeight/2,n=spot.length;
  let i=0;while(i<n-2&&spot[i+1].y<=mid)i++;
  const end=scrollY+innerHeight>=document.documentElement.scrollHeight-4;
  const to=end?n-1:i+step(.3,.74,1-(spot[i+1].y-mid)/Math.min(spot[i+1].y-spot[i].y,innerHeight*1.35));   /* 次の居場所の手前でだけ飛ぶ */
  way=way===null||still?to:to+(way-to)*Math.exp(-Math.min(.1,(ms-last)/1000)*13);last=ms;
  if(Math.abs(way-to)<.0005)way=to;
  i=Math.min(n-2,Math.floor(way));const w=way-i,a=spot[i],b=spot[i+1],pa=a.p,pb=b.p;
  const h=lerp(a.h,b.h,w)*(1-(innerWidth<700?.5:.3)*S(Math.PI*w)),k=h/UNIT,x=lerp(a.x,b.x,w),y=lerp(a.y,b.y,w);
  cv.style.transform=`translate3d(${x-BOX*k/2}px,${y-BOX*k/2}px,0) scale(${k})`;
  if(y+BOX*k/2<scrollY-200||y-BOX*k/2>scrollY+innerHeight+200)return;
  const near=(pa==='wait'?1-w:0)+(pb==='wait'?w:0);since=near<.98?t:since;clock=t-since;
  const r=pose(pa,pb,w,t);place.position.set(r[4]*UNIT/600,r[3]*UNIT/600,0);place.scale.setScalar(UNIT/TALL);
  const on=n=>Math.max(.0001,(pa===n?1-w:0)+(pb===n?w:0));
  /* ゴーグルは、宙返りで背中がこちらを向いた時に掛け替える */
  goggles.visible=(w<.5?pa:pb)==='vr';peg.scale.setScalar(on('hang'));lamp.userData.l.forEach(l=>l.scale.setScalar(on('live')));
  const f=face.morphTargetInfluences;f.fill(0);for(const [n,k] of [[pa,1-w],[pb,w]]){const [i,v]=MOUTH[n](t);f[i]+=v*k}
  f[shut]=still?0:blink(t);
  clear();boxAt.set((home.bx+home.x-x)/k,(y-home.y-home.by)/k,60);letterInHand(near);send(h,near);gl.render(scene,cam);
}

cv.classList.add('on');
gl.setAnimationLoop(draw);
