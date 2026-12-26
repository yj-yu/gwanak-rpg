/* 텍스처 압축기 점검: 실제 게임 그림을 BC7 과 ASTC 로 압축했다가 되읽어 원본과의 오차(PSNR)를 잰다.
   node tests/texpacktest.js [출력폴더] */
const fs=require("fs"),path=require("path"),http=require("http");let pw;try{pw=require("playwright");}catch(e){pw=require("/opt/node22/lib/node_modules/playwright");}
const ROOT=path.resolve(__dirname,".."),out=process.argv[2]||"/tmp/texpack";fs.mkdirSync(out,{recursive:true});
const PICS=["tex/gate-granite.jpg","tex/asphalt-1k.webp","tex/paver-1k.webp","tex/facade-brick.jpg","tex/roof-green.jpg","tex/woodland-broad-atlas.webp","tex/woodland-pine-atlas.webp","TEXT","GRAD"].filter(f=>!/\./.test(f)||fs.existsSync(path.join(ROOT,f)));
const sv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split("?")[0]);if(u==="/")return r.setHeader("content-type","text/html"),r.end("<canvas id=c></canvas><script src=tex-pack.js></script>");const f=path.join(ROOT,u);if(!fs.existsSync(f)){r.statusCode=404;return r.end();}r.setHeader("content-type",/js$/.test(f)?"text/javascript":/webp$/.test(f)?"image/webp":"image/jpeg");fs.createReadStream(f).pipe(r);});
sv.listen(0,"127.0.0.1",async()=>{
  const exe=["/usr/bin/google-chrome","/usr/bin/chromium"].find(f=>fs.existsSync(f)),b=await pw.chromium.launch({executablePath:exe,args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]});let bad=0;
  for(const kind of ["bc7","astc"]){const p=await b.newPage();p.on("pageerror",e=>{console.log("오류",e.message);bad++;});p.on("console",m=>/error|warn/.test(m.type())&&console.log("콘솔",m.text().slice(0,300)));await p.goto(`http://127.0.0.1:${sv.address().port}/?texpack=${kind}`);
    const r=await p.evaluate(async PICS=>{
      const gl=document.getElementById("c").getContext("webgl2"),P=TexPack,raw=/astc/.test(location.search)&&!gl.getExtension("WEBGL_compressed_texture_astc");let got=null;
      if(raw){const ge=gl.getExtension.bind(gl);gl.getExtension=k=>/astc/.test(k)?{}:ge(k);gl.compressedTexImage2D=(t,l,f,w,h,b,size,off)=>{if(l)return;const d=new Uint8Array(size);gl.getBufferSubData(gl.PIXEL_UNPACK_BUFFER,off,d);got={w,h,d};};}if(!P.start(gl))return {no:gl.getSupportedExtensions()};const tick=()=>new Promise(r=>setTimeout(r,0));while(!P.ready()){if(!P.kind)return {err:P.stats.err};await tick();}
      const run=async()=>{P.step(65536);await tick();};const test=raw?{ok:true,rms:"해독기로"}:await P.selftest(run),R=[];if(!test.ok)return {test};const b64=u=>{let s="";for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode(...u.subarray(i,i+32768));return btoa(s);};
      for(const f of PICS){
        const c=document.createElement("canvas"),x=c.getContext("2d",{willReadFrequently:true});let im=null;
        if(f==="TEXT"){c.width=1024;c.height=512;x.fillStyle="#1f4e8c";x.fillRect(0,0,1024,512);x.fillStyle="#fff";x.font="bold 60px sans-serif";x.fillText("관악 축제 부스 자리 301",30,90);x.font="22px sans-serif";x.fillStyle="#ffd27a";x.fillText("동아리, 학과 신청은 학생회관에서 Gwanak",30,150);x.fillStyle="#c0392b";x.fillRect(0,300,500,200);x.fillStyle="#2ecc71";x.font="40px serif";x.fillText("중앙도서관 62동",40,400);}
        else if(f==="GRAD"){c.width=514;c.height=301;const g=x.createLinearGradient(0,0,514,301);g.addColorStop(0,"#102030");g.addColorStop(1,"#ffeedd");x.fillStyle=g;x.fillRect(0,0,514,301);}
        else{im=new Image();im.src=f;await im.decode();c.width=im.width;c.height=im.height;x.drawImage(im,0,0);}
        const w=c.width,h=c.height,D=x.getImageData(0,0,w,h),t=gl.createTexture(),lv=Math.floor(Math.log2(Math.max(w,h)))+1;gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,t);for(let l=0;l<lv;l++)gl.texImage2D(gl.TEXTURE_2D,l,gl.SRGB8_ALPHA8,Math.max(1,w>>l),Math.max(1,h>>l),0,gl.RGBA,gl.UNSIGNED_BYTE,null);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,D.data);gl.generateMipmap(gl.TEXTURE_2D);
        const m1=P.read(t,w>>2,h>>2,true,gl.TEXTURE_2D,0,2),t0=performance.now();let z=null;P.pack({tex:t,w,h,levels:lv,srgb:true}).then(v=>z=v);while(z===null)await run();
        const ps=(a,b)=>{let s=0,n=0,big=0;for(let i=0;i<a.length;i+=4){if(b[i+3]<96)continue;/* 눈에 보이는 점만 */for(let k=0;k<3;k++){const d=a[i+k]-b[i+k];s+=d*d;n++;if(Math.abs(d)>24)big++;}}return [Math.round(10*Math.log10(65025/(s/n+1e-9))*10)/10,Math.round(big/n*1e5)/1e3];};
        if(raw){R.push([f,got.w,got.h,w,h,b64(got.d),b64(D.data)]);gl.deleteTexture(t);continue;}
        const q=P.packed.get(t),r=q.W===w&&q.H===h?P.read(t,w,h,true):null;let al=0;if(r)for(let i=3;i<r.length;i+=4)al=Math.max(al,Math.abs(r[i]-D.data[i]));
        let png=null;if(r&&/TEXT|broad/.test(f)){const k=x.createImageData(w,h);k.data.set(r);x.putImageData(k,0,0);png=c.toDataURL();}
        const m2=P.read(t,w>>2,h>>2,true,gl.TEXTURE_2D,0,2);R.push([f,w+"x"+h,r?ps(r,D.data):"늘림",ps(m2,m1),al,Math.round(performance.now()-t0),z,gl.getError(),png]);gl.deleteTexture(t);}
      return {test,R,raw,stats:P.stats};},PICS);
    console.log("==",kind,JSON.stringify(r.test||r));if(r.raw){const f=path.join(out,"astc.json");fs.writeFileSync(f,JSON.stringify(r.R));try{console.log(require("child_process").execFileSync("python3",[path.join(__dirname,"astc_check.py"),f,out]).toString());}catch(e){console.log(String(e.stdout||e).slice(0,1500));bad++;}await p.close();continue;}
    for(const q of r.R||[]){const png=q.pop();if(png)fs.writeFileSync(path.join(out,kind+"-"+path.basename(q[0]).replace(/\..*/,"")+".png"),Buffer.from(png.split(",")[1],"base64"));console.log("  ",q[0],q[1],"PSNR",JSON.stringify(q[2]),"밉2",JSON.stringify(q[3]),"투명 최대",q[4],q[5]+"ms",q[6],"glErr",q[7]);if(Array.isArray(q[2])&&q[2][0]<34)bad++;if(q[7])bad++;}
    if(!r.R)bad++;await p.close();}
  await b.close();sv.close();console.log(bad?"FAIL "+bad:"OK");process.exit(bad?1:0);
});
