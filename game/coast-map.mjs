import { bounds, homes, shoreX, trails } from './coast-layout.mjs';

export function makeMap(canvas) {
  const width=canvas.width;
  const height=canvas.height;
  const inset=25;
  const xScale=(width-inset*2)/(bounds.east-bounds.west+14);
  const zScale=(height-inset*2)/(bounds.south-bounds.north+6);
  const xAt=x=>inset+(x-bounds.west)*xScale;
  const yAt=z=>inset+(z-bounds.north)*zScale;
  const background=document.createElement('canvas');
  background.width=width;
  background.height=height;
  const base=background.getContext('2d');
  const ctx=canvas.getContext('2d');
  if (!base || !ctx) return ()=>{};

  function coastLine(context,offset){
    context.beginPath();
    context.moveTo(xAt(shoreX(bounds.north-22)-offset),yAt(bounds.north-22));
    for (let z=bounds.north-20;z<bounds.south+25;z+=2) context.lineTo(xAt(shoreX(z)-offset),yAt(z));
  }
  base.fillStyle='#334f4d';
  base.fillRect(0,0,width,height);
  coastLine(base,-1);
  base.lineTo(0,height);
  base.lineTo(0,0);
  base.closePath();
  base.fillStyle='#5e6751';
  base.fill();
  for (const [offset,col,size] of [[4,'#aba086',16],[11,'#8c8a6d',7],[-5,'#65817a',1.5],[17,'#858a6d',1.5]]){
    coastLine(base,offset);
    base.strokeStyle=col;
    base.lineWidth=size;
    base.stroke();
  }
  for (let i=0;i<340;i++){
    const z=bounds.north-4+((i*67.93)%164);
    const x=bounds.west-4+((i*41.37)%144);
    if (x>shoreX(z)-16) continue;
    base.fillStyle=i%3===0?'#718064':'#52614e';
    base.fillRect(xAt(x),yAt(z),i%3===0?3:2,2);
  }
  base.lineCap='round';
  base.lineJoin='round';
  for (const trail of trails){
    base.beginPath();
    for (const [i,[x,z]] of trail.entries()) {
      if (i===0) base.moveTo(xAt(x),yAt(z));
      else base.lineTo(xAt(x),yAt(z));
    }
    base.lineWidth=5;
    base.strokeStyle='#485449';
    base.stroke();
    base.lineWidth=2.2;
    base.strokeStyle='#d3bd91';
    base.stroke();
  }
  base.fillStyle='#eedbb9';
  base.font='650 16px system-ui, sans-serif';
  base.fillText('N',15,24);
  base.beginPath();
  base.moveTo(21,30);
  base.lineTo(17,38);
  base.lineTo(25,38);
  base.closePath();
  base.fill();
  base.fillStyle='#d4dfcc';
  base.font='16px system-ui, sans-serif';
  [...'太平洋'].forEach((character,i)=>base.fillText(character,width-23,height*.42+i*21));

  return function draw(player,heading,camps,expanded){
    ctx.drawImage(background,0,0);
    for (const home of homes){
      const x=xAt(home.x), y=yAt(home.z);
      ctx.fillStyle=home.levels===4?'#f0d9aa':'#e2c598';
      ctx.strokeStyle='#3c4438';
      ctx.lineWidth=2.6;
      ctx.strokeRect(x-5,y-5,10,10);
      ctx.fillRect(x-5,y-5,10,10);
      if (expanded){
        ctx.font='600 12px system-ui, sans-serif';
        ctx.fillStyle='#fff0d1';
        ctx.strokeStyle='#455044';
        ctx.lineWidth=3.5;
        ctx.strokeText(home.name,x+9,y+3);
        ctx.fillText(home.name,x+9,y+3);
      }
    }
    for (const fire of camps){
      ctx.beginPath();
      ctx.arc(xAt(fire.position.x),yAt(fire.position.z),3.8,0,Math.PI*2);
      ctx.fillStyle='#ff8051';
      ctx.fill();
    }
    ctx.save();
    ctx.translate(xAt(player.x),yAt(player.z));
    ctx.rotate(-heading);
    ctx.beginPath();
    ctx.moveTo(0,10);
    ctx.lineTo(-6,-6);
    ctx.lineTo(0,-3);
    ctx.lineTo(6,-6);
    ctx.closePath();
    ctx.strokeStyle='#3b4035';
    ctx.lineWidth=3;
    ctx.stroke();
    ctx.fillStyle='#fff1c9';
    ctx.fill();
    ctx.restore();
  };
}
