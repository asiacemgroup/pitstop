import { createContext, useContext, useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)

  // При загрузке восстанавливаем сохранённого юзера
  useEffect(() => {
    try {
      const saved = localStorage.getItem('pitstop_user')
      if (saved) {
        const u = JSON.parse(saved)
        setUser(u)
        // В фоне проверяем что юзер ещё активен (без блокировки UI)
        verifyUser(u.id).then(verified => {
          if (!verified) {
            localStorage.removeItem('pitstop_user')
            setUser(null)
          } else {
            setUser(verified)
          }
        }).catch(() => {/* не критично */})
      }
    } catch (e) {
      console.error('AuthContext init error:', e)
      localStorage.removeItem('pitstop_user')
    }
  }, [])

  async function verifyUser(id) {
    try {
      const { data } = await supabase.from('pitstop_users')
        .select('*').eq('id', id).maybeSingle()
      if (data && data.status === 'active' && data.active) return data
      return null
    } catch (e) {
      return null
    }
  }

  async function login(email, password) {
    try {
      const { data, error } = await supabase.from('pitstop_users')
        .select('*')
        .eq('email', email.toLowerCase().trim())
        .maybeSingle()

      if (error) return { ok: false, error: 'Ошибка подключения к серверу' }
      if (!data)  return { ok: false, error: 'Пользователь не найден' }
      if (data.password !== password) return { ok: false, error: 'Неверный пароль' }
      if (!data.active) return { ok: false, error: 'Аккаунт заблокирован' }

      if (data.status === 'pending') {
        return {
          ok: false, error: 'pending',
          message: 'Ваш аккаунт ожидает одобрения владельцем. Попробуйте войти позже.',
        }
      }
      if (data.status === 'blocked') {
        return {
          ok: false, error: 'blocked',
          message: data.rejected_reason || 'Ваш аккаунт заблокирован владельцем.',
        }
      }
      if (data.status !== 'active') {
        return { ok: false, error: 'Аккаунт неактивен' }
      }

      // Обновляем last_login (не критично если упадёт)
      supabase.from('pitstop_users')
        .update({ last_login: new Date().toISOString() })
        .eq('id', data.id)
        .then(() => {})

      setUser(data)
      localStorage.setItem('pitstop_user', JSON.stringify(data))
      return { ok: true, user: data }
    } catch (e) {
      return { ok: false, error: 'Ошибка: ' + e.message }
    }
  }

  async function register({ email, password, name, phone, role }) {
    try {
      const cleanEmail = email.toLowerCase().trim()
      const { data: existing } = await supabase.from('pitstop_users')
        .select('id').eq('email', cleanEmail).maybeSingle()
      if (existing) return { ok: false, error: 'Этот email уже зарегистрирован' }

      const { data, error } = await supabase.from('pitstop_users')
        .insert({
          email: cleanEmail, password, name,
          phone: phone || null,
          role: role || 'cashier',
          status: 'pending',
        })
        .select().single()

      if (error) return { ok: false, error: error.message }

      return {
        ok: true, user: data,
        message: 'Заявка отправлена! Владелец рассмотрит её в ближайшее время.',
      }
    } catch (e) {
      return { ok: false, error: 'Ошибка: ' + e.message }
    }
  }

  function logout() {
    setUser(null)
    localStorage.removeItem('pitstop_user')
  }

  return (
    <AuthContext.Provider value={{ user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}