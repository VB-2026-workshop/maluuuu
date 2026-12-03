const crop=[58,161,1820,1020];
const route=[[1378,981],[1320,922],[1260,847],[1200,811],[1130,784],[1070,749],[1035,698],[1047,647],[1090,622],[1119,601]];
const bend=[[1378,981],[1340,952],[1294,896],[1310,862],[1314,824],[1280,792],[1184,783],[1070,749],...route.slice(6)];
const fork=[bend[2],[1240,882],[1170,833],[1124,792],bend[7]];
const stops=[
  { point:0, label:'營地', stage:1, dx:17, dy:9 },
  { point:5, label:'林徑轉折', stage:3, dx:-88, dy:11 },
  { point:9, label:'錯層度假屋', stage:4, dx:18, dy:-8 },
];

function position(canvas,[x,y]){
  return [(x-crop[0])/crop[2]*canvas.width,(y-crop[1])/crop[3]*canvas.height];
}

export function siteMap(canvas, source,{branched=false}={}){
  const ctx=canvas.getContext('2d');
  const backdrop=document.createElement('canvas');
  backdrop.width=canvas.width;
  backdrop.height=canvas.height;
  const base=backdrop.getContext('2d',{willReadFrequently:true});
  const original=new Image();
  let hasBase=false;
  let chapter=1;

  function plot(stage){
    chapter=stage;
    ctx.fillStyle='#151914';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    if(hasBase) ctx.drawImage(backdrop,0,0);
    const path=branched?bend:route;
    const last=stage<3?0:stage===3?5:route.length-1;
    ctx.lineWidth=2.1;
    ctx.lineJoin='round';
    const activePath=path.slice(0,branched?(last===5?8:last===0?1:path.length):last+1);
    const segments=[[path,'#b9a885',[6,5]],[activePath,'#f4c58c',[]]];
    if(branched) segments.push([fork,'#8a927f',[3,5]]);
    for(const [points,color,dash] of segments){
      ctx.setLineDash(dash);
      ctx.strokeStyle=color;
      ctx.beginPath();
      for(const [i,point] of points.entries()) {
        const [x,y]=position(canvas,point);
        if(i===0) ctx.moveTo(x,y);
        else ctx.lineTo(x,y);
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.font='700 18px "Microsoft JhengHei", system-ui, sans-serif';
    for(const stop of stops){
      const [x,y]=position(canvas,route[stop.point]);
      const active=stop.point===last;
      ctx.fillStyle=stage>=stop.stage?'#edbd84':'#a49c83';
      ctx.beginPath();
      ctx.arc(x,y,active?6.8:4.3,0,Math.PI*2);
      ctx.fill();
      if(active){
        ctx.strokeStyle='#f5d1a0a6';
        ctx.beginPath();
        ctx.arc(x,y,11,0,Math.PI*2);
        ctx.stroke();
      }
      ctx.lineWidth=5;
      ctx.strokeStyle='#151914';
      ctx.strokeText(stop.label,x+stop.dx,y+stop.dy);
      ctx.fillStyle='#f3e1c4';
      ctx.fillText(stop.label,x+stop.dx,y+stop.dy);
    }
  }

  original.onload=()=>{
    base.drawImage(original,...crop,0,0,canvas.width,canvas.height);
    const pixels=base.getImageData(0,0,canvas.width,canvas.height);
    const rgba=pixels.data;
    for(let i=0;i<rgba.length;i+=4){
      const red=rgba[i], green=rgba[i+1], blue=rgba[i+2];
      const delta=Math.max(red,green,blue)-Math.min(red,green,blue);
      const boundary=red-green>delta*.62 && red-blue>delta*.67 && delta>95;
      const strength=Math.min(1,Math.max(delta,255-(red+green+blue)/3)*.016);
      const tone=boundary?[170,116,77]:[121,139,117];
      rgba[i]=21+strength*tone[0];
      rgba[i+1]=25+strength*tone[1];
      rgba[i+2]=20+strength*tone[2];
      rgba[i+3]=255;
    }
    base.putImageData(pixels,0,0);
    hasBase=true;
    plot(chapter);
  };
  if(source) original.src=source;
  return plot;
}
