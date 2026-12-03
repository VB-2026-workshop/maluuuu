export function painter(canvas, atlasUrl) {
  const ctx=canvas.getContext('2d');
  const art=new Image();
  let current=3;
  let daylight=false;
  let ready=false;

  function paint(chapter, dawn=false) {
    current=chapter;
    daylight=dawn;
    const width=Math.round(canvas.clientWidth*Math.min(2,devicePixelRatio||1));
    const height=Math.round(canvas.clientHeight*Math.min(2,devicePixelRatio||1));
    if(!width||!height) return;
    canvas.width=width;
    canvas.height=height;
    if (ready) {
      const tileW=art.naturalWidth/2, tileH=art.naturalHeight/3;
      const tile=(dawn?1:chapter);
      const camp=tile===2;
      const pictureHeight=camp?height*.84:height;
      const factor=Math.max(width/(tileW-4),pictureHeight/(tileH-4));
      const sourceW=width/factor, sourceH=pictureHeight/factor;
      const left=tile%2*tileW+2+(tileW-sourceW-4)*(camp?.14:.5);
      const top=Math.floor(tile/2)*tileH+(tileH-sourceH)/2;
      ctx.fillStyle='#111511';
      ctx.fillRect(0,0,width,height);
      ctx.drawImage(art,left,top,sourceW,sourceH,0,0,width,pictureHeight);
      if(camp){
        const fade=ctx.createLinearGradient(0,pictureHeight*.87,0,pictureHeight);
        fade.addColorStop(0,'#11151100');
        fade.addColorStop(1,'#111511');
        ctx.fillStyle=fade;
        ctx.fillRect(0,pictureHeight*.87,width,pictureHeight*.13);
      }
      return;
    }
    ctx.save();
    ctx.scale(width/1200,height/690);
    procedural(ctx,dawn?1:chapter,dawn);
    ctx.restore();
  }

  if(atlasUrl){
    art.onload=()=>{ready=true;paint(current,daylight);};
    art.src=atlasUrl;
  }
  new ResizeObserver(()=>paint(current,daylight)).observe(canvas);
  return paint;
}

function procedural(ctx,chapter,dawn) {
  let seed=8721+chapter;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  function shape(points,fill){
    ctx.beginPath();
    points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.closePath();
    ctx.fillStyle=fill;
    ctx.fill();
  }
  function glow(x,y,r,color){
    const gradient=ctx.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,color);
    gradient.addColorStop(1,'#0000');
    ctx.fillStyle=gradient;
    ctx.fillRect(x-r,y-r,2*r,2*r);
  }
  const sky=ctx.createLinearGradient(0,0,0,690);
  sky.addColorStop(0,dawn?'#34444a':'#111a18');
  sky.addColorStop(.55,dawn?'#9f8270':chapter===5?'#625e37':'#3d5045');
  sky.addColorStop(1,'#141b19');
  ctx.fillStyle=sky;
  ctx.fillRect(0,0,1200,690);
  if(chapter===5){
    shape([[0,0],[1200,0],[910,200],[406,200]],'#282a22');
    shape([[0,0],[406,200],[406,480],[0,690]],'#68684c');
    shape([[1200,0],[910,200],[910,480],[1200,690]],'#515239');
    shape([[0,690],[406,480],[910,480],[1200,690]],'#353832');
    ctx.fillStyle='#191b16';ctx.fillRect(641,254,151,229);
    ctx.fillStyle='#3f4440';ctx.fillRect(945,149,170,47);
    ctx.strokeStyle='#86836880';
    for(let y=0;y<690;y+=38){
      ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(405,200+(y/690)*280);ctx.stroke();
    }
    ctx.fillStyle='#d4ca8e';ctx.fillRect(545,117,212,9);
    glow(658,131,242,'#d5be7a61');
  }else if(chapter===0){
    shape([[0,690],[514,300],[702,300],[1200,690]],'#252c2b');
    shape([[529,580],[597,326],[610,326],[605,580]],'#959684');
    ctx.fillStyle='#101817';ctx.fillRect(502,172,212,138);
    ctx.fillStyle='#8a372b';ctx.fillRect(611,303,18,6);
    ctx.fillStyle='#8a372b';ctx.fillRect(648,303,18,6);
    glow(621,311,81,'#a1544071');
    shape([[0,550],[232,522],[912,518],[1200,576],[1200,690],[0,690]],'#100f10');
  }else{
    if(chapter<3){
      ctx.fillStyle=dawn?'#6f746b':'#455650';ctx.fillRect(0,331,1200,108);
      for(let i=0;i<170;i++){
        ctx.fillStyle=i%5===0?'#a7a2844a':'#80959036';
        ctx.fillRect(rand()*1200,331+rand()*93,12+rand()*95,1);
      }
    }
    const looks=chapter===3;
    for(let i=0;i<105;i++){
      const x=rand()*1280-40;
      if(looks && x>550 && x<745 && i%4) continue;
      const base=400+rand()*126;
      const h=75+rand()*(looks?480:265);
      const bend=rand()*53-29;
      const w=3+rand()*15;
      const color=i%4?'#202b24':'#17211c';
      shape([[x-w,base],[x+bend,base-h],[x+bend+w*.32,base-h],[x+w,base]],color);
      for(let j=0;j<3;j++){
        const level=base-h+j*h*.17;
        shape([[x+bend-23-j*6,level+27],[x+bend+4,level-25],[x+bend+30+j*5,level+26]],color);
      }
    }
    shape([[0,472],[331,437],[542,470],[733,440],[1200,462],[1200,690],[0,690]],'#262c24');
    if(looks){
      shape([[226,690],[628,390],[659,393],[972,690]],'#4d5041');
      glow(654,382,267,'#c3b99150');
    }else if(chapter<3){
      for(const [x,y,w] of [[582,470,174],[826,499,225],[1046,476,119]]){
        shape([[x-w*.53,y],[x,y-w*.44],[x+w*.58,y]],'#5b5b47');
        shape([[x-10,y],[x+4,y-w*.36],[x+42,y]],'#282c24');
      }
      if(chapter===2){
        const x=735,y=537;
        for(let i=0;i<16;i++){
          const spread=rand()*53-26;
          shape([[x+spread-8,y],[x+spread+rand()*26-13,y-rand()*55],[x+spread+9,y]],i%2?'#be7741':'#d5a970');
        }
        glow(x,y-13,230,'#b7673e72');
      }
    }else{
      for(const [x,y,w,h] of [[620,462,211,332],[831,487,166,303]]){
        ctx.fillStyle='#66675c';ctx.fillRect(x,y-h,w,h);
        ctx.fillStyle='#303b34';ctx.fillRect(x-6,y-h-9,w+12,10);
        for(let i=0;i<4;i++){
          ctx.fillStyle='#353f39';ctx.fillRect(x+27,y-57-i*72,79,28);
        }
      }
      ctx.fillStyle='#b3955d';ctx.fillRect(851,463,87,16);
      glow(882,469,111,'#a9966c68');
    }
  }
  for(let i=0;i<2500;i++){
    ctx.fillStyle=i%2?'#e9e8c011':'#080d0c18';
    ctx.fillRect(rand()*1200,rand()*690,1+rand()*3,1+rand()*2);
  }
}
