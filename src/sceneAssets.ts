import * as T from 'three'
import type { Model } from './models'
import { loadLighting } from './loadouts'
import { decodeLighting } from './packedLighting'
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

// The dev server already serves these paths. Only production needs the
// table of hashed URLs (data URIs for the standalone viewer).
const binaries = import.meta.env.PROD ? import('./binaryUrls') : undefined
async function binary(file: string, signal?: AbortSignal) {
  const url = binaries
    ? (await binaries).files['../assets/' + file]
    : import.meta.env.BASE_URL + 'assets/' + file
  signal?.throwIfAborted()
  if (url.startsWith('data:')) {
    const raw = atob(url.slice(url.indexOf(',') + 1))
    const bytes = new Uint8Array(raw.length)
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
    return bytes
  }
  const response = await fetch(url, { signal })
  if (!response.ok) throw new Error('Cannot load ' + file + ' (' + response.status + ')')
  return decodeLighting(url, response)
}

// The two sky plates are shared. Only the Spitfire uses the Channel nadir.
// Every other location has its own panorama and overhead view.
const locations: Record<Model['terrain'], string[]> = {
  channel: [nadir],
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

// Decode before the first WebGL upload. On navigation, release pending
// image requests as well as the (usually larger) lighting downloads.
async function plate(url: string, signal: AbortSignal) {
  signal.throwIfAborted()
  const image = new Image()
  const cancel = () => image.removeAttribute('src')
  signal.addEventListener('abort', cancel)
  try {
    image.src = url
    await image.decode()
    signal.throwIfAborted()
    const texture = new T.Texture(image)
    texture.needsUpdate = true
    return texture
  } finally {
    signal.removeEventListener('abort', cancel)
  }
}

// Register the whole batch synchronously before any promise settles.
// Include model code and lighting alongside the photographic plates.
type Progress = (done: number, total: number) => void
function progress(report: Progress) {
  let done = 0,
    total = 0
  return async <T>(task: Promise<T>) => {
    total++
    const result = await task
    report(++done, total)
    return result
  }
}

async function aircraftAssets(
  model: Model,
  fit: number,
  signal: AbortSignal,
  track: ReturnType<typeof progress>,
) {
  const [factory, lighting, plates] = await Promise.all([
    track(model.load()),
    track(loadLighting(model, binary, fit, signal)),
    Promise.all(locations[model.terrain].map((url) => track(plate(url, signal)))),
  ])
  return { factory, lighting, plates }
}

export function prepareAircraft(model: Model, fit: number, signal: AbortSignal, report: Progress) {
  return aircraftAssets(model, fit, signal, progress(report))
}

export type AircraftAssets = Awaited<ReturnType<typeof prepareAircraft>>

export async function prepareScenery(model: Model, signal: AbortSignal, report: Progress) {
  const track = progress(report)
  const [clouds, atlas, noise, filter, aircraft] = await Promise.all([
    track(plate(channel, signal)),
    track(plate(weather, signal)),
    track(binary('billows.bin', signal)),
    track(binary('terrain.bin', signal)),
    aircraftAssets(model, 0, signal, track),
  ])
  return { clouds, atlas, noise, kernels: new Float32Array(filter.buffer), aircraft }
}
