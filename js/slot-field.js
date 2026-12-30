/*! Database Projects — reusable Hollerith slot field. No dependencies. */
(function (root) {
"use strict";

const ROWS = ["12","11","0","1","2","3","4","5","6","7","8","9"];
const DEFAULT_WORDS = ["DATA","RECORD","INDEX","ARCHIVE","CENSUS","FILE","DATABASE","PROJECTS","VANCOUVER","MEMORY","CATALOG","REGISTER","PUNCH","SYSTEM","MAP","CITY"];
const ALPHABET = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
const THEMES = {
 dark: {background:"#000000", slots:["#3d3d3d","#454545","#4c4c4c"], word:"#565656", empty:"#191919", border:"#202020"},
 light:{background:"#ffffff", slots:["#d6d6d6","#cfcfcf","#c9c9c9"], word:"#bdbdbd", empty:"#eeeeee", border:"#e5e5e5"}
};
const instances = new WeakMap();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function num(v,fallback,a=-Infinity,b=Infinity){return clamp(typeof v==="number"&&Number.isFinite(v)?v:fallback,a,b);}
function rngFrom(seed){
 let a=seed>>>0;
 return function(){
  a=(a+0x6D2B79F5)>>>0;
  let t=a;
  t=Math.imul(t^t>>>15,t|1);
  t^=t+Math.imul(t^t>>>7,t|61);
  return ((t^t>>>14)>>>0)/4294967296;
 };
}
function seedValue(s){
 if(s===undefined||s===null)return root.crypto&&root.crypto.getRandomValues?root.crypto.getRandomValues(new Uint32Array(1))[0]:Date.now()>>>0;
 if(typeof s==="number"&&Number.isFinite(s))return s>>>0;
 const str=String(s);
 if(/^-?\d+$/.test(str))return Number(str)>>>0;
 let h=2166136261;
 for(let i=0;i<str.length;i++){h^=str.charCodeAt(i);h=Math.imul(h,16777619);}
 return h>>>0;
}
// Zero-based rows, top to bottom: 12, 11, 0, 1, 2, ... 9.
function encode(character){
 const ch=String(character).toUpperCase();
 if(ch.length!==1)return [];
 if(ch>="0"&&ch<="9")return [ch==="0"?2:2+Number(ch)];
 const n=ch.charCodeAt(0)-65;
 if(n<0||n>25)return [];
 if(n<9)return [0,3+n];
 if(n<18)return [1,3+n-9];
 return [2,n-14];
}
function weighted(items,rnd){
 let total=0;for(const it of items)total+=it[1];
 let u=rnd()*total;
 for(const it of items){u-=it[1];if(u<0)return it[0];}
 return items[items.length-1][0];
}
function rgba(color,alpha){
 const c=document.createElement("canvas");c.width=c.height=1;
 const x=c.getContext("2d",{willReadFrequently:true});
 x.fillStyle=color;x.fillRect(0,0,1,1);
 const p=x.getImageData(0,0,1,1).data;
 return "rgba("+p[0]+","+p[1]+","+p[2]+","+alpha+")";
}
const DEFAULTS={
 theme:"dark",colors:null,transparent:false,
 density:1,cols:null,rows:null,slotSize:6,
 speed:1,opacity:1,words:DEFAULT_WORDS,wordFrequency:.60,
 activity:1.85,slideDistance:1,longSlideChance:.38,waveFrequency:1,rest:.42,
 seed:null,reducedMotion:"auto",border:true,clearings:[],
 manual:false,autoplay:true,fps:30,maxPixelRatio:2,
 width:null,height:null,pixelRatio:null,padding:null
};
function cloneOptions(o){
 const out={...o};
 if(Array.isArray(o.words))out.words=o.words.slice();
 return out;
}

function mount(target,options={}){
 if(typeof target==="string")target=document.querySelector(target);
 if(!target||target.nodeType!==1)throw new TypeError("SlotField.mount needs an element or canvas.");
 if(instances.has(target))return instances.get(target);

 const host=target;
 const isCanvas=host.tagName==="CANVAS";
 const canvas=isCanvas?host:document.createElement("canvas");
 const saved={position:host.style.position,isolation:host.style.isolation,
   width:canvas.getAttribute("width"),height:canvas.getAttribute("height"),
   aria:canvas.getAttribute("aria-hidden")};
 if(!isCanvas){
   const cs=getComputedStyle(host);
   if(cs.position==="static")host.style.position="relative";
   host.style.isolation="isolate";
   canvas.style.cssText="position:absolute;inset:0;width:100%;height:100%;display:block;pointer-events:none;z-index:-1;";
   canvas.setAttribute("data-slot-field-canvas","");
   host.insertBefore(canvas,host.firstChild);
 }
 canvas.setAttribute("aria-hidden","true");
 const ctx=canvas.getContext("2d",{alpha:true});
 if(!ctx)throw new Error("SlotField requires a 2D canvas.");
 const staticCache=document.createElement("canvas");
 const layer=document.createElement("canvas");
 let o=cloneOptions({...DEFAULTS,...options});
 let seed=seedValue(o.seed),br=rngFrom(seed);
 const brr=(a,b)=>a+(b-a)*br();
 const bri=(a,b)=>Math.floor(brr(a,b+1));
 const bpick=a=>a[Math.floor(br()*a.length)];
 const bw=items=>weighted(items,br);
 let W=0,H=0,RX=1,RY=1,BC=0,BR=0,BANDS=0,BPX=19,BPY=19,BGX=0,BGY=0,SW=6,SH=12;
 let cells=[],columns=[],time=0,nextPatch=0,wordLog=[],recentWords=[];
 let nextWave=1.5,nextMood=0,moodRate=1,moodSpeed=1,pendingBurst=0,waveLog=[];
 let patchPace=1,patchDirection=1;
 let WORDS=[],C={},destroyed=false,paused=!o.autoplay;
 let visible=true,raf=0,last=null,lastDraw=null,dirty=true;
 const motion=root.matchMedia?root.matchMedia("(prefers-reduced-motion: reduce)"):null;
 const reduced=()=>o.reducedMotion===true||(o.reducedMotion!==false&&!!motion&&motion.matches);

 function normalizeWords(){
   WORDS=[...new Set((Array.isArray(o.words)?o.words:[]).map(w=>String(w).toUpperCase().replace(/[^A-Z0-9 ]/g,"").trim()).filter(Boolean))];
   recentWords=[];
 }
 function colors(){
   const customTheme=o.theme&&typeof o.theme==="object"?o.theme:{};
   const key=o.theme==="light"||customTheme.base==="light"?"light":"dark";
   const p={...THEMES[key],...customTheme,...(o.colors||{})};
   if((customTheme.color||(o.colors&&o.colors.color))){
     const col=(o.colors&&o.colors.color)||customTheme.color;
     const derived={slots:[rgba(col,1),rgba(col,.9),rgba(col,.8)],word:rgba(col,1),empty:rgba(col,.16),border:rgba(col,.28)};
     Object.assign(p,derived,customTheme,o.colors||{});
   }
   if(typeof p.slots==="string")p.slots=[p.slots,p.slots,p.slots];
   if(!Array.isArray(p.slots)||!p.slots.length)p.slots=THEMES[key].slots;
   C=p;dirty=true;
 }
 function directionField(){
   const sign=()=>br()<.5?-1:1;
   const mode=bw([["slot",48],["row",27],["alternate",13],["patch",12]]);
   const all=sign(),rows=Array.from({length:BR},(_,i)=>mode==="alternate"?(i%2?all:-all):sign());
   return r=>mode==="slot"?sign():mode==="patch"?all:rows[r];
 }
 function slideDistance(){
   const scale=num(o.slideDistance,1,0,3);
   const long=br()<clamp(num(o.longSlideChance,.38),0,1);
   if(!long)return {distance:brr(12,30)*scale,long:false};
   // Most long slides cross several columns; a few travel across much of the field.
   const field=Math.min(W,BC*BPX);
   const unit=Math.max(.1,Math.min(BPX,BPY)/19);
   const fraction=br()<.18?brr(.35,.65):brr(.07,.32);
   return {distance:Math.min(field*fraction,720)*scale/unit,long:true};
 }
 function makePulse(enter,from,to,word=false){
   const incoming=slideDistance();
   const base=incoming.long?brr(.65,1.25):brr(.25,.6);
   return {enter,inDur:base/patchPace,exit:Infinity,outDur:brr(.3,.6),
     dist:incoming.distance,outDist:incoming.distance,long:incoming.long,longOut:false,
     from,to,word,tone:bri(0,2)};
 }
 function sendOut(p,at,to,quick=false){
   const out=slideDistance();
   p.exit=at;p.to=to;p.outDist=out.long?out.distance:brr(12,30)*num(o.slideDistance,1,0,3);
   p.longOut=out.long;
   p.outDur=(quick?brr(.16,.3):out.long?brr(.55,1.05):brr(.24,.52))/patchPace;
 }
 function densityPattern(pattern){
   const d=o.density;
   if(d===1)return pattern;
   const out=new Set();
   if(d<1){for(const p of pattern)if(br()<d)out.add(p);}
   else{
     for(const p of pattern)out.add(p);
     const extra=Math.min(1,(d-1)*.2);
     for(let r=0;r<12;r++)if(br()<extra)out.add(r);
   }
   return out;
 }
 function eligibleWords(len=BC){return WORDS.filter(w=>w.length<=len);}
 function chooseWord(len=BC){
   const eligible=eligibleWords(len);
   if(!eligible.length)return null;
   const limit=Math.min(7,Math.max(0,eligible.length-1));
   const recent=limit?recentWords.slice(-limit):[];
   let choices=eligible.filter(w=>!recent.includes(w));
   if(!choices.length)choices=eligible;
   const w=bpick(choices);
   recentWords.push(w);if(recentWords.length>7)recentWords.shift();
   return w;
 }
 const fullBand=b=>b*12+12<=BR;

 function initialCell(){return {pulses:[]};}
 function init(preserve=false){
   const old=preserve?cells:[];
   if(!preserve){
   time=0;nextPatch=.15;wordLog=[];recentWords=[];
   nextWave=brr(.8,2.2);nextMood=0;moodRate=1;moodSpeed=1;pendingBurst=0;waveLog=[];
 }
   cells=[];
   const oldColumns=preserve?columns:[];
   columns=[];
   for(let r=0;r<BR;r++){
     const row=[];
     for(let c=0;c<BC;c++){
       const prev=old[r]&&old[r][c];
       row.push(prev||{...initialCell(),fresh:true});
     }
     cells.push(row);
   }
   for(let b=0;b<BANDS;b++){
     const cols=[];
     for(let c=0;c<BC;c++){
       cols.push(oldColumns[b]&&oldColumns[b][c]||{ready:time+brr(.15,5.8),busy:0});
       const pattern=new Set();
       if(br()<.88)for(const p of encode(bpick(ALPHABET)))pattern.add(p);
       if(br()<.18)pattern.add(bri(0,11));
       for(const p of densityPattern(pattern)){
         const cell=cells[b*12+p]&&cells[b*12+p][c];
         if(!cell||!cell.fresh||(c===0&&b===0&&p===0))continue;
         cell.pulses.push(makePulse(time-2,br()<.5?-1:1,br()<.5?-1:1));
       }
     }
     columns.push(cols);
   }
   for(const row of cells)for(const cell of row)delete cell.fresh;
   dirty=true;
 }

 function grid(){
   let bc=o.cols==null?null:Math.round(num(Number(o.cols),64,1,256));
   let brn=o.rows==null?null:Math.round(num(Number(o.rows),36,1,256));
   const pitch=num(o.slotSize,6,1,200)*19/6;
   const explicitPadding=o.padding!=null;
   let padX=0,padY=0;
   if(explicitPadding){
     if(typeof o.padding==="object"){padX=num(o.padding.x,0,0,W/3);padY=num(o.padding.y,0,0,H/3);}
     else{padX=num(o.padding,0,0,W/3);padY=num(o.padding,0,0,H/3);}
   }
   let px,py;
   if(bc&&brn){
     if(explicitPadding){px=(W-2*padX)/bc;py=(H-2*padY)/brn;}
     else{px=W/(bc+2);py=H/(brn+2);}
   }else if(bc){
     px=(W-2*padX)/(bc+(explicitPadding?0:2));py=px;
     brn=Math.max(1,Math.floor((H-2*padY-(explicitPadding?0:12))/py));
   }else if(brn){
     py=(H-2*padY)/(brn+(explicitPadding?0:2));px=py;
     bc=Math.max(1,Math.floor((W-2*padX-(explicitPadding?0:12))/px));
   }else{
     px=py=pitch;
     bc=Math.max(1,Math.floor((W-(explicitPadding?2*padX:12))/px));
     brn=Math.max(1,Math.floor((H-(explicitPadding?2*padY:12))/py));
   }
   // Keep very large or accidentally tiny configurations inexpensive.
   while(bc*brn>12000){
     if(bc>=brn)bc--;else brn--;
   }
   return {bc,brn,px:Math.max(.1,px),py:Math.max(.1,py)};
 }

 function resize(force=false){
   if(destroyed)return api;
   const fixed=o.width&&o.height;
   let w,h;
   if(fixed){w=Number(o.width);h=Number(o.height);}
   else{
     const rect=host.getBoundingClientRect();
     if(isCanvas){w=rect.width;h=rect.height;}
     else{
       const cs=getComputedStyle(host);
       w=host.clientWidth-parseFloat(cs.paddingLeft||0)-parseFloat(cs.paddingRight||0);
       h=host.clientHeight-parseFloat(cs.paddingTop||0)-parseFloat(cs.paddingBottom||0);
       // Absolute inset covers the padding box, excluding only borders.
       w=host.clientWidth;h=host.clientHeight;
       if(!w&&!h){w=rect.width;h=rect.height;}
     }
   }
   if(!(w>0&&h>0))return api;
   const dpr=o.pixelRatio!=null?num(o.pixelRatio,1,.1,4):Math.min(root.devicePixelRatio||1,num(o.maxPixelRatio,2,.1,4));
   const cw=Math.max(1,Math.round(w*dpr)),ch=Math.max(1,Math.round(h*dpr));
   if(!force&&w===W&&h===H&&canvas.width===cw&&canvas.height===ch&&cells.length)return api;
   W=w;H=h;
   const g=grid();
   const changed=g.bc!==BC||g.brn!==BR||!cells.length;
   BC=g.bc;BR=g.brn;BPX=g.px;BPY=g.py;BANDS=Math.ceil(BR/12);
   BGX=(W-BC*BPX)/2;BGY=(H-BR*BPY)/2;
   const unit=Math.min(BPX,BPY);
   SW=unit*6/19;SH=unit*12/19;
   if(canvas.width!==cw)canvas.width=cw;
   if(canvas.height!==ch)canvas.height=ch;
   RX=cw/W;RY=ch/H;
   if(changed)init(cells.length>0);
   dirty=true;
   draw();
   return api;
 }

 function staggerField(length){
   const mode=bw([["random",35],["ltr",25],["rtl",25],["vertical",15]]);
   const spread=brr(.2,1.0)/patchPace;
   return (c,r)=>{
     let u=br();
     if(mode==="ltr")u=.75*(c/Math.max(1,length-1))+.25*br();
     if(mode==="rtl")u=.75*(1-c/Math.max(1,length-1))+.25*br();
     if(mode==="vertical")u=.7*(r/11)+.3*br();
     return u*spread;
   };
 }
 function repunch(band,start,length,word){
   const pattern=[];
   const isWord=Array(length).fill(false);
   const motif=bw([["letters",40],["scattered",25],["clusters",20],["diagonal",15]]);
   const phase=bri(0,11),density=brr(.12,.25);
   for(let j=0;j<length;j++){
     const p=new Set();
     if(motif==="letters"){
       if(br()<.9)for(const q of encode(bpick(ALPHABET)))p.add(q);
     }else if(motif==="scattered"){
       for(let r=0;r<12;r++)if(br()<density)p.add(r);
     }else if(motif==="clusters"){
       for(let k=0,n=bri(1,3);k<n;k++){
         const r=bri(0,11);p.add(r);
         if(r<11&&br()<.45)p.add(r+1);
       }
     }else{
       const r=(phase+j*2)%12;
       p.add(r);
       if(br()<.65)p.add((r+5)%12);
     }
     pattern.push(densityPattern(p));
   }
   if(word){
     for(let j=0;j<length;j++){pattern[j]=new Set(encode(word[j]));isWord[j]=true;}
     wordLog.push({time,band,start,word});
     if(wordLog.length>100)wordLog.shift();
   }
   const enterIn=directionField(),exitIn=directionField();
   const outDelay=staggerField(length),inDelay=staggerField(length);
   let busyEnd=time;
   for(let j=0;j<length;j++){
     const c=start+j;
     for(let r=0;r<12;r++){
       const row=band*12+r;
       if(row>=BR)continue;
       const cell=cells[row][c];
       const want=pattern[j].has(r)&&!(c===0&&row===0);
       let prev=null;
       for(let k=cell.pulses.length-1;k>=0;k--)if(cell.pulses[k].exit===Infinity){prev=cell.pulses[k];break;}
       let available=time;
       if(prev){
         if(want&&br()<(word?.35:.55)){prev.word=isWord[j];continue;}
         sendOut(prev,time+outDelay(j,r),exitIn(row));
         available=prev.exit+prev.outDur;
         busyEnd=Math.max(busyEnd,available);
       }
       if(want){
         const enter=Math.max(available+brr(.02,.16),time+inDelay(j,r)*.85);
         cell.pulses.push(makePulse(enter,enterIn(row),exitIn(row),isWord[j]));
         busyEnd=Math.max(busyEnd,enter+cell.pulses[cell.pulses.length-1].inDur);
       }
     }
     const col=columns[band][c];
     col.busy=busyEnd;
     const rest=num(o.rest,.42,0,3);
     col.ready=busyEnd+brr(3.4,7.0);
     if(!word)col.ready=busyEnd+brr(.7,1.3)*(-Math.log(1-br()))*3.2*rest;
     col.wordUntil=word?busyEnd+1.5:0;
   }
 }

 function startPatch(){
   const candidates=[];
   for(let b=0;b<BANDS;b++)for(let c=0;c<BC;c++){
     const col=columns[b][c];
     if(col.ready<=time&&col.busy<=time)candidates.push([b,c]);
   }
   if(!candidates.length)return false;
   let chosen=bpick(candidates);
   for(let k=0;k<2;k++){
     const other=bpick(candidates);
     if(columns[other[0]][other[1]].ready<columns[chosen[0]][chosen[1]].ready)chosen=other;
   }
   const [b,c]=chosen;
   const wantWord=bw([[true,clamp(o.wordFrequency,0,1)],[false,1-clamp(o.wordFrequency,0,1)]]);
   let word=wantWord&&fullBand(b)?chooseWord():null;
   let length=Math.min(BC,word?word.length:bri(4,11));
   const placements=[];
   for(let s=Math.max(0,c-length+1);s<=c&&s+length<=BC;s++){
     let ok=true;
     for(let j=s;j<s+length;j++)if(columns[b][j].busy>time){ok=false;break;}
     if(ok)placements.push(s);
   }
   if(!placements.length){
     let lo=c,hi=c;
     while(lo>0&&c-lo<length-1&&columns[b][lo-1].busy<=time)lo--;
     while(hi<BC-1&&hi-lo<length-1&&columns[b][hi+1].busy<=time)hi++;
     const len=hi-lo+1;
     const short=eligibleWords(len).filter(w=>!recentWords.includes(w));
     const fallback=short.length?short:eligibleWords(len);
     word=word&&fallback.length?bpick(fallback):null;
     length=word?word.length:len;
     const st=Math.max(lo,Math.min(c,hi-length+1));
     repunch(b,st,length,word);
   }else{
     let best=placements[0],bestScore=Infinity;
     for(const s of placements){
       let score=br()*1.5;
       for(let j=s;j<s+length;j++)score+=Math.max(0,columns[b][j].ready-time)/length;
       if(score<bestScore){bestScore=score;best=s;}
     }
     repunch(b,best,length,word);
   }
   return true;
 }

 // A quick sweep re-punches one row, or one or two columns, in sequence.
 function startWave(){
   const vertical=br()<.43;
   const reverse=br()<.5;
   const dir=reverse?-1:1;
   patchPace=brr(1.0,1.65);
   let changed=0;
   const touched=new Map();

   function repunchCell(row,c,want,delay){
     if(row===0&&c===0)return;
     const cell=cells[row][c];
     const col=columns[Math.floor(row/12)][c];
     let prev=null;
     for(let k=cell.pulses.length-1;k>=0;k--)if(cell.pulses[k].exit===Infinity){prev=cell.pulses[k];break;}
     let available=time+delay;
     if(prev){
       // Waves exit quickly before punching a new pattern.
       prev.exit=time+delay;prev.to=dir;
       const scale=num(o.slideDistance,1,0,3);
       prev.outDist=brr(12,36)*scale;prev.longOut=false;
       prev.outDur=brr(.13,.24);
       available=prev.exit+prev.outDur;
     }
     let end=available;
     if(want){
       const pulse=makePulse(available+(prev?.015:0),dir,-dir,false);
       pulse.inDur=Math.min(pulse.inDur,pulse.long?.85:.38);
       cell.pulses.push(pulse);
       end=pulse.enter+pulse.inDur;
     }
     if(prev||want){
       changed++;
       const key=Math.floor(row/12)*BC+c;
       const old=touched.get(key);
       if(!old||end>old.end)touched.set(key,{col,end});
     }
   }

   let index;
   if(vertical){
     index=bri(0,BC-1);
     // Try a few columns to find one that is mostly free.
     for(let k=0;k<8;k++){
       let best=0;
       for(let b=0;b<BANDS;b++)if(columns[b][index].busy<=time)best++;
       if(best===BANDS)break;
       index=bri(0,BC-1);
     }
     const width=Math.min(BC-index,br()<.3?2:1);
     const delay=Math.min(.035,1.0/Math.max(1,BR))*brr(.65,1.25);
     for(let x=0;x<width;x++){
       const c=index+x;
       for(let b=0;b<BANDS;b++){
         const col=columns[b][c];
         if(col.busy>time||(col.wordUntil||0)>time)continue;
         const pattern=new Set();
         for(const q of encode(bpick(ALPHABET)))pattern.add(q);
         if(br()<.55)for(let k=0,n=bri(1,3);k<n;k++)pattern.add(bri(0,11));
         const wanted=densityPattern(pattern);
         for(let r=0;r<12&&b*12+r<BR;r++){
           const row=b*12+r;
           const order=reverse?BR-1-row:row;
           repunchCell(row,c,wanted.has(r),order*delay+x*.07);
         }
       }
     }
   }else{
     index=bri(0,BR-1);
     const length=Math.max(1,Math.min(BC,Math.round(BC*brr(.45,1))));
     const start=bri(0,BC-length);
     const delay=Math.min(.028,1.15/length)*brr(.65,1.2);
     const density=clamp(brr(.22,.48)*Math.min(2,num(o.density,1,0,4)),0,.9);
     for(let j=0;j<length;j++){
       const c=reverse?start+length-1-j:start+j;
       const col=columns[Math.floor(index/12)][c];
       if(col.busy>time||(col.wordUntil||0)>time)continue;
       repunchCell(index,c,br()<density,j*delay);
     }
   }
   for(const {col,end} of touched.values()){
     col.busy=Math.max(col.busy,end);
     col.ready=Math.max(col.ready,end+brr(.15,.8));
   }
   if(changed){
     waveLog.push({time,type:vertical?"column":"row",index,changed});
     if(waveLog.length>100)waveLog.shift();
   }
   patchPace=1;
   return changed>0;
 }

 function nextInterval(){
   // Exponential waits with a changing rate; no fixed base interval.
   const exponential=-Math.log(1-br());
   const mean=.23;
   return clamp(mean*exponential,.025,1.4);
 }

 function update(dt){
   if(!cells.length||!(dt>0))return;
   let remaining=Math.min(dt,2)*num(o.speed,1,0,10);
   // Bound work after a suspended tab or a long manual step.
   while(remaining>1e-9){
     const step=Math.min(remaining,.1);
     remaining-=step;time+=step;
     let guard=0;
     const ratio=clamp(BC*BR/(64*36),.08,12);
     if(time>=nextMood){
       const mood=bw([["calm",22],["normal",43],["active",35]]);
       if(mood==="calm"){moodRate=brr(.4,.7);moodSpeed=brr(.65,.85);}
       else if(mood==="normal"){moodRate=brr(.85,1.2);moodSpeed=brr(.85,1.2);}
       else{moodRate=brr(1.4,2.1);moodSpeed=brr(1.15,1.55);pendingBurst=bri(1,4);}
       nextMood=time+.7*(-Math.log(1-br()))*2.2+brr(.3,1.2);
     }
     const activity=num(o.activity,1.85,0,4);
     while(activity>0&&time>=nextPatch&&guard++<8){
       patchPace=moodSpeed*brr(.78,1.28);
       const ok=startPatch();
       // Very small fields still need occasional changes; scale large fields up.
       const scale=activity*moodRate*ratio;
       let wait=nextInterval()/scale;
       if(!ok)wait=.12/Math.max(1,ratio)+br()*.16;
       else if(pendingBurst>0){pendingBurst--;wait=Math.min(wait,brr(.03,.13)/Math.max(.5,ratio));}
       nextPatch=time+wait;
     }
     patchPace=1;
     if(guard>=8)nextPatch=time+.1;
     if(time>=nextWave){
       const wf=num(o.waveFrequency,1,0,4);
       if(wf>0&&activity>0){
         startWave();
         // Occasionally a second wave follows the first.
         if(br()<.3)pendingBurst=Math.max(pendingBurst,1);
       }
       const mean=4.2/Math.max(.001,wf);
       nextWave=time+(wf>0?1.1/Math.sqrt(Math.max(1,wf))+mean*.74*(-Math.log(1-br())):1);
     }
   }
   for(const row of cells)for(const cell of row){
     for(let k=cell.pulses.length-1;k>=0;k--){
       const p=cell.pulses[k];
       if(time>=p.exit+p.outDur)cell.pulses.splice(k,1);
     }
   }
 }

 function cardPath(c){
   const inset=Math.min(8.5,W/8,H/8);
   const x=inset,y=inset,w=W-2*inset,h=H-2*inset;
   const k=Math.min(30,W/5,H/4);
   c.beginPath();c.moveTo(x+k,y);c.lineTo(x+w,y);c.lineTo(x+w,y+h);
   c.lineTo(x,y+h);c.lineTo(x,y+k);c.closePath();
 }
 function resetContext(c,cv){
   c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation="source-over";
   c.clearRect(0,0,cv.width,cv.height);
   c.setTransform(RX,0,0,RY,0,0);
 }
 function syncSize(cv){
   if(cv.width!==canvas.width)cv.width=canvas.width;
   if(cv.height!==canvas.height)cv.height=canvas.height;
 }
 function draw(){
   if(destroyed||!W||!H)return api;
   const opacity=clamp(num(o.opacity,1),0,1);
   let c=ctx;
   if(opacity<1){syncSize(layer);c=layer.getContext("2d");}
   resetContext(c,c.canvas);

   if(dirty){
     syncSize(staticCache);
     const s=staticCache.getContext("2d");
     resetContext(s,staticCache);
     s.save();cardPath(s);s.clip();
     s.fillStyle=C.empty;s.beginPath();
     const unit=Math.min(BPX,BPY),gw=unit*2/19,gh=unit*3/19;
     for(let r=0;r<BR;r++)for(let col=0;col<BC;col++){
       if(r===0&&col===0)continue;
       s.rect(BGX+(col+.5)*BPX-gw/2,BGY+(r+.5)*BPY-gh/2,gw,gh);
     }
     s.fill();s.restore();
     if(o.border){s.strokeStyle=C.border;s.lineWidth=1;cardPath(s);s.stroke();}
     dirty=false;
   }
   c.save();c.setTransform(1,0,0,1,0,0);c.drawImage(staticCache,0,0);c.restore();

   c.save();cardPath(c);c.clip();
   const groups=new Map();
   const unit=Math.min(BPX,BPY)/19;
   for(let r=0;r<BR;r++){
     const row=cells[r];
     for(let col=0;col<BC;col++){
       const pulses=row[col].pulses;
       for(let k=0;k<pulses.length;k++){
         const p=pulses[k];
         if(time<p.enter||time>=p.exit+p.outDur)continue;
         let dx=0,a=1;
         if(time<p.enter+p.inDur){
           const u=(time-p.enter)/p.inDur;
           const e=p.long?1-Math.pow(1-u,1.65):1-Math.pow(1-u,3);
           dx=p.from*p.dist*(1-e);a=Math.min(1,u*(p.long?5:1.8));
         }else if(time>=p.exit){
           const u=(time-p.exit)/p.outDur;
           const e=p.longOut?u*(.65+.35*u):u*u*(3-2*u);
           dx=p.to*(p.outDist===undefined?p.dist:p.outDist)*e;
           a=p.longOut?1-u*u*u:1-u*u;
         }
         const color=p.word?C.word:C.slots[p.tone%C.slots.length];
         const x=BGX+(col+.5)*BPX+dx*unit-SW/2;
         const y=BGY+(r+.5)*BPY-SH/2;
         if(a===1){
           let path=groups.get(color);
           if(!path){path=new Path2D();groups.set(color,path);}
           path.rect(x,y,SW,SH);
         }else{
           c.globalAlpha=a;c.fillStyle=color;c.fillRect(x,y,SW,SH);
         }
       }
     }
   }
   c.globalAlpha=1;
   for(const [color,path] of groups){c.fillStyle=color;c.fill(path);}
   c.restore();

   if(o.clearings&&o.clearings.length){
     c.globalCompositeOperation="destination-out";
     for(const q of o.clearings){
       if(!(q.rx>0&&q.ry>0))continue;
       const strength=clamp(q.strength==null?.48:q.strength,0,1);
       c.save();c.translate(q.x,q.y);c.scale(q.rx,q.ry);
       const g=c.createRadialGradient(0,0,0,0,0,1);
       g.addColorStop(0,"rgba(0,0,0,"+strength+")");
       g.addColorStop(.65,"rgba(0,0,0,"+(strength*.4/.48)+")");
       g.addColorStop(1,"rgba(0,0,0,0)");
       c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
     }
     c.globalCompositeOperation="source-over";
   }
   if(opacity<1){
     resetContext(ctx,canvas);
     ctx.globalAlpha=opacity;ctx.setTransform(1,0,0,1,0,0);
     ctx.drawImage(layer,0,0);ctx.globalAlpha=1;
     ctx.setTransform(RX,0,0,RY,0,0);
   }
   if(!o.transparent){
     ctx.globalCompositeOperation="destination-over";
     ctx.fillStyle=C.background;ctx.fillRect(0,0,W,H);
     ctx.globalCompositeOperation="source-over";
   }
   return api;
 }

 function running(){
   return !destroyed&&!o.manual&&!paused&&!reduced()&&visible&&!document.hidden&&num(o.speed,1)>0;
 }
 function frame(now){
   raf=0;
   if(!running()){last=null;return;}
   if(last===null)last=now;
   const fps=num(o.fps,30,1,120);
   if(lastDraw===null||now-lastDraw>=1000/fps-1){
     const dt=Math.min(.1,Math.max(0,(now-last)/1000));
     last=now;lastDraw=now;
     update(dt);draw();
   }
   raf=root.requestAnimationFrame(frame);
 }
 function sync(){
   if(running()){
     if(!raf){last=null;lastDraw=null;raf=root.requestAnimationFrame(frame);}
   }else if(raf){root.cancelAnimationFrame(raf);raf=0;last=null;}
 }
 function countMoving(){
   let n=0;
   for(const row of cells)for(const cell of row)for(const p of cell.pulses)
     if((time>=p.enter&&time<p.enter+p.inDur)||(time>=p.exit&&time<p.exit+p.outDur))n++;
   return n;
 }
 function settle(){
   // Finish current transitions into a stable, reproducible static field.
   for(const row of cells)for(const cell of row){
     cell.pulses=cell.pulses.filter(p=>p.exit===Infinity);
     for(const p of cell.pulses)p.enter=Math.min(p.enter,time-Math.max(2,p.inDur));
   }
   for(const band of columns)for(const col of band){col.busy=Math.min(col.busy,time);col.ready=Math.max(col.ready,time);}
 }
 function onMotion(){if(reduced()){settle();draw();}sync();}
 function onVisibility(){sync();}

 let ro=null,io=null;
 const api={
   canvas,element:host,
   get options(){return cloneOptions(o);},
   pause(){paused=true;sync();return api;},
   play(){if(!destroyed){paused=false;sync();}return api;},
   render:draw,resize,
   step(dt,render=true){if(!destroyed){update(dt);if(render)draw();}return api;},
   reset(nextSeed=seed){
     if(destroyed)return api;
     seed=seedValue(nextSeed);br=rngFrom(seed);
     if(BC&&BR)init(false);
     draw();sync();return api;
   },
   setTheme(theme,palette){
     const patch={theme};
     if(palette!==undefined)patch.colors=palette;
     else if(o.colors)patch.colors=null;
     return api.setOptions(patch);
   },
   setOptions(patch={}){
     if(destroyed)return api;
     const prev=o;
     o=cloneOptions({...o,...patch});
     if("theme" in patch||"colors" in patch)colors();
     if("words" in patch)normalizeWords();
     const gridChange=["cols","rows","slotSize","padding"].some(k=>k in patch&&JSON.stringify(prev[k])!==JSON.stringify(o[k]));
     if("seed" in patch){
       seed=seedValue(o.seed);br=rngFrom(seed);if(BC&&BR)init(false);
     }else if("density" in patch&&prev.density!==o.density&&BC&&BR){
       init(false);
     }
     if(gridChange){cells=[];columns=[];}
     dirty=true;
     resize(true);
     if(reduced()){settle();draw();}
     sync();return api;
   },
   inspect(){
     let active=0;
     for(const row of cells)for(const cell of row)for(const p of cell.pulses)
       if(time>=p.enter&&time<p.exit+p.outDur)active++;
     return {time,seed,cols:BC,rows:BR,width:W,height:H,active,positions:BC*BR,
       words:wordLog.map(w=>({...w})),waves:waveLog.map(w=>({...w})),
       moving:countMoving(),running:running(),visible,reducedMotion:reduced(),paused};
   },
   destroy(){
     if(destroyed)return;
     destroyed=true;
     if(raf)root.cancelAnimationFrame(raf);
     ro&&ro.disconnect();io&&io.disconnect();
     document.removeEventListener("visibilitychange",onVisibility);
     root.removeEventListener("resize",onResize);
     if(motion){if(motion.removeEventListener)motion.removeEventListener("change",onMotion);else if(motion.removeListener)motion.removeListener(onMotion);}
     instances.delete(host);
     if(!isCanvas){
       canvas.remove();host.style.position=saved.position;host.style.isolation=saved.isolation;
     }else{
       for(const k of ["width","height"]){if(saved[k]===null)canvas.removeAttribute(k);else canvas.setAttribute(k,saved[k]);}
       if(saved.aria===null)canvas.removeAttribute("aria-hidden");else canvas.setAttribute("aria-hidden",saved.aria);
     }
     staticCache.width=staticCache.height=layer.width=layer.height=0;
   }
 };
 function onResize(){resize();}
 o.density=num(Number(o.density),1,0,4);
 normalizeWords();colors();
 instances.set(host,api);
 resize(true);
 if(root.ResizeObserver){ro=new ResizeObserver(()=>resize());ro.observe(host);}
 root.addEventListener("resize",onResize);
 if(root.IntersectionObserver){
   io=new IntersectionObserver(entries=>{
     visible=entries[entries.length-1].isIntersecting;
     sync();
   });
   io.observe(host);
 }
 document.addEventListener("visibilitychange",onVisibility);
 if(motion){if(motion.addEventListener)motion.addEventListener("change",onMotion);else if(motion.addListener)motion.addListener(onMotion);}
 sync();
 return api;
}

function mountAll(scope=document){
 const result=[];
 for(const el of scope.querySelectorAll("[data-slot-field]")){
   try{
     const raw=el.getAttribute("data-slot-field");
     const options=raw&&raw.trim()?JSON.parse(raw):{};
     result.push(mount(el,options));
   }catch(err){console.error("SlotField:",err);}
 }
 return result;
}
const SlotField={mount,mountAll,encode,rows:ROWS.slice(),defaultWords:DEFAULT_WORDS.slice(),themes:THEMES,
 defaults:cloneOptions(DEFAULTS)};
root.SlotField=SlotField;
if(typeof document!=="undefined"){
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",()=>mountAll(),{once:true});
 else mountAll();
}
})(typeof globalThis!=="undefined"?globalThis:window);
