/** Retângulo com dois cantos cortados a 45°, como o P da marca. */
export const cut = (x: number, y: number, w: number, h: number, k = 7) => {
  const c = Math.max(0, Math.min(k, w / 2, h / 2));
  return `M${x + c} ${y}H${x + w}V${y + h - c}L${x + w - c} ${y + h}H${x}V${y + c}Z`;
};
