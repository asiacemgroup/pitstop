import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const C = {
  bg: '#252838',
  border: '#2e3147',
  hover: '#1e2033',
  active: '#2a1020',
}

const ownerMenu = [
  { path: '/dashboard',      icon: '📊', label: 'Дашборд' },
  { path: '/shifts',         icon: '🔄', label: 'Смены' },
  { path: '/fuel-supply',    icon: '🚛', label: 'Поступление' },
  { path: '/products',       icon: '📦', label: 'Товары' },
  { path: '/expenses',       icon: '💸', label: 'Расходы' },
  { path: '/reports',        icon: '📋', label: 'Отчёты' },
  { path: '/counterparties', icon: '👥', label: 'Контрагенты' },
  { path: '/settings',       icon: '⚙️', label: 'Настройки' },
]

export default function Sidebar() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user, logout } = useAuth()

  return (
    <div style={{
      width: '220px',
      minHeight: '100vh',
      background: C.bg,
      borderRight: `1px solid ${C.border}`,
      display: 'flex',
      flexDirection: 'column',
      position: 'fixed',
      left: 0, top: 0, bottom: 0,
      zIndex: 100,
    }}>
      <div style={{
        padding: '20px 16px',
        borderBottom: `1px solid ${C.border}`,
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
      }}>
        <svg width="32" height="24" viewBox="0 0 32 24" fill="none">
          <path d="M16 22C8 22 1 16 1 10C1 5 5 1 10 1" stroke="#2e3147" strokeWidth="2" fill="none"/>
          <path d="M16 22C24 22 31 16 31 10C31 5 27 1 22 1" stroke="#e8001e" strokeWidth="2.5" fill="none" strokeDasharray="3 1.5"/>
          <path d="M2 13C5 18 10 22 16 22" stroke="#e8eaf0" strokeWidth="1.8" fill="none" strokeLinecap="round"/>
          <line x1="16" y1="22" x2="24" y2="5" stroke="#e8001e" strokeWidth="2" strokeLinecap="round"/>
          <circle cx="16" cy="22" r="2.5" fill="#e8001e"/>
          <circle cx="16" cy="22" r="1" fill="#252838"/>
        </svg>
        <div>
          <div style={{ fontSize: '14px', fontWeight: 900, fontStyle: 'italic', letterSpacing: '2px', lineHeight: 1 }}>
            <span style={{ color: '#f0f0f0' }}>PIT </span>
            <span style={{ color: '#e8001e' }}>STOP</span>
          </div>
          <div style={{ fontSize: '8px', color: '#4a5070', letterSpacing: '1px', textTransform: 'uppercase', marginTop: '2px' }}>
            {user?.role === 'cashier' ? 'Кассир' : user?.role === 'admin' ? 'Администратор' : 'Владелец'}
          </div>
        </div>
      </div>

      <nav style={{ flex: 1, padding: '12px 8px' }}>
        {ownerMenu.map(item => {
          const active = location.pathname === item.path
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '9px 12px',
                borderRadius: '6px',
                border: 'none',
                background: active ? '#2a1020' : 'transparent',
                color: active ? '#e8001e' : '#7a82a0',
                fontSize: '12px',
                fontWeight: active ? 600 : 400,
                cursor: 'pointer',
                marginBottom: '2px',
                textAlign: 'left',
                borderLeft: active ? '2px solid #e8001e' : '2px solid transparent',
              }}
            >
              <span style={{ fontSize: '14px' }}>{item.icon}</span>
              {item.label}
            </button>
          )
        })}
      </nav>

      <div style={{ padding: '12px 16px', borderTop: `1px solid ${C.border}` }}>
        <div style={{ fontSize: '11px', color: '#8890b0', marginBottom: '2px' }}>{user?.name}</div>
        <div style={{ fontSize: '9px', color: '#4a5070', marginBottom: '10px' }}>{user?.email}</div>
        <button
          onClick={logout}
          style={{
            width: '100%',
            background: 'transparent',
            border: `1px solid ${C.border}`,
            borderRadius: '6px',
            padding: '7px',
            color: '#7a82a0',
            fontSize: '11px',
            cursor: 'pointer',
          }}
        >
          Выйти
        </button>
      </div>
    </div>
  )
}