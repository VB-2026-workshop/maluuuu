export const storeyHeight = 3;
export const kitchenOffset = -1.5;
export const kitchenClearHeight = 2.7;
export const upperSlabThickness = .23;

export function floorElevation(index, wing) {
  return index * storeyHeight + (wing === 'right' ? kitchenOffset : 0);
}
