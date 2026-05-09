import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/useAuth'
import { isSupabaseConfigured } from '../lib/supabase'

const C = {
  bg: '#f5f6fa', card: '#ffffff', border: '#e8eaed', input: '#fafbfc',
  text: '#1a1d2e', text2: '#4b5563', muted: '#9ca3af', faint: '#d1d5db',
  primary: '#5c6ac4', primaryDark: '#4754a8',
  green: '#10b981', red: '#ef4444', amber: '#f59e0b', purple: '#8b5cf6',
}

export default function Login() {
  const { login, register } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState('login') // login | register | pending | success

  // Login form
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')

  // Register form
  const [regName, setRegName] = useState('')
  const [regEmail, setRegEmail] = useState('')
  const [regPhone, setRegPhone] = useState('')
  const [regRole, setRegRole] = useState('cashier')
  const [regPassword, setRegPassword] = useState('')
  const [regPassword2, setRegPassword2] = useState('')
  const [agreed, setAgreed] = useState(false)

  const [error, setError] = useState('')
  const [pendingMsg, setPendingMsg] = useState('')
  const [successMsg, setSuccessMsg] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleLogin(e) {
    e?.preventDefault()
    setError(''); setLoading(true)
    const res = await login(email, password)
    setLoading(false)
    if (res.ok) {
      navigate('/dashboard')
    } else if (res.error === 'pending') {
      setPendingMsg(res.message)
      setMode('pending')
    } else if (res.error === 'blocked') {
      setError(res.message)
    } else {
      setError(res.error || 'Ошибка входа')
    }
  }

  async function handleRegister(e) {
    e?.preventDefault()
    setError('')
    if (!regName || !regEmail || !regPassword) { setError('Заполните все обязательные поля'); return }
    if (regPassword.length < 6) { setError('Пароль должен быть минимум 6 символов'); return }
    if (regPassword !== regPassword2) { setError('Пароли не совпадают'); return }
    if (!agreed) { setError('Согласитесь с условиями'); return }

    setLoading(true)
    const res = await register({
      email: regEmail, password: regPassword,
      name: regName, phone: regPhone, role: regRole,
    })
    setLoading(false)

    if (res.ok) {
      setSuccessMsg(res.message)
      setMode('success')
    } else {
      setError(res.error)
    }
  }

  function quickLogin(role) {
    setEmail(`${role}@pitstop.kg`)
    setPassword('123456')
  }

  return (
    <div style={{ minHeight: '100vh', background: C.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
      <div style={{ width: '100%', maxWidth: '420px', background: C.card, borderRadius: '16px', boxShadow: '0 8px 24px rgba(0,0,0,.08)', overflow: 'hidden' }}>
        {/* Header */}
        <div style={{ padding: '32px 32px 0', textAlign: 'center' }}>
          <img src="/logo.png" alt="PIT STOP" style={{ height: '54px', marginBottom: '14px' }}
            onError={(e) => { e.target.style.display = 'none' }} />
          <div style={{ fontSize: '20px', fontWeight: 800, color: C.text, letterSpacing: '-.5px', marginBottom: '4px' }}>PIT STOP</div>
          <div style={{ fontSize: '12px', color: C.muted, marginBottom: '24px' }}>Управленческий учёт АЗС</div>
        </div>

        <div style={{ padding: '0 32px 32px' }}>

          {/* ─── PENDING ─── */}
          {mode === 'pending' && (
            <>
              <div style={{ background: C.amber + '15', border: `1px solid ${C.amber}40`, borderRadius: '10px', padding: '20px', marginBottom: '16px', textAlign: 'center' }}>
                <div style={{ fontSize: '40px', marginBottom: '10px' }}>⏳</div>
                <div style={{ fontSize: '15px', fontWeight: 700, color: C.amber, marginBottom: '8px' }}>Ожидает одобрения</div>
                <div style={{ fontSize: '13px', color: C.text2, lineHeight: 1.5 }}>{pendingMsg}</div>
              </div>
              <button onClick={() => { setMode('login'); setEmail(''); setPassword('') }} style={{
                width: '100%', background: C.primary, border: 'none', borderRadius: '8px',
                padding: '12px', color: '#fff', fontSize: '14px', fontWeight: 600, cursor: 'pointer',
              }}>← Вернуться</button>
            </>
          )}

          {/* ─── SUCCESS REGISTER ─── */}
          {mode === 'success' && (
            <>
              <div style={{ background: C.green + '15', border: `1px solid ${C.green}40`, borderRadius: '10px', padding: '20px', marginBottom: '16px', textAlign: 'center' }}>
                <div style={{ fontSize: '40px', marginBottom: '10px' }}>✅</div>
                <div style={{ fontSize: '15px', fontWeight: 700, color: C.green, marginBottom: '8px' }}>Заявка отправлена</div>
                <div style={{ fontSize: '13px', color: C.text2, lineHeight: 1.5 }}>{successMsg}</div>
              </div>
              <button onClick={() => { setMode('login'); setEmail(regEmail) }} style={{
                width: '100%', background: C.primary, border: 'none', borderRadius: '8px',
                padding: '12px', color: '#fff', fontSize: '14px', fontWeight: 600, cursor: 'pointer',
              }}>← Перейти ко входу</button>
            </>
          )}

          {/* ─── LOGIN ─── */}
          {mode === 'login' && (
            <form onSubmit={handleLogin}>
              <div style={{ fontSize: '17px', fontWeight: 700, color: C.text, marginBottom: '18px' }}>Вход в систему</div>

              {!isSupabaseConfigured && (
                <div style={{ background: C.amber + '15', border: `1px solid ${C.amber}40`, borderRadius: '7px', padding: '10px 12px', fontSize: '12px', color: C.text2, marginBottom: '14px', lineHeight: 1.45 }}>
                  Supabase не настроен. Добавьте <b>VITE_SUPABASE_URL</b> и <b>VITE_SUPABASE_ANON_KEY</b> в .env.local.
                </div>
              )}

              {error && (
                <div style={{ background: C.red + '12', border: `1px solid ${C.red}30`, borderRadius: '7px', padding: '10px 12px', fontSize: '12px', color: C.red, marginBottom: '14px' }}>
                  ⚠️ {error}
                </div>
              )}

              <Field label="Email">
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="email@pitstop.kg" autoFocus
                  style={inp} />
              </Field>

              <Field label="Пароль">
                <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••" style={inp} />
              </Field>

              <button type="submit" disabled={loading} style={{
                width: '100%', background: loading ? C.muted : C.primary, border: 'none', borderRadius: '8px',
                padding: '13px', color: '#fff', fontSize: '14px', fontWeight: 600, cursor: loading ? 'wait' : 'pointer', marginTop: '6px',
              }}>{loading ? 'Вход...' : 'Войти'}</button>

              <div style={{ textAlign: 'center', marginTop: '16px', fontSize: '12px', color: C.muted }}>
                Нет аккаунта?{' '}
                <button type="button" onClick={() => { setMode('register'); setError('') }} style={{ background: 'none', border: 'none', color: C.primary, fontWeight: 600, cursor: 'pointer', padding: 0, fontSize: '12px' }}>
                  Зарегистрироваться →
                </button>
              </div>

              <div style={{ borderTop: `1px solid ${C.border}`, margin: '20px -32px 0', padding: '20px 32px 0' }}>
                <div style={{ fontSize: '11px', color: C.muted, textTransform: 'uppercase', letterSpacing: '.3px', marginBottom: '10px', fontWeight: 600 }}>Демо-вход</div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '6px' }}>
                  <DemoBtn role="owner" label="👑 Владелец" onClick={() => quickLogin('owner')} />
                  <DemoBtn role="admin" label="⚙ Админ" onClick={() => quickLogin('admin')} />
                  <DemoBtn role="cashier" label="💳 Кассир" onClick={() => quickLogin('cashier')} />
                </div>
                <div style={{ fontSize: '10px', color: C.muted, textAlign: 'center', marginTop: '8px' }}>Пароль для всех: 123456</div>
              </div>
            </form>
          )}

          {/* ─── REGISTER ─── */}
          {mode === 'register' && (
            <form onSubmit={handleRegister}>
              <div style={{ fontSize: '17px', fontWeight: 700, color: C.text, marginBottom: '6px' }}>Регистрация</div>
              <div style={{ fontSize: '12px', color: C.muted, marginBottom: '18px' }}>Заявка будет отправлена владельцу на одобрение</div>

              {error && (
                <div style={{ background: C.red + '12', border: `1px solid ${C.red}30`, borderRadius: '7px', padding: '10px 12px', fontSize: '12px', color: C.red, marginBottom: '14px' }}>
                  ⚠️ {error}
                </div>
              )}

              <Field label="Имя и фамилия *">
                <input value={regName} onChange={e => setRegName(e.target.value)} placeholder="Иванов И.И." style={inp} />
              </Field>

              <Field label="Email *">
                <input type="email" value={regEmail} onChange={e => setRegEmail(e.target.value)} placeholder="email@pitstop.kg" style={inp} />
              </Field>

              <Field label="Телефон">
                <input type="tel" value={regPhone} onChange={e => setRegPhone(e.target.value)} placeholder="+996 ..." style={inp} />
              </Field>

              <Field label="Должность *">
                <select value={regRole} onChange={e => setRegRole(e.target.value)}
                  style={{ ...inp, appearance: 'none', cursor: 'pointer',
                    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%239ca3af' stroke-width='1.5' fill='none'/%3E%3C/svg%3E")`,
                    backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center', paddingRight: '32px' }}>
                  <option value="cashier">💳 Кассир</option>
                  <option value="admin">⚙ Администратор</option>
                </select>
              </Field>

              <Field label="Пароль *">
                <input type="password" value={regPassword} onChange={e => setRegPassword(e.target.value)} placeholder="Мин. 6 символов" style={inp} />
              </Field>

              <Field label="Повторите пароль *">
                <input type="password" value={regPassword2} onChange={e => setRegPassword2(e.target.value)} placeholder="••••••" style={inp} />
              </Field>

              <label style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', marginBottom: '14px', cursor: 'pointer', fontSize: '12px', color: C.text2 }}>
                <input type="checkbox" checked={agreed} onChange={e => setAgreed(e.target.checked)} style={{ marginTop: '2px', accentColor: C.primary }} />
                <span>Я согласен с условиями использования и обработкой персональных данных</span>
              </label>

              <button type="submit" disabled={loading} style={{
                width: '100%', background: loading ? C.muted : C.primary, border: 'none', borderRadius: '8px',
                padding: '13px', color: '#fff', fontSize: '14px', fontWeight: 600, cursor: loading ? 'wait' : 'pointer',
              }}>{loading ? 'Отправка...' : 'Отправить заявку'}</button>

              <div style={{ textAlign: 'center', marginTop: '14px' }}>
                <button type="button" onClick={() => { setMode('login'); setError('') }} style={{ background: 'none', border: 'none', color: C.muted, cursor: 'pointer', padding: 0, fontSize: '12px' }}>
                  ← Уже есть аккаунт? Войти
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}

const inp = {
  width: '100%',
  background: C.input,
  border: `1px solid ${C.border}`,
  borderRadius: '7px',
  padding: '10px 12px',
  fontSize: '13px',
  color: C.text,
  outline: 'none',
  fontFamily: 'inherit',
  boxSizing: 'border-box',
}

function Field({ label, children }) {
  return (
    <div style={{ marginBottom: '12px' }}>
      <label style={{ display: 'block', fontSize: '11px', color: C.text2, fontWeight: 500, marginBottom: '5px', letterSpacing: '.2px' }}>{label}</label>
      {children}
    </div>
  )
}

function DemoBtn({ label, onClick }) {
  return (
    <button type="button" onClick={onClick} style={{
      background: '#fff', border: `1px solid ${C.border}`, borderRadius: '7px',
      padding: '8px 6px', fontSize: '11px', color: C.text2,
      cursor: 'pointer', transition: 'all .12s',
    }}
    onMouseEnter={e => { e.target.style.background = C.input; e.target.style.borderColor = C.primary }}
    onMouseLeave={e => { e.target.style.background = '#fff'; e.target.style.borderColor = C.border }}
    >{label}</button>
  )
}
