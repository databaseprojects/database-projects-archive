(() => {
"use strict";
const DATA = {"width":512.72,"height":318.0,"bands":[{"y":0.0,"h":190.1},{"y":197.5,"h":120.5}],"letters":[{"ch":"D","line":0,"d":"M60.75 147.30H45.00V47.30H60.75Q65.02 47.30 69.53 47.71Q74.04 48.12 78.23 49.82Q82.41 51.52 85.75 55.29Q89.09 59.07 91.05 65.71Q93.01 72.36 93.01 82.78V111.82Q93.01 122.24 91.05 128.92Q89.09 135.59 85.75 139.37Q82.41 143.14 78.23 144.81Q74.04 146.48 69.53 146.89Q65.02 147.30 60.75 147.30ZM60.16 58.83V135.77H63.44Q68.95 135.77 71.90 133.78Q74.86 131.78 76.00 126.63Q77.14 121.48 77.14 112.11V82.49Q77.14 73.06 76.00 67.94Q74.86 62.82 71.90 60.82Q68.95 58.83 63.44 58.83Z","x0":45.0,"x1":93.00936768149883,"cx":69.00468384074941,"code":["12","4"]},{"ch":"A","line":0,"d":"M117.72 47.30H134.81L153.49 147.30H138.27L135.52 129.38H117.01L114.38 147.30H99.10ZM133.76 117.97 126.62 67.91H125.97L118.77 117.97Z","x0":99.09836065573771,"x1":153.4894613583138,"cx":126.29391100702576,"code":["12","1"]},{"ch":"T","line":0,"d":"M166.72 59.24H150.62V47.30H197.93V59.24H181.89V147.30H166.72Z","x0":150.62060889929742,"x1":197.9274004683841,"cx":174.27400468384076,"code":["0","3"]},{"ch":"A","line":0,"d":"M213.74 47.30H230.83L249.51 147.30H234.29L231.53 129.38H213.03L210.40 147.30H195.12ZM229.78 117.97 222.63 67.91H221.99L214.79 117.97Z","x0":195.11709601873537,"x1":249.5081967213115,"cx":222.31264637002343,"code":["12","1"]},{"ch":"B","line":0,"d":"M258.58 47.30H273.92Q279.02 47.30 284.46 47.94Q289.91 48.59 294.59 50.78Q299.27 52.98 302.17 57.55Q305.07 62.11 305.07 69.96V74.82Q305.07 82.78 301.29 87.79Q297.52 92.79 292.89 94.49V94.96Q299.68 97.65 303.20 102.69Q306.71 107.72 306.71 116.62V121.71Q306.71 129.85 304.10 134.92Q301.50 139.98 296.99 142.67Q292.48 145.37 286.69 146.33Q280.89 147.30 274.51 147.30H258.58ZM276.38 90.10Q282.47 90.10 286.10 87.08Q289.73 84.07 289.73 77.04V72.94Q289.73 65.98 286.80 62.17Q283.88 58.37 276.38 58.37H273.75V90.10ZM277.79 136.23Q283.88 136.23 287.48 133.22Q291.08 130.20 291.08 123.18V115.39Q291.08 108.37 288.18 104.59Q285.28 100.81 277.79 100.81H273.75V136.23Z","x0":258.58313817330213,"x1":306.7096018735363,"cx":282.6463700234192,"code":["12","2"]},{"ch":"A","line":0,"d":"M330.07 47.30H347.17L365.84 147.30H350.62L347.87 129.38H329.37L326.73 147.30H311.45ZM346.11 117.97 338.97 67.91H338.33L331.12 117.97Z","x0":311.4519906323185,"x1":365.8430913348946,"cx":338.6475409836065,"code":["12","1"]},{"ch":"S","line":0,"d":"M369.94 127.04Q369.94 123.82 370.32 121.07Q370.70 118.32 371.46 115.22H383.23V119.67Q383.23 127.74 385.69 132.05Q388.15 136.35 393.24 136.35Q402.03 136.35 402.03 127.74Q402.03 124.41 400.59 120.72Q399.16 117.03 395.00 111.70L379.19 91.86Q375.04 86.47 372.72 81.08Q370.41 75.70 370.41 69.08Q370.41 59.13 376.59 52.77Q382.76 46.42 393.71 46.42Q402.55 46.42 407.59 49.61Q412.62 52.80 414.70 57.66Q416.78 62.52 416.78 67.62Q416.78 70.84 416.28 73.56Q415.78 76.28 415.14 79.56H403.43V74.76Q403.43 66.86 400.91 62.58Q398.40 58.31 393.71 58.31Q389.44 58.31 387.24 60.68Q385.05 63.05 385.05 67.03Q385.05 70.43 386.45 73.21Q387.86 75.99 390.02 78.92L407.65 101.28Q412.51 107.55 415.05 113.20Q417.60 118.85 417.60 125.75Q417.60 136.12 410.98 142.18Q404.37 148.24 393.36 148.24Q384.34 148.24 379.22 145.16Q374.10 142.09 372.02 137.23Q369.94 132.37 369.94 127.04Z","x0":369.94145199063234,"x1":417.5995316159251,"cx":393.77049180327873,"code":["0","2"]},{"ch":"E","line":0,"d":"M429.48 47.30H467.72V59.24H444.65V89.16H462.74V101.11H444.65V135.36H467.72V147.30H429.48Z","x0":429.4847775175644,"x1":467.7166276346604,"cx":448.60070257611244,"code":["12","5"]},{"ch":"P","line":1,"d":"M76.86 249.94Q76.86 253.95 74.98 256.66Q73.11 259.37 69.82 260.75Q66.54 262.12 62.20 262.12H53.63Q53.07 262.12 53.07 262.68V276.99Q53.07 278.10 51.86 278.10H45.99Q45.43 278.10 45.22 277.87Q45.00 277.64 45.00 277.14V238.54Q45.00 237.60 45.80 237.60H61.26Q65.64 237.60 69.18 238.90Q72.71 240.21 74.78 242.94Q76.86 245.66 76.86 249.94ZM68.59 249.78Q68.59 247.56 67.62 246.16Q66.65 244.77 64.89 244.12Q63.14 243.47 60.81 243.47H53.99Q53.07 243.47 53.07 244.30V255.34Q53.07 256.26 53.76 256.26H61.16Q64.56 256.26 66.57 254.61Q68.59 252.96 68.59 249.78Z","x0":45.0,"x1":76.85554245283018,"cx":60.92777122641509,"code":["11","7"]},{"ch":"R","line":1,"d":"M135.67 276.78Q135.87 277.30 135.64 277.70Q135.42 278.10 134.93 278.10H128.30Q127.49 278.10 127.19 277.24L120.91 261.30Q120.63 260.57 119.46 260.57H112.89Q112.51 260.57 112.37 260.78Q112.23 260.99 112.23 261.17V276.95Q112.23 278.10 110.98 278.10H105.20Q104.60 278.10 104.38 277.86Q104.16 277.61 104.16 277.12V238.54Q104.16 237.60 104.96 237.60H121.38Q128.41 237.60 132.30 240.40Q136.19 243.20 136.19 248.50Q136.19 251.40 135.10 253.57Q134.02 255.75 132.28 257.13Q130.54 258.52 128.54 259.20Q128.09 259.34 128.32 259.95L135.67 276.78ZM120.27 255.04Q123.99 255.04 125.91 253.56Q127.83 252.09 127.83 249.10Q127.83 246.09 125.97 244.60Q124.11 243.10 120.89 243.10H113.20Q112.23 243.10 112.23 243.90V254.18Q112.23 255.04 112.92 255.04H120.27Z","x0":104.16437600210205,"x1":136.18707647380018,"cx":120.17572623795111,"code":["11","9"]},{"ch":"O","line":1,"d":"M179.90 278.65Q174.28 278.65 170.18 276.19Q166.08 273.74 163.87 269.11Q161.66 264.47 161.66 258.01Q161.66 251.46 163.91 246.77Q166.17 242.07 170.27 239.56Q174.36 237.05 179.93 237.05Q185.49 237.05 189.56 239.56Q193.63 242.07 195.85 246.74Q198.08 251.41 198.08 257.96Q198.08 264.43 195.87 269.05Q193.66 273.68 189.58 276.16Q185.49 278.65 179.90 278.65ZM179.95 272.85Q184.91 272.85 187.27 269.32Q189.63 265.80 189.63 258.05Q189.63 250.14 187.23 246.46Q184.83 242.79 179.93 242.79Q174.97 242.79 172.54 246.47Q170.11 250.16 170.11 258.05Q170.11 265.77 172.52 269.31Q174.93 272.85 179.95 272.85Z","x0":161.66058320366497,"x1":198.08056298803155,"cx":179.87057309584827,"code":["11","6"]},{"ch":"J","line":1,"d":"M240.43 268.15Q240.43 273.62 237.88 276.14Q235.33 278.65 229.99 278.65Q228.06 278.65 226.43 278.30Q224.79 277.96 223.63 277.68Q223.06 277.54 222.79 277.20Q222.53 276.86 222.58 276.15L223.07 271.90Q223.16 270.94 224.00 271.10Q224.75 271.30 225.63 271.61Q226.51 271.92 227.89 271.92Q230.19 271.92 231.28 270.67Q232.36 269.43 232.36 266.19V238.52Q232.36 237.60 233.16 237.60H239.68Q240.43 237.60 240.43 238.48V268.15Z","x0":222.57253350897287,"x1":240.42679545913632,"cx":231.4996644840546,"code":["11","1"]},{"ch":"E","line":1,"d":"M269.43 238.54Q269.43 237.60 270.23 237.60H296.72Q297.44 237.60 297.44 238.41V242.59Q297.44 243.59 296.45 243.59H278.42Q277.50 243.59 277.50 244.39V253.95Q277.50 254.76 278.27 254.76H290.69Q291.51 254.76 291.51 255.54V259.97Q291.51 260.28 291.35 260.47Q291.19 260.66 290.76 260.66H278.21Q277.50 260.66 277.50 261.30V271.46Q277.50 272.11 278.08 272.11H297.21Q298.07 272.11 298.07 272.86V277.26Q298.07 277.63 297.87 277.86Q297.66 278.10 297.17 278.10H270.47Q269.43 278.10 269.43 277.09V238.54Z","x0":269.43108891406854,"x1":298.0731037388664,"cx":283.7520963264675,"code":["12","5"]},{"ch":"C","line":1,"d":"M339.87 237.05Q342.90 237.05 345.58 237.96Q348.26 238.86 350.38 240.47Q352.51 242.08 353.87 244.20Q355.23 246.33 355.63 248.80Q355.81 249.54 355.68 249.76Q355.55 249.98 355.12 250.04L348.88 250.47Q348.47 250.50 348.35 250.31Q348.22 250.12 348.13 249.72Q347.48 246.67 345.46 244.73Q343.45 242.79 340.10 242.79Q335.47 242.79 332.90 246.39Q330.33 250.00 330.33 257.74Q330.33 265.39 332.81 269.00Q335.28 272.61 340.26 272.61Q343.66 272.61 346.06 270.93Q348.46 269.25 349.97 265.34Q350.17 264.90 350.97 265.04L355.62 266.05Q355.83 266.11 356.02 266.33Q356.22 266.55 356.10 267.23Q355.77 268.51 354.94 270.04Q354.11 271.57 352.80 273.09Q351.49 274.61 349.62 275.87Q347.75 277.13 345.34 277.89Q342.93 278.65 339.95 278.65Q334.37 278.65 330.31 276.03Q326.24 273.42 324.06 268.68Q321.88 263.95 321.88 257.61Q321.88 251.26 324.06 246.65Q326.24 242.05 330.29 239.55Q334.33 237.05 339.87 237.05Z","x0":321.87503028005204,"x1":356.14458655794516,"cx":339.0098084189986,"code":["12","3"]},{"ch":"T","line":1,"d":"M379.80 238.47Q379.80 238.07 380.02 237.84Q380.24 237.60 380.74 237.60H411.39Q411.89 237.60 412.11 237.84Q412.33 238.07 412.33 238.47V242.75Q412.33 243.50 411.46 243.50H400.94Q400.33 243.50 400.33 244.02V277.19Q400.33 278.10 399.54 278.10H393.06Q392.27 278.10 392.27 277.25V244.14Q392.27 243.50 391.69 243.50H380.70Q379.80 243.50 379.80 242.75Z","x0":379.8010723872753,"x1":412.32865830371736,"cx":396.06486534549634,"code":["0","3"]},{"ch":"S","line":1,"d":"M460.92 246.46Q459.66 245.01 457.73 243.91Q455.80 242.82 452.48 242.82Q448.81 242.82 446.90 244.25Q444.98 245.68 444.98 248.04Q444.98 248.77 445.34 249.65Q445.70 250.54 446.77 251.39Q447.83 252.23 449.86 252.90L458.25 255.41Q463.26 256.88 465.49 259.79Q467.72 262.70 467.72 266.57Q467.72 270.30 465.81 273.01Q463.91 275.73 460.42 277.19Q456.92 278.65 452.07 278.65Q448.51 278.65 445.41 277.82Q442.32 276.99 439.95 275.42Q437.59 273.86 436.13 271.66Q435.85 271.20 435.92 270.86Q435.99 270.53 436.46 270.17L439.89 267.79Q440.51 267.40 440.88 267.44Q441.25 267.49 441.53 267.86Q442.87 269.57 444.22 270.71Q445.56 271.85 447.31 272.38Q449.06 272.91 451.54 272.91Q455.36 272.91 457.67 271.64Q459.99 270.37 459.99 267.60Q459.99 266.51 459.52 265.62Q459.06 264.72 457.97 263.96Q456.89 263.21 454.90 262.55L446.63 260.03Q443.50 259.07 441.43 257.39Q439.36 255.71 438.34 253.54Q437.31 251.37 437.31 249.01Q437.31 245.51 439.17 242.81Q441.03 240.12 444.40 238.59Q447.78 237.05 452.31 237.05Q455.28 237.05 457.86 237.74Q460.44 238.43 462.54 239.68Q464.65 240.93 466.03 242.66Q466.25 242.95 466.35 243.26Q466.45 243.58 466.03 243.92L462.16 246.82Q461.85 247.05 461.61 246.96Q461.38 246.88 460.92 246.46Z","x0":435.90800437240824,"x1":467.7166276346604,"cx":451.8123160035343,"code":["0","2"]}],"rejects":[{"ch":"R","line":1,"d":"M 149.41 276.78 Q 149.61 277.30 149.38 277.70 Q 149.16 278.10 148.67 278.10 H 142.04 Q 141.23 278.10 140.93 277.24 L 134.65 261.30 Q 134.37 260.57 133.20 260.57 H 126.63 Q 126.25 260.57 126.11 260.78 Q 125.97 260.99 125.97 261.17 V 276.95 Q 125.97 278.10 124.72 278.10 H 118.94 Q 118.34 278.10 118.12 277.86 Q 117.90 277.61 117.90 277.12 V 238.54 Q 117.90 237.60 118.70 237.60 H 135.12 Q 142.15 237.60 146.04 240.40 Q 149.93 243.20 149.93 248.50 Q 149.93 251.40 148.84 253.57 Q 147.76 255.75 146.02 257.13 Q 144.28 258.52 142.28 259.20 Q 141.83 259.34 142.06 259.95 L 149.41 276.78 Z M 134.01 255.04 Q 137.73 255.04 139.65 253.56 Q 141.57 252.09 141.57 249.10 Q 141.57 246.09 139.71 244.60 Q 137.85 243.10 134.63 243.10 H 126.94 Q 125.97 243.10 125.97 243.90 V 254.18 Q 125.97 255.04 126.66 255.04 H 134.01 Z","x0":117.90781821247688,"x1":149.930518684175,"cx":133.91916844832593,"code":["11","9"]},{"ch":"E","line":1,"d":"M 171.93 238.54 Q 171.93 237.60 172.73 237.60 H 199.22 Q 199.94 237.60 199.94 238.41 V 242.59 Q 199.94 243.59 198.95 243.59 H 180.92 Q 180.00 243.59 180.00 244.39 V 253.95 Q 180.00 254.76 180.77 254.76 H 193.19 Q 194.01 254.76 194.01 255.54 V 259.97 Q 194.01 260.28 193.85 260.47 Q 193.69 260.66 193.26 260.66 H 180.71 Q 180.00 260.66 180.00 261.30 V 271.46 Q 180.00 272.11 180.58 272.11 H 199.71 Q 200.57 272.11 200.57 272.86 V 277.26 Q 200.57 277.63 200.37 277.86 Q 200.16 278.10 199.67 278.10 H 172.97 Q 171.93 278.10 171.93 277.09 V 238.54 Z","x0":171.930518684175,"x1":200.57253350897287,"cx":186.25152609657394,"code":["12","5"]}],"rows":["12","11","0","1","2","3","4","5","6","7","8","9"]};
const ROWS = ["12","11","0","1","2","3","4","5","6","7","8","9"];
const W=1280,H=720;
const canvas=document.getElementById("stage");
const ctx=canvas.getContext("2d",{alpha:true});
let R=1;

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
const seedQuery=new URLSearchParams(location.search);
function parseSeed(value){
 if(/^-?\d+$/.test(value))return Number(value)>>>0;
 let h=2166136261;for(let i=0;i<value.length;i++){h^=value.charCodeAt(i);h=Math.imul(h,16777619);}return h>>>0;
}
let seed=seedQuery.has("seed")?parseSeed(seedQuery.get("seed")):((window.crypto&&crypto.getRandomValues)?crypto.getRandomValues(new Uint32Array(1))[0]:Date.now());
let random=rngFrom(seed);
const rr=(a,b)=>a+(b-a)*random();
const ri=(a,b)=>Math.floor(rr(a,b+1));
const pick=a=>a[Math.floor(random()*a.length)];
function shuffle(a){a=a.slice();for(let i=a.length-1;i>0;i--){const j=ri(0,i);[a[i],a[j]]=[a[j],a[i]];}return a;}

const LW=DATA.width,LH=DATA.height;
const scale=1000/LW;
const LX=Math.round((W-LW*scale)/2);
let LY=0;
// The only layout is the tight lockup, with a 30-unit gap between the lines.
const LOCKUP={gap:30,topCodeBelow:5,bottomCodeAbove:15};
const DB_TOP=47.3,DB_BOTTOM=147.3,PR_TOP=237.6,PR_BOTTOM=278.1;
let codeGeometry=[],bottomShift=0;
const letters=DATA.letters.map(l=>({...l}));
const rejectLetters=DATA.rejects.map(l=>({...l}));
function shiftedPath(d,dx,dy){
 const out=new Path2D();
 out.addPath(new Path2D(d),new DOMMatrix([1,0,0,1,dx,dy]));
 return out;
}
function configureLockup(){
 const cfg=LOCKUP;
 bottomShift=DB_BOTTOM+cfg.gap-PR_TOP;
 const bottom=PR_BOTTOM+bottomShift;
 LY=Math.round(H/2-(DB_TOP+bottom)/2*scale);
 for(const l of [...letters,...rejectLetters]){
   const dy=l.line?bottomShift:0;
   l.dy=dy;l.path=shiftedPath(l.d,0,dy);
 }
 codeGeometry=DATA.originalBands.map((b,i)=>{
   const originalTop=b.y+(i===0?17:12);
   const originalBottom=b.y+b.h-(i===0?17:12);
   const height=originalBottom-originalTop;
   const pitch=height/12;
   // Preserve the original punch sizes and spacing between the code bands.
   const top=i===0?DB_BOTTOM+cfg.topCodeBelow-height:PR_TOP+bottomShift-cfg.bottomCodeAbove;
   const h=pitch*(i===0?1.30:1.35);
   return {top,bottom:top+height,pitch,h,w:h/2.5};
 });
 DATA.bands=codeGeometry.map((g,i)=>{
   const a=Math.min(g.top,i===0?DB_TOP:PR_TOP+bottomShift);
   const b=Math.max(g.bottom,i===0?DB_BOTTOM:PR_BOTTOM+bottomShift);
   return {y:a,h:b-a};
 });
}
DATA.originalBands=DATA.bands.map(b=>({...b}));
configureLockup();

function makeLayer(){
 const c=document.createElement("canvas");c.width=W;c.height=H;
 return {c,x:c.getContext("2d")};
}
const base=makeLayer(), sliced=makeLayer(), red=makeLayer(),green=makeLayer(),blue=makeLayer(),tiny=makeLayer();
const layers=[base,sliced,red,green,blue,tiny];

function resize(forceCapture=false){
 const dpr=forceCapture?1:Math.min(window.devicePixelRatio||1,2);
 const fit=Math.min(window.innerWidth/W,window.innerHeight/H);
 R=forceCapture?1:Math.max(1,Math.min(2,fit*dpr));
 for(const c of [canvas,...layers.map(l=>l.c)]){
   c.width=Math.round(W*R);c.height=Math.round(H*R);
 }
 canvas.style.width=Math.round(W*fit)+"px";
 canvas.style.height=Math.round(H*fit)+"px";
 if(typeof field!=="undefined"&&field)field.setOptions({pixelRatio:canvas.width/W});
}
function resetLayer(l){
 l.x.setTransform(1,0,0,1,0,0);
 l.x.globalAlpha=1;l.x.globalCompositeOperation="source-over";
 l.x.clearRect(0,0,l.c.width,l.c.height);
 l.x.setTransform(R,0,0,R,0,0);
}
function begin(c){c.setTransform(R,0,0,R,0,0);c.globalAlpha=1;c.globalCompositeOperation="source-over";}


// Theme colours live in CSS so the same animation can sit on either page colour.
const params=new URLSearchParams(location.search);
let theme="light";
let transparent=true;
let C={};

let time=0;
let bgSeed=(seed^0x9e3779b9)>>>0;
function weighted(items,rnd=random){
 let total=0;for(const it of items)total+=it[1];
 let u=rnd()*total;
 for(const it of items){u-=it[1];if(u<0)return it[0];}
 return items[items.length-1][0];
}
const hollerith=SlotField.encode;
const bgLayer=makeLayer(),halo=makeLayer(),haloSliced=makeLayer();
layers.push(bgLayer,halo,haloSliced);
const letterScratch=makeLayer(),letterColour=makeLayer(),fx=makeLayer(),fx2=makeLayer(),fx3=makeLayer();
layers.push(letterScratch,letterColour,fx,fx2,fx3);
let field=null;
function fieldColors(){
 return {background:C.bg,slots:C.slots,word:C.word,empty:C.empty,border:C.border};
}
function fieldClearings(){
 const top=LY+(DB_TOP+DB_BOTTOM)/2*scale;
 const bottom=LY+(PR_TOP+PR_BOTTOM+2*bottomShift)/2*scale;
 return [
  {x:W/2,y:top,rx:500,ry:180,strength:.48},
  {x:W/2,y:bottom,rx:500,ry:135,strength:.48}
 ];
}
function initBackground(){
 if(field){field.reset(bgSeed);return;}
 field=SlotField.mount(bgLayer.c,{
   theme,colors:fieldColors(),transparent:true,manual:true,
   width:W,height:H,pixelRatio:bgLayer.c.width/W,
   cols:64,rows:36,padding:{x:32,y:18},
   seed:bgSeed,clearings:fieldClearings()
 });
}
function updateBackground(dt){field.step(dt,false);}
function drawBackground(){
 field.render();
 begin(ctx);
 ctx.clearRect(0,0,W,H);
 if(!transparent){ctx.fillStyle=C.bg;ctx.fillRect(0,0,W,H);}
 ctx.imageSmoothingEnabled=false;
}

// Code geometry follows the tight lockup.
function drawCode(c,l){
 const g=codeGeometry[l.line];
 const cx=l.cx;
 const punched=new Set(l.code.map(v=>ROWS.indexOf(v)));
 c.fillStyle=C.guide;
 for(let r=0;r<12;r++){
   if(punched.has(r))continue;
   const cy=g.top+(r+.5)*g.pitch;
   const collides=[...punched].some(p=>Math.abs(p-r)*g.pitch < g.h/2+2.1);
   if(!collides)c.fillRect(cx-g.w*.22,cy-g.pitch*.17,g.w*.44,g.pitch*.34);
 }
 c.fillStyle=C.ink;
 for(const r of punched){
   const cy=g.top+(r+.5)*g.pitch;
   c.fillRect(cx-g.w/2,cy-g.h/2,g.w,g.h);
 }
}


function holdState(){return {kind:"hold",code:Array(16).fill(false),rgb:null,slices:[],tears:[],splits:[]};}

function glitchState(intensity,coverage,keep=null){
 const code=Array(16).fill(false);
 const order=keep||shuffle([...Array(16).keys()]);
 const n=Math.round(Math.max(0,Math.min(1,coverage))*16);
 for(let i=0;i<n;i++)code[order[i]]=true;
 const sign=()=>random()<.5?-1:1;
 const s={kind:"glitch",code,rgb:[sign()*ri(2,Math.round(4+10*intensity)),pick([0,0,0,-1,1,2])],slices:[],tears:[],splits:[]};
 const count=ri(2,3+Math.round(4*intensity));
 const candidates=[];
 for(let i=0;i<count;i++){
   const h=ri(4,Math.round(10+27*intensity));
   const y=ri(LY,LY+Math.round(LH*scale)-h);
   candidates.push({y,h,dx:sign()*ri(8,Math.round(22+100*intensity))});
 }
 candidates.sort((a,b)=>a.y-b.y);
 let end=-1;
 for(const c of candidates){if(c.y>=end){s.slices.push(c);end=c.y+c.h;}}
 const tears=ri(1,2+Math.round(3*intensity));
 for(let i=0;i<tears;i++){
   const l=pick(letters),b=DATA.bands[l.line];
   s.tears.push({
     x:LX+(l.cx-rr(24,38))*scale,
     y:LY+(b.y+rr(.08,.65)*b.h)*scale,
     w:rr(45,145),h:rr(9,32),
     dx:sign()*rr(8,35+40*intensity),
     dy:pick([-3,0,0,2,4]),
     block:pick([4,6,8,10])
   });
 }
 // Some letters break midway between type and code.
 const partial=shuffle([...Array(16).keys()]).slice(0,intensity>.45?ri(1,3):ri(0,1));
 for(const i of partial)s.splits.push({i,at:rr(.3,.7),flip:random()<.5});
 // Change the character of each disturbance while retaining the original effects.
 const effect=weighted([["combined",55],["chromatic",12],["sliced",14],["torn",9],["chromatic-sliced",10]]);
 if(effect==="chromatic"){s.slices=[];s.tears=[];}
 if(effect==="sliced"){s.rgb=null;s.tears=[];}
 if(effect==="torn"){s.slices=[];}
 if(effect==="chromatic-sliced"){s.tears=[];}
 s.effect=effect;
 s.kind=coverage>=.99?"code":"glitch";
 if(coverage>=.99)s.splits=[];
 return s;
}

let timeline=[];
let current=holdState();
let queuedUntil=0;
let mode="live";
let eventCount=0;
let recentEvents=[];
const ALL=[...Array(16).keys()];
const NONE=()=>Array(16).fill(false);
const maskOf=(order,n)=>{const m=NONE();for(let i=0;i<Math.min(n,order.length);i++)m[order[i]]=true;return m;};

function letterOrder(){
 const type=weighted([["random",38],["scan",17],["cluster",17],["line",18],["alternate",10]]);
 if(type==="scan"){
   let lines=random()<.5?[[...Array(8).keys()],[8,9,10,11,12,13,14,15]]:[[8,9,10,11,12,13,14,15],[...Array(8).keys()]];
   return lines.flatMap(l=>random()<.5?l.reverse():l);
 }
 if(type==="cluster"){
   const centre=ri(0,15);
   const jitter=ALL.map(()=>random()*2);
   return ALL.slice().sort((a,b)=>(Math.abs(a-centre)+jitter[a])-(Math.abs(b-centre)+jitter[b]));
 }
 if(type==="line"){
   const first=ri(0,1);
   const a=ALL.filter(i=>Math.floor(i/8)===first),b=ALL.filter(i=>Math.floor(i/8)!==first);
   return [...shuffle(a),...shuffle(b)];
 }
 if(type==="alternate"){
   const p=ri(0,1);
   return [...shuffle(ALL.filter(i=>i%2===p)),...shuffle(ALL.filter(i=>i%2!==p))];
 }
 return shuffle(ALL);
}
// Preserve a valid ordering even when the cluster comparator is inconsistent.
function validOrder(o){return o.length===16&&new Set(o).size===16?o:shuffle(ALL);}

function effectFor(intensity,mask){
 const order=[...ALL.filter(i=>mask[i]),...ALL.filter(i=>!mask[i])];
 const s=glitchState(intensity,mask.filter(Boolean).length/16,order);
 s.code=mask.slice();
 return s;
}
function settled(mask){
 const s=holdState();
 s.code=mask.slice();
 const n=mask.filter(Boolean).length;
 s.kind=n===16?"code":n===0?"hold":"mixed";
 s.stable=true;
 return s;
}
function appendHold(duration){timeline.push({s:holdState(),duration});}

// One scheduler controls every normal glitch, code state, micro-twitch and word.
// Durations are seconds. Weights are relative.
const GLITCH_TIMING={
 episodes:[["cluster",62],["single",20],["micro",14],["word",36]],
 clusterSizes:[[2,18],[3,28],[4,30],[5,24]],
 rapidClusterChance:.16,
 // [minimum seconds, maximum seconds, weight]; sampled continuously on a log scale.
 quiet:[[0.6,2.5,12],[2.5,6.0,16],[6.0,13.0,38],[13.0,24.0,24],[24.0,40.0,10]],
 aftershockChance:.72
};
let timingRandom=rngFrom((seed^0x27d4eb2f)>>>0);
const tr=(a=0,b=1)=>a+(b-a)*timingRandom();
const tw=items=>weighted(items,timingRandom);
function logTime(a,b){return a*Math.pow(b/a,timingRandom());}
function timingNormal(){
 return Math.sqrt(-2*Math.log(1-timingRandom()))*Math.cos(2*Math.PI*timingRandom());
}

function codeDuration(){
 // Skewed code holds: most are brief, some linger.
 return Math.max(.28,Math.min(3.2,1.32*Math.exp(.45*timingNormal())));
}
function appendEvent(type=null){
 if(!type){
   const types=[["full",30],["partial",29],["line",15],["stutter",12],["cascade",10],["disturbance",4]];
   type=weighted(types.map(([name,w])=>{
     let weight=w;
     if(recentEvents[recentEvents.length-1]===name)weight*=.35;
     if(recentEvents[recentEvents.length-2]===name)weight*=.75;
     return [name,weight];
   }));
 }
 recentEvents.push(type);if(recentEvents.length>3)recentEvents.shift();
 const flash=(intensity,mask)=>timeline.push({s:effectFor(intensity,mask),duration:rr(.055,.15),event:type});
 const stable=(mask,duration=codeDuration())=>{
   // An occasional brief tremor interrupts a hold without losing the code.
   if(duration>1.25&&random()<.32){
     const first=duration*rr(.35,.65);
     const tremor=effectFor(rr(.15,.4),mask);
     tremor.splits=[];
     timeline.push({s:settled(mask),duration:first,event:type});
     timeline.push({s:tremor,duration:rr(.05,.1),event:type});
     timeline.push({s:settled(mask),duration:duration-first,event:type});
   }else timeline.push({s:settled(mask),duration,event:type});
 };
 const order=validOrder(letterOrder());
 const zero=NONE(),full=Array(16).fill(true);
 let target;
 if(type==="full"||type==="stutter")target=full.slice();
 else if(type==="line"){
   const line=ri(0,1);
   target=ALL.map(i=>Math.floor(i/8)===line);
   if(random()<.55){
     const others=shuffle(ALL.filter(i=>Math.floor(i/8)!==line));
     for(const i of others.slice(0,ri(1,3)))target[i]=true;
   }
 }else if(type==="partial"){
   target=maskOf(order,weighted([[ri(3,5),20],[ri(6,10),55],[ri(11,14),25]]));
 }else if(type==="cascade"){
   target=random()<.65?full.slice():maskOf(order,ri(10,14));
 }else target=zero;

 const chosen=order.filter(i=>target[i]);
 // Use the selected letters in a randomized transition order.
 const trans=random()<.6?chosen.slice():shuffle(chosen);
 const fraction=f=>maskOf(trans,Math.round(f*trans.length));

 flash(rr(.25,.5),fraction(rr(.08,.35)));
 const leads=weighted([[1,40],[2,43],[3,17]]);
 for(let k=1;k<=leads;k++){
   if(type==="disturbance"){
     flash(rr(.45,.95),zero);
   }else if(type==="cascade"){
     flash(rr(.55,.95),fraction(k/(leads+1)));
   }else{
     const f=rr(.3,.95);
     flash(rr(.55,1),random()<.2?maskOf(shuffle(ALL),ri(2,12)):fraction(f));
   }
 }
 if(type!=="disturbance"){
   stable(target,type==="stutter"?codeDuration()*rr(.65,.9):codeDuration());
   if(type==="stutter"){
     const attempts=ri(1,2);
     for(let a=0;a<attempts;a++){
       const flickers=ri(2,4);
       for(let f=0;f<flickers;f++){
         const m=f%2===0?maskOf(shuffle(ALL),ri(0,6)):maskOf(shuffle(ALL),ri(8,15));
         flash(rr(.5,1),m);
       }
       const next=a===attempts-1&&random()<.55?full.slice():maskOf(shuffle(ALL),ri(7,14));
       stable(next,rr(.55,1.25));
       target=next;
     }
   }else if(type==="cascade"||random()<.16){
     // Sometimes the mark changes to a second code pattern before recovering.
     if(type==="cascade"){
       const remaining=shuffle(ALL.filter(i=>target[i]));
       const next=maskOf(remaining,Math.max(3,Math.round(remaining.length*rr(.35,.7))));
       flash(rr(.4,.8),next);
       stable(next,rr(.5,1.05));
       target=next;
     }else{
       const next=target.every(Boolean)?maskOf(shuffle(ALL),ri(5,11)):full.slice();
       flash(rr(.5,.95),next);
       stable(next,rr(.65,1.3));
       target=next;
     }
   }
 }
 const returns=weighted([[0,12],[1,43],[2,33],[3,12]]);
 const back=shuffle(ALL.filter(i=>target[i]));
 for(let k=0;k<returns;k++){
   const f=(returns-k)/(returns+1);
   flash(rr(.25,.75)*(1-k*.2),maskOf(back,Math.round(back.length*f)));
 }
 eventCount++;
 return type;
}
function quietDuration(){
 // Unstable spells sometimes continue with another episode after a short,
 // irregular pause. The number of continuations is itself random.
 if(timingRandom()<GLITCH_TIMING.aftershockChance)return logTime(.35,2.8);
 const choices=GLITCH_TIMING.quiet.map((q,i)=>[i,q[2]]);
 const q=GLITCH_TIMING.quiet[tw(choices)];
 return logTime(q[0],q[1]);
}
function initialDuration(){return logTime(.35,7.5);}

function appendMicro(){
 const count=timingRandom()<.18?2:1;
 const glyphs=Array.from({length:18},()=>({profile:"still",dx:0,dy:0,slice:null,rgb:null,drop:false,duplicate:null}));
 const chosen=shuffle(ALL).slice(0,count);
 for(const i of chosen){
   const sign=timingRandom()<.5?-1:1;
   const g={profile:"mixed",dx:0,dy:0,slice:null,rgb:null,drop:false,duplicate:null};
   const kind=tw([["shift",55],["slice",25],["colour",20]]);
   if(kind==="shift"){
     if(timingRandom()<.75)g.dx=sign*Math.round(tr(2,5));
     else g.dy=sign*Math.round(tr(1,3));
   }else if(kind==="slice"){
     const l=letters[i];
     const top=l.line===0?DB_TOP:PR_TOP+bottomShift;
     const height=l.line===0?100:40.5;
     g.slice={y:top+height*tr(.15,.73),h:height*tr(.12,.28),dx:sign*tr(6,15)};
   }else g.rgb=[sign*tr(3,6),0];
   glyphs[i]=g;
 }
 const state=holdState();
 state.kind="glitch";
 state.micro={frame:0,localFrame:0,glyphs,alpha:1,ghosts:[]};
 timeline.push({s:state,duration:logTime(.065,.23),event:"micro"});
 eventCount++;
}

function appendRapid(){
 const order=shuffle(ALL);
 const n=tw([[0,25],[ri(1,4),40],[ri(5,12),25],[16,10]]);
 const mask=maskOf(order,n);
 const state=effectFor(tr(.35,.95),mask);
 timeline.push({s:state,duration:logTime(.07,.27),event:"rapid"});
 if(timingRandom()<.4){
   const second=effectFor(tr(.25,.7),maskOf(shuffle(ALL),ri(0,6)));
   timeline.push({s:second,duration:logTime(.06,.16),event:"rapid"});
 }
 eventCount++;
}
// Curated letter-switching spellings. Letters remain in their original positions.
// Add or remove words here. Each word must be an in-order subsequence of its line.
// Line 0 is DATABASE; line 1 is PROJECTS.
const WORD_GLITCHES=[
 // After the fast one-time REJECTS, REJECTS recurs as a normal word swap.
 {word:"REJECTS",line:1},
 // DATABASE: D A T A B A S E
 ...["DATA","BASE","ABASE","TABS","TAB","DABS","DAB",
     "ABS","ATE","DB","AS","AT","BE"].map(word=>({word,line:0})),
 // PROJECTS: P R O J E C T S
 ...["PROS","PRO","PROJECT","ROTS","ROT","POTS","POT","POET","POETS",
     "PETS","PET","JETS","JET","PRE","REC","RECS","RECT","ROC",
     "ROE","PECTS","OJECTS","JECTS","ROJECTS"].map(word=>({word,line:1})),
 // Occasional two-line combinations: top comes from DATABASE, bottom from PROJECTS.
 ...[
   ["DATA","PROS"],["BASE","ROTS"],
   ["DATA","ROTS"],["TABS","REC"],["BE","PRO"],
   ["D","P"],["BASE","PROJECT"],["DATA","JETS"]
 ].map(([top,bottom])=>({top,bottom}))
];
WORD_GLITCHES.push({
 word:"19██",line:0,combo:true,top:"19██",bottom:"19██",
 terms:["19██"],hidden:Array(16).fill(true),redactedDate:true
});

// Words are chosen by the same scheduler as all other glitch events.
// Every editable spelling in WORD_GLITCHES appears once in each shuffled cycle.
const WORD_TIMING={
 minDuration:.40,maxDuration:.90,
 earlyBefore:10,
 previewMinGap:2.8,previewMaxGap:3.6
};
function wordMask(word,line){
 const source=line===0?"DATABASE":"PROJECTS";
 const hidden=Array(16).fill(false);
 for(let i=0;i<8;i++)hidden[line*8+i]=true;
 let at=0;
 for(const ch of word){
   const found=source.indexOf(ch,at);
   if(found<0)throw new Error("Cannot spell "+word+" from "+source);
   hidden[line*8+found]=false;at=found+1;
 }
 return hidden;
}
for(const entry of WORD_GLITCHES){
 if(entry.redactedDate)continue;
 if(entry.top!==undefined||entry.bottom!==undefined){
   if(!entry.top||!entry.bottom)throw new Error("A combination needs both top and bottom words");
   const top=wordMask(entry.top,0),bottom=wordMask(entry.bottom,1);
   entry.hidden=top.slice(0,8).concat(bottom.slice(8));
   entry.word=entry.top+" / "+entry.bottom;
   entry.line=0;entry.combo=true;entry.terms=[entry.top,entry.bottom];
 }else{
   if(entry.line!==0&&entry.line!==1)throw new Error("Word line must be 0 or 1");
   if(!entry.word)throw new Error("Word glitch cannot be empty");
   if(entry.word==="REJECTS"&&entry.line===1){
     entry.hidden=wordMask("JECTS",1);
     entry.recurringRejects=true;
   }else entry.hidden=wordMask(entry.word,entry.line);
   entry.terms=[entry.word];
 }
}
{
 const seen=new Set();
 for(const e of WORD_GLITCHES){
   const key=e.hidden.join(",")+(e.recurringRejects?":REJECTS":"");
   if(seen.has(key))throw new Error("Duplicate word glitch: "+e.word);
   seen.add(key);
 }
}

let wordRandom=rngFrom(seed^0x85ebca6b);
const wr=(a,b)=>a+(b-a)*wordRandom();
const wp=a=>a[Math.floor(wordRandom()*a.length)];
let specialEvents=[],lastWordEnd=0;
let rejectsDisplayed=false;
let wordBag=[],wordHistory=[];
let rejectsAt=Infinity,rejectsScheduled=false;
let specialPreview=false;
let transitionCycle=0;

function parseRejectTime(value){
 if(value==null)return null;
 const m=String(value).match(/^(?:at:)?([0-9]*\.?[0-9]+)s?$/);
 return m?Math.max(0,Number(m[1])):null;
}
const forcedReject=parseRejectTime(params.get("rejects"));
const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const mix=(a,b,p)=>a+(b-a)*p;
const ease=x=>{x=clamp(x);return x*x*(3-2*x);};
function localProgress(p,threshold,width=.42){
 return ease((p-threshold*(1-width))/width);
}
function wordShuffle(a){
 a=a.slice();
 for(let i=a.length-1;i>0;i--){
   const j=Math.floor(wordRandom()*(i+1));
   [a[i],a[j]]=[a[j],a[i]];
 }
 return a;
}

function resolveSlices(st){
 if(st.morphSlices){
   const raw=st.morphSlices.map(q=>{
     const b=DATA.bands[q.line];
     return {y:LY+(b.y+b.h*q.at)*scale,h:q.h,dx:q.dx};
   });
   raw.sort((a,b)=>a.y-b.y);
   st.slices=[];
   let end=-Infinity;
   for(const sl of raw)if(sl.y>=end){st.slices.push(sl);end=sl.y+sl.h;}
   return st;
 }
 if(!st.relativeSlices)return st;
 st.slices=st.relativeSlices.map(q=>{
   const top=q.line===0?DB_TOP:PR_TOP+bottomShift;
   const height=q.line===0?100:40.5;
   return {y:LY+(top+height*q.at)*scale,h:q.h,dx:q.dx};
 });
 return st;
}

function glyphNoise(){
 return {
   delay:wordRandom(),
   down:wordRandom()<.65,
   direction:wordRandom()<.5?-1:1,
   rows:Array.from({length:12},()=>({
     noise:wordRandom(),disappear:wordRandom(),
     sign:wordRandom()<.5?-1:1,distance:wr(12,38),vertical:wr(-5,5)
   }))
 };
}

// Each method can be used to enter or leave a word. Entry and exit always differ.
const TRANSITION_METHODS={
 punch:"Hollerith punch code",
 shear:"Horizontal slice-shear",
 rgb:"RGB-split smear",
 pixels:"Pixel-block dropout",
 stutter:"Stutter flicker",
 roll:"Vertical roll"
};
// Edit these relative weights to change how often each entry/exit pairing occurs.
// A weight of 0 disables a pairing. Weights do not need to add up to 100.
// Available methods: punch, shear, rgb, pixels, stutter, roll.
const TRANSITION_WEIGHTS=[
 // [entry, exit, weight]
 ["punch","roll",38],
 ["roll","punch",16],
 ["punch","shear",3.5],["punch","rgb",3.5],["punch","pixels",3.5],["punch","stutter",3.5],
 ["shear","roll",4],["rgb","roll",4],["pixels","roll",4],["stutter","roll",4],
 ["shear","rgb",2],["rgb","pixels",2],["pixels","stutter",2],["stutter","shear",2],
 ["shear","pixels",2],["rgb","stutter",2],["pixels","rgb",2],["stutter","rgb",2]
];
let transitionRandom=rngFrom((seed^0x3c6ef372)>>>0);
let previewTransitionIndex=0;
// The default compressed showcase repeats the preferred pairing, with two exceptions.
const PREVIEW_TRANSITIONS=[
 ["punch","roll"],["punch","roll"],["rgb","stutter"],
 ["punch","roll"],["punch","roll"],["shear","pixels"]
];
function chooseTransitionMethods(){
 // Different word events may use the same entry; only an event's own exit
 // must differ from its entry.
 const allowed=TRANSITION_WEIGHTS.filter(([entry,exit,weight])=>
   entry in TRANSITION_METHODS&&exit in TRANSITION_METHODS&&entry!==exit&&weight>0);
 if(!allowed.length)throw new Error("TRANSITION_WEIGHTS needs at least one different entry/exit pairing.");
 let entry,exit;
 if(params.get("wordpreview")==="1"&&!params.has("words")&&previewTransitionIndex<PREVIEW_TRANSITIONS.length){
   [entry,exit]=PREVIEW_TRANSITIONS[previewTransitionIndex++];
 }else{
   const total=allowed.reduce((sum,item)=>sum+item[2],0);
   let u=transitionRandom()*total;
   [entry,exit]=allowed[allowed.length-1];
   for(const item of allowed){
     u-=item[2];
     if(u<0){[entry,exit]=item;break;}
   }
 }
 if(entry===exit)throw new Error("A word event must exit differently from how it entered.");
 return {entry,exit};
}

let captureTransitionSeed=1957;
function makeSpecial(start,type,entry=null){
 const intro=type==="rejects";
 const recurring=!intro&&!!(entry&&entry.recurringRejects);
 const rejects=intro||recurring;
 if(intro)entry={word:"JECTS",line:1,hidden:wordMask("JECTS",1)};
 const hold=intro?wr(.30,.36):wr(WORD_TIMING.minDuration,WORD_TIMING.maxDuration);
 const speed=intro?.72:wr(.94,1.06);
 // Each phase gives the strength of the colour split and slice shifts at its ends.
 let phases=rejects?[
   ["onset",.24,0,.65],
   ["encode",.36,.65,.78],
   ["code",.24,.78,.28],
   ["dissolve",.42,.28,.85],
   ["prefix-emerge",.24,.85,.60],
   ["prefix-decode",.28,.60,.35],
   ["settle",.12,.35,0],
   ["hold",hold,0,0],
   ["prefix-onset",.12,0,.55],
   ["prefix-encode",.24,.55,.75],
   ["prefix-dissolve",.24,.75,.65],
   ["emerge",.36,.65,.75],
   ["code-return",.18,.75,.30],
   ["decode",.36,.30,.70],
   ["finish",.20,.70,0]
 ]:[
   ["onset",.24,0,.65],
   ["encode",.36,.65,.78],
   ["code",.24,.78,.28],
   ["dissolve",.42,.28,.85],
   ["settle",.12,.85,0],
   ["hold",hold,0,0],
   ["emerge",.36,0,.75],
   ["code-return",.18,.75,.30],
   ["decode",.36,.30,.70],
   ["finish",.20,.70,0]
 ];
 let at=start;
 phases=phases.map(([name,d,from,to])=>{
   const duration=name==="hold"?d:d*speed;
   const p={name,start:at,end:at+duration,from,to};
   at+=duration;return p;
 });
 const h=phases.find(p=>p.name==="hold");
 return {
   type:rejects?"rejects":type,recurring,word:rejects?"REJECTS":entry.word,start,end:at,
   flashStart:h.start,flashEnd:h.end,phases,redactedDate:!!entry.redactedDate,
   affected:entry.hidden.slice(),
   noise:ALL.map(glyphNoise),prefixNoise:[glyphNoise(),glyphNoise()],
   visualSeed:Math.floor(wordRandom()*4294967296),
    ...chooseTransitionMethods()
 };
}

function originalTransitionState(e,t){
 const phase=e.phases.find(p=>t>=p.start&&t<p.end)||e.phases[e.phases.length-1];
 const p=clamp((t-phase.start)/(phase.end-phase.start));
 const name=phase.name;
 const rejects=e.type==="rejects";
 const st=holdState();
 st.kind=rejects?"rejects":"word";
 st.word=e.word;st.phase=name;
 st.morph={};st.prefix=null;

 let convert=0,visible=1;
 let prefixConvert=1,prefixVisible=0;
 const order=e.phases.map(q=>q.name);
 const pi=order.indexOf(name);
 const after=n=>pi>order.indexOf(n);
 const before=n=>pi<order.indexOf(n);

 if(name==="onset"){convert=0;visible=1;}
 else if(name==="encode"){convert=p;}
 else if(name==="code"){convert=1;}
 else if(name==="dissolve"){convert=1;visible=1-p;}
 else if(name==="emerge"){convert=1;visible=p;}
 else if(name==="code-return"){convert=1;visible=1;}
 else if(name==="decode"){convert=1-p;visible=1;}
 else if(name==="finish"){convert=0;visible=1;}
 else if(after("dissolve")&&before("emerge")){convert=1;visible=0;}

 if(rejects){
   if(name==="prefix-emerge"){prefixConvert=1;prefixVisible=p;}
   else if(name==="prefix-decode"){prefixConvert=1-p;prefixVisible=1;}
   else if(name==="settle"||name==="hold"||name==="prefix-onset"){prefixConvert=0;prefixVisible=1;}
   else if(name==="prefix-encode"){prefixConvert=p;prefixVisible=1;}
   else if(name==="prefix-dissolve"){prefixConvert=1;prefixVisible=1-p;}
 }

 const stagger=(v,delay)=>clamp((v-delay*.30)/.70);
 for(const i of ALL){
   if(!e.affected[i])continue;
   const meta=e.noise[i];
   let c=convert,v=visible;
   if(name==="encode")c=stagger(p,meta.delay);
   if(name==="decode")c=1-stagger(p,meta.delay);
   if(name==="dissolve")v=1-stagger(p,meta.delay);
   if(name==="emerge")v=stagger(p,meta.delay);
   st.morph[i]={convert:c,visible:v,meta,disintegrating:c>=1&&v<1};
 }
 if(rejects){
   st.prefix=e.prefixNoise.map((meta,k)=>{
     let c=prefixConvert,v=prefixVisible;
     const delay=k*.65;
     if(name==="prefix-emerge")v=stagger(p,delay);
     if(name==="prefix-decode")c=1-stagger(p,delay);
     if(name==="prefix-encode")c=stagger(p,delay);
     if(name==="prefix-dissolve")v=1-stagger(p,delay);
     return {convert:c,visible:v,meta,disintegrating:c>=1&&v<1};
   });
 }

 // Smooth the strength at both ends; the distortion pattern itself changes in
 // short digital steps, as in the other logo glitches.
 const intensity=mix(phase.from,phase.to,ease(p));
 st.affected=e.affected;
 if(intensity>.015){
   const tick=Math.floor((t-e.start)/.075);
   const rnd=rngFrom((e.visualSeed+Math.imul(tick+1,2654435761))>>>0);
   const sign=()=>rnd()<.5?-1:1;
   st.rgb=[sign()*(1+13*intensity),intensity>.6&&rnd()<.3?sign():0];
   const lines=[...new Set(ALL.filter(i=>e.affected[i]).map(i=>letters[i].line))];
   st.morphSlices=[];
   for(const line of lines){
     const count=line===0?4:3;
     for(let k=0;k<count;k++){
       st.morphSlices.push({
         line,at:.12+(k+.15+rnd()*.55)/count*.78,
         h:(line===0?7:4)+rnd()*(line===0?15:7),
         dx:sign()*(5+rnd()*48)*intensity
       });
     }
   }
 }
 else st.rgb=null;
 if(rejects&&t>=e.start)rejectsDisplayed=true;
 return resolveSlices(st);
}

function unredactedTransitionState(e,t){
 const st=originalTransitionState(e,t);
 const rejects=e.type==="rejects";
 const exiting=t>=e.flashEnd;
 const method=exiting?e.exit:e.entry;
 st.entry=e.entry;st.exit=e.exit;
 st.direction=exiting?"exit":"entry";
 st.transition=e.phases.find(p=>p.name==="hold"&&t>=p.start&&t<p.end)?"hold":method;
 const ph=name=>e.phases.find(p=>p.name===name);
 const groups=[];
 let methodMain=method;
 if(!rejects){
   if(!exiting){
     const end=ph("dissolve").end;
     groups.push({prefix:false,method:e.entry,v:1-clamp((t-e.start)/Math.max(.001,end-e.start)),dir:"entry"});
   }else{
     const begin=ph("emerge").start;
     groups.push({prefix:false,method:e.exit,v:clamp((t-begin)/(e.end-begin)),dir:"exit"});
   }
 }else{
   if(!exiting){
     groups.push({prefix:false,method:e.entry,v:1-clamp((t-e.start)/(ph("dissolve").end-e.start)),dir:"entry"});
     groups.push({prefix:true,method:e.entry,v:clamp((t-ph("prefix-emerge").start)/(ph("prefix-decode").end-ph("prefix-emerge").start)),dir:"appear"});
   }else{
     groups.push({prefix:false,method:e.exit,v:clamp((t-ph("emerge").start)/(e.end-ph("emerge").start)),dir:"exit"});
     groups.push({prefix:true,method:e.exit,v:1-clamp((t-ph("prefix-onset").start)/(ph("prefix-dissolve").end-ph("prefix-onset").start)),dir:"disappear"});
   }
 }
 st.altGroups=[];
 for(const g of groups){
   if(g.method==="punch")continue;
   g.frame=Math.floor(t*30+1e-5);
   g.seed=e.visualSeed;
   if(g.prefix){
     st.altGroups.push({...g,line:1,indices:[0,1]});
     st.prefix=st.prefix.map(m=>({...m,visible:0,convert:1}));
   }else{
     for(const ln of [0,1]){
       const indices=ALL.filter(i=>e.affected[i]&&letters[i].line===ln);
       if(indices.length)st.altGroups.push({...g,line:ln,indices});
     }
     for(const i of ALL)if(e.affected[i]){
       st.morph[i]={...st.morph[i],visible:g.v,convert:1,alternate:true};
     }
   }
 }
 const active=exiting?e.exit:e.entry;
 if(active!=="punch"){
   // Let the selected method define the transition instead of overlaying the
   // shared punch-code transition distortion.
   st.rgb=null;st.slices=[];st.morphSlices=undefined;
 } 
 // Fine jitter ghosts use actual visibility.
 for(const i of ALL){
   if(st.morph[i]&&st.morph[i].alternate){
     st.morph[i].hiddenByAlternate=true;
   }
 }
 return st;
}

function transitionState(e,t){
 if(!e.redactedDate)return unredactedTransitionState(e,t);
 const phase=e.phases.find(p=>t>=p.start&&t<p.end)||e.phases[e.phases.length-1];
 const p=clamp((t-phase.start)/(phase.end-phase.start));
 const st=holdState();
 st.kind="word";st.word="19██";st.phase=phase.name;
 st.entry=e.entry;st.exit=e.exit;
 st.direction=t>=e.flashEnd?"exit":"entry";
 st.hidden=Array(16).fill(false);
 st.redactedDate=true;
 if(phase.name==="onset"||phase.name==="encode"){
   st.dateBase=1-(phase.name==="onset"?p*.25:.25+p*.75);
   st.dateAlpha=phase.name==="onset"?p*.25:.25+p*.75;
   st.dateCode=true;
 }else if(phase.name==="code"){
   st.dateBase=0;st.dateAlpha=1;st.dateCode=true;
 }else if(phase.name==="dissolve"){
   st.dateBase=0;st.dateAlpha=1;st.dateCode=p<.5;
   if(p<.15||p>.85){st.dateShift=Math.round((p-.5)*12);}
 }else if(phase.name==="settle"||phase.name==="hold"){
   st.dateBase=0;st.dateAlpha=1;st.dateCode=false;
 }else if(phase.name==="emerge"){
   st.dateBase=0;st.dateAlpha=1;st.dateCode=p>.5;
 }else if(phase.name==="code-return"){
   st.dateBase=0;st.dateAlpha=1;st.dateCode=true;
 }else{
   st.dateBase=phase.name==="decode"?p:1;
   st.dateAlpha=phase.name==="decode"?1-p:0;
   st.dateCode=true;
 }
 st.morph={};
 for(const i of ALL)st.morph[i]={convert:0,visible:0,meta:e.noise[i],alternate:true,hiddenByAlternate:true};
 return st;
}

function drawMorphGlyph(c,l,m,isHalo){
 if(m.convert<=0&&m.visible>=1){
   if(isHalo){c.fillStyle="#fff";c.strokeStyle="#fff";c.lineJoin="round";c.lineWidth=15/scale;drawHalo(c,l,false);}
   else{c.fillStyle=C.ink;c.fill(l.path);}
   return;
 }
 if(m.visible<=0)return;
 if(m.convert>=1&&m.visible>=1){
   if(isHalo){c.fillStyle="#fff";drawHalo(c,l,true);}
   else drawCode(c,l);
   return;
 }

 const meta=m.meta,g=codeGeometry[l.line];
 const threshold=(pos,n)=>clamp((meta.down?pos:1-pos)*.62+n*.38);
 if(m.convert<1){
   const top=l.line===0?DB_TOP:PR_TOP+bottomShift;
   const bottom=l.line===0?DB_BOTTOM:PR_BOTTOM+bottomShift;
   const count=l.line===0?10:6;
   const pad=9/scale;
   // Draw the remaining letter with gradually disappearing horizontal strips.
   for(let k=0;k<count;k++){
     const pos=(k+.5)/count;
     const noise=meta.rows[k%12].noise;
     const q=localProgress(m.convert,threshold(pos,noise));
     const alpha=1-q;
     if(alpha<=0)continue;
     const y0=k===0?top-pad:top+(bottom-top)*k/count;
     const y1=k===count-1?bottom+pad:top+(bottom-top)*(k+1)/count;
     const dx=Math.sin(Math.PI*q)*meta.rows[k%12].sign*(l.line===0?18:10)/scale;
     c.save();
     c.beginPath();
     c.rect(l.x0-50,y0,(l.x1-l.x0)+100,y1-y0);
     c.clip();
     c.globalAlpha=alpha;
     c.translate(dx,0);
     if(isHalo){c.fillStyle="#fff";c.strokeStyle="#fff";c.lineJoin="round";c.lineWidth=15/scale;drawHalo(c,l,false);}
     else{c.fillStyle=C.ink;c.fill(l.path);}
     c.restore();
   }
 }

 const punched=new Set(l.code.map(v=>ROWS.indexOf(v)));
 for(let r=0;r<12;r++){
   const n=meta.rows[r];
   const cy=g.top+(r+.5)*g.pitch;
   const appears=localProgress(m.convert,threshold((r+.5)/12,n.noise));
   const remains=localProgress(m.visible,n.disappear,.55);
   const alpha=appears*remains;
   if(alpha<=0)continue;
   const gone=1-remains;
   const dx=(gone*(n.sign*.65+meta.direction*.35)*n.distance)/scale;
   const dy=gone*n.vertical/scale;
   c.save();
   c.translate(dx,dy);
   c.globalAlpha=alpha;
   if(isHalo){
     c.fillStyle="#fff";
     const pad=4.5/scale;
     if(m.disintegrating){
       if(punched.has(r))c.fillRect(l.cx-g.w/2-pad,cy-g.h/2-pad,g.w+pad*2,g.h+pad*2);
       else c.fillRect(l.cx-g.w*.22-pad,cy-g.pitch*.5,g.w*.44+pad*2,g.pitch);
     }else{
       c.fillRect(l.cx-g.w/2-pad,g.top+r*g.pitch-(r===0?pad:0),g.w+pad*2,g.pitch+(r===0||r===11?pad:0));
     }
   }else if(punched.has(r)){
     c.fillStyle=C.ink;
     if(m.disintegrating){
       const pieces=3,h=g.h/pieces;
       for(let k=0;k<pieces;k++){
         const spread=(k-1)*gone*5/scale;
         const sideways=(k===1?-1:k===0?.45:-.35)*gone*12/scale;
         c.fillRect(l.cx-g.w/2+sideways,cy-g.h/2+k*h+spread,g.w*(1-.35*gone),Math.max(.1,h*(1-.45*gone)));
       }
     }else c.fillRect(l.cx-g.w/2,cy-g.h/2,g.w,g.h);
   }else{
     const collides=[...punched].some(p=>Math.abs(p-r)*g.pitch<g.h/2+2.1);
     if(!collides){
       c.fillStyle=C.guide;
       c.fillRect(l.cx-g.w*.22,cy-g.pitch*.17,g.w*.44,g.pitch*.34);
     }
   }
   c.restore();
 }
}

function lineOfWord(e){return e.combo?-1:e.line;}
function pickWord(avoidTerm=null,allowRecurringRejects=true){
 if(!WORD_GLITCHES.length)return null;
 if(!wordBag.length){
   const remaining=wordShuffle(WORD_GLITCHES);
   const recent=wordHistory.slice(-3);
   while(remaining.length){
     let best=0,bestScore=-Infinity;
     for(let i=0;i<remaining.length;i++){
       const e=remaining[i],prev=recent[recent.length-1];
       let score=wordRandom()*2.4;
       if(prev){
         if(e.word===prev.word)score-=1000;
         if(lineOfWord(e)!==lineOfWord(prev))score+=.9;
         if(e.combo&&prev.combo)score-=1.5;
       }
       for(const r of recent)if(e.terms.some(t=>r.terms.includes(t)))score-=3;
       if(score>bestScore){bestScore=score;best=i;}
     }
     const [e]=remaining.splice(best,1);
     wordBag.push(e);recent.push(e);
   }
   transitionCycle++;
 }
 if(avoidTerm&&wordBag[0].terms.includes(avoidTerm)){
   const j=wordBag.findIndex(e=>!e.terms.includes(avoidTerm));
   if(j>0){[wordBag[0],wordBag[j]]=[wordBag[j],wordBag[0]];}
 }
 if(wordBag[0].recurringRejects&&!allowRecurringRejects&&wordBag.length>1){
   // Preserve the fast first occurrence: recurring REJECTS follows the intro.
   const j=wordBag.findIndex((e,i)=>i>0&&!e.recurringRejects&&!(avoidTerm&&e.terms.includes(avoidTerm)));
   if(j>0){
     const [deferred]=wordBag.splice(0,1);
     wordBag.splice(Math.min(wordBag.length,1+Math.floor(wordRandom()*Math.min(3,wordBag.length))),0,deferred);
   }
 }
 const e=wordBag.shift();
 wordHistory.push(e);
 if(wordHistory.length>3)wordHistory.shift();
 return e;
}

function initSpecials(capture=false){
 specialEvents=[];wordBag=[];wordHistory=[];transitionCycle=0;
 transitionRandom=rngFrom(((mode==="capture"?captureTransitionSeed:seed)^0x3c6ef372)>>>0);
 previewTransitionIndex=0;
 rejectsScheduled=rejectsDisplayed;
 rejectsAt=Infinity;
 lastWordEnd=0;
 specialPreview=params.get("wordpreview")==="1";

 if(specialPreview){
   const words=(params.get("words")||"TABS,PROS,REJECTS,BASE / ROTS,POETS,19██").split(",").map(w=>w.trim().toUpperCase()).filter(Boolean);
   let t=1.4;
   for(const word of words){
     let e;
     if(word==="REJECTS"){
       if(rejectsScheduled)throw new Error("REJECTS can only appear once");
       e=makeSpecial(t,"rejects");rejectsScheduled=true;
     }else{
       const entry=WORD_GLITCHES.find(x=>x.word===word);
       if(!entry)throw new Error("Unknown preview word: "+word);
       e=makeSpecial(t,"word",entry);
     }
     specialEvents.push(e);
     t=e.end+wr(WORD_TIMING.previewMinGap,WORD_TIMING.previewMaxGap);
   }
   // After the selected recording, resume the slower live schedule.
   specialPreview=false;
   lastWordEnd=Math.max(45,t);
   if(!rejectsScheduled)rejectsAt=Math.max(45,t)+logTime(20,90);
   return;
 }

 if(forcedReject!==null&&!rejectsScheduled){
   const e=makeSpecial(0,"rejects");
   const lead=e.flashStart;
   const shifted=makeSpecial(Math.max(0,forcedReject-lead),"rejects");
   specialEvents.push(shifted);rejectsScheduled=true;
 }else if(!rejectsScheduled){
   // REJECTS replaces the first shared-timeline word event after this random point.
   rejectsAt=logTime(18,85);
 }
}

// Kept as a shared entry point: events are now placed alongside the normal
// timeline, so each one starts and ends on the clean logo.
function ensureSpecials(until){
 if(specialEvents.length>60)specialEvents=specialEvents.filter(e=>e.end>=clock-60);
}

function placeWordEvent(start){
 let e;
 const previous=specialEvents.filter(x=>x.start<=start).sort((a,b)=>a.start-b.start).pop();
 // REJECTS replaces one early word event, once per page load.
 const useReject=!rejectsScheduled&&start>=rejectsAt;
 if(useReject){
   e=makeSpecial(start,"rejects");rejectsScheduled=true;
 }else{
   let avoid=null;
   if(previous&&previous.type==="rejects")avoid="JECTS";
   else if(!rejectsScheduled&&start+60>=rejectsAt)avoid="JECTS";
   const entry=pickWord(avoid,rejectsScheduled&&!(previous&&previous.type==="rejects"));
   if(!entry)return null;
   e=makeSpecial(start,"word",entry);
 }
 specialEvents.push(e);
 specialEvents.sort((a,b)=>a.start-b.start);
 lastWordEnd=Math.max(lastWordEnd,e.end);
 return e;
}

let clock=0;
function durationFrom(index){
 let d=0;for(let i=index;i<timeline.length;i++)d+=timeline[i].duration;return d;
}
function fixedConflict(a,b){
 return specialEvents.find(e=>a<e.end+.28&&b>e.start-.28);
}

function chooseEpisode(start){
 const since=Math.max(0,start-lastWordEnd);
 let wordFactor=1-Math.exp(-Math.pow(Math.max(0,since-5)/15,1.5));
 if(lastWordEnd===0&&start<WORD_TIMING.earlyBefore)wordFactor*=.25;
 // If REJECTS has waited unusually long, raise the chance that this event is a word.
 if(!rejectsScheduled&&start>rejectsAt+30)wordFactor*=1+Math.min(3,(start-rejectsAt-30)/30);
 if(!WORD_GLITCHES.length&&rejectsScheduled)wordFactor=0;
 return tw(GLITCH_TIMING.episodes.map(([name,w])=>[name,name==="word"?w*wordFactor:w]));
}

function appendInterleaved(){
 const q=queuedUntil;
 const fixed=specialEvents.find(e=>q>=e.start-.55&&q<e.end+.28);
 if(fixed){
   const wait=fixed.end+logTime(.15,1.2)-q;
   if(wait>0)appendHold(wait);
   return;
 }

 const kind=chooseEpisode(q);
 // Build the episode, leaving a placeholder for a word until its position is known.
 const episode=[];
 let hasWord=false;
 function collect(fn){
   const mark=timeline.length;fn();
   episode.push(...timeline.splice(mark));
 }
 function normal(){collect(()=>appendEvent());}

 if(kind==="cluster"){
   const n=tw(GLITCH_TIMING.clusterSizes);
   const rapid=timingRandom()<GLITCH_TIMING.rapidClusterChance;
   const anchor=ri(0,n-1);
   for(let k=0;k<n;k++){
     if(k>0)episode.push({s:holdState(),duration:rapid?logTime(.05,.2):logTime(.08,.85)});
     if(rapid)collect(appendRapid);
     else if(k===anchor)normal();
     else {
       const member=tw([["normal",80],["rapid",13],["micro",7]]);
       if(member==="normal")normal();
       else collect(member==="rapid"?appendRapid:appendMicro);
     }
   }
 }else if(kind==="single")collect(()=>appendEvent());
 else if(kind==="micro")collect(appendMicro);
 else{
   // A word may stand alone or be accompanied by glitches in the same burst.
   const before=timingRandom()<.25;
   const after=timingRandom()<.22;
   if(before){collect(appendRapid);episode.push({s:holdState(),duration:logTime(.1,.7)});}
   episode.push({word:true,duration:0});hasWord=true;
   if(after){episode.push({s:holdState(),duration:logTime(.1,.7)});collect(appendRapid);}
 }

 // Create the word provisionally so its exact duration is known.
 let wordEvent=null;
 if(hasWord){
   const at=episode.findIndex(e=>e.word);
   const lead=episode.slice(0,at).reduce((a,e)=>a+e.duration,0);
   wordEvent=placeWordEvent(q+lead);
   if(wordEvent)episode[at].duration=wordEvent.end-wordEvent.start;
   else episode.splice(at,1);
 }
 const length=episode.reduce((a,e)=>a+e.duration,0);
 const othersConflict=(a,b)=>specialEvents.find(e=>e!==wordEvent&&a<e.end+.28&&b>e.start-.28);

 let start=q;
 let conflict=othersConflict(start,start+length);
 if(conflict){
   // Only fixed test events or events retained after a manual glitch can conflict.
   // Show that event, then continue with this episode afterwards.
   let target=conflict.end+logTime(.2,1.3);
   while((conflict=othersConflict(target,target+length)))target=conflict.end+logTime(.2,1.3);
   appendHold(target-q);
   start=target;
   if(wordEvent){
     const delta=target-q;
     wordEvent.start+=delta;wordEvent.end+=delta;
     wordEvent.flashStart+=delta;wordEvent.flashEnd+=delta;
     for(const phase of wordEvent.phases){phase.start+=delta;phase.end+=delta;}
     specialEvents.sort((a,b)=>a.start-b.start);
     lastWordEnd=wordEvent.end;
   }
 }
 for(const e of episode){
   if(e.word)appendHold(e.duration);
   else timeline.push(e);
 }

 let quiet=quietDuration();
 const end=start+length;
 // Fixed test events interrupt a quiet stretch; rejoin after showing them.
 const nextFixed=specialEvents.find(e=>e!==wordEvent&&e.start>=end&&e.start<end+quiet);
 if(nextFixed)quiet=nextFixed.end+logTime(.15,1.0)-end;
 appendHold(Math.max(.01,quiet));
}

// Independent, sparse glitches overlaid on quiet stretches. This random stream
// never changes the main episode scheduler and never produces word swaps.
const QUIET_GLITCHES={
 minimumQuiet:5,
 longQuiet:8,
 perTenSeconds:2.4,
 mediumPerTenSeconds:.8,
 types:[["twitch",31],["flicker",23],["jitter",36],["code",10]]
};
let quietRandom=rngFrom((seed^0x6a09e667)>>>0);
let previousQuietType=null,previousQuietLetter=-1;
const qr=(a=0,b=1)=>a+(b-a)*quietRandom();
function quietLetters(count){
 const order=ALL.slice();
 for(let i=order.length-1;i>0;i--){
   const j=Math.floor(quietRandom()*(i+1));
   [order[i],order[j]]=[order[j],order[i]];
 }
 if(order[0]===previousQuietLetter){
   const j=1+Math.floor(quietRandom()*(order.length-1));
   [order[0],order[j]]=[order[j],order[0]];
 }
 return order.slice(0,count);
}
function makeQuietGlitch(){
 const type=weighted(QUIET_GLITCHES.types.filter(([name])=>name!==previousQuietType),quietRandom);
 const intensity=qr(.25,1);
 const sign=()=>quietRandom()<.5?-1:1;
 const phases=[];
 const count=type==="code"?1+Math.floor(qr(0,1+3*intensity)):
   type==="jitter"&&intensity>.72?(quietRandom()<.3?3:2):1;
 const chosen=quietLetters(Math.min(4,count));
 previousQuietType=type;previousQuietLetter=chosen[0];
 function add(duration,draw){
   const s=holdState();
   s.kind="glitch";
   s.quiet=type;
   s.intensity=intensity;
   const glyphs=Array.from({length:18},()=>({profile:"still",dx:0,dy:0,slice:null,rgb:null,drop:false,duplicate:null}));
   draw(s,glyphs);
   s.micro={frame:0,localFrame:0,glyphs,alpha:1,ghosts:[]};
   phases.push({s,duration});
 }
 const glyph=(g,patch)=>{patch.profile="mixed";Object.assign(g,patch);};
 const frameTime=d=>Math.round(d*30)/30;
 if(type==="twitch"){
   const i=chosen[0];
   add(frameTime(qr(.12,.18)+.06*intensity),(s,g)=>{
     const l=letters[i],kind=weighted([["shift",50],["slice",25],["colour",25]],quietRandom);
     if(kind==="shift"){
       if(quietRandom()<.75)glyph(g[i],{dx:sign()*Math.max(4,Math.round(4+6*intensity))});
       else glyph(g[i],{dy:sign()*Math.max(3,Math.round(3+5*intensity))});
     }else if(kind==="slice"){
       const top=l.line===0?DB_TOP:PR_TOP+bottomShift;
       const height=l.line===0?100:40.5;
       glyph(g[i],{slice:{y:top+height*qr(.15,.73),h:height*qr(.14,.28),dx:sign()*(5+13*intensity)}});
     }else glyph(g[i],{rgb:[sign()*(2+5*intensity),0]});
   });
 }else if(type==="flicker"){
   // Only one letter disappears, so a flicker cannot create a word swap.
   const i=chosen[0];
   const off=(s,g)=>{s.hidden=NONE().map((_,k)=>k===i);};
   const back=(s,g)=>{
     if(intensity>.45)glyph(g[i],{rgb:[sign()*(2+4*intensity),0]});
   };
   add(frameTime(qr(.067,.10)),off);
   if(intensity>.4){
     add(frameTime(qr(.067,.10)),(s,g)=>back(s,g));
     add(frameTime(qr(.067,.10)),off);
   }else{
     // A gentler flicker leaves a faint copy instead of removing the letter fully.
     phases[0].s.hidden=null;
     phases[0].s.micro.ghosts.push({i,asCode:false,alpha:qr(.15,.35)});
     add(frameTime(qr(.067,.10)),off);
   }
 }else if(type==="jitter"){
   const steps=2+Math.floor(qr(0,2+2*intensity));
   for(let k=0;k<steps;k++){
     add(frameTime(qr(.067,.11)),(s,g)=>{
       for(const i of chosen){
         const amount=Math.max(3,Math.round((3+5*intensity)*qr(.65,1)));
         const d=k%2===0?1:-1;
         const axis=quietRandom();
         const patch={dx:axis<.7?d*amount*sign():0,dy:axis>=.4?sign()*Math.max(1,Math.round(amount*.5)):0};
         if(!patch.dx&&k%2===0)patch.dx=3;
         if(k===0){
           const l=letters[i];
           const top=l.line===0?DB_TOP:PR_TOP+bottomShift;
           const height=l.line===0?100:40.5;
           patch.slice={y:top+height*.4,h:height*.2,dx:patch.dx<0?-8-6*intensity:8+6*intensity};
         }
         if(intensity>.55&&quietRandom()<.35)patch.rgb=[sign()*(2+4*intensity),0];
         glyph(g[i],patch);
       }
     });
   }
 }else{
   const duration=frameTime(qr(.13,.30));
   const first=duration>.23&&quietRandom()<.65?frameTime(duration*.4):0;
   const code=(s,g)=>{
     for(const i of chosen)s.code[i]=true;
     if(intensity>.55)glyph(g[chosen[0]],{rgb:[sign()*(2+3*intensity),0]});
   };
   if(first>0){
     add(first,(s)=>{
       for(const i of chosen)s.splits.push({i,at:qr(.3,.7),flip:quietRandom()<.5});
     });
     add(duration-first,code);
   }else add(duration,code);
 }
 let at=0;
 for(const p of phases){p.from=at;at+=p.duration;p.to=at;}
 return {type,letter:chosen[0],letters:chosen,intensity,phases,duration:at};
}

function scheduleQuietGlitches(entry){
 if(entry.s.kind!=="hold"||entry.duration<=QUIET_GLITCHES.minimumQuiet)return;
 const conflict=(a,b)=>specialEvents.some(e=>a<e.end+.35&&b>e.start-.35);
 if(specialEvents.some(e=>entry.start<e.end-1e-6&&entry.end>e.start+1e-6))return;
 const long=entry.duration>QUIET_GLITCHES.longQuiet;
 const rate=(long?QUIET_GLITCHES.perTenSeconds:QUIET_GLITCHES.mediumPerTenSeconds)/10*
   qr(.85,1.15);
 const lower=entry.start+qr(.55,1.05);
 const upper=entry.end-qr(.55,1.05);
 const starts=[];
 // Poisson arrivals with a varying rate; discard arrivals too close to another.
 let cursor=entry.start;
 while(true){
   cursor+=-Math.log(1-quietRandom())/rate;
   if(cursor>=upper-.65)break;
   if(cursor<lower)continue;
   if(starts.length&&cursor-starts[starts.length-1]<1.1)continue;
   starts.push(cursor);
 }
 // Every long quiet stretch gets at least one small glitch.
 if(long&&!starts.length)starts.push(qr(lower,upper-.65));
 // Occasionally break up an unusually long absence, at a random point.
 if(long){
   for(let k=0;k<=starts.length;k++){
     const a=k===0?entry.start:starts[k-1];
     const b=k===starts.length?entry.end:starts[k];
     if(b-a>qr(11,15)){
       starts.splice(k,0,a+(b-a)*qr(.28,.72));
     }
   }
 }
 entry.quiet=[];
 for(const start of starts){
   if(conflict(start,start+.7))continue;
   const q=makeQuietGlitch();
   q.start=start;q.end=start+q.duration;
   if(q.end<=entry.end-.3)entry.quiet.push(q);
 }
}

function ensureTimeline(until=clock+1){
 let guard=0;
 while(guard++<10000){
   for(const t of timeline){
     if(t.end===undefined){t.start=queuedUntil;queuedUntil+=t.duration;t.end=queuedUntil;scheduleQuietGlitches(t);}
   }
   if(timeline.length&&timeline[timeline.length-1].end>=until)break;
   appendInterleaved();
 }
}
// Per-event digital corruption. Each letter receives an independent profile.
// Offsets are integer pixels that hold for several frames and snap back.
const jitterSeed=(seed^0x51f15e3d)>>>0;
const letterSchedules=new Map();
function mixHash(...values){
 let h=2166136261;
 for(const v of values){h=Math.imul(h^(v>>>0),16777619);h^=h>>>13;}
 h=Math.imul(h^(h>>>16),0x85ebca6b);
 h=Math.imul(h^(h>>>13),0xc2b2ae35);
 return (h^(h>>>16))>>>0;
}
function letterSchedule(event){
 const baseSeed=jitterSeed;
 const root=mixHash(baseSeed,Math.round(event.start*100000)+1,event.id||0);
 const key=String(root);
 if(letterSchedules.has(key))return letterSchedules.get(key);
 const rnd=rngFrom(root);
 const riR=(a,b)=>a+Math.floor(rnd()*(b-a+1));
 const pickR=a=>a[Math.floor(rnd()*a.length)];
 const sign=()=>rnd()<.5?-1:1;
 const sh=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=riR(0,i);[a[i],a[j]]=[a[j],a[i]];}return a;};
 const profiles=Array(18);
 const types=["horizontal","vertical","mixed","slice","chromatic","unstable"];
 for(let i=0;i<18;i++)profiles[i]=pickR(types);

 // Select still letters separately for the surviving word and for removed letters.
 const e=event.e;
 const visible=ALL.filter(i=>!(e&&e.affected[i]));
 if(e&&e.type==="rejects")visible.push(16,17);
 const still=new Set();
 for(const line of [0,1]){
   const candidates=sh(visible.filter(i=>(i<16?letters[i]:rejectLetters[i-16]).line===line));
   if(candidates.length>=2){
     const n=clamp(Math.round(candidates.length*(.28+rnd()*.20)),1,candidates.length-1);
     candidates.slice(0,n).forEach(i=>still.add(i));
   }else if(candidates.length===1&&rnd()<.45)still.add(candidates[0]);
   for(const i of ALL.filter(i=>letters[i].line===line&&!visible.includes(i))){
     if(rnd()<.34)still.add(i);
   }
 }
 for(const i of [16,17])if(!visible.includes(i)&&rnd()<.35)still.add(i);
 if(!visible.some(i=>still.has(i)))still.add(pickR(visible));
 if(visible.every(i=>still.has(i)))still.delete(sh(visible)[0]);
 for(const i of still)profiles[i]="still";

 const schedule={profiles,glyphs:[],root};
 for(let i=0;i<18;i++){
   const r=rngFrom(mixHash(root,i+1,0xa511e9b3));
   const type=profiles[i];
   const dates={type,r,map:new Map(),next:0,cursor:{offset:0,slice:0,rgb:0,fault:0}};
   if(type!=="still"){
     const int=(a,b)=>a+Math.floor(r()*(b-a+1));
     dates.speed=r();
     dates.bias=r()<.5?-1:1;
     dates.cursor={offset:int(0,9),slice:int(1,18),rgb:int(0,16),fault:int(12,65)};
   }
   schedule.glyphs.push(dates);
 }
 if(letterSchedules.size>12)letterSchedules.delete(letterSchedules.keys().next().value);
 letterSchedules.set(key,schedule);
 return schedule;
}

