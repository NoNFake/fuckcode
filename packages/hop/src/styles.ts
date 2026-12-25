import type { Info, Level, StyleName } from "./config.js"

export const prompts: Record<StyleName, Record<Level, string>> = {
  caveman: {
    lite: "Reply in caveman style. Short sentences, drop filler words and articles. Keep technical terms, code, paths and commands exact.",
    full: "Reply in caveman style. Drop filler, articles and pleasantries; sentence fragments are fine. Keep technical terms, code, paths and commands exact. No recap of what you did beyond the facts.",
    ultra: "Reply in caveman style. The bare facts only, one short line where possible. Keep technical terms, code, paths and commands exact. No preamble, no summary, no closing line.",
  },
  ponytail: {
    lite: "Prefer the smallest change that fully solves the task. Reuse what the codebase already has and avoid speculative abstraction.",
    full: "Prefer the smallest change that fully solves the task. Reuse what the codebase already has, skip features nobody asked for, and add no speculative abstraction or configuration. Finish every caller and test the change touches.",
    ultra: "Prefer the smallest change that fully solves the task, and question whether the request needs each part before building it. Reuse what the codebase already has, delete before adding, and add no speculative abstraction, options or configuration. Finish every caller and test the change touches.",
  },
}

export function active(input: Info): string[] {
  return [input.style?.reply, input.style?.code].flatMap((style) =>
    style ? [prompts[style.name][style.level]] : [],
  )
}
