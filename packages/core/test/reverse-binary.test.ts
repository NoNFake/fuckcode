import { afterEach, describe, expect, test } from "bun:test"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "fs"
import os from "os"
import path from "path"
import { patchFile } from "../src/reverse/binary"
import { ReverseConfig } from "../src/reverse/config"

const tempDirs: string[] = []

function makeTempDir() {
  const dir = mkdtempSync(path.join(os.tmpdir(), "reverse-test-"))
  tempDirs.push(dir)
  return dir
}

afterEach(() => {
  for (const dir of tempDirs.splice(0)) rmSync(dir, { recursive: true, force: true })
})

describe("reverse config allowedDirs", () => {
  test("allows files inside allowedDirs and rejects outside or prefix collisions", () => {
    const allowed = path.resolve("/tmp/re-allowed")
    const cfg: ReverseConfig.Config = {
      ...ReverseConfig.defaultConfig,
      allowedDirs: [allowed],
    }
    expect(ReverseConfig.pathAllowed(cfg, path.join(allowed, "sample.bin"))).toBe(true)
    expect(ReverseConfig.pathAllowed(cfg, path.join(allowed, "sub", "sample.bin"))).toBe(true)
    expect(ReverseConfig.pathAllowed(cfg, path.resolve("/tmp/re-allowed-evil/sample.bin"))).toBe(false)
    expect(ReverseConfig.pathAllowed(cfg, path.resolve("/etc/passwd"))).toBe(false)
  })
})

describe("reverse binary patchFile", () => {
  test("refuses to overwrite original file and writes patched copy without modifying source", async () => {
    const dir = makeTempDir()
    const source = path.join(dir, "sample.bin")
    const original = Buffer.from([0x90, 0x90, 0x90, 0x90])
    writeFileSync(source, original)

    const cfg: ReverseConfig.Config = {
      ...ReverseConfig.defaultConfig,
      enabled: true,
      allowPatch: true,
      allowedDirs: [dir],
      workDir: path.join(dir, "work"),
    }

    await expect(
      patchFile(cfg, { action: "patch", file: source, offset: 0, output: source }, source, Buffer.from([0xcc])),
    ).rejects.toThrow("must differ from the original file")

    const result = await patchFile(cfg, { action: "patch", file: source, offset: 1 }, source, Buffer.from([0xcc, 0xdd]))
    expect(readFileSync(source)).toEqual(original)
    expect(readFileSync(result.target)).toEqual(Buffer.from([0x90, 0xcc, 0xdd, 0x90]))
    expect(result.before).not.toBe(result.after)
  })

  test("rejects patch when allowPatch is false or output escapes allowedDirs", async () => {
    const dir = makeTempDir()
    const other = makeTempDir()
    const source = path.join(dir, "sample.bin")
    writeFileSync(source, Buffer.from([1, 2, 3, 4]))

    await expect(
      patchFile(
        { ...ReverseConfig.defaultConfig, allowPatch: false, allowedDirs: [dir], workDir: dir },
        { action: "patch", file: source, offset: 0 },
        source,
        Buffer.from([9]),
      ),
    ).rejects.toThrow("Patching is disabled")

    await expect(
      patchFile(
        { ...ReverseConfig.defaultConfig, allowPatch: true, allowedDirs: [dir], workDir: dir },
        { action: "patch", file: source, offset: 0, output: path.join(other, "out.bin") },
        source,
        Buffer.from([9]),
      ),
    ).rejects.toThrow("outside reverse.allowedDirs")
  })
})