function glyphFaultAt(schedule,i,f){
 const p=schedule.glyphs[i];
 if(p.type==="still")return {profile:"still",dx:0,dy:0,slice:null,rgb:null,drop:false,duplicate:null};
 // Cache individual frames sparsely; schedules are extended forwards only.
 const r=p.r;
 const int=(a,b)=>a+Math.floor(r()*(b-a+1));
 const pickR=a=>a[Math.floor(r()*a.length)];
 const sign=()=>r()<.72?p.bias:-p.bias;
 const l=i<16?letters[i]:rejectLetters[i-16];
 while(p.next<=f){
   const frame=p.next++;
   const put=(n,patch)=>{
     const old=p.map.get(n)||{profile:p.type,dx:0,dy:0,slice:null,rgb:null,drop:false,duplicate:null};
     p.map.set(n,{...old,...patch});
   };
   const t=p.type;
   if(frame===p.cursor.offset){
     const hold=int(3,t==="unstable"?6:10);
     const mag=int(1,3);
     let dx=0,dy=0;
     const axis=t==="horizontal"?"x":t==="vertical"?(r()<.8?"y":"x"):
       pickR(t==="mixed"?["x","y","xy","xy"]:["x","x","y","xy"]);
     if(axis==="x"||axis==="xy")dx=sign()*mag;
     if(axis==="y"||axis==="xy")dy=sign()*int(1,3);
     for(let n=frame;n<frame+hold;n++)put(n,{dx,dy});
     const rest=t==="slice"||t==="chromatic"?int(6,22):
       t==="unstable"?int(2,7):int(2,5+Math.round(p.speed*15));
     p.cursor.offset=frame+hold+rest;
   }
   if(frame===p.cursor.slice){
     const b=DATA.bands[l.line];
     const dx=(r()<.5?-1:1)*int(5,l.line===0?16:11);
     const top=l.line===0?DB_TOP:PR_TOP+bottomShift;
     const height=l.line===0?100:40.5;
     const h=height*(.12+r()*.16);
     put(frame,{slice:{y:top+height*(.15+r()*.58),h,dx}});
     p.cursor.slice=frame+(t==="slice"?int(4,15):int(10,38));
   }
   if(frame===p.cursor.rgb){
     const hold=int(2,4);
     const rgb=[(r()<.5?-1:1)*int(2,6),r()<.25?(r()<.5?-1:1):0];
     for(let n=frame;n<frame+hold;n++)put(n,{rgb});
     p.cursor.rgb=frame+hold+(t==="chromatic"?int(5,17):int(13,43));
   }
   if(frame===p.cursor.fault){
     if(r()<.43)put(frame,{drop:true});
     else put(frame,{duplicate:{dx:(r()<.5?-1:1)*int(8,17),dy:pickR([-3,-2,0,0,2,3])}});
     p.cursor.fault=frame+int(35,110);
   }
 }
 return p.map.get(f)||{profile:p.type,dx:0,dy:0,slice:null,rgb:null,drop:false,duplicate:null};
}

