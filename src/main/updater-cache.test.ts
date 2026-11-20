import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { hasCachedInstaller } from './updater-cache.ts'

const CACHE = 'mili-updater'

/** Temp cache root + temp resources dir, optionally with installer.exe and app-update.yml. */
function fixture(opts: { installer?: boolean; dirName?: string; config?: string } = {}) {
  const base = mkdtempSync(join(tmpdir(), 'mili-base-'))
  const resources = mkdtempSync(join(tmpdir(), 'mili-res-'))
  const cache = join(base, opts.dirName ?? CACHE)
  mkdirSync(cache, { recursive: true })
  if (opts.installer) writeFileSync(join(cache, 'installer.exe'), 'x')
  if (opts.config) writeFileSync(join(resources, 'app-update.yml'), opts.config)

  return {
    check: (overrides: { resourcesPath?: string } = {}) =>
      hasCachedInstaller({ base, resourcesPath: resources, appName: CACHE, ...overrides }),
    cleanup: () => {
      rmSync(base, { recursive: true, force: true })
      rmSync(resources, { recursive: true, force: true })
    }
  }
}

describe('hasCachedInstaller', () => {
  it('is true only when the cache holds installer.exe', () => {
    const cached = fixture({ installer: true })
    const empty = fixture()
    try {
      assert.equal(cached.check(), true)
      assert.equal(empty.check(), false)
    } finally {
      cached.cleanup()
      empty.cleanup()
    }
  })

  it('reads updaterCacheDirName from app-update.yml', () => {
    const f = fixture({
      installer: true,
      dirName: 'custom-cache',
      config: 'updaterCacheDirName: custom-cache\n'
    })
    try {
      assert.equal(f.check(), true)
      // Without the config the fallback name points at a different directory.
      assert.equal(f.check({ resourcesPath: undefined }), false)
    } finally {
      f.cleanup()
    }
  })

  it('falls back to the app name when the config has no dir name', () => {
    const f = fixture({ installer: true, config: 'provider: github\n' })
    try {
      assert.equal(f.check(), true)
    } finally {
      f.cleanup()
    }
  })
})
