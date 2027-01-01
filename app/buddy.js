// Linh thú bạn tập: tranh linh thú (img/buddy/lan.webp) và cánh tay rời (lan-tay.webp, kèm quả tạ ngọc)
// được bẻ cong bằng WebGL nên nó cử động mà vẫn giữ nguyên từng sợi lông của tranh.
// Động tác tập (hít đất, đẩy tạ, nằm đẩy ngực...) dựng bằng bộ khớp trong buddy-rig.js.
// Động tác có tranh vẽ riêng (plank nghiêng, burpee, giãn cơ...) nằm trong buddy-clips.js.
// Đặt <canvas data-buddy="squat,press" data-stage="1"> rồi gọi Buddy.sync(root).
window.Buddy = (() => {
  'use strict';
  const RIG = window.BuddyRig || { MOVES: {}, PERIOD: {}, LOW_FIRST: {}, CYCLE: {}, ATLAS: { fore: [0, 0, 1, 1, 0, 0] }, SIZE: { NW: 1664, NH: 896, DW: 816, DH: 448 }, init: () => false };
  const CLIP = window.BuddyClips || { CLIPS: {}, PLAYS: {}, PERIOD: {}, ALT: {}, has: () => false, soft: () => false, ready: () => false, onReady() {} };
  // Động tác tập: đi rồi về, số là giây cho một lần
  const EXERCISE = { squat: 2.8, press: 2.6, pushup: 2.4, row: 2.4, curl: 2.4, jack: 1.05, crunch: 2.4, cheer: .95, ...RIG.PERIOD, ...CLIP.PERIOD };
  // Trạng thái lặp vòng tròn
  const STATE = { idle: 3.6, sleep: 4.6, rest: 2.2 };
  // Trò diễn một lượt: số là độ dài (giây)
  const ACT = { wave: 2.6, look: 3.2, curious: 2.6, yawn: 3, shake: 1.5, wink: 1.7, stretch: 2.8, hop: 1.9, flip: 1.7, spin: 1.8, laugh: 2.3, highfive: 2.2, dance: 3.4, flex: 3.4,
    petted: 2.4, tickle: 2.3, sneeze: 2.2, startle: 2.4, earflick: 1.6, eat: 2.8, spicy: 2.8, dizzy: 3, shy: 2.4, full: 1.8, wake: 2.8 };      // dòng này: khi được vuốt, chọc, cho ăn
  Object.keys(CLIP.PLAYS).forEach(k => { if (ACT[k]) ACT[k] = CLIP.PLAYS[k].T; });      // có hoạt hình riêng thì theo độ dài của nó
  const PERIOD = { ...EXERCISE, ...STATE, ...ACT };
  const ANIMS = Object.keys(PERIOD);
  const LOOP = { ...STATE, ...ACT };
  const LOW_FIRST = { squat: 1, pushup: 1, dip: 1, ...RIG.LOW_FIRST };      // cuối nhịp là vị trí thấp nhất
  const FAST = { jack: 1, cheer: 1, burpee: 1, ...RIG.CYCLE };
  const REPS = 3;
  const PLAY = ['look', 'wink', 'shake', 'curious', 'stretch', 'flex', 'hop', 'yawn', 'wave', 'spin', 'dance', 'laugh', 'flip'];   // tự làm khi đứng chơi
  const SHOWOFF = ['pushup', 'pullup', 'jack', 'twist', 'press', 'climber'].filter(x => RIG.MOVES[x]);      // lâu lâu tự tập vài cái
  const TAP = ['flip', 'laugh', 'highfive', 'dance', 'spin', 'flex', 'wink', 'shake', 'hop'];            // khi được chạm vào

  // ---------- Bài tập nào thì linh thú làm động tác nào ----------
  // Xem theo tên trước (từ trên xuống), không thấy thì theo nhóm động tác trong kho bài
  const BY_NAME = [
    // Phòng gym: khớp đúng tên bài gym, đặt trước để "Cuốn đùi", "Nâng gối ghế treo", "Chống xoay"... không dính luật chung bên dưới
    [/^ép ngực/i, 'floorpress'], [/^kéo cáp thẳng tay/i, 'frontraise'], [/^(kéo cáp ngang mặt|bay vai sau máy)/i, 'fly'], [/^(kéo cáp ngồi|chèo cáp)/i, 'row'],
    [/^cuốn tay cáp/i, 'barcurl'], [/^đẩy cáp tay sau/i, 'kickback'], [/^duỗi cáp/i, 'triceps'], [/^duỗi lưng/i, 'superman'],
    [/^đạp đùi/i, 'squat'], [/^đá đùi trước/i, 'knees'], [/^(cuốn đùi|đá mông cáp)/i, 'kick'], [/^kéo cáp qua háng/i, 'hinge'], [/^dạng hông/i, 'sideleg'],
    [/^gập bụng cáp/i, 'crunch'], [/^nâng gối ghế treo/i, 'hangknee'], [/^chống xoay cáp/i, 'frontraise'],
    [/^(đi bộ dốc|máy trượt elip)/i, 'knees'], [/^chèo thuyền/i, 'row'],
    // Khởi động
    [/^(nghiêng cổ|xoay vai)/i, 'stshoulder'], [/^xoay (hông|cổ tay)/i, 'knees'], [/^mèo bò/i, 'birddog'],
    // Giãn cơ
    [/kéo gót|giãn đùi trước/i, 'stquad'], [/bồ câu/i, 'stpigeon'], [/giãn ngực/i, 'stchest'], [/giãn vai/i, 'stshoulder'], [/em bé/i, 'stchild'], [/rắn hổ mang/i, 'stcobra'], [/gập người|giãn đùi sau/i, 'stham'], [/giãn/i, 'idle'],
    [/plank nghiêng/i, 'sideplank'], [/hollow/i, 'hollow'], [/chặt củi/i, 'chop'], [/chống đẩy ghế/i, 'dip'], [/burpee/i, 'burpee'],
    [/pike/i, 'pike'], [/renegade/i, 'renegade'], [/plank chạm vai/i, 'planktap'], [/plank|con nhện/i, 'plank'], [/leo núi/i, 'climber'],
    [/floor press|đẩy ngực/i, 'floorpress'], [/pullover/i, 'pullover'], [/hít đất|chống đẩy/i, 'pushup'],
    [/treo xà co vai|kéo xà|hít xà/i, 'pullup'], [/treo xà/i, 'hangknee'],
    [/thruster/i, 'thruster'], [/squat nhảy|burpee/i, 'jumpsquat'], [/nâng gối|nâng cao đùi|chạy|high knee|bước tại chỗ/i, 'knees'], [/jack|nhảy|sang ngang|đi ngang/i, 'jack'],
    [/split squat|lunge|lên ghế|chùng/i, 'lunge'], [/squat|ngồi xổm/i, 'squat'], [/nhón/i, 'calf'],
    [/hip thrust|cầu mông ôm/i, 'hipthrust'], [/cầu mông/i, 'bridge'], [/swing/i, 'swing'], [/rdl|deadlift|gập hông/i, 'hinge'],
    [/cuốn tạ đòn/i, 'barcurl'], [/cuốn/i, 'curl'], [/kickback/i, 'kickback'], [/duỗi tay/i, 'triceps'],
    [/nâng tạ trước/i, 'frontraise'], [/nâng vai ngang|tách dây/i, 'raise'], [/bay vai sau/i, 'fly'], [/đẩy vai/i, 'press'],
    [/superman|chữ y/i, 'superman'], [/chèo|kéo dây|row/i, 'row'], [/xách tạ/i, 'carry'],
    [/bird ?dog/i, 'birddog'], [/đá chân sau/i, 'kick'], [/nằm nghiêng/i, 'sideleg'], [/dead ?bug|đạp xe|đá chân luân phiên/i, 'bicycle'],
    [/reverse crunch|nâng chân/i, 'legraise'], [/russian|chặt củi|xoay/i, 'twist'], [/crunch|hollow|gập bụng/i, 'crunch'],
  ];
  const BY_PATTERN = {
    horizontal_push: 'pushup', vertical_push: 'press', lateral_delt: 'raise', triceps: 'triceps', vertical_pull: 'pullup',
    squat: 'squat', lunge: 'lunge', calf: 'calf', glute_bridge: 'bridge', glute_iso: 'kick', hip_abduction: 'sideleg',
    hinge: 'hinge', horizontal_pull: 'row', rear_delt: 'fly', back_ext: 'superman', biceps: 'curl', conditioning: 'jack',
    core_anti_ext: 'plank', core_flex: 'crunch', core_anti_lat: 'plank', core_rot: 'twist', core_anti_rot: 'birddog',
  };
  function animFor(name, catalog) {
    const hit = BY_NAME.find(([re]) => re.test(name || '')); if (hit) return hit[1];
    const c = catalog && catalog[name];
    return (c && BY_PATTERN[c.pattern]) || (/bụng|gập/i.test(name || '') ? 'crunch' : /đẩy|press/i.test(name || '') ? 'press' : 'jack');
  }

  const mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  const still = () => mq.matches;

  // ---------- Tranh và bộ bẻ hình ----------
  // Tọa độ trong shader là điểm ảnh của tranh gốc: chân ở y=1800, cằm 1170, mắt quanh 890-920.
  // FACE_GLSL dùng chung cho tranh nguyên và cho cái đầu rời của bộ khớp.
  const FACE_GLSL = `#version 300 es
precision highp float;
out vec4 o; uniform vec4 uUV; uniform vec4 uNM,uDM,uDB,uMo; uniform sampler2D uT,uA,uN,uD; uniform float uYaw,uPitch,uLod; uniform float uPx,uTime,uSy,uJump,uLean,uNod,uNy,uBreath,uBlink,uHappy,uEar,uWind,uGlow,uArm,uArmX,uArmY,uDb,uMouth,uLookX,uLookY,uWink,uX,uRoll,uSpin,uZoom;
float ss(float a,float b,float x){x=clamp((x-a)/(b-a),0.,1.);return x*x*(3.-2.*x);}
vec2 rot(vec2 p,vec2 c,float a){p-=c;float s=sin(a),k=cos(a);return vec2(k*p.x-s*p.y,s*p.x+k*p.y)+c;}
vec2 uvOf(vec2 P){return P*uUV.xy+uUV.zw;}
float ga(vec2 p,vec2 c,float r){p-=c;return exp(-dot(p,p)/(r*r));}
vec4 part(vec2 q,vec2 o0,vec2 sz){if(q.x<0.||q.y<0.||q.x>sz.x||q.y>sz.y)return vec4(0);return texture(uA,(o0+q)/512.,-.75);}
float h1(float n){return fract(sin(n*91.7)*43758.5);}
vec4 tex(vec2 P,float b){vec2 u=uvOf(P);if(min(u.x,u.y)<0.||max(u.x,u.y)>1.)return vec4(0);return textureLod(uT,u,max(0.,uLod+b));}
// độ sâu và pháp tuyến của tranh (lan-sau.webp và lan-noi.webp); uNM, uDM đổi tọa độ tranh sang tọa độ hai ảnh đó
vec2 nor(vec2 P){ return textureLod(uN,P*uNM.xy+uNM.zw,0.).xy*2.-1.; }
float dep(vec2 P){ return textureLod(uD,clamp(P*uDM.xy+uDM.zw,uDB.xy,uDB.zw),0.).r*480.-80.; }
// xoay khối: dò từ gần ra xa dọc tia nhìn, gặp bề mặt đầu tiên thì dừng nên phần khuất bị che đúng như vật thật
vec2 turn(vec2 S,vec2 v,float zc){ if(abs(v.x)+abs(v.y)<.004) return S; float z=400.,h=33.; vec2 P=S; for(int i=0;i<14;i++){ P=S-v*(z-zc); if(dep(P)>=z) break; z-=h; } float a=z,b=z+h; for(int i=0;i<5;i++){ float m=(a+b)*.5; if(dep(S-v*(m-zc))>=m) a=m; else b=m; } return S-v*(a-zc); }
// chiếu sáng theo khối: sáng từ trên bên trái, viền sáng ở mép, bóng loáng nhẹ
vec3 lit(vec4 c,vec2 n,float gloss){ vec3 N=normalize(vec3(n,sqrt(max(.05,1.-dot(n,n))))), L=normalize(vec3(-.42,-.62,.85)); float d=dot(N,L), k=.80+.29*ss(-.25,1.,d), e=1.-N.z;
  vec3 r=c.rgb*mix(vec3(.93,.90,1.0),vec3(1.03,1.015,.985),ss(-.1,.9,d))*k*1.03; r+=c.rgb*.2*e*e*max(0.,dot(N.xy,vec2(-.6,-.8)));   // mép đón sáng
  r+=c.a*gloss*pow(max(0.,dot(N,normalize(L+vec3(0,0,1)))),22.)*vec3(1.,.97,.9); return r; }
// mí mắt: M tâm, L nửa dài, T cao trên, B sâu dưới, s hướng đuôi mắt
void lid(inout vec4 c,vec2 P,vec2 M,float ang,float L,float T,float B,float s){
  vec2 e=rot(P,M,ang)-M; float u=e.x/L; if(abs(u)>1.12) return; float k=max(0.,1.-u*u);
  float amt=max(max(uBlink,uHappy),s>0.?uWink:0.); if(amt<.02) return;
  float up=-(T+13.)*pow(k,.8), y=mix(-T*k,(B-6.)*k,amt);
  // màu mí lấy từ lông má ngay dưới mắt cho cùng tông
  vec4 sk=textureLod(uT,uvOf(rot(vec2(u*L*.8,(B+30.)*pow(max(k,.12),.5)+6.)+M,M,-ang)),2.5); vec3 skin=sk.rgb/max(sk.a,.01)*vec3(.985,.955,.93);
  skin*=mix(.93,1.02,ss(up,up+34.,e.y))*mix(1.,.93,ss(y-16.,y,e.y)*(1.-uHappy));
  float low=mix(y,(B+13.)*k+2.,uHappy);
  float in_=ss(-2.5,2.5,e.y-up)*ss(2.5,-2.5,e.y-low)*ss(1.06,.96,abs(u));
  c.rgb=mix(c.rgb,skin*c.a,in_);
  float ly=mix(y,B*.55-(T*.72)*k,uHappy), w=mix(4.2,5.6,uHappy)*(.55+.45*k)+1.5*ss(.2,1.,u*s);
  float ln=ss(w+1.6,w-1.6,abs(e.y-ly))*ss(1.1,.98,abs(u))*ss(.05,.3,amt);
  c.rgb=mix(c.rgb,vec3(.17,.09,.07)*c.a,ln*.95);
}
// liếc mắt: chỉ dời tròng mắt, giữ nguyên viền mi
vec2 gaze(vec2 P,vec2 M,float ang,float L,float T){vec2 e=rot(P,M,ang)-M; float w=1.-ss(.45,1.,length(vec2(e.x/(L*.92),(e.y+10.)/(T*.92)))); return P-vec2(uLookX,uLookY)*w;}
// miệng: tách làn môi, đẩy cằm xuống, bên trong có lưỡi và hai răng nanh nhỏ
vec2 jaw(vec2 P,out vec4 m){
  m=vec4(0); vec2 e=(rot(P,uMo.xy,uMo.z)-uMo.xy)/uMo.w; float a=abs(e.x), y=a<58.?18.*sin(a*.02708):18.-30.*pow((a-58.)/56.,2.); y+=3.;
  float k=1.-pow(min(a/74.,1.),2.2), h=uMouth*66.*k; if(uMouth<.01||a>135.) return P;
  float side=1.-ss(74.,135.,a), hs=uMouth*66.*max(k,.0);
  if(e.y>y&&e.y<y+h){ float v=(e.y-y)/max(h,1.); vec3 c=mix(vec3(.20,.05,.06),vec3(.42,.12,.13),v);
    float tg=1.-ss(.85,1.05,length(vec2(e.x/50.,(e.y-(y+h)-6.)/(uMouth*34.+1.)))); c=mix(c,mix(vec3(.93,.52,.50),vec3(.80,.36,.37),ss(6.,0.,abs(e.x))*.5+ss(.6,1.,v)*.3),tg);
    float f=min(abs(e.x-34.),abs(e.x+34.)); float fg=(1.-ss(.8,1.4,f/max(6.5*(1.-(e.y-y)/(16.*min(1.,uMouth*1.6)+.1)),.01)))*step(e.y-y,16.*min(1.,uMouth*1.6)); c=mix(c,vec3(.98,.95,.88),fg);
    c*=mix(.55,1.,ss(0.,9.,e.y-y))*mix(.7,1.,ss(0.,5.,y+h-e.y)); m=vec4(c,ss(0.,2.5,e.y-y)*ss(0.,2.5,y+h-e.y)*ss(76.,70.,a)); }
  float dn=ss(y-2.,y+h+2.,e.y)*(1.-ss(0.,95.,e.y-y-h)); return P-vec2(uMo.z,1.)*hs*dn*side*uMo.w;
}
`;
  const FRAG = FACE_GLSL + `void main(){
  vec2 q=vec2(gl_FragCoord.x,uPx-gl_FragCoord.y)/uPx, S=vec2(822.+(q.x-.5)*2000.,1815.-(.93-q.y)*2000.), P=S, F=vec2(720.,1790.), O=vec2(800.,1080.);
  P.x-=uX; P.y+=uJump; P=O+(P-O)/uZoom; P=rot(P,O,-uRoll);
  float cs=cos(uSpin); P.x=O.x+(P.x-O.x)/((cs<0.?-1.:1.)*(.62+.38*abs(cs)));
  P=rot(P,F,-uLean); P.y=F.y+(P.y-F.y)/uSy; P.x=F.x+(P.x-F.x)*mix(1.,sqrt(uSy),.8);
  // nhịp thở ở ngực
  vec2 C=vec2(800.,1390.); vec2 Q; P=C+(P-C)*(1.-.022*uBreath*ga(P,C,330.));
  // đuôi lửa
  float tw=ss(560.,440.,P.x)*ss(1500.,850.,P.y)*ss(700.,800.,P.y);
  P.x+=tw*(26.*sin(uTime*1.9)+16.*sin(uTime*3.1-P.y*.011))*min(uWind,2.); P.y+=tw*9.*sin(uTime*3.7+P.x*.02)*min(uWind,2.);
  Q=P;
  // đầu nghiêng, gật
  float hw=ss(1330.,1060.,P.y)*(1.-ss(560.,430.,P.x)*ss(760.,880.,P.y));
  P=mix(P,rot(P-vec2(0.,uNy),vec2(840.,1190.),-uNod),hw); Q=mix(P,Q,ss(.0,.35,abs(uArm)+abs(uArmY)*.01));
  // xoay đầu và thân quanh trục đứng
  float tw3=ss(1240.,1080.,P.y); if(P.x>200.&&P.x<1620.&&P.y>60.) P=turn(P,vec2(sin(uYaw),sin(uPitch)*.8)*mix(.3*ss(1800.,1500.,P.y),1.,tw3),mix(0.,120.,tw3)); Q.x-=sin(uYaw)*42.*ss(1500.,1200.,Q.y);
  vec2 rl=nor(P);
  // tai
  P=mix(P,rot(P,vec2(500.,760.),uEar),ga(P,vec2(385.,610.),125.)); P=mix(P,rot(P,vec2(1300.,790.),-uEar),ga(P,vec2(1465.,670.),125.));
  // chóp tóc, dải lụa, tua ngọc bội
  P.x+=ss(430.,310.,P.y)*ga(vec2(P.x,0.),vec2(930.,0.),130.)*9.*sin(uTime*2.3)*uWind;
  float rw=ss(1130.,1430.,P.x)*ss(1400.,1450.,P.y)*ss(1700.,1620.,P.y); P.y+=rw*24.*sin(uTime*2.2-P.x*.009)*uWind;
  float ts=ss(1430.,1620.,P.y)*ss(960.,1000.,P.x)*ss(1190.,1130.,P.x)*ss(1660.,1640.,P.y); P.x+=ts*20.*sin(uTime*2.6)*uWind;
  // gió lướt trên lông, chừa khuôn mặt
  float fw=(1.-ga(P,vec2(890.,930.),330.)); P+=fw*1.7*uWind*vec2(sin(P.y*.045+P.x*.02-uTime*3.),cos(P.x*.05-uTime*2.4));
  vec4 mo; P=jaw(P,mo); vec2 G=gaze(gaze(P,vec2(722.,889.),-.37,86.,60.),vec2(1076.,917.),.272,90.,66.);
  vec4 c=tex(G,-.35); c.rgb=mix(c.rgb,mo.rgb*c.a,mo.a);
  lid(c,P,vec2(722.,889.),-.37,86.,60.,37.,-1.); lid(c,P,vec2(1076.,917.),.272,90.,66.,40.,1.);
  c.rgb=lit(c,rl+vec2(sin(uYaw)*tw3*.8,0.),.05);
  // cánh tay rời xoay quanh khuỷu; quả tạ nằm sau bàn tay
  vec2 E=vec2(1165.,1385.), A=rot(Q-vec2(uArmX,uArmY),E,-uArm); A+=1.2*uWind*vec2(sin(A.y*.05-uTime*3.),0.);
  // bắp tay nối vai với khuỷu, nằm sau thân
  { vec2 H=vec2(1085.,1215.), v0=E-H, v1=v0+vec2(uArmX,uArmY), z=Q-H; float n=dot(v1,v1); z=vec2(dot(z,v1),z.y*v1.x-z.x*v1.y)/n; z=vec2(z.x*v0.x-z.y*v0.y,z.x*v0.y+z.y*v0.x)+H;
    c+=(1.-c.a)*part((z-vec2(1010.,1140.))*.7,vec2(210.,8.),vec2(182.,217.)); }
  float sd=0.; { vec2 B=A+vec2(16.,-14.); sd=part((B-vec2(1030.,1020.))*.7,vec2(8.),vec2(190.,330.)).a; } c.rgb*=1.-.22*sd*ss(.0,.3,uArm);
  if(uDb>.01){ vec4 d=part((A-vec2(959.,1028.))*.7,vec2(8.,360.),vec2(301.,140.))*uDb; c=d+c*(1.-d.a); }
  vec4 am=part((A-vec2(1030.,1020.))*.7,vec2(8.),vec2(190.,330.)); { vec2 a=(vec2(${RIG.ATLAS.fore[0]}.,${RIG.ATLAS.fore[1]}.)+(A-vec2(1030.,1019.3)-vec2(21.4,18.6))*.7)*.5+vec2(640.,0.); vec2 n=textureLod(uN,a/vec2(${RIG.SIZE.NW}.,${RIG.SIZE.NH}.),0.).xy*2.-1.; am.rgb=lit(am,rot(n,vec2(0.),uArm),.03); } c=am+c*(1.-am.a);
  // sừng sáng và hào quang theo cấp
  if(uGlow>.5){ float an=ss(560.,470.,P.y)*(1.-ga(vec2(P.x,0.),vec2(930.,0.),180.)*1.)*step(.01,c.a); an*=ss(.45,.8,dot(c.rgb,vec3(.35,.45,.2))/max(c.a,.01));
    c.rgb+=c.a*an*vec3(.32,.26,.1)*(.75+.25*sin(uTime*2.4)); }
  float ha=0.; if(uGlow>1.5){ float a5=textureLod(uT,clamp(uvOf(P),0.,1.),6.).a, a4=textureLod(uT,clamp(uvOf(P),0.,1.),4.5).a; ha=(.55*ss(.0,.75,a5)+.45*ss(.05,.7,a4))*(.8+.12*sin(uTime*2.)); vec2 eg=min(q,1.-q); ha*=ss(0.,.07,min(eg.x,eg.y)); vec2 uh=uvOf(P),ou=max(max(-uh,uh-1.),0.); ha*=exp(-length(ou)*26.); }
  vec4 r=c; r+=(1.-r.a)*vec4(1.,.93,.62,1.)*ha*.85;
  // bóng dưới chân, nhỏ và nhạt dần khi nhảy
  vec2 d=(S-vec2(740.+uX,1792.))/vec2(max(180.,430.-uJump*.8),46.); float sh=.34*exp(-dot(d,d)*1.5)*(1.-min(.6,uJump/330.)); r.a+=(1.-r.a)*sh;
  // đốm sáng bay lên
  if(uGlow>.5) for(int i=0;i<9;i++){ float n=float(i)+1., sp=.09+.07*h1(n), t=fract(uTime*sp+h1(n+7.)); vec2 g=vec2(300.+1080.*h1(n+3.)+40.*sin(uTime+n),1700.-1500.*t); float z=length(S-g); float w=ss(11.+5.*h1(n),0.,z)+.35*ss(38.,0.,z); w*=sin(t*3.1416); r=r*(1.-w*.3)+vec4(1.,.9,.5,1.)*w*.9; }
  o=clamp(r,0.,1.);
}`;
  const art = new Image(), armArt = new Image(), rigArt = new Image(), reliefArt = new Image(), depthArt = new Image(); let artOk = false, rigOk = false;
  let gc = null, gl = null, U = null, prog = null;
  function initGL() {
    U = null; rigOk = false;
    try {
      if (!gc) {
        gc = document.createElement('canvas');
        gl = gc.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
        gc.addEventListener('webglcontextlost', e => { e.preventDefault(); U = null; });
        gc.addEventListener('webglcontextrestored', () => { initGL(); kick(); });
      }
      if (!gl) return;
      const sh = (t, src) => { const x = gl.createShader(t); gl.shaderSource(x, src); gl.compileShader(x); return x; };
      const p = gl.createProgram();
      gl.attachShader(p, sh(gl.VERTEX_SHADER, '#version 300 es\nvoid main(){vec2 v=vec2((gl_VertexID<<1)&2,gl_VertexID&2);gl_Position=vec4(v*2.-1.,0,1);}'));
      const fs = sh(gl.FRAGMENT_SHADER, FRAG); gl.attachShader(p, fs); gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { if (!gl.isContextLost()) console.error('Linh thú: ' + gl.getShaderInfoLog(fs)); return; }
      gl.useProgram(p); prog = p;
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      [art, armArt].forEach((im, i) => {
        gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      });
      gl.uniform1i(gl.getUniformLocation(p, 'uT'), 0); gl.uniform1i(gl.getUniformLocation(p, 'uA'), 1); gl.uniform1i(gl.getUniformLocation(p, 'uN'), 3);
      gl.uniform1i(gl.getUniformLocation(p, 'uD'), 4);
      gl.uniform4f(gl.getUniformLocation(p, 'uUV'), .7 / 1216, .7 / 1216, 30 / 1216, -79.5 / 1216);
      const Z = RIG.SIZE; gl.uniform4f(gl.getUniformLocation(p, 'uNM'), .35 / Z.NW, .35 / Z.NH, 15 / Z.NW, -39.75 / Z.NH); gl.uniform4f(gl.getUniformLocation(p, 'uDM'), .175 / Z.DW, .175 / Z.DH, 7.5 / Z.DW, -19.875 / Z.DH);
      gl.uniform4f(gl.getUniformLocation(p, 'uDB'), .5 / Z.DW, .5 / Z.DH, 303.5 / Z.DW, 303.5 / Z.DH); gl.uniform4f(gl.getUniformLocation(p, 'uMo'), 884, 1067, -.078, 1);
      [[reliefArt, 128], [depthArt, 43]].forEach(([im, v], i) => {      // thiếu tranh thì dùng mặt phẳng: vẫn hiện, chỉ không nổi khối
        gl.activeTexture(gl.TEXTURE3 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        if (im.naturalWidth) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([v, v, v, 255]));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      });
      U = {}; ['Px', 'Time', 'Glow', 'Lod', ...Object.keys(REST)].forEach(k => { U[k] = gl.getUniformLocation(p, 'u' + k); });
      rigOk = rigArt.naturalWidth > 0 && RIG.init(gl, rigArt, FACE_GLSL);
    } catch (e) { console.error(e); U = null; }
  }
  let left = 5;
  rigArt.onerror = reliefArt.onerror = depthArt.onerror = () => { if (!--left) begin(); };
  art.onload = armArt.onload = rigArt.onload = reliefArt.onload = depthArt.onload = () => { if (!--left) begin(); };
  function begin() { artOk = true; initGL(); if (still()) paintAll(); else kick(); }

  // ---------- Dáng của từng động tác ----------
  // Mọi số đều là "lệch bao nhiêu so với tranh". Arm: góc cẳng tay (radian, dương là mở ra ngoài), Db: có cầm tạ.
  const REST = { Sy: 1, Jump: 0, Lean: 0, Nod: 0, Ny: 0, Breath: 0, Blink: 0, Happy: 0, Ear: 0, Wind: 1, Arm: 0, ArmX: 0, ArmY: 0, Db: 0, Mouth: 0, LookX: 0, LookY: 0, Wink: 0, X: 0, Roll: 0, Spin: 0, Zoom: 1, Yaw: 0, Pitch: 0 };
  const TAU = Math.PI * 2, sin = Math.sin, cl = t => Math.max(0, Math.min(1, t)), ez = t => { t = cl(t); return t * t * (3 - 2 * t); };
  const up = (p, a, b) => ez((p - a) / (b - a));                       // 0 -> 1 trong khoảng a..b
  const hold = (p, a, b, c, d) => up(p, a, b) * (1 - up(p, c, d));     // lên, giữ, xuống
  const DOB = {                                                       // w: độ gắng sức 0..1; ph: vị trí trong vòng 0..1
    idle(m, k, p, t) { const b = sin(p * TAU); m.Nod = .018 * b; m.Ny = 5 * b; m.Sy = 1 + .006 * b; },
    sleep(m, k, p) { const b = sin(p * TAU); m.Yaw = .3; m.Pitch = .2 + .03 * b; m.Blink = 1; m.Nod = .085 + .012 * b; m.Ny = 26 + 9 * b; m.Sy = .955 + .012 * b; m.Breath = 1.6 * b; m.Wind = .45; m.Ear = -.12; m.Mouth = .1 + .08 * b; m.fx = 'zzz'; },
    rest(m, k, p) { const b = sin(p * TAU); m.Breath = 1.9 * b; m.Ny = 10 * b; m.Sy = 1 + .014 * b; m.Ear = -.08; m.Mouth = .34 + .16 * b; m.fx = 'sweat'; },
    // --- tập ---
    squat(m, k) { m.Sy = 1 - .18 * k; m.Ny = 26 * k; m.Ear = -.2 * k; m.Wind = 1 + k; m.Arm = .42; m.ArmY = 26 * k; m.Db = 1; m.Mouth = .3 * k; m.fx = 'sweat'; },
    press(m, k) { m.Sy = .95 + .1 * k; m.Ny = -10 * k; m.Ear = .16 * k; m.Wind = 1 + k; m.Arm = .95 - .5 * k; m.ArmX = 30 + 34 * k; m.ArmY = 30 - 170 * k; m.Db = 1; m.LookX = 9 * k; m.LookY = -9 * k; m.Mouth = .4 * k; m.fx = 'sweat'; },
    row(m, k) { m.Lean = -.03 + .07 * k; m.Nod = .06 * k; m.Sy = .97; m.Ear = -.15 * k; m.Arm = 1.95 - .55 * k; m.ArmX = 20 - 24 * k; m.ArmY = 40 - 110 * k; m.Db = 1; m.LookX = 10; m.LookY = 7 - 6 * k; m.Mouth = .3 * k; },
    curl(m, k) { m.Sy = 1 - .02 * k; m.Nod = .05 * k; m.Ear = -.14 * k; m.Arm = 1.65 - 1.32 * k; m.ArmX = 16; m.Db = 1; m.LookX = 11; m.LookY = 7 - 10 * k; m.Mouth = .32 * k; m.fx = 'sweat'; },
    pushup(m, k) { m.Sy = 1 - .16 * k; m.Lean = .05 + .06 * k; m.Ny = 48 * k; m.Nod = .05 * k; m.Ear = -.24 * k; m.Wind = 1 + k; m.Arm = .5 + .25 * k; m.ArmY = 40 * k; m.LookY = 7; m.Mouth = .35 * k; m.fx = 'sweat'; },
    crunch(m, k) { m.Lean = -.34 + .4 * k; m.Ny = 34 * k; m.Nod = -.08 + .12 * k; m.Sy = 1 - .05 * k; m.X = 90 - 90 * k; m.Ear = -.18 * k; m.Arm = .25; m.Mouth = .35 * k; m.Zoom = .94; m.fx = 'sweat'; },
    jack(m, k, p) { const a = sin(Math.PI * p); m.Jump = 100 * a; m.Sy = 1 - .1 * Math.pow(1 - a, 4) + .04 * a; m.Ear = .3 * a - .1; m.Wind = 1.8; m.Arm = .15 + 1.0 * a; m.ArmY = -50 * a; m.Mouth = .45; },
    cheer(m, k, p, t) { const a = sin(Math.PI * p); m.Jump = 100 * a; m.Sy = 1 - .13 * Math.pow(1 - a, 4) + .05 * a; m.Nod = .06 * sin(t * 3.3); m.Ear = .32 * a - .1; m.Happy = 1; m.Wind = 2; m.Arm = .55 + .3 * sin(t * 13); m.ArmY = -60 * a; m.Mouth = .55 + .35 * a; m.fx = 'star'; },
    // --- trò diễn ---
    wave(m, k, p, t) { const e = hold(p, 0, .16, .82, 1); m.Arm = e * (.62 + .24 * sin(t * 11)); m.ArmY = -34 * e; m.Nod = -.07 * e; m.Happy = hold(p, .1, .2, .7, .8); m.Mouth = .55 * e; m.Ear = .1 * sin(t * 9) * e; },
    look(m, k, p) { const e = hold(p, 0, .12, .88, 1), s = sin(p * TAU); m.LookX = 14 * cl(1.6 * Math.abs(s)) * Math.sign(s) * e; m.LookY = -3 * e; m.Yaw = .56 * cl(1.5 * Math.abs(s)) * Math.sign(s) * e; m.Nod = .04 * s * e; m.Ear = .12 * sin(p * TAU * 2) * e; },
    curious(m, k, p) { const e = hold(p, 0, .2, .8, 1); m.Yaw = .3 * e; m.Pitch = -.1 * e; m.Nod = .15 * e; m.Ny = -8 * e; m.LookX = 7 * e; m.LookY = -6 * e; m.Ear = .26 * e; m.Mouth = .16 * e; m.fx = 'ask'; },
    yawn(m, k, p) { const e = hold(p, .05, .38, .62, .88); m.Pitch = -.26 * e; m.Yaw = -.16 * e; m.Mouth = 1.15 * e; m.Blink = hold(p, .08, .3, .7, .92); m.Ny = -24 * e; m.Nod = -.05 * e; m.Ear = -.26 * e; m.Sy = 1 + .035 * e; m.Arm = .12 * e; },
    shake(m, k, p, t) { const e = hold(p, .05, .2, .7, 1); m.Yaw = .45 * sin(t * 30) * e; m.Nod = .1 * sin(t * 34) * e; m.Lean = .016 * sin(t * 34 + 1.2) * e; m.Ear = .3 * sin(t * 34 + .8) * e; m.Wind = 1 + 5 * e; m.Blink = e; m.X = 7 * sin(t * 34 + 2) * e; },
    wink(m, k, p) { const e = hold(p, .08, .22, .72, .9); m.Yaw = -.3 * e; m.Wink = e; m.Nod = .08 * e; m.Mouth = .42 * e; m.Ear = .15 * e; m.Sy = 1 + .015 * e; m.fx = 'heart'; },
    stretch(m, k, p) { const d = hold(p, 0, .18, .24, .4), e = hold(p, .28, .48, .74, .95); m.Sy = 1 - .15 * d + .1 * e; m.Ny = 14 * d - 24 * e; m.Blink = e; m.Arm = .55 * e; m.ArmX = 18 * e; m.ArmY = -130 * e; m.Mouth = .5 * e; m.Lean = -.05 * e; m.Ear = -.2 * e; },
    hop(m, k, p) { const q = (p * 4) % 1, a = sin(Math.PI * q), i = Math.floor(p * 4), xs = [0, 110, 0, -110, 0]; m.Jump = 90 * a; m.X = xs[i] + (xs[i + 1] - xs[i]) * ez(q); m.Sy = 1 - .1 * Math.pow(1 - a, 4) + .04 * a; m.Lean = .05 * Math.sign(xs[i + 1] - xs[i]) * a; m.Ear = .3 * a - .1; m.Mouth = .35; m.Arm = .4 * a; m.Wind = 1.8; },
    flip(m, k, p) { const d = hold(p, 0, .13, .16, .26), a = cl((p - .2) / .56), h = sin(Math.PI * a), l = hold(p, .75, .81, .84, 1); m.Sy = 1 - .2 * d - .16 * l; m.Jump = 300 * h; m.Roll = -TAU * ez(a); m.Zoom = 1 - .24 * h; m.Happy = up(p, .76, .84); m.Mouth = .6 * up(p, .2, .4); m.Wind = 2; m.Arm = .5 * h; m.fx = p > .76 ? 'star' : ''; },
    spin(m, k, p) { m.Spin = TAU * 2 * up(p, .1, .8); },      // chỉ dùng khi thiếu bộ khớp
    laugh(m, k, p, t) { const e = hold(p, 0, .12, .85, 1), j = Math.abs(sin(t * 11)); m.Pitch = -.2 * e; m.Yaw = .22 * sin(t * 2.4) * e; m.Happy = e; m.Mouth = e * (.62 + .3 * j); m.Sy = 1 - .035 * j * e; m.Ny = 12 * j * e; m.Nod = -.07 * e; m.Lean = .02 * sin(t * 5.5) * e; m.Ear = .12 * j * e; },
    highfive(m, k, p) { const e = hold(p, 0, .18, .85, 1), hit = hold(p, .26, .36, .44, .6); m.Arm = .55 * e - .12 * hit; m.ArmX = 10 * e - 30 * hit; m.ArmY = -50 * e - 70 * hit; m.Jump = 60 * hit; m.Lean = -.04 * hit; m.Sy = 1 + .04 * hit; m.Mouth = .75 * e; m.Happy = up(p, .34, .4) * (1 - up(p, .85, 1)); m.Ear = .28 * hit; m.fx = p > .34 ? 'star' : ''; },
    dance(m, k, p, t) { const e = hold(p, 0, .1, .9, 1), b = sin(t * 7.4); m.Yaw = -.34 * b * e; m.X = 46 * b * e; m.Lean = .07 * b * e; m.Nod = -.12 * b * e; m.Sy = 1 - .06 * Math.abs(sin(t * 7.4 + .8)) * e; m.Arm = e * (.6 + .4 * b); m.ArmY = -40 * e; m.Happy = p > .45 && p < .9 ? 1 : 0; m.Mouth = .45 * e; m.Ear = .2 * b * e; m.Wind = 1.8; m.fx = 'note'; },
    flex(m, k, p, t) { m.Yaw = .42 * hold(p, 0, .1, .7, .78); const e = hold(p, 0, .1, .9, 1), c = .5 - .5 * Math.cos(cl((p - .1) / .64) * TAU * 2); m.Db = hold(p, .02, .08, .9, .96); m.Arm = e * (1.5 - 1.15 * c); m.ArmX = 16 * e; m.LookX = 11 * e; m.LookY = (6 - 9 * c) * e; m.Mouth = .3 * c * e; m.Nod = .05 * c * e; m.Wink = hold(p, .76, .8, .88, .94); m.fx = p > .74 ? 'star' : 'sweat'; },
    // --- được chạm, vuốt, cho ăn ---
    petted(m, k, p) { const b = sin(p * TAU); m.Happy = 1; m.Yaw = .16 * b; m.Pitch = -.08; m.Nod = .06 * b; m.Ny = 10; m.Sy = .985 + .01 * sin(p * TAU * 2); m.Ear = -.16; m.Wind = 1.6; m.Mouth = .12; m.fx = 'heart'; },
    tickle(m, k, p, t) { const e = hold(p, 0, .08, .86, 1), j = sin(t * 17); m.Happy = e; m.Mouth = e * (.66 + .26 * Math.abs(sin(t * 12))); m.X = 16 * j * e; m.Lean = .05 * j * e; m.Sy = 1 - .05 * e * Math.abs(j); m.Ear = .25 * j * e; m.Arm = .4 * e; m.Pitch = -.12 * e; m.Wind = 2.2; },
    sneeze(m, k, p) { const i = hold(p, .05, .4, .46, .52), o = hold(p, .46, .54, .62, .9); m.Pitch = -.28 * i + .24 * o; m.Mouth = .6 * i + .9 * o * (1 - up(p, .6, .76)); m.Blink = hold(p, .2, .4, .68, .84); m.Ny = -16 * i + 34 * o; m.Sy = 1 + .04 * i - .09 * o; m.Ear = -.2 * i + .35 * o; m.Wind = 1 + 2 * o; },
    startle(m, k, p) { const e = hold(p, 0, .06, .3, .5), q = hold(p, .3, .45, .85, 1); m.Jump = 130 * sin(Math.PI * cl(p / .24)); m.Ear = .35 * e; m.Mouth = .5 * e; m.Yaw = -.5 * q; m.LookX = -13 * q; m.LookY = 7 * q; m.Wind = 1 + 1.6 * e; },
    earflick(m, k, p, t) { const e = hold(p, 0, .08, .75, 1); m.Ear = .38 * sin(t * 20) * e; m.Nod = .09 * e; m.Wink = e; m.Mouth = .2 * e; },
    eat(m, k, p) { const e = hold(p, 0, .05, .72, .8), c = Math.abs(sin(p * TAU * 2.6)); m.Mouth = e * (.1 + .5 * c); m.Ny = 9 * c * e; m.Nod = .03 * c * e; m.Ear = .12 * c * e; m.Happy = hold(p, .7, .78, .95, 1); m.fx = p > .72 ? 'heart' : ''; },
    spicy(m, k, p, t) { const e = hold(p, .1, .2, .88, 1); m.Yaw = .34 * sin(t * 15) * e; m.Mouth = e * (.8 + .2 * sin(t * 21)); m.Blink = e; m.Jump = 34 * Math.abs(sin(t * 9)) * e; m.Ear = .3 * sin(t * 15) * e; m.Wind = 1 + 2 * e; m.fx = 'sweat'; },
    dizzy(m, k, p, t) { const e = hold(p, 0, .12, .85, 1); m.Nod = .17 * sin(t * 3.4) * e; m.Lean = .05 * sin(t * 3.4 + 1) * e; m.Yaw = .3 * Math.cos(t * 3.4) * e; m.Pitch = .1 * sin(t * 6.8) * e; m.Mouth = .25 * e; m.Ear = -.15 * e; m.fx = 'star'; },
  };
  DOB.shy = DOB.petted; DOB.full = DOB.shake; DOB.wake = DOB.stretch;      // dáng tạm khi hoạt hình chưa tải xong
  // Đầu quay tự nhiên: vài giây lại đổi hướng nhìn, mắt liếc trước rồi đầu mới theo
  const rnd = n => { const x = sin(n * 127.1 + 11.7) * 43758.5; return x - Math.floor(x); };
  function gazeAt(sec, seed) {
    const T = 2.7, i = Math.floor(sec / T), f = sec / T - i, at = n => { const q = rnd(n + seed * 17), s = rnd(n * 1.7 + seed * 5 + 3); return n % 3 === 0 ? [.05 * (q - .5), 0] : [(q < .5 ? -1 : 1) * (.24 + .3 * Math.abs(q * 2 - 1)), (s - .55) * .34]; };
    const a = at(i - 1), b = at(i), h = ez(f / .26), e = ez(f / .12), mx = (x, y, k) => x + (y - x) * k;
    return { yaw: mx(a[0], b[0], h), pitch: mx(a[1], b[1], h), ex: mx(a[0], b[0], e) * 24, ey: mx(a[1], b[1], e) * 22 };
  }
  // Hướng đầu cuối cùng = hướng của dáng + ngó nghiêng tự nhiên, hoặc nhìn theo ngón tay của người dùng
  const CALM = { sleep: 0, rest: .5, yawn: .3, laugh: .4, flip: 0, spin: 0, wink: .5, look: 0, highfive: .3, shake: 0, petted: .3, tickle: .2, sneeze: 0, startle: 0, eat: .1, spicy: 0, dizzy: 0 };
  function aim(a, m, anim, sec, now) {
    const g = gazeAt(sec, a.seed), n = CALM[anim] == null ? (RIG.MOVES[anim] ? .7 : 1) : CALM[anim], t = a.touch, k = t ? ez((now - t.from) / 220) * (1 - ez((now - t.last - 1100) / 700)) : 0;
    if (t && now - t.last > 1900) a.touch = null;
    const far = rigOk && RIG.MOVES[anim] ? 1.3 : .55, w = n * (1 - k); m.Yaw += g.yaw * w; m.Pitch += g.pitch * w; m.LookX += g.ex * w; m.LookY += g.ey * w;
    if (k > 0) { m.Yaw = m.Yaw * (1 - k) + t.x * far * k; m.Pitch = m.Pitch * (1 - k) + t.y * .34 * k; m.LookX = m.LookX * (1 - k) + t.x * 14 * k; m.LookY = m.LookY * (1 - k) + t.y * 10 * k; }
    m.Yaw = Math.max(-far - .05, Math.min(far + .05, m.Yaw)); m.Pitch = Math.max(-.32, Math.min(.32, m.Pitch)); m.LookX = Math.max(-15, Math.min(15, m.LookX)); m.LookY = Math.max(-11, Math.min(11, m.LookY));
  }
  function shape(anim, w, ph, sec) {
    const m = { ...REST, Breath: sin(sec * 1.75), fx: '' };
    const bt = sec % 4.3; if (bt > 3.9) m.Blink = sin((bt - 3.9) / .4 * Math.PI);
    const tw = sec % 5.7; if (tw > 5) m.Ear = .16 * sin((tw - 5) / .7 * TAU * 2);
    const bl = m.Blink;
    (DOB[anim] || (EXERCISE[anim] ? DOB.squat : DOB.idle))(m, ez(w), ph, sec);
    if (m.Happy) m.Blink = 0; else if (bl > m.Blink) m.Blink = bl;
    m.Blink = up(m.Blink, .3, .75);               // nhắm nhanh, tránh ánh mắt lim dim trông như cau có
    return m;
  }

  function rigFace(sec) {                          // nét mặt nền cho dáng tập: chớp mắt, vẫy tai
    const m = { ...REST, fx: '' }, bt = sec % 4.3, tw = sec % 5.7;
    if (bt > 3.9) m.Blink = up(sin((bt - 3.9) / .4 * Math.PI), .3, .75);
    if (tw > 5) m.Ear = .16 * sin((tw - 5) / .7 * TAU * 2);
    return m;
  }

  // ---------- Hình nhỏ quanh linh thú: mồ hôi, sao, tim, nốt nhạc, tiếng ngáy ----------
  function heart(g, x, y, r) { g.beginPath(); g.moveTo(x, y + r); g.bezierCurveTo(x - r * 1.7, y - r * .2, x - r * .9, y - r * 1.3, x, y - r * .4); g.bezierCurveTo(x + r * .9, y - r * 1.3, x + r * 1.7, y - r * .2, x, y + r); g.fill(); }
  function star(g, x, y, r) { g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, q = i % 2 ? r * .32 : r; g.lineTo(x + Math.cos(a) * q, y + sin(a) * q); } g.closePath(); g.fill(); }
  function drawFx(g, px, kind, t, at, night) {
    const u = px / 100; if (px < 150) return;     // hình bé quá thì bỏ cho gọn
    g.save(); g.lineJoin = 'round';
    for (let i = 0; i < (kind === 'sweat' ? 2 : 3); i++) {
      const q = (t * (kind === 'zzz' ? .34 : kind === 'sweat' ? .8 : .55) + i / 3) % 1, al = Math.min(1, q * 6) * Math.min(1, (1 - q) * 3);
      g.globalAlpha = al;
      if (kind === 'zzz') { g.font = `800 ${(5 + q * 6) * u}px system-ui, sans-serif`; g.fillStyle = night ? '#fff' : '#1b1424'; g.fillText('z', (70 + q * 14 + sin(q * 9) * 1.5) * u, (36 - q * 26) * u); }
      else if (kind === 'sweat') { const x = (at ? at.hx * 100 + (i ? 20 : -20) : i ? 77 : 24) * u + (i ? 1 : -1) * q * 5 * u, y = ((at ? at.hy * 100 - 9 : 30) + q * 13) * u, r = 1.5 * u; g.fillStyle = '#e8f8ff'; g.strokeStyle = 'rgba(40,120,170,.75)'; g.lineWidth = .45 * u; g.beginPath(); g.moveTo(x, y - r * 2.1); g.quadraticCurveTo(x + r * 1.5, y, x, y + r); g.quadraticCurveTo(x - r * 1.5, y, x, y - r * 2.1); g.fill(); g.stroke(); }
      else if (kind === 'star') { g.fillStyle = i % 2 ? '#fff' : '#fff3b0'; const a = i * 2.3 + Math.floor(t * .55 + i / 3) * 1.7; star(g, (50 + Math.cos(a) * 41) * u, (40 + sin(a) * 30) * u, (1.5 + 3 * sin(q * Math.PI)) * u); }
      else if (kind === 'heart') { g.fillStyle = '#ff4d6d'; heart(g, (76 + i * 5 + sin(q * 8 + i) * 2) * u, (42 - q * 26) * u, (1.6 + q * 1.3) * u); }
      else if (kind === 'note') { const x = (i % 2 ? 84 : 13) * u + sin(q * 8 + i) * 2 * u, y = (48 - q * 32) * u; g.fillStyle = g.strokeStyle = '#1b1424'; g.lineWidth = .9 * u; g.beginPath(); g.ellipse(x, y, 1.9 * u, 1.4 * u, -.4, 0, 7); g.fill(); g.beginPath(); g.moveTo(x + 1.6 * u, y); g.lineTo(x + 1.6 * u, y - 7 * u); g.quadraticCurveTo(x + 4.5 * u, y - 6 * u, x + 4.6 * u, y - 3.4 * u); g.stroke(); }
      else if (kind === 'ask' && !i) { g.globalAlpha = 1; g.font = `900 ${11 * u}px system-ui, sans-serif`; g.fillStyle = '#1b1424'; g.fillText('?', 80 * u, (22 + sin(t * 5)) * u); }
    }
    g.restore();
  }

  // Khói nhỏ khi đổi dáng
  function puff(g, px, q) {
    if (q <= 0 || q >= 1 || px < 100) return;
    g.save(); g.fillStyle = '#fff'; g.globalAlpha = .75 * (1 - q);
    for (let i = 0; i < 9; i++) { const an = Math.PI * (1 + i / 8), rr = (.24 + .2 * ez(q)) * px; g.beginPath(); g.arc(px * .5 + Math.cos(an) * rr * 1.15, px * .9 + sin(an) * rr * .28, px * (.034 + .012 * (i % 3)) * (1 - q * .7), 0, 7); g.fill(); }
    g.restore();
  }
  // Bóng dưới đất và hào quang cho dáng tập
  function under(g, px, info, glow, t) {
    const u = px / 2000, soft = (x, y, rx, ry, c0, c1) => { g.save(); g.translate(x, y); g.scale(rx, ry); const q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, c0); q.addColorStop(1, c1); g.fillStyle = q; g.fillRect(-1, -1, 2, 2); g.restore(); };
    if (glow > 1) soft(px * .5, px * .55, px * .5, px * .5, `rgba(255,236,150,${(.62 + .08 * sin(t * 2)).toFixed(3)})`, 'rgba(255,236,150,0)');
    const j = Math.max(0, Math.min(1, info.jump / 330));
    if (!info.air) soft(px * .5 + info.x * u, px * .926, px * ((info.wide ? Math.min(.46, info.wide * .5) : .36) - .1 * j), px * .032, `rgba(0,0,0,${(.34 * (1 - .55 * j)).toFixed(3)})`, 'rgba(0,0,0,0)');
  }

  // ---------- Vẽ ----------
  let actors = [], quality = 1, slow = 0, last = 0;
  let raf = 0;
  const seen = window.IntersectionObserver ? new IntersectionObserver(es => {
    es.forEach(e => { const a = actors.find(x => x.cv === e.target); if (a) a.visible = e.isIntersecting; });
    kick();
  }) : null;

  function phaseOf(anim, sec) {
    const u = (sec / PERIOD[anim]) % 1;
    if (LOOP[anim]) return { w: 0, ph: u };
    // Hạ chậm, đẩy lên nhanh hơn, giống nhịp tập thật
    const up = FAST[anim] ? .5 : .42;
    if (FAST[anim]) return { w: u, ph: u };
    const work = u < up ? u / up : 1 - (u - up) / (1 - up);
    return { w: LOW_FIRST[anim] ? 1 - work : work, ph: u };
  }
  function paint(a, now) {
    if (!artOk) return;
    const d = a.cv.dataset, list = (d.buddy || 'idle').split(',');
    const sec = (now - a.t0) / 1000;
    let anim, t = sec;
    // Hoạt hình có sẵn trong máy nhưng cần chút xíu để mở: đứng yên chờ tối đa nửa giây, quá thì dùng dáng tạm
    const r = a.react; let hold = false;
    if (r && r.raw === undefined && CLIP.soft(r.anim)) {
      if (CLIP.ready(r.anim)) r.raw = false;
      else if (now - (r.t0 = r.t0 || now) > 500) r.raw = true;
      else hold = true;
      r.until += now - r.from; r.from = now;
    }
    if (a.react && !hold && now < a.react.until) { anim = a.react.anim; t = (now - a.react.from) / 1000; }
    else {
      if (!hold) a.react = null;
      if (list.length > 1) {
        // Chào một lần, rồi lần lượt làm từng động tác của buổi, xen giữa là một trò cho vui
        const seq = [];
        list.forEach((x, i) => { if (x !== 'wave' || i) { seq.push([x, PERIOD[x] * (LOOP[x] ? 1 : REPS)]); if (!LOOP[x] && x !== 'cheer') seq.push(['?', 0]); } });
        t = sec;
        if (list[0] === 'wave') { if (sec < PERIOD.wave) anim = 'wave'; else t = sec - PERIOD.wave; }
        for (let i = 0, n = 0; !anim; i++) {
          let [x, d] = seq[i % seq.length];
          if (x === '?') { x = PLAY[(n++ * 3 + a.seed) % PLAY.length]; d = PERIOD[x]; }
          if (t < d) anim = x; else t -= d;
          if (i > 4000) { a.t0 = now; anim = list[0]; t = 0; }
        }
      } else anim = list[0];
      if (anim === 'idle' && a.pose == null && !still()) {      // đứng chơi: cứ vài giây lại bày một trò
        if (!a.next) a.next = now + 2500 + Math.random() * 2500;
        if (now > a.next && !hold) {
          const bag = SHOWOFF.length && !d.sit && Math.random() < .35 ? SHOWOFF : PLAY; let x; do x = bag[Math.floor(Math.random() * bag.length)]; while (x === a.lastPlay);
          a.lastPlay = x; a.react = { anim: x, from: now, until: now + PERIOD[x] * (ACT[x] ? 1 : PERIOD[x] < 2 ? 3 : 2) * 1000 }; a.next = a.react.until + 2500 + Math.random() * 3500;
          anim = x; t = 0;
        }
      }
    }
    if (CLIP.has(anim) && !CLIP.ready(anim)) anim = CLIP.ALT[anim];      // tranh đang tải thì làm dáng gần giống
    // Hoạt hình màn chơi: đang diễn dở bằng dáng tạm thì diễn cho hết, lượt sau mới dùng hoạt hình
    const soft = CLIP.soft(anim) && CLIP.ready(anim) && !(a.react && a.react.raw);
    const f = phaseOf(anim, t);
    if (a.pose != null && !a.react) f.w = a.pose;
    const m = still() ? { ...REST, Wind: 0, Blink: anim === 'sleep' ? 1 : 0, Happy: anim === 'cheer' ? 1 : 0, fx: '' } : shape(anim, f.w, f.ph, sec);
    if (!still()) aim(a, m, anim, sec, now);
    if (a.open || a.openTo) { a.open = (a.open || 0) + ((a.openTo || 0) - (a.open || 0)) * .22; if (a.open < .01 && !a.openTo) a.open = 0; m.Mouth = Math.max(m.Mouth, a.open); m.Blink *= 1 - Math.min(1, a.open); }      // há miệng chờ ăn
    // Nối mềm khi đổi động tác để không giật; đổi giữa hai bộ dáng khác nhau thì thu người rồi bật ra dáng mới
    const isClip = x => CLIP.has(x), isRig = x => isClip(x) || rigOk && !!RIG.MOVES[x];
    const softOld = a.soft;
    if ((a.anim !== anim || a.soft !== soft) && a.m && (soft || softOld) && !isRig(a.anim) && !isRig(anim)) {      // cùng dáng ngồi: hòa từ hình cũ sang hình mới
      if (!still() && a.cv.width) { const s = a.snap || (a.snap = document.createElement('canvas')); s.width = a.cv.width; s.height = a.cv.height; s.getContext('2d').drawImage(a.cv, 0, 0); a.st = now; }
      a.from = a.old = null; a.anim = anim; d.now = anim;
    }
    a.soft = soft;
    if (a.anim !== anim) {
      if (a.m && (isRig(a.anim) || isRig(anim))) { a.old = { anim: a.anim, m: a.m, f: a.f, t: a.t, soft: softOld }; a.from = null; a.bt = now; }
      else if (a.m) { a.old = null; a.from = { ...a.m }; a.from.Roll %= TAU; a.from.Spin %= TAU; if (a.from.Roll < -Math.PI) a.from.Roll += TAU; if (a.from.Spin > Math.PI) a.from.Spin -= TAU; a.bt = now; }
      a.anim = anim; d.now = anim;
    }
    if (a.from && !still()) { const k = ez((now - a.bt) / 280); if (k < 1) { for (const x in REST) m[x] = a.from[x] + (m[x] - a.from[x]) * k; } else a.from = null; }
    let show = anim, sm = m, sf = f, sx = 1, sy = 1;
    if (a.old && !still()) {
      const e = now - a.bt;
      if (e < 120) { show = a.old.anim; sm = a.old.m; sf = a.old.f; sy = 1 - .3 * ez(e / 120); sx = 1 + .12 * ez(e / 120); }
      else if (e < 460) { const q = (e - 120) / 340; sy = 1 - .3 * Math.cos(q * Math.PI * 1.5) * (1 - q); sx = 1 + (1 - sy) * .4; }
      else a.old = null;
    }
    a.m = m; a.f = f; a.t = t; a.at = now;

    const css = a.cv.clientWidth || 200, px = Math.min(960, Math.round(css * Math.min(devicePixelRatio || 1, 3) * (css > 150 ? quality : 1)));
    if (a.cv.width !== px || a.cv.height !== px) { a.cv.width = a.cv.height = px; }
    const g = a.g; let info = null;
    const past = a.old && show === a.old.anim;
    if (past ? a.old.soft : soft) {
      g.clearRect(0, 0, px, px);
      info = CLIP.drawPlay(g, show, past ? a.old.t : t, px, sx, sy, still());
      g.save(); g.globalCompositeOperation = 'destination-over'; under(g, px, info, (d.stage || 1) - 1, sec); g.restore();
      sm = { fx: info.fx };
    } else if (isClip(show) && CLIP.ready(show)) {
      g.clearRect(0, 0, px, px);
      info = CLIP.draw(g, show, ez(sf.w), sf.ph, a.old && show === a.old.anim ? a.old.t : t, px, sx, sy, still());
      g.save(); g.globalCompositeOperation = 'destination-over'; under(g, px, info, (d.stage || 1) - 1, sec); g.restore();
      sm = { fx: info.fx };
    } else if (U && !gl.isContextLost()) {
      if (gc.width < px || gc.height < px) gc.width = gc.height = px;
      gl.viewport(0, 0, px, px); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, px, px);
      const glow = (d.stage || 1) - 1;
      if (isRig(show)) {
        const face = still() ? { ...REST } : rigFace(sec);
        face.hd = a.hd || (a.hd = {}); if (!still()) face.aim = () => aim(a, face, show, sec, now);
        info = RIG.draw(show, face, still() ? .35 : ez(sf.w), still() ? .2 : sf.ph, still() ? 0 : sec, px, { sx, sy }, glow);
        if (face.Happy) face.Blink = 0; sm = face;
      } else {
        gl.useProgram(prog); gl.uniform1f(U.Px, px); gl.uniform1f(U.Lod, Math.log2(Math.max(1, 1400 / px / sm.Zoom))); gl.uniform1f(U.Time, still() ? 0 : sec); gl.uniform1f(U.Glow, glow);
        for (const k in REST) gl.uniform1f(U[k], k === 'Sy' ? sm[k] * sy : sm[k]);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
      g.clearRect(0, 0, px, px);
      if (info) under(g, px, info, glow, sec);
      g.drawImage(gc, 0, gc.height - px, px, px, 0, 0, px, px);
    } else {                                        // máy không có WebGL2: tranh đứng, nhún nhẹ
      const h = px * .868 * m.Sy, w = px * .868;
      g.clearRect(0, 0, px, px);
      const x0 = px * .5 - w * .5, y0 = px * .945 - h - m.Jump / 2000 * px, q = w / 1216;
      g.drawImage(art, x0, y0, w, h);
      g.drawImage(armArt, 8, 8, 190, 330, x0 + (658 + 93) * q, y0 + (633 + 1) * q * m.Sy, 190 * q, 330 * q * m.Sy);
    }
    if (a.st && now - a.st < 130 && a.snap) { g.save(); g.globalAlpha = 1 - ez((now - a.st) / 130); g.drawImage(a.snap, 0, 0, px, px); g.restore(); }
    if (sm.fx && !still()) drawFx(g, px, sm.fx, sec, info, d.night);
    if (a.old && !still()) puff(g, px, (now - a.bt - 60) / 420);
    a.drawn = true;
  }
  function paintAll() { const now = performance.now(); actors.forEach(a => paint(a, now)); }
  function loop(now) {
    raf = 0;
    actors = actors.filter(a => a.cv.isConnected);
    const live = actors.filter(a => a.visible && a.cv.clientWidth);
    if (!live.length || document.hidden || still()) return;
    // Máy yếu bị giật liên tục thì giảm độ nét của hình lớn cho mượt lại
    const gap = now - last; last = now;
    if (gap < 200 && live.some(a => a.cv.clientWidth > 150)) { slow = slow * .96 + gap * .04; if (slow > 27 && quality > .5) { quality -= .18; slow = 14; } }
    // Hình lớn chạy 60 khung/giây, hình nhỏ 30 cho đỡ tốn pin
    live.forEach(a => { if (now - (a.at || 0) > (a.cv.clientWidth > 150 ? 14 : 30)) paint(a, now); });
    raf = requestAnimationFrame(loop);
  }
  function kick() { if (!raf && !document.hidden) raf = requestAnimationFrame(loop); }
  document.addEventListener('visibilitychange', kick);

  function mount(cv) {
    let a = actors.find(x => x.cv === cv);
    if (!a) {
      a = { cv, g: cv.getContext('2d'), t0: performance.now(), visible: true, drawn: false, react: null, pose: null, seed: Math.floor(Math.random() * PLAY.length) };
      actors.push(a);
      if (seen) seen.observe(cv);
    }
    return a;
  }
  // Khi màn vẽ lại, linh thú cùng khóa (data-key) tập tiếp từ chỗ cũ thay vì làm lại từ đầu.
  const clocks = {};
  function sync(root) {
    (root || document).querySelectorAll('canvas[data-buddy]').forEach(cv => {
      const a = mount(cv), k = cv.dataset.key;
      if (k) {
        const id = `${k}|${cv.dataset.buddy}`;
        if (clocks[k] && clocks[k].id === id) a.t0 = clocks[k].t0;
        else clocks[k] = { id, t0: a.t0 };
      }
      paint(a, performance.now());
    });
    kick();
  }
  function set(cv, anim) {
    if (!cv) return;
    const a = mount(cv);
    if (cv.dataset.buddy !== anim) { cv.dataset.buddy = anim; a.t0 = performance.now(); a.pose = null; }
    paint(a, performance.now()); kick();
  }
  // Giữ linh thú ở đúng vị trí của nhịp 3-2-1: 0 là thấp nhất, 1 là cao nhất
  function pose(cv, anim, height) {
    if (!cv) return;
    const a = mount(cv);
    cv.dataset.buddy = anim;
    const to = LOW_FIRST[anim] ? 1 - height : height;
    if (a.pose == null) a.pose = to;
    const from = a.pose, t0 = performance.now();
    clearInterval(a.poseIv);
    a.poseIv = setInterval(() => {
      const u = Math.min(1, (performance.now() - t0) / 950);
      a.pose = from + (to - from) * u;
      if (u >= 1 || !cv.isConnected) clearInterval(a.poseIv);
    }, 30);
    kick();
  }
  function free(cv, all) { const a = actors.find(x => x.cv === cv); if (a) { clearInterval(a.poseIv); a.pose = null; if (all) a.react = null; } }      // all: bỏ luôn phản ứng đang diễn
  function react(cv, anim, ms) {
    if (!cv) return;
    const a = mount(cv), now = performance.now();
    a.react = { anim, from: now, until: now + (ACT[anim] ? PERIOD[anim] * 1000 : ms || 1900) }; a.next = a.react.until + 2500 + Math.random() * 3500;      // diễn xong thì nghỉ một chút rồi mới tự bày trò
    kick();
  }

  // Giữ một phản ứng chừng nào còn gọi (dùng khi vuốt ve)
  function keep(cv, anim) {
    if (!cv) return;
    const a = mount(cv), now = performance.now();
    if (a.react && a.react.anim === anim) a.react.until = Math.max(a.react.until, now + 500); else a.react = { anim, from: now, until: now + 900 };
    kick();
  }
  // Há miệng (0..1) khi đồ ăn tới gần
  function mouth(cv, k) { if (cv) { mount(cv).openTo = k; kick(); } }
  // Chạm trúng chỗ nào trên người: tọa độ tính theo tranh ngồi (lan.webp, cạnh 1216)
  function zoneAt(cv, cx, cy) {
    const b = cv.getBoundingClientRect(), x = ((cx - b.left) / b.width - .066) / .868 * 1216, y = ((cy - b.top) / b.height - .077) / .868 * 1216;
    if (x < 60 || x > 1160 || y < -10 || y > 1240) return '';
    if (y < 330 && (x < 545 || x > 825)) return 'horn';
    if (x < 390 && y > 480) return y > 1050 && x > 330 ? 'foot' : 'tail';
    if (y > 260 && y < 540 && (x < 410 || x > 950)) return 'ear';
    if (y < 480) return 'head';
    if (Math.hypot(x - 655, y - 632) < 72) return 'nose';
    if (y < 740) return 'cheek';
    return y > 1050 ? 'foot' : 'belly';
  }

  // Ngón tay (hoặc chuột) lướt gần linh thú thì nó quay đầu nhìn theo
  const follow = e => {
    const now = performance.now();
    actors.forEach(a => {
      if (!a.visible || a.cv.clientWidth < 100) return;
      const b = a.cv.getBoundingClientRect(), x = (e.clientX - b.left - b.width / 2) / (b.width * .6), y = (e.clientY - b.top - b.height * .42) / (b.height * .6);
      if (Math.abs(x) > 2.4 || Math.abs(y) > 2.4) return;
      const lim = v => Math.max(-1, Math.min(1, v)), t = a.touch || (a.touch = { from: now, x: lim(x), y: lim(y) });
      t.x += (lim(x) - t.x) * .3; t.y += (lim(y) - t.y) * .3; t.last = now;
    });
  };
  if (window.addEventListener) { addEventListener('pointermove', follow, { passive: true }); addEventListener('pointerdown', follow, { passive: true }); }

  // Chạm vào: mỗi lần một trò khác nhau, xoay hết vòng rồi mới lặp
  let bag = [];
  function tap(cv) {
    if (!bag.length) bag = TAP.slice().sort(() => Math.random() - .5);
    react(cv, bag.pop());
  }
  const ready = () => artOk;
  CLIP.onReady(() => { if (still()) paintAll(); else kick(); });
  art.src = 'img/buddy/lan.webp'; armArt.src = 'img/buddy/lan-tay.webp'; rigArt.src = 'img/buddy/lan-goc.webp'; reliefArt.src = 'img/buddy/lan-noi.webp'; depthArt.src = 'img/buddy/lan-sau.webp';

  // ---------- Pháo giấy lẫn hoa mai khi xong buổi ----------
  function confetti() {
    if (still()) return;
    const cv = document.createElement('canvas'), g = cv.getContext('2d');
    cv.className = 'confetti'; document.body.appendChild(cv);
    const dpr = Math.min(devicePixelRatio || 1, 2), W = innerWidth, H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr; g.scale(dpr, dpr);
    const colors = ['#ff6b2c', '#ffc21a', '#2fb4ff', '#a585ff', '#ff6b82', '#2fd39a'];
    const bits = Array.from({ length: 90 }, (_, i) => {
      const left = i % 2, sp = 9 + Math.random() * 11, an = (left ? -1 : -Math.PI + 1) + (Math.random() - .5) * .7;
      return { x: left ? -10 : W + 10, y: H * .62, vx: Math.cos(an) * sp * W / 420, vy: Math.sin(an) * sp * 1.15, r: Math.random() * 6, vr: (Math.random() - .5) * .3, c: colors[i % 6], mai: i % 4 === 0, s: 5 + Math.random() * 5 };
    });
    const t0 = performance.now(); let prev = t0;
    const step = now => {
      const k = Math.min(3, (now - prev) / 16.7); prev = now;
      const age = (now - t0) / 1000;
      g.clearRect(0, 0, W, H); g.globalAlpha = Math.max(0, Math.min(1, 3.4 - age));
      for (const b of bits) {
        b.vy += .34 * k; b.vx *= Math.pow(.985, k); b.vy *= Math.pow(.985, k);
        b.x += b.vx * k; b.y += b.vy * k; b.r += b.vr * k;
        g.save(); g.translate(b.x, b.y); g.rotate(b.r);
        if (b.mai) {
          g.fillStyle = '#ffc21a';
          for (let i = 0; i < 5; i++) { g.rotate(Math.PI * .4); g.beginPath(); g.arc(0, -b.s * .75, b.s * .62, 0, 7); g.fill(); }
          g.fillStyle = '#e2541b'; g.beginPath(); g.arc(0, 0, b.s * .34, 0, 7); g.fill();
        } else { g.fillStyle = b.c; g.scale(1, Math.cos(b.r * 2.3)); g.fillRect(-b.s * .5, -b.s, b.s, b.s * 2); }
        g.restore();
      }
      if (age < 3.4) requestAnimationFrame(step); else cv.remove();
    };
    requestAnimationFrame(step);
  }

  return { ANIMS, animFor, sync, set, pose, free, react, keep, mouth, zoneAt, tap, ready, confetti };
})();
