// Eight-bar original atmospheric cues. Intervals are relative to each room's drone.
const cues={
  L0:['空框',45,[24,null,31,25,null,19,null,12],'bell'],
  L1:['鏡後',38,[12,19,null,13,12,null,7,null],'haze'],
  L2:['衣櫃裡的呼吸',42,[7,null,15,null,14,6,null,7],'pulse'],
  L3:['消音帶',40,[19,20,null,12,13,null,11,null],'tape'],
  L4:['監控盲區',36,[12,12,null,18,13,null,12,6],'pulse'],
  L5:['床底的八音盒',50,[24,31,27,26,null,25,19,null],'box'],
  L6:['熄燈前',41,[7,12,15,19,18,15,13,12],'haze']
}
let bed
function updateBed(){
  if(!audio)return
  const key=['title','sync','end'].includes(scene)?null:state.level_id
  const dread=settings.dread
  if(bed?.key===key && bed.dread===dread)return
  if(bed){
    const now=audio.currentTime
    clearInterval(bed.timer)
    bed.bus.gain.cancelScheduledValues(now)
    bed.bus.gain.setTargetAtTime(0,now,.065)
    for(const node of bed.nodes)node.stop(now+.35)
    bed=null
  }
  if(!key)return
  const [,base,notes,style]=cues[key]
  const bus=audio.createGain(),nodes=new Set()
  bus.connect(ambientGain)
  bus.gain.value=0
  bus.gain.setTargetAtTime(.47,audio.currentTime,.65)
  function play(note,start,duration,level,attack,pan=0,detune=0){
    const o=audio.createOscillator(),v=audio.createGain(),p=audio.createStereoPanner()
    o.frequency.value=440*2**((base+note-69)/12)
    o.detune.value=detune
    p.pan.value=pan
    v.gain.setValueAtTime(0,start)
    v.gain.linearRampToValueAtTime(level,start+attack)
    v.gain.exponentialRampToValueAtTime(.0001,start+duration)
    o.connect(v).connect(p).connect(bus)
    nodes.add(o)
    o.onended=()=>nodes.delete(o)
    o.start(start);o.stop(start+duration)
  }
  let at=audio.currentTime+.04,i=0
  function tick(){
    if(audio.state==='suspended')return
    at=Math.max(at,audio.currentTime)
    while(at<audio.currentTime+1){
      const pitch=notes[i%8]
      const n=dread===0 && pitch!==null ? 12+[0,3,7,12][pitch%4] : pitch
      const side=i%2 ? .48 : -.48
      if(i%4===0){
        play(0,at,9,dread===0 ? .16 : .42,1,-.25)
        play(7,at,8,.2,1.4,.25,dread===0?0:style==='tape'?28:-9)
        if(dread===2)play(1,at+.6,6,.21,1.8,side,-24)
      }
      if(n!==null){
        const sharp=style==='box'||style==='bell'
        play(n,at,sharp?2.6:4,.24,sharp?.012:.55,side)
        play(n+(sharp?12:0),at+.08,2,.105,.08,-side,dread===0?0:style==='tape'?39:9)
        if(style==='bell')play(n+19,at+.42,3,.06,.015,-side)
        if(style==='box')play(n,at+.36,1.2,.065,.02,-side)
      }
      if(dread===2){
        play(12,at+.14,2,.15,.32,-side,35)
        play(-5,at+.05,.44,.36,.02,side)
        play(-5,at+.31,.27,.23,.01,side)
      }
      if(style==='pulse' && dread>0){
        play(0,at,.32,.68,.018)
        play(0,at+.26,.26,.34,.016)
      }
      at+=(style==='box' ? .84 : style==='pulse' ? 1.34 : 2)*[1.2,1,.88][dread]
      i++
    }
  }
  tick()
  bed={key,dread,bus,nodes,timer:setInterval(tick,350)}
}
