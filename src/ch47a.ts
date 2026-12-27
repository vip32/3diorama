import * as T from 'three'
import { finishes } from './ch47aShape'
import { cabin } from './ch47aCabin'
import { chinookGlazing } from './ch47aGlazing'
import { chinookCrew } from './ch47aCrew'
import { powerplant } from './ch47aPowerplant'
import { rotors } from './ch47aRotors'
import { undercarriage, cargoHook } from './ch47aUndercarriage'
import { chinookCargo } from './ch47aCargo'

export { rotorExposure } from './ch47aRotors'

export function cockpit(root: T.Group, k = finishes()) {
  const crew = chinookCrew(root)
  chinookGlazing(root, k, crew)
}

export function buildChinook() {
  const root = new T.Group()
  root.name = 'Boeing Vertol CH-47A Chinook • Coral, May 1968'
  root.position.set(-7.65, -2.36, 0)
  const k = finishes()
  cockpit(root, k)
  cabin(root, k)
  powerplant(root, k)
  undercarriage(root, k)
  cargoHook(root, k)
  rotors(root, k)
  chinookCargo(root)
  return root
}
