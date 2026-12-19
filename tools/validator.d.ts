declare module 'gltf-validator' {
  export function validateBytes(
    data: Uint8Array,
    options: { maxIssues: number },
  ): Promise<{
    info?: { totalTriangleCount: number }
    issues: { numErrors: number; numWarnings: number; messages: unknown[] }
  }>
}