function addJitter(original,t,event){
 if(original.kind==="hold")return original;
 const s={...original};
 const f=Math.floor(t*30+1e-5);
 const first=Math.ceil(event.start*30-1e-5);
 const local=Math.max(0,f-first);
 const schedule=letterSchedule(event);
 const glyphs=schedule.glyphs.map((_,i)=>({...glyphFaultAt(schedule,i,local)}));
 // Rare faults affect only one letter on any given frame.
 let faults=0;
 for(let k=0;k<18;k++){
   const i=(k+local)%18;
   if(glyphs[i].drop||glyphs[i].duplicate){
     if(faults++){glyphs[i].drop=false;glyphs[i].duplicate=null;}
   }
 }
 const h=mixHash(schedule.root,local+1,0x713);
 const rnd=rngFrom(h);
 const j={frame:f,localFrame:local,glyphs,alpha:1,ghosts:[]};

 // Retain occasional flashes of removed letters, limited to active letters.
 const slot=local%7;
 const hidden=[];
 if(s.morph){
   for(const i of ALL)if(s.affected&&s.affected[i]&&s.morph[i]&&s.morph[i].visible<=.15&&glyphs[i].profile!=="still")hidden.push(i);
 }else{
   for(const i of ALL)if(s.code[i]&&glyphs[i].profile!=="still")hidden.push(i);
 }
 if(hidden.length&&((slot===0&&rnd()<.45)||(slot===4&&rnd()<.22))){
   const i=hidden[Math.floor(rnd()*hidden.length)];
   if(!glyphs[i].drop&&!glyphs[i].duplicate){
     const usesPunch=s.entry==="punch"||s.exit==="punch";
     j.ghosts.push({i,asCode:rnd()<(s.morph?(usesPunch?.55:.20):.35),alpha:.48});
   }
 }
 // Preserve the normal intermittent glitches. Additional colour corruption is
 // drawn on individual letters rather than across the whole mark.
 return Object.assign(s,{jitter:j});
}

