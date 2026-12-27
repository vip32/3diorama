// F-8E NAVAIR 00-110AF8-5 (1 July 1967), p.4. The 47° inboard
// leading edge projects to x = 19 ft 2.2 in at the centreline. The
// fixed tip extension at the 11 ft 3 in fold is ahead of that line.
export const fold = 3.429
export const tip = 5.4356
export const tailTip = 2.7686
const deg = Math.PI / 180

// Station, leading edge, trailing edge, camber-line datum, half thickness.
// Wing datum at 40% chord. See NAVWEPS 01-45HHD-1 p.3 for anhedral
// and incidence. NACA 65A006 at the root tapers to 65A005 at the tip.
function station(z: number, front = 5.847 + z * Math.tan(47 * deg), aft = 10.978 + z * 0.37, roll = 1) {
  return [z, front, aft, 0.783 - z * Math.tan(5 * deg), roll * (aft - front) * (0.03 - (0.005 * z) / tip)]
}

export const wing = [
  station(0.18),
  station(0.45),
  station(1.235),
  station(2.59),
  station(fold),
  station(fold + 0.001, 9.204),
  station(4.09, 9.945),
  station(5.145, 11.129),
  station(5.276, 11.276, 12.93),
  station(5.354, 11.374, 12.946, 0.99),
  station(5.388, 11.439, 12.92, 0.94),
  station(5.418, 11.503, 12.569, 0.78),
  station(tip, 11.572, 11.984, 0.57),
]

// The droop hinge crosses the dogtooth. The short flap inboard of the
// aileron has a separate panel break at z = 1.235 m. Both stop at the fold.
export const droop = (z: number) => 6.879 + 0.919 * z
export const flap = (z: number) => 9.925 + 0.583 * z

// The all-moving horizontal tail is 18 ft 2 in across, with 5°25′
// dihedral. It has a straight clipped end and a 16 in tip chord.
export const tail = [
  [0.24, 12.872, 15.315, -0.21, 0.069],
  [0.46, 13.134, 15.398, -0.189, 0.067],
  [0.71, 13.431, 15.494, -0.165, 0.061],
  [1.683, 14.591, 15.863, -0.073, 0.04],
  [2.718, 15.825, 16.256, 0.025, 0.013],
  [2.752, 15.87, 16.268, 0.028, 0.011],
  [tailTip, 15.882, 16.272, 0.029, 0.005],
]

// F-8E profile at 96.45 px/m longitudinally, 105.4 px/m vertically.
// The low curved dorsal fillet flows out of the wing fairing into the fin.
export const fin = [
  [0.48, 10.015, 15.627, 0, 0.157],
  [0.746, 10.11, 15.525, 0, 0.144],
  [0.918, 10.222, 15.407, 0, 0.134],
  [1.09, 10.482, 15.355, 0, 0.129],
  [1.177, 11.322, 15.359, 0, 0.12],
  [1.347, 12.049, 15.386, 0, 0.114],
  [1.565, 12.576, 15.469, 0, 0.109],
  [1.716, 12.819, 15.542, 0, 0.104],
  [2.343, 13.624, 15.811, 0, 0.085],
  [3.126, 14.626, 16.149, 0, 0.066],
  [3.52, 15.127, 16.309, 0, 0.051],
  [3.636, 15.28, 16.37, 0, 0.043],
  [3.672, 15.345, 16.383, 0, 0.036],
  [3.683, 15.423, 16.393, 0, 0.024],
]
export const rudder = (y: number) => 14.174 + 0.441 * y
