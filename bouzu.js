import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

const D=Math.PI/180, still=matchMedia('(prefers-reduced-motion:reduce)').matches;
const S=Math.sin, lerp=(a,b,t)=>a+(b-a)*t, step=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};

/* 手紙を出す: 入れようとしては引っこめ、三度目に入れて、手を合わせる。一回りの秒と、手を離す時 */
const LOOP=8.6, GO=4.2;let clock=0;
function mail(c){c%=LOOP;const hump=(a,b)=>step(a,a+.45,c)*(1-step(b-.35,b,c));
  return{hold:step(.1,.6,c)*(1-step(GO,GO+.5,c)),dip:.6*hump(1,1.95)+.72*hump(2.2,3.2)+step(3.5,4.1,c),pray:step(GO+.35,GO+.95,c)*(1-step(GO+3,GO+3.7,c))}}
/* 姿勢: 骨は度（x 左右の軸、y 縦の軸、z 前後の軸）、root は体ごと */
const POSE={
  fall:t=>({root:[-18+8*S(t*.9),-24+10*S(t*.7),16*S(t*.55)-14,10*S(t*1.1)],
    uaL:[0,0,48+14*S(t*3)],uaR:[0,0,-22+16*S(t*2.6)],faL:[0,-20,20],faR:[0,20,-34],
    thL:[-58+10*S(t*2.4),0,14],thR:[26+12*S(t*2.1),0,-16],shL:[52,0,0],shR:[40,0,0],face:[-6,10*S(t*.8),6*S(t*1.2)]}),
  vr:t=>({root:[0,(innerWidth>700?48:-34)+7*S(t*.5),0,0],
    uaL:[0,-34+14*S(t*1.3),14+16*S(t*.9)],uaR:[0,48+14*S(t*1.1+1),-10+16*S(t*.8)],faL:[0,-20,0],faR:[0,22,0],
    thL:[-6,0,6],thR:[6,0,-6],shL:[0,0,0],shR:[0,0,0],face:[-10+8*S(t*.6),22*S(t*.75),0]}),
  live:t=>({root:[-4,-16+10*S(t*1.6),4*S(t*4.2),46*Math.abs(S(t*4.2))],
    uaL:[0,0,30+13*S(t*4.2)],uaR:[0,0,-30+13*S(t*4.2)],faL:[0,0,24],faR:[0,0,-24],
    thL:[-14*Math.abs(S(t*4.2)),0,6],thR:[-14*Math.abs(S(t*4.2)),0,-6],shL:[20,0,0],shR:[20,0,0],face:[-4,8*S(t*1.1),6*S(t*4.2)]}),
  sit:t=>({root:[0,-22,0,0],
    uaL:[0,-14,-56],uaR:[0,14,56],faL:[0,-30,0],faR:[0,30,0],
    thL:[-82,-8,0],thR:[-82,8,0],shL:[62+16*S(t*2),0,0],shR:[62-16*S(t*2),0,0],face:[14+3*S(t*.9),16*S(t*.45),0]}),
  /* 合掌して読経する */
  pray:t=>({root:[3+2*S(t*1.6),30,0,0],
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
  /* ポストに手紙を入れる */
  send:t=>{const {hold,dip,pray}=mail(clock),m=(a,b)=>a.map((v,i)=>lerp(v,b[i],pray)),up=hold*(1-Math.min(1,dip));return{root:[2*hold*dip+(4+2*S(t*1.6))*pray,lerp(30,16,pray),-3*hold*dip,0],
    uaL:m([0,0,lerp(-52,lerp(-13,34,1-Math.min(1,dip)),hold)],[0,-98,-26]),uaR:m([0,0,54],[0,98,26]),faL:m([0,0,4*up],[0,-62,4]),faR:m([0,0,0],[0,62,-4]),haL:m([0,0,-8*hold*dip],[0,24,96]),haR:m([0,0,0],[0,-24,-96]),
    thL:[0,0,4],thR:[0,0,-4],shL:[0,0,0],shR:[0,0,0],face:[lerp(4+7*hold*dip,14+3*S(t*1.6),pray),lerp(8,0,pray),lerp(5*up*S(t*2.1),0,pray)]}}
};
const BONE={uaL:'upper_armL',uaR:'upper_armR',faL:'forearmL',faR:'forearmR',thL:'thighL',thR:'thighR',shL:'shinL',shR:'shinR',haL:'handL',haR:'handR',face:'face'}, FLAT=[0,0,0];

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
  home={x:e.left+scrollX,y:e.top+scrollY,sx:q.left+q.width/2-e.left+q.height*.455,sy:q.bottom-e.top-q.height*.6*(206-78)/206};letter.parentElement.style.height=home.sy+'px';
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

let face;model.traverse(o=>{if(o.isMesh&&o.morphTargetInfluences)face=o});

/* 腕・手・持ち物を顔に入れない。頭の中心から見た向きごとに、表面までの長さを持っておく */
const V=(...a)=>new THREE.Vector3(...a), HEAD=V(0,.95,.03), NU=48, NV=24, hull=new Float32Array(NU*NV);
const bind=n=>{const i=face.skeleton.bones.findIndex(b=>b.name===n);return{b:face.skeleton.bones[i],i,m:face.skeleton.boneInverses[i]}}, skull=bind('face');
{const {position:p,skinIndex:j,skinWeight:w}=face.geometry.attributes,raw=new Float32Array(NU*NV),d=V();
 for(let i=0;i<p.count;i++){let k=0;for(let c=0;c<4;c++)if(j.getComponent(i,c)===skull.i)k+=w.getComponent(i,c);
   if(k<.5)continue;d.fromBufferAttribute(p,i).sub(HEAD);const l=d.length(),u=Math.floor((Math.atan2(d.x,d.z)/Math.PI/2+.5)*NU)%NU,v=Math.min(NV-1,Math.floor(Math.acos(d.y/l)/Math.PI*NV));raw[v*NU+u]=Math.max(raw[v*NU+u],l)}
 for(let v=0;v<NV;v++)for(let u=0;u<NU;u++)for(const [a,c] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])hull[v*NU+u]=Math.max(hull[v*NU+u],raw[Math.min(NV-1,Math.max(0,v+c))*NU+(u+a+NU)%NU])}
const shell=d=>{const u=(Math.atan2(d.x,d.z)/Math.PI/2+.5)*NU-.5+NU,v=Math.min(NV-1,Math.max(0,Math.acos(d.y/d.length())/Math.PI*NV-.5)),a=Math.floor(u),c=Math.floor(v),e=Math.min(NV-1,c+1);
  return lerp(lerp(hull[c*NU+a%NU],hull[c*NU+(a+1)%NU],u-a),lerp(hull[e*NU+a%NU],hull[e*NU+(a+1)%NU],u-a),v-c)};
/* ゴーグルのベルトは頭の表面に沿わせる */
{const q=[];for(let n=0;n<28;n++){const t=n/28*2*Math.PI,d=V(S(t),.36,Math.cos(t)).normalize();q.push(d.multiplyScalar(shell(d)-.004).add(HEAD).sub(V(0,1.07,0)).setY(.0))}
 const m=new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(q,true),96,.026,8,true),toon(0x1c1a19));goggles.add(m)}
