// Shared vehicles belong to one campus channel. Seat changes are synchronous after the first room read.
// Occupied poses survive Worker hibernation in socket attachments. Only parked/lifecycle changes write storage.
const LIMIT = 160, RANGE = 8, SLOW = 4, MAX_SPEED = 65;
const ID = /^[a-zA-Z0-9_.:,~-]{1,100}$/;
const MODEL = /^[a-zA-Z0-9_-]{1,48}$/;
const OWN_MODELS = new Map([["sadalla","moto"],["scooter","moto"],["classic","moto"],["kei","car"],["sedan","car"]]);
const bounded = (v, limit) => Number.isFinite(v) && Math.abs(v) <= limit;
const position = m => bounded(m.x, 3000) && bounded(m.z, 3000) && bounded(m.yaw, 100000);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const angle = a => Math.atan2(Math.sin(a), Math.cos(a));
const ownedBy = (c, id) => c.source === "owned" && OWN_MODELS.get(c.model)===c.kind && c.id === "own:" + id + ":" + c.model;
const seats = c => c.driver ? [c.driver, ...c.passengers] : c.passengers;
const copy = c => ({ id:c.id, source:c.source, model:c.model, kind:c.kind, x:c.x, z:c.z, yaw:c.yaw,
  v:c.v, hp:c.hp, driver:c.driver, passengers:c.passengers.slice(), rev:c.rev });
function campusOrigin(m) {
  if (m.source==="traffic") return /^t:[0-9]$/.test(m.id);
  if (m.source!=="parked") return false;
  const parts=m.id.split(":");
  return parts.length===3 && parts[0]==="p" && parts.slice(1).every(x=>/^-?(?:0|[1-9]\d{0,3})\.\d$/.test(x)) &&
    Math.hypot(+parts[1]-m.x,+parts[2]-m.z)<.15;
}
function validModel(m) {
  return position(m) && ["moto","car"].includes(m.kind) && typeof m.model==="string" && MODEL.test(m.model);
}
function vehicle(m) {
  return {id:m.id,model:m.model,kind:m.kind,source:m.source,x:m.x,z:m.z,yaw:angle(m.yaw),v:0,
    hp:Math.max(1,Math.round(m.hp??100)),driver:null,passengers:[],rev:0};
}
// Occupants are saved on their sockets. Changing seats in a stationary car should not incur a database write.
const parkingSignature = rows => JSON.stringify(rows.map(c=>[c.id,c.x,c.z,c.yaw,c.hp,c.model,c.kind,c.source]));
const mass = c => c.kind === "moto" ? .25 : /suv|wagon|van|truck/i.test(c.model) ? 1.98
  : /kei|compact|hatch/i.test(c.model) ? .98 : 1.48;

