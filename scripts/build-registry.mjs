import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { basename, extname } from 'node:path'

// The CLI follows absolute registryDependencies when installing by URL. Use the
// preview site's origin when building locally; production uses the Pages base.
const origin = (process.env.FORMVK_REGISTRY_URL || 'https://formvk.github.io/core/r').replace(/\/$/, '')
const root = new URL('../', import.meta.url)
for (const framework of ['react', 'vue']) {
  const pkg = new URL(`packages/shadcn-${framework}/`, root)
  const src = new URL('src/', pkg)
  const out = new URL(`docs/public/r/${framework}/v1/`, root)
  const meta = JSON.parse(await readFile(new URL('package.json', pkg), 'utf8'))
  const binding = JSON.parse(await readFile(new URL(`packages/${framework}/package.json`, root), 'utf8'))
  const files = (await readdir(src)).filter(f => /\.tsx?$/.test(f) && f !== 'index.ts')
  const schema = framework === 'vue' ? 'https://shadcn-vue.com/schema' : 'https://ui.shadcn.com/schema'
  await mkdir(out, { recursive: true })
  const style = await readFile(new URL('styles/shadcn.css', root), 'utf8')
  await writeFile(
    new URL('styles.json', out),
    JSON.stringify(
      {
        $schema: `${schema}/registry-item.json`,
        name: 'styles',
        type: 'registry:file',
        files: [{ path: 'styles/formvk.css', target: 'styles/formvk.css', type: 'registry:file', content: style }],
      },
      null,
      2
    ) + '\n'
  )
  for (const file of files) {
    const name = basename(file, extname(file))
    const content = await readFile(new URL(file, src), 'utf8')
    const imports = [...new Set(Array.from(content.matchAll(/\bfrom\s+['"]([^'"]+)['"]/g), m => m[1]))]
    const registryDependencies = imports
      .filter(i => i.startsWith('./'))
      .map(i => {
        const target = i.slice(2)
        if (!files.some(f => basename(f, extname(f)) === target))
          throw new Error(`Unknown registry dependency: ${target}`)
        return `${origin}/${framework}/v1/${target}.json`
      })
    const dependencies = imports
      .filter(i => i !== framework && !i.startsWith('.'))
      .map(i => {
        const range = i === binding.name ? `~${binding.version}` : meta.dependencies[i]
        if (!range) throw new Error(`Missing dependency: ${i}`)
        return `${i}@${range}`
      })
    const item = {
      $schema: `${schema}/registry-item.json`,
      name,
      type: 'registry:ui',
      dependencies,
      registryDependencies,
      files: [{ path: `components/ui/formvk/${file}`, type: 'registry:ui', content }],
    }
    await writeFile(new URL(`${name}.json`, out), JSON.stringify(item, null, 2) + '\n')
  }
}
