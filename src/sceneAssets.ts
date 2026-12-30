import * as T from 'three'
import type { Model } from './models'
import { loadLighting } from './loadouts'
import salient from '../assets/salient.png'
import kursk from '../assets/kursk.png'
import aerial from '../assets/steppe.png'
import valley from '../assets/vietnam.webp'
import jungle from '../assets/jungle.webp'
import delta from '../assets/delta.webp'
import paddies from '../assets/paddies.webp'
import barbarossa from '../assets/barbarossa.webp'
import strips from '../assets/fields.webp'
import kanal from '../assets/kanal.webp'
import boulonnais from '../assets/boulonnais.webp'
import oslofjord from '../assets/oslofjord.webp'
import fjordwater from '../assets/fjordwater.webp'
import rhine from '../assets/rhine.webp'
import polders from '../assets/polders.webp'
import weser from '../assets/weser.webp'
import geest from '../assets/geest.webp'
import dongnai from '../assets/dongnai.webp'
import lowlands from '../assets/lowlands.webp'
import tonkin from '../assets/tonkin.webp'
import offshore from '../assets/offshore.webp'
import karst from '../assets/karst.webp'
import uplands from '../assets/uplands.webp'
import tayninh from '../assets/tayninh.webp'
import vamco from '../assets/vamco.webp'
import riverplots from '../assets/riverplots.webp'
import coral from '../assets/coral.webp'
import grassland from '../assets/grassland.webp'
import irrigation from '../assets/irrigation.webp'
import yankee from '../assets/yankee.webp'
import swell from '../assets/swell.webp'
import dunkirk from '../assets/dunkirk.webp'
import flotilla from '../assets/flotilla.webp'
import river from '../assets/stalingrad.png'
import streets from '../assets/volga.png'
import channel from '../assets/channel.png'
import nadir from '../assets/nadir.png'
import weather from '../assets/weather.png'

// Dev serves small URL modules and raw binary responses. The single-file
// build turns the same URLs into data URIs, including offline loadouts.
const files = import.meta.glob<string>('../assets/*.bin', { query: '?url', import: 'default' })

async function binary(file: string) {
  const url = await files['../assets/' + file]()
  if (url.startsWith('data:')) {
    const raw = atob(url.slice(url.indexOf(',') + 1))
    const bytes = new Uint8Array(raw.length)
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
    return bytes
  }
  const response = await fetch(url)
  if (!response.ok) throw new Error('Cannot load ' + file + ' (' + response.status + ')')
  return new Uint8Array(await response.arrayBuffer())
}

// Channel, weather and nadir also supply sky and ground to every other
// terrain. Only the active location needs its own panorama and overhead.
const locations: Record<Model['terrain'], string[]> = {
  channel: [],
  river: [river, streets],
  steppe: [salient, aerial, kursk],
  jungle: [valley, jungle],
  delta: [delta, paddies],
  barbarossa: [barbarossa, strips],
  kanal: [kanal, boulonnais],
  oslofjord: [oslofjord, fjordwater],
  rhine: [rhine, polders],
  weser: [weser, geest],
  dunkirk: [dunkirk, flotilla],
  dongnai: [dongnai, lowlands],
  tonkin: [tonkin, offshore],
  yankee: [yankee, swell],
  karst: [karst, uplands],
  tayninh: [tayninh, irrigation],
  vamco: [vamco, riverplots],
  coral: [coral, grassland],
}

export async function prepareAircraft(model: Model, loader = new T.TextureLoader()) {
  const [lighting, plates] = await Promise.all([
    loadLighting(model, binary),
    Promise.all(locations[model.terrain].map((url) => loader.loadAsync(url))),
  ])
  return { lighting, plates }
}

export type AircraftAssets = Awaited<ReturnType<typeof prepareAircraft>>

export async function prepareScenery(model: Model, manager: T.LoadingManager) {
  const loader = new T.TextureLoader(manager)
  const [clouds, atlas, ground, noise, filter, aircraft] = await Promise.all([
    loader.loadAsync(channel),
    loader.loadAsync(weather),
    loader.loadAsync(nadir),
    binary('billows.bin'),
    binary('terrain.bin'),
    prepareAircraft(model, loader),
  ])
  return { clouds, atlas, ground, noise, kernels: new Float32Array(filter.buffer), aircraft }
}
