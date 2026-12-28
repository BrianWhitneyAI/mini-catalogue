import { randomUUID } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import express, { type NextFunction, type Request, type Response } from 'express'
import { createServer } from 'vite'
import type { Mini, MiniFields } from './src/types'

const PORT = 5180
const DATA_FILE = 'data/minis.json'
const IMAGE_DIR = 'data/images'
// Checked against the file itself because some hosts send images as application/octet-stream
const IMAGE_SIGNATURES: Record<string, RegExp> = {
  jpg: /^\xff\xd8\xff/,
  png: /^\x89PNG/,
  gif: /^GIF8/,
  webp: /^RIFF.{4}WEBP/s,
  avif: /^.{4}ftypavi[fs]/s
}

if (existsSync('.env')) process.loadEnvFile('.env')
mkdirSync(IMAGE_DIR, { recursive: true })

let minis: Mini[] = existsSync(DATA_FILE) ? JSON.parse(readFileSync(DATA_FILE, 'utf8')) : []

function save(updated: Mini[]): void {
  // Write then rename so an interrupted write cannot corrupt the catalogue
  writeFileSync(`${DATA_FILE}.tmp`, JSON.stringify(updated, null, 2))
  renameSync(`${DATA_FILE}.tmp`, DATA_FILE)
  minis = updated
}

async function storeImage(source: string, currentImages: string[]): Promise<string> {
  const response = await fetch(source)
  if (!response.ok) throw new Error(`Could not download the image (${response.status})`)
  const image = Buffer.from(await response.arrayBuffer())
  const header = image.toString('latin1', 0, 16)
  const extension = Object.keys(IMAGE_SIGNATURES).find((key) => IMAGE_SIGNATURES[key].test(header))
  if (!extension) throw new Error('That file is not a JPG, PNG, WebP, GIF, or AVIF image')
  const duplicate = currentImages.find((name) => readFileSync(join(IMAGE_DIR, name)).equals(image))
  if (duplicate) return duplicate
  const filename = `${randomUUID()}.${extension}`
  writeFileSync(join(IMAGE_DIR, filename), image)
  return filename
}

async function readFields(body: MiniFields, currentImages: string[]): Promise<MiniFields> {
  const { name, type, cr, status, needed, printed, painted, links } = body
  const images = await Promise.all(
    body.images.map((image) =>
      currentImages.includes(image) ? image : storeImage(image, currentImages)
    )
  )
  return { name, type, cr, status, needed, printed, painted, links, images: [...new Set(images)] }
}

function deleteImages(filenames: string[]): void {
  for (const filename of filenames) rmSync(join(IMAGE_DIR, filename), { force: true })
}

const app = express()
app.use(express.json({ limit: '100mb' }))
app.use('/images', express.static(IMAGE_DIR))

app.get('/api/minis', (_req, res) => {
  res.json(minis)
})

app.post('/api/minis', async (req, res) => {
  const mini: Mini = { id: randomUUID(), ...(await readFields(req.body, [])) }
  save([...minis, mini])
  res.status(201).json(mini)
})

app.put('/api/minis/:id', async (req, res) => {
  const existing = minis.find((mini) => mini.id === req.params.id)
  if (!existing) {
    res.status(404).json({ error: 'Mini not found' })
    return
  }
  const updated: Mini = { id: existing.id, ...(await readFields(req.body, existing.images)) }
  save(minis.map((mini) => (mini.id === existing.id ? updated : mini)))
  deleteImages(existing.images.filter((image) => !updated.images.includes(image)))
  res.json(updated)
})

app.delete('/api/minis/:id', (req, res) => {
  const existing = minis.find((mini) => mini.id === req.params.id)
  if (existing) {
    save(minis.filter((mini) => mini.id !== existing.id))
    deleteImages(existing.images)
  }
  res.status(204).end()
})

app.get('/api/mmf-images', async (req, res) => {
  const key = process.env.MMF_API_KEY
  if (!key) {
    throw new Error('No MyMiniFactory API key set. Add MMF_API_KEY to .env, or paste the image.')
  }
  const objectId = String(req.query.link).match(
    /myminifactory\.com\/object\/[^/?#]*?(\d+)\/?(?:[?#]|$)/
  )?.[1]
  if (!objectId) throw new Error('That does not look like a MyMiniFactory object link')

  const response = await fetch(
    `https://www.myminifactory.com/api/v2/objects/${objectId}?key=${encodeURIComponent(key)}`
  )
  if (!response.ok) throw new Error(`MyMiniFactory returned an error (${response.status})`)
  const { images }: { images: { is_primary: boolean; standard: { url: string } }[] } =
    await response.json()
  if (images.length === 0) throw new Error('That object has no images')
  images.sort((a, b) => Number(b.is_primary) - Number(a.is_primary))
  res.json(images.map((image) => image.standard.url))
})

const vite = await createServer({ server: { middlewareMode: true } })
app.use(vite.middlewares)

app.use((error: Error, _req: Request, res: Response, _next: NextFunction) => {
  console.error(error)
  res.status(500).json({ error: error.message })
})

app.listen(PORT, '127.0.0.1', () => {
  console.log(`Mini Catalogue running at http://localhost:${PORT}`)
})
