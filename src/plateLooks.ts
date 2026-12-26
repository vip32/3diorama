// Generated from the oblique plates by tools/plates.ts. Chroma is in linear RGB.
import type { Model } from './models'
export const plateLooks = {
  channel: {
    sun: [1.12515, 0.97317, 0.90168],
    shade: [0.88619, 0.98091, 1.1329],
    mid: 0.55661,
    shoulder: 0.79609,
    noise: 0.00251,
    pxPerDegree: 18.9046,
  },
  river: {
    sun: [0.97901, 0.97901, 1.04197],
    shade: [0.97764, 0.94582, 1.07654],
    mid: 0.37756,
    shoulder: 0.69608,
    noise: 0.00947,
    pxPerDegree: 30.70006,
  },
  steppe: {
    sun: [1.06925, 1.02019, 0.91056],
    shade: [1.0706, 0.9853, 0.9441],
    mid: 0.49931,
    shoulder: 0.67536,
    noise: 0.00648,
    pxPerDegree: 35.48,
  },
  jungle: {
    sun: [1.05897, 0.99047, 0.95056],
    shade: [0.956, 1.12876, 0.91524],
    mid: 0.31861,
    shoulder: 0.57033,
    noise: 0.00845,
    pxPerDegree: 26.31433,
  },
  delta: {
    sun: [1.12159, 0.95717, 0.92124],
    shade: [0.94282, 1.11437, 0.94282],
    mid: 0.40863,
    shoulder: 0.66092,
    noise: 0.00501,
    pxPerDegree: 26.31433,
  },
  barbarossa: {
    sun: [0.97892, 0.94884, 1.07223],
    shade: [0.96391, 1.10605, 0.93004],
    mid: 0.40721,
    shoulder: 0.63145,
    noise: 0.00529,
    pxPerDegree: 26.31433,
  },
  kanal: {
    sun: [1.03709, 1.005, 0.9579],
    shade: [0.96033, 1.07935, 0.96033],
    mid: 0.41679,
    shoulder: 0.62398,
    noise: 0.0051,
    pxPerDegree: 26.31433,
  },
  weser: {
    sun: [1, 1, 1],
    shade: [0.94582, 1.07654, 0.97764],
    mid: 0.3879,
    shoulder: 0.54104,
    noise: 0.00557,
    pxPerDegree: 26.31433,
  },
  dunkirk: {
    sun: [1.15119, 0.98186, 0.86696],
    shade: [0.97331, 1.0402, 0.98649],
    mid: 0.42347,
    shoulder: 0.6013,
    noise: 0.00455,
    pxPerDegree: 26.31433,
  },
} satisfies Record<
  Model['terrain'],
  { sun: number[]; shade: number[]; mid: number; shoulder: number; noise: number; pxPerDegree: number }
>