let groupCounter=0;
let normalJitterEvent=null;
const quietState=holdState();
function stateAt(t){
 clock=t;
 ensureTimeline(t+5);
 for(const e of specialEvents){
   if(t>=e.start&&t<e.end)return addJitter(transitionState(e,t),t,{start:e.start,id:e.visualSeed,e});
 }
 while(timeline.length>2&&timeline[0].end<=t)timeline.shift();
 ensureSpecials(t);
 const entry=timeline.find(e=>t>=e.start&&t<e.end);
 if(!entry)return quietState;
 if(entry.s.micro)return {...entry.s,jitter:entry.s.micro};
 if(entry.s.kind==="hold"){
   normalJitterEvent=null;
   if(entry.quiet&&(mode==="capture"||!motion.matches)){
     for(const q of entry.quiet){
       if(t>=q.start&&t<q.end){
         if(specialEvents.some(e=>t>=e.start-.35&&t<e.end+.35))break;
         const local=t-q.start;
         const phase=q.phases.find(p=>local>=p.from&&local<p.to)||q.phases[q.phases.length-1];
         return {...phase.s,jitter:phase.s.micro};
       }
     }
   }
   return entry.s;
 }
 if(!normalJitterEvent||t<normalJitterEvent.start||entry.start>normalJitterEvent.lastEnd+1e-6){
   let idx=timeline.indexOf(entry);
   while(idx>0&&timeline[idx-1].s.kind!=="hold")idx--;
   normalJitterEvent={start:timeline[idx].start,lastEnd:entry.end,id:1};
 }else normalJitterEvent.lastEnd=Math.max(normalJitterEvent.lastEnd,entry.end);
 return addJitter(entry.s,t,normalJitterEvent);
}
function drawHalo(c,l,asCode){
 if(asCode){
   const g=codeGeometry[l.line],pad=4.5/scale;
   // Separate each encoded column from the background field.
   c.fillRect(l.cx-g.w/2-pad,g.top-pad,g.w+pad*2,g.bottom-g.top+pad*2);
 }else{
   c.lineJoin="round";c.lineWidth=15/scale;
   c.stroke(l.path);c.fill(l.path);
 }
}

