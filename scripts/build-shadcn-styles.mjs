import { readFile, readdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import less from 'less'

const names = (await readdir('src', { withFileTypes: true }))
  .filter(d => d.isDirectory() && !d.name.startsWith('_'))
  .map(d => d.name)
  .sort()
const css = []
for (const name of names) {
  const filename = resolve('src', name, 'style.less')
  const result = await less.render(await readFile(filename, 'utf8'), { filename })
  const dir = `dist/${name}`
  await writeFile(`${dir}/style.css`, result.css)
  css.push(result.css)
  // Include only this component and the styles of the components it composes.
  const module = await readFile(`${dir}/index.js`, 'utf8')
  const children = [...module.matchAll(/from ["']\.\.\/([^/]+)\/index\.js["']/g)].map(m => m[1])
  const imports = [...new Set(children)].map(child => `import '../${child}/styled.js'`)
  // A child styled entry only has side effects from CSS; consumers may tree-shake its JS.
  await writeFile(`${dir}/styled.js`, [...imports, "import './style.css'", "export * from './index.js'", ''].join('\n'))
}
await writeFile('dist/styles.css', css.join('\n'))