/* 当たりを見る点: [骨か物, 位置, 太さ] */
const arms=['L','R'].map(s=>{const k=s==='L'?1:-1,fa=bind('forearm'+s),ha=bind('hand'+s),at=(o,x,y,z,r)=>[o.b,V(k*x,y,z).applyMatrix4(o.m),r];
  return{up:bones['ua'+s].b,own:[at(fa,.31,.62,.02,.05),at(fa,.37,.62,.025,.045),at(ha,.43,.62,.03,.035),at(ha,.5,.622,.03,.035),at(ha,.57,.616,.035,.02)],
    held:s==='L'?[[lamp.userData.l[0],[-.19,0,.19].map(y=>[lamp.userData.l[0],V(0,y,0),.03])]]
      :[[lamp.userData.l[1],[-.19,0,.19].map(y=>[lamp.userData.l[1],V(0,y,0),.03])]]}});
const toHead=new THREE.Matrix4(), out=new THREE.Matrix4(), PQ=new THREE.Quaternion(), RQ=new THREE.Quaternion(), pw=V(), ph=V(), hitP=V(), hitN=V(), piv=V(), ax=V();
function clear(){
  place.updateWorldMatrix(false,true);out.multiplyMatrices(skull.b.matrixWorld,skull.m);toHead.copy(out).invert();const size=out.getMaxScaleOnAxis();
  for(const {up,own,held} of arms){const pts=[...own,...held.filter(([o])=>o.scale.x>.5).flatMap(h=>h[1])];
    for(let n=0;n<10;n++){let deep=.002;
      for(const [o,at,r] of pts){pw.copy(at).applyMatrix4(o.matrixWorld);ph.copy(pw).applyMatrix4(toHead).sub(HEAD);const d=shell(ph)+r-ph.length();if(d>deep){deep=d;hitP.copy(pw);hitN.copy(ph).normalize().transformDirection(out)}}
      if(deep===.002)break;
      piv.setFromMatrixPosition(up.matrixWorld);hitP.sub(piv);const l=hitP.length();ax.crossVectors(hitP,hitN);const s=ax.length()/l;if(s<.05)break;
      RQ.setFromAxisAngle(ax.normalize(),Math.min(.4,deep*size/l/Math.max(.35,s)));up.parent.getWorldQuaternion(PQ);
      up.quaternion.premultiply(PQ).premultiply(RQ).premultiply(PQ.invert());up.updateWorldMatrix(false,true)}}
}
const shut=face.morphTargetDictionary.close;
/* まばたき: すばやく閉じ、ゆっくり開く。間は 2〜6 秒で不ぞろい、ときどき 2 回続ける */
let next=2;
const blink=t=>{const d=t-next;if(d<0)return 0;if(d>.3){next=t+(Math.random()<.2?.12:2+Math.random()*4);return 0}
  return d<.08?step(0,.08,d):d<.12?1:1-step(.12,.3,d)};
