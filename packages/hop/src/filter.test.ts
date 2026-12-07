import { expect, test } from "bun:test"
import { ansi, apply, blankLines, duplicates } from "./filter.js"

test("ansi strips CSI colours and keeps text", () => {
  expect(ansi("\x1b[31mred\x1b[0m \x1b[1;32mok\x1b[0m")).toBe("red ok")
  expect(ansi("plain")).toBe("plain")
  expect(ansi("")).toBe("")
})

test("blankLines collapses runs of blank lines to one", () => {
  expect(blankLines("a\n\n\n\nb")).toBe("a\n\nb")
  expect(blankLines("a\n\nb")).toBe("a\n\nb")
  expect(blankLines("a\nb")).toBe("a\nb")
  expect(blankLines("")).toBe("")
  expect(blankLines("\n\n\n")).toBe("")
})

test("blankLines keeps CRLF", () => {
  expect(blankLines("a\r\n\r\n\r\nb")).toBe("a\r\n\r\nb")
  expect(blankLines("a\r\nb")).toBe("a\r\nb")
})

test("duplicates marks repeated runs and leaves singles alone", () => {
  expect(duplicates("a\na\na\nb")).toBe("a [x 3]\nb")
  expect(duplicates("a\nb\nb")).toBe("a\nb [x 2]")
  expect(duplicates("a\nb")).toBe("a\nb")
  expect(duplicates("")).toBe("")
})

test("duplicates keeps CRLF and collapses blank runs without a marker", () => {
  expect(duplicates("a\r\na\r\nb")).toBe("a [x 2]\r\nb")
  expect(duplicates("a\n\n\nb")).toBe("a\n\nb")
})

test("apply runs filters in order and never throws", () => {
  expect(apply("\x1b[31ma\x1b[0m\n\x1b[31ma\x1b[0m\n\n\nb", ["ansi", "duplicates", "blank-lines"])).toBe(
    "a [x 2]\n\nb",
  )
  expect(apply("x", [])).toBe("x")
  expect(apply("", ["ansi", "blank-lines", "duplicates"])).toBe("")
})
