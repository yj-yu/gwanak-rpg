"""Exercise NightLights world-space and building-type shader paths in Chromium.
Run: python tests/night-world-webgl.py (Python Playwright + Chromium).
Isolated shader test, not a campus scene or GPU performance benchmark.
"""
import json
import os
import re
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

source = (Path(__file__).resolve().parents[1] / 'night-lights.js').read_text()
def block(name):
    return re.search(r'const '+name+r'=`([\s\S]*?)`;', source)[1]

common = '#extension GL_OES_standard_derivatives : enable\nprecision highp float;\n'
start = '''
void main(){
  vec3 emissive=vec3(.8),totalEmissiveRadiance=emissive;
'''
end = '\n gl_FragColor=vec4(totalEmissiveRadiance,1.);\n}'
programs = [common + '#define NL_WORLD\n' + ('#define NL_BLIT\nvarying float vBLit;\n' if blit else '') + block('GL_COMMON') + start + block('GL_FRAG') + end for blit in (False, True)]
BROWSER = r'''sources => {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  document.body.appendChild(canvas);
  const gl=canvas.getContext('webgl',{antialias:false,preserveDrawingBuffer:true});
  if(!gl||!gl.getExtension('OES_standard_derivatives'))throw Error('WebGL derivatives unavailable');
  const debug=gl.getExtension('WEBGL_debug_renderer_info');
  const renderer=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
  const compile=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
  const vs=compile(gl.VERTEX_SHADER,`attribute vec2 pos;uniform vec2 shift,cellSize;uniform float foot,axis,buildingType,seedJitter;
    varying vec3 vNLW,vNLN;varying float vBLit;
    void main(){vec2 c=(pos*32.0*foot+shift)*cellSize;
    vNLW=axis<.5?vec3(c.x,c.y,0.):vec3(0.,c.y,c.x);
    vNLN=axis<.5?vec3(0.,0.,-1.):vec3(1.,0.,0.);
    vBLit=buildingType+pos.x*seedJitter;gl_Position=vec4(pos,0.,1.);}`);
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const diff=(a,b)=>{let sum=0;for(let i=0;i<a.length;i++)if(i%4!==3)sum+=Math.abs(a[i]-b[i]);return sum/(a.length*.75);};
  const mean=a=>diff(a,new Uint8Array(a.length));
  const results=[];
  for(let k=0;k<sources.length;k++){
    const fs=compile(gl.FRAGMENT_SHADER,sources[k]),p=gl.createProgram();gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
    const a=gl.getAttribLocation(p,'pos');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    const u=(name,...v)=>gl['uniform'+v.length+'f'](gl.getUniformLocation(p,name),...v);
    u('nlCells',3.2,3.6);u('cellSize',3.2,3.6);u('nlOpt',2,1.23,1,0);u('nlR',.18,.29,.4,.65);u('nlMin',1200);u('nlGain',.38*.52);
    u('nlP0',1.45,.89,.4);u('nlP1',.93,1.01,1.12);u('nlP2',.76,1.05,1.26);u('nlMix',.5,.85,.22,.16);
    const frame=(foot,axis,y,kind,jitter=0,seed=24/97)=>{u('foot',foot);u('axis',axis);u('shift',.37,y);u('buildingType',kind+seed);u('seedJitter',jitter);gl.drawArrays(gl.TRIANGLES,0,3);const data=new Uint8Array(64*64*4);gl.readPixels(0,0,64,64,gl.RGBA,gl.UNSIGNED_BYTE,data);if(gl.getError())throw Error('WebGL error');return data;};
    for(const axis of [0,1]){
      const near=frame(.025,axis,.1,2),repeat=frame(.025,axis,.1,2),nearMove=frame(.025,axis,.3,2);
      const far=frame(.75,axis,.1,2),farMove=frame(.75,axis,.3,2);
      const low=frame(.75,axis,.1,0),high=frame(.75,axis,.1,3);
      const seedBase=frame(.025,axis,.1,2),seedPerturbed=frame(.025,axis,.1,2,.0002),seedOther=frame(.025,axis,.1,2,0,25/97);
      // A particular hash seed can have few lit windows: measure spatial contrast as
      // well as translation response across multiple *valid* encoded seeds.
      const seedMotion=[24,25,41,68].map(seed=>diff(frame(.025,axis,.1,2,0,seed/97),frame(.025,axis,.3,2,0,seed/97)));
      const contrast=data=>{const lum=[];for(let i=0;i<data.length;i+=4)lum.push((data[i]+data[i+1]+data[i+2])/3);const avg=lum.reduce((a,b)=>a+b,0)/lum.length;return lum.reduce((a,b)=>a+Math.abs(b-avg),0)/lum.length;};
      const seedContrast=[24,25,41,68].map(seed=>contrast(frame(.025,axis,.1,2,0,seed/97)));
      results.push({seedMotion,seedContrast,seedJitterDiff:diff(seedBase,seedPerturbed),seedDistinctDiff:diff(seedBase,seedOther),mode:k?'world+BLIT':'world',axis,staticDiff:diff(near,repeat),nearDiff:diff(near,nearMove),farDiff:diff(far,farMove),farMean:mean(far),lowMean:mean(low),highMean:mean(high)});
    }
    gl.deleteProgram(p);gl.deleteShader(fs);
  }
  gl.deleteShader(vs);gl.deleteBuffer(b);return {renderer,results};
}'''
with sync_playwright() as p:
    chrome = os.getenv('CHROME') or shutil.which('chromium') or shutil.which('google-chrome')
    browser = p.chromium.launch(executable_path=chrome,headless=not bool(os.getenv('HEADFUL')),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    try:
        page=browser.new_page()
        result=page.evaluate(BROWSER,programs)
    finally:
        browser.close()
print(json.dumps(result))
for r in result['results']:
    assert r['staticDiff']==0, r
    assert max(r['seedMotion'])>1 and max(r['seedContrast'])>1, 'near spatial detail must remain across valid seeds: '+str(r)
    assert r['farDiff']<=1, r
    assert r['farMean']>1, r
    if r['mode']=='world+BLIT':
        assert r['highMean']>r['lowMean'], r
        assert r['seedJitterDiff']==0, 'interpolation noise must not change building seed: '+str(r)
        assert r['seedDistinctDiff']>0, 'different building seeds must retain distinct detail: '+str(r)
    else:
        assert r['highMean']==r['lowMean'], r
print('PASS: 24 world-space NightLights checks (including multi-seed spatial detail) (two orientations, with/without BLIT)')
