export * as Config from "./config.js"

import { Schema } from "effect"
import { ephemeral, inventory } from "./event.js"
import { Permission } from "./permission.js"
import { AbsolutePath, optional, PositiveInt } from "./schema.js"
import { ConfigAgent } from "./config/agent.js"
import { ConfigMedia } from "./config/media.js"
import { ConfigCompaction } from "./config/compaction.js"
import { ConfigCommand } from "./config/command.js"
import { ConfigExperimental } from "./config/experimental.js"
import { ConfigFormatter } from "./config/formatter.js"
import { ConfigIdentity } from "./config/identity.js"
import { ConfigLSP } from "./config/lsp.js"
import { ConfigMCP } from "./config/mcp.js"
import { ConfigModel } from "./config/model.js"
import { ConfigPlugin } from "./config/plugin.js"
import { ConfigPolicy } from "./config/policy.js"
import { ConfigProvider } from "./config/provider.js"
import { ConfigReference } from "./config/reference.js"
import { ConfigWebSearch } from "./config/websearch.js"
import { ConfigToolOutput } from "./config/tool-output.js"
import { ConfigTokenSaving } from "./config/token-saving.js"
import { ConfigWatcher } from "./config/watcher.js"
import { ConfigWarming } from "./config/warming.js"
import { ConfigWorktree } from "./config/worktree.js"

