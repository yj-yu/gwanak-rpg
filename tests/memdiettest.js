/* 메모리 줄이기(mem-diet.js) 점검: 비운 캔버스와 놓은 정점 배열이 다시 쓸 때 원래대로 돌아오는지. node tests/memdiettest.js (작은 장면, 약 20초) */
const fs=require("fs"),path=require("path"),http=require("http");let pw;try{pw=require("playwright");}catch(e){pw=require("/opt/node22/lib/node_modules/playwright");}
const ROOT=path.resolve(__dirname,"..");
const sv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split("?")[0]);if(u==="/")return r.setHeader("content-type","text/html"),r.end("<body><canvas id=c width=320 height=200></canvas><script src=three.min.js></script><script src=mem-diet.js></script></body>");const f=path.join(ROOT,u);if(!fs.existsSync(f)){r.statusCode=404;return r.end();}r.setHeader("content-type","text/javascript");fs.createReadStream(f).pipe(r);});
sv.listen(0,"127.0.0.1",async()=>{
  const exe=["/usr/bin/google-chrome","/usr/bin/chromium"].find(f=>fs.existsSync(f)),b=await pw.chromium.launch({executablePath:exe,args:["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"]}),p=await b.newPage(),er=[];let bad=0;
  p.on("pageerror",e=>er.push(e.message));p.on("console",m=>/error/.test(m.type())&&!/404/.test(m.text())&&er.push(m.text().slice(0,300)));
  await p.goto(`http://127.0.0.1:${sv.address().port}/?diet=1`);
  const r=await p.evaluate(async()=>{
    const T=THREE,w=ms=>new Promise(k=>setTimeout(k,ms)),R=new T.WebGLRenderer({canvas:document.getElementById("c"),preserveDrawingBuffer:true}),S=new T.Scene(),C=new T.PerspectiveCamera(50,1.6,.1,100);C.position.z=3;S.add(new T.AmbientLight(0xffffff,3));
    const cv=document.createElement("canvas");cv.width=512;cv.height=256;const x=cv.getContext("2d");x.fillStyle="#1f4e8c";x.fillRect(0,0,512,256);x.fillStyle="#ffcc33";x.font="bold 70px sans-serif";x.fillText("관악 301",60,150);x.font="20px serif";x.textAlign="center";
    const before=x.getImageData(0,0,512,256).data.slice(),tx=new T.CanvasTexture(cv);tx.colorSpace=T.SRGBColorSpace;
    const g=new T.SphereGeometry(1,64,48),pos=g.attributes.position.array.slice(),idx=g.index.array.slice(),m=new T.Mesh(g,new T.MeshStandardMaterial({map:tx}));S.add(m);
    const junk={p:Array.from({length:3000},(_,i)=>i*.01)},jg=new T.BufferGeometry();jg.setAttribute("position",new T.Float32BufferAttribute(junk.p,3));
    window.__g={renderer:R,scene:S,camera:C,P:{}};let stop=false;(function f(){R.render(S,C);if(!stop)requestAnimationFrame(f);})();
    const shot=()=>{R.render(S,C);const d=new Uint8Array(320*200*4),gl=R.getContext();gl.readPixels(0,0,320,200,gl.RGBA,gl.UNSIGNED_BYTE,d);return d;},A=shot();
    const cmp=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=(a[i]-b[i])**2;return Math.sqrt(s/a.length);};
    for(let i=0;i<150&&!(MemDiet.stats().held&&MemDiet.slim(g.attributes.position)&&!junk.p.length);i++)await w(500);
    const st=JSON.parse(JSON.stringify(MemDiet.stats())),B=shot(),q={st,held:st.held,slim:MemDiet.slim(g.attributes.position),junk:junk.p.length,same:cmp(A,B),width:cv.width};
    q.pos=cmp(g.attributes.position.array,pos);q.idx=cmp(g.index.array,idx);q.cv=cmp(x.getImageData(0,0,512,256).data,before);q.align=x.textAlign;q.awake=MemDiet.stats().held;
    x.fillStyle="#c0392b";x.fillRect(0,0,512,256);tx.needsUpdate=true;const D=shot();q.changed=cmp(A,D);q.err=R.getContext().getError();
    const hits=new T.Raycaster(new T.Vector3(0,0,5),new T.Vector3(0,0,-1)).intersectObject(m).length;q.hits=hits;stop=true;return q;});
  const ok=[["캔버스를 비움",r.held>0],["너비는 그대로 보임",r.width===512],["정점을 놓음",r.slim],["임시 배열을 비움",r.junk===0],["화면이 같음",r.same<3],["정점이 돌아옴",r.pos===0&&r.idx===0],["캔버스가 돌아옴",r.cv<6&&r.awake===0],["글자 설정도 돌아옴",r.align==="center"],["다시 그린 것이 보임",r.changed>20],["광선 검사",r.hits>0],["오류 없음",!er.length&&!r.err]];
  console.log(JSON.stringify(r));for(const [n,v] of ok){console.log(v?"  통과":"  실패",n);if(!v)bad++;}if(er.length)console.log(er.slice(0,5));
  await b.close();sv.close();process.exit(bad?1:0);
});
