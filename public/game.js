const main = document.querySelector('main')
const room = document.querySelector('#room')
const sound = document.querySelector('#sound')
const spots = [
  ['置物櫃', 8, 35], ['茶水間', 17, 61], ['鏡牆', 59, 43],
  ['C 位', 50, 83], ['音箱', 80, 46], ['逃生門', 93, 58]
]
const notes = {
  tape_je:'膠帶底下的名字是 J.E.。第五層寫著「站位 5」。',
  cup_5:'第五只杯子是溫的。杯底刻著「站位 2」。',
  photo_1:'拍立得背面寫著「救救我」。四個人拉住她的衣角。站位 4。',
  mirror:'鏡子上的手印旁寫著「別站中間」，左箭頭旁刻著「1」。',
  radio:'錄音帶播放順序：杯子 → 拍立得 → 膠帶。',
  battery:'電池滾落地面，收音機卻還在播。她說：「念我的名字。」'
}
let state, scene, audio, gain, musicGain, ambientGain, enabled = true, round, lastSpot, back, gaze
function initAudio(){
  if (!audio) {
    audio = new AudioContext()
    gain = audio.createGain()
    gain.connect(audio.destination)
    musicGain=audio.createGain()
    musicGain.connect(audio.destination)
    ambientGain=audio.createGain()
    ambientGain.connect(audio.destination)
    const noise = audio.createBuffer(1,audio.sampleRate*2,audio.sampleRate)
    const data = noise.getChannelData(0)
    for(let j=0;j<data.length;j++) data[j]=Math.random()*2-1
    const src=audio.createBufferSource(), filter=audio.createBiquadFilter()
    filter.frequency.value=310
    src.buffer=noise
    src.loop=true
    src.connect(filter).connect(gain)
    src.start()
  }
  audio.resume()
  applySettings()
}
function tone(hz=430,duration=.12,delay=0){
  const t=audio.currentTime+delay, osc=audio.createOscillator(), vol=audio.createGain()
  osc.frequency.value=hz
  vol.gain.setValueAtTime(.58,t)
  vol.gain.exponentialRampToValueAtTime(.001,t+duration)
  osc.connect(vol).connect(gain)
  osc.start(t)
  osc.stop(t+duration)
}
function soundIcon(){
  sound.innerHTML='<svg viewBox="0 0 24 24"><path d="M2 10v4 M7 6v12 M12 2v20 M17 7v10 M22 10v4"/></svg>'+(enabled?'聲音開':'已靜音')
}
sound.onclick=()=>{enabled=!enabled;initAudio();soundIcon();tone()}
soundIcon()
const glyphs={
  '置物櫃':'M5 21V3H19V21ZM9 7H15M9 10H15M9 14V17',
  '茶水間':'M4 8H17V14Q17 19 11 19H10Q4 19 4 14ZM17 10H20Q23 15 17 15M8 3V5M13 2V5M3 21H19',
  '鏡牆':'M5 21V3H19V21ZM8 13L14 7M11 16L16 11',
  'C 位':'M4 8V4H8M16 4H20V8M20 16V20H16M8 20H4V16M8 8L16 16M8 16L16 8',
  '音箱':'M5 3H19V21H5ZM10 7A2 2 0 1 0 14 7A2 2 0 1 0 10 7M8.5 15A3.5 3.5 0 1 0 15.5 15A3.5 3.5 0 1 0 8.5 15',
  '逃生門':'M11 3H4V21H11M9 12H22M17 7L22 12L17 17',
  '線索紀錄':'M6 3H19V21H6ZM4 7H8M4 12H8M4 17H8M11 8H16M11 12H15',
  '查看場景':'M2 12Q12 -2 22 12Q12 26 2 12ZM9 12A3 3 0 1 0 15 12A3 3 0 1 0 9 12',
  '切換紅光':'M10 12L4 20L7 22L13 14M8 8A6 6 0 1 0 20 8A6 6 0 1 0 8 8M12 7L14 5'
}
glyphs['切換白光']=glyphs['切換紅光']
function icon(name){
  return '<svg aria-hidden="true" class="glyph" viewBox="0 0 24 24"><path d="'+glyphs[name]+'"/></svg>'
}
function button(label,fn,cls=''){
  const el=document.createElement('button')
  el.className=cls
  el.textContent=label
  if(glyphs[label])el.insertAdjacentHTML('afterbegin',icon(label))
  el.onclick=fn
  return el
}
function view(name,html=''){
  if(scene==='sync')round.stop()
  clearInterval(gaze)
  held.clear()
  main.onpointerdown=null
  main.className=""
  document.body.dataset.view=name
  scene=name
  updateBed()
  main.innerHTML=html
  document.body.className=name==='title'?'':'play'+(state.lightstick_mode==='RED'?' red':'')
  room.style.transform=''
  room.style.setProperty('--light',name==='title'?1:1+state.assimilation/110)
}
function title(){
  view('title',`<section class="hero"><small class="tag">LUMI–5　 /　 ZERO HOUR</small>
    <h1>ENCORE</h1><div class="clock">00:00 <span>安可・零時</span></div>
    <p>越完美的舞台，越致命的錯拍。</p>
    <button class="primary">開始遊戲 <b>→</b></button></section>
    <footer>內容警告　心理驚悚、霸凌與輕生議題<button id="classic">單關模式</button></footer>`)
  main.querySelector('button').onclick=()=>start(true)
  main.querySelector('#classic').onclick=()=>start(false)
}
function start(campaign){
  initAudio()
  tone(98,2)
  state={walk:{x:43,y:92,reflection:43,near:-1,seen:new Set()},level_id:'L1',started:performance.now(),attempts:0, assimilation:0, lightstick_mode:'WHITE', beat_bpm:120,
    beat_window_ms:180, radio_state:'HIDDEN',evidence_flags:new Set(),
    photo_viewing:null,ending:null,synced:false}
  lastSpot=null
  state.campaign=campaign
  if(campaign)return lobby()
  intro()
}
function intro(){
  state.level_id='L1'
  panel('intro','總監的留言','「今晚妳替智恩補練。對著鏡子跟完這段舞，然後從逃生門出來。別翻她的東西。」\n\nWASD、方向鍵或點地板移動，靠近後按 E 調查。也可直接點菱形。用紅光找出隱藏的站位數字。鏡子會讓妳逐漸變成她，蒐證能幫妳記住自己。',[['進入練習室',explore]])
}
function panel(name,title,text,actions,extra=''){
  view(name,`<section class="panel"><small>B1　/　地下練習室</small><h2>${title}</h2>${extra}<p>${text}</p><div class="actions"></div></section>`)
  actions.forEach(([label,fn],i)=>main.querySelector('.actions').append(button(label,fn,i?'':'primary')))
  hud()
}
function hud(){
  let el=main.querySelector('.hud')
  if(!el){el=document.createElement('div');el.className='hud';main.append(el)}
  el.classList.toggle('danger',state.assimilation>=75)
  el.innerHTML=`同化值　${state.assimilation}%<progress value="${state.assimilation}" max="100"></progress>線索　${state.evidence_flags.size} / 6　 ·　${state.synced?'補練完成':'尚未補練'}`
}
function change(n){
  state.assimilation=Math.max(0,Math.min(100,state.assimilation+n))
  room.style.setProperty('--light',1+state.assimilation/110)
  hud()
}
function collect(id){
  if(!state.evidence_flags.has(id)){
    state.evidence_flags.add(id)
    change(-10)
    tone(850,.32)
  }
  return notes[id]
}
const red=()=>state.lightstick_mode==='RED'
const lamp=()=>[red()?'切換白光':'切換紅光',()=>{
  state.lightstick_mode=red()?'WHITE':'RED'
  tone(1100,.06)
  room.animate([{opacity:.1},{opacity:1}],260)
  if(scene==='map') explore()
  else inspect(lastSpot,true)
}]
function explore(){
  state.walk.near=-1
  state.walk.target=null
  view('map','<footer></footer>')
  hud()
  spots.forEach(([name,x,y],i)=>{
    const key=['photo_1','cup_5','mirror','tape_je','battery',null][i]
    const el=button(name,()=>inspect(i),'spot'+(state.evidence_flags.has(key)?' done':''))
    el.style.left=x+'%'
    el.style.setProperty('--y',y+'%')
    el.style.top=y+'%'
    if(i===4 && state.radio_state==='ANOMALY_BATTERY_OUT')el.classList.add('signal')
    main.append(el)
  })
  walkRoom()
  const foot=main.querySelector('footer')
  foot.append(button(...lamp()),button('線索紀錄',journal))

  if(red())main.insertAdjacentHTML('beforeend','<div class="print"><svg width="42" height="54" viewBox="0 0 42 54" fill="currentColor"><path d="M11 45Q6 35 1 23Q2 19 11 29L6 9Q7 4 10 8L16 23 13 3Q15 -2 18 3L21 22 22 4Q25 0 26 5L26 23 32 10Q36 7 36 13L32 33Q30 46 27 49Z"/></svg>別站中間</div>')
}
function journal(){
  const memories=[...state.walk.seen].map(i=>['耳返多出一步。','鏡上寫著美羅。','那晚我在門外。','我們戴著同一副耳返。'][i])
  panel('journal','練習筆記',([...state.evidence_flags].map(k=>'◇ '+notes[k]).join('\n')||'沒有線索。先去音箱後面看看。')+(memories.length?'\n\n00:00　私人備忘\n'+memories.join('\n'):''),[['返回',explore]])
}
function inspect(i,switching=false){
  if(!switching){
    ;[state.walk.x,state.walk.y]=approaches[i]
    tone(82,.5)
    if(state.radio_state==='DISCOVERED' && i!==4) back=true
    if(i===4 && back)state.radio_state='ANOMALY_BATTERY_OUT'
    if(state.radio_state==='HIDDEN' && i===4){state.radio_state='DISCOVERED';back=false}
  }
  lastSpot=i
  let [title,x,y]=spots[i], text='', extra='', actions=[lamp(),['離開',explore]]
  switch(i){
    case 0:
      state.photo_viewing='photo_1'
      title='慶功拍立得'
      extra='<figure><img src="photo.webp" alt="五位團員的慶功合影"><span>LUMI-5　♡　D-01</span><em>她們說，<br>少了我，隊形會更好看。<br><br>— J.E.</em></figure>'
      text=red()?collect('photo_1'):'智恩站在正中間。四隻手都藏到哪裡去了？試著用紅光照。'
      actions.push(['翻面',()=>{
        const fig=main.querySelector('figure')
        const btn=main.querySelector('.actions').lastChild
        fig.classList.toggle('reverse')
        btn.textContent=fig.classList.contains('reverse')?'看正面':'翻面'
        tone(170,.3)
      }])
      actions[1]=['放下照片',()=>{
        state.photo_viewing=null
        explore()
        room.animate([{transform:'scale(2.4)',transformOrigin:'61% 52%'},{transform:'scale(1)'}],1000)
        tone(54,1.6)
      }]
      break
    case 1:
      title='第五只杯子'
      text=collect('cup_5')+'\n另外四只都貼了姓名。這只只剩下撕不乾淨的膠。'
      break
    case 2:
      text=red()?collect('mirror'):'妳停下來了。鏡子裡的她還在數拍。\n盯著她越久，同化值越高。'
      actions.unshift(['對鏡補練',formation])
      break
    case 3:
      title='五層殘膠'
      text=collect('tape_je')+'\n每一層，都有一雙不同尺寸的鞋印。'
      break
    case 4:
      title='音箱後的舊收音機'
      text=collect('radio')
      if(back){
        text+='\n'+collect('battery')
        extra='<i></i> ON　　▱　−　+'
        tone(61,1.5)
      }else text+='\n指示燈熄了。等一下再回來看看。'
      break
    case 5: return door()
  }
  panel('inspect',title,text,actions,extra)
  room.style.transformOrigin=x+'% '+y+'%'
  room.style.transform='scale(1.6)'
  if(i===2) gaze=setInterval(()=>{
    if(document.hidden||prefs.open)return
    change(2)
    if(state.assimilation>=100)end('BAD')
  },1000)
}
function formation(){
  const knows=state.evidence_flags.has('mirror')
  panel('formation','找出空位',
    '總監：「站到正中央。跟著她，動作要一模一樣。」\n'+
    (knows?'鏡中刻痕　← 1　／　鏡中的左右與地面相反。':'鏡面有一道看不清的刻痕。紅光或許能照出來。'),
    [['回去調查',explore]],'<div class="formation" aria-label="地面站位"></div>')
  const floor=main.querySelector('.formation')
  for(let n=1;n<=5;n++){
    floor.append(button(n===3?'C':String(n),()=>{
      if(n!==3 && n!==4){
        tone(72,.7)
        floor.children[n-1].disabled=true
        main.querySelector('p').textContent='鞋尖撞上了另一雙鞋。這個位置已經有人了。'+(knows?'\n鏡中刻痕　← 1　／　記得反轉左右。':'')
        return
      }
      state.position=n
      practice()
    }))
  }
}
function practice(){
  const safe=state.position===4
  state.cost=safe?3:10
  panel('ready',safe?'她身旁的空位':'正中央的替身',
    (safe?'她往旁邊讓了一步。':'妳的臉與她重疊了。')+
    '全中時同化增加 '+state.cost*8+'%。達到 100% 就回不去了。\n紅線到達中央時按空白鍵或點擊拍點。'+
    (state.campaign?'32 拍，至少命中 24 拍。':'八拍，至少命中六拍。'),
    [[state.campaign?'開始 32 拍':'開始八拍',begin],['換站位',formation],['離開',explore]])
}
function footsteps(){
  tone(89,.65)
  tone(152,.2,.21)
  const shadow=main.querySelector('.shadow')
  shadow.style.setProperty('--reach',String(.38+.62*round.errors/round.limit))
  shadow.classList.add('near')
}
function begin(){
  state.attempts++
  view('sync','<div class="choreo"><canvas width="420" height="570"></canvas><b></b></div><div class="shadow" aria-hidden="true"></div><section class="panel"><small>120 BPM　 /　±180 ms</small><div class="beats"></div><h2></h2><div id="track"></div><button id="tap" class="primary">拍點　 SPACE</button></section>')
  hud()
  const step=60000/state.beat_bpm
  const total=state.level_id==='L6'?64:state.campaign?32:8
  round={total,limit:total/4,start:audio.currentTime*1000+1800,step,hits:0,errors:0,judged:new Set(),dots:[]}
  for(let j=0;j<total;j++){
    main.querySelector('.beats').append(document.createElement('span'))
    const dot=document.createElement('b')
    dot.style.left='110%'
    main.querySelector('#track').append(dot)
    round.dots.push(dot)
  }
  main.querySelector('#tap').onpointerdown=tap
  main.querySelector('#tap').onclick=e=>{if(e.detail===0)tap()}
  round.canvas=main.querySelector('canvas')
  round.label=main.querySelector('.choreo b')
  if(state.level_id==='L6'){
    main.className='L6 live'
    const echo=round.canvas.cloneNode()
    echo.className='echo'
    round.canvas.before(echo)
    round.echo={canvas:echo,label:document.createElement('b'),dots:round.dots,step}
    main.querySelector('small').textContent='● LIVE　00:00　／　120 BPM'
  }
  score(round)
  feedback('準備')
  frame(round)
}
function feedback(msg){
  main.querySelector('h2').textContent=msg+'　'+round.hits+'/'+round.total+'　失誤 '+round.errors+'/'+round.limit
  room.style.transformOrigin='61% 50%'
  room.style.transform='scale('+(1.1+round.errors/round.limit*1.4)+')'
}
function tap(){
  if(scene!=='sync')return
  const r=round,t=audio.currentTime*1000-r.start
  const j=Math.round(t/r.step)
  if(t < -state.beat_window_ms || j>=r.total || r.judged.has(j))return
  const offset=t-j*r.step
  if(Math.abs(offset)<=state.beat_window_ms){
    r.judged.add(j)
    r.hits++
    const perHit=state.cost*8/r.total
    change(Math.round(r.hits*perHit)-Math.round((r.hits-1)*perHit))
    feedback(Math.abs(offset)<60?'同步':offset<0?'稍早':'稍晚')
  }else{
    miss(r,j,offset<0?'太早':'太晚')
  }
}
function miss(r,j,msg){
  r.judged.add(j)
  r.dots[j].dataset.missed=1
  r.errors++
  footsteps()
  feedback(msg)
}
document.addEventListener('keydown',e=>{
  if(prefs.open)return
  if(e.code==='Space' && scene==='sync'){
    e.preventDefault()
    if(!e.repeat)tap()
  }
})
document.addEventListener('visibilitychange',()=>{
  if(!document.hidden||prefs.open)return
  if(scene==='sync' && state.level_id==='L6')return encoreRetry('直播訊號中斷')
  if(scene==='sync')panel('break','耳返斷線','補練已中斷。已累積的同化值會保留。',[['重新補練',practice],['離開',explore]])
})
function frame(r){
  if(scene!=='sync'||round!==r)return
  if(prefs.open){requestAnimationFrame(()=>frame(r));return}
  const t=audio.currentTime*1000-r.start
  r.queue()
  if(r.echo)dance(r.echo,t+250)
  const seconds=Math.max(0,Math.ceil((r.total*r.step-Math.max(t,0))/1000))
  const section=r.total===8?2:Math.min(r.total/8-1,Math.floor(Math.max(t,0)/(8*r.step)))
  const status=(r.echo?'● LIVE':'NIGHT SIGNAL')+' ／ '+parts[section]+' ／ '+seconds+'s'
  if(status!==r.status){
    main.querySelector('small').textContent=status
    r.status=status
  }
  dance(r,t)
  r.dots.forEach((dot,j)=>{
    const delta=j*r.step-t
    if(dot.hidden||delta>1500)return
    dot.style.left=(50+delta*.04)+'%'
    if(delta<100 && !dot.dataset.played){
      tone(j%4?690:940,.045,Math.max(0,delta/1000))
      dot.dataset.played=1
    }
    if(delta < -state.beat_window_ms && !r.judged.has(j)){
      miss(r,j,'漏拍')
    }
    if(!dot.hidden && r.judged.has(j)){
      dot.hidden=true
      main.querySelector('.beats').children[j].className=dot.dataset.missed?'missed':'hit'
    }
  })
  if(state.assimilation>=100)return end('BAD')
  if(r.errors>r.limit){
    if(state.level_id==='L6')return encoreRetry('直播失拍')
    tone(48,2)
    return panel('fail','她回頭了','耳返傳來妳自己的聲音：「再來一次。」',[['重新補練',practice],['離開',explore]])
  }
  if(r.judged.size===r.total && t>=(r.total-1)*r.step+220){
    if(state.level_id==='L6')return consoleRoom()
    state.synced=true
    state.best=Math.max(state.best||0,r.hits)
    return panel('pass','補練完成','門鎖亮了。收音機裡的順序，應該就是三位數的密碼。',[['返回練習室',explore]])
  }
  requestAnimationFrame(()=>frame(r))
}
function door(){
  if(!state.synced)return panel('locked','門禁鎖定','「替補練習生請先到鏡牆完成補練。」',[['離開',explore]])
  const missing=Object.keys(notes).filter(k=>!state.evidence_flags.has(k)).length
  const warning=state.campaign && missing?'\n開門後無法折返。還有 '+missing+' 條線索，先離開門鎖即可繼續調查。':''
  panel('door','站位密碼','依錄音帶順序輸入三個站位數字。'+warning,[['清除',door],['線索紀錄',journal],['離開',explore]],'<h2 id="code">— — —</h2><div class="digits"></div>')
  let code=''
  for(let n=1;n<=5;n++)main.querySelector('.digits').append(button(n,()=>{
    if(code.length===3)code=''
    code+=n
    tone(220+n*50)
    main.querySelector('#code').textContent=code.padEnd(3,'—').split('').join(' ')
    if(code==='245' && state.campaign)return enterLocker()
    if(code==='245')end(state.evidence_flags.size===6?'TRUE':'NORMAL')
    else if(code.length===3)main.querySelector('p').textContent='順序錯誤。再試一次。'
  }))
}
function end(kind){
  state.ending=kind
  const [title,story]=state.finale || {
    TRUE:['把名字還給她','「智恩。」妳對著收音機說。\n走廊的燈逐盞亮起。「那晚我聽見了。」妳按下錄音鍵，這次沒有刪掉。\n鏡子裡沒有人跟出來。'],
    NORMAL:['沉默的出道','門開了。手機推播亮起：「Ji-eun 康復回歸。」\n照片裡的人是妳。蒐齊六條線索，也許還能改變這一夜。'],
    BAD:['第五個空位','同化完成。總監笑著說：「智恩，歡迎回來。」\n妳想糾正他，卻忘了自己的名字。']
  }[kind]
  tone(kind==='BAD'?46:240,3)
  const elapsed=Math.floor((performance.now()-state.started)/1000)
  const duration=Math.floor(elapsed/60)+' 分 '+elapsed%60+' 秒'
  const text=story+(state.finale?'\n終演 '+round.hits+'/64　／　'+evidenceSummary():'')+'\n\n'+duration+'　 ·　補練 '+state.attempts+' 次　 ·　最佳 '+(state.best||0)+'/'+(state.campaign?32:8)
  panel('end',title,text,[['回到主畫面',titleScreen],...(state.level_id==='L1' && kind!=='BAD'?[['前往更衣室',enterLocker]]:[])],'<small>'+state.level_id+'　 /　 '+kind+' END</small>')
}
function titleScreen(){gain.gain.value=musicGain.gain.value=ambientGain.gain.value=0;title()}

