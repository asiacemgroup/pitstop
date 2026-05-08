import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const ownerNav = [
  { path: '/dashboard', icon: '📊', label: 'Дашборд' },
  { path: '/shifts', icon: '🔄', label: 'Смены' },
  { path: '/products', icon: '📦', label: 'Товары' },
  { path: '/reports', icon: '📋', label: 'Отчёты' },
]

const cashierNav = [
  { path: '/cashier', icon: '🏠', label: 'Главная' },
  { path: '/cashier/sale', icon: '⛽', label: 'Продажа' },
  { path: '/cashier/shift', icon: '🔄', label: 'Смена' },
  { path: '/cashier/report', icon: '📊', label: 'Отчёт' },
]

export default function BottomNav() {
  const navigate = useNavigate()
  const location = useLocation()
  const { user } = useAuth()

  const nav = user?.role === 'cashier' ? cashierNav : ownerNav

  return (
    <div style={{
      position: 'fixed',
      bottom: 0,
      left: 0,
      right: 0,
      background: '#111113',
      borderTop: '1px solid #1e1e22',
      display: 'flex',
      zIndex: 100,
      paddingBottom: 'env(safe-area-inset-bottom)',
    }}>
      {nav.map(item => {
        const active = location.pathname === item.path
        return (
          <button
            key={item.path}
            onClick={() => navigate(item.path)}
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              padding: '10px 4px',
              background: 'transparent',
              border: 'none',
              cursor: 'pointer',
              borderTop: active ? '2px solid #e8001e' : '2px solid transparent',
            }}
          >
            <span style={{ fontSize: '18px', marginBottom: '2px' }}>{item.icon}</span>
            <span style={{
              fontSize: '9px',
              letterSpacing: '0.5px',
              color: active ? '#e8001e' : '#555558',
              fontWeight: active ? 600 : 400,
            }}>
              {item.label}
            </span>
          </button>
        )
      })}
    </div>
  )
}