const MOUTH={fall:t=>[4,1],vr:t=>[2,.5+.5*S(t*.9)],live:t=>[0,Math.abs(S(t*4.2))],sit:t=>[1,.3],pray:t=>[S(t*1.1)>0?0:4,.3+.7*Math.abs(S(t*5.2))],open:t=>[1,.6],hang:t=>[1,.6],send:t=>{const {pray}=mail(clock);return pray>.5?[S(t*1.1)>0?0:4,.2+.4*Math.abs(S(t*4))]:[1,.4]}};

const E=new THREE.Euler(), Q=new THREE.Quaternion(), U=new THREE.Quaternion();
function pose(a,b,w,t){
  const A=POSE[a](t),B=POSE[b](t);
  for(const k in bones){
    const o=bones[k],p=A[k]||FLAT,q=B[k]||FLAT;
    Q.setFromEuler(E.set(lerp(p[0],q[0],w)*D,lerp(p[1],q[1],w)*D,lerp(p[2],q[2],w)*D));
    U.copy(o.up).invert();o.b.quaternion.copy(U).multiply(Q).multiply(o.up).multiply(o.rest);
  }
  const r=[0,1,2,3,4].map(i=>lerp(A.root[i]||0,B.root[i]||0,w));
  turn.rotation.set((r[0]-360*w)*D,r[1]*D,r[2]*D);
  return r;
}
/* 手紙: 手を離すまでは指先に付き、離すと差し入れ口へ落ちる。ポストは受け取って少しはずむ */
const pinch=bind('handL'), grip=V(.54,.612,.03).applyMatrix4(pinch.m), tip=V();let from=[0,0];
function send(k,x,y,h,near){
  const c=clock%LOOP,{dip}=mail(clock),u=h*.7,f=Math.max(0,c-GO);tip.copy(grip).applyMatrix4(pinch.b.matrixWorld);
  if(c<GO){const s=cam.position.z/(cam.position.z-tip.z)*k,near=Math.min(1,.45+dip*.55);from=[lerp(x+tip.x*s-home.x+u*.1,home.sx,near),y-tip.y*s-home.y]}
  const a=(1-Math.min(1,dip))*(-7+5*S(clock*2.1)),z=still?1:step(.15,.55,c),b=f>.12?Math.exp(-6*(f-.12))*Math.cos(18*(f-.12))*.09:0;
  letter.style.opacity=near>.98&&f<.6?1:0;
  letter.style.transform=`translate(${from[0].toFixed(1)}px,${(from[1]+u*(f*.5+f*f*3)).toFixed(1)}px) rotate(${a.toFixed(1)}deg) scale(${z.toFixed(3)}) translate(-50%,-50%)`;
  post.style.transform=b?`scale(${(1+b*.6).toFixed(3)},${(1-b).toFixed(3)})`:''}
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
  const near=(pa==='send'?1-w:0)+(pb==='send'?w:0);since=near<.98?t:since;clock=t-since;
  const r=pose(pa,pb,w,t);place.position.set(r[4]*UNIT/600,r[3]*UNIT/600,0);place.scale.setScalar(UNIT/TALL);
  const on=n=>Math.max(.0001,(pa===n?1-w:0)+(pb===n?w:0));
  /* ゴーグルは、宙返りで背中がこちらを向いた時に掛け替える */
  goggles.visible=(w<.5?pa:pb)==='vr';peg.scale.setScalar(on('hang'));lamp.userData.l.forEach(l=>l.scale.setScalar(on('live')));
  const f=face.morphTargetInfluences;f.fill(0);for(const [n,k] of [[pa,1-w],[pb,w]]){const [i,v]=MOUTH[n](t);f[i]+=v*k}
  f[shut]=still?0:Math.max(blink(t),near*step(.4,.9,mail(clock).pray));
  clear();send(k,x,y,h,near);gl.render(scene,cam);
}

cv.classList.add('on');
gl.setAnimationLoop(draw);
