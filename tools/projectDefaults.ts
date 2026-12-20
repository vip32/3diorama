import { randomUUID } from 'node:crypto'
import { readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import type { Plugin } from 'vite'
import { isAircraft, maxBytes, parsePreset, validateProject } from '../src/dev/presets.ts'

function read(file: string) {
  const values: unknown = JSON.parse(readFileSync(file, 'utf8'))
  validateProject(values)
  return values
}

// Only the local Vite development server can write to this one JSON file.
// Updates are read/modify/rename in the same event-loop turn, preserving the
// other aircraft even when two editors save close together.
export function projectDefaults(): Plugin {
  let file: string
  return {
    name: 'airframe-project-defaults',
    configResolved(config) {
      file = resolve(config.root, 'src/project-defaults.json')
    },
    buildStart() {
      read(file)
    },
    configureServer(server) {
      server.middlewares.use('/__airframe/defaults', async (req, res) => {
        const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress ?? '')
        const host = req.headers.host ?? ''
        const origin = req.headers.origin
        const allowed = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(host)
        if (!local || !allowed || (origin !== 'http://' + host && origin !== 'https://' + host)) {
          res.writeHead(403).end('Save project defaults from localhost.')
          return
        }
        if (req.method !== 'POST' || req.headers['content-type'] !== 'application/json') {
          res.writeHead(400).end('Expected a JSON POST.')
          return
        }
        try {
          let body = ''
          req.setEncoding('utf8')
          for await (const chunk of req) {
            body += chunk
            if (Buffer.byteLength(body) > maxBytes) {
              res.writeHead(413).end('Preset is too large.')
              return
            }
          }
          const data = JSON.parse(body)
          const project = read(file)
          if (data && isAircraft(data.unlock) && Object.keys(data).length === 1) {
            delete project[data.unlock as keyof typeof project]
          } else {
            const { aircraft, settings } = parsePreset(data)
            project[aircraft] = settings
          }
          const temp = file + '.' + randomUUID() + '.tmp'
          try {
            writeFileSync(temp, JSON.stringify(project, null, 2) + '\n', { flag: 'wx' })
            renameSync(temp, file)
          } finally {
            rmSync(temp, { force: true })
          }
          res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(project))
        } catch (error) {
          server.config.logger.error(String(error))
          res.writeHead(400).end('Could not update project defaults. Check the Vite log.')
        }
      })
    },
  }
}
