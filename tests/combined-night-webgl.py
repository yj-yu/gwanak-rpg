"""Isolated combined facade shader regression, not campus rendering.
Run: python tests/combined-night-webgl.py (Python Playwright and Chromium).
The constant emissive texture and single triangle exclude depth/LOD conflicts.
"""
import json
import os
import re
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
gp = (ROOT / 'gfx-plus.js').read_text()
nl = (ROOT / 'night-lights.js').read_text()
def block(source, name):
    return re.search(r'const '+name+r'=`([\s\S]*?)`;', source)[1]

# Extract the actual facade emissive injection, not a reimplementation.
# In Three's standard material path this precedes the NightLights AO injection.
match = re.search(r'fs=fs\.replace\("#include <emissivemap_fragment>",("(?:[^"\\]|\\.)*gpWall(?:[^"\\]|\\.)*")\);', gp)
facade = json.loads(match[1]).replace('#include <emissivemap_fragment>', '')
common = '''#extension GL_OES_standard_derivatives : enable
precision highp float;
#define USE_EMISSIVEMAP
uniform float foot, distanceZ;
uniform vec2 shift;
uniform vec4 gpA, gpSun;
uniform vec3 gpSkyH, gpSkyT;
''' + block(gp, 'NOISE') + block(nl, 'GL_COMMON')
start = '''
void main(){
  vec2 cell=(gl_FragCoord.xy-vec2(32.0))*foot+shift;
  vec2 vEmissiveMapUv=cell;
  vec3 vGpW=vec3(cell.x*3.2,cell.y*3.6,0.0),vGpN=vec3(0,0,1);
  vec3 cameraPosition=vec3(0,0,distanceZ);
  vec4 diffuseColor=vec4(0.9,0.9,0.9,1.0);
  vec3 emissive=vec3(0.8),totalEmissiveRadiance=emissive;
'''
end = block(nl, 'GL_FRAG') + '\n gl_FragColor=vec4(totalEmissiveRadiance,1.0);\n}'
programs = [common + start + end, common + start + facade + end]
BROWSER = r'''(sources) => {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=64;
  const gl=canvas.getContext('webgl',{antialias:false,preserveDrawingBuffer:true});
  if(!gl || !gl.getExtension('OES_standard_derivatives'))throw Error('WebGL derivatives unavailable');
  const debug=gl.getExtension('WEBGL_debug_renderer_info');
  const renderer=debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);
  const compile=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
  const vs=compile(gl.VERTEX_SHADER,'attribute vec2 pos;uniform float foot;uniform vec2 shift;varying vec3 vNLW;void main(){vec2 cell=pos*32.*foot+shift;vNLW=vec3(cell.x*3.2,cell.y*3.6,0.);gl_Position=vec4(pos,0.,1.);}');
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const diff=(a,b)=>{let sum=0;for(let i=0;i<a.length;i++)if(i%4!==3)sum+=Math.abs(a[i]-b[i]);return sum/(a.length*.75);};
  const mean=a=>diff(a,new Uint8Array(a.length));
  const results=sources.map(src=>{
    const fs=compile(gl.FRAGMENT_SHADER,src),p=gl.createProgram();gl.attachShader(p,vs);gl.attachShader(p,fs);gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
    const a=gl.getAttribLocation(p,'pos');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
    const u=(name,...v)=>gl['uniform'+v.length+'f'](gl.getUniformLocation(p,name),...v);
    u('nlCells',1,1);u('nlOpt',2,1.23,1,0);u('nlR',.18,.29,.4,.4);u('nlMin',1200);u('nlGain',.38*.52);
    u('nlP0',1.45,.89,.4);u('nlP1',.93,1.01,1.12);u('nlP2',.76,1.05,1.26);u('nlMix',.5,.85,.22,.16);
    u('gpSun',0,1,0,0);u('gpA',0,0,0,0);u('gpSkyH',.2,.2,.2);u('gpSkyT',.1,.1,.1);
    const frame=(foot,z,y)=>{u('foot',foot);u('distanceZ',z);u('shift',.37,y);gl.drawArrays(gl.TRIANGLES,0,3);const data=new Uint8Array(64*64*4);gl.readPixels(0,0,64,64,gl.RGBA,gl.UNSIGNED_BYTE,data);if(gl.getError())throw Error('WebGL error');return data;};
    const sample=(foot,z)=>{const first=frame(foot,z,.1),repeat=frame(foot,z,.1),moved=frame(foot,z,.3);return {staticDiff:diff(first,repeat),motionDiff:diff(first,moved),mean:mean(first)};};
    const result={near:sample(.025,50),far:sample(.75,400),coarseNear:sample(.75,50)};
    gl.deleteProgram(p);gl.deleteShader(fs);return result;
  });
  gl.deleteShader(vs);gl.deleteBuffer(b);return {renderer,nightOnly:results[0],combined:results[1]};
}'''
with sync_playwright() as p:
    chrome = os.getenv('CHROME') or shutil.which('chromium') or shutil.which('google-chrome')
    browser = p.chromium.launch(executable_path=chrome,headless=not bool(os.getenv('HEADFUL')),args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    try:
        result = browser.new_page().evaluate(BROWSER, programs)
    finally:
        browser.close()
print(json.dumps(result))
for name in ('nightOnly','combined'):
    r=result[name]
    assert all(s['staticDiff']==0 for s in r.values()), name+' fixed time and coordinates'
    assert r['near']['motionDiff']>1, name+' near detail'
    assert r['far']['motionDiff']<=1, name+' far stability'
    assert r['far']['mean']>1, name+' far light retained'
# A diagnostic rather than a passing claim: coarse footprints can occur at
# short distances too (grazing angles or low pixel density). Do not hide them.
if result['combined']['coarseNear']['motionDiff']>1:
    print('DIAGNOSTIC: residual coarse-footprint variation with facade effect; campus attribution unverified')
