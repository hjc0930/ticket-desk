import { useForm } from '@tanstack/react-form'
import type { Category } from '../../services/client.ts'
import { FieldError, firstFieldError } from '../common/FieldError.tsx'

export const CategoryForm = ({
  initial,
  pending,
  onCancel,
  onSave,
}: {
  initial?: Category
  pending: boolean
  onCancel: () => void
  onSave: (body: Record<string, unknown>) => void
}) => {
  const form = useForm({
    defaultValues: {
      name: initial?.name ?? '',
      description: initial?.description ?? '',
      enabled: initial?.enabled ?? true,
    },
    onSubmit: ({ value }) => {
      onSave(
        initial
          ? {
              name: value.name.trim(),
              description: value.description.trim() || null,
              enabled: value.enabled,
            }
          : {
              name: value.name.trim(),
              ...(value.description.trim() ? { description: value.description.trim() } : {}),
            },
      )
    },
  })
  return (
    <form
      className="panel form-panel form-stack"
      onSubmit={(event) => {
        event.preventDefault()
        void form.handleSubmit()
      }}
    >
      <form.Field
        name="name"
        validators={{
          onSubmit: ({ value }) =>
            !value.trim() || value.trim().length > 64
              ? '名称为必填项，最多 64 个字符。'
              : undefined,
        }}
      >
        {(field) => (
          <label>
            分类名称 <span className="required">*</span>
            <input
              value={field.state.value}
              maxLength={64}
              onChange={(event) => field.handleChange(event.target.value)}
              onBlur={field.handleBlur}
              required
            />
            <FieldError>{firstFieldError(field.state.meta.errors)}</FieldError>
          </label>
        )}
      </form.Field>
      <form.Field
        name="description"
        validators={{
          onSubmit: ({ value }) => (value.length > 255 ? '描述最多 255 个字符。' : undefined),
        }}
      >
        {(field) => (
          <label>
            描述
            <textarea
              rows={3}
              value={field.state.value ?? ''}
              maxLength={255}
              onChange={(event) => field.handleChange(event.target.value)}
              onBlur={field.handleBlur}
            />
            <FieldError>{firstFieldError(field.state.meta.errors)}</FieldError>
          </label>
        )}
      </form.Field>
      {initial && (
        <form.Field name="enabled">
          {(field) => (
            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={field.state.value}
                onChange={(event) => field.handleChange(event.target.checked)}
              />
              启用分类
            </label>
          )}
        </form.Field>
      )}
      <div className="form-actions">
        <button className="button button-secondary" onClick={onCancel} type="button">
          取消
        </button>
        <button className="button button-primary" disabled={pending} type="submit">
          {pending ? '保存中…' : initial ? '保存修改' : '创建分类'}
        </button>
      </div>
    </form>
  )
}
