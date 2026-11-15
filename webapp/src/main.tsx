import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from '@tanstack/react-router'
import React from 'react'
import ReactDOM from 'react-dom/client'

import { GlobalStyles } from './components/common/GlobalStyles.tsx'
import { UiStyles } from './components/common/UiStyles.tsx'
import { appRouter } from './App.tsx'
import { AuthProvider, useAuth } from './hooks/useAuth.tsx'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 30_000,
    },
  },
})

// Guards read the session from router context, so re-run them whenever it changes.
const handleSessionChange = () => void appRouter.invalidate()

const RoutedApp = () => {
  const { session } = useAuth()
  return <RouterProvider router={appRouter} context={{ session }} />
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <AuthProvider onSessionChange={handleSessionChange}>
        <RoutedApp />
        <GlobalStyles />
        <UiStyles />
      </AuthProvider>
    </QueryClientProvider>
  </React.StrictMode>,
)
