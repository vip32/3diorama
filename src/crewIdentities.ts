import type { CrewAppearance, CrewStation } from './crew'

// The identity key selects the same head and default appearance in the
// cockpit, portrait and GLB. The first four IDs belong to the Huey.
type Shape = {
  blend: number
  jaw: number
  cheek: number
  mouth: number
  bridge: number
  chin: number
  offset: number
}
type Hair = { brow: string; arch: number; hairs: number; stubble: number }
type Colours = { neck: string; tan: string; iris: string }
interface Identity {
  aircraft: string
  station?: CrewStation
  name: string
  appearance: CrewAppearance
  shape: Shape
  hair: Hair
  colours: Colours
}

function appearance(age: number, fatigue: number, perspiration: number, grime: number) {
  return { age, fatigue, perspiration, grime }
}

// Relative widths and projection, then chin length and lateral nose
// deviation in millimetres. Keep the eye line and mask seal registered.
function shape(
  blend: number,
  jaw: number,
  cheek: number,
  mouth: number,
  bridge: number,
  chin: number,
  offset: number,
): Shape {
  return { blend, jaw, cheek, mouth, bridge, chin, offset }
}
function hair(brow: string, arch: number, hairs: number, stubble: number): Hair {
  return { brow, arch, hairs, stubble }
}
function colours(neck: string, tan: string, iris: string): Colours {
  return { neck, tan, iris }
}

