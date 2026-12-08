import type { Register } from 'claude-code'

// Turns a model id into the name Claude Code shows for it:
//   claude-haiku-5-5            -> Haiku 5.5
//   claude-sonnet-4-5-20250929  -> Sonnet 4.5
//   claude-3-5-sonnet-20241022  -> Sonnet 3.5
//   us.anthropic.claude-opus-4-1-20250805-v1:0, claude-opus-4-1@20250805 -> Opus 4.1
// Anything else is returned as given, so an unknown id still shows.
export function modelName(id: string): string {
  const core = id.match(/claude-[a-z0-9-]+/)?.[0]
  if (!core) return id
  const bare = core.replace(/-v\d+$/, '').replace(/-\d{8}$/, '')
  const name = (family = '', major = '', minor?: string) =>
    `${family.charAt(0).toUpperCase()}${family.slice(1)} ${major}${minor ? `.${minor}` : ''}`
  let m = bare.match(/^claude-([a-z]+)-(\d+)(?:-(\d{1,2}))?$/)
  if (m) return name(m[1], m[2], m[3])
  m = bare.match(/^claude-(\d+)(?:-(\d{1,2}))?-([a-z]+)$/)
  if (m) return name(m[3], m[1], m[2])
  return id
}

type RowAgent = {
  model?: string
  effort?: string | number
  lastRequest?: { model: string; effort?: string | number }
}

// "Haiku 5.5 (medium)", or undefined when the engine has no model for the
// agent (a teammate in a pane of its own).
//
// The last request wins over the configuration: it names the model that
// actually answered (a fallback moves it) and the effort actually sent (a
// model can cap it, or take none). Before the first request, the configured
// model and effort stand in; an agent that inherits the session's effort has
// none configured, so its row shows the model alone until its first request.
export function modelTag(agent: RowAgent): string | undefined {
  const model = agent.lastRequest?.model ?? agent.model
  if (!model) return undefined
  const effort = agent.lastRequest ? agent.lastRequest.effort : agent.effort
  return effort === undefined ? modelName(model) : `${modelName(model)} (${effort})`
}

export const register: Register = on => {
  // `label` is the one prop of an agent row a hook may rewrite: the words
  // beside the agent's name. The tag goes in front, so it survives when a long
  // progress summary is cut at the row's edge, and the engine keeps drawing
  // the rest of the row (name, elapsed time, tokens) as usual.
  on('ui.render', { component: 'AgentRow' }, ($, e, next) => {
    const tag = modelTag(e.props)
    if (!tag || e.props.label.startsWith(tag)) return next(e)
    return next({ ...e, props: { ...e.props, label: `${tag} · ${e.props.label}` } })
  })
}
