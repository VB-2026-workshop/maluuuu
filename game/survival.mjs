export const eelSize=9;

export function newSurvival() {
  return { health:100, hunger:48, pieces:eelSize, regrow:null };
}

export function advanceSurvival(state,dt,speed) {
  state.hunger=Math.min(100,state.hunger+dt*(.36+speed*.092));
  if (state.hunger>76) {
    state.health=Math.max(0,state.health-dt*(.56+(state.hunger-76)*.125));
  } else if (state.hunger<26) {
    state.health=Math.min(100,state.health+dt*1.4);
  }
}

export function takePiece(state) {
  if (state.hunger<1 || !state.pieces || state.regrow!==null) return null;
  state.pieces--;
  return state.pieces;
}

export function finishMeal(state) {
  state.hunger=Math.max(0,state.hunger-19);
  if (state.pieces===0) state.regrow=.68;
}

export function growEel(state,dt) {
  if (state.regrow===null) return false;
  state.regrow-=dt;
  while (state.regrow<=0) {
    state.pieces++;
    if (state.pieces===eelSize) {
      state.regrow=null;
      return true;
    }
    state.regrow+=.078;
  }
  return false;
}
