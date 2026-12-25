// NIGHT SIGNAL — original 120 BPM dance-pop score, eight beats per phrase.
const parts=['主歌','預副歌','副歌','副歌','舞蹈間奏','預副歌','副歌','尾奏']
const leads=[
  [62,0,65,69,0,67,0,65,62,0,0,60,65,0,64,60],
  [65,67,69,0,72,69,0,67,69,72,74,76,77,0,76,73],
  [81,0,77,74,0,74,77,0,79,0,76,72,0,76,74,72],
  [77,0,81,84,0,81,77,0,76,73,69,0,73,76,74,0],
  [50,0,0,62,0,53,0,62,48,0,60,0,0,57,60,0],
  [65,0,69,72,74,69,72,0,76,73,69,73,76,79,81,0],
  [81,0,77,74,0,74,77,0,79,0,76,72,0,76,74,72],
  [77,0,81,84,0,81,77,0,76,73,69,73,74,0,0,0]
]
function score(r){
  const mix=audio.createGain(), bus=audio.createDynamicsCompressor()
  mix.gain.value=.85
  bus.threshold.value=-13
  bus.ratio.value=4
  mix.connect(bus).connect(gain)
  const sources=new Set()
  r.stop=()=>{
    bus.disconnect()
    sources.forEach(s=>s.stop())
  }
  const start=r.start/1000, beat=r.step/1000
  const hiss=audio.createBuffer(1,Math.ceil(audio.sampleRate*.18),audio.sampleRate)
  const samples=hiss.getChannelData(0)
  for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1
  function voice(at,hz,length,level,type='sine',sweep=0){
    if(!level)return
    const t=start+beat*at, v=audio.createGain()
    let o
    if(type==='noise'){
      o=audio.createBufferSource()
      o.buffer=hiss
      const filter=audio.createBiquadFilter()
      filter.type='highpass';filter.frequency.value=hz
      o.connect(filter).connect(v)
    }else{
      o=audio.createOscillator()
      o.type=type
      o.frequency.setValueAtTime(hz,t)
      if(sweep)o.frequency.exponentialRampToValueAtTime(sweep,t+.09)
      o.connect(v)
    }
    v.gain.setValueAtTime(0,t)
    v.gain.linearRampToValueAtTime(level,t+.005)
    v.gain.exponentialRampToValueAtTime(.0001,t+length)
    v.connect(mix)
    sources.add(o)
    o.onended=()=>sources.delete(o)
    o.start(t);o.stop(t+length)
  }
  const hz=n=>440*2**((n-69)/12)
  for(let j=-3;j<0;j++)voice(j,165,.25,1.2,'sine',49)
  function schedule(i){
    const section=r.total===8?2:Math.floor(i/8)
    const root=[38,36,34,33,38,36,34,33,38,36,34,33,38,36,33,38][Math.floor(i/4)]
    const hook=[2,3,6,7].includes(section)
    if(settings.dread===2 && i%4===0)voice(i,hz(root+1),1.55,.19)
    voice(i,175,.35,1.25,'sine',44)
    if(i%4===2)voice(i+.75,153,.2,.84,'sine',51)
    if(i%2){
      voice(i,190,.14,.35,'triangle',126)
      voice(i,1200,.17,.43,'noise')
      voice(i+.04,1800,.11,.29,'noise')
    }
    voice(i+.5,6400,.09,.23,'noise')
    if(hook||section===4)voice(i+.75,7400,.04,.13,'noise')
    voice(i+.1,hz(root),.43,.72,'triangle')
    if(i%2===0)voice(i+.68,hz(root+12),.19,.35,'triangle')
    if(section!==4 && (hook||i%2===0)){
      for(const interval of [0,root===38?3:4,7,14]){
        voice(i+.12,hz(root+12+interval),hook?.39:.96,.12,'triangle')
        if(hook)voice(i+.49,hz(root+12+interval)*1.004,.18,.037,'sawtooth')
      }
    }
    for(let j=0;j<2;j++){
      const n=leads[section][i%8*2+j]
      if(!n)continue
      const at=i+j/2
      voice(at,hz(n),.43,.39,'triangle')
      voice(at,hz(n)*1.007,.28,settings.dread===0 ? 0 : hook ? .09 : .035,'sawtooth')
      voice(at+.75,hz(n),.23,.08)
    }
  }
  // Queue ahead without allocating the entire performance at once.
  let next=0
  r.queue=()=>{while(next<r.total && start+next*beat<audio.currentTime+2)schedule(next++)}
  r.queue()
}

