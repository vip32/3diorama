import * as T from 'three'
import { paint, workshop, type P } from './geometry'
import { body } from './bf110Body'
import { cockpit } from './bf110Details'
import { engines } from './bf110Engines'
import { rlm70, rlm65 } from './bf110Paint'
import { crown, keel } from './bf110Shape'
import { bombFit } from './bf110Stores'
import { wings } from './bf110Wings'
import { tailSpan } from './bf110WingShape'

// Both long wires share the masthead ferrule. The separate lead-in
// returns to a porcelain feedthrough behind the gunner's sliding hood.
export function aerials(root: T.Group) {
  const fittings = new T.Group()
  fittings.name = 'Radio aerials'
  root.add(fittings)
  const { rod, block, tube, mesh } = workshop(fittings)
  const green = paint(rlm70, 0.53, 0.27),
    blue = paint(rlm65, 0.56, 0.27),
    wire = paint('#373633', 0.5, 0.4)
  const ceramic = paint('#c5b699', 0.27, 0.17),
    wood = paint('#69472f', 0.57, 0.14),
    rim = paint('#494644', 0.44, 0.52)
  const anchor: P = [3.529, 1.942, 0]
  block([3.62, 1.136, 0], [0.181, 0.037, 0.081], green, 0.009)
  rod([3.628, 1.145, 0], [3.579, 1.53, 0], 0.066, wood, 0.049).scale.z = 0.3
  rod([3.579, 1.53, 0], anchor, 0.049, green, 0.022).scale.z = 0.3
  rod(anchor, [3.592, 1.941, 0], 0.012, rim)
  for (const s of [-1, 1]) {
    const point = (t: number): P => [
      3.57 + (11.043 - 3.57) * t,
      1.942 - 0.41 * t - 0.053 * t * (1 - t),
      tailSpan * t * s,
    ]
    tube([point(0), point(0.3), point(0.62), point(1)], 0.00185, wire).name = 'Aerial wire'
    for (const t of [0.011, 0.953]) {
      rod(point(t), point(t + 0.014), 0.008, ceramic)
      for (const dt of [0, 0.013]) rod(point(t + dt), point(t + dt + 0.0018), 0.01, rim)
    }
    if (s > 0) {
      const feed: P = [5.552, crown(5.552) - 0.008, 0.052]
      const b = point(0.302)
      tube([feed, [5.61, 1.202, 0.27], b], 0.00165, wire)
      rod(feed, [5.572, 1.017, 0.107], 0.018, ceramic, 0.013)
      rod(point(0.3), point(0.304), 0.006, rim)
    }
  }
  // The earlier C has an exposed direction finder loop below the fuselage.
  const x = 6.839,
    y = keel(x)
  rod([x, y + 0.025, 0], [x, y - 0.068, 0], 0.075, blue, 0.039)
  rod([x, y - 0.054, 0], [x, y - 0.121, 0], 0.023, rim)
  mesh(new T.TorusGeometry(0.221, 0.013, 10, 60), rim, [x, y - 0.331, 0]).name = 'Direction finding loop'
  const h = keel(5.724)
  rod([5.724, h + 0.048, 0], [5.803, h - 0.639, 0], 0.04, blue, 0.011).scale.z = 0.46
  rod([5.8, h - 0.611, 0], [5.811, h - 0.696, 0], 0.012, rim, 0.008)
}

export function buildBf110() {
  const root = new T.Group()
  root.name = 'Messerschmitt Bf 110 C • M8+DH'
  root.position.x = -5.945
  body(root)
  wings(root)
  engines(root)
  cockpit(root)
  aerials(root)
  bombFit(root)
  return root
}