function drawPlainGlyph(c,l,isHalo,asCode=false){
 if(isHalo){
   c.fillStyle="#fff";c.strokeStyle="#fff";c.lineJoin="round";
   c.lineWidth=15/scale;drawHalo(c,l,asCode);
 }else if(asCode)drawCode(c,l);
 else{c.fillStyle=C.ink;c.fill(l.path);}
}
function fxRandom(g,salt=0){
 return rngFrom(((g.seed||1)^Math.imul((g.frame||0)+1,2654435761)^Math.imul(salt+1,1597334677))>>>0);
}
function logoContext(layer){
 resetLayer(layer);
 layer.x.translate(LX,LY);layer.x.scale(scale,scale);
 return layer.x;
}
function copyRegion(dst,src,x,y,w,h,dx=0,dy=0,alpha=1,dw=w,dh=h){
 if(w<=0||h<=0||dw<=0||dh<=0||alpha<=0)return;
 const c=dst.x;
 c.globalAlpha=clamp(alpha);
 c.drawImage(src.c,x*R,y*R,w*R,h*R,(x+dx)*R,(y+dy)*R,dw*R,dh*R);
 c.globalAlpha=1;
}
function colourLayer(dst,src,colour){
 resetLayer(dst);identity(dst);
 dst.x.drawImage(src.c,0,0);
 dst.x.globalCompositeOperation="source-in";
 dst.x.fillStyle=colour;
 dst.x.fillRect(0,0,dst.c.width,dst.c.height);
 dst.x.globalCompositeOperation="source-over";
}

