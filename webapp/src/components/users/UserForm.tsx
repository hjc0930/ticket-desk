import { useForm } from '@tanstack/react-form'
import type { Role, User } from '../../services/client.ts'
import { FieldError, firstFieldError } from '../common/FieldError.tsx'

const roleText: Record<Role, string> = { admin: '管理员', agent: '处理人员', user: '普通用户' }

export const UserForm = ({
  initial,
  onCancel,
  onSave,
  pending,
}: {
  initial?: User
  onCancel: () => void
  onSave: (value: Record<string, unknown>) => void
  pending: boolean
}) => {
  const form = useForm({
    defaultValues: {
      username: initial?.username ?? '',
      password: '',
      display: initial?.displayName ?? '',
      role: (initial?.role ?? 'user') as Role,
      status: (initial?.status ?? 'active') as User['status'],
    },
    onSubmit: ({ value }) => {
      onSave(
        initial
          ? { displayName: value.display || null, role: value.role, status: value.status }
          : {
              username: value.username,
              password: value.password,
              ...(value.display ? { displayName: value.display } : {}),
              role: value.role,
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
      {!initial && (
        <form.Field
          name="username"
          validators={{
            onSubmit: ({ value }) =>
              !initial && !/^[a-z0-9_-]{3,32}$/.test(value)
                ? '用户名须为 3–32 位小写字母、数字、下划线或连字符。'
                : undefined,
          }}
        >
          {(field) => (
            <label>
              用户名
              <input
                autoComplete="off"
                maxLength={32}
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
                required
              />
              <FieldError>{firstFieldError(field.state.meta.errors)}</FieldError>
            </label>
          )}
        </form.Field>
      )}
      {!initial && (
        <form.Field
          name="password"
          validators={{
            onSubmit: ({ value }) =>
              !initial && !(value.length >= 8 && value.length <= 128)
                ? '密码长度须为 8–128 位。'
                : undefined,
          }}
        >
          {(field) => (
            <label>
              初始密码
              <input
                type="password"
                autoComplete="new-password"
                maxLength={128}
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
                required
              />
              <FieldError>{firstFieldError(field.state.meta.errors)}</FieldError>
            </label>
          )}
        </form.Field>
      )}
      <form.Field name="display">
        {(field) => (
          <label>
            显示名称
            <input
              maxLength={100}
              value={field.state.value}
              onChange={(event) => field.handleChange(event.target.value)}
              placeholder="可选"
            />
          </label>
        )}
      </form.Field>
      <div className="form-row">
        <form.Field name="role">
          {(field) => (
            <label>
              角色
              <select
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value as Role)}
              >
                {Object.entries(roleText).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
          )}
        </form.Field>
        {initial && (
          <form.Field name="status">
            {(field) => (
              <label>
                账户状态
                <select
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value as User['status'])}
                >
                  <option value="active">启用</option>
                  <option value="disabled">停用</option>
                </select>
              </label>
            )}
          </form.Field>
        )}
      </div>
      <div className="form-actions">
        <button className="button button-secondary" onClick={onCancel} type="button">
          取消
        </button>
        <button className="button button-primary" disabled={pending} type="submit">
          {pending ? '保存中…' : initial ? '保存修改' : '创建用户'}
        </button>
      </div>
    </form>
  )
}
