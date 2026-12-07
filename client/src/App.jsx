import { Route, Routes } from 'react-router'
import RequireAuth from './components/RequireAuth'
import Shell from './components/Shell'
import { DataProvider } from './lib/data'
import { NotifyProvider } from './lib/notify'
import { SessionProvider } from './lib/session'
import Auth from './views/Auth'
import BlogDetail from './views/BlogDetail'
import BlogsIndex from './views/BlogsIndex'
import Landing from './views/Landing'
import NotFound from './views/NotFound'
import UserDetail from './views/UserDetail'
import Users from './views/Users'

export default function App() {
  return (
    <NotifyProvider>
      <SessionProvider>
        <DataProvider>
          <Routes>
            <Route element={<Shell />}>
              <Route index element={<Landing />} />
              <Route path="login" element={<Auth />} />
              <Route element={<RequireAuth />}>
                <Route path="blogs" element={<BlogsIndex />} />
                <Route path="blogs/:id" element={<BlogDetail />} />
                <Route path="users" element={<Users />} />
                <Route path="users/:id" element={<UserDetail />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </DataProvider>
      </SessionProvider>
    </NotifyProvider>
  )
}
