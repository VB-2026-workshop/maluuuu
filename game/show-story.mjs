export const chapters = ['從台北出發', '壯圍紮營', '營火夜話', '防風林', '黑屋', '半地下'];

export const opening = 'drive';
export const story = {
  drive: {
    chapter:0, time:'17:42', speaker:'阿衡', role:'開車的人',
    text:'四個人、兩頂帳篷。下了雪隧我去買冰，誰都不要講「到了沒」。',
    next:'tunnel',
  },
  tunnel: {
    chapter:0, time:'18:08', speaker:'以棠', role:'坐副駕的人',
    text:'錄音筆自己開了。我回放了一下，前面是我們在笑。最後那句「我也去」，你們誰講的？',
    next:'pitch',
  },
  pitch: {
    chapter:1, time:'19:13', speaker:'小滿', role:'在海邊拉營繩',
    text:'棚子搭這裡吧，背著防風林。等天黑，坐外面講鬼故事，聲音會先被海帶走。',
    next:'chair',
  },
  chair: {
    chapter:1, time:'20:06', speaker:'你', role:'數了一次露營椅',
    text:'車上只帶了四張椅子。現在棚下有五張。多的那一張是濕的，椅腳還沾著一點舊磁磚的灰。',
    next:'fire',
  },
  fire: {
    chapter:2, time:'21:39', speaker:'小滿', role:'往火裡添了一根木頭',
    text:'我阿公以前替海邊的屋子看門。他講過兩個故事，你們想聽哪一個？',
    choices:[['多出來的椅子','oldChair'],['半層樓梯','oldSteps']],
  },
  oldChair: {
    chapter:2, time:'21:42', speaker:'小滿', role:'阿公講過的故事',
    text:'以前海霧一重，做工的人就分不出岸和海。有人會在防風林裡擺一張空椅，讓晚歸的人先坐。萬一椅子自己挪近火邊，就別再數人。',
    next:'zip',
  },
  oldSteps: {
    chapter:2, time:'21:42', speaker:'小滿', role:'阿公講過的故事',
    text:'老屋剛蓋好那年，守屋人沿著半層樓梯送飯。每一趟只端四碗，下樓卻總有人從他背後說「我的呢？」後來他只敢把飯放在階梯上。',
    next:'zip',
  },
  zip: {
    chapter:2, time:'21:46', speaker:'以棠', role:'看著沒有人住的那頂帳篷',
    text:'拉鍊剛剛從裡面打開了。我們四個明明都坐在火邊。',
    effect:'tent', next:'call',
  },
  call: {
    chapter:3, time:'22:01', speaker:'棚外的聲音', role:'從林裡來',
    text:'「阿衡。」一個聲音模仿你在車裡叫他的口氣。沙路上亮起一盞燈，又熄掉了。第二次亮，已經在林子更深的地方。',
    choices:[['跟著燈走','lamp'],['先站著聽','listen']],
  },
  lamp: {
    chapter:3, time:'22:04', speaker:'阿衡', role:'走在手電筒前面',
    text:'那盞燈不是越走越遠。它站在原地，每次亮起來，樹就比上一次少一排。',
    effect:'forest', next:'trees',
  },
  listen: {
    chapter:3, time:'22:04', speaker:'你', role:'把手電筒按熄',
    text:'你聽見四個人停下來。過了一拍，第五雙鞋踩進沙裡。它從你們之間經過，朝燈的方向走。',
    effect:'forest', next:'trees',
  },
  trees: {
    chapter:3, time:'22:09', speaker:'以棠', role:'手裡的錄音筆還亮著',
    text:'林徑沿著坡腳繞了一個彎，在兩段坡之間變窄。那個聲音開始報房號，一號、二號、三號……然後它報了我們的車牌。',
    next:'door',
  },
  door: {
    chapter:4, time:'22:14', speaker:'小滿', role:'站在錯層透天的門口',
    text:'面向大門，右邊那翼低了半層。你看，那扇貼著地面的窗亮了。阿公說過，廚房的燈都是有人在等才會亮。',
    next:'glass',
  },
  glass: {
    chapter:4, time:'22:18', speaker:'你', role:'伸手去碰玻璃門',
    text:'玻璃裡照出你們四個。你把手放下來。倒影裡，最靠近樓梯的那個人還把手舉著。',
    effect:'glass', next:'descent',
  },
  descent: {
    chapter:5, time:'22:21', speaker:'阿衡', role:'走下右側樓梯',
    text:'門外的海風沒跟著下來。這裡只有燈管的聲音。地上是濕的，腳印全朝著我們，沒有一個往回走。',
    next:'ledger',
  },
  ledger: {
    chapter:5, time:'22:23', speaker:'守屋簿', role:'壓在廚房桌上',
    text:'桌上的五個杯印圍成一圈，只有一個是濕的。簿上寫著：「海霧大時留第五盞燈，讓走失的人知道岸在哪。燈若自己滅了，就念還在屋裡的人的名字。」',
    next:'knock',
  },
  knock: {
    chapter:5, time:'22:24', speaker:'錄音筆', role:'在沒有按播放的時候響了',
    text:'「四個人、兩頂帳篷。」那是阿衡在台北講的第一句。接著你聽見自己的聲音，貼在耳邊說：「你還沒有數我。」',
    effect:'cellar',
    choices:[['把四個人的名字念完','names'],['把桌上的燈留著','leaveLight']],
  },
  names: {
    chapter:5, time:'05:53', speaker:'你', role:'回到海邊以後',
    text:'你一個一個念了名字。第四個名字落下來，外面有浪聲了。天亮回到棚下，只剩四把乾椅子。錄音最後，有個聲音在向你們道謝。',
    end:true,
  },
  leaveLight: {
    chapter:5, time:'05:53', speaker:'小滿', role:'回到海邊以後',
    text:'你把桌燈朝向那扇貼地的窗。四個人順著原路走回營地。天亮前，林裡也亮起四點光。第五點光到現在還在屋裡，沒有往外走。',
    end:true,
  },
};