// See assets/crew/IDENTITIES.md for the assignment and portrait evidence.
// Historical names refer to the depicted crew. Colours and wear are estimates.
const roster: Identity[] = [
  {
    aircraft: 'bf110',
    name: 'Helmut Lent',
    appearance: appearance(21, 0.21, 0.18, 0.13),
    shape: shape(0.05, 0.92, 0.968, 0.97, 1.012, 2.1, -0.38),
    hair: hair('#594337', 3, 295, 15),
    colours: colours('#c89370', '#edd2b9', '#566464'),
  },
  {
    aircraft: 'bf110',
    station: 'Radio operator',
    name: 'Walter Kubisch',
    appearance: appearance(21, 0.25, 0.23, 0.17),
    shape: shape(0.11, 0.945, 1.023, 0.94, 1.002, 2.4, 0.74),
    hair: hair('#372720', 6, 362, 18),
    colours: colours('#bd8061', '#ecc6af', '#59442e'),
  },
  {
    aircraft: 'p51',
    name: 'Richard “Pete” Peterson',
    appearance: appearance(21, 0.39, 0.33, 0.15),
    shape: shape(0.09, 1.072, 1.044, 1.092, 0.992, 0.6, -0.75),
    hair: hair('#422e23', 4, 388, 14),
    colours: colours('#c88a64', '#efc4a0', '#536c69'),
  },
  {
    aircraft: 'f4',
    name: 'Illustrative pilot',
    appearance: appearance(32, 0.33, 0.48, 0.12),
    shape: shape(0.76, 1.081, 1.033, 1.042, 0.995, 1.6, 0.38),
    hair: hair('#2d1f1b', 7, 326, 23),
    colours: colours('#73432d', '#fff3e7', '#513121'),
  },
  {
    aircraft: 'f4',
    station: 'Backseater',
    name: 'Illustrative backseater',
    appearance: appearance(26, 0.29, 0.45, 0.08),
    shape: shape(0.14, 0.968, 0.979, 0.964, 1.01, 2.3, -0.88),
    hair: hair('#663f2c', 5, 288, 21),
    colours: colours('#c6865a', '#e9be9b', '#66706b'),
  },
  {
    aircraft: 'il2',
    name: 'Illustrative pilot',
    appearance: appearance(26, 0.41, 0.38, 0.31),
    shape: shape(0.1, 1.089, 1.032, 1.055, 1.006, -1.7, -0.54),
    hair: hair('#694534', 5, 291, 27),
    colours: colours('#bb8868', '#e7c7ae', '#4d6054'),
  },
  {
    aircraft: 'il2',
    station: 'Rear gunner',
    name: 'Illustrative rear gunner',
    appearance: appearance(22, 0.47, 0.44, 0.49),
    shape: shape(0.02, 0.936, 0.975, 1.021, 1.009, 2.8, 0.66),
    hair: hair('#594734', 7, 312, 20),
    colours: colours('#c48e70', '#e9c9b9', '#516876'),
  },
  {
    aircraft: 'stuka',
    name: 'Illustrative pilot',
    appearance: appearance(28, 0.4, 0.18, 0.28),
    shape: shape(0.12, 1.012, 0.965, 0.948, 1.007, 2.6, 0.82),
    hair: hair('#463332', 4, 342, 25),
    colours: colours('#be8468', '#edcbbb', '#594731'),
  },
  {
    aircraft: 'stuka',
    station: 'Radio operator',
    name: 'Illustrative radio operator',
    appearance: appearance(23, 0.32, 0.17, 0.22),
    shape: shape(0.05, 0.987, 1.054, 0.994, 0.989, -1.4, -0.79),
    hair: hair('#785c42', 8, 271, 17),
    colours: colours('#c99573', '#efd6bc', '#526679'),
  },
  {
    aircraft: 'spitfire',
    name: 'Illustrative pilot',
    appearance: appearance(25, 0.28, 0.18, 0.11),
    shape: shape(0.07, 0.959, 0.972, 1.066, 1.008, 1.9, 0.94),
    hair: hair('#6e432d', 6, 316, 19),
    colours: colours('#c38861', '#ebc0a5', '#61766d'),
  },
  {
    aircraft: 'hurricane',
    name: 'Kenneth McGlashan',
    appearance: appearance(19, 0.22, 0.21, 0.13),
    shape: shape(0.045, 0.992, 1.04, 1.053, 0.998, -1.2, -0.37),
    hair: hair('#463529', 5, 364, 11),
    colours: colours('#c89071', '#f1d0bc', '#4c6467'),
  },
  {
    aircraft: 'mig21',
    name: 'Illustrative pilot',
    appearance: appearance(27, 0.21, 0.37, 0.09),
    shape: shape(0.16, 0.967, 1.076, 0.981, 0.988, -1.9, 0.45),
    hair: hair('#291b17', 4, 368, 13),
    colours: colours('#b77a4b', '#dfb286', '#3b281d'),
  },
  {
    aircraft: 'f5a',
    name: 'Illustrative pilot',
    appearance: appearance(29, 0.38, 0.57, 0.16),
    shape: shape(0.23, 1.042, 1.048, 1.036, 0.991, 0.3, -0.68),
    hair: hair('#2c1e19', 7, 315, 16),
    colours: colours('#ae7044', '#daa476', '#473024'),
  },
  {
    aircraft: 'f8e',
    name: 'Illustrative pilot',
    appearance: appearance(28, 0.29, 0.42, 0.12),
    shape: shape(0.17, 1.094, 0.982, 0.966, 1.003, 0.9, -0.15),
    hair: hair('#5f4031', 3, 302, 23),
    colours: colours('#c88860', '#eabe98', '#526f77'),
  },
  {
    aircraft: 'f105d',
    name: 'Illustrative pilot',
    appearance: appearance(34, 0.47, 0.4, 0.19),
    shape: shape(0.22, 1.068, 1.016, 1.034, 1.011, 2.2, -0.86),
    hair: hair('#432e27', 5, 351, 26),
    colours: colours('#b87954', '#dfb191', '#654527'),
  },
  {
    aircraft: 'a1h',
    name: 'Illustrative pilot',
    appearance: appearance(30, 0.37, 0.56, 0.27),
    shape: shape(0.09, 1.042, 0.974, 1.077, 0.997, -0.7, 0.83),
    hair: hair('#735038', 6, 337, 24),
    colours: colours('#bf8059', '#e9b38e', '#65705a'),
  },
  {
    aircraft: 'bf109',
    name: 'Illustrative pilot',
    appearance: appearance(24, 0.32, 0.31, 0.22),
    shape: shape(0.065, 0.963, 1.01, 1.029, 1.005, 1.1, -0.49),
    hair: hair('#513b2c', 9, 277, 19),
    colours: colours('#c18b64', '#e9c6a9', '#526263'),
  },
  {
    aircraft: 'fw190',
    name: 'Walter Adolph',
    appearance: appearance(28, 0.23, 0.22, 0.13),
    shape: shape(0.06, 1.07, 1.033, 0.973, 0.999, -0.9, 0.61),
    hair: hair('#6e5644', 3, 269, 17),
    colours: colours('#c88b6b', '#f2d2b7', '#6c7270'),
  },
  {
    aircraft: 'p38',
    name: 'Roy M. Scrutchfield',
    appearance: appearance(25, 0.44, 0.22, 0.14),
    shape: shape(0.085, 0.976, 1.012, 1.069, 1.007, 2.1, 0.37),
    hair: hair('#4b382d', 4, 326, 22),
    colours: colours('#bf845e', '#e7bea0', '#63543d'),
  },
  {
    aircraft: 'ah1g',
    name: 'Illustrative pilot',
    appearance: appearance(28, 0.37, 0.51, 0.14),
    shape: shape(0.18, 1.048, 0.982, 1.038, 1.012, 1.96, -0.46),
    hair: hair('#513523', 5, 340, 24),
    colours: colours('#ba7b57', '#e8b993', '#576c67'),
  },
  {
    aircraft: 'ah1g',
    station: 'Gunner',
    name: 'Illustrative gunner',
    appearance: appearance(23, 0.23, 0.48, 0.12),
    shape: shape(0.062, 0.954, 1.033, 0.975, 1.007, -1.6, 0.73),
    hair: hair('#443229', 8, 297, 18),
    colours: colours('#ca8e6a', '#ebc6a9', '#65462e'),
  },
  {
    aircraft: 'ch47a',
    name: 'Illustrative pilot',
    appearance: appearance(32, 0.33, 0.42, 0.13),
    shape: shape(0.107, 1.084, 1.045, 1.056, 1.008, 1.85, 0.59),
    hair: hair('#644537', 4, 351, 27),
    colours: colours('#bf8165', '#e5c1ac', '#426072'),
  },
  {
    aircraft: 'ch47a',
    station: 'Copilot',
    name: 'Illustrative copilot',
    appearance: appearance(24, 0.28, 0.38, 0.08),
    shape: shape(0.74, 0.977, 1.062, 1.08, 0.989, -1.68, -0.65),
    hair: hair('#251913', 6, 310, 14),
    colours: colours('#7b4c37', '#fff2e8', '#40291b'),
  },
  {
    aircraft: 'ch47a',
    station: 'Door gunner',
    name: 'Illustrative door gunner',
    appearance: appearance(21, 0.37, 0.57, 0.34),
    shape: shape(0.29, 0.94, 1.017, 1.029, 1.005, -1.14, 0.24),
    hair: hair('#3e281b', 8, 283, 17),
    colours: colours('#a26b4e', '#e3b18d', '#564329'),
  },
  {
    aircraft: 'ch47a',
    station: 'Crew chief',
    name: 'Illustrative crew chief',
    appearance: appearance(26, 0.44, 0.49, 0.36),
    shape: shape(0.101, 1.015, 0.97, 0.965, 0.997, 2.4, -0.33),
    hair: hair('#774e35', 5, 326, 26),
    colours: colours('#be8058', '#eab89b', '#60706c'),
  },
  {
    aircraft: 'ch47a',
    station: 'Flight engineer',
    name: 'Illustrative flight engineer',
    appearance: appearance(30, 0.41, 0.53, 0.29),
    shape: shape(0.156, 1.066, 1.024, 1.049, 1.01, 0.35, -0.62),
    hair: hair('#51332c', 4, 385, 25),
    colours: colours('#ba7b54', '#efc39d', '#655238'),
  },
]
// Each profile defines a sculpt and corresponding skin, iris and brow colours.
const huey = [
  {
    neck: '#c38765',
    arch: 6,
    cheek: 1.03,
    mouth: 1.02,
    blend: 0.1,
    jaw: 1.02,
    bridge: 1.01,
    tan: '#e5c4aa',
    iris: '#6f623a',
    brow: '#482f20',
  },
  {
    neck: '#70412d',
    arch: 4,
    cheek: 1.01,
    mouth: 1.08,
    blend: 0.88,
    jaw: 1.06,
    bridge: 0.97,
    tan: '#ffffff',
    iris: '#503123',
    brow: '#261b18',
  },
  {
    neck: '#bc7b5e',
    arch: 3,
    cheek: 0.97,
    mouth: 0.92,
    blend: 0.03,
    jaw: 1.09,
    bridge: 1.04,
    tan: '#e7bfaa',
    iris: '#405d62',
    brow: '#523a30',
  },
  {
    neck: '#b57b5c',
    arch: 10,
    cheek: 1.06,
    mouth: 0.98,
    blend: 0.28,
    jaw: 0.91,
    bridge: 0.98,
    tan: '#e3b697',
    iris: '#52352a',
    brow: '#3e281b',
  },
]

export const people = [
  ...huey.map((person, i) => ({
    ...person,
    chin: 0,
    offset: 0.9 - i * 0.6,
    hairs: 335 - i * 24,
    stubble: 18 + 2 * i,
  })),
  ...roster.map(({ shape, hair, colours }) => ({ ...shape, ...hair, ...colours })),
]

export function aviatorIdentity(aircraft: string, station: CrewStation | boolean = 'Pilot'): number {
  // Fixed-wing builders still pass a rear-seat flag. Helicopters have
  // several distinct stations and the Cobra's gunner sits in front.
  const index = roster.findIndex(
    (person) =>
      person.aircraft === aircraft &&
      (typeof station === 'boolean' ? !!person.station === station : (person.station ?? 'Pilot') === station),
  )
  if (index < 0) throw new RangeError('Missing crew assignment for ' + aircraft + ' ' + station)
  return index + huey.length
}

export function identityName(identity: number): string {
  return (
    roster[identity - huey.length]?.name ??
    ['Illustrative door gunner', 'Illustrative crew chief', 'Illustrative pilot', 'Illustrative copilot'][
      identity
    ]
  )
}

export function aviatorAppearance(identity: number): CrewAppearance {
  return { ...roster[identity - huey.length].appearance }
}
