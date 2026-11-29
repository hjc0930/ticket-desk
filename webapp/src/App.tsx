import {
  createRootRouteWithContext,
  createRoute,
  createRouter,
  Outlet,
  redirect,
  type RouterHistory,
} from '@tanstack/react-router'
import type { ReactNode } from 'react'
import type { TokenSession } from './services/client.ts'
import { AppShell, NotFound } from './components/index.tsx'
import { LoginPage } from './views/LoginView.tsx'
import { TicketsPage } from './views/tickets/TicketsView.tsx'
import { NewTicketPage } from './views/tickets/NewTicketView.tsx'
import { TicketDetailPage } from './views/tickets/TicketDetailView.tsx'
import { UsersPage } from './views/users/UsersView.tsx'
import { CategoriesPage } from './views/categories/CategoriesView.tsx'

type RouterContext = { session: TokenSession | null }

type LoginSearch = { from?: string }
type TicketsSearch = {
  page?: number
  pageSize?: number
  status?: string
  priority?: string
  categoryId?: string
  requesterId?: string
  handlerId?: string
  keyword?: string
  createdFrom?: string
  createdTo?: string
}
type UsersSearch = { page?: number; role?: string; status?: string; keyword?: string }
type CategoriesSearch = { page?: number; enabled?: string; keyword?: string }

const readText = (search: Record<string, unknown>, key: string) => {
  const value = search[key]
  return typeof value === 'string' && value ? value : undefined
}

const readPage = (search: Record<string, unknown>) => {
  const parsed = Number(search.page)
  return Number.isInteger(parsed) && parsed >= 2 ? parsed : undefined
}

const readPageSize = (search: Record<string, unknown>) => {
  const parsed = Number(search.pageSize)
  return Number.isInteger(parsed) && parsed >= 1 && parsed <= 100 && parsed !== 20
    ? parsed
    : undefined
}

const loginSearch = (search: Record<string, unknown>): LoginSearch => {
  const from = search.from
  return typeof from === 'string' && from.startsWith('/') && from !== '/login' ? { from } : {}
}

const ticketsSearch = (search: Record<string, unknown>): TicketsSearch => ({
  page: readPage(search),
  pageSize: readPageSize(search),
  status: readText(search, 'status'),
  priority: readText(search, 'priority'),
  categoryId: readText(search, 'categoryId'),
  requesterId: readText(search, 'requesterId'),
  handlerId: readText(search, 'handlerId'),
  keyword: readText(search, 'keyword'),
  createdFrom: readText(search, 'createdFrom'),
  createdTo: readText(search, 'createdTo'),
})

const usersSearch = (search: Record<string, unknown>): UsersSearch => ({
  page: readPage(search),
  role: readText(search, 'role'),
  status: readText(search, 'status'),
  keyword: readText(search, 'keyword'),
})

const categoriesSearch = (search: Record<string, unknown>): CategoriesSearch => ({
  page: readPage(search),
  enabled: readText(search, 'enabled'),
  keyword: readText(search, 'keyword'),
})

const requireSession = ({
  context,
  location,
}: {
  context: RouterContext
  location: { href: string }
}) => {
  if (!context.session)
    throw redirect({ to: '/login', search: { from: location.href }, replace: true })
}

const withShell = (page: ReactNode) => () => <AppShell>{page}</AppShell>

const rootRoute = createRootRouteWithContext<RouterContext>()({
  notFoundComponent: NotFound,
})

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  validateSearch: loginSearch,
  beforeLoad: ({ context }) => {
    if (context.session) throw redirect({ to: '/tickets', replace: true })
  },
  component: LoginPage,
})

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: (ctx) => {
    requireSession(ctx)
    throw redirect({ to: '/tickets', replace: true })
  },
})

const ticketsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/tickets',
  validateSearch: ticketsSearch,
  beforeLoad: requireSession,
  component: () => (
    <AppShell>
      <Outlet />
    </AppShell>
  ),
})

const ticketsIndexRoute = createRoute({
  getParentRoute: () => ticketsRoute,
  path: '/',
  component: TicketsPage,
})

const newTicketRoute = createRoute({
  getParentRoute: () => ticketsRoute,
  path: 'new',
  component: NewTicketPage,
})

const ticketDetailRoute = createRoute({
  getParentRoute: () => ticketsRoute,
  path: '$id',
  component: TicketDetailPage,
})

const categoriesRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/categories',
  validateSearch: categoriesSearch,
  beforeLoad: requireSession,
  component: withShell(<CategoriesPage />),
})

const usersRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/users',
  validateSearch: usersSearch,
  beforeLoad: ({ context, location }) => {
    requireSession({ context, location })
    if (context.session?.user.role !== 'admin') throw redirect({ to: '/tickets', replace: true })
  },
  component: withShell(<UsersPage />),
})

const routeTree = rootRoute.addChildren([
  loginRoute,
  indexRoute,
  ticketsRoute.addChildren([ticketsIndexRoute, newTicketRoute, ticketDetailRoute]),
  categoriesRoute,
  usersRoute,
])

export const createAppRouter = (
  options: { context?: RouterContext; history?: RouterHistory } = {},
) =>
  createRouter({
    routeTree,
    context: options.context ?? { session: null },
    ...(options.history ? { history: options.history } : {}),
  })

export const appRouter = createAppRouter()

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof appRouter
  }
}
