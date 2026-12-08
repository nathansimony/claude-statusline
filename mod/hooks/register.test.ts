import { expect, test } from 'claude-code/testing'
import type { RenderPropsOf } from 'claude-code'
import { modelName, modelTag } from './register'

test('model ids read as Claude Code names them', async () => {
  expect(modelName('claude-haiku-5-5')).toBe('Haiku 5.5')
  expect(modelName('claude-opus-5-5[1m]')).toBe('Opus 5.5')
  expect(modelName('claude-sonnet-4-5-20250929')).toBe('Sonnet 4.5')
  expect(modelName('claude-opus-4-20250514')).toBe('Opus 4')
  expect(modelName('claude-3-5-sonnet-20241022')).toBe('Sonnet 3.5')
  expect(modelName('us.anthropic.claude-opus-4-1-20250805-v1:0')).toBe('Opus 4.1')
  expect(modelName('claude-opus-4-1@20250805')).toBe('Opus 4.1')
  expect(modelName('gpt-oss')).toBe('gpt-oss')
})

test('the last request wins over the configuration', async () => {
  expect(modelTag({ model: 'claude-haiku-5-5', effort: 'high' })).toBe('Haiku 5.5 (high)')
  expect(modelTag({ model: 'claude-haiku-5-5' })).toBe('Haiku 5.5')
  expect(
    modelTag({
      model: 'claude-opus-5-5',
      effort: 'max',
      lastRequest: { model: 'claude-sonnet-5-5', effort: 'medium' },
    }),
  ).toBe('Sonnet 5.5 (medium)')
  // A request that carried no effort: the configured one was not applied.
  expect(
    modelTag({ model: 'claude-haiku-5-5', effort: 'high', lastRequest: { model: 'claude-haiku-5-5' } }),
  ).toBe('Haiku 5.5')
  expect(modelTag({})).toBeUndefined()
})

const ROW: RenderPropsOf['AgentRow'] = {
  id: 'a1',
  description: 'Fetch statusline docs',
  type: 'general-purpose',
  status: 'running',
  kind: 'local_agent',
  taskStatus: 'running',
  label: 'Fetch statusline docs',
  startTime: 0,
  cwd: '/tmp',
  model: 'claude-haiku-5-5',
  tokenCount: 0,
  tokenSamples: [0],
  hasRow: true,
  rowIds: ['a1'],
  isHidden: false,
}

test('the row label gets the tag in front, once', async ($, on) => {
  const seen: string[] = []
  // Beneath the plugin, where the engine draws the row: the props it receives.
  on('ui.render', { component: 'AgentRow' }, (_, e, next) => {
    seen.push(e.props.label)
    return next(e)
  })
  const ui = await $.ui.mount({
    plugin: 'subagent-model',
    surface: 'terminal',
    component: 'AgentRow',
    requestId: 'a1',
    props: { ...ROW, lastRequest: { at: 0, model: 'claude-haiku-5-5', effort: 'medium' } },
  })
  expect(seen.at(-1)).toBe('Haiku 5.5 (medium) · Fetch statusline docs')
  await ui.unmount()
})

test('a row with no model is left as the engine draws it', async ($, on) => {
  const seen: string[] = []
  on('ui.render', { component: 'AgentRow' }, (_, e, next) => {
    seen.push(e.props.label)
    return next(e)
  })
  const { model: _model, ...noModel } = ROW
  const ui = await $.ui.mount({
    plugin: 'subagent-model',
    surface: 'terminal',
    component: 'AgentRow',
    requestId: 'a1',
    props: noModel,
  })
  expect(seen.at(-1)).toBe('Fetch statusline docs')
  await ui.unmount()
})