// Floor coordinates are percentages of the original room photograph.
const approaches=[[9,81],[19,76],[58,73],[50,87],[78,76],[92,80]]
const held=new Set()
const directions={KeyW:[0,-1],KeyS:[0,1],KeyA:[-1,0],KeyD:[1,0],
  ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}
window.addEventListener('blur',()=>held.clear())
document.addEventListener('keyup',e=>held.delete(e.code))
document.addEventListener('keydown',e=>{
  if(prefs.open)return
  if(scene!=='map'||e.altKey||e.metaKey||e.ctrlKey)return
  if(directions[e.code]){
    e.preventDefault()
    held.add(e.code)
    state.walk.target=null
  }else if(e.code==='KeyE'&&!e.repeat && state.walk.near>=0)inspect(state.walk.near)
})
function stepSound(x,echo=false){
  const t=audio.currentTime, osc=audio.createOscillator(), env=audio.createGain()
  const pan=audio.createStereoPanner()
  pan.pan.value=(x-50)/50
  osc.frequency.setValueAtTime(echo?210:145,t)
  osc.frequency.exponentialRampToValueAtTime(48,t+.13)
  env.gain.setValueAtTime(echo?.18:.34,t)
  env.gain.exponentialRampToValueAtTime(.001,t+.24)
  osc.connect(env).connect(pan).connect(gain)
  osc.start()
  osc.stop(t+.25)
}
function walkRoom(){
  const p=state.walk
  main.insertAdjacentHTML('afterbegin',`<div class="stage" aria-hidden="true">
    <div class="beam"></div><div class="footring"></div>
    <svg class="double" viewBox="0 0 48 120" fill="#020609">
      <defs><linearGradient id="silk">
        <stop stop-color="#809599"/><stop offset=".25" stop-color="#263940"/>
        <stop offset=".75" stop-color="#0b161c"/><stop offset="1" stop-color="#587780"/>
      </linearGradient></defs>
      <ellipse cx="24" cy="116" rx="17" ry="2" opacity=".46"/>
      <path class="leg" d="M15 61L18 90Q15 94 19 110L14 115H22L24 62Z"/>
      <path class="leg other" d="M24 62L27 91Q25 96 28 115H36L32 110L34 61Z"/>
      <path fill="#17252c" d="M13 24L9 49L6 65L9 69L16 42M35 24L40 46L42 67L39 69L32 41"/>
      <path fill="url(#silk)" d="M12 24Q24 16 36 24L33 46Q37 56 38 74Q25 77 10 74Q12 57 15 46Z"/>
      <path d="M11 49Q16 28 15 13C15-1 33-1 33 13Q34 39 38 47L31 38L30 51L24 43L20 49L17 38Z"/>
    </svg></div><div class="whisper" role="status"></div>`)
  const stage=main.querySelector('.stage'), ghost=stage.querySelector('.double')
  const caption=main.querySelector('.whisper'), markers=[...main.querySelectorAll('.spot')]
  
  main.onpointerdown=e=>{
    if(scene!=='map'||e.target!==main)return
    const r=stage.getBoundingClientRect()
    const y=(e.clientY-r.top)*100/r.height
    if(y>=69)p.target=[e.clientX*100/r.width,y]
  }
  let last=performance.now(),distance=0,until=0,stride=0
  function update(now){
    if(!stage.isConnected)return
    if(prefs.open){last=now;requestAnimationFrame(update);return}
    const dt=Math.min(.05,(now-last)/1000)
    last=now
    let dx=0,dy=0
    for(const key of held){dx+=directions[key][0];dy+=directions[key][1]}
    if(p.target){
      dx=(p.target[0]-p.x)/30
      dy=(p.target[1]-p.y)/15
      if(Math.hypot(dx,dy)<=dt){dx=dy=0;p.target=null}
    }
    const speed=dt/(Math.hypot(dx,dy)||1)
    const x=Math.max(6,Math.min(94,p.x+dx*30*speed))
    const y=Math.max(72+Math.max(0,Math.abs(x-50)-27)*.46,Math.min(94,p.y+dy*15*speed))
    const moved=Math.hypot(x-p.x,(y-p.y)*2)
    if(!moved)p.target=null
    distance+=moved
    stride+=moved*.34
    const sway=settings.calm?0:Math.sin(stride)
    ghost.style.setProperty('--sway',sway*2+'deg')
    ghost.style.setProperty('--swing',sway*7+'deg')
    p.x=x;p.y=y
    if(distance>9){distance=0;stepSound(x)}
    const near=approaches.findIndex(([a,b])=>Math.hypot(x-a,1.4*(y-b))<10)
    if(near!==p.near){
      p.near=near
      markers.forEach((el,i)=>el.classList.toggle('close',near===i))
    }
    const event=state.synced?3:state.evidence_flags.has('battery')?2:red()?1:0
    if((moved || event) && !p.seen.has(event)){
      p.seen.add(event)
      until=now+4000
      caption.textContent=[
        '我停了。耳返裡又多走了一步。',
        '智恩用手指在霧裡寫了兩個字。我的名字。',
        '「美羅，那天妳也在門外。妳聽見我敲了幾下？」',
        state.position===4?'她讓出半步。我終於看見她也戴著我的耳返。':'總監在耳返裡叫了聲智恩。我答了「在」。'
      ][event]
      stepSound(100-x,true)
    }
    const wrong=now<until
    if(!wrong && caption.textContent)caption.textContent=''
    const target=wrong?100-x:x
    p.reflection+=(target-p.reflection)*(settings.calm?1:Math.min(1,dt*(red()?1.6:4)))
    stage.style.setProperty('--x',x+'%')
    stage.style.setProperty('--depth',(y-72)/22)
    stage.style.setProperty('--y',y+'%')
    ghost.style.left=(20+p.reflection*.52)+'%'
    ghost.style.opacity=wrong||red()?'.84':String(.25+state.assimilation*.005)
    ghost.style.height=(23-(y-72)*.36+(wrong?4:0))+'%'
    requestAnimationFrame(update)
  }
  update(last)
}

