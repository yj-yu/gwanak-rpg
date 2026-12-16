/* Bldg 67. Student Affairs lists a theater and rehearsal spaces.
   SNU News 79862 describes the first-floor venue. Studio level, layout,
   instruments, performance and window view are game interpretations. */
(function(){
"use strict";
if(!window.Rooms||Rooms.off||Rooms.defs["gw-dure"])return;
const {L}=PlayKit,pi=Math.PI,sides=[-1,1];
const hall=L("공연장","Theater"),studio=L("연습실","Studio");
const rhythms=[[0,4],[0,3,4,6],[0,1,3,5,6]];
const phrases=[[0,4,7,12,7,4,2,4],[0,7,9,7,4,2,0,-3],[12,9,7,4,2,4,7,9]];
const step=.27;
// One locally synthesized loop. No files, timers, microphone or save writes.
// Close the context on transfer too. Only the pattern numbers cross floors.
let audio=null,loop=null,epoch=0;
function silenceHidden(){
  if(document.hidden)stop();
}
function stop(){
  if(!audio)return;
  document.removeEventListener("visibilitychange",silenceHidden);
  audio.close().catch(()=>{});audio=null;loop=null;
}
function play(data){
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!AC)return false;
  let prefs=window.__audio?.S;
  if(!prefs)try{prefs=JSON.parse(localStorage.getItem("gwanak.audio.v1"));}catch(_){}
  if(prefs?.mute||prefs?.master===0||prefs?.sfx===0)return false;
  try{
    if(!audio){
      audio=new AC();
      document.addEventListener("visibilitychange",silenceHidden);
    }
    const ctx=audio,rate=ctx.sampleRate;
    const buffer=ctx.createBuffer(1,Math.round(rate*step*8),rate),samples=buffer.getChannelData(0);
    for(let i=0;i<8;i++){
      const beat=rhythms[data.beat].includes(i),hz=220*2**(phrases[data.tune][i]/12);
      const a=Math.round(rate*i*step),b=Math.round(rate*(i+1)*step);
      for(let j=a;j<b;j++){
        const t=(j-a)/rate,u=2*pi*hz*t;
        const key=Math.sin(u)+.27*Math.sin(2*u)+.14*Math.sin(3*u);
        const kick=beat?.42*Math.sin(2*pi*(55*t+2.1*(1-Math.exp(-42*t))))*Math.exp(-17*t):0;
        const tap=i%2?.095*Math.sin(2*pi*1160*t)*Math.exp(-65*t):0;
        samples[j]=(kick+tap+.21*key*Math.exp(-11*t))*Math.min(1,t*450,(b-j)/rate*130);
      }
    }
    const source=ctx.createBufferSource(),volume=ctx.createGain();
    volume.gain.value=Math.min(1,(prefs?.sfx??.8)*(prefs?.master??.8));
    source.buffer=buffer;source.loop=true;source.connect(volume);volume.connect(ctx.destination);
    if(loop)loop.stop();
    loop=source;epoch=ctx.currentTime;
    source.start();ctx.resume().catch(()=>{if(audio===ctx)stop();});
    return true;
  }catch(_){stop();return false;}
}
for(const practice of [false,true]){
  const id=practice?"gw-rehearsal":"gw-dure",other=practice?"gw-dure":"gw-rehearsal";
  Rooms.register(id,{
    dong:"67",batch:true,first:true,icon:"🎹",
    n:practice?L("두레문예관 연습실","Dure rehearsal room"):L("두레문예관 소극장","Dure black box"),
    sub:practice?L("드럼과 건반을 조합하고 공연장으로 가져가세요","Mix drums and keys, then take your loop to the stage"):
      L("가운데 통로를 따라 무대까지 걸어가 보세요","Follow the centre aisle onto the stage"),
    h:5.6,bounds:{x0:-7,x1:7,z0:-8,z1:8},spawn:{x:0,z:6.32,cam:0,pitch:.025},
    liftSpawn:{x:5.69,z:-5.36,cam:2.53,pitch:.078},
    cams:[
      {id:"play",n:practice?L("합주 / 정지","Play / stop"):L("공연 / 정지","Show / stop"),use:"play"},
      {id:"drums",n:practice?L("리듬 변경","Rhythm"):L("무대 조명","Lights"),use:practice?"beat":"lights"},
      {id:"keys",n:practice?L("선율 변경","Melody"):L("객석 보기","Audience"),...(practice?{use:"tune"}:{pos:[.5,1.81,-3.7],look:[0,1.26,4.4]})},
      {id:"lift",n:practice?hall:studio,use:"lift"}
    ],
    onClose:stop,
    build(c){
      const {TH:T,scene,mat,box,panel,cyl,tex,spot,solid,low,visitData:data}=c;
      data.beat??=0;data.tune??=0;
      const flat=(color,map=null)=>new T.MeshBasicMaterial({color,map,toneMapped:false});
      const ink=mat(0x1b202b),metal=mat(0x919da3,.35,{metalness:.52}),oak=mat(0xab683b),
        brass=mat(0xeebc68,.3,{metalness:.38}),ivory=mat(0xf9f0d7),red=mat(0x902634),
        velvet=mat(0x650e24),teal=mat(0x196665),led=flat(0xffdf99),off={cast:false};
      const back=practice?0xe7e0d1:0x221c25;
      const floor=tex(low?512:1024,low?512:1024,(g,w,h)=>{
        g.scale(w/14,h/16);g.translate(7,8);
        for(let i=0;i<56;i++){
          const x=i*.25-7;
          for(let j=-1;j<6;j++){
            const z=j*3.2+(i%3)*.93-8,k=(i*17+j*5+20)%15;
            g.fillStyle=practice?'rgb('+(173+k)+','+(121+k)+','+(71+k)+')':'rgb('+(51+k)+','+(38+k)+','+(36+k)+')';
            g.fillRect(x,z,.26,3.21);g.fillStyle="#1a141335";g.fillRect(x,z,.016,3.2);g.fillRect(x,z,.25,.018);
            for(let a=1;a<8;a++)g.fillRect(x+.03*a,z+.18*a,.003,1.6);
          }
        }
        const pool=(x,z,a,b,color)=>{
          g.save();g.translate(x,z);g.scale(a,b);const v=g.createRadialGradient(0,0,.02,0,0,1);
          v.addColorStop(0,color);v.addColorStop(1,color.slice(0,7)+"00");g.fillStyle=v;g.fillRect(-1,-1,2,2);g.restore();
        };
        if(!practice){
          g.fillStyle="#401c27";g.fillRect(-1,-1.2,2,9.2);
          for(const s of sides){
            g.fillStyle="#d3a567";g.fillRect(s*.89,-1.2,.028,9.2);
            for(let i=0;i<5;i++)pool(s*3.03,-.56+i*1.29,3.5,.85,"#090613f0");
          }
        }
        for(const s of sides){
          pool(s*2.63,-4.45,3.3,3.4,practice?"#ffe4b264":"#ffa557bb");
          pool(s*2.63,-4.45,2.5,1.4,"#150910cc");
        }
        pool(0,-2.76,2.27,1.58,"#fff3b87d");
      });
      c.shell({floor:mat(0xffffff,.56,{map:floor}),wall:back,ceil:practice?ivory:ink,lights:[],
        amb:practice?1.52:.91,sky:0xfff6ed,ground:0xb4a098});
      const key=new T.DirectionalLight(0xffe2bc,practice?1.7:1.34);
      key.position.set(-3,7,4);scene.add(key);
      if(!low){
        key.castShadow=true;key.shadow.mapSize.set(1024,1024);key.shadow.normalBias=.016;
        Object.assign(key.shadow.camera,{left:-10,right:10,bottom:-9,top:9,near:.1,far:23});
      }
      const rim=new T.DirectionalLight(0xb1dcff,1.11);rim.position.set(4,3,-5);scene.add(rim);
      const wash=new T.PointLight(0xffac58,15,9,2);wash.position.set(0,3.8,-3.4);scene.add(wash);
      function sign(label,x,y,z,ry=0,width=2.12){
        const map=tex(512,128,(g,w,h)=>{
          g.fillStyle="#17252c";g.fillRect(0,0,w,h);
          g.fillStyle="#ffd38a";g.fillRect(0,0,8,h);g.font="bold 58px sans-serif";g.textAlign="center";
          g.fillText(window.I18N?.lang==="en"?I18N.t(label):label,256,84,470);
        });
        panel(width,width/4,flat(0xffffff,map),x,y,z,{ry});
      }
      // Both doors are visible from the aisle. The lift is right of the stage.
      for(const lift of [false,true]){
        const x=lift?5.78:0,z=lift?-7.72:7.72,s=lift?1:-1;
        box(2.28,3.31,.42,ink,x,1.66,z,off);
        for(const u of sides){
          box(.98,2.59,.046,lift?metal:oak,x+.504*u,1.295,z+s*.24,off);
          box(.038,2.59,.04,led,x+1.041*u,1.295,z+s*.25,off);
          if(!lift)box(.035,.62,.1,brass,.11*u,1.17,z-.31,off);
        }
        sign(lift?(practice?hall:studio):L("나가는 곳","Exit"),x,2.96,z+s*.25,lift?0:pi);
        solid(x-1.14,x+1.14,z-.31,z+.31);
      }
      spot({id:"exit",x:0,z:7.41,r:.54,n:L("두레문예관 나가기","Leave Dure"),fn(){Rooms.close();return false;}});
      spot({id:"lift",x:5.78,z:-7.39,r:1,n:practice?hall:studio,fn(){IndoorAccess.goFloor(id,other);return false;}});
      for(const s of sides){
        for(let i=0;i<12;i++){
          const z=-7.17+i*1.28;
          box(.13,3.69,1.18,practice?(i%2?teal:ink):velvet,6.89*s,2.45,z,off);
          for(let j=-3;j<=3;j++)box(.13,3.57,.042,practice?oak:ink,6.8*s,2.45,z+j*.15,off);
        }
        box(.11,.055,16,led,s*6.88,.22,0,off);
        for(let i=0;i<6;i++){
          box(6.95,.15,.11,ink,s*3.5,5.46,-6+i*2.4,off);
          box(4.7,.054,.13,practice?led:metal,s*3.5,5.34,-6+i*2.4,off);
        }
      }
      const bulbs=Array.from({length:8},()=>flat(0xc58b59));
      let running=false,visualOnly=false,started=0,clock=0,last=-1,theme=0;
      let haze;
      const tones=[0xffb367,0x62dfff,0xff6c98];
      if(practice){
        // Painted ridges, a translucent window and soft reflected window bars.
        const sky=flat(0xffffff,tex(768,256,(g,w,h)=>{
          const grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,"#6db0d9");grad.addColorStop(.68,"#ffefd6");
          g.fillStyle=grad;g.fillRect(0,0,w,h);
          for(let j=0;j<4;j++){
            g.beginPath();g.moveTo(0,h);
            for(let i=0;i<=w;i++)g.lineTo(i,107+j*37+18*Math.sin(i*.018+j)+9*Math.sin(i*.059-j)+4*Math.sin(i*.28)+j*Math.sin(i*1.7));
            g.lineTo(w,h);g.fillStyle=["#87a7ad","#69938c","#407464","#265344"][j];g.fill();
          }
          for(let i=0;i<12;i++){
            const x=i*64,y=188+18*Math.sin(i*4.2);
            g.fillStyle="#dfd0ac";g.fillRect(x,y,58,92);
            g.fillStyle="#486775";for(let k=0;k<6;k++)g.fillRect(x+4,y+7+k*11,50,6);
          }
        }));
        panel(9,3.44,sky,0,2.96,-7.94);
        for(let i=-3;i<=3;i++)box(.087,3.6,.13,ink,1.5*i,2.96,-7.84,off);
        for(const y of [1.2,3.8,4.69])box(9.1,.087,.13,ink,0,y,-7.84,off);
        box(9.4,.09,.48,oak,0,1.12,-7.66,off);solid(-4.7,4.7,-8,-7.42);
        let next=-1;
        c.anim(t=>{
          if(t<next)return;next=t+1;
          const hour=PlayKit.hour(),wet=PlayKit.rain(),night=hour<6||hour>=19,dusk=hour<8||hour>=17;
          sky.color.setHex(night?0x283967:wet?0xa1bac9:dusk?0xffb47e:0xffffff);
          key.intensity=night?.46:wet?.91:1.7;key.position.x=hour<12?-3:3;
          key.color.setHex(wet?0xcce0ff:dusk?0xffbd86:0xffedcc);
        });
        // Folded music stands and an open score on each side of the lane.
        const score=flat(0xffffff,tex(384,224,(g,w,h)=>{
          g.fillStyle="#fff3d4";g.fillRect(0,0,w,h);g.fillStyle="#443b35";
          g.fillRect(191,0,2,h);
          for(const x of [15,205])for(let j=0;j<4;j++){
            const y=22+j*52;
            for(let n=0;n<5;n++)g.fillRect(x,y+n*6,164,1);
            for(let k=0;k<8;k++){
              const u=x+9+k*20,v=y+21-3*((j*5+k*3)%7);
              g.beginPath();g.ellipse(u,v,4.2,3,-.4,0,2*pi);g.fill();g.fillRect(u+3,v-15,1.2,16);
            }
          }
        }));
        for(const s of sides)for(const z of [.3,2.18]){
          const x=2.35*s;
          cyl(.022,.022,1.28,ink,x,.64,z);
          for(let i=0;i<3;i++)box(.028,.032,.63,ink,x,.021,z,{ry:i*pi/3,cast:false});
          box(.9,.56,.042,ink,x,1.42,z,{rx:-.34});
          panel(.81,.478,score,x,1.438,z+.026,{rx:-.34});
          solid(x-.45,x+.45,z-.25,z+.25);
        }
        // Scores and rosin table beside an empty rehearsal lane.
        for(const s of sides){
          box(1.13,.09,4.7,oak,s*5.35,.87,2.1);
          for(const a of sides)for(const b of sides)box(.084,.83,.084,ink,s*5.35+.43*a,.42,2.1+b*2.12);
          solid(s*5.35-.57,s*5.35+.57,-.25,4.45);
          for(let i=0;i<4;i++){
            box(.64,.04,.5,ivory,s*5.35,.94,.6+i);
            for(let j=0;j<5;j++)box(.45,.004,.009,ink,s*5.35,.964,.51+i+j*.037,off);
          }
        }
      }else{
        // A shared gradient on the four shafts avoids volumetric passes.
        haze=flat(0xffffff,tex(32,128,(g,w,h)=>{
          const v=g.createLinearGradient(0,0,0,h);
          v.addColorStop(0,"#ffffff79");v.addColorStop(.23,"#ffffff3e");
          v.addColorStop(.87,"#ffffff12");v.addColorStop(1,"#ffffff00");
          g.fillStyle=v;g.fillRect(0,0,w,h);
        }));
        Object.assign(haze,{transparent:true,depthWrite:false,blending:T.AdditiveBlending});
        const cone=new T.CylinderGeometry(.12,1.17,5.1,low?12:24,1,true);
        for(const s of sides)for(const i of [0,1]){
          const x=s*(i?2.8:.56);
          c.add(new T.Mesh(cone,haze),x,2.35,-3.3,{rx:.38,cast:false});
        }
        const cloth=mat(0xffffff,.87,{map:tex(128,128,(g,w,h)=>{
          const v=g.createLinearGradient(0,0,0,h);
          v.addColorStop(0,"#ac3a49");v.addColorStop(.64,"#862336");v.addColorStop(1,"#4e1022");
          g.fillStyle=v;g.fillRect(0,0,w,h);
          g.strokeStyle="#e9a07288";g.lineWidth=1;g.strokeRect(6,6,116,116);
          for(let y=0;y<h;y+=3){g.fillStyle="#00000011";g.fillRect(0,y,w,1);}
        })});
        // Pleated sides, hardwood diffusion wall, overhead light battens.
        for(let i=-38;i<=38;i++){
          const h=2.87+.53*Math.sin(i*.35)+.55*Math.cos(i*.15);
          box(.104,h,.16,i%4?oak:brass,i*.108,h/2+.46,-7.81,off);
        }
        for(const s of sides){
          for(let i=0;i<7;i++)cyl(.11,.14,4.94,i%2?red:velvet,s*(3.33+.181*i),2.5,-6.86,off);
          solid(s*3.19,s*4.54,-7.08,-6.64);
          for(let row=0;row<5;row++)for(let seat=0;seat<5;seat++){
            const x=s*(1.58+.762*seat),z=-.56+row*1.29;
            box(.56,.43,.46,ink,x,.215,z,off);
            box(.66,.13,.56,red,x,.49,z);
            box(.68,.71,.127,cloth,x,.78,z+.28,{rx:.085});
            box(.63,.06,.14,velvet,x,1.14,z+.31,off);
            for(const a of sides)box(.066,.092,.52,oak,x+a*.347,.66,z,off);
            if(!seat)box(.035,.06,.19,led,x-s*.303,.19,z,off);
          }
          for(let row=0;row<5;row++)solid(s*1.197,s*5.005,-.86+row*1.29,-.18+row*1.29);
        }
        sign(L("두레 소극장","DURE THEATER"),0,3.87,-7.57,0,3.8);
        for(let i=0;i<8;i++){
          const x=(i-3.5)*1.12;
          cyl(.142,.153,.37,ink,x,4.86,-2.46,{rx:-.54,cast:false});
          cyl(.14,.14,.033,bulbs[i],x,4.69,-2.36,{rx:-.54,cast:false});
        }
      }
      // A playable kit and piano. Leave the stage flush with the aisle.
      const drum=(x,y,z,r,h,rx=0)=>{
        cyl(r,r,h,teal,x,y,z,{rx});
        for(const s of sides){
          const dy=s*Math.cos(rx),dz=s*Math.sin(rx);
          cyl(r+.018,r+.018,.035,metal,x,y+dy*h*.5,z+dz*h*.5,{rx});
          cyl(r-.018,r-.018,.01,ivory,x,y+dy*(h*.5+.02),z+dz*(h*.5+.02),{rx});
        }
      };
      drum(-2.56,.54,-4.39,.52,.75,pi/2);
      for(const s of sides){
        drum(-2.56+s*.32,1.14,-4.49,.277,.32);
        drum(-2.56+s*.94,.78,-4.54,.312,.37);
        for(const r of [-.2,.2])cyl(.018,.018,.66,metal,-2.56+s*.94+r,.34,-4.54,off);
        const x=-2.56+s*1.07;
        cyl(.022,.022,1.77,metal,x,.89,-4.95);cyl(.08,.44,.086,brass,x,1.77,-4.95);
        cyl(.049,.049,.09,ink,x,1.85,-4.95,off);
        for(let i=0;i<3;i++)box(.035,.047,.69,metal,x,.029,-4.95,{ry:i*pi/3,cast:false});
      }
      solid(-4.1,-1.02,-5.4,-3.93);
      box(2.94,.94,.64,ink,2.65,.47,-4.65);
      box(2.98,.65,.44,ink,2.65,1.205,-4.75);
      box(3.06,.056,.55,oak,2.65,1.562,-4.75);
      box(3.07,.12,.45,ink,2.65,.873,-4.18);
      for(let i=0;i<35;i++){
        const x=1.29+i*.08;
        box(.076,.051,.38,ivory,x,.957,-4.17,off);
        if(![2,6].includes(i%7))box(.042,.051,.24,ink,x+.04,1.007,-4.24,off);
      }
      solid(1.11,4.19,-5.07,-3.95);
      for(const x of [-2.56,2.65]){
        box(.88,.12,.48,velvet,x,.55,-5.64);
        for(const s of sides)box(.066,.52,.42,ink,x+s*.35,.26,-5.64);
        solid(x-.44,x+.44,-5.89,-5.4);
      }
      // Eight count-in lamps are visible from the entrance and on stage.
      box(3.5,.31,.12,ink,0,2.92,-7.57,off);
      for(let i=0;i<8;i++)box(.34,.14,.035,bulbs[i],(i-3.5)*.42,2.92,-7.48,off);
      cyl(.023,.023,1.49,metal,0,.752,-3.35);
      cyl(.182,.21,.051,ink,0,.026,-3.35);
      cyl(.052,.052,.36,ink,0,1.54,-3.35,{rx:1.19});
      c.add(new T.Mesh(new T.SphereGeometry(.081,12,8),metal),0,1.61,-3.184);
      solid(-.16,.16,-3.51,-3.19);
      const board=practice?L("합주 시작 / 정지","Start or stop rehearsal"):L("공연 시작 / 정지","Start or stop show");
      function refresh(i){
        for(let j=0;j<8;j++)bulbs[j].color.setHex(j===i?0xffffed:rhythms[data.beat].includes(j)?tones[theme]:0x594343);
        if(haze){haze.color.setHex(tones[theme]);haze.opacity=i<0?.4:rhythms[data.beat].includes(i)?.95:.66;}
        wash.color.setHex(tones[theme]);wash.intensity=i<0?14:rhythms[data.beat].includes(i)?26:12;
      }
      refresh(-1);
      c.anim(t=>{
        clock=t;
        if(!running||document.hidden)return;
        if(!audio&&!visualOnly){running=false;last=-1;refresh(-1);return;}
        if(audio&&window.__audio?.S.mute){stop();return;}
        const elapsed=audio?.state==="running"?audio.currentTime-epoch:clock-started;
        const i=Math.floor(elapsed/step)%8;
        if(i!==last){last=i;refresh(i);}
      });
      function toggle(){
        if(running){running=false;last=-1;stop();refresh(-1);return L("연주를 멈췄어요.","Playback stopped.");}
        started=clock;running=true;last=-1;
        visualOnly=!play(data);
        if(visualOnly)return L("소리 없이 조명으로 박자를 표시해요.","The lights show the beat without sound.");
        return practice?L("여덟 박자가 반복돼요. 리듬이나 선율을 바꿔 보세요.","Eight beats on repeat. Try another rhythm or melody."):
          L("연습실에서 고른 리듬과 선율로 공연을 시작했어요.","Playing your rehearsal mix on stage.");
      }
      spot({id:"play",x:0,z:-3.08,r:.99,n:board,fn:toggle});
      function change(part){
        data[part]=(data[part]+1)%3;
        if(running){visualOnly=!play(data);if(visualOnly)stop();started=clock;last=-1;}
        refresh(-1);
        return (part==="beat"?[L("두 박자","Two strikes"),L("엇박자","Syncopation"),L("몰아치기","Drum fill")]:
          [L("오르는 가락","Rising phrase"),L("건너뛰는 가락","Skipping phrase"),L("내려오는 가락","Descending phrase")])[data[part]];
      }
      spot({id:"beat",x:-2.56,z:-3.83,n:L("드럼 리듬 변경","Change drum rhythm"),fn:()=>change("beat")});
      spot({id:"tune",x:2.65,z:-3.83,n:L("건반 선율 변경","Change piano melody"),fn:()=>change("tune")});
      if(!practice){
        box(1.75,.92,.8,ink,3.97,.46,6.13);
        for(let i=0;i<8;i++){
          const x=3.32+i*.18;
          box(.023,.012,.55,metal,x,.93,6.13,off);
          box(.128,.071,.084,bulbs[i],x,.97,6.13+.16*Math.sin(i*2),off);
        }
        solid(3.09,4.85,5.73,6.53);
        spot({id:"lights",x:3.97,z:6.61,n:L("무대 색 바꾸기","Change stage colour"),fn(){
          theme=(theme+1)%3;refresh(last);
          return [L("호박색 조명","Amber lights"),L("푸른 조명","Blue lights"),L("분홍 조명","Rose lights")][theme];
        }});
      }
      c.host({key:id,role:"club",top:"#285769",x:-2.59,z:6.13,dir:1.1,
        name:L("공연 동아리원과 대화","Talk to a club member"),
        lines:[L("무대 오른쪽으로 돌아가면 뒤편에 엘리베이터가 있어요.","Walk around the right of the stage to reach the lift at the back."),
          L("드럼과 건반에서 한 가지씩 골라요. 마이크 앞에서 두 소리를 함께 들어 보세요.","Pick a drum part and a piano part. Try them together at the mic.")]});
      solid(-2.77,-2.41,5.95,6.31);
    }
  });
}
})();
