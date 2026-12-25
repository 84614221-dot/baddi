function chapter(id,title,text,actions,extra=''){
  state.level_id=id
  panel('chapter',title,text,actions,extra)
  main.querySelector('small').textContent=chapterNames[id]
  main.className=id
  const peek=button('查看場景',()=>{
    const open=main.classList.toggle('panorama')
    peek.innerHTML=open?'返回劇情':icon('查看場景')+'查看場景'
    peek.setAttribute('aria-expanded',String(open))
  },'peek')
  main.append(peek)
  main.querySelector('.hud').textContent='同化值　'+state.assimilation+'%　／　'+(state.ear?'耳返已接入':'耳返離線')
}
function lockerRoom(){
  chapter('L2','第五扇櫃門',state.ear?'耳返裡傳來造型師的聲音。「智恩，妳的鞋怎麼還在這裡？」':'四扇櫃門都敞著。最後一扇從裡面上了鎖。通風口裡，有人在試麥。',
    [['檢查通風口',()=>{
      state.ear=true
      tone(620,.2)
      lockerRoom()
    }],['翻開舞鞋',()=>{
      state.scraps=true
      chapter('L2','鞋墊下的合影','慶功照的另一份沖印本，被剪成了三條。背面蓋著一行字。\n「拼回原圖，將臉對準 C 位讀卡機。」',[['返回櫃前',lockerRoom]])
    }],['C 位讀卡機',scanner],['回到主畫面',titleScreen]],
    '<div class="lockers"><span>01</span><span>02</span><span>03</span><span>04</span><span>J.E.</span></div>')
}
function scanner(){
  if(!state.scraps||!state.ear)return chapter('L2','驗證失敗',
    !state.scraps?'缺少照片。櫃子底下有雙舞鞋。':'請先接入耳返。通風口垂著一截白線。',[['返回櫃前',lockerRoom]])
  const pieces=state.pieces??=[2,0,1]
  let selected
  chapter('L2','還原合影','點兩張碎片交換位置。依背面的裁切記號，從左至右排成 Ⅰ、Ⅱ、Ⅲ。',[
    ['掃描照片',()=>{
      if(pieces.join('')!=='012'){
        tone(72,.5)
        main.querySelector('p').textContent='臉部錯位。請由左至右排成 Ⅰ、Ⅱ、Ⅲ。'
        return
      }
      state.card=true
      tone(900,.3)
      chapter('L2','辨識成功　93%','螢幕映出妳的臉。\n「歡迎回來，智恩。」\n門禁卡落進取件槽，卡背印著明天的日期。',[['刷卡進入錄音室',studio]])
    }],['返回櫃前',lockerRoom]],'<div class="strips"></div>')
  const strips=main.querySelector('.strips')
  function draw(){
    strips.replaceChildren()
    pieces.forEach((piece,i)=>{
      const b=button(['Ⅰ','Ⅱ','Ⅲ'][piece],()=>{
        if(selected===undefined){selected=i;b.classList.add('selected');return}
        const tmp=pieces[selected]
        pieces[selected]=pieces[i]
        pieces[i]=tmp
        selected=undefined
        tone(160,.2)
        draw()
      })
      b.style.backgroundPosition=piece*50+'% center'
      strips.append(b)
    })
  }
  draw()
}
function studio(){
  const tracks=state.tracks??=[false,true,false]
  const names=['主唱','修音','房間']
  chapter('L3','23:58　消失的兩秒','總監留言：「修過的那份才算數。」\n耳返裡的智恩說：「留下主唱，關掉修音。把房間的聲音也留下。」',
    [['匯出母帶',()=>{
      if(!tracks[0]||tracks[1]||!tracks[2]){
        tone(63,.6)
        main.querySelector('p').textContent='波形仍有缺口。主唱與房間要開，修音要關。'
        return
      }
      archive(true)
    }],['依指示刪除原音',()=>archive(false)]],'<div class="mixer"></div>')
  tracks.forEach((on,i)=>{
    const b=button(names[i]+(on?'　開':'　關'),()=>{
      tracks[i]=!on
      if(on)tone(110,.1)
      else if(i===2){stepSound(15);stepSound(85,true)}
      else tone(i?720:360,.65)
      studio()
    })
    b.setAttribute('aria-pressed',on)
    main.querySelector('.mixer').append(b)
  })
}
function archive(saved){
  state.master=saved
  if(!saved)change(20)
  if(state.assimilation>=100)return end('BAD')
  chapter('L3',saved?'原音已封存':'覆寫完成',saved?
    '耳機裡有三下敲門聲。接著，是妳自己的聲音。\n「我去找保安。等我。」\n檔案附註　1F 保安室，調閱 23:54 的監視畫面。':
    '同化值增加 20%。掛鐘往前走了兩秒。\n玻璃另一側，主唱還在張嘴。這次，妳連敲門聲也聽不見了。', [['前往保安室',security],['重試混音',()=>{if(!saved)change(-20);state.tracks=null;studio()}],['回到主畫面',titleScreen]])
}

