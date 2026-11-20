import { existsSync, readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'

/**
 * electron-updater diffs an update against the installer it downloaded last time, kept as
 * `<cache>/<updaterCacheDirName>/installer.exe`. That copy is gone after an install, yet the
 * library still runs the differential pass: it downloads the whole new installer, fails the
 * checksum and downloads it again (progress runs to 100%, drops to 1%, then 80 MB arrive twice).
 *
 * Pure and Electron-free so it can be unit-tested; the caller passes the inputs it knows.
 */
export function hasCachedInstaller(
  opts: { base?: string; resourcesPath?: string; appName?: string } = {}
): boolean {
  const base = opts.base ?? process.env['LOCALAPPDATA'] ?? join(homedir(), 'AppData', 'Local')
  let dirName = opts.appName ?? 'Mili'

  // electron-updater names the cache directory from app-update.yml; fall back to the app name
  // when there is none (development builds).
  if (opts.resourcesPath) {
    try {
      const yml = readFileSync(join(opts.resourcesPath, 'app-update.yml'), 'utf8')
      dirName = /^updaterCacheDirName:\s*(.+)$/m.exec(yml)?.[1]?.trim() ?? dirName
    } catch {
      // No app-update.yml: the app name is the fallback.
    }
  }

  return existsSync(join(base, dirName, 'installer.exe'))
}
