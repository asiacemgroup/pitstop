import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function Login() {
  const [screen, setScreen] = useState('login')
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const [lEmail, setLEmail] = useState('')
  const [lPass,  setLPass]  = useState('')

  const [rName,    setRName]    = useState('')
  const [rEmail,   setREmail]   = useState('')
  const [rPhone,   setRPhone]   = useState('')
  const [rPass,    setRPass]    = useState('')
  const [rPass2,   setRPass2]   = useState('')
  const [rCompany, setRCompany] = useState('')
  const [rRole,    setRRole]    = useState('owner')

  const [fEmail, setFEmail] = useState('')
  const [fSent,  setFSent]  = useState(false)

  const { login } = useAuth()
  const navigate  = useNavigate()

  const DEMO = {
    owner:   'owner@pitstop.kg',
    admin:   'admin@pitstop.kg',
    cashier: 'cashier@pitstop.kg',
  }

  function handleLogin(e) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setTimeout(() => {
      const r = login(lEmail, lPass)
      if (r.success) {
        navigate(r.user.role === 'cashier' ? '/cashier' : '/dashboard')
      } else {
        setError('Неверный email или пароль')
      }
      setLoading(false)
    }, 500)
  }

  function handleRegister(e) {
    e.preventDefault()
    setError('')
    if (!rName || !rEmail || !rPass) { setError('Заполните все обязательные поля'); return }
    if (rPass !== rPass2) { setError('Пароли не совпадают'); return }
    if (rPass.length < 6) { setError('Пароль минимум 6 символов'); return }
    setLoading(true)
    setTimeout(() => {
      setLoading(false)
      setSuccess('Аккаунт создан! Теперь войдите в систему.')
      setTimeout(() => { setScreen('login'); setSuccess(''); setError('') }, 2000)
    }, 800)
  }

  function handleForgot(e) {
    e.preventDefault()
    setFSent(true)
  }

  const S = {
    wrap: {
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      background: '#f7f8fa',
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Inter', 'Segoe UI', sans-serif",
      padding: '20px',
    },
    card: {
      background: '#ffffff',
      border: '1px solid #eaecf0',
      borderRadius: '16px',
      padding: '40px',
      width: '100%',
      maxWidth: '420px',
      boxShadow: '0 4px 24px rgba(0,0,0,.06)',
    },
    inp: {
      width: '100%',
      background: '#f9fafb',
      border: '1.5px solid #e5e7eb',
      borderRadius: '8px',
      padding: '10px 14px',
      fontSize: '13px',
      color: '#111827',
      outline: 'none',
      fontFamily: 'inherit',
      transition: 'border-color .15s',
    },
    lbl: {
      fontSize: '12px',
      color: '#374151',
      fontWeight: 500,
      display: 'block',
      marginBottom: '6px',
    },
    btn: {
      width: '100%',
      background: '#5c6ac4',
      border: 'none',
      borderRadius: '8px',
      padding: '12px',
      color: '#fff',
      fontSize: '14px',
      fontWeight: 600,
      cursor: 'pointer',
      letterSpacing: '0.2px',
    },
    btnOutline: {
      width: '100%',
      background: 'transparent',
      border: '1.5px solid #e5e7eb',
      borderRadius: '8px',
      padding: '11px',
      color: '#374151',
      fontSize: '13px',
      fontWeight: 500,
      cursor: 'pointer',
    },
    err: {
      background: '#fef2f2',
      border: '1px solid #fecaca',
      borderRadius: '7px',
      padding: '10px 12px',
      fontSize: '12px',
      color: '#dc2626',
      marginBottom: '14px',
    },
    ok: {
      background: '#f0fdf4',
      border: '1px solid #bbf7d0',
      borderRadius: '7px',
      padding: '10px 12px',
      fontSize: '12px',
      color: '#16a34a',
      marginBottom: '14px',
    },
  }

  function fi(val, set, type = 'text', ph = '') {
    return (
      <input
        type={type} value={val}
        onChange={e => set(e.target.value)}
        placeholder={ph}
        style={S.inp}
        onFocus={e => e.target.style.borderColor = '#5c6ac4'}
        onBlur={e => e.target.style.borderColor = '#e5e7eb'}
      />
    )
  }

  function f(label, req, children) {
    return (
      <div style={{ marginBottom: '14px' }}>
        <label style={S.lbl}>{label}{req && <span style={{ color: '#ef4444' }}> *</span>}</label>
        {children}
      </div>
    )
  }

  const Logo = () => (
  <div style={{ textAlign: 'center', marginBottom: '32px' }}>
    <img
      src="/logo.png"
      alt="PIT STOP"
      style={{ height: '150px', objectFit: 'contain', marginBottom: '8px' }}
    />
    <div style={{ fontSize: '11px', color: '#9ca3af', letterSpacing: '1px', textTransform: 'uppercase' }}>
      г.Ош, Навои 52А
    </div>
  </div>
)

  // ── LOGIN ──────────────────────────────────────
  if (screen === 'login') return (
    <div style={S.wrap}>
      <div style={S.card}>
        <Logo />

        <form onSubmit={handleLogin}>
          {f('Email', true, fi(lEmail, setLEmail, 'email', 'your@email.com'))}

          {f('Пароль', true,
            <div style={{ position: 'relative' }}>
              <input
                type={showPass ? 'text' : 'password'}
                value={lPass} onChange={e => setLPass(e.target.value)}
                placeholder="••••••••"
                style={{ ...S.inp, paddingRight: '42px' }}
                onFocus={e => e.target.style.borderColor = '#5c6ac4'}
                onBlur={e => e.target.style.borderColor = '#e5e7eb'}
              />
              <button type="button" onClick={() => setShowPass(!showPass)}
                style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: '#9ca3af', fontSize: '14px' }}>
                {showPass ? '🙈' : '👁'}
              </button>
            </div>
          )}

          <div style={{ textAlign: 'right', marginTop: '-6px', marginBottom: '20px' }}>
            <button type="button" onClick={() => { setScreen('forgot'); setError('') }}
              style={{ background: 'none', border: 'none', color: '#5c6ac4', fontSize: '12px', cursor: 'pointer', fontWeight: 500 }}>
              Забыли пароль?
            </button>
          </div>

          {error && <div style={S.err}>⚠️ {error}</div>}

          <button type="submit" disabled={loading} style={{ ...S.btn, background: loading ? '#8b93e8' : '#5c6ac4', cursor: loading ? 'not-allowed' : 'pointer', marginBottom: '12px' }}>
            {loading ? 'Входим...' : 'Войти'}
          </button>
        </form>

        {/* Divider */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', margin: '16px 0' }}>
          <div style={{ flex: 1, height: '1px', background: '#f0f0f0' }} />
          <span style={{ fontSize: '11px', color: '#d1d5db' }}>или</span>
          <div style={{ flex: 1, height: '1px', background: '#f0f0f0' }} />
        </div>

        {/* Demo quick login */}
        <div style={{ background: '#f9fafb', borderRadius: '10px', padding: '14px', marginBottom: '20px' }}>
          <div style={{ fontSize: '11px', color: '#9ca3af', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '0.5px', fontWeight: 500 }}>
            Демо доступ
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px' }}>
            {[
              { role: 'owner',   icon: '', label: 'Владелец' },
              { role: 'admin',   icon: '', label: 'Администратор' },
              { role: 'cashier', icon: '', label: 'Оператор' },
            ].map(d => (
              <button key={d.role}
                onClick={() => { setLEmail(DEMO[d.role]); setLPass('123456') }}
                style={{ background: '#fff', border: '1px solid #e5e7eb', borderRadius: '8px', padding: '8px 4px', cursor: 'pointer', textAlign: 'center' }}>
                <div style={{ fontSize: '16px', marginBottom: '2px' }}>{d.icon}</div>
                <div style={{ fontSize: '10px', fontWeight: 500, color: '#374151' }}>{d.label}</div>
              </button>
            ))}
          </div>
          <div style={{ fontSize: '11px', color: '#9ca3af', textAlign: 'center', marginTop: '8px' }}>
            пароль: <span style={{ color: '#5c6ac4', fontWeight: 600 }}>123456</span>
          </div>
        </div>

        {/* Register link */}
        <div style={{ textAlign: 'center' }}>
          <span style={{ fontSize: '13px', color: '#6b7280' }}>Нет аккаунта? </span>
          <button onClick={() => { setScreen('register'); setError('') }}
            style={{ background: 'none', border: 'none', color: '#5c6ac4', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
            Зарегистрироваться →
          </button>
        </div>
      </div>
    </div>
  )

  // ── REGISTER ──────────────────────────────────
  if (screen === 'register') return (
    <div style={S.wrap}>
      <div style={{ ...S.card, maxWidth: '480px' }}>
        <Logo />

        <div style={{ marginBottom: '24px' }}>
          <div style={{ fontSize: '20px', fontWeight: 700, color: '#111827', letterSpacing: '-0.3px', marginBottom: '4px' }}>
            Создать аккаунт
          </div>
          <div style={{ fontSize: '13px', color: '#6b7280' }}>Заполните данные для регистрации</div>
        </div>

        <form onSubmit={handleRegister}>
          {/* Role dropdown */}
          {f('Ваша роль', true,
            <select value={rRole} onChange={e => setRRole(e.target.value)}
              style={{ ...S.inp, cursor: 'pointer', appearance: 'none',
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%239ca3af' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`,
                backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center',
                paddingRight: '36px',
              }}
              onFocus={e => e.target.style.borderColor = '#5c6ac4'}
              onBlur={e => e.target.style.borderColor = '#e5e7eb'}
            >
              <option value="owner"> Владелец</option>
              <option value="admin"> Администратор</option>
              <option value="cashier"> Оператор</option>
            </select>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div style={{ marginBottom: '14px' }}>
              <label style={S.lbl}>Имя и фамилия <span style={{ color: '#ef4444' }}>*</span></label>
              {fi(rName, setRName, 'text', 'Иван Иванов')}
            </div>
            <div style={{ marginBottom: '14px' }}>
              <label style={S.lbl}>Телефон</label>
              {fi(rPhone, setRPhone, 'tel', '+996 700 000 000')}
            </div>
          </div>

          {f('Email', true, fi(rEmail, setREmail, 'email', 'your@email.com'))}
          {f('Название компании / АЗС', false, fi(rCompany, setRCompany, 'text', 'АЗС PIT STOP'))}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
            <div style={{ marginBottom: '14px' }}>
              <label style={S.lbl}>Пароль <span style={{ color: '#ef4444' }}>*</span></label>
              <input type={showPass ? 'text' : 'password'} value={rPass} onChange={e => setRPass(e.target.value)}
                placeholder="Минимум 6 символов" style={S.inp}
                onFocus={e => e.target.style.borderColor = '#5c6ac4'}
                onBlur={e => e.target.style.borderColor = '#e5e7eb'}
              />
            </div>
            <div style={{ marginBottom: '14px' }}>
              <label style={S.lbl}>Повторите <span style={{ color: '#ef4444' }}>*</span></label>
              <input type={showPass ? 'text' : 'password'} value={rPass2} onChange={e => setRPass2(e.target.value)}
                placeholder="Повторите" style={S.inp}
                onFocus={e => e.target.style.borderColor = '#5c6ac4'}
                onBlur={e => e.target.style.borderColor = '#e5e7eb'}
              />
            </div>
          </div>

          <div style={{ marginBottom: '5px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
              <input type="checkbox" style={{ accentColor: '#5c6ac4', marginTop: '1px', flexShrink: 0 }} required />
              <span style={{ fontSize: '11px', color: '#6b7280' }}>
                Я принимаю <span style={{ color: '#5c6ac4' }}>условия использования</span>
              </span>
            </label>
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '5px', cursor: 'pointer' }}>
              <input type="checkbox" style={{ accentColor: '#5c6ac4', marginTop: '1px', flexShrink: 0 }} />
              <span style={{ fontSize: '11px', color: '#6b7280' }}>Получать уведомления на email</span>
            </label>
          </div>

          {error   && <div style={S.err}>⚠️ {error}</div>}
          {success && <div style={S.ok}>✅ {success}</div>}

          <button type="submit" disabled={loading}
            style={{ ...S.btn, background: loading ? '#8b93e8' : '#5c6ac4', cursor: loading ? 'not-allowed' : 'pointer', marginBottom: '12px' }}>
            {loading ? 'Создаём аккаунт...' : 'Создать аккаунт'}
          </button>
        </form>

        <div style={{ textAlign: 'center' }}>
          <span style={{ fontSize: '13px', color: '#6b7280' }}>Уже есть аккаунт? </span>
          <button onClick={() => { setScreen('login'); setError('') }}
            style={{ background: 'none', border: 'none', color: '#5c6ac4', fontSize: '13px', fontWeight: 600, cursor: 'pointer' }}>
            Войти →
          </button>
        </div>
      </div>
    </div>
  )

  // ── FORGOT ────────────────────────────────────
  if (screen === 'forgot') return (
    <div style={S.wrap}>
      <div style={S.card}>
        <Logo />

        <button onClick={() => { setScreen('login'); setFSent(false) }}
          style={{ background: 'none', border: 'none', color: '#6b7280', fontSize: '13px', cursor: 'pointer', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '5px', padding: 0 }}>
          ← Вернуться к входу
        </button>

        <div style={{ marginBottom: '24px' }}>
          <div style={{ fontSize: '20px', fontWeight: 700, color: '#111827', marginBottom: '4px' }}>Восстановление пароля</div>
          <div style={{ fontSize: '13px', color: '#6b7280' }}>Введите email — отправим инструкцию</div>
        </div>

        {fSent ? (
          <div style={{ textAlign: 'center', padding: '10px 0' }}>
            <div style={{ fontSize: '40px', marginBottom: '14px' }}>✉️</div>
            <div style={{ fontSize: '16px', fontWeight: 600, color: '#111827', marginBottom: '6px' }}>Письмо отправлено!</div>
            <div style={{ fontSize: '13px', color: '#6b7280', marginBottom: '24px' }}>Проверьте {fEmail}</div>
            <button onClick={() => { setScreen('login'); setFSent(false) }}
              style={{ ...S.btn, width: 'auto', padding: '10px 24px' }}>
              Вернуться к входу
            </button>
          </div>
        ) : (
          <form onSubmit={handleForgot}>
            {f('Email', true,
              <input type="email" value={fEmail} onChange={e => setFEmail(e.target.value)}
                placeholder="your@email.com" required style={S.inp}
                onFocus={e => e.target.style.borderColor = '#5c6ac4'}
                onBlur={e => e.target.style.borderColor = '#e5e7eb'}
              />
            )}
            <button type="submit" style={S.btn}>Отправить инструкцию</button>
          </form>
        )}
      </div>
    </div>
  )
}