import { copyFile, readFile, readdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

import less from 'less'

const names = (await readdir('src', { withFileTypes: true }))
  .filter(d => d.isDirectory() && !d.name.startsWith('_'))
  .map(d => d.name)
  .sort()
const css = []
// Keep the relative @import '../theme.less' valid in the published package.
await copyFile('src/theme.less', 'dist/theme.less')
for (const name of names) {
  const filename = resolve('src', name, 'style.less')
  const source = await readFile(filename, 'utf8')
  const result = await less.render(source, { filename })
  const dir = `dist/${name}`
  await writeFile(`${dir}/style.less`, source)
  await writeFile(`${dir}/style.css`, result.css)
  css.push(result.css)
  // Include only this component and the styles of the components it composes.
  const module = await readFile(`${dir}/index.js`, 'utf8')
  const children = [...module.matchAll(/from ["']\.\.\/([^/]+)\/index\.js["']/g)].map(m => m[1])
  const imports = [...new Set(children)].map(child => `import '../${child}/style.js'`)
  await writeFile(`${dir}/style.js`, [...imports, "import './style.less'", ''].join('\n'))
  await writeFile(`${dir}/styled.js`, "import './style.js'\nexport * from './index.js'\n")
}
await writeFile('dist/styles.css', css.join('\n'))
