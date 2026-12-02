import type { PetDefinition } from "./pet-model"

const frame = (...rows: string[]) => rows

const cat: PetDefinition = {
  palette: {
    w: "#e5e7eb",
    g: "#71717a",
    d: "#52525b",
    k: "#18181b",
    z: "#93c5fd",
    c: "#a16207",
  },
  states: {
    idle: [
      frame(".g....g.", ".wwwwww.", ".wkwwkw.", ".wwwwww.", ".wwwwwwg", ".g.ww.g."),
      frame(".g....g.", ".wwwwww.", ".wkwwkw.", ".wwwwww.", ".wwwwww.", ".g.ww.gg"),
      frame(".g....g.", ".wwwwww.", ".wdwwdw.", ".wwwwww.", ".wwwwwwg", ".g.ww.g."),
      frame(".g....g.", ".wwwwww.", ".wkwwkw.", ".wwwwww.", ".wwwwww.", ".g.ww.g."),
    ],
    think: [
      frame(".g....g.", ".wwwwww.", ".kwkwww.", ".wwwwww.", ".wwwwwwg", ".g.ww.g."),
      frame(".g....g.", ".wwwwww.", ".wwwkwk.", ".wwwwww.", ".wwwwww.", ".g.ww.gg"),
    ],
    code: [
      frame(".g....g.", ".wwwwww.", ".wkwwkw.", ".wwwwww.", ".wwwwwwg", ".g.ww.g."),
      frame(".g....g.", ".wwwwww.", ".wkwwkw.", ".wwwwww.", ".wwwwww.", "..gwwg.."),
    ],
    alert: [
      frame(".g....g.", ".wwwwww.", ".wkwwkw.", ".wwwwwwg", ".wwwwwwg", ".g.ww.g."),
      frame(".g....g.", ".wwwwww.", ".kkwwkk.", ".wwwwwwg", ".wwwwww.", ".g.ww.g."),
    ],
    sleep: [
      frame(".g....gz", ".wwwwww.", ".wdwwdw.", ".wwwwww.", ".wwwwww.", ".g.ww.gg"),
      frame(".g...zg.", ".wwwwww.", ".wdwwdw.", ".wwwwww.", ".wwwwww.", ".g.ww.gg"),
    ],
    coffee: [
      frame(".g....g.", ".wwwwww.", ".wkwwkw.", ".wwwwww.", ".wwwwwwg", ".g.ww.g."),
      frame(".g....g.", ".wwwwww.", ".wkwwkw.", ".wwwwww.", ".wwwcwwg", ".g.cc.g."),
    ],
  },
}

export const ASCII_CAT: Record<string, readonly (readonly string[])[]> = {
  idle: [
    [" /\\_/\\ ", "( o.o )", " > ^ < "],
    [" /\\_/\\ ", "( o.o )", " > ^ < "],
    [" /\\_/\\ ", "( -.- )", " > ^ < "],
  ],
  think: [
    [" /\\_/\\ ", "( o.o ) ?", " > ^ < "],
    [" /\\_/\\ ", "( o.o ) ·", " > ^ < "],
  ],
  code: [
    [" /\\_/\\ ", "( o.o )", " /| |\\ "],
    [" /\\_/\\ ", "( o.o )", " \\| |/ "],
  ],
  alert: [
    [" /\\_/\\ ", "( O.O ) !", " > ^ < "],
    [" /\\_/\\ ", "( x.x ) !", " > ^ < "],
  ],
  sleep: [
    [" /\\_/\\  z", "( -.- )", " > ^ < "],
    [" /\\_/\\ z ", "( -.- )", " > ^ < "],
  ],
  coffee: [
    [" /\\_/\\   ~", "( ^.^ ) c[_]", " > ^ < "],
    [" /\\_/\\  ~ ", "( ^.^ ) c[_]", " > ^ < "],
  ],
}

export const BUILTIN: Record<string, PetDefinition> = { cat }
export const BUILTIN_IDS = Object.keys(BUILTIN)