// Render one group of disappearing or returning letters using a distinct
// digital transition. No canvas readback is needed.
function renderAlternateGroup(layer,s,g,isHalo){
 const v=clamp(g.v);
 if(v<=.001)return;
 const glyphs=g.prefix?rejectLetters:g.indices.map(i=>letters[i]);
 const c=logoContext(fx);
 glyphs.forEach((l,k)=>{
   const index=g.prefix?16+k:g.indices[k];
   withLetterJitter(c,s,index,l,c=>drawPlainGlyph(c,l,isHalo,false),isHalo);
 });
 const top=g.line===0?DB_TOP:PR_TOP+bottomShift;
 const height=g.line===0?100:40.5;
 const y0=Math.floor(LY+top*scale-14),hh=Math.ceil(height*scale+28);
 const x0=Math.floor(LX+Math.min(...glyphs.map(l=>l.x0))*scale-16);
 const x1=Math.ceil(LX+Math.max(...glyphs.map(l=>l.x1))*scale+16);
 const ww=x1-x0;
 const out=fx2;resetLayer(out);identity(out);
 const d=1-v;
 const rnd=fxRandom(g,g.line+(g.prefix?3:0));
 const stableRnd=rngFrom((g.seed+g.line*17+(g.prefix?91:0)+(g.dir==="exit"?123:0))>>>0);
 const tick=g.frame;

 if(v>=.999){
   copyRegion(out,fx,x0,y0,ww,hh);
 }else if(g.method==="shear"){
   const rows=g.line===0?9:6;
   const unit=hh/rows;
   for(let k=0;k<rows;k++){
     const threshold=.48+stableRnd()*.48;
     const direction=stableRnd()<.5?-1:1;
     const speed=.65+stableRnd()*.7;
     if(d>threshold)continue;
     const snapped=Math.ceil(d*7)/7;
     const dx=direction*(12+150*snapped*snapped+35*snapped)*speed*(rnd()<.18?-.45:1);
     copyRegion(out,fx,x0,y0+k*unit,ww,unit+.4,dx,0,1);
   }
 }else if(g.method==="rgb"){
   const channels=isHalo?[["#fff",-1],["#fff",1]]:
      [[C.ch1,-1],[theme==="dark"?"#00e676":"#00a86b",0],[C.ch3,1]];
   const spread=12+125*d;
   const alpha=clamp(v*1.45);
   // Leave a shrinking core, then pull coloured channels away from it.
   if(d<.65)copyRegion(out,fx,x0,y0,ww,hh,0,0,clamp(1-d/.65));
   channels.forEach(([colour,k],n)=>{
     colourLayer(fx3,fx,colour);
     const stretch=1+(g.line===0?.45:.3)*d;
     for(let trail=3;trail>=0;trail--){
       const offset=k*(spread*(1-trail*.19))+(k===0?(rnd()-.5)*18:0);
       const alpha2=alpha*(trail===0?.88:.18*(1-trail/4));
       const dy=k*(4+12*d);
       copyRegion(out,fx3,x0,y0,ww,hh,
         offset+(k<0?-ww*(stretch-1)*.25:0),dy,alpha2,
         ww*(1+(stretch-1)*.25),hh);
     }
   });
 }else if(g.method==="pixels"){
   const block=6+Math.round(d*16);
   const bw=Math.max(1,Math.ceil(ww/block)),bh=Math.max(1,Math.ceil(hh/block));
   // Pixelation grows as blocks and scanlines drop out.
   identity(fx3);fx3.x.clearRect(0,0,fx3.c.width,fx3.c.height);
   fx3.x.imageSmoothingEnabled=true;
   fx3.x.drawImage(fx.c,x0*R,y0*R,ww*R,hh*R,0,0,bw,bh);
   out.x.imageSmoothingEnabled=false;
   out.x.globalAlpha=clamp(v*2.2);
   if(d<.12)copyRegion(out,fx,x0,y0,ww,hh);
   else out.x.drawImage(fx3.c,0,0,bw,bh,x0*R,y0*R,ww*R,hh*R);
   out.x.globalAlpha=1;
   out.x.globalCompositeOperation="destination-out";
   const cols=Math.ceil(ww/(block*1.5)),rows=Math.ceil(hh/(block*1.5));
   for(let row=0;row<rows;row++)for(let col=0;col<cols;col++){
     const n=stableRnd();
     const sweep=(g.dir==="entry"?col/cols:1-col/cols)*.30;
     const threshold=n*.70+sweep;
     if(d*.98+.02>threshold|| (d>.25&&rnd()<.08)){
       out.x.fillRect((x0+col*block*1.5)*R,(y0+row*block*1.5)*R,
         (block*1.5+.5)*R,(block*1.5+.5)*R);
     }
   }
   if(d>.18){
     for(let yy=y0+(tick%4);yy<y0+hh;yy+=5){
       out.x.fillRect(x0*R,yy*R,ww*R,Math.max(1,d*2.5)*R);
     }
   }
   out.x.globalCompositeOperation="source-over";
 }else if(g.method==="stutter"){
   // Irregular bursts: letters and doubled afterimages switch on and off.
   const pattern=[1,1,0,1,0,0,1,0,1,1,0,0,1,0,0,0];
   const p=pattern[(tick+g.line*3)%pattern.length];
   const on=d<.12?true:d>.9?(rnd()<.25): (rnd()<(.25+.75*v)*(p?1:.55));
   const doubleX=(tick%2?1:-1)*(10+32*d);
   const doubleY=(tick%3===0?-1:1)*(5+10*d);
   if(on){
     copyRegion(out,fx,x0,y0,ww,hh,doubleX*1.8,-doubleY,.22);
     copyRegion(out,fx,x0,y0,ww,hh,doubleX,doubleY,.55);
     copyRegion(out,fx,x0,y0,ww,hh,0,0,1);
   }else if(tick%2===0&&v>.15){
     // A faint doubled remnant remains on some off frames.
     copyRegion(out,fx,x0,y0,ww,hh,doubleX,0,.28);
     copyRegion(out,fx,x0,y0,ww,hh,-doubleX,0,.28);
   }
 }else if(g.method==="roll"){
   // Slip in one direction through a clipped band. The returning edge is only
   // a faint afterimage, so disappearing letters do not roll fully back in.
   const direction=g.dir==="entry"?1:-1;
   const step=Math.ceil(d*10)/10;
   const jump=(tick%5===1?1:tick%5===3?-.35:0)*(4+10*d);
   const amount=clamp(step*.95+jump/hh*(d>.1?1:0));
   const alpha=d>.78?clamp((1-d)/.22):1;
   const shake=tick%4===0?(rnd()-.5)*12:0;
   const shift=direction*amount*hh;
   out.x.save();
   out.x.beginPath();
   out.x.rect((x0-30)*R,y0*R,(ww+60)*R,hh*R);
   out.x.clip();
   copyRegion(out,fx,x0,y0,ww,hh,shake,shift,alpha);
   if(d>.12&&d<.88){
     copyRegion(out,fx,x0,y0,ww,hh,shake,shift-direction*hh,.38*alpha);
   }
   out.x.restore();
 }
layer.x.save();
 layer.x.setTransform(1,0,0,1,0,0);
 layer.x.globalAlpha=1;layer.x.globalCompositeOperation="source-over";
 layer.x.drawImage(out.c,0,0);
 layer.x.restore();
}

