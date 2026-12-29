import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { basename, dirname, extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const origin = (process.env.FORMVK_REGISTRY_URL || 'https://formvk.github.io/core/r').replace(/\/$/, '')
const root = fileURLToPath(new URL('../', import.meta.url))
const manifest = async dir => JSON.parse(await readFile(join(dir, 'package.json'), 'utf8'))
const lessVersion = (await manifest(root)).devDependencies.less
for (const fw of ['react', 'vue']) {
  const pkg = join(root, `packages/shadcn-${fw}`)
  const src = join(pkg, 'src'),
    out = join(root, 'docs/public/r', fw, 'v1')
  const binding = await manifest(join(root, 'packages', fw)),
    meta = await manifest(pkg)
  const items = new Map()
  for (const entry of await readdir(src, { withFileTypes: true })) {
    if (entry.isDirectory() && !entry.name.startsWith('_'))
      items.set(entry.name, [`${entry.name}/index.tsx`, `${entry.name}/style.less`])
    else if (
      entry.isFile() &&
      /(?:\.ts|\.less)$/.test(entry.name) &&
      !entry.name.endsWith('.d.ts') &&
      entry.name !== 'index.ts'
    )
      items.set(basename(entry.name, extname(entry.name)), [entry.name])
  }
  const owners = new Map([...items].flatMap(([name, files]) => files.map(file => [file, name])))
  await mkdir(out, { recursive: true })
  await rm(join(out, 'styles.json'), { force: true }) // Replaced by component-local Less.
  for (const [name, paths] of items) {
    const requires = new Set(),
      deps = new Set(),
      dev = new Set(),
      files = []
    for (const path of paths) {
      const content = await readFile(join(src, path), 'utf8')
      files.push({
        path: `src/forms/components/${path}`,
        type: 'registry:ui',
        target: `src/forms/components/${path}`,
        content,
      })
      if (path.endsWith('.less')) dev.add(`less@${lessVersion}`)
      for (const match of content.matchAll(
        /(?:\bfrom\s+|\bimport\s+|@import\s+(?:\(reference\)\s*)?)['"]([^'"]+)['"]/g
      )) {
        const spec = match[1]
        if (spec.startsWith('.')) {
          const rel = normalize(join(dirname(path), spec))
          const owner = owners.get(rel) ?? owners.get(`${rel}.ts`) ?? owners.get(`${rel}/index.tsx`)
          if (!owner) throw new Error(`Unregistered source dependency ${spec} in ${path}`)
          if (owner !== name) requires.add(`${origin}/${fw}/v1/${owner}.json`)
        } else if (spec !== fw) {
          const range = spec === binding.name ? `~${binding.version}` : meta.dependencies[spec]
          if (!range) throw new Error(`Unknown package ${spec} in ${path}`)
          deps.add(`${spec}@${range}`)
        }
      }
    }
    const item = {
      $schema:
        fw === 'vue'
          ? 'https://shadcn-vue.com/schema/registry-item.json'
          : 'https://ui.shadcn.com/schema/registry-item.json',
      name,
      type: 'registry:ui',
      dependencies: [...deps],
      devDependencies: [...dev],
      registryDependencies: [...requires],
      files,
    }
    await writeFile(join(out, `${name}.json`), JSON.stringify(item, null, 2) + '\n')
  }
}