export class SharedVehicles {
  constructor(world) { this.world = world; this.rooms = new Map(); }
  room(ch) {
    if (!this.rooms.has(ch)) this.rooms.set(ch, { ch, cars:new Map(), ready:null, write:null });
    return this.rooms.get(ch);
  }
  load(room) {
    if (!room.ready) {
      room.ready = this.world.store.get("cars:" + room.ch).then(rows => {
        room.saved = parkingSignature(rows || []);
        for (const c of rows || []) {
          const live = room.cars.get(c.id);
          if (!live || c.rev > live.rev) room.cars.set(c.id, c);
        }
      }).catch(error => { room.ready = null; throw error; });
    }
    return room.ready;
  }
  persist(room) {
    // Serialize writes in mutation order. Room contents come from both restored attachments and the parked cache.
    const write = (room.write || Promise.resolve()).catch(() => {}).then(async () => {
      await this.load(room);
      const rows = [...room.cars.values()].map(c => ({ ...copy(c), driver:null, passengers:[], v:0 }));
      const signature=parkingSignature(rows);
      if (room.saved===signature) return;
      await this.world.store.put("cars:" + room.ch, rows);
      room.saved=signature;
    });
    room.write = write;
    return write;
  }
  restore(conn, attachment) {
    const c = attachment.car;
    conn.st.cars = attachment.cars === 1;
    if (!conn.st.id || !c || !ID.test(c.id) || !seats(c).includes(conn.st.id)) return;
    const room = this.room(conn.st.ch), existing = room.cars.get(c.id);
    if (!existing || c.rev > existing.rev) room.cars.set(c.id, c);
    conn.st.carId = c.id;
  }
  car(conn) { return this.rooms.get(conn.st.ch)?.cars.get(conn.st.carId); }
  attachment(conn) {
    const c = this.car(conn);
    return { cars:conn.st.cars ? 1 : undefined, car:c && seats(c).includes(conn.st.id) ? copy(c) : undefined };
  }
  send(conn, message) { try { conn.send(JSON.stringify({ t:"car", ...message })); } catch (_) {} }
  emit(room, message, filter) {
    this.world.bcastCh(room.ch, { t:"car", ...message }, null, k => k.st.cars && (!filter || filter(k)));
  }
  occupants(room, c) {
    return seats(c).map(id => this.world.byId.get(id)).filter(k => k && k.st.ch === room.ch && k.st.carId === c.id);
  }
  update(room, c, pose = false) {
    c.rev = Math.max(Date.now(), c.rev + 1);
    const occupants = this.occupants(room, c);
    for (const k of occupants) {
      const s = k.st, moving = Math.abs(c.v) > .1;
      Object.assign(s, { x:c.x, z:c.z, y:c.yaw, inside:null, had:true, mv:moving ? 1 : 0,
        r:c.driver===s.id ? (c.kind==="moto" ? 3 : 5) : 0, vx:c.v*Math.sin(c.yaw), vz:c.v*Math.cos(c.yaw) });
      s.pv = (s.pv || 0) + 1;
      this.world.queueP(k);
      // A driver's last accepted pose can be the final packet before hibernation. Other seat attachments
      // need refreshing only when the roster changes, as the driver carries the newest pose.
      if (!pose || s.id === c.driver) this.world.keep(k);
    }
    // Close viewers and occupants receive the motion stream. Distant viewers only need occasional updates,
    // including the last stop, so a car moved across campus never stays stranded at its old parking space.
    const now = Date.now(), all = !pose || !c.v || now - (c.farAt || 0) >= 2000;
    if (all) c.farAt = now;
    this.emit(room, { op:"state", car:copy(c) }, all ? null : k => dist(k.st,c) <= 270);
  }
  freeSeat(c, id) {
    if (c.driver === id) { c.driver = null; c.v = 0; }
    c.passengers = c.passengers.filter(p => p !== id);
  }
  exit(conn, c) {
    this.freeSeat(c, conn.st.id);
    const s = conn.st;
    Object.assign(s,{carId:null,x:c.x,z:c.z,y:c.yaw,mv:0,r:0,vx:0,vz:0});
    s.pv=(s.pv||0)+1;
    if (this.world.conns.has(conn)) this.world.queueP(conn);
    this.world.keep(conn);
  }
  disconnect(conn) {
    const c = this.car(conn);
    if (!c || !seats(c).includes(conn.st.id)) return;
    const room = this.room(conn.st.ch), wasDriver = c.driver===conn.st.id;
    this.exit(conn, c); this.update(room, c);
    if (wasDriver) return this.persist(room);
  }
  trim(room) {
    if (room.cars.size < LIMIT) return true;
    let oldest = null;
    for (const c of room.cars.values()) if (!seats(c).length && (!oldest || c.rev < oldest.rev)) oldest = c;
    if (!oldest) return false;
    room.cars.delete(oldest.id); room.evicted=true;
    this.emit(room, { op:"gone", id:oldest.id });
    return true;
  }
  hit(room, a, b, isNew) {
    if (!b || a === b || !a.hp || dist(a,b) > 8) return;
    const now = Date.now(), dx = b.x-a.x, dz = b.z-a.z, d = Math.hypot(dx,dz);
    const nx = d > .1 ? dx/d : Math.sin(a.yaw), nz = d > .1 ? dz/d : Math.cos(a.yaw);
    const closing = a.v*(Math.sin(a.yaw)*nx+Math.cos(a.yaw)*nz)-b.v*(Math.sin(b.yaw)*nx+Math.cos(b.yaw)*nz);
    if (closing < 1.5 || now-(a.hits?.get(b.id)??0)<650) return;
    if (isNew) {
      if (!this.trim(room)) return;
      room.cars.set(b.id,b);
    }
    for (const [c,other] of [[a,b],[b,a]]) {
      c.hits??=new Map();
      for (const [id,t] of c.hits) if (now-t>=650)c.hits.delete(id);
      c.hits.set(other.id,now);
    }
    const impulse = 1.37 * closing / (1/mass(a)+1/mass(b));
    for (const [c, sign] of [[a,-1],[b,1]]) {
      const dv = sign*impulse/mass(c), vx = nx*dv, vz = nz*dv;
      const damage = Math.round(Math.max(0,Math.abs(dv)-1.2)**1.28*1.45);
      c.hp = Math.max(0,c.hp-damage);
      c.v = c.driver ? Math.max(-MAX_SPEED, Math.min(MAX_SPEED,c.v+vx*Math.sin(c.yaw)+vz*Math.cos(c.yaw))) : 0;
      if (!c.driver) {
        const skid=Math.min(4, dv*dv/18)*Math.sign(dv);
        c.x=Math.max(-3000,Math.min(3000,c.x+nx*skid));
        c.z=Math.max(-3000,Math.min(3000,c.z+nz*skid));
      }
      for (const k of this.occupants(room,c)) {
        this.send(k,{op:"impact",id:c.id,vx,vz,damage,hp:c.hp});
      }
      if (!c.hp) this.wreck(room, c);
      this.update(room,c);
      this.emit(room,{op:"bump",id:c.id,vx,vz},k=>dist(k.st,c)<=270);
    }
    if (!a.driver || !b.driver) return this.persist(room);
  }
  wreck(room, c) {
    for (const k of this.occupants(room,c)) this.exit(k,c);
    c.driver = null; c.passengers = []; c.v = 0;
  }
  acceptPose(c,m) {
    const now=Date.now(), dt=Math.min(3,Math.max(0,(now-(c.poseAt??c.rev))/1000));
    if (!position(m) || !bounded(m.v,MAX_SPEED) || (m.hp!=null && (!Number.isFinite(m.hp)||m.hp<0||m.hp>100)) ||
        dist(c,m)>3+MAX_SPEED*dt) return false;
    c.x=m.x;c.z=m.z;c.yaw=angle(m.yaw);c.v=m.v;c.poseAt=now;
    if (m.hp!=null)c.hp=Math.min(c.hp,Math.round(m.hp));
    return true;
  }
  async handle(conn, m) {
    const st=conn.st, who=st.id, room=this.room(st.ch);
    const request=typeof m.req==="string" ? m.req.slice(0,64) : Number.isSafeInteger(m.req) ? m.req : undefined;
    const ack=(ok,reason) => this.send(conn,{op:"ack",id:typeof m.id==="string"?m.id.slice(0,100):undefined,req:request,ok:ok?1:0,reason});
    if (this.world.byId.get(who)!==conn) return ack(false,"session");
    if (m.op==="sync") {
      if (!this.world.rate(conn,"carSync",750)) return;
      await this.load(room);
      if (this.world.byId.get(who)!==conn || st.ch!==room.ch) return;
      st.cars=true; this.world.keep(conn);
      return this.send(conn,{op:"sync",cars:[...room.cars.values()].map(copy)});
    }
    if (!st.cars || typeof m.id!=="string" || !ID.test(m.id)) return ack(false,"invalid");
    await this.load(room);
    if (this.world.byId.get(who)!==conn || st.id!==who || st.ch!==room.ch || st.busy) return;
    let c=room.cars.get(m.id);
    if (m.op==="pose") {
      if (!c || c.driver!==who || st.carId!==c.id || !this.world.rate(conn,"carPose",105)) return;
      if (!this.acceptPose(c,m)) return this.send(conn,{op:"correct",car:copy(c)});
      if (!c.hp) {this.wreck(room,c);this.update(room,c);return this.persist(room);}
      this.update(room,c,true);return;
    }
    if (m.op==="hit") {
      if (!c || c.driver!==who || st.carId!==c.id || !this.world.rate(conn,"carHit",100)) return;
      let other=room.cars.get(m.other);
      const isNew=!other;
      if (isNew) {
        const o=m.otherVehicle;
        if (!o || typeof o.id!=="string" || o.id!==m.other || !validModel(o) || !campusOrigin(o)) return;
        other=vehicle({...o,hp:100});
        if (o.source==="traffic" && bounded(o.v,16)) other.v=o.v;
      }
      return this.hit(room,c,other,isNew);
    }
    if (!["drive","summon","take","ride","leave","repair","despawn"].includes(m.op))return ack(false,"invalid");
    if (m.op==="leave") {
      if (c && !c.hp && !st.carId) return ack(true);
      if (!c || st.carId!==c.id) return ack(false,"seat");
      const wasDriver=c.driver===who;
      if (wasDriver && m.x!=null) this.acceptPose(c,m);
      if (!c.hp)this.wreck(room,c);else this.exit(conn,c);
      this.update(room,c);ack(true);
      if (wasDriver) return this.persist(room);
      return;
    }
    if (st.inside) return ack(false,"inside");
    if (!this.world.rate(conn,"car:"+m.op,200)) return ack(false,"busy");
    if (m.op==="despawn") {
      if (!c || !ownedBy(c,who) || seats(c).length) return ack(false,"occupied");
      room.cars.delete(c.id);this.emit(room,{op:"gone",id:c.id});ack(true);return this.persist(room);
    }
    if (m.op==="repair") {
      if (!c || seats(c).length || Math.abs(c.v)>.1 || dist(st,c)>RANGE || c.hp>=100) return ack(false,"repair");
      c.hp=100;this.update(room,c);ack(true);return this.persist(room);
    }
    if (st.carId && st.carId!==m.id) return ack(false,"seated");
    if (!c) {
      if (m.op!=="drive" && m.op!=="summon") return ack(false,"missing");
      if (!validModel(m) || (m.source!=="owned" && !campusOrigin(m)) || dist(st,m)>(m.source==="owned"?17:RANGE)) return ack(false,"invalid");
      if ((m.source==="owned" || m.id.startsWith("own:") || m.op==="summon") && !ownedBy(m,who)) return ack(false,"owner");
      if (m.hp!=null && (!Number.isFinite(m.hp)||m.hp<=0||m.hp>100)) return ack(false,"broken");
      if (!this.world.rate(conn,"carSpawn",500) || !this.trim(room)) return ack(false,"busy");
      c=vehicle(m);
      room.cars.set(c.id,c);
    }else if (m.op==="summon") {
      if (!ownedBy(c,who) || seats(c).length) return ack(false,"occupied");
      if (!c.hp || !position(m) || dist(st,m)>17) return ack(false,"invalid");
      c.x=m.x;c.z=m.z;c.yaw=angle(m.yaw);c.v=0;
    }else if (dist(st,c)>RANGE) return ack(false,"far");
    if (!c.hp) return ack(false,"broken");
    if (Math.abs(c.v)>SLOW) return ack(false,"moving");
    if (c.driver && this.world.blocked(c.driver,who)) return ack(false,"blocked");
    if (m.op==="ride") {
      if (c.driver===who) return ack(false,"seated");
      if (!c.passengers.includes(who)) {
        if (c.passengers.length >= (c.kind==="moto"?1:3)) return ack(false,"full");
        c.passengers.push(who);
      }
    }else {
      if (c.driver && c.driver!==who){
        if (m.op!=="take" || (m.from!=null && m.from!==c.driver)) return ack(false,"occupied");
        if (Date.now()-(c.takeAt||0)<1000) return ack(false,"busy");
        c.takeAt=Date.now();
        const old=this.world.byId.get(c.driver);
        if (old && old.st.carId===c.id && old.st.ch===room.ch) this.exit(old,c);
      }
      c.passengers=c.passengers.filter(id=>id!==who);c.driver=who;c.v=0;c.poseAt=Date.now();
    }
    st.carId=c.id;this.update(room,c);ack(true);
    if (room.evicted) { room.evicted=false;return this.persist(room); }
  }
}