export class Info extends Schema.Class<Info>("Config.Info")({
  $schema: optional(Schema.String).annotate({
    description: "JSON schema reference for configuration validation",
  }),
  shell: Schema.String.pipe(optional).annotate({
    description: "Default shell to use for terminal and shell tool execution",
  }),
  model: ConfigModel.Selection.pipe(optional).annotate({
    description: "Default model to use when no session or agent model is selected",
  }),
  default_agent: Schema.String.pipe(optional).annotate({
    description: "Default primary agent to use when no session agent is selected",
  }),
  update: Schema.Literals(["disable", "notify", "auto"]).pipe(optional).annotate({
    description: "Disable updates, notify when one is available, or install updates automatically",
  }),
  share: Schema.Literals(["manual", "auto", "disabled"]).pipe(optional).annotate({
    description: "Control whether sessions may be shared manually, automatically, or not at all",
  }),
  enterprise: Schema.Struct({
    url: Schema.String.pipe(optional),
  })
    .pipe(optional)
    .annotate({
      description: "Enterprise sharing service configuration",
    }),
  username: Schema.String.pipe(optional).annotate({
    description: "Username displayed in conversations and used for telemetry identity",
  }),
  timezone: Schema.String.pipe(optional).annotate({
    description: "IANA time zone for schedules, e.g. America/Los_Angeles. Defaults to the server's local zone",
  }),
  automations: Schema.Boolean.pipe(optional).annotate({
    description:
      "Run prompts, shell commands or Code Mode actions on a timer, on a cron schedule, or on push events from connected MCP servers. Defaults to true; set false to disable.",
  }),
  permissions: Permission.Ruleset.pipe(optional).annotate({
    description: "Ordered tool permission rules applied to agent tool use",
  }),
  policies: ConfigPolicy.Info.pipe(Schema.Array, optional).annotate({
    description: "Ordered policies controlling access to providers, tools, and integrations",
  }),
  agents: Schema.Record(Schema.String, ConfigAgent.Info).pipe(optional).annotate({
    description: "Named built-in agent overrides and custom agent definitions",
  }),
  snapshots: Schema.Boolean.pipe(optional).annotate({
    description: "Enable snapshots used for undo and revert behavior",
  }),
  watcher: ConfigWatcher.Info.pipe(optional).annotate({
    description: "Filesystem watcher configuration",
  }),
  formatter: ConfigFormatter.Info.pipe(optional).annotate({
    description: "Enable built-in formatters or configure formatter overrides",
  }),
  lsp: ConfigLSP.Info.pipe(optional).annotate({
    description: "Enable built-in language servers or configure server overrides",
  }),
  media: ConfigMedia.Info.pipe(optional).annotate({
    description: "Media processing configuration",
  }),
  tool_output: ConfigToolOutput.Info.pipe(optional).annotate({
    description: "Tool output truncation thresholds",
  }),
  mcp: ConfigMCP.Info.pipe(optional).annotate({
    description: "MCP server configuration",
  }),
  compaction: ConfigCompaction.Info.pipe(optional).annotate({
    description: "Conversation compaction behavior",
  }),
  pentest: Schema.Struct({
    enabled: Schema.Boolean.pipe(optional).annotate({ description: "Enable pentest sandbox mode" }),
    sandbox: Schema.Boolean.pipe(optional).annotate({
      description: "Run pentest_shell inside an isolated nft network sandbox (default: true)",
    }),
    scope: Schema.Struct({
      domains: Schema.Array(Schema.String).pipe(optional).annotate({
        description: "Allowed domains for DNS whitelist",
      }),
      cidrs: Schema.Array(Schema.String).pipe(optional).annotate({ description: "Allowed CIDRs for network access" }),
      ports: Schema.Array(Schema.Number).pipe(optional).annotate({
        description: "Allowed target ports enforced by the sandbox and target checks",
      }),
      children: Schema.Record(Schema.String, Schema.Unknown).pipe(optional).annotate({
        description: "Named child scopes for sub-targets",
      }),
    }).pipe(optional).annotate({ description: "Target scope for network isolation" }),
    sandboxTimeout: Schema.Number.pipe(optional).annotate({ description: "Sandbox timeout in milliseconds" }),
    evidenceDir: Schema.String.pipe(optional).annotate({ description: "Directory for evidence storage" }),
    proxy: Schema.String.pipe(optional).annotate({
      description: "HTTP/HTTPS proxy URL for pentest tools (e.g. http://127.0.0.1:8080 for Burp Suite)",
    }),
    oob: Schema.Struct({
      server: Schema.String.pipe(optional).annotate({
        description: "Comma-separated interactsh servers (default: public oast.pro and friends)",
      }),
      token: Schema.String.pipe(optional).annotate({ description: "Auth token for a protected interactsh server" }),
    }).pipe(optional).annotate({ description: "Out-of-band interaction testing via interactsh" }),
  })
    .pipe(optional)
    .annotate({ description: "Pentest sandbox configuration for network-isolated command execution" }),
  reverse: Schema.Struct({
    enabled: Schema.Boolean.pipe(optional).annotate({ description: "Enable binary reverse-engineering tools" }),
    allowedDirs: Schema.Array(Schema.String).pipe(optional).annotate({
      description: "Directories the reverse-engineering tools may read binaries from (empty allows any path)",
    }),
    allowPatch: Schema.Boolean.pipe(optional).annotate({
      description: "Allow writing patched copies of binaries into the reverse work directory",
    }),
    workDir: Schema.String.pipe(optional).annotate({
      description: "Directory for patched copies and analysis artifacts (default: data/reverse-work)",
    }),
    maxFileSize: PositiveInt.pipe(optional).annotate({
      description: "Maximum binary size in bytes the tools will accept (default: 268435456)",
    }),
  })
    .pipe(optional)
    .annotate({ description: "Binary reverse-engineering configuration for static analysis of ELF files" }),
  token_saving: ConfigTokenSaving.Info.pipe(optional).annotate({
    description: "Token saving and prompt assembly optimizations",
  }),
  skills: Schema.String.pipe(Schema.Array, optional).annotate({
    description: "Additional paths or URLs to discover skills from",
  }),
  commands: Schema.Record(Schema.String, ConfigCommand.Info).pipe(optional).annotate({
    description: "Named slash command definitions",
  }),
  instructions: Schema.String.pipe(Schema.Array, optional).annotate({
    description: "Additional paths or URLs supplying ambient instructions",
  }),
  references: ConfigReference.Info.pipe(optional).annotate({
    description: "Named local directories or Git repositories available as external context",
  }),
  websearch: ConfigWebSearch.Selection.pipe(optional).annotate({
    description: "Web search provider selection",
  }),
  plugins: ConfigPlugin.Plugins.pipe(optional).annotate({
    description: "Ordered plugin enablement directives and external package declarations",
  }),
  worktree: ConfigWorktree.Info.pipe(optional).annotate({
    description: "Directory defaults for local worktree creation",
  }),
  warming: ConfigWarming.Warming.pipe(optional).annotate({
    description: "Keep recently active sessions warm with transient model requests (default: false)",
  }),
  providers: Schema.Record(Schema.String, ConfigProvider.Info).pipe(optional),
  identities: Schema.Record(Schema.String, ConfigIdentity.Info).pipe(optional).annotate({
    description:
      "Named ways to get a token from a company identity provider, which providers and remote MCP servers name in `identity`.",
  }),
  experimental: ConfigExperimental.Info.pipe(optional),
}) {}

const AgentPatch = Schema.Struct({
  model: Schema.NullOr(ConfigModel.Short).pipe(optional),
})

export const Patch = Schema.Struct({
  shell: Schema.NullOr(Schema.String).pipe(optional),
  agents: Schema.Record(Schema.NonEmptyString, AgentPatch).pipe(optional),
  experimental: Schema.Struct({
    mcp_apps: Schema.NullOr(Schema.Boolean).pipe(optional),
  }).pipe(optional),
}).annotate({ identifier: "Config.Patch" })
export interface Patch extends Schema.Schema.Type<typeof Patch> {}

export class Document extends Schema.Class<Document>("Config.Document")({
  type: Schema.Literal("document"),
  path: AbsolutePath.pipe(optional),
  info: Info,
}) {}

export class Directory extends Schema.Class<Directory>("Config.Directory")({
  type: Schema.Literal("directory"),
  path: AbsolutePath,
}) {}

export const Entry = Schema.Union([Document, Directory]).annotate({
  identifier: "Config.Entry",
})
export type Entry = typeof Entry.Type

const Updated = ephemeral({
  type: "config.updated",
  schema: {},
})

export const Event = { Updated, Definitions: inventory(Updated) }