const chapterNames={
  L0:'1F　／　00　深夜簽到',L2:'B1　／　02　更衣室',L3:'B2　／　03　錄音室',
  L4:'1F　／　04　保安室',L5:'3F　／　05　女團宿舍',L6:'LIVE　／　06　零時主舞台'
}
function lobby(){
  chapter('L0','夜班簽到',state.signed?
    '螢幕先顯示「歡迎回來，智恩」，才跳成我的名字。\n朴伯的對講機響了。「去地下一樓。記得妳簽的是誰的名字。」':
    '大廳只剩四張海報。第五個空框裡映著我。\n值班簿上，智恩今晚已經簽過兩次。',[
      [state.signed?'呼叫電梯':'簽到・美羅',()=>{
        tone(520,.28)
        if(!state.signed){state.signed=true;return lobby()}
        chapter('L0','末班電梯','朴伯說練習室在地下一樓。樓層顯示器多了一個零。',[
          ['B1',intro],['B2',()=>{tone(65,.6);main.querySelector('p').textContent='錄音室需要門禁卡。請先前往 B1。'}],
          ['00',()=>{tone(44,1);main.querySelector('p').textContent='「我按過好多次了。它只會回到那一晚。」\n請改按 B1。'}]
        ],'<div class="readout">▼　0 0</div>')
      }],
      ['查看空框',()=>{main.querySelector('p').textContent='框底一行鉛筆字。「美羅，等我下班，一起去吃早餐。」\n落款是智恩。'}]
    ],'<div class="badges">Ⅰ　Ⅱ　Ⅲ　Ⅳ　<span>Ⅴ</span></div>')
}
function enterLocker(){
  state.ending=null
  state.lightstick_mode='WHITE'
  lockerRoom()
}
function security(){
  const clips=[
    ['23:52','保安離席。對講機亮著。'],
    ['23:54','智恩在門外敲了三下。畫面從這裡斷掉。'],
    ['23:56','電梯打開。她回頭微笑，嘴型是「別進來」。'],
    ['23:58','走廊空了。我在鏡頭下簽了第二次名。']
  ]
  const selected=[]
  const hint=state.master?'母帶裡的三聲敲門後，畫面中斷兩分鐘。':'備份門禁紀錄　23:54 刷卡 → 23:56 電梯抵達。'
  chapter('L4','遺失的兩分鐘',hint+'\n依序選取斷訊前、恢復後的兩格，再比對紀錄。',[
    ['比對紀錄',()=>{
      if(selected.join()!=='1,2'){
        tone(60,.5)
        selected.length=0
        draw()
        main.querySelector('p').textContent='時間不符。'+hint+'\n重新選取敲門與電梯開門的畫面。'
        return
      }
      state.footage=true
      chapter('L4','公關部來電','「把 23:54 那格抽掉。我們只需要她微笑的版本。」\n抽屜彈開，裡面是宿舍卡和試鏡表。紅筆圈著我的臉。\n「相似度 93%。可替代。勿告知本人。」',[
        ['封存試鏡表',()=>{state.file=true;dorm()}],['只拿宿舍卡',()=>{state.file=false;dorm()}]
      ],'<div class="readout">MIRA　／　93%</div>')
    }],['清除選取',security]
  ],'<div class="feeds"></div>')
  function draw(){
    const feeds=main.querySelector('.feeds')
    feeds.replaceChildren()
    clips.forEach(([time,desc],i)=>{
      const b=button(time,()=>{
        if(selected.includes(i))selected.splice(selected.indexOf(i),1)
        else {if(selected.length===2)selected.shift();selected.push(i)}
        if(i===1)for(let j=0;j<3;j++)tone(105,.13,j*.19)
        main.querySelector('p').textContent=desc+'\n'+(selected.map(j=>clips[j][0]).join(' → ')||hint)
        draw()
      })
      b.setAttribute('aria-pressed',selected.includes(i))
      feeds.append(b)
    })
  }
  draw()
}
function dorm(){
  const d=state.dorm??={turn:0,progress:0,book:false}
  const patrol=d.turn%3===2, left=8-d.turn
  function act(action){
    if(patrol && action!=='hide'){
      tone(49,1)
      change(10)
      if(state.assimilation>=100)return end('BAD')
      d.message='「智恩？」她們認出我的臉。同化 +10%，這次行動失敗。'
    }else if(action==='hide'){
      stepSound(patrol?85:15,true)
      d.message=patrol?'鞋尖停在床邊。她們過去了。':'我躲進床底，聽見手機震動。'
    }else if(action==='book'){
      d.book=true
      d.message='歌詞本夾著後台證。最後一頁寫著「如果我沒唱完，就把錄音放出來」。'
    }else{
      d.progress++
      state.video=d.progress===3
      d.message=state.video?'影片已備份。凌晨 02:14，四個人從外面抵住門。':'復原影片中。請繼續備份。'
    }
    d.turn++
    dorm()
  }
  const actions=[]
  if(!d.book)actions.push(['拿歌詞本',()=>act('book')])
  if(!state.video && left>0)actions.push(['備份影片',()=>act('copy')])
  if(!d.book || (!state.video && left>0))actions.push(['躲到床底',()=>act('hide')])
  if(d.book)actions.push(['前往後台',backstage])
  const status=state.video?'備份完成':left<=0?'影片已清除，仍可取走歌詞本':'清除倒數 '+left+' 回合　／　備份 '+d.progress+' / 3'
  chapter('L5','已讀 4',(d.message||'手機停在最近刪除。拿到歌詞本才能進後台。')+
    '\n每三回合巡房一次。紅色巡房時請躲藏，備份需三次行動。\n'+status,actions,
    '<div class="patrol">'+[0,1,2].map((i)=>'<span class="'+(d.turn%3===i?'active':'')+'">'+['走廊','門口','巡房'][i]+'</span>').join('')+'</div>')
}
function evidenceSummary(){
  return '線索 '+state.evidence_flags.size+'/6　'+[ ['原音',state.master],['監視器',state.footage],['試鏡表',state.file],['影片',state.video] ].map(([k,v])=>k+(v?'✓':'×')).join('　')
}
function backstage(){
  chapter('L6','倒數・最後 64 拍',evidenceSummary()+'\n鏡中的紅影會早半拍。只跟中央紅線，按空白鍵或拍點，64 拍至少命中 48 拍。全中同化 +8%。',[
    ['開始直播',()=>{state.cost=1;begin()}],['回宿舍',dorm]
  ],'<div class="readout">23:59:28</div>')
}
function encoreRetry(reason){
  chapter('L6',reason,'導播把畫面切給觀眾。耳返裡，智恩替我數著預備拍。同化值保留。',[
    ['重新直播',begin],['返回後台',backstage]
  ])
}
function consoleRoom(){
  const complete=state.master && state.footage && state.file && state.video && state.evidence_flags.size===6
  function finish(kind,title,story){
    state.finale=[title,story]
    end(kind)
  }
  chapter('L6','直播主控台',evidenceSummary()+'\n'+(complete?'證據齊全。訊號將直送觀眾。':'證據有缺口。公關部仍能切斷直播。')+'\n總監倒數到一。這次，麥克風在我手上。',[
    ['公開證據',()=>complete?
      finish('TRUE','第六支麥克風','我放出三聲敲門。螢幕上是被剪掉的兩分鐘。\n「我是美羅。那晚，我聽見智恩在求救。」\n天亮時，五張海報都還在。空框裡換上了我的證詞。'):
      finish('NORMAL','七秒延遲','觀眾只聽見她的名字，直播就斷了。\n清晨，我帶著剩下的證據走進警局。')],
    ['播放修音版',()=>finish('BAD','永遠的安可','掌聲蓋過敲門聲。台下喊著智恩，我跟著鞠躬。\n耳返又數起第一拍。時鐘始終停在零時。')],
    ['從側台離開',()=>finish('NORMAL','末班車','我把歌詞本交給朴伯，走出側門。\n手機跳出出道公告。照片是我的，名字卻是她的。')]
  ],'<div class="readout">● ON AIR</div>')
}
