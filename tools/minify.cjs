#!/usr/bin/env node
/* 배포할 때만 주석과 빈칸을 걷어낸다 (tools/minify.cjs). 저장소의 코드는 그대로 두고 Pages 에 올릴 사본만 줄인다(.github/workflows/pages.yml).
   사용: node tools/minify.cjs <올릴 폴더> [esbuild 가 깔린 폴더]
   이름, 문법, 줄의 뜻은 바꾸지 않는다(minifyWhitespace 만). 받는 양이 gzip 으로 약 5분의 1 줄고, 브라우저가 들고 있는 소스 문자열도 줄어든다.
   한 파일이 안 되면 그 파일만 원본으로 두고, esbuild 가 없으면 아무것도 바꾸지 않고 끝낸다(배포를 막지 않는다). */
"use strict";
const fs=require("fs"),path=require("path"),vm=require("vm"),zlib=require("zlib");
const DIR=path.resolve(process.argv[2]||"."),MOD=process.argv[3];
let es;try{es=require(MOD?path.join(path.resolve(MOD),"node_modules/esbuild"):"esbuild");}catch(e){console.warn("esbuild 가 없어 줄이지 않음");process.exit(0);}
const gz=s=>zlib.gzipSync(s).length;let a=0,b=0,n=0,kept=0;
const mini=s=>{const o=es.transformSync(s,{minifyWhitespace:true,legalComments:"none",charset:"utf8",loader:"js",lineLimit:400}).code;new vm.Script(o);return o;};
function put(file,s,o){const x=gz(s),y=gz(o);if(y>=x)return;a+=x;b+=y;n++;fs.writeFileSync(file,o);}
for(const f of fs.readdirSync(DIR)){
  const p=path.join(DIR,f);
  if(/\.js$/.test(f)&&!/\.min\.js$/.test(f)){
    const s=fs.readFileSync(p,"utf8");try{put(p,s,mini(s));}catch(e){kept++;console.warn("그대로 둠",f,String(e.message).split("\n")[0]);}
  }else if(/\.html$/.test(f)){
    const s=fs.readFileSync(p,"utf8");
    // 속성 없는 안쪽 스크립트만. HTML 주석은 <script> 앞뒤에 붙은 한 덩이 설명만 지운다(스크립트와 스타일 안은 건드리지 않음)
    const o=s.split(/(<script\b[^>]*>[\s\S]*?<\/script>|<style\b[^>]*>[\s\S]*?<\/style>)/).map((t,i)=>{
      if(!(i%2))return t.replace(/<!--(?!\[if)[\s\S]*?-->/g,"");
      const m=/^<script>([\s\S]*)<\/script>$/.exec(t);if(!m)return t;
      try{return "<script>"+mini(m[1])+"</script>";}catch(e){kept++;console.warn("그대로 둠",f,String(e.message).split("\n")[0]);return t;}
    }).join("");
    put(p,s,o);
  }
}
console.log(`줄인 파일 ${n}개, gzip ${(a/1024).toFixed(0)}K -> ${(b/1024).toFixed(0)}K, 그대로 둔 것 ${kept}개`);
