import sharp from 'sharp'

const source = 'public/pwa-512.png' // your existing 512x512 file

const outputs = {
  'pwa-192.png': 192,
  'apple-touch-icon.png': 180,
}

for (const [file, size] of Object.entries(outputs)) {
  await sharp(source).resize(size, size).png().toFile(`public/${file}`)
  console.log('made', file)
}