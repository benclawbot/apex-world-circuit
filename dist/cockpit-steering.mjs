// Positive steering input is a right turn. As seen by the driver, the rim's
// twelve-o'clock marker moves right: clockwise in Canvas, +Z toward the road in 3D.
export function wheelRotation(steer, travel = 1) {
  const input = Math.max(-1, Math.min(1, Number(steer) || 0));
  return input * travel;
}

export const cockpitPhotoLayout = {
  f1:  { pivot: [352,117], screen: [0,-41], width: 116, angle: 1.05 },
  lmp: { pivot: [335,137], screen: [0,-22], width: 104, angle: 1.04 },
  gt3: { pivot: [337,150], screen: [0,30], width: 87, angle: 1.23 },
};
