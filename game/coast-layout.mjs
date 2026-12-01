export const bounds = { west: -82, east: 66, north: -79, south: 79 };
export const trailhead = { x: -65, z: 29 };
export const homes = [
  { name: '林口屋', x: -55, z: 11, angle: -.55, scale: .72, levels: 3 },
  { name: '北徑屋', x: -50, z: -42, angle: 1.31, scale: .69, levels: 3 },
  { name: '折院', x: -12, z: -55, angle: -.32, scale: .8, levels: 3 },
  { name: '聽潮屋', x: 29, z: -35, angle: .82, scale: .76, levels: 3 },
  { name: '望島屋', x: 36, z: 15, angle: 1.43, scale: .86, levels: 4 },
  { name: '南徑屋', x: 3, z: 54, angle: -1.29, scale: .75, levels: 3 },
  { name: '錯層透天', x: -15, z: 2, angle: -.13, scale: 1.06, levels: 4 },
];

export const trails = [
  [[-77,39],[-65,29],[-55,23],[-43,15],[-31,8],[-20,4],[-15,2],[-7,3],[5,7],[20,10],[36,15],[47,18],[57,17],[65,16]],
  [[-55,11],[-56,-1],[-54,-15],[-58,-28],[-50,-42],[-37,-49],[-24,-50],[-12,-55],[1,-57],[14,-49],[29,-35]],
  [[-15,2],[-16,-13],[-20,-24],[-16,-34],[-12,-43],[-12,-55]],
  [[29,-35],[35,-25],[32,-12],[34,1],[36,15],[31,27],[18,36],[10,43],[3,54]],
  [[-55,23],[-56,35],[-47,46],[-34,52],[-19,55],[-7,58],[3,54],[3,43],[-3,31],[-16,22],[-22,13],[-20,4]],
  [[-20,4],[-21,8],[-18.7,11.2],[-13.1,11.8],[-9.3,10.2],[-7,3]],
  [[20,10],[27,9],[32,7],[39,8],[44,11],[47,18]],
  [[14,-49],[29,-54],[41,-48],[54,-44],[63,-44]],
  [[18,36],[31,41],[44,46],[54,44],[64,42]],
];

const segments = trails.flatMap(line => line.slice(1).map(([x,z],i) => {
  const [ax,az] = line[i];
  const dx = x-ax;
  const dz = z-az;
  return { x:ax, z:az, dx, dz, inverse:1/(dx*dx+dz*dz) };
}));

export function trailDistance(x,z) {
  let nearest = Infinity;
  for (const segment of segments) {
    const fromX = x-segment.x;
    const fromZ = z-segment.z;
    const t = Math.max(0,Math.min(1,(fromX*segment.dx+fromZ*segment.dz)*segment.inverse));
    const dx = fromX - segment.dx*t;
    const dz = fromZ - segment.dz*t;
    nearest = Math.min(nearest,dx*dx+dz*dz);
  }
  return Math.sqrt(nearest);
}

export function shoreX(z) {
  return 63 + 2.55*Math.sin(z*.040) + 1.35*Math.sin(z*.084-.7);
}

export function hitsHome(x,z,padding) {
  return homes.some(home => {
    const dx = (x-home.x)/home.scale;
    const dz = (z-home.z)/home.scale;
    const c = Math.cos(home.angle);
    const s = Math.sin(home.angle);
    const localX = c*dx-s*dz;
    const localZ = s*dx+c*dz;
    return Math.abs(localX) < 3.5+padding && localZ > -7.7-padding && localZ < 6.65+padding;
  });
}
