import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { renderRobots } from './seo-feed.mjs'

const root = resolve(import.meta.dirname, '..')
writeFileSync(resolve(root, 'public/robots.txt'), renderRobots(), 'utf8')
console.log('robots.txt updated')
