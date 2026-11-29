import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createMemoryHistory } from '@tanstack/react-router'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import { createAppRouter } from './App.tsx'

vi.mock('./hooks/useAuth.tsx', () => ({
  useAuth: () => ({
    session: { user: { id: 'test-user', username: 'test-user', role: 'user' } },
  }),
}))

const testSession = {
  accessToken: 'test-access-token',
  refreshToken: 'test-refresh-token',
  expiresIn: 900,
  user: {
    id: 'test-user',
    username: 'test-user',
    displayName: null,
    role: 'user' as const,
    status: 'active' as const,
  },
}

const renderRoute = async (path: string) => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const router = createAppRouter({
    context: { session: testSession },
    history: createMemoryHistory({ initialEntries: [path] }),
  })
  try {
    await router.load()
    return renderToStaticMarkup(
      <QueryClientProvider client={client}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    )
  } finally {
    client.clear()
  }
}

describe('ticket page hierarchy', () => {
  it('keeps the ticket list and creation entry on the parent page', async () => {
    const html = await renderRoute('/tickets')

    expect(html).toContain('<h1>工单</h1>')
    expect(html).toContain('筛选工单')
    expect(html).toContain('href="/tickets/new"')
    expect(html).not.toContain('aria-label="面包屑"')
    expect(html).not.toContain('<h1>新建工单</h1>')
  })

  it('renders the creation child page with parent navigation and no list', async () => {
    const html = await renderRoute('/tickets/new')

    expect(html).toContain('<h1>新建工单</h1>')
    expect(html).toMatch(
      /<nav aria-label="面包屑"[^>]*>.*href="\/tickets".*工单.*aria-current="page">新建工单<\/span><\/nav>/,
    )
    expect(html).toMatch(
      /<a class="button button-secondary[^"]*" href="\/tickets"[^>]*>← 返回工单<\/a>/,
    )
    expect(html).toMatch(/<a class="nav-link active" href="\/tickets"[^>]*aria-current="page"/)
    expect(html).not.toContain('筛选工单')
    expect(html).not.toContain('<h1>工单</h1>')
  })
})
