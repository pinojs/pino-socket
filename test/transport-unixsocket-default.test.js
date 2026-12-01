'use strict'

const test = require('node:test')
const net = require('node:net')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { once } = require('node:events')

const transport = require('../lib/pino-transport')

test('transport uses tcp mode when unixsocket is set without a mode', async (t) => {
  const socketPath = path.join(os.tmpdir(), `pino-socket-${process.pid}.sock`)
  if (fs.existsSync(socketPath)) fs.unlinkSync(socketPath)

  const server = net.createServer()
  await once(server.listen(socketPath), 'listening')
  t.after(() => {
    server.close()
    if (fs.existsSync(socketPath)) fs.unlinkSync(socketPath)
  })

  const received = once(server, 'connection')
  const connection = await transport({
    unixsocket: socketPath,
    echo: false,
    sourceStream: false
  })
  t.after(() => connection.destroy())

  const [socket] = await received
  const data = once(socket, 'data')
  connection.write('hello\n')
  const [chunk] = await data

  t.assert.equal(chunk.toString(), 'hello\n')
})
