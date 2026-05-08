import { createContext, useContext, useState, useEffect } from 'react'

const AuthContext = createContext({})

export const useAuth = () => useContext(AuthContext)

// Демо пользователи (потом подключим Supabase Auth)
const USERS = [
  { id: 1, email: 'owner@pitstop.kg',   password: '123456', role: 'owner',   name: 'Владелец' },
  { id: 2, email: 'admin@pitstop.kg',   password: '123456', role: 'admin',   name: 'Администратор' },
  { id: 3, email: 'cashier@pitstop.kg', password: '123456', role: 'cashier', name: 'Кассир' },
  { id: 4, email: 'cashier2@pitstop.kg',password: '123456', role: 'cashier', name: 'Мамасалиева А.' },
]

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const saved = localStorage.getItem('pitstop_user')
    if (saved) setUser(JSON.parse(saved))
    setLoading(false)
  }, [])

  const login = (email, password) => {
    const found = USERS.find(u => u.email === email && u.password === password)
    if (found) {
      setUser(found)
      localStorage.setItem('pitstop_user', JSON.stringify(found))
      return { success: true, user: found }
    }
    return { success: false, error: 'Неверный email или пароль' }
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem('pitstop_user')
  }

  return (
    <AuthContext.Provider value={{ user, login, logout, loading }}>
      {children}
    </AuthContext.Provider>
  )
}