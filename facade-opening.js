/* Build the interior of a rectangular window opening. Callers cut the hole in
   their wall and map these local faces into their own building and materials.
   X runs along the wall, Y is up, and positive Z faces the street. */
(function () {
  "use strict";

  function write(emit, options, part="all") {
    const {left, right, bottom, top, depth = 0.24, frame = 0.06, frameDepth = 0.075,
      verticals = [], horizontals = [], sillProjection = 0, sillThickness = 0.065} = options;
    const w = right - left, h = top - bottom;
    if (!(w > 0 && h > 0 && depth > 0)) return;
    const rim = Math.max(0, Math.min(frame, w / 6, h / 6));
    const x0 = left + rim, x1 = right - rim, y0 = bottom + rim, y1 = top - rim;
    const glass = -depth, nose = Math.min(0, glass + Math.max(0, frameDepth));

    function front(kind, a, b, lo, hi, z) {
      emit(kind, [[a,lo,z], [b,lo,z], [b,hi,z], [a,hi,z]], [0,0,1]);
    }
    function jamb(kind, x, lo, hi, back, fore, sign) {
      const face = [[x,lo,back], [x,hi,back], [x,hi,fore], [x,lo,fore]];
      emit(kind, sign > 0 ? face : face.reverse(), [sign,0,0]);
    }
    function ledge(kind, y, a, b, back, fore, sign) {
      const face = [[a,y,back], [a,y,fore], [b,y,fore], [b,y,back]];
      emit(kind, sign > 0 ? face : face.reverse(), [0,sign,0]);
    }

    if(part!=="frame"){
      // A distant aperture must stay closed until the sash arrives. Its front
      // hides the extra glass margin and the extended returns at close range.
      const distant=part==="inset",back=distant?glass:nose;
      jamb("reveal", left, bottom, top, back, 0, 1);
      jamb("reveal", right, bottom, top, back, 0, -1);
      ledge("reveal", top, left, right, back, 0, -1);
      ledge("reveal", bottom, left, right, back, 0, 1);
      const a=distant?left:x0,b=distant?right:x1,lo=distant?bottom:y0,hi=distant?top:y1;
      // 세로 창살에서 유리를 나눠야 판유리마다 반사와 블라인드가 다르다(glass-fx.js). 창 하나에 삼각형 둘씩.
      const cuts=window.GlassFX&&!GlassFX.off?verticals.filter(v=>typeof v==="number").map(v=>left+w*v).filter(x=>x>a+.05&&x<b-.05).sort((p,q)=>p-q):[];
      [a,...cuts].forEach((x,i)=>front("glass",x,cuts[i]??b,lo,hi,glass));
      if(part==="inset")return;
    }
    if (rim > 0) {
      front("frame", left, x0, bottom, top, nose);
      front("frame", x1, right, bottom, top, nose);
      front("frame", x0, x1, bottom, y0, nose);
      front("frame", x0, x1, y1, top, nose);
      jamb("frame", x0, y0, y1, glass, nose, 1);
      jamb("frame", x1, y0, y1, glass, nose, -1);
      ledge("frame", y0, x0, x1, glass, nose, 1);
      ledge("frame", y1, x0, x1, glass, nose, -1);

      // Meeting rails sit one profile behind the mullions at intersections.
      const half = rim * 0.48;
      const railZ = glass + (nose - glass) * 0.68;
      // A sliding lower sash can stop at a transom below fixed glazing.
      for (const division of verticals) {
        const [fraction, low = 0, high = 1] = Array.isArray(division) ? division : [division];
        const x = left + w * fraction;
        if (x - half <= x0 || x + half >= x1) continue;
        const lo = Math.max(y0,bottom+h*low), hi = Math.min(y1,bottom+h*high);
        front("frame", x - half, x + half, lo, hi, nose);
        jamb("frame", x - half, lo, hi, glass, nose, -1);
        jamb("frame", x + half, lo, hi, glass, nose, 1);
      }
      for (const fraction of horizontals) {
        const y = bottom + h * fraction;
        if (y - half <= y0 || y + half >= y1) continue;
        front("frame", x0, x1, y - half, y + half, railZ);
        ledge("frame", y - half, x0, x1, glass, railZ, -1);
        ledge("frame", y + half, x0, x1, glass, railZ, 1);
      }
    }
    // Apartment guards are outside the glazing. The template is instanced only near the facade.
    if (options.guard) {
      const rail = bottom + options.guard, z = .092;
      front("guard",left,right,rail-.026,rail+.026,z);
      ledge("guard",rail+.026,left,right,.035,z,1);
      const bars = Math.max(2,Math.round(w/.16));
      for (let j=0;j<=bars;j++) {
        const x = left + .027 + j*(w-.054)/bars;
        front("guard",x-.012,x+.012,bottom,rail,z-.014);
        jamb("guard",x+.012,bottom,rail,.035,z-.014,1);
      }
    }
    if (sillProjection > 0 && sillThickness > 0) {
      const overhang = Math.min(sillProjection, 0.08);
      const a = left - overhang, b = right + overhang, lo = bottom - sillThickness;
      front("sill", a, b, lo, bottom, sillProjection);
      ledge("sill", bottom, a, b, 0, sillProjection, 1);
      ledge("sill", lo, a, b, 0, sillProjection, -1);
      jamb("sill", a, lo, bottom, 0, sillProjection, -1);
      jamb("sill", b, lo, bottom, 0, sillProjection, 1);
    }
  }

  // Emit only the cladding that surrounds the opening on this floor and bay.
  function surround(emit, width, height, opening) {
    const {left, right, bottom, top} = opening;
    function panel(a, b, lo, hi) {
      if (b > a && hi > lo) emit("wall", [[a,lo,0],[b,lo,0],[b,hi,0],[a,hi,0]], [0,0,1]);
    }
    panel(0, width, 0, bottom);
    panel(0, width, top, height);
    panel(0, left, bottom, top);
    panel(right, width, bottom, top);
  }

  const packNormal=x=>Math.round(127*Math.max(-1,Math.min(1,x)));
  const packUV=x=>Math.round(65535*Math.max(0,Math.min(1,x)));
  // Large compact walls are emitted one panel at a time. Fixed-size pages
  // avoid repeatedly growing six arrays of doubles. Trim colours stay
  // editable until the builder has applied its final tint.
  // A builder belongs to one zone job. geometrySteps consumes each batch.
  // Only the exact copies attached to Three meshes outlive the job.
  function pageColumns(reuse,capacity=2048) {
    const spare=new Map();
    function column(Type, encode) {
      if(!spare.has(Type))spare.set(Type,[]);
      const free=spare.get(Type),pages=[];
      let last,used=0;
      return {
        length:0,
        push(){
          for(let i=0;i<arguments.length;i++){
            if(!last||used===last.length){
              last=free.pop()||new Type(capacity);pages.push(last);used=0;
            }
            const x=arguments[i];last[used++]=encode?encode(x):x;
          }
          this.length+=arguments.length;
          return this.length;
        },
        // A zone can reject an unfinished building after earlier members
        // have succeeded. Resume at its first vertex, including page edges.
        truncate(length){
          if(!Number.isInteger(length)||length<0||length>this.length)throw RangeError("column length");
          const count=Math.ceil(length/capacity);
          while(pages.length>count){
            const page=pages.pop();
            if(reuse)free.push(page);
          }
          last=pages[count-1];
          used=count?length-(count-1)*capacity:0;
          this.length=length;
        },
        move(target,offset,base=0){
          for(const a of pages){
            const n=a===last?used:a.length;
            if(base)for(let j=0;j<n;j++)target[offset+j]=base+a[j];
            else target.set(n===a.length?a:a.subarray(0,n),offset);
            offset+=n;if(reuse)free.push(a);
          }
          pages.length=0;last=null;this.length=0;
        }
      };
    }
    return column;
  }
  function atlasBuilder({secondary=true,reuse=true}={}) {
    const column=pageColumns(reuse);
    return (mutable=false)=>({compactAtlas:true,p:column(Float32Array),n:column(Int8Array,packNormal),
      u:column(Uint16Array,packUV),u1:secondary?column(Float32Array):null,
      c:mutable?[]:column(Uint16Array,window.THREE.DataUtils.toHalfFloat),indices:column(Uint32Array),rgb:false});
  }

  // Match only columns MemDiet has already packed on the distant wall.
  // Preserve the Float32 rounding that preceded conversion in joinFacade.
  function windowBatch(wall) {
    const column=pageColumns(false),T=window.THREE,n=wall?.attributes.normal;
    const narrow=!!n?.normalized&&(window.MemDiet?.peek?.(n)??n.array).constructor===Int8Array;
    const half=!!wall?.attributes.color?.isFloat16BufferAttribute;
    return {
      p:column(Float32Array),u:column(Float32Array),ix:column(Uint32Array),
      n:narrow?column(Int8Array,x=>packNormal(Math.fround(x))):column(Float32Array),
      c:half?column(Uint16Array,x=>T.DataUtils.toHalfFloat(Math.fround(x))):column(Float32Array),
      *geometry(){
        const g=new T.BufferGeometry(),size=this.p.length/3;
        for(const [attr,list,width] of [["position",this.p,3],["normal",this.n,3],["uv",this.u,2],["color",this.c,3]]){
          const packed=attr==="normal"&&narrow;
          const a=attr==="color"&&half?new T.Float16BufferAttribute(list.length,width):
            new T.BufferAttribute(packed?new Int8Array(list.length):new Float32Array(list.length),width,packed);
          list.move(a.array,0);
          g.setAttribute(attr,a);
          yield;
        }
        const ix=size>65535?new Uint32Array(this.ix.length):new Uint16Array(this.ix.length);
        this.ix.move(ix,0);
        g.setIndex(new T.BufferAttribute(ix,1));g.addGroup(0,ix.length,0);
        yield* staticBounds(g);
        return g;
      }
    };
  }

  // These building batches use the same four attributes. Write directly into
  // the final arrays so constructing a detailed elevation doesn't keep a second
  // expanded set of JS numbers alive. Linear colours may exceed 1 in shaded
  // porticos, so store them as half floats instead of clamping highlights.
  // geometrySteps 는 같은 일을 조금씩 나눠 한다(걷는 중에 가까운 모양을 짓는 곳에서 yield* 로 부른다)
  function geometry(groups, compactAtlas=false) {
    const steps=geometrySteps(groups,compactAtlas);let r;do r=steps.next();while(!r.done);return r.value;
  }
  function* geometrySteps(groups, compactAtlas=false) {
    const T=window.THREE, g=new T.BufferGeometry();
    const size=groups.reduce((sum,[a])=>sum+a.p.length/3,0);
    const indexed=groups.some(([a])=>a.indices);
    const length=groups.reduce((sum,[a])=>sum+(a.indices?.length??a.p.length/3),0);
    const indices=indexed?(size>65535?new Uint32Array(length):new Uint16Array(length)):null;
    const position=new Float32Array(3*size),normal=new Int8Array(3*size);
    const uv=compactAtlas?new Uint16Array(2*size):new Float32Array(2*size);
    const uv1=groups.some(([a])=>a.u1)?new Float32Array(2*size):null;
    const tint=new T.Float16BufferAttribute(3*size,3),color=tint.array;
    let offset=0,draw=0;
    for(const [a,material] of groups){
      const vertices=a.p.length/3;
      if(!vertices)continue;
      const count=a.indices?.length??vertices;
      if(a.compactAtlas){
        if(!compactAtlas)throw Error("compact UVs required");
        a.p.move(position,offset*3);a.n.move(normal,offset*3);
        a.u.move(uv,offset*2);a.u1?.move(uv1,offset*2);
        a.indices.move(indices,draw,offset);
        yield;
        if(a.c.move)a.c.move(color,offset*3);
        else for(let i=0;i<a.c.length;i++){
          if(i%6000===5999)yield;
          color[offset*3+i]=T.DataUtils.toHalfFloat(a.c[i]);
        }
      }else{
        position.set(a.p,offset*3);
        if(compactAtlas){
          for(let i=0;i<a.u.length;i++)uv[offset*2+i]=packUV(a.u[i]);
        }else uv.set(a.u,offset*2);
        if(uv1&&a.u1)uv1.set(a.u1,offset*2);
        yield;
        for(let i=0;i<a.p.length;i++){
          if(i%6000===5999)yield;
          normal[offset*3+i]=packNormal(a.n[i]);
          color[offset*3+i]=T.DataUtils.toHalfFloat(a.c[i]);
        }
        if(indices)for(let i=0;i<count;i++)indices[draw+i]=offset+(a.indices?a.indices[i]:i);
      }
      g.addGroup(draw,count,material);
      offset+=vertices;
      draw+=count;
    }
    if(indices)g.setIndex(new T.BufferAttribute(indices,1));
    g.setAttribute("position",new T.BufferAttribute(position,3));
    g.setAttribute("normal",new T.BufferAttribute(normal,3,true));
    g.setAttribute("uv",new T.BufferAttribute(uv,2,compactAtlas));
    if(uv1)g.setAttribute("uv1",new T.BufferAttribute(uv1,2));
    g.setAttribute("color",tint);
    yield* staticBounds(g);
    window.MemDiet?.scrap(...groups.map(([a])=>a));// 옮겨 담은 뒤 모으던 배열은 나중에 비운다(mem-diet.js)
    return g;
  }

  function* staticBounds(g){
    const T=window.THREE,size=g.attributes.position.count;
    // These static, non-morphing meshes only need one box pass. Use its
    // centre for Three's exact sphere and let the queue pause large scans.
    const pos=g.attributes.position,v=new T.Vector3(),box=new T.Box3(),ball=new T.Sphere();
    for(let i=0;i<size;){
      const end=Math.min(i+8192,size);
      for(;i<end;i++)box.expandByPoint(v.fromBufferAttribute(pos,i));
      if(size>4096)yield;
    }
    const center=box.getCenter(ball.center);
    let maxSq=0;
    for(let i=0;i<size;){
      const end=Math.min(i+8192,size);
      for(;i<end;i++)maxSq=Math.max(maxSq,center.distanceToSquared(v.fromBufferAttribute(pos,i)));
      if(i<size)yield;
    }
    ball.radius=Math.sqrt(maxSq);
    g.boundingBox=box;g.boundingSphere=ball;
    if(Number.isNaN(maxSq)){g.computeBoundingBox();g.computeBoundingSphere();}
  }


  // Joining only copies static inputs. Keep compressed wall data available
  // to the memory manager until the new geometry replaces it.
  const joinView=a=>window.MemDiet?.batchView?.(a)??a.array;

  // The distant mesh is pickable immediately. Keep one copy of its permanent surfaces
  // when a building first needs recessed glass. Its far-only panels remain in the far index.
  function* joinFacade(far, permanentCount, detail) {
    const T=window.THREE, near=new T.BufferGeometry(), farVertices=far.attributes.position.count;
    const farCount=far.index?.count??farVertices, detailCount=detail.index?.count??detail.attributes.position.count;
    const attributes={},buffers=new Map();
    for(const [name,base] of Object.entries(far.attributes)){
      if(name==="glz")continue;// glass-fx.js 가 잰 유리 자리. 합친 뒤 다시 잰다.
      const extra=detail.getAttribute(name),shared=buffers.get(base);
      if(shared?.source===extra){attributes[name]=shared.attr;near.setAttribute(name,shared.attr);continue;}
      // MemDiet can pack the distant wall before windows arrive. Its original
      // attribute class may no longer describe the array used on the GPU.
      const a=joinView(base),b=extra.array,len=a.length+b.length;
      const attr=base.isFloat16BufferAttribute?new T.Float16BufferAttribute(len,base.itemSize):
        new T.BufferAttribute(new a.constructor(len),base.itemSize,base.normalized);
      const values=attr.array;
      values.set(a);
      if(a.constructor===b.constructor)values.set(b,a.length);
      else if(base.itemSize===3&&(base.normalized||extra.normalized||base.isFloat16BufferAttribute||extra.isFloat16BufferAttribute)){
        for(let i=0;i<extra.count;i++){
          attr.setXYZ(base.count+i,extra.getX(i),extra.getY(i),extra.getZ(i));
          if(i%4096===4095)yield;
        }
      }else values.set(b,a.length);
      buffers.set(base,{source:extra,attr});attributes[name]=attr;near.setAttribute(name,attr);
      yield;
    }
    // Some models append their distant glass after one global shell, others
    // append it separately to each material's batch before packing.
    const perMaterial=typeof permanentCount!=="number";
    const shellCount=perMaterial?[...permanentCount.values()].reduce((sum,n)=>sum+n,0):permanentCount;
    const size=near.attributes.position.count;
    const indices=size>65535?new Uint32Array(shellCount+detailCount):new Uint16Array(shellCount+detailCount);
    let offset=0;
    // Reuse the shell indices unchanged. Rebase the windows in bounded
    // slices, including when several material groups share a slice.
    let room=8192;
    function* append(source,start,count,baseVertex){
      if(!count)return;
      const src=source.index&&joinView(source.index);
      if(!baseVertex&&src?.subarray){
        indices.set(src.subarray(start,start+count),offset);offset+=count;
        return;
      }
      for(let i=start;i<start+count;){
        const end=Math.min(start+count,i+room);
        room-=end-i;
        for(;i<end;i++)indices[offset++]=baseVertex+(src?src[i]:i);
        if(!room){room=8192;yield;}
      }
    }
    if(far.groups.length){
      const detailGroups=detail.groups.length?detail.groups:[{start:0,count:detailCount,materialIndex:0}];
      const materials=new Set([...far.groups,...detailGroups].map(g=>g.materialIndex));
      for(const material of materials){
        const start=offset;
        let remaining=perMaterial?(permanentCount.get(material)??0):0;
        for(const g of far.groups)if(g.materialIndex===material){
          const count=Math.max(0,Math.min(g.count,perMaterial?remaining:shellCount-g.start));
          yield* append(far,g.start,count,0);
          if(perMaterial)remaining-=count;
        }
        for(const g of detailGroups)if(g.materialIndex===material)yield* append(detail,g.start,g.count,farVertices);
        if(offset>start)near.addGroup(start,offset-start,material);
      }
    }else{
      yield* append(far,0,shellCount,0);
      yield* append(detail,0,detailCount,farVertices);
    }
    near.setIndex(new T.BufferAttribute(indices,1));
    if(!far.boundingBox)far.computeBoundingBox();
    if(!detail.boundingBox)detail.computeBoundingBox();
    near.boundingBox=far.boundingBox.clone().union(detail.boundingBox);
    if(!far.boundingSphere)far.computeBoundingSphere();
    if(!detail.boundingSphere)detail.computeBoundingSphere();
    near.boundingSphere=far.boundingSphere.clone().union(detail.boundingSphere);
    far.dispose();
    for(const [name,attr] of Object.entries(attributes))far.setAttribute(name,attr);
    if(window.GlassFX&&!GlassFX.off){yield* GlassFX.measure(near);yield* GlassFX.measure(far);}
    far.setDrawRange(0,farCount);
    detail.dispose();
    return near;
  }

  // Jobs yield between window bays (or between sides of a wing). Keep the old façade
  // installed until every bay is complete, including after teleporting out of range.
  function streamFacade(b,far,permanentCount,range,distance,generate,onReady) {
    let near=null,steps=null,retired=false;
    const replaced=()=>!b.ch&&!b.collapsed&&b.mesh.geometry!==far&&b.mesh.geometry!==near;
    const active=()=>!b.ch&&!b.collapsed&&b.mesh.visible&&b.mesh.geometry===far;
    function* build() {
      const detail=yield* generate();
      generate=null;
      yield;
      near=yield* joinFacade(far,permanentCount,detail);
      onReady?.(near.index.count/3);
      onReady=null;
    }
    function step(deadline){
      if(near||retired)return true;
      if(replaced()){
        steps?.return();steps=null;generate=null;onReady=null;retired=true;return true;
      }
      steps??=build();
      do { if(steps.next().done){steps=null;update();return true;} } while(performance.now()<deadline);
      return false;
    }
    function update(){
      if(retired||b.ch||b.collapsed||replaced())return;
      const close=distance()<range;
      if(!window.BuildQueue?.slices&&!near&&active()&&close)step(Infinity);
      b.mesh.geometry=near&&close?near:far;
    }
    update.finish=()=>{step(Infinity);return near;};
    window.BuildQueue?.slices?.('facade-'+(b.dong||b.name),step,()=>{
      if(near||replaced())return 0;
      if(!active())return Infinity;
      const d=distance();return d<range?Math.max(0,d):Infinity;
    });
    return update;
  }

  // Keep the tile origin and paint queue private to each generator.
  function tilePainter({S,NC,BAYM,cv,rnd,texOf}){
    const dense=window.WallWear?.sharp()||1;
    const [c,g]=cv(S*dense,S*dense),RS=S/4,[cr,gr]=cv(RS,RS);g.scale(dense,dense);gr.fillStyle="rgb(0,236,0)";gr.fillRect(0,0,RS,RS);
    const TW=S/NC,mx=TW/BAYM;
    let X0=0,Y0=0;// 현재 칸의 왼쪽 위(px)
    const PX=x=>X0+x*mx,PY=y=>Y0+TW-y*mx;// 미터 → 칸 안 px(y 는 아래에서 위로)
    const rect=(x0,y0,x1,y1,col)=>{g.fillStyle=col;g.fillRect(PX(x0),PY(y1),(x1-x0)*mx,(y1-y0)*mx);};
    const rm=(x0,y0,x1,y1,rough,metal)=>{const k=RS/S;gr.fillStyle=`rgb(0,${rough},${metal})`;gr.fillRect(PX(x0)*k,PY(y1)*k,(x1-x0)*mx*k+0.5,(y1-y0)*mx*k+0.5);};
    const grain=(n,a)=>{
      g.save();
      for(let i=0;i<n;i++){
        g.fillStyle=rnd()<.5?"#282828":"#f5f5f5";g.globalAlpha=a*(.4+rnd());
        g.fillRect(X0+rnd()*TW,Y0+rnd()*TW,1+rnd()*1.6,1+rnd()*1.6);
      }
      g.restore();
    };
    const painters=[];
    const at=(tile,paint)=>painters.push([tile,paint]);
    // 벽돌: 줄눈 색, 벽돌 색 목록(rgb), 높이 범위
    const bricks=(y0,y1,mort,cols,cw,ch)=>{rect(0,y0,BAYM,y1,mort);cw=cw||0.23;ch=ch||0.075;
      for(let r=0,y=y0;y<y1;r++,y+=ch){for(let x=-(r%2)*cw/2;x<BAYM;x+=cw){const k=0.88+rnd()*0.24,cc=cols[(rnd()*cols.length)|0];
          g.fillStyle=`rgb(${cc[0]*k|0},${cc[1]*k|0},${cc[2]*k|0})`;const xa=Math.max(x,0),xb=Math.min(x+cw-0.012,BAYM),yb=Math.min(y+ch-0.012,y1);if(xb>xa&&yb>y)g.fillRect(PX(xa),PY(yb),(xb-xa)*mx,(yb-y)*mx);}}};
    // 창: 들인 그늘, 유리 그라데이션, 블라인드, 창살
    const win=(x0,y0,x1,y1,o)=>{o=o||{};const fr=o.frame||"#d8d8d2",depth=o.depth==null?0.1:o.depth;
      rect(x0-0.05,y0-0.08,x1+0.05,y0,o.sill||"#d9d6cf");
      rect(x0,y0,x1,y1,"#3a3a38");
      const gx0=x0+depth,gy1=y1-depth*1.3;const gd=g.createLinearGradient(0,PY(gy1),0,PY(y0));
      gd.addColorStop(0,o.g0||"#8fa3ad");gd.addColorStop(0.5,o.g1||"#4c5f69");gd.addColorStop(1,o.g2||"#26323a");g.fillStyle=gd;g.fillRect(PX(gx0),PY(gy1),(x1-gx0)*mx,(gy1-y0)*mx);
      if(o.blind!==false&&rnd()<0.6){g.fillStyle=`rgba(${228+rnd()*20|0},${222+rnd()*20|0},${206+rnd()*20|0},0.78)`;g.fillRect(PX(gx0),PY(gy1),(x1-gx0)*mx,(gy1-y0)*mx*(0.15+rnd()*0.4));}
      g.fillStyle="rgba(255,255,255,0.14)";g.fillRect(PX(gx0+(x1-gx0)*0.1),PY(gy1),(x1-gx0)*mx*0.14,(gy1-y0)*mx*0.6);
      rm(gx0,y0,x1,gy1,34,120);
      const nm=o.mull==null?Math.max(1,Math.round((x1-x0)/1.0)):o.mull;g.fillStyle=fr;
      for(let k=0;k<=nm;k++){const x=x0+(x1-x0)*k/nm;g.fillRect(PX(x)-1.2,PY(y1),2.4,(y1-y0)*mx);}
      g.fillRect(PX(x0),PY(y1),(x1-x0)*mx,2.2);g.fillRect(PX(x0),PY(y0)-2.2,(x1-x0)*mx,2.2);
      if(o.transom)g.fillRect(PX(x0),PY(y0+(y1-y0)*o.transom)-1,(x1-x0)*mx,2);
      g.fillStyle="rgba(0,0,0,0.42)";g.fillRect(PX(x0),PY(y1),(x1-x0)*mx,depth*1.3*mx);g.fillRect(PX(x0),PY(y1),depth*mx,(y1-y0)*mx);};
    const curtain=(y0,y1,gc,mc,pitch,tr)=>{const gd=g.createLinearGradient(PX(0),PY(y1),PX(BAYM),PY(y0));gd.addColorStop(0,gc[0]);gd.addColorStop(0.55,gc[1]);gd.addColorStop(1,gc[2]);
      g.fillStyle=gd;g.fillRect(PX(0),PY(y1),TW,(y1-y0)*mx);for(let k=0;k<3;k++){g.fillStyle="rgba(235,245,250,0.12)";g.fillRect(PX(rnd()*BAYM),PY(y1),4+rnd()*8,(y1-y0)*mx);}
      for(let k=0;k<5;k++){g.fillStyle=`rgba(${220+rnd()*30|0},${215+rnd()*30|0},${190+rnd()*40|0},${0.06+rnd()*0.1})`;g.fillRect(PX(rnd()*BAYM),PY(y0+0.4+rnd()*(y1-y0-0.8)),6+rnd()*14,4+rnd()*10);}
      rm(0,y0,BAYM,y1,26,120);g.fillStyle=mc;
      for(let x=0;x<=BAYM+0.01;x+=pitch)g.fillRect(PX(x)-1.5,PY(y1),3,(y1-y0)*mx);for(const t of tr)g.fillRect(PX(0),PY(t)-1.5,TW,3);};
    const plain=(col,n,a)=>{rect(0,0,BAYM,BAYM,col);grain(n||600,a||0.05);};
    const slab=(y0,y1,col)=>{rect(0,y0,BAYM,y1,col);g.fillStyle="rgba(0,0,0,0.22)";g.fillRect(PX(0),PY(y0),TW,2);};
    function* finish(seed){
      for(const [tile,paint] of painters){
        yield;
        X0=(tile%NC)*TW;Y0=Math.floor(tile/NC)*TW;seed(1000+tile*37);
        g.save();g.beginPath();g.rect(X0,Y0,TW,TW);g.clip();paint(X0,Y0);g.restore();
      }
      return {map:texOf(c,true),rm:texOf(cr,false)};
    }
    return {g,TW,mx,PX,PY,rect,rm,grain,at,bricks,win,curtain,plain,slab,finish};
  }

  window.FacadeOpening = {write, surround, atlasBuilder, tilePainter, windowBatch, pageColumns, staticBounds, geometry, streamFacade,geometrySteps};
})();