// Hip offset, dip, elbows, wrists and ankles. Feet stay planted on holds.
const poses=[
  [0,0,-25,6,-18,25,25,6,18,25,-14,14],
  [-10,5,-37,-9,-54,-21,25,2,4,-7,-30,14],
  [-5,0,-30,-30,-14,-50,19,6,-2,9,-30,3],
  [10,5,-25,2,-4,-7,37,-9,54,-21,-14,30],
  [4,0,-18,7,2,10,30,-30,14,-50,-3,30],
  [0,9,-22,-2,7,-19,22,-2,-7,-19,-26,26],
  [-7,2,-35,-12,-54,-15,31,-15,49,-26,-26,15],
  [7,5,-19,8,0,-8,26,-34,9,-47,-13,23],
  [0,0,-21,-36,-4,-55,21,-36,4,-55,-8,8]
]
const bridge=[
  poses[8],[-9,6,-31,-18,-44,1,24,-21,4,-32,-30,11],
  [0,2,-26,-32,-10,-51,26,-32,10,-51,-21,21],
  [9,6,-24,-21,-4,-32,31,-18,44,1,-11,30],
  [0,8,-30,-12,-11,2,30,-12,11,2,-23,23],
  [-7,4,-29,-29,-47,-39,19,3,7,5,-27,13],
  [7,4,-19,3,-7,5,29,-29,47,-39,-13,27],
  [0,8,-24,-15,5,-26,24,-15,-5,-26,-22,22],
  poses[0]
]
function dance(r,t){
  const ctx=r.canvas.getContext('2d')
  const progress=Math.max(0,Math.min(r.dots.length,t/r.step+1))
  const phrase=Math.min(r.dots.length/8-1,Math.floor(progress/8))
  const moves=phrase%2?bridge:poses
  const phase=progress-phrase*8
  const n=Math.min(7,Math.floor(phase)), f=phase-n
  const u=settings.calm?Math.round(f):f*f*(3-2*f)
  const [x,d,...q]=moves[n].map((v,i)=>v+(moves[n+1][i]-v)*u)
  ctx.setTransform(3,0,0,3,210,285)
  ctx.clearRect(-70,-95,140,190)
  const live=Boolean(r.echo)||r.canvas.classList.contains('echo')
  const missed=r.dots[Math.max(0,Math.round(progress)-1)].dataset.missed
  const rim=missed||live?'#ff8792':'#bee5ea'
  const ink='#060a11'
  function gradient(width,colors){
    const g=ctx.createLinearGradient(-width,0,width,0)
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v))
    return g
  }
  function shape(color,data,edge=null){
    const path=new Path2D(data)
    ctx.fillStyle=color;ctx.fill(path)
    if(edge){ctx.strokeStyle=edge;ctx.lineWidth=.42;ctx.stroke(path)}
  }
  // Tapered segments share their joint centres through each pose.
  function limb(a,b,c,e,w,v,cloth=false){
    const l=Math.hypot(c-a,e-b)
    ctx.save()
    ctx.translate(a,b)
    ctx.rotate(Math.atan2(e-b,c-a)-Math.PI/2)
    const fill=gradient(w,cloth?[rim,'#26323d',ink,'#161821']:[rim,'#9a959a','#625761','#302e39'])
    shape(fill,`M${-w} 0Q0 ${-w*1.65} ${w} 0L${v} ${l}Q0 ${l+v*1.5} ${-v} ${l}Z`)
    ctx.restore()
  }
  const hip=8+d
  for(const s of [-1,1]){
    const foot=q[s<0?8:9], knee=(foot+x)/2+s*(3+d*.32)
    limb(x+s*6,hip,knee,43+d/2,6.6,3.7)
    limb(knee,43+d/2,foot,74,3.65,2.6)
    limb(knee,47+d/2,foot,74,4.4,3,true)
    ctx.save()
    ctx.translate(foot,74);ctx.scale(s,1)
    shape(ink,'M-3 -4L3 -4Q4 0 10 1L10 4H-3Z','#56626a')
    ctx.restore()
  }
  ctx.translate(x,d)
  const fabric=gradient(16,live?['#cf5565','#6d172d','#240d1a','#701b32','#e28487']:[rim,'#435564','#192433','#374650',rim])
  shape(fabric,'M-12 -19Q0 -24 12 -19L10 -10L7 1Q13 5 18 21Q0 25 -18 21Q-13 5 -7 1L-10 -10Z',rim)
  for(let i=-3;i<=3;i++)shape('#0004',`M${i*2} 3L${i*5} 21l3 0Z`)
  shape(ink,'M-8 -1Q0 1 8 -1L9 3Q0 5 -9 3Z')
  shape(rim,'M-1 0H1V3H-1Z')
  for(const j of [0,4]){
    const s=j?1:-1
    const [ex,ey,wx,wy]=q.slice(j,j+4)
    limb(10*s,-16,ex,ey,4.6,3,true)
    limb(ex,ey,wx,wy,3,1.75)
    ctx.save()
    ctx.translate(wx,wy);ctx.rotate(Math.atan2(wy-ey,wx-ex)-Math.PI/2)
    shape('#a6a0a3','M-1.7 -1Q-3 4 -1 7L1 8L2 3L3 4L1.7 -1Z')
    shape(rim,'M-2 -2H2V0H-2Z')
    ctx.restore()
  }
  ctx.rotate(x*.012)
  const hair=gradient(11,['#516775','#0c1420',ink,'#141829','#455366'])
  shape(hair,'M-12 0C-6 -13 -16 -37 -4 -40C11 -45 9 -30 10 -19Q11 -8 16 -3L10 -6L11 -1L4 -5L3 1L-3 -3L-8 2L-7 -6Z','#63737c')
  for(let i=-3;i<=3;i++){
    shape('#92bcc124',`M${2*i} -37Q${3*i} -22 ${4*i-x*.4} -2Q${3*i+1} -22 ${2*i} -37`)
  }
  r.label.textContent=t< -500?'預備　'+Math.ceil(-t/r.step):
    (phrase%2?['左擺','高舉','右擺','收腰','斜伸','換邊','抱肩','收勢']:['左踏','提腕','右踏','提腕','交叉','展臂','側傾','定格'])[Math.max(0,Math.round(phase)-1)]
}
