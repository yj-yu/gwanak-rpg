"""Isolated night-lights.js WebGL regression; not a full campus render.
Run: python tests/night-window-webgl.py (requires Python Playwright and Chromium).
Set CHROME for system browser; HEADFUL=1 with xvfb-run for software GL if needed.
"""
import json, os, re, shutil, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

source = Path(sys.argv[1] if len(sys.argv)>1 else Path(__file__).resolve().parents[1]/'night-lights.js').read_text()
def block(name):
    return re.search(r'const '+name+r'=`([\s\S]*?)`;', source)[1]
fragment = """#extension GL_OES_standard_derivatives : enable
precision highp float;
#define USE_EMISSIVEMAP
uniform float foot; uniform vec2 shift;
""" + block('GL_COMMON') + """
void main(){
  vec2 vEmissiveMapUv=(gl_FragCoord.xy-vec2(64.0))*foot+shift;
  vec3 emissive=vec3(0.8), totalEmissiveRadiance=emissive;
""" + block('GL_FRAG') + """
  gl_FragColor=vec4(totalEmissiveRadiance,1.0);
}"""
BROWSER = r"""function browserTest(fragment) {
  const canvas=document.createElement('canvas'); canvas.width=canvas.height=128;
  const gl=canvas.getContext('webgl',{antialias:false,preserveDrawingBuffer:true});
  if(!gl || !gl.getExtension('OES_standard_derivatives')) throw Error('WebGL derivatives unavailable');
  const compile=(kind,src)=>{const s=gl.createShader(kind);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s;};
  const p=gl.createProgram();
  gl.attachShader(p,compile(gl.VERTEX_SHADER,'attribute vec2 pos;uniform float worldFoot;uniform vec2 shift;varying vec3 vNLW;void main(){vNLW=vec3((pos*64.*worldFoot+shift)*3.6,0.);gl_Position=vec4(pos,0.,1.);}'));
  gl.attachShader(p,compile(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(p);
  if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));gl.useProgram(p);
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  const a=gl.getAttribLocation(p,'pos');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
  const u=(name,...v)=>gl['uniform'+v.length+'f'](gl.getUniformLocation(p,name),...v);
  u('nlCells',1,1);u('nlOpt',2,1.23,1,0);u('nlR',.18,.29,.4,.4);u('nlMin',1200);u('nlGain',.38*.52);
  u('nlP0',1.45,.89,.4);u('nlP1',.93,1.01,1.12);u('nlP2',.76,1.05,1.26);u('nlMix',.5,.85,.22,.16);
  const frame=(foot,x,worldFoot=foot)=>{u('foot',foot);u('worldFoot',worldFoot);u('shift',x,.37);gl.drawArrays(gl.TRIANGLES,0,3);const data=new Uint8Array(128*128*4);gl.readPixels(0,0,128,128,gl.RGBA,gl.UNSIGNED_BYTE,data);if(gl.getError())throw Error('WebGL error');return data;};
  const diff=(a,b)=>{let sum=0;for(let i=0;i<a.length;i++)if(i%4!==3)sum+=Math.abs(a[i]-b[i]);return sum/(a.length*.75);};
  const mean=a=>{let sum=0;for(let i=0;i<a.length;i++)if(i%4!==3)sum+=a[i];return sum/(a.length*.75);};
  const near=frame(.025,.1), repeat=frame(.025,.1), nearMoved=frame(.025,.3);
  const far=frame(.75,.1), farMoved=frame(.75,.3);
  // Packed atlas UV changes slowly even when a world-space bay is subpixel.
  const atlas=frame(.025,.1,.75), atlasMoved=frame(.025,.3,.75);
  const debug=gl.getExtension('WEBGL_debug_renderer_info');
  return {renderer:debug?gl.getParameter(debug.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),staticDiff:diff(near,repeat),nearDiff:diff(near,nearMoved),farDiff:diff(far,farMoved),farMean:mean(far),atlasDiff:diff(atlas,atlasMoved),atlasMean:mean(atlas)};
}"""
with sync_playwright() as p:
    chrome = os.getenv('CHROME') or shutil.which('chromium') or shutil.which('google-chrome')
    browser = p.chromium.launch(executable_path=chrome, headless=not bool(os.getenv('HEADFUL')), args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    try:
        page = browser.new_page()
        result = page.evaluate('('+BROWSER+')', fragment)
    finally:
        browser.close()
print(json.dumps(result))
assert result['staticDiff']==0, 'fixed camera/time must be deterministic'
assert result['nearDiff']>1, 'near windows must retain spatial detail'
assert result['farDiff']<=1, 'subpixel windows should not shimmer on translation'
assert result['farMean']>1, 'distant windows must retain light'

assert result['atlasDiff']<=1, 'coarse world footprint must aggregate even with fine atlas UVs'
assert result['atlasMean']>1, 'atlas aggregation must retain light'
