import { floorElevation } from '../Three.js 模型/src/section.mjs';

export const grade = 702;
export const metre = 58;
export const sectionWidth = 1100;
export const ground = 431;
export const shoreWidth = 1650;

export const cast = {
  angler: { name: '阿汐', role: '海邊的釣客', lines: [
    '那個潮池退得慢。水裡有一條銀線，剛剛還在逆著浪游。',
    '想帶牠走，就舀一點原來的水吧。海邊的東西離開水，會忘記自己要去哪裡。',
  ] },
  host: { name: '夏姨', role: '度假屋管家', lines: [
    '歡迎。你只要來看看海，也算今天的一位住客。',
    '門旁右邊有階梯，下去是廚房。岑姨通常在那裡留一份晚餐，說是給最後抵達的人。',
  ] },
  cook: { name: '岑姨', role: '半地下廚房', lines: [
    '海聲在這裡聽起來反而比較近。你看，那扇窗剛好跟陸地一樣高。',
    '我把留給晚到房客的那一小份放在備料台。今天輪到你的鰻苗吧。',
  ] },
  reader: { name: '野橋', role: '閱讀室住客', lines: [
    '這裡的書都沒有寫名字。看完一本，你可以把裡面最喜歡的一句留給下一個人。',
  ] },
  guest: { name: '小滿', role: '二樓住客', lines: [
    '我住三晚了，每天早上都把鬧鐘關掉一次。這大概就是我來度假的理由。',
  ] },
  listener: { name: '白羽', role: '公共客廳的旅人', lines: [
    '我帶了錄音機來，想把海聲帶回家。聽到最後，反而比較想留在這裡。',
  ] },
};

export const foods = {
  'tide-food': '潮池浮游食',
  'shore-food': '岸邊藻片',
  'kitchen-food': '廚房留食',
};

export const shore = {
  id: 'shore', title: '壯圍海岸', left: 26, right: shoreWidth - 30,
  points: [
    { id:'angler', kind:'npc', x:182 },
    { id:'eel', kind:'eel', x:377, label:'捕捉鰻苗' },
    { id:'tide-food', kind:'food', x:535, label:'收集潮池浮游食' },
    { id:'shore-food', kind:'food', x:824, label:'拾起藻片' },
    { id:'entrance', kind:'door', x:1362, to:'lobby', enterAt:173, label:'進入度假屋' },
  ],
};

const roomList = [
  { id:'kitchen', wing:'right', floor:0, title:'半地下廚房', points:[
    { id:'cook', kind:'npc', x:782 },
    { id:'kitchen-food', kind:'food', x:870, label:'拿取廚房留食' },
  ] },
  { id:'lobby', wing:'left', floor:0, title:'入口大廳', points:[
    { id:'exit', kind:'door', x:159, to:'shore', enterAt:1325, label:'回到海岸' },
    { id:'host', kind:'npc', x:307 },
  ] },
  { id:'reading', wing:'right', floor:1, title:'閱讀室', points:[{ id:'reader', kind:'npc', x:795 }] },
  { id:'guest', wing:'left', floor:1, title:'旅客房', points:[{ id:'guest', kind:'npc', x:320 }] },
  { id:'bath', wing:'right', floor:2, title:'浴間', points:[] },
  { id:'lounge', wing:'left', floor:2, title:'公共客廳', points:[{ id:'listener', kind:'npc', x:303 }] },
  { id:'sunroom', wing:'right', floor:3, title:'日光室', points:[] },
  { id:'terrace', wing:'left', floor:3, title:'海景露台', points:[
    { id:'tide-room', kind:'door', x:205, label:'試著打開潮房' },
  ] },
];

export function floorY(elevation) {
  return grade - elevation * metre;
}

function landing(room, direction) {
  if (room.wing === 'right') return direction > 0 ? 633 : 956;
  return direction > 0 ? 495 : room.id === 'lobby' ? 395 : 430;
}

export const rooms = roomList.map((room, index) => {
  const { wing, floor } = room;
  const points = [...room.points];
  for (const direction of [-1, 1]) {
    const other = roomList[index + direction];
    if (!other) continue;
    const action = direction > 0 ? '走上樓梯' : '走下樓梯';
    points.push({
      id: room.id + ':' + other.id, kind:'stairs', direction, x:landing(room, direction),
      to:other.id, enterAt:landing(other, -direction), label:action + '・' + other.title,
    });
  }
  return {
    ...room, points,
    left:wing === 'left' ? 128 : 606,
    right:wing === 'left' ? 512 : 977,
    y:floorY(floorElevation(floor, wing)),
  };
});

export const locations = Object.fromEntries([shore, ...rooms].map(room => [room.id, room]));

export const tides = {
  locked: '門上沒有鑰匙孔，只有一道像鰻苗的細縫。門後傳來比外面更遠的海聲。',
  open: [
    '門開了。裡面只有一張空椅、一扇面海的窗，以及一個剛好裝得下玻璃罐的凹槽。',
    '鑰匙輕輕動了一下。那條銀線又從齒縫游出來，停在窗上的倒影裡。',
  ],
  endings: {
    sea:'你把窗打開。銀線沿著倒影游向海面，下一道浪把牠接走。',
    stay:'你把玻璃罐放在窗邊。牠在倒影裡轉了一圈，好像今晚也要留宿。',
  },
};
