import type { Field, FormPathPattern, IFieldFactoryProps, JSXComponent } from '@formvk/core'
import {
  onFieldInit,
  onFieldInputValueChange,
  onFieldInitialValueChange,
  onFieldMount,
  onFieldUnmount,
  onFieldValidateEnd,
  onFieldValidateFailed,
  onFieldValidateStart,
  onFieldValidateSuccess,
  onFieldValueChange,
} from '@formvk/core'
import { autorun, reactive, shallow, shallowRef, untracked } from '@formvk/reactive'
import { each, isArr, isFn, isPlainObj, isStr, lazyMerge, reduce, toArr } from '@formvk/shared'

import { patchCompile, patchSchemaCompile, shallowCompile } from './compiler'
import type { Schema } from './schema'
import type { IFieldStateSetterOptions, ISchema, ISchemaTransformerOptions, SchemaReaction } from './types'

type FieldEffect = (pattern: FormPathPattern, callback: () => void) => void

const FieldEffects: Record<string, FieldEffect> = {
  onFieldInit,
  onFieldMount,
  onFieldUnmount,
  onFieldValueChange,
  onFieldInputValueChange,
  onFieldInitialValueChange,
  onFieldValidateStart,
  onFieldValidateEnd,
  onFieldValidateFailed,
  onFieldValidateSuccess,
}

const DefaultFieldEffects = ['onFieldInit', 'onFieldValueChange']