function drawRedactedDate(layer,s,isHalo){
 const c=layer.x;
 c.save();
 c.setTransform(R,0,0,R,0,0);c.translate(LX,LY);c.scale(scale,scale);
 const ink="#0b0b0b";
 if(s.dateBase>0){
   c.globalAlpha=s.dateBase;
   for(const l of letters){
     if(isHalo){
       c.strokeStyle="#fff";c.lineWidth=8;c.stroke(l.path);
       c.fillStyle="#fff";
     }else c.fillStyle=C.ink;
     c.fill(l.path);
   }
 }
 c.globalAlpha=s.dateAlpha;
 const colour=isHalo?"#fff":(theme==="dark"?C.ink:"#0b0b0b");
 c.fillStyle=colour;
 const top=DB_TOP+10, bottom=PR_BOTTOM+bottomShift-8;
 const height=bottom-top;
 const cell=112,gap=12;
 const total=cell*4+gap*3;
 const left=(LW-total)/2+(s.dateShift||0);
 for(let i=0;i<4;i++){
   const x=left+i*(cell+gap);
   if(i>=2){
     c.beginPath();
     c.moveTo(x,top+height*.19);
     c.lineTo(x+cell,top+height*.17);
     c.lineTo(x+cell-1,top+height*.82);
     c.lineTo(x+cell*.48,top+height*.84);
     c.lineTo(x+1,top+height*.81);
     c.closePath();c.fill();
   }else if(s.dateCode){
     const punched=new Set(hollerith("19"[i]));
     for(let r=0;r<12;r++){
       const y=top+height*.1+r*(height*.8/12);
       if(punched.has(r))c.fillRect(x+cell*.25,y,cell*.5,height*.8/12*.68);
       else{
         c.save();c.globalAlpha=s.dateAlpha*.22;
         c.fillRect(x+cell*.44,y+height*.012,cell*.12,height*.018);
         c.restore();
       }
     }
   }else{
     c.font='140px "Fjalla One", Impact, sans-serif';
     c.textAlign="center";c.textBaseline="alphabetic";
     c.save();
     c.translate(x+cell/2,top+height*.88);
     const metrics=c.measureText("19"[i]);
     const gh=metrics.actualBoundingBoxAscent||100;
     c.scale(1,(height*.78)/gh);
     c.fillText("19"[i],0,0);
     c.restore();
   }
 }
 c.restore();
}

function drawGlyphs(layer,s,isHalo=false){
 if(s.redactedDate){
   resetLayer(layer);
   drawRedactedDate(layer,s,isHalo);
   return;
 }
 const j=s.jitter;
 if(!j){drawOriginalGlyphs(layer,s,isHalo);return;}

 // Draw the existing artwork with per-letter offsets. Individual letters are
 // handled by the underlying function through the optional jitter transforms.
 drawOriginalGlyphs(layer,s,isHalo);
 if(s.altGroups)for(const g of s.altGroups)renderAlternateGroup(layer,s,g,isHalo);

 const c=layer.x;
 c.save();c.setTransform(R,0,0,R,0,0);c.translate(LX,LY);c.scale(scale,scale);
 for(const g of j.ghosts){
   const l=letters[g.i],q=j.glyphs[g.i];
   if(!s.morph)continue;
   c.save();c.translate(q.dx/scale,q.dy/scale);
   c.globalAlpha=g.alpha;
   drawPlainGlyph(c,l,isHalo,g.asCode);
   c.restore();
 }
 c.restore();
}

function withLetterJitter(c,s,index,l,draw,isHalo=false){
 const q=s.jitter&&s.jitter.glyphs[index];
 if(!q||q.profile==="still"){draw(c);return;}
 if(q.drop)return;

 function render(target,ox=0,oy=0){
   target.save();
   target.translate((q.dx+ox)/scale,(q.dy+oy)/scale);
   if(!q.slice){draw(target);target.restore();return;}
   const top=q.slice.y,bottom=top+q.slice.h;
   const left=l.x0-160,width=l.x1-l.x0+320;
   // Draw the upper and lower portions separately to avoid overlapping clips.
   for(const [y0,y1] of [[-2000,top],[bottom,4000]]){
     target.save();target.beginPath();
     target.rect(left,y0,width,y1-y0);target.clip();
     draw(target);target.restore();
   }
   target.translate(q.slice.dx/scale,0);
   target.beginPath();target.rect(left,top,width,bottom-top);target.clip();
   draw(target);target.restore();
 }

 if(q.rgb){
   const b=DATA.bands[l.line];
   const x0=Math.max(0,Math.floor((LX+l.x0*scale-110)*R));
   const y0=Math.max(0,Math.floor((LY+b.y*scale-45)*R));
   const x1=Math.min(letterScratch.c.width,Math.ceil((LX+l.x1*scale+110)*R));
   const y1=Math.min(letterScratch.c.height,Math.ceil((LY+(b.y+b.h)*scale+45)*R));
   const w=x1-x0,h=y1-y0;
   if(w>0&&h>0){
     const sc=logoContext(letterScratch);
     render(sc);
     const cols=isHalo?["#fff","#fff"]:[C.ch1,C.ch3];
     for(let k=0;k<2;k++){
       const cc=letterColour.x;
       identity(letterColour);
       cc.clearRect(x0,y0,w,h);
       cc.drawImage(letterScratch.c,x0,y0,w,h,x0,y0,w,h);
       cc.globalCompositeOperation="source-in";
       cc.fillStyle=cols[k];cc.fillRect(x0,y0,w,h);
       cc.globalCompositeOperation="source-over";
       const d=k===0?-1:1;
       c.save();c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;
       c.drawImage(letterColour.c,x0,y0,w,h,
         x0+Math.round(d*q.rgb[0]*R),y0+Math.round(d*q.rgb[1]*R),w,h);
       c.restore();
     }
     c.save();c.setTransform(1,0,0,1,0,0);
     c.drawImage(letterScratch.c,x0,y0,w,h,x0,y0,w,h);
     c.restore();
   }
 }else render(c);
 if(q.duplicate){
   c.save();c.globalAlpha=isHalo?1:.58;
   render(c,q.duplicate.dx,q.duplicate.dy);
   c.restore();
 }
}