const prefs=document.querySelector('#preferences')
const defaults={dread:1,haunt:1,music:100,ambient:65,effects:100,brightness:100,scan:true,calm:matchMedia('(prefers-reduced-motion: reduce)').matches}
const settings={...defaults}
try{
  const cached=JSON.parse(localStorage.getItem('encore-settings'))
  for(const k in defaults)if(typeof cached?.[k]===typeof defaults[k])settings[k]=cached[k]
}catch{}
const homeButton=prefs.querySelector('#home')
const resumeButton=prefs.querySelector('#resume')
const prefNote=prefs.querySelector('#pref-note')
function applySettings(){
  for(const k in defaults){
    const input=prefs.querySelector('#'+k)
    if(input.tagName==='SELECT'){
      if(![0,1,2].includes(settings[k]))settings[k]=1
      input.value=settings[k]
    }
    else if(input.type==='checkbox')input.checked=settings[k]
    else{
      input.value=settings[k]
      settings[k]=Number(input.value)
      input.parentNode.querySelector('output').textContent=input.value+'%'
    }
  }
  document.documentElement.dataset.haunt=settings.haunt
  document.documentElement.classList.toggle('calm',settings.calm)
  document.documentElement.classList.toggle('no-scan',!settings.scan)
  document.documentElement.style.setProperty('--exposure',settings.brightness/100)
  if(audio){
    gain.gain.value=enabled ? .0019*settings.effects : 0
    musicGain.gain.value=enabled ? .0019*settings.music : 0
    ambientGain.gain.value=enabled ? .0019*settings.ambient : 0
  }
}
function saveSettings(){
  applySettings()
  if(bed && bed.dread!==settings.dread)updateBed()
  try{localStorage.setItem('encore-settings',JSON.stringify(settings))}catch{}
}
prefs.oninput=e=>{
  const input=e.target
  settings[input.id]=input.type==='checkbox'?input.checked:Number(input.value)
  if(['effects','music','ambient'].includes(input.id)){enabled=true;soundIcon();if(homeButton.textContent==='回到主畫面')prefNote.textContent=''}
  saveSettings()
}
prefs.querySelector('#reset-pref').onclick=()=>{
  Object.assign(settings,defaults)
  enabled=true
  soundIcon()
  saveSettings()
}
function openSettings(){
  held.clear()
  homeButton.hidden=scene==='title'
  homeButton.textContent='回到主畫面'
  resumeButton.textContent=scene==='title'?'完成':'繼續遊戲'
  prefNote.textContent=enabled?'':'目前已靜音。調整音量可開啟聲音。'
  prefs.querySelector('small').textContent='ENCORE　／　'+(scene==='sync'?'Night Signal':bed?cues[bed.key][0]:'v0.7')
  prefs.showModal()
  audio?.suspend()
}
document.querySelector('#settings').onclick=openSettings
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&!prefs.open&&!e.repeat){e.preventDefault();openSettings()}
})
function closeSettings(){
  prefs.close()
  if(audio){
    if(scene==='title')gain.gain.value=musicGain.gain.value=ambientGain.gain.value=0
    audio.resume()
  }
}
prefs.oncancel=e=>{e.preventDefault();closeSettings()}
resumeButton.onclick=closeSettings
homeButton.onclick=()=>{
  if(homeButton.textContent==='回到主畫面'){
    prefNote.textContent='本輪進度將清除，音量與畫面設定會保留。'
    homeButton.textContent='確認返回'
    return
  }
  titleScreen()
  closeSettings()
}
applySettings()
title()
