// Copa Pixel 3D • seleção de uniformes antes de entrar em campo
window.setupMenu=function setupMenu(onChoose,onPlay,onPreview){
  'use strict';
  const teams=[
    ['Brasil','BRA','🇧🇷',0xffdc10,0x1646ca,0xfffceb,0x06794b,0x03553c],
    ['Portugal','POR','🇵🇹',0xe81e36,0x075943,0xe22132,0x046247,0xfff0c0],
    ['Itália','ITA','🇮🇹',0x1273f1,0xfafaff,0x1467e6,0x122c65,0xffffff],
    ['França','FRA','🇫🇷',0x173995,0xf5f5f7,0xe72c49,0xe82947,0xffffff],
    ['Espanha','ESP','🇪🇸',0xd91630,0x182b65,0xe61432,0xffcc19,0xffdf56],
    ['Alemanha','GER','🇩🇪',0xfafafa,0x20202a,0xfafafa,0x1a1a21,0x131b29],
    ['Argentina','ARG','🇦🇷',0x83d5ff,0x171e28,0xf9faff,0xffffff,0x112238],
    ['Paraguai','PAR','🇵🇾',0xe53142,0x164699,0xffffff,0xffffff,0xffffff],
    ['Inglaterra','ENG','🏴\u{e0067}\u{e0062}\u{e0065}\u{e006e}\u{e0067}\u{e007f}',0xf6f9ff,0x0d245b,0xf8faff,0xdf1539,0x101845],
    ['Holanda','NED','🇳🇱',0xff710b,0xff6909,0xff730d,0x151d34,0x14192b],
    ['Japão','JPN','🇯🇵',0x113bc6,0x101f59,0x1b41b8,0xef3351,0xffffff],
    ['Uruguai','URU','🇺🇾',0x52bee8,0x1b2030,0x111627,0x0d2247,0x112037],
    ['México','MEX','🇲🇽',0x018450,0xfffff6,0xdb1a35,0x98233d,0xffffff]
  ].map(([name,code,flag,shirt,short,sock,trim,ink])=>({name,code,flag,shirt,short,sock,trim,ink}));
  const el=(tag,cls,txt)=>{const n=document.createElement(tag);n.className=cls;if(txt)n.textContent=txt;return n};
  const prompt=document.getElementById('prompt'),style=el('style','team-styles');
  style.textContent=`
    body.in-menu :is(#touch,footer,header,aside),#prompt.picking>:not(.picker){display:none!important}
    #prompt.picking{inset:0;transform:none;min-width:0;max-width:none;width:100%;height:100%;height:100dvh;overflow:auto;touch-action:pan-y;z-index:6;display:flex;align-items:safe center;justify-content:center;padding:clamp(12px,3vh,36px) 4vw;background:linear-gradient(110deg,#041628ed,#0c2645de 55%,#051629eb)}
    .picker,.picker *{touch-action:pan-y}
    .picker{width:min(930px,100%);text-align:center;color:#f6f9e9;font:700 16px/1.15 'Courier New',monospace}
    .picker .bar3d{display:grid;gap:clamp(6px,1.3vh,14px);margin-bottom:clamp(12px,3vh,36px)}
    .picker h1{font:1000 italic clamp(34px,min(7vw,9vh),88px)/1 Impact,Arial,sans-serif;color:#fffdea;letter-spacing:-.04em;text-shadow:0 5px #086157;margin:0}
    .picker h1 em{color:#d5ff65}
    .picker .format{font-size:clamp(12px,1.6vw,17px);color:#deedff;letter-spacing:1.3px}
    .picker .lineup{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:clamp(7px,2.4vw,30px);align-items:center}
    .picker .vs{font:1000 italic clamp(18px,3vw,38px) Arial;color:white}
    .picker .choice{min-width:0;font:bold clamp(12px,1.6vw,19px) monospace;text-transform:uppercase;color:#d5ff65;letter-spacing:1px;--accent:#d5ff65}
    .picker .choice:last-of-type{color:#ffbc92;--accent:#ffbc92}
    .picker .crest{display:flex;align-items:center;flex-direction:column;gap:clamp(4px,1.2vh,12px);margin-top:clamp(6px,1.5vh,14px);padding:clamp(7px,1.5vh,18px) 5px;background:linear-gradient(155deg,#234562,#0a1d35);border:2px solid #5981a1;border-radius:12px;box-shadow:0 6px #051424}
    .picker .choice.active .crest{border-color:var(--accent);box-shadow:0 5px var(--accent),0 12px 28px #0003}
    .picker .uniform{display:block;position:relative;width:clamp(64px,min(18vw,21vh),175px);aspect-ratio:1.08;flex:none;background:linear-gradient(90deg,#0002,transparent 28%,#fff2 45%,transparent 55%,#0002),linear-gradient(var(--shirt) 0 74%,var(--short) 74%);clip-path:polygon(0% 13%,34% 0%,40% 12%,60% 12%,66% 0%,100% 13%,94% 43%,78% 39%,78% 100%,52% 100%,50% 89%,48% 100%,22% 100%,22% 39%,6% 43%)}
    .picker .uniform:before{content:'';position:absolute;top:0;left:32%;width:36%;height:18%;background:var(--trim);border-radius:0 0 50% 50%}
    .picker .teamName{font:900 clamp(16px,min(3vw,4vh),34px)/1.2 Arial,sans-serif;text-transform:none;letter-spacing:0;color:white;white-space:nowrap}
    #prompt .picker button{cursor:pointer;touch-action:manipulation;border-radius:6px;border:0}
    #prompt .picker :is(.teamUp,.teamDown){display:grid;place-items:center;margin:0;width:min(72%,110px);height:clamp(40px,6vh,52px);padding:0;background:#07192dc9;box-shadow:inset 0 0 0 1px #6585a7;color:var(--accent)}
    .picker :is(.teamUp,.teamDown):before{content:'';width:25px;height:14px;background:currentColor;clip-path:polygon(0 75%,50% 0,100% 75%,84% 100%,50% 52%,16% 100%)}
    .picker .teamDown:before{transform:rotate(180deg)}
    #prompt .picker :is(.teamUp,.teamDown):is(:hover,:active){background:var(--accent);color:#07192d}
    #prompt .picker .playMatch{margin:clamp(16px,3.5vh,42px) auto 5px;width:min(100%,390px);height:clamp(48px,8vh,72px);padding:0;background:#d5ff65;color:#0a1b2d;letter-spacing:3px;box-shadow:0 6px #79ad28;font:900 clamp(19px,3vw,28px)/1 Arial,sans-serif}
    #prompt .picker .playMatch:hover{background:#e5ff9d}
    #prompt .picker button:focus-visible{outline:3px solid white;outline-offset:3px}
    .picker .keyHelp{margin:clamp(12px,2vh,24px) 0 0;color:#d8eaff;font-size:14px}
    @media(pointer:coarse),(max-height:610px),(max-width:520px){.picker .keyHelp{display:none}}
    @media(max-width:420px){.picker .format{font-size:12px;letter-spacing:0}.picker .choice{letter-spacing:0}.picker .lineup{gap:6px}}
    @media(max-height:540px){#prompt.picking{padding:6px 5vw}.picker h1{font-size:29px}.picker .bar3d{margin-bottom:7px;gap:4px}.picker .format{font-size:12px}.picker .choice{font-size:13px}.picker .crest{margin-top:4px;padding:4px;gap:3px}.picker .uniform{width:clamp(44px,15vh,78px)}.picker .teamName{font-size:17px}#prompt .picker :is(.teamUp,.teamDown){height:clamp(31px,10vh,42px)}#prompt .picker .playMatch{height:39px;margin-top:14px}}
    @media(max-height:360px){.picker .format{display:none}.picker h1{font-size:24px}.picker .bar3d{margin-bottom:5px}.picker .uniform{width:42px}}
  `;
  style.textContent+='#prompt .picker .previewGoal{margin:8px auto 0;font-size:13px;background:#142944;color:white;border:1px solid #88a3b8;padding:8px 16px;border-radius:5px;box-shadow:none} @media(max-height:600px){.picker .keyHelp{display:none}#prompt .picker .previewGoal{margin-top:6px;padding:5px 12px}}';
  document.head.append(style);
  const panel=el('section','picker'),bar=el('div','bar3d'),title=el('h1','','COPA PIXEL '),line=el('div','lineup');
  panel.setAttribute('aria-label','Seleção dos times');
  title.append(el('em','','3D'));bar.append(title,el('span','format','EDIÇÃO ARCADE · 5 × 5 · 2 MIN'));
  const chosen=[0,1],fields=[],names=[],kits=[],buttons=[];
  let side=0;
  function activate(n){
    side=n;
    fields.forEach((field,index)=>field.classList.toggle('active',index===side));
  }
  function refresh(){
    for(let n=0;n<2;n++){
      const item=teams[chosen[n]];
      names[n].textContent=item.name;
      for(const key of ['shirt','short','trim'])kits[n].style.setProperty('--'+key,'#'+item[key].toString(16).padStart(6,'0'));
    }
    variant.hidden=!chosen.includes(0);
    onChoose(teams[chosen[0]],teams[chosen[1]]);
  }
  function cycle(n,step){
    activate(n);
    do{chosen[n]=(chosen[n]+step+teams.length)%teams.length}while(chosen[n]===chosen[1-n]);
    refresh();
  }
  ['Seu time','Adversário · IA'].forEach((caption,n)=>{
    const field=el('div','choice',caption),crest=el('div','crest'),kit=el('span','uniform'),name=el('span','teamName');
    field.setAttribute('role','group');field.setAttribute('aria-label',caption);name.setAttribute('aria-live','polite');
    kit.setAttribute('aria-hidden','true');fields.push(field);kits.push(kit);names.push(name);
    const arrows=[-1,1].map(step=>{
      const btn=el('button',step<0?'teamUp':'teamDown');
      btn.type='button';btn.setAttribute('aria-label',caption+(step<0?', seleção anterior':', próxima seleção'));
      btn.onclick=()=>cycle(n,step);btn.onfocus=()=>activate(n);
      return btn;
    });
    buttons.push(arrows);crest.append(arrows[0],kit,arrows[1],name);field.append(crest);
    if(n)line.append(el('span','vs','VS'));line.append(field);
  });
  const play=el('button','playMatch','Jogar');play.type='button';
  play.onclick=()=>{if(!panel.hidden){hide();onPlay()}};
  panel.append(bar,line,play,el('p','keyHelp','← → Escolher lado     ·     ↑ ↓ Trocar seleção'));if(onPreview){
    const preview=el('button','previewGoal','Ver comemoração');
    preview.type='button';preview.onclick=()=>{hide();onPreview()};panel.append(preview)
  }
  const variant=el('button','variant');
  variant.type='button';
  window.refreshTeo=()=>{variant.textContent=window.teoEnabled===false?'Brasil 10 · Pixel':'Brasil 10 · Tripo 3D';variant.setAttribute('aria-pressed',String(window.teoEnabled!==false))};
  variant.onclick=()=>{window.teoEnabled=window.teoEnabled===false;window.refreshTeo()};
  window.refreshTeo();bar.append(variant);
  style.textContent+='#prompt .picker .variant{margin:0;background:#163f44;color:#d5ff65;font:700 13px monospace;border:1px solid #96cf80;border-radius:6px;padding:7px 12px;box-shadow:none} .picker .bar3d{gap:7px;flex-wrap:wrap} @media(max-height:570px){.picker .bar3d{flex-direction:row;justify-content:center}.picker .format{display:none}}';
  prompt.append(panel);
  window.addEventListener('keydown',e=>{
    if(panel.hidden)return;
    const key=e.code||e.key;
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(key))return;
    e.preventDefault();e.stopPropagation();
    if(key==='ArrowLeft'||key==='ArrowRight')activate(key==='ArrowLeft'?0:1);
    else cycle(side,key==='ArrowUp'?-1:1);
    const btn=buttons[side][key==='ArrowDown'?1:0];
    if(document.activeElement!==btn)btn.focus({preventScroll:true});
  },true);
  for(const type of ['keydown','keyup'])panel.addEventListener(type,e=>e.stopPropagation());
  function show(){prompt.hidden=false;panel.hidden=false;prompt.classList.add('picking');document.body.classList.add('in-menu');activate(0);refresh()}
  function hide(){if(panel.contains(document.activeElement))document.activeElement.blur();panel.hidden=true;prompt.classList.remove('picking');document.body.classList.remove('in-menu')}
  show();
  return {show,hide};
};
