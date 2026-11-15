import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate } from '@tanstack/react-router'
import { useForm } from '@tanstack/react-form'
import { useState } from 'react'
import {
  api,
  displayName,
  type Category,
  type Priority,
  type Ticket,
  type User,
} from '../../services/client.ts'
import { useAuth } from '../../hooks/useAuth.tsx'
import { FieldError, firstFieldError, PageHeader } from '../../components/index.tsx'

const priorityOptions: Array<[Priority, string]> = [
  ['low', '低'],
  ['medium', '中'],
  ['high', '高'],
  ['urgent', '紧急'],
]

const getCategoryNames = async () => {
  const response = await api.get<Category[]>(
    '/api/ticket-categories?page=1&pageSize=100&enabled=true',
  )
  return response.data ?? []
}

const getUsers = async () => {
  const response = await api.get<User[]>('/api/users?page=1&pageSize=100&status=active')
  return response.data ?? []
}

export const NewTicketPage = () => {
  const { session } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const categories = useQuery({ queryKey: ['categories', 'enabled'], queryFn: getCategoryNames })
  const users = useQuery({
    queryKey: ['users', 'requester-options'],
    queryFn: getUsers,
    enabled: session?.user.role === 'admin',
  })
  const queryClient = useQueryClient()
  const mutation = useMutation({
    mutationFn: (value: {
      title: string
      description: string
      categoryId: string
      priority: Priority
      requesterId: string
    }) =>
      api.post<Ticket>('/api/tickets', {
        title: value.title.trim(),
        description: value.description,
        categoryId: value.categoryId,
        priority: value.priority,
        ...(value.requesterId ? { requesterId: value.requesterId } : {}),
      }),
    onSuccess: async (response) => {
      await queryClient.invalidateQueries({ queryKey: ['tickets'] })
      if (response.data)
        navigate({ to: '/tickets/$id', params: { id: response.data.id }, replace: true })
    },
    onError: (reason) => setError(reason instanceof Error ? reason.message : '提交失败。'),
  })
  const form = useForm({
    defaultValues: {
      title: '',
      description: '',
      categoryId: '',
      priority: 'medium' as Priority,
      requesterId: '',
    },
    onSubmit: ({ value }) => {
      setError('')
      mutation.mutate(value)
    },
  })

  return (
    <div className="page-container narrow-container">
      <nav aria-label="面包屑" style={{ marginBottom: 20, fontSize: 13 }}>
        <Link className="text-button" to="/tickets">
          工单
        </Link>
        <span aria-hidden="true" className="muted" style={{ margin: '0 10px' }}>
          &gt;
        </span>
        <span aria-current="page">新建工单</span>
      </nav>
      <PageHeader
        eyebrow="工单管理"
        title="新建工单"
        description="描述问题并选择合适的分类，方便团队及时跟进。"
        action={
          <Link className="button button-secondary" to="/tickets">
            ← 返回工单
          </Link>
        }
      />
      <form
        className="panel form-panel form-stack"
        onSubmit={(event) => {
          event.preventDefault()
          void form.handleSubmit()
        }}
      >
        <form.Field
          name="title"
          validators={{
            onSubmit: ({ value }) =>
              !value.trim() || value.length > 200 ? '标题为必填项，最多 200 个字符。' : undefined,
          }}
        >
          {(field) => (
            <label>
              工单标题 <span className="required">*</span>
              <input
                maxLength={200}
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
                placeholder="简要描述遇到的问题"
                required
              />
              <FieldError>{firstFieldError(field.state.meta.errors)}</FieldError>
            </label>
          )}
        </form.Field>
        <form.Field
          name="description"
          validators={{
            onSubmit: ({ value }) =>
              !value.trim() || value.length > 5000 ? '描述为必填项，最多 5000 个字符。' : undefined,
          }}
        >
          {(field) => (
            <label>
              问题描述 <span className="required">*</span>
              <textarea
                maxLength={5000}
                rows={7}
                value={field.state.value}
                onChange={(event) => field.handleChange(event.target.value)}
                onBlur={field.handleBlur}
                placeholder="提供问题现象、发生时间和已尝试的解决方法…"
                required
              />
              <small className="field-hint">{field.state.value.length} / 5000</small>
              <FieldError>{firstFieldError(field.state.meta.errors)}</FieldError>
            </label>
          )}
        </form.Field>
        <div className="form-row">
          <form.Field
            name="categoryId"
            validators={{
              onSubmit: ({ value }) => (value ? undefined : '请选择工单分类。'),
            }}
          >
            {(field) => (
              <label>
                工单分类 <span className="required">*</span>
                <select
                  required
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  onBlur={field.handleBlur}
                >
                  <option value="">请选择分类</option>
                  {(categories.data ?? []).map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
                <FieldError>
                  {categories.isError
                    ? '分类加载失败，请刷新后重试。'
                    : firstFieldError(field.state.meta.errors)}
                </FieldError>
              </label>
            )}
          </form.Field>
          <form.Field name="priority">
            {(field) => (
              <label>
                优先级
                <select
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value as Priority)}
                >
                  {priorityOptions.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </form.Field>
        </div>
        {session?.user.role === 'admin' && (
          <form.Field name="requesterId">
            {(field) => (
              <label>
                提交人 <span className="muted">（可选，默认本人）</span>
                <select
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                >
                  <option value="">本人：{displayName(session?.user)}</option>
                  {(users.data ?? [])
                    .filter((user) => user.role === 'user')
                    .map((user) => (
                      <option key={user.id} value={user.id}>
                        {displayName(user)} · {user.username}
                      </option>
                    ))}
                </select>
              </label>
            )}
          </form.Field>
        )}
        {session?.user.role === 'agent' && (
          <form.Field name="requesterId">
            {(field) => (
              <label>
                代客户提交 <span className="muted">（可选，填写客户用户 ID；默认本人）</span>
                <input
                  value={field.state.value}
                  onChange={(event) => field.handleChange(event.target.value)}
                  placeholder="客户 UUID"
                />
              </label>
            )}
          </form.Field>
        )}
        {error && (
          <div className="inline-alert" role="alert">
            {error}
          </div>
        )}
        <div className="form-actions">
          <Link className="button button-secondary" to="/tickets">
            取消
          </Link>
          <button
            className="button button-primary"
            disabled={mutation.isPending || categories.isPending}
            type="submit"
          >
            {mutation.isPending ? '正在创建…' : '创建工单'}
          </button>
        </div>
      </form>
    </div>
  )
}