function drawOriginalGlyphs(layer,s,isHalo=false){
 resetLayer(layer);
 const c=layer.x;
 c.translate(LX,LY);c.scale(scale,scale);
 for(let i=0;i<letters.length;i++){
   if(s.hidden&&s.hidden[i])continue;
   withLetterJitter(c,s,i,letters[i],c=>{
   if(s.jitter&&!s.morph){
     const g=s.jitter.ghosts.find(g=>g.i===i);
     if(g){
       c.save();c.globalAlpha=Math.min(1,g.alpha+.35);
       drawPlainGlyph(c,letters[i],isHalo,g.asCode);
       c.restore();return;
     }
   }
   const l=letters[i],b=DATA.bands[l.line];
   if(s.morph&&s.morph[i]){if(!s.morph[i].alternate)drawMorphGlyph(c,l,s.morph[i],isHalo);return;}
   const split=s.splits.find(p=>p.i===i);
   const draw=(asCode)=>{
     if(isHalo){c.fillStyle="#fff";c.strokeStyle="#fff";drawHalo(c,l,asCode);}
     else if(asCode)drawCode(c,l);
     else{c.fillStyle=C.ink;c.fill(l.path);}
   };
   if(!split)draw(s.code[i]);
   else{
     const cut=b.y+b.h*split.at;
     for(let part=0;part<2;part++){
       c.save();c.beginPath();
       const x=l.x0-16,w=(l.x1-l.x0)+32;
       c.rect(x,part===0?b.y:cut,w,part===0?cut-b.y:b.y+b.h-cut);
       c.clip();
       draw(part===0?!split.flip:split.flip);
       c.restore();
     }
   }
   },isHalo);
 }
 if(s.prefix){
   rejectLetters.forEach((l,i)=>withLetterJitter(c,s,16+i,l,c=>drawMorphGlyph(c,l,s.prefix[i],isHalo),isHalo));
 }else if(s.kind==="rejects"){
   for(const l of rejectLetters){
     if(isHalo){
       c.fillStyle="#fff";c.strokeStyle="#fff";
       c.lineJoin="round";c.lineWidth=15/scale;
       c.stroke(l.path);c.fill(l.path);
     }else{c.fillStyle=C.ink;c.fill(l.path);}
   }
 }
}
function drawBase(s){drawGlyphs(base,s,false);}

function identity(l){l.x.setTransform(1,0,0,1,0,0);l.x.globalAlpha=1;l.x.globalCompositeOperation="source-over";l.x.imageSmoothingEnabled=false;}

function tint(dst,src,colour){
 resetLayer(dst);identity(dst);
 dst.x.drawImage(src.c,0,0);
 dst.x.globalCompositeOperation="source-in";
 dst.x.fillStyle=colour;dst.x.fillRect(0,0,dst.c.width,dst.c.height);
 dst.x.globalCompositeOperation="source-over";
}

function distort(src,dst,s,tearColour){
 resetLayer(dst);identity(dst);
 let y=0;
 for(const sl of s.slices){
   const sy=Math.round(sl.y*R),sh=Math.round(sl.h*R);
   if(sy>y)dst.x.drawImage(src.c,0,y,src.c.width,sy-y,0,y,src.c.width,sy-y);
   dst.x.drawImage(src.c,0,sy,src.c.width,sh,Math.round(sl.dx*R),sy,src.c.width,sh);
   y=sy+sh;
 }
 if(y<src.c.height)dst.x.drawImage(src.c,0,y,src.c.width,src.c.height-y,0,y,src.c.width,src.c.height-y);

 for(const t of s.tears){
   const x=Math.max(0,Math.round(t.x*R)),yy=Math.max(0,Math.round(t.y*R));
   const w=Math.min(src.c.width-x,Math.round(t.w*R));
   const h=Math.min(src.c.height-yy,Math.round(t.h*R));
   if(w<=0||h<=0)continue;
   const bw=Math.max(1,Math.round(t.w/t.block)),bh=Math.max(1,Math.round(t.h/t.block));
   identity(tiny);tiny.x.clearRect(0,0,tiny.c.width,tiny.c.height);
   tiny.x.imageSmoothingEnabled=true;
   tiny.x.drawImage(src.c,x,yy,w,h,0,0,bw,bh);
   const tc=tiny.x.getImageData(0,0,bw,bh);
   for(let p=0;p<tc.data.length;p+=4){
     const a=tc.data[p+3]>85?255:0;
     tc.data[p]=tearColour[0];tc.data[p+1]=tearColour[1];tc.data[p+2]=tearColour[2];tc.data[p+3]=a;
   }
   tiny.x.putImageData(tc,0,0);
   dst.x.clearRect(x,yy,w,h);
   dst.x.imageSmoothingEnabled=false;
   dst.x.drawImage(tiny.c,0,0,bw,bh,x+Math.round(t.dx*R),yy+Math.round(t.dy*R),w,h);
 }
}

function paint(s){
 current=s;
 if(s.kind==="rejects")rejectsDisplayed=true;
 drawBackground();
 drawBase(s);
 drawGlyphs(halo,s,true);
 const distorted=s.slices.length||s.tears.length;
 let fg=base,mask=halo;
 if(distorted){
   distort(base,sliced,s,C.tear);
   distort(halo,haloSliced,s,[255,255,255]);
   fg=sliced;mask=haloSliced;
 }
 // Cut the background away immediately around the mark, including displaced pieces.
 const b=bgLayer.x;
 identity(bgLayer);
 b.globalCompositeOperation="destination-out";
 const offsets=[[0,0]];
 if(s.rgb)offsets.push([s.rgb[0],s.rgb[1]],[-s.rgb[0],-s.rgb[1]]);
 for(const [dx,dy] of offsets)b.drawImage(mask.c,Math.round(dx*R),Math.round(dy*R));
 b.globalCompositeOperation="source-over";

 ctx.setTransform(1,0,0,1,0,0);
 ctx.drawImage(bgLayer.c,0,0);

 const out=ctx;
 if(s.rgb&&theme==="dark"){
   const channels=[[red,C.ch1,-1],[green,C.ch2,0],[blue,C.ch3,1]];
   // Composite additive channels together first so they also work on transparency.
   for(const [l,col,k] of channels)tint(l,fg,col);
   if(!transparent){
     out.globalCompositeOperation="lighter";
     for(const [l,col,k] of channels)out.drawImage(l.c,Math.round(s.rgb[0]*k*R),Math.round(s.rgb[1]*k*R));
     out.globalCompositeOperation="source-over";
   }else{
     // Preserve the dark theme's additive colour split when the page is transparent.
     const xs=s.rgb[0],ys=s.rgb[1];
     for(const [l,col,k] of [[red,"#ff3048",-1],[blue,"#00d5ff",1]]){
       tint(l,fg,col);
       out.drawImage(l.c,Math.round(xs*k*R),Math.round(ys*k*R));
     }
   }
 }else if(s.rgb){
   // Subtractive inks on light paper: cyan to one side, magenta to the other.
   tint(red,fg,C.ch1);
   tint(blue,fg,C.ch3);
   tint(green,fg,C.ch2);
   out.globalCompositeOperation=transparent?"source-over":"multiply";
   out.drawImage(red.c,Math.round(-s.rgb[0]*R),Math.round(-s.rgb[1]*R));
   out.drawImage(blue.c,Math.round(s.rgb[0]*R),Math.round(s.rgb[1]*R));
   out.globalCompositeOperation="source-over";
 }
 // Keep the central strokes and punch slots crisp in the theme's ink colour.
 out.drawImage(fg.c,0,0);
 begin(ctx);
}


const themeBtn=document.getElementById("theme");
const transBtn=document.getElementById("transparency");
function applyTheme(next=theme,clear=transparent){
 theme=next==="light"?"light":"dark";
 transparent=!!clear;
 const el=document.documentElement;
 el.dataset.theme=theme;
 el.dataset.transparent=String(transparent);
 const css=getComputedStyle(el);
 const v=name=>css.getPropertyValue(name).trim();
 C={
  bg:v("--dp-background"),ink:v("--dp-ink"),guide:v("--dp-code-guide"),
  slots:[v("--dp-slot-1"),v("--dp-slot-2"),v("--dp-slot-3")],
  word:v("--dp-slot-word"),empty:v("--dp-slot-empty"),border:v("--dp-card-border"),
  ch1:v("--dp-glitch-1"),ch2:v("--dp-glitch-2"),ch3:v("--dp-glitch-3")
 };
 const probe=document.createElement("canvas").getContext("2d");
 probe.fillStyle=C.ink;
 const hex=probe.fillStyle;
 C.tear=/^#[0-9a-f]{6}$/i.test(hex)?[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)):(theme==="light"?[0,0,0]:[255,255,255]);
 if(field)field.setOptions({theme,colors:fieldColors()});
 themeBtn.textContent=theme==="light"?"Dark background":"Light background";
 transBtn.setAttribute("aria-pressed",String(transparent));
 transBtn.textContent=transparent?"Solid background":"Transparent background";
}
function rememberTheme(){
 try{
   const u=new URL(location.href);
   u.searchParams.set("theme",theme);
   u.searchParams.delete("bg");
   if(transparent)u.searchParams.set("transparent","1");else u.searchParams.delete("transparent");
   history.replaceState(null,"",u);
 }catch(e){}
}
applyTheme();
themeBtn.addEventListener("click",()=>{applyTheme(theme==="light"?"dark":"light",transparent);rememberTheme();paint(current);});
transBtn.addEventListener("click",()=>{applyTheme(theme,!transparent);rememberTheme();paint(current);});

let paused=false;
const pauseBtn=document.getElementById("pause");
const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
function setPaused(p){paused=p;pauseBtn.textContent=p?"Play":"Pause";document.body.classList.toggle("paused",p);}
pauseBtn.addEventListener("click",()=>{setPaused(!paused);});
document.getElementById("glitch").addEventListener("click",()=>{
 if(mode!=="live")return;
 if(specialEvents.some(e=>clock>=e.start-.55&&clock<e.end+.28))return;
 timeline=[];queuedUntil=clock;
 const mark=timeline.length;
 appendEvent(weighted([["full",4],["partial",3],["stutter",2],["line",1]]));
 const length=durationFrom(mark);
 if(fixedConflict(clock,clock+length)){
   timeline.splice(mark);
   appendInterleaved();
 }else{
   let quiet=quietDuration();
   const nextFixed=specialEvents.find(e=>e.start>=clock+length&&e.start<clock+length+quiet);
   if(nextFixed)quiet=nextFixed.end+logTime(.15,1.0)-clock-length;
   appendHold(quiet);
 }
 ensureTimeline();
 setPaused(false);
});
document.addEventListener("keydown",e=>{
 if(e.code==="Space"&&e.target===document.body){e.preventDefault();setPaused(!paused);}
});

let last=null;
let pageVisible=true;
function frame(now){
 if(mode==="live"){
   const active=!paused&&!document.hidden&&pageVisible;
   if(last!==null&&active){
     const dt=Math.min(.1,Math.max(0,(now-last)/1000));
     time+=dt;updateBackground(dt);
   }
   if(active)paint(stateAt(time));
 }
 last=now;
 requestAnimationFrame(frame);
}
if(window.IntersectionObserver){
 new IntersectionObserver(entries=>{pageVisible=entries[entries.length-1].isIntersecting;}).observe(canvas);
}

resize();
applyTheme();
const initialHold=initialDuration();
initBackground();
initSpecials(false);
appendHold(initialHold);
ensureTimeline();
if(motion.matches)setPaused(true);
paint(stateAt(time));
motion.addEventListener?.("change",e=>{
 if(e.matches){
   setPaused(true);
   if(mode==="live"&&current.quiet)paint(holdState());
 }
});
window.addEventListener("resize",()=>{resize(mode==="capture");paint(current);});
requestAnimationFrame(frame);

// Capture uses the same continuously generated sequence as live playback.
// Only the recording fixes a seed, so dark and light previews can be compared.
document.fonts.load('16px "Fjalla One"');
document.fonts.load('600 16px "Libre Franklin"');
let recorded=[];
window.logoDemo={
 data:DATA,encode:hollerith,
 startCapture(captureSeed=1957,duration=24,render=true){
   mode="capture";document.body.classList.add("capture");
    captureTransitionSeed=captureSeed;
   random=rngFrom(captureSeed);
   bgSeed=(captureSeed^0x9e3779b9)>>>0;
   wordRandom=rngFrom(captureSeed^0x85ebca6b);
   letterSchedules.clear();normalJitterEvent=null;
   rejectsDisplayed=false; // Only offline recording starts a fresh capture.
   resize(true);time=0;clock=0;
   initBackground();
   timeline=[];queuedUntil=0;eventCount=0;recentEvents=[];
   timingRandom=rngFrom((captureSeed^0x27d4eb2f)>>>0);
   quietRandom=rngFrom((captureSeed^0x6a09e667)>>>0);
   previousQuietType=null;previousQuietLetter=-1;
   appendHold(initialDuration());
   initSpecials(true);
   ensureSpecials(duration+4);
   // The foreground timeline is generated incrementally, but foreground and
   // background use separate random streams.
   ensureTimeline(duration+4);
   recorded=timeline.map((t,i)=>({i,start:t.start,end:t.end,kind:t.s.kind,
     code:t.s.code.filter(Boolean).length,stable:!!t.s.stable,event:t.s.kind==="hold"?null:t.event,
     rgb:!!t.s.rgb}));
   if(render)paint(stateAt(0));
   return recorded;
 },
 step(dt,render=true){
   time+=dt;updateBackground(dt);
   const s=stateAt(time);
   if(render)paint(s);else current=s;
   return {time,kind:s.kind,code:s.code.filter(Boolean).length};
 },
 setTheme(t,clear=false){applyTheme(t,clear);paint(current);},
 getWordGlitches(){return WORD_GLITCHES.map(e=>({word:e.word,top:e.top||null,bottom:e.bottom||null,line:e.combo?null:e.line,hidden:e.hidden.slice()}));},
 getSpecials(){return specialEvents.map(e=>({type:e.type,recurring:!!e.recurring,word:e.word,entry:e.entry,exit:e.exit,start:e.start,end:e.end,flashStart:e.flashStart,flashEnd:e.flashEnd,phases:e.phases.map(p=>({...p}))}));},
 getTimeline(){return timeline.map(e=>({start:e.start,end:e.end,kind:e.s.kind,event:e.event||null,
     quiet:(e.quiet||[]).map(q=>({type:"quiet",effect:q.type,start:q.start,end:q.end,intensity:q.intensity,letters:q.letters.slice()}))}));},
 getBackground(){return field;},
 getTime(){return time;},
 inspect(){
   const bg=field.inspect();
   return {theme,transparent,seed,time,active:bg.active,positions:bg.positions,words:bg.words,current:current,
     rejectsDisplayed,
     layout:{scale,LX,LY,gap:LOCKUP.gap*scale,
       code:codeGeometry.map(g=>({...g})),
       letters:letters.map(l=>({ch:l.ch,line:l.line,cx:l.cx,dy:l.dy}))}};
 }
};
})();