function getDependencyValue(field: Field, pattern: string, property?: string) {
  const [target, path] = String(pattern).split(/\s*#\s*/)
  return field.query(target).getIn(path || property || 'value')
}

function getDependencies(
  field: Field,
  dependencies?: Array<string | { name?: string; source?: string; property?: string }> | object
) {
  if (isArr(dependencies)) {
    const results = [] as unknown as unknown[] & Record<string, unknown>
    dependencies.forEach(pattern => {
      if (isStr(pattern)) {
        results.push(getDependencyValue(field, pattern))
      } else if (isPlainObj(pattern)) {
        const item = pattern as { name?: string; source?: string; property?: string }
        if (item.name && item.source) {
          results[item.name] = getDependencyValue(field, item.source, item.property)
        }
      }
    })
    return results
  } else if (isPlainObj(dependencies)) {
    return reduce(
      dependencies as Record<string, string>,
      (buf, pattern, key) => {
        buf[key] = getDependencyValue(field, pattern)
        return buf
      },
      {} as Record<string, unknown>
    )
  }
  return []
}

function setSchemaFieldState(options: IFieldStateSetterOptions, demand = false) {
  const { request, target, runner, field, scope } = options || {}
  if (!request) return
  if (target) {
    if (request.state) {
      field.form.setFieldState(target, state =>
        patchCompile(
          state,
          request.state,
          lazyMerge<object>(scope as object, {
            $target: state,
          })
        )
      )
    }
    if (request.schema) {
      field.form.setFieldState(target, state =>
        patchSchemaCompile(
          state,
          request.schema!,
          lazyMerge<object>(scope as object, {
            $target: state,
          }),
          demand
        )
      )
    }
    if (isStr(runner) && runner) {
      field.form.setFieldState(target, state => {
        shallowCompile(
          `{{function(){${runner}}}}`,
          lazyMerge<object>(scope as object, {
            $target: state,
          })
        )()
      })
    }
  } else {
    if (request.state) {
      field.setState(state => patchCompile(state, request.state, scope))
    }
    if (request.schema) {
      field.setState(state => patchSchemaCompile(state, request.schema!, scope, demand))
    }
    if (isStr(runner) && runner) {
      shallowCompile(`{{function(){${runner}}}}`, scope)()
    }
  }
}

function getBaseScope(field: Field, options: ISchemaTransformerOptions = {}) {
  function $reactive<T extends object>(target: T, deps?: unknown[]) {
    return autorun.memo(() => reactive(target), deps)
  }
  function $shallow<T extends object>(target: T, deps?: unknown[]) {
    return autorun.memo(() => shallow(target), deps)
  }
  function $shallowRef<T>(value: T, deps?: unknown[]) {
    return autorun.memo(() => shallowRef(value), deps)
  }
  function $props(props: Parameters<Field['setComponentProps']>[0]) {
    return field.setComponentProps(props)
  }
  // oxlint-disable-next-line typescript/unbound-method -- autorun.effect 是箭头函数，不依赖 this
  const $effect = autorun.effect
  // oxlint-disable-next-line typescript/unbound-method -- autorun.memo 是箭头函数，不依赖 this
  const $memo = autorun.memo
  const $self = field
  const $form = field.form
  const $values = field.form.values
  return lazyMerge<object>(
    {
      get $lookup() {
        return options?.scope?.$record ?? $values
      },
      get $records() {
        return field.records
      },
      get $record() {
        const record = field.record
        if (typeof record === 'object') {
          return lazyMerge(record, {
            get $lookup() {
              return options?.scope?.$record ?? $values
            },
            get $index() {
              return field.index
            },
          })
        }
        return record
      },
      get $index() {
        return field.index
      },
    },
    options.scope as object,
    {
      $form,
      $self,
      $reactive,
      $shallow,
      $shallowRef,
      $effect,
      $memo,
      $props,
      $values,
    }
  )
}

function getBaseReactions(schema: ISchema, options: ISchemaTransformerOptions) {
  return (field: Field) => {
    setSchemaFieldState(
      {
        field,
        request: { schema },
        scope: getBaseScope(field, options),
      },
      true
    )
  }
}

function getUserReactions(schema: ISchema, options: ISchemaTransformerOptions) {
  const reactions: SchemaReaction[] = toArr(schema['reactions'])
  return reactions.map(unCompiled => {
    return (field: Field) => {
      const baseScope = getBaseScope(field, options)
      const reaction = shallowCompile(unCompiled, baseScope) as
        | SchemaReaction<Field, object, object, object>
        | ((field: Field) => void)
        | undefined
      if (!reaction) return
      if (isFn(reaction)) {
        return (reaction as (field: Field, scope: object) => void)(field, baseScope)
      }
      type ReactionObject = Exclude<SchemaReaction<Field, object, object, object>, (...args: never[]) => unknown>
      const reactionConfig = reaction as ReactionObject
      const { when, fulfill, otherwise, target, effects } = reactionConfig
      function run() {
        const $deps = getDependencies(field, reactionConfig.dependencies)
        const $dependencies = $deps
        const scope = lazyMerge(baseScope, {
          $target: null,
          $deps,
          $dependencies,
        })
        const compiledWhen = shallowCompile(when, scope)
        const condition = when ? compiledWhen : true
        const request = condition ? fulfill : otherwise
        const runner = request?.run
        setSchemaFieldState({
          field,
          target,
          request,
          runner,
          scope,
        })
      }

      // 不能写回 reactionConfig：它可能是 schema 上共享的普通对象，
      // 写回会污染 schema.toJSON()，也会让同一 reaction 配置在复用时相互影响
      const reactions = target ? (effects?.length ? effects : DefaultFieldEffects) : reactionConfig.effects
      if (reactions) {
        // 等价于 formily 的 autorun.memo(..., [])：同一字段的 reaction 只注册一次监听。
        // 标记不能落在共享的 reactionConfig 上，否则同一 schema 被多个字段（如数组项）复用时只有第一个字段能注册
        autorun.memo(() => {
          untracked(() => {
            each(reactions, (type: string) => {
              if (FieldEffects[type]) {
                FieldEffects[type](field.address, run)
              }
            })
          })
        }, [])
      } else {
        run()
      }
    }
  })
}

export function transformFieldProps(
  schema: Schema,
  options: ISchemaTransformerOptions = {}
): IFieldFactoryProps<JSXComponent, JSXComponent> {
  return {
    name: schema.name as FormPathPattern,
    reactions: [getBaseReactions(schema, options)].concat(getUserReactions(schema, options)),
  }
}
