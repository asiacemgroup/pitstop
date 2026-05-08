import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { BarChart, Bar, LineChart, Line, AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid } from 'recharts'

/* ════════════════════════════════════════════════
   ДИЗАЙН-СИСТЕМА
════════════════════════════════════════════════ */
const C = {
  bg: '#f5f6fa',
  sidebar: '#1a1d2e',
  sideHover: 'rgba(255,255,255,.06)',
  sideActive: 'rgba(92,106,196,.15)',
  card: '#ffffff',
  border: '#e8eaed',
  divider: '#f0f1f4',
  input: '#fafbfc',
  text: '#1a1d2e',
  text2: '#4b5563',
  muted: '#9ca3af',
  faint: '#d1d5db',
  primary: '#5c6ac4',
  primaryDark: '#4754a8',
  green: '#10b981',
  red: '#ef4444',
  amber: '#f59e0b',
  blue: '#3b82f6',
  purple: '#8b5cf6',
  pink: '#ec4899',
  teal: '#14b8a6',
}

/* ════════════════════════════════════════════════
   МЕНЮ — С ГРУППИРОВКОЙ
════════════════════════════════════════════════ */
const MENU = {
  owner: [
    {
      group: 'Главное',
      items: [
        { id: 'dashboard', icon: '◫', label: 'Дашборд' },
      ],
    },
    {
      group: 'АЗС',
      items: [
        { id: 'shifts',      icon: '⟳', label: 'Смены' },
        { id: 'sales',       icon: '⛽', label: 'Продажи' },
        { id: 'fuel-supply', icon: '🚛', label: 'Поступление топлива' },
        { id: 'tanks',       icon: '⊖', label: 'Резервуары' },
      ],
    },
    {
      group: 'Магазин',
      items: [
        { id: 'products',     icon: '⊞', label: 'Товары' },
        { id: 'stock-arrival',icon: '↓', label: 'Приход товаров' },
        { id: 'stock',        icon: '⊟', label: 'Остатки' },
      ],
    },
    {
      group: 'Финансы',
      items: [
        { id: 'finance',     icon: '₽',  label: 'Движение денег' },
        { id: 'accounts',    icon: '⊜', label: 'Счета' },
        { id: 'reports-pl',  icon: '⊿', label: 'P&L' },
        { id: 'reports-cf',  icon: '⥃', label: 'Cashflow' },
      ],
    },
    {
      group: 'Управление',
      items: [
        { id: 'cashier',       icon: '⊞', label: 'Касса' },
        { id: 'counterparties',icon: '◯', label: 'Контрагенты' },
        { id: 'handbook',      icon: '☷', label: 'Справочник' },
        { id: 'users',         icon: '◇', label: 'Пользователи' },
        { id: 'settings',      icon: '⚙', label: 'Настройки' },
      ],
    },
  ],
  cashier: [
    {
      group: 'Работа',
      items: [
        { id: 'cashier',  icon: '⊞', label: 'Главная' },
        { id: 'sales',    icon: '⛽', label: 'Продажи' },
        { id: 'shop',     icon: '🛒', label: 'Магазин' },
        { id: 'finance',  icon: '₽',  label: 'Касса' },
        { id: 'myreport', icon: '⊟', label: 'Мой отчёт' },
      ],
    },
  ],
}

/* ════════════════════════════════════════════════
   УТИЛИТЫ
════════════════════════════════════════════════ */
function fk(n) {
  if (n === null || n === undefined || isNaN(n)) return '0'
  const a = Math.abs(n), s = n < 0 ? '-' : ''
  if (a >= 1000000) return s + (a / 1000000).toFixed(2) + 'М'
  if (a >= 1000) return s + (a / 1000).toFixed(0) + 'к'
  return s + Math.round(a)
}

function fkFull(n) {
  if (n === null || n === undefined || isNaN(n)) return '0'
  return Math.round(n).toLocaleString('ru')
}

function fixFuel(name) {
  if (!name) return name
  const s = String(name).trim()
  if (/^9[,.]?2[0-9]*[eE][+]?[0-9]+$/.test(s) || s === '92E5') return 'АИ-95'
  return s
}

function nowTime() {
  return new Date().toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })
}

function todayISO() {
  return new Date().toISOString().slice(0, 10)
}

/* ════════════════════════════════════════════════
   ГЛАВНЫЙ КОМПОНЕНТ
════════════════════════════════════════════════ */
export default function MainApp() {
  const { user, logout } = useAuth()
  const [page, setPage] = useState(user?.role === 'cashier' ? 'cashier' : 'dashboard')
  const [collapsed, setCollapsed] = useState(false)
  const groups = MENU[user?.role] || MENU.owner

  return (
    <div style={{ display: 'flex', height: '100vh', background: C.bg, overflow: 'hidden' }}>

      {/* ═══════════════════ SIDEBAR ═══════════════════ */}
      <aside style={{
        width: collapsed ? '64px' : '230px',
        flexShrink: 0,
        background: C.sidebar,
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        transition: 'width .2s',
      }}>
        {/* Logo */}
        <div style={{
          padding: collapsed ? '16px 8px' : '18px 16px',
          borderBottom: '1px solid rgba(255,255,255,.06)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px',
        }}>
          {!collapsed && (
            <img src="/logo.png" alt="PIT STOP"
              style={{ height: '52px', objectFit: 'contain' }}
              onError={e => { e.target.style.display = 'none' }} />
          )}
          <button onClick={() => setCollapsed(!collapsed)} style={{
            background: 'rgba(255,255,255,.04)',
            border: '1px solid rgba(255,255,255,.08)',
            borderRadius: '6px',
            color: 'rgba(255,255,255,.5)',
            cursor: 'pointer', padding: '6px 8px', fontSize: '12px',
            flexShrink: 0,
          }}>
            {collapsed ? '→' : '←'}
          </button>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: '8px 8px', overflowY: 'auto', overflowX: 'hidden' }}>
          {groups.map((g, gi) => (
            <div key={gi} style={{ marginBottom: '12px' }}>
              {!collapsed && (
                <div style={{
                  fontSize: '10px', color: 'rgba(255,255,255,.3)',
                  letterSpacing: '1px', textTransform: 'uppercase', fontWeight: 600,
                  padding: '8px 12px 6px',
                }}>
                  {g.group}
                </div>
              )}
              {g.items.map(m => (
                <button key={m.id} onClick={() => setPage(m.id)} title={collapsed ? m.label : ''}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center',
                    gap: collapsed ? '0' : '11px',
                    padding: collapsed ? '10px 0' : '8px 12px',
                    borderRadius: '7px', border: 'none',
                    background: page === m.id ? C.sideActive : 'transparent',
                    color: page === m.id ? '#a3aaee' : 'rgba(255,255,255,.55)',
                    fontSize: '13px',
                    fontWeight: page === m.id ? 500 : 400,
                    cursor: 'pointer', marginBottom: '1px',
                    textAlign: 'left',
                    justifyContent: collapsed ? 'center' : 'flex-start',
                    transition: 'all .12s',
                  }}>
                  <span style={{ fontSize: '14px', width: '18px', textAlign: 'center', flexShrink: 0 }}>{m.icon}</span>
                  {!collapsed && <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{m.label}</span>}
                </button>
              ))}
            </div>
          ))}
        </nav>

        {/* User */}
        <div style={{ padding: collapsed ? '10px 8px' : '12px', borderTop: '1px solid rgba(255,255,255,.06)' }}>
          {collapsed ? (
            <button onClick={logout} title="Выйти" style={{
              width: '100%', background: 'rgba(255,255,255,.04)',
              border: '1px solid rgba(255,255,255,.08)', borderRadius: '7px',
              padding: '10px 0', color: 'rgba(255,255,255,.5)',
              fontSize: '14px', cursor: 'pointer',
            }}>↶</button>
          ) : (
            <>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
                <div style={{
                  width: '34px', height: '34px', background: C.primary, borderRadius: '50%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  fontSize: '13px', fontWeight: 600, color: '#fff', flexShrink: 0,
                }}>{user?.name?.slice(0,1) || 'U'}</div>
                <div style={{ overflow: 'hidden', flex: 1 }}>
                  <div style={{ fontSize: '12px', color: '#fff', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {user?.name}
                  </div>
                  <div style={{ fontSize: '10px', color: 'rgba(255,255,255,.4)' }}>
                    {user?.role === 'owner' ? 'Владелец' : user?.role === 'admin' ? 'Администратор' : 'Кассир'}
                  </div>
                </div>
              </div>
              <button onClick={logout} style={{
                width: '100%', background: 'transparent',
                border: '1px solid rgba(255,255,255,.1)', borderRadius: '7px',
                padding: '7px', color: 'rgba(255,255,255,.5)',
                fontSize: '11px', cursor: 'pointer',
              }}>Выйти</button>
            </>
          )}
        </div>
      </aside>

      {/* ═══════════════════ CONTENT ═══════════════════ */}
      <main style={{ flex: 1, overflow: 'auto', background: C.bg }}>
        {page === 'dashboard'      && <PageDashboard setPage={setPage} />}
        {page === 'shifts'         && <PageShifts />}
        {page === 'sales'          && <PageSales />}
        {page === 'fuel-supply'    && <PageFuelSupply />}
        {page === 'tanks'          && <PageTanks />}
        {page === 'products'       && <PageProducts />}
        {page === 'stock-arrival'  && <PageStockArrival />}
        {page === 'stock'          && <PageStock />}
        {page === 'finance'        && <PageFinance />}
        {page === 'accounts'       && <PageAccounts />}
        {page === 'reports-pl'     && <PageReportPL />}
        {page === 'reports-cf'     && <PageReportCF />}
        {page === 'cashier'        && <PageCashier />}
        {page === 'counterparties' && <PageCounterparties />}
        {page === 'handbook'       && <PageHandbook />}
        {page === 'users'          && <PageUsers />}
        {page === 'settings'       && <PageSettings />}
        {page === 'shop'           && <PageShop />}
        {page === 'myreport'       && <PageMyReport />}
      </main>
    </div>
  )
}

/* ════════════════════════════════════════════════
   ОБЩИЕ КОМПОНЕНТЫ
════════════════════════════════════════════════ */
function PageHeader({ title, subtitle, actions, breadcrumbs }) {
  return (
    <div style={{
      padding: '20px 28px 18px',
      borderBottom: `1px solid ${C.border}`,
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      background: '#fff', flexWrap: 'wrap', gap: '12px',
    }}>
      <div>
        {breadcrumbs && (
          <div style={{ fontSize: '11px', color: C.muted, marginBottom: '4px' }}>
            {breadcrumbs.map((b, i) => (
              <span key={i}>
                {i > 0 && <span style={{ margin: '0 6px' }}>/</span>}
                {b}
              </span>
            ))}
          </div>
        )}
        <div style={{ fontSize: '20px', fontWeight: 700, color: C.text, letterSpacing: '-0.4px' }}>{title}</div>
        {subtitle && <div style={{ fontSize: '12px', color: C.muted, marginTop: '3px' }}>{subtitle}</div>}
      </div>
      {actions && <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>{actions}</div>}
    </div>
  )
}

function Btn({ children, onClick, color, outlined, disabled, sm, danger }) {
  const main = danger ? C.red : (color || C.primary)
  const bg = outlined ? '#fff' : disabled ? '#f3f4f6' : main
  const cl = outlined ? (danger ? C.red : C.text2) : disabled ? C.muted : '#fff'
  const br = outlined ? `1px solid ${danger ? C.red : C.faint}` : disabled ? '1px solid #e5e7eb' : `1px solid ${main}`
  return (
    <button onClick={onClick} disabled={disabled} style={{
      background: bg, border: br, borderRadius: '7px',
      padding: sm ? '6px 12px' : '8px 16px',
      color: cl, fontSize: sm ? '12px' : '13px', fontWeight: 500,
      cursor: disabled ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap',
      transition: 'all .12s',
      display: 'inline-flex', alignItems: 'center', gap: '6px',
    }}>{children}</button>
  )
}

function Modal({ title, onClose, children, size }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(17,24,39,.55)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 300, padding: '20px' }}>
      <div style={{
        background: '#fff', borderRadius: '12px',
        width: '100%', maxWidth: size === 'lg' ? '720px' : '480px',
        maxHeight: '92vh', overflow: 'auto',
        boxShadow: '0 20px 60px rgba(0,0,0,.18)',
      }}>
        <div style={{ padding: '18px 22px', borderBottom: `1px solid ${C.border}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, background: '#fff', zIndex: 1 }}>
          <div style={{ fontSize: '15px', fontWeight: 600, color: C.text }}>{title}</div>
          <button onClick={onClose} style={{ background: 'transparent', border: 'none', color: C.muted, fontSize: '22px', cursor: 'pointer', padding: 0, lineHeight: 1 }}>×</button>
        </div>
        <div style={{ padding: '22px' }}>{children}</div>
      </div>
    </div>
  )
}

function Field({ label, children, required, hint }) {
  return (
    <div style={{ marginBottom: '14px' }}>
      <label style={{ fontSize: '12px', color: C.text2, fontWeight: 500, display: 'block', marginBottom: '6px' }}>
        {label}{required && <span style={{ color: C.red, marginLeft: '2px' }}>*</span>}
      </label>
      {children}
      {hint && <div style={{ fontSize: '11px', color: C.muted, marginTop: '4px' }}>{hint}</div>}
    </div>
  )
}

function Input({ value, onChange, placeholder, type = 'text', large, suffix }) {
  return (
    <div style={{ position: 'relative' }}>
      <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder}
        style={{
          width: '100%', background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px',
          padding: large ? '12px 14px' : '9px 12px',
          paddingRight: suffix ? '50px' : (large ? '14px' : '12px'),
          color: C.text, fontSize: large ? '18px' : '13px',
          fontWeight: large ? 600 : 400, outline: 'none', fontFamily: 'inherit',
        }}
        onFocus={e => e.target.style.borderColor = C.primary}
        onBlur={e => e.target.style.borderColor = C.faint}
      />
      {suffix && <span style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', fontSize: '11px', color: C.muted }}>{suffix}</span>}
    </div>
  )
}

function Select({ value, onChange, options, placeholder }) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)} style={{
      width: '100%', background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px',
      padding: '9px 32px 9px 12px', color: value ? C.text : C.muted,
      fontSize: '13px', outline: 'none', cursor: 'pointer', appearance: 'none',
      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%239ca3af' stroke-width='1.5' fill='none' stroke-linecap='round'/%3E%3C/svg%3E")`,
      backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center', fontFamily: 'inherit',
    }}>
      {placeholder && <option value="">{placeholder}</option>}
      {options.map(o => <option key={o.value ?? o} value={o.value ?? o}>{o.label ?? o}</option>)}
    </select>
  )
}

function Tag({ color, children, sm }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: '4px',
      padding: sm ? '2px 8px' : '3px 10px',
      borderRadius: '20px',
      background: color + '15', color: color,
      border: `1px solid ${color}30`,
      fontSize: sm ? '10px' : '11px', fontWeight: 600,
    }}>{children}</span>
  )
}

function Empty({ icon, title, hint, action }) {
  return (
    <div style={{ textAlign: 'center', padding: '60px 20px', color: C.muted }}>
      <div style={{ fontSize: '40px', marginBottom: '12px', opacity: .4 }}>{icon}</div>
      <div style={{ fontSize: '14px', fontWeight: 600, color: C.text2, marginBottom: '4px' }}>{title}</div>
      {hint && <div style={{ fontSize: '12px', marginBottom: '16px' }}>{hint}</div>}
      {action}
    </div>
  )
}

function Card({ children, p = '20px', noBorder }) {
  return (
    <div style={{
      background: '#fff',
      border: noBorder ? 'none' : `1px solid ${C.border}`,
      borderRadius: '10px',
      padding: p,
    }}>{children}</div>
  )
}

function Stat({ label, value, unit, delta, color = C.primary, icon }) {
  const positive = delta && delta.toString().startsWith('+')
  return (
    <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: '10px', padding: '18px 20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
        <div style={{ fontSize: '11px', color: C.muted, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '.5px' }}>{label}</div>
        {icon && <div style={{ width: '32px', height: '32px', background: color + '15', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}>{icon}</div>}
      </div>
      <div style={{ fontSize: '24px', fontWeight: 700, color: C.text, letterSpacing: '-.5px', lineHeight: 1 }}>{value}</div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '6px' }}>
        <div style={{ fontSize: '11px', color: C.muted }}>{unit}</div>
        {delta && (
          <div style={{ fontSize: '11px', fontWeight: 600, color: positive ? C.green : C.red }}>
            {delta}
          </div>
        )}
      </div>
    </div>
  )
}

function Table({ columns, rows, onRowClick, empty }) {
  return (
    <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: '10px', overflow: 'hidden' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
        <thead>
          <tr style={{ background: '#fafbfc' }}>
            {columns.map((c, i) => (
              <th key={i} style={{
                textAlign: c.align || 'left',
                padding: '11px 16px', fontSize: '11px',
                color: C.muted, fontWeight: 500, letterSpacing: '.3px',
                textTransform: 'uppercase',
                borderBottom: `1px solid ${C.border}`,
                width: c.width,
              }}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && (
            <tr><td colSpan={columns.length} style={{ textAlign: 'center', padding: '40px', color: C.muted, fontSize: '13px' }}>
              {empty || 'Нет данных'}
            </td></tr>
          )}
          {rows.map((r, i) => (
            <tr key={r.key ?? i}
              onClick={() => onRowClick?.(r)}
              style={{
                borderBottom: `1px solid ${C.divider}`,
                cursor: onRowClick ? 'pointer' : 'default',
                transition: 'background .1s',
              }}
              onMouseEnter={e => e.currentTarget.style.background = '#fafbfc'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              {columns.map((c, ci) => (
                <td key={ci} style={{ padding: '11px 16px', textAlign: c.align || 'left', color: C.text2 }}>
                  {c.render ? c.render(r) : r[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/* ════════════════════════════════════════════════
   ДАШБОРД
════════════════════════════════════════════════ */
function PageDashboard({ setPage }) {
  const [period, setPeriod] = useState('5')
  const [loading, setLoading] = useState(true)
  const [sales, setSales] = useState([])
  const [shifts, setShifts] = useState([])

  // Финансовые данные (статика - потом из Supabase)
  const PL = {
    3: { rev: 2538587, cogs: 2026685, gross: 511902, opex: 167852, net: 344050, margin: 13.6, cf: -241593, cash: 460000, customers: 1850, avgCheck: 1372, fuelVol: 33287 },
    4: { rev: 2988689, cogs: 2342954, gross: 645736, opex: 83857,  net: 561879, margin: 18.8, cf: 794759,  cash: 553166, customers: 2148, avgCheck: 1391, fuelVol: 37990 },
    5: { rev: 408199,  cogs: 318721,  gross: 89478,  opex: 76174,  net: 13304,  margin: 3.3,  cf: 161931,  cash: 715097, customers: 287,  avgCheck: 1422, fuelVol: 5069  },
  }

  useEffect(() => { load() }, [period])

  async function load() {
    setLoading(true)
    try {
      const m = parseInt(period)
      const from = `2026-0${m}-01`
      const to   = `2026-0${m}-31`

      const [s, sh] = await Promise.all([
        supabase.from('azs_selling').select('TransactionDatetime,FuelName,Volume,ShopCost,BasePaymentTypeKey').gte('TransactionDatetime', from).lte('TransactionDatetime', to),
        supabase.from('azs_shift').select('ShiftKey,DatetimeShiftBegin,DatetimeShiftEnd,OperatorName').order('ShiftKey', { ascending: false }).limit(8)
      ])

      setSales(s.data || [])
      setShifts(sh.data || [])
    } catch (e) { console.error(e) }
    setLoading(false)
  }

  const pl = PL[parseInt(period)] || PL[5]
  const prev = PL[parseInt(period) - 1] || PL[3]
  const deltaRev = prev.rev > 0 ? ((pl.rev - prev.rev) / prev.rev * 100).toFixed(1) : '0'
  const deltaNet = prev.net > 0 ? ((pl.net - prev.net) / prev.net * 100).toFixed(1) : '0'

  // Daily data
  const dailyMap = {}
  sales.forEach(s => {
    const d = s.TransactionDatetime?.slice(8,10)
    if (!d) return
    if (!dailyMap[d]) dailyMap[d] = { d, rev: 0, '92': 0, '95': 0, 'dt': 0, count: 0 }
    const f = fixFuel(s.FuelName)
    const v = parseFloat(s.ShopCost || 0)
    dailyMap[d].rev += v
    dailyMap[d].count += 1
    if (f === 'АИ-92') dailyMap[d]['92'] += v
    if (f === 'АИ-95') dailyMap[d]['95'] += v
    if (f === 'ДТ')    dailyMap[d]['dt'] += v
  })
  const dailyData = Object.values(dailyMap).sort((a,b) => a.d.localeCompare(b.d))

  // Fuel split
  const fuelTotals = { 'АИ-92': 0, 'АИ-95': 0, 'ДТ': 0 }
  sales.forEach(s => {
    const f = fixFuel(s.FuelName)
    if (fuelTotals[f] !== undefined) fuelTotals[f] += parseFloat(s.ShopCost || 0)
  })
  const fuelPie = Object.entries(fuelTotals).map(([name, value], i) => ({
    name, value, color: [C.primary, C.green, C.amber][i],
  }))

  // Payment methods
  const payMap = {}
  sales.forEach(s => {
    const k = s.BasePaymentTypeKey
    const p = { 1:'Наличные', 2:'Карта', 3:'Безнал', 4:'Талон' }[k] || 'Другое'
    payMap[p] = (payMap[p] || 0) + parseFloat(s.ShopCost || 0)
  })

  // Last 6 months for trend
  const trend = [
    { m: 'Дек', rev: 1850000, net: 220000 },
    { m: 'Янв', rev: 2100000, net: 285000 },
    { m: 'Фев', rev: 2380000, net: 312000 },
    { m: 'Мар', rev: 2538587, net: 344050 },
    { m: 'Апр', rev: 2988689, net: 561879 },
    { m: 'Май', rev: 408199,  net: 13304  },
  ]

  return (
    <div>
      <PageHeader
        title="Дашборд"
        subtitle={loading ? 'Загрузка данных...' : `${sales.length} транзакций · ${pl.customers} клиентов`}
        actions={
          <>
            <Select value={period} onChange={setPeriod} options={[
              { value: '3', label: 'Март 2026' },
              { value: '4', label: 'Апрель 2026' },
              { value: '5', label: 'Май 2026' },
            ]} />
            <Btn sm outlined onClick={load}>↻ Обновить</Btn>
            <Btn sm>+ Создать отчёт</Btn>
          </>
        }
      />

      <div style={{ padding: '20px 24px' }}>

        {/* KPI Row 1 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '12px', marginBottom: '12px' }}>
          <Stat label="Выручка"        value={fk(pl.rev)+' сом'} unit="за период" color={C.primary} icon="💰" delta={(deltaRev>=0?'+':'')+deltaRev+'%'} />
          <Stat label="Чистая прибыль" value={fk(pl.net)+' сом'} unit={`маржа ${pl.margin}%`} color={C.green} icon="📈" delta={(deltaNet>=0?'+':'')+deltaNet+'%'} />
          <Stat label="Себестоимость"  value={fk(pl.cogs)+' сом'} unit={`${(pl.cogs/pl.rev*100).toFixed(0)}% выручки`} color={C.red} icon="📦" />
          <Stat label="Cashflow"       value={fk(pl.cf)+' сом'} unit={pl.cf>=0?'положительный':'отрицательный'} color={pl.cf>=0?C.green:C.red} icon="🔄" />
        </div>

        {/* KPI Row 2 */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '12px', marginBottom: '20px' }}>
          <Stat label="Объём топлива" value={fk(pl.fuelVol)+' л'} unit="продано литров" color={C.amber} icon="⛽" />
          <Stat label="Клиентов"      value={fkFull(pl.customers)} unit="чеков за период" color={C.blue} icon="👥" />
          <Stat label="Средний чек"   value={fk(pl.avgCheck)+' сом'} unit="на 1 клиента" color={C.purple} icon="🧾" />
          <Stat label="Баланс счетов" value={fk(pl.cash)+' сом'} unit="свободные средства" color={C.teal} icon="🏦" />
        </div>

        {/* Тренд + Доля топлива */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: '14px', marginBottom: '20px' }}>

          {/* Тренд выручки и прибыли */}
          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '14px' }}>
              <div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: C.text }}>Динамика выручки и прибыли</div>
                <div style={{ fontSize: '11px', color: C.muted, marginTop: '2px' }}>За последние 6 месяцев</div>
              </div>
              <div style={{ display: 'flex', gap: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '12px', height: '3px', background: C.primary, borderRadius: '2px' }} />
                  <span style={{ fontSize: '11px', color: C.text2 }}>Выручка</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '12px', height: '3px', background: C.green, borderRadius: '2px' }} />
                  <span style={{ fontSize: '11px', color: C.text2 }}>Прибыль</span>
                </div>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={trend} margin={{ top: 5, right: 5, bottom: 0, left: 5 }}>
                <defs>
                  <linearGradient id="gradRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={C.primary} stopOpacity={.25} />
                    <stop offset="100%" stopColor={C.primary} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="gradNet" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={C.green} stopOpacity={.25} />
                    <stop offset="100%" stopColor={C.green} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="m" tick={{ fontSize: 11, fill: C.muted }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} tickFormatter={v => fk(v)} width={50} />
                <Tooltip contentStyle={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: '8px', fontSize: '12px', boxShadow: '0 4px 12px rgba(0,0,0,.08)' }}
                  formatter={(v, n) => [fk(v)+' сом', n === 'rev' ? 'Выручка' : 'Прибыль']} />
                <Area type="monotone" dataKey="rev" stroke={C.primary} strokeWidth={2} fill="url(#gradRev)" />
                <Area type="monotone" dataKey="net" stroke={C.green} strokeWidth={2} fill="url(#gradNet)" />
              </AreaChart>
            </ResponsiveContainer>
          </Card>

          {/* Доля топлива - Pie */}
          <Card>
            <div style={{ fontSize: '13px', fontWeight: 600, color: C.text, marginBottom: '14px' }}>Доля топлива</div>
            <ResponsiveContainer width="100%" height={140}>
              <PieChart>
                <Pie data={fuelPie} cx="50%" cy="50%" innerRadius={42} outerRadius={62} dataKey="value" paddingAngle={2}>
                  {fuelPie.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip contentStyle={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: '8px', fontSize: '12px' }}
                  formatter={v => fk(v)+' сом'} />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ marginTop: '10px' }}>
              {fuelPie.map((e, i) => {
                const total = fuelPie.reduce((a,x) => a+x.value, 0)
                const pct = total > 0 ? Math.round(e.value/total*100) : 0
                return (
                  <div key={e.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 0', borderBottom: i < 2 ? `1px solid ${C.divider}` : 'none' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: e.color }} />
                      <span style={{ fontSize: '12px', color: C.text2 }}>{e.name}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                      <span style={{ fontSize: '11px', color: C.muted }}>{fk(e.value)}</span>
                      <span style={{ fontSize: '12px', fontWeight: 700, color: e.color, minWidth: '32px', textAlign: 'right' }}>{pct}%</span>
                    </div>
                  </div>
                )
              })}
            </div>
          </Card>
        </div>

        {/* Выручка по дням */}
        <div style={{ marginBottom: '20px' }}>
          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: C.text }}>Выручка по дням</div>
                <div style={{ fontSize: '11px', color: C.muted, marginTop: '2px' }}>Распределение по видам топлива</div>
              </div>
              <div style={{ display: 'flex', gap: '14px' }}>
                {[['АИ-92', C.primary], ['АИ-95', C.green], ['ДТ', C.amber]].map(([f, c]) => (
                  <div key={f} style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                    <div style={{ width: '10px', height: '10px', background: c, borderRadius: '2px' }} />
                    <span style={{ fontSize: '11px', color: C.text2 }}>{f}</span>
                  </div>
                ))}
              </div>
            </div>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={dailyData} barSize={10} barGap={2}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                <XAxis dataKey="d" tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} tickFormatter={v => fk(v)} width={45} />
                <Tooltip contentStyle={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: '8px', fontSize: '12px' }}
                  formatter={(v, n) => [fk(v)+' сом', n === '92' ? 'АИ-92' : n === '95' ? 'АИ-95' : 'ДТ']} />
                <Bar dataKey="92" stackId="s" fill={C.primary} />
                <Bar dataKey="95" stackId="s" fill={C.green} />
                <Bar dataKey="dt" stackId="s" fill={C.amber} radius={[3,3,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </Card>
        </div>

        {/* Нижний ряд - 3 колонки */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px', marginBottom: '20px' }}>

          {/* P&L кратко */}
          <Card>
            <div style={{ fontSize: '13px', fontWeight: 600, color: C.text, marginBottom: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>P&L отчёт</span>
              <button onClick={() => setPage('reports-pl')} style={{ background: 'none', border: 'none', color: C.primary, fontSize: '11px', cursor: 'pointer', fontWeight: 500 }}>
                Подробнее →
              </button>
            </div>
            {[
              { label: 'Выручка',         val: pl.rev,    bold: false },
              { label: 'Себестоимость',   val: -pl.cogs,  bold: false },
              { label: 'Валовая прибыль', val: pl.gross,  bold: false, sep: true },
              { label: 'Опер. расходы',   val: -pl.opex,  bold: false },
              { label: 'Чистая прибыль',  val: pl.net,    bold: true },
            ].map((r, i) => (
              <div key={i} style={{
                display: 'flex', justifyContent: 'space-between',
                padding: '7px 0',
                borderBottom: r.sep || (i < 4 && !r.bold) ? `1px solid ${C.divider}` : 'none',
                marginBottom: r.sep ? '4px' : 0,
              }}>
                <span style={{ fontSize: '12px', color: r.bold ? C.text : C.text2, fontWeight: r.bold ? 600 : 400 }}>{r.label}</span>
                <span style={{ fontSize: '13px', fontWeight: r.bold ? 700 : 500, color: r.val < 0 ? C.red : (r.bold ? C.green : C.text) }}>
                  {r.val < 0 ? '-' : ''}{fk(Math.abs(r.val))} сом
                </span>
              </div>
            ))}
          </Card>

          {/* Способы оплаты */}
          <Card>
            <div style={{ fontSize: '13px', fontWeight: 600, color: C.text, marginBottom: '14px' }}>Способы оплаты</div>
            {Object.keys(payMap).length === 0 ? (
              <div style={{ textAlign: 'center', padding: '30px 0', color: C.muted, fontSize: '12px' }}>Нет данных</div>
            ) : Object.entries(payMap).map(([p, v], i) => {
              const total = Object.values(payMap).reduce((a, x) => a + x, 0)
              const pct = total > 0 ? Math.round(v/total*100) : 0
              const colors = [C.primary, C.green, C.amber, C.purple]
              return (
                <div key={p} style={{ marginBottom: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '5px' }}>
                    <span style={{ color: C.text2 }}>{p}</span>
                    <span style={{ fontWeight: 600, color: C.text }}>{fk(v)} сом · {pct}%</span>
                  </div>
                  <div style={{ height: '5px', background: '#f3f4f6', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: pct+'%', background: colors[i] || C.primary, borderRadius: '3px' }} />
                  </div>
                </div>
              )
            })}
          </Card>

          {/* Запасы топлива */}
          <Card>
            <div style={{ fontSize: '13px', fontWeight: 600, color: C.text, marginBottom: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span>Запасы топлива</span>
              <button onClick={() => setPage('tanks')} style={{ background: 'none', border: 'none', color: C.primary, fontSize: '11px', cursor: 'pointer', fontWeight: 500 }}>
                Резервуары →
              </button>
            </div>
            {[
              { fuel: 'АИ-92', lit: 24680, som: 1922572, color: C.primary, cap: 40000 },
              { fuel: 'АИ-95', lit: 8134,  som: 658146,  color: C.green,   cap: 20000 },
              { fuel: 'ДТ',    lit: 4540,  som: 394578,  color: C.amber,   cap: 15000 },
            ].map(s => {
              const pct = Math.round(s.lit / s.cap * 100)
              return (
                <div key={s.fuel} style={{ marginBottom: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', marginBottom: '5px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: s.color }} />
                      <span style={{ color: C.text2, fontWeight: 500 }}>{s.fuel}</span>
                    </div>
                    <div>
                      <span style={{ color: C.muted, fontSize: '11px' }}>{fk(s.lit)} л / {fk(s.cap)} л</span>
                      <span style={{ marginLeft: '8px', color: s.color, fontWeight: 700 }}>{pct}%</span>
                    </div>
                  </div>
                  <div style={{ height: '6px', background: '#f3f4f6', borderRadius: '3px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: pct+'%', background: s.color, borderRadius: '3px' }} />
                  </div>
                </div>
              )
            })}
            <div style={{ borderTop: `1px solid ${C.divider}`, paddingTop: '10px', marginTop: '8px', display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ fontSize: '12px', color: C.text2 }}>Итого склад</span>
              <span style={{ fontSize: '13px', fontWeight: 700, color: C.text }}>{fk(2975296)} сом</span>
            </div>
          </Card>
        </div>

        {/* Последние смены */}
        <Card p="0">
          <div style={{ padding: '16px 20px', borderBottom: `1px solid ${C.divider}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: C.text }}>Последние смены</div>
              <div style={{ fontSize: '11px', color: C.muted, marginTop: '2px' }}>Журнал работы операторов</div>
            </div>
            <button onClick={() => setPage('shifts')} style={{ background: 'none', border: 'none', color: C.primary, fontSize: '12px', cursor: 'pointer', fontWeight: 500 }}>
              Все смены →
            </button>
          </div>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: '#fafbfc' }}>
                {['№','Начало','Конец','Длит.','Оператор','Статус'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '10px 16px', fontSize: '11px', color: C.muted, fontWeight: 500, letterSpacing: '.3px', textTransform: 'uppercase', borderBottom: `1px solid ${C.divider}` }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={6} style={{ textAlign: 'center', padding: '30px', color: C.muted }}>Загрузка...</td></tr>}
              {shifts.slice(0, 6).map(s => {
                const start = new Date(s.DatetimeShiftBegin)
                const end = s.DatetimeShiftEnd ? new Date(s.DatetimeShiftEnd) : null
                const dur = end ? Math.round((end - start) / 3600000) + 'ч' : '—'
                return (
                  <tr key={s.ShiftKey} style={{ borderBottom: `1px solid ${C.divider}` }}>
                    <td style={{ padding: '11px 16px', color: C.primary, fontWeight: 600 }}>#{s.ShiftKey}</td>
                    <td style={{ padding: '11px 16px', color: C.text2 }}>{s.DatetimeShiftBegin?.slice(0,16).replace('T',' ')}</td>
                    <td style={{ padding: '11px 16px', color: C.text2 }}>{end ? s.DatetimeShiftEnd.slice(0,16).replace('T',' ') : '—'}</td>
                    <td style={{ padding: '11px 16px', color: C.muted }}>{dur}</td>
                    <td style={{ padding: '11px 16px', color: C.text }}>{s.OperatorName || '—'}</td>
                    <td style={{ padding: '11px 16px' }}>
                      <Tag color={end ? C.green : C.amber} sm>● {end ? 'Закрыта' : 'Открыта'}</Tag>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════
   ВРЕМЕННЫЕ ЗАГЛУШКИ — НАПИШЕМ ДАЛЬШЕ
════════════════════════════════════════════════ */
function PageStub({ title, subtitle, icon }) {
  return (
    <div>
      <PageHeader title={title} subtitle={subtitle} />
      <div style={{ padding: '60px 24px' }}>
        <Card>
          <div style={{ textAlign: 'center', padding: '40px 20px' }}>
            <div style={{ fontSize: '48px', marginBottom: '16px', opacity: .5 }}>{icon}</div>
            <div style={{ fontSize: '16px', fontWeight: 600, color: C.text, marginBottom: '6px' }}>Раздел готовится</div>
            <div style={{ fontSize: '13px', color: C.muted }}>Полный функционал будет добавлен в следующей итерации</div>
          </div>
        </Card>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════
   ГРАДУИРОВОЧНАЯ ТАБЛИЦА РЕЗЕРВУАРОВ
   Уровень (см) → Объём (литры)
════════════════════════════════════════════════ */
const TANK_25M3 = [0,30,61,92,118,150,192,230,273,312,362,411,473,531,590,651,721,796,866,940,1010,1070,1139,1200,1260,1322,1384,1450,1528,1599,1670,1740,1813,1883,1942,2003,2102,2201,2309,2401,2480,2562,2643,2723,2800,2881,2962,3043,3123,3200,3299,3398,3499,3600,3733,3866,3999,4068,4140,4210,4269,4329,4399,4532,4665,4798,4899,4997,5100,5199,5302,5401,5504,5600,5699,5800,5899,6001,6133,6266,6399,6498,6597,6698,6800,6899,6998,7099,7200,7281,7360,7441,7521,7600,8000,8099,8200,8300,8400,8525,8660,8790,8870,8950,9030,9110,9199,9332,9465,9598,9699,9800,9899,10000,10133,10266,10399,10532,10665,10798,10900,11000,11101,11200,11333,11466,11599,11679,11759,11839,11919,12000,12100,12200,12300,12400,12800,12880,12960,13040,13120,13200,13335,13468,13601,13736,13869,14002,14100,14201,14302,14400,14501,14602,14703,14800,15003,15202,15302,15401,15500,15601,15700,15800,15904,16000,16134,16267,16400,16500,16601,16702,16804,16933,17066,17199,17300,17399,17501,17600,17732,17865,17998,18131,18264,18397,18499,18600,18699,18800,18880,18960,19042,19122,19200,19335,19468,19601,19700,19802,19900,20000,20101,20200,20303,20400,20501,20602,20700,20804,20900,21002,21103,21204,21300,21400,21505,21600,21702,21800,21900,22000,22080,22161,22240,22321,22400,22480,22561,22642,22719,22800,22902,23001,23102,23200,23280,23361,23442,23520,23600,23680,23762,23841,23922,24002,24080,24163,24242,24320,24402,24472,24550,24631,24691,24752,24811,24871,24930,24992,25051,25113,25172,25223,25270,25320,25371,25422,25473,25523,25573,25620,25673,25724,25762,25802,25833]

const TANK_10M3 = [35,49,66,86,107,130,155,181,209,238,268,299,331,365,399,435,471,508,546,585,625,666,707,749,792,835,880,924,970,1016,1063,1110,1158,1206,1255,1305,1355,1406,1457,1508,1560,1613,1666,1719,1773,1827,1882,1937,1993,2048,2105,2161,2218,2276,2333,2391,2450,2508,2567,2626,2686,2746,2806,2866,2927,2988,3049,3110,3172,3234,3296,3358,3421,3483,3546,3609,3673,3736,3800,3863,3927,3991,4056,4120,4185,4249,4314,4379,4444,4509,4574,4640,4705,4770,4836,4902,4967,5033,5099,5165,5231,5296,5362,5428,5494,5560,5627,5693,5759,5825,5891,5957,6023,6089,6155,6220,6286,6352,6418,6484,6549,6615,6680,6746,6811,6876,6941,7006,7071,7136,7200,7265,7329,7394,7458,7522,7585,7649,7712,7776,7839,7902,7964,8027,8089,8151,8213,8274,8336,8397,8458,8518,8579,8639,8699,8758,8817,8876,8935,8993,9051,9109,9166,9223,9280,9336,9392,9447,9502,9557,9611,9665,9718,9771,9824,9876,9927,9978,10029,10079,10128,10177,10226,10274,10321,10367,10414,10459,10504,10548,10591,10634]

const TANK_8M3 = [0,48,99,151,202,253,300,351,402,440,481,522,560,601,642,681,725,762,800,839,881,922,960,1000,1039,1081,1122,1161,1200,1249,1300,1352,1400,1441,1482,1520,1563,1600,1640,1682,1720,1766,1800,1840,1882,1921,1960,2010,2052,2103,2147,2189,2210,2251,2294,2330,2378,2413,2456,2498,2531,2579,2611,2666,2712,2777,2810,2851,2892,2929,2960,3010,3052,3094,3130,3175,3213,3253,3296,3333,3375,3412,3463,3511,3566,3610,3650,3692,3731,3772,3811,3853,3892,3930,3972,4011,4050,4092,4130,4174,4210,4252,4293,4330,4375,4413,4453,4490,4530,4575,4610,4662,4712,4760,4810,4850,4891,4932,4970,5012,5050,5091,5132,5173,5212,5250,5291,5332,5374,5412,5452,5493,5532,5570,5611,5651,5692,5731,5770,5811,5861,5912,5961,6012,6050,6092,6131,6170,6212,6251,6290,6331,6372,6411,6450,6490,6531,6572,6611,6652,6690,6731,6770,6813,6850,6891,6930,6972,7012,7050,7092,7132,7170,7212,7288,7322,7360,7402,7442,7482,7522,7562,7602,7640,7680,7722,7761,7802,7842,7882,7922,7965,8005,8046,8085,8125,8165,8205,8243,8280]

function cmToLiters(cm, tank) {
  const tables = { '25': TANK_25M3, '10': TANK_10M3, '8': TANK_8M3 }
  const t = tables[tank]
  if (!t) return 0
  const idx = Math.floor(parseFloat(cm) || 0)
  if (idx < 0) return 0
  if (idx >= t.length) return t[t.length - 1]
  return t[idx]
}

/* ════════════════════════════════════════════════
   СМЕНЫ
════════════════════════════════════════════════ */
function PageShifts() {
  const [shifts, setShifts] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')
  const [selectedShift, setSelectedShift] = useState(null)
  const [shiftSales, setShiftSales] = useState([])
  const [shiftLoading, setShiftLoading] = useState(false)

  useEffect(() => { load() }, [])

  async function load() {
    setLoading(true)
    try {
      const { data } = await supabase.from('azs_shift').select('*').order('ShiftKey', { ascending: false }).limit(200)
      setShifts(data || [])
    } catch (e) { console.error(e) }
    setLoading(false)
  }

  async function openShift(shift) {
    setSelectedShift(shift)
    setShiftLoading(true)
    try {
      const { data } = await supabase.from('azs_selling')
        .select('*')
        .gte('TransactionDatetime', shift.DatetimeShiftBegin)
        .lte('TransactionDatetime', shift.DatetimeShiftEnd || new Date().toISOString())
        .order('TransactionDatetime')
      setShiftSales(data || [])
    } catch (e) { console.error(e) }
    setShiftLoading(false)
  }

  const filtered = shifts.filter(s => {
    if (search && !(s.OperatorName || '').toLowerCase().includes(search.toLowerCase()) && !String(s.ShiftKey).includes(search)) return false
    if (statusFilter === 'open' && s.DatetimeShiftEnd) return false
    if (statusFilter === 'closed' && !s.DatetimeShiftEnd) return false
    const d = s.DatetimeShiftBegin?.slice(0,10)
    if (dateFrom && d < dateFrom) return false
    if (dateTo && d > dateTo) return false
    return true
  })

  const stats = {
    total: filtered.length,
    open: filtered.filter(s => !s.DatetimeShiftEnd).length,
    closed: filtered.filter(s => s.DatetimeShiftEnd).length,
    operators: new Set(filtered.map(s => s.OperatorName).filter(Boolean)).size,
  }

  return (
    <div>
      <PageHeader
        title="Смены"
        subtitle={`Всего ${stats.total} · Открытых ${stats.open} · Закрытых ${stats.closed}`}
        actions={
          <>
            <Btn sm outlined onClick={load}>↻ Обновить</Btn>
            <Btn sm>+ Открыть смену</Btn>
          </>
        }
      />

      <div style={{ padding: '20px 24px' }}>
        {/* KPI */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '12px', marginBottom: '20px' }}>
          <Stat label="Всего смен"     value={stats.total}     unit="за период" color={C.primary} icon="⟳" />
          <Stat label="Открытых"        value={stats.open}      unit="в работе"  color={C.amber}   icon="●" />
          <Stat label="Закрытых"        value={stats.closed}    unit="завершены" color={C.green}   icon="✓" />
          <Stat label="Операторов"      value={stats.operators} unit="уникальных" color={C.blue}    icon="◇" />
        </div>

        {/* Фильтры */}
        <Card p="14px 16px">
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <input type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="🔍 Поиск по № или оператору..."
              style={{ flex: 1, minWidth: '200px', background: C.input, border: `1px solid ${C.border}`, borderRadius: '7px', padding: '8px 12px', color: C.text, fontSize: '13px', outline: 'none', fontFamily: 'inherit' }}
            />
            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
              style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '7px 28px 7px 12px', fontSize: '13px', color: C.text, outline: 'none', cursor: 'pointer', appearance: 'none',
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%239ca3af' stroke-width='1.5' fill='none'/%3E%3C/svg%3E")`,
                backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center' }}>
              <option value="">Все статусы</option>
              <option value="open">Открытые</option>
              <option value="closed">Закрытые</option>
            </select>
            <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
              style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '7px 12px', fontSize: '13px', color: C.text, outline: 'none', fontFamily: 'inherit' }} />
            <span style={{ color: C.muted }}>—</span>
            <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
              style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '7px 12px', fontSize: '13px', color: C.text, outline: 'none', fontFamily: 'inherit' }} />
            <Btn sm outlined onClick={() => { setSearch(''); setStatusFilter(''); setDateFrom(''); setDateTo('') }}>Сброс</Btn>
          </div>
        </Card>

        <div style={{ height: '14px' }} />

        {/* Таблица */}
        <Card p="0">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: '#fafbfc' }}>
                {['№ Смены','Дата начала','Дата конца','Длит.','Оператор','Статус',''].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '11px 16px', fontSize: '11px', color: C.muted, fontWeight: 500, letterSpacing: '.3px', textTransform: 'uppercase', borderBottom: `1px solid ${C.border}` }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={7} style={{ textAlign: 'center', padding: '40px', color: C.muted }}>Загрузка...</td></tr>}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '40px', color: C.muted }}>Нет смен по фильтру</td></tr>
              )}
              {filtered.map(s => {
                const start = new Date(s.DatetimeShiftBegin)
                const end = s.DatetimeShiftEnd ? new Date(s.DatetimeShiftEnd) : null
                const dur = end ? Math.round((end - start) / 3600000) + 'ч' : '—'
                return (
                  <tr key={s.ShiftKey} style={{ borderBottom: `1px solid ${C.divider}`, cursor: 'pointer' }}
                    onClick={() => openShift(s)}
                    onMouseEnter={e => e.currentTarget.style.background = '#fafbfc'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <td style={{ padding: '12px 16px', color: C.primary, fontWeight: 700 }}>#{s.ShiftKey}</td>
                    <td style={{ padding: '12px 16px', color: C.text2 }}>{s.DatetimeShiftBegin?.slice(0,16).replace('T',' ')}</td>
                    <td style={{ padding: '12px 16px', color: C.text2 }}>{end ? s.DatetimeShiftEnd.slice(0,16).replace('T',' ') : '—'}</td>
                    <td style={{ padding: '12px 16px', color: C.muted }}>{dur}</td>
                    <td style={{ padding: '12px 16px', color: C.text }}>{s.OperatorName || '—'}</td>
                    <td style={{ padding: '12px 16px' }}>
                      <Tag color={end ? C.green : C.amber} sm>● {end ? 'Закрыта' : 'Открыта'}</Tag>
                    </td>
                    <td style={{ padding: '12px 16px', color: C.muted, textAlign: 'right' }}>→</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Card>
      </div>

      {/* Модалка детали смены */}
      {selectedShift && (
        <Modal title={`Смена #${selectedShift.ShiftKey}`} onClose={() => { setSelectedShift(null); setShiftSales([]) }} size="lg">
          {shiftLoading ? (
            <div style={{ textAlign: 'center', padding: '40px', color: C.muted }}>Загрузка...</div>
          ) : (
            <ShiftDetails shift={selectedShift} sales={shiftSales} />
          )}
        </Modal>
      )}
    </div>
  )
}

function ShiftDetails({ shift, sales }) {
  const totals = sales.reduce((acc, s) => {
    const f = fixFuel(s.FuelName)
    const v = parseFloat(s.Volume || 0)
    const c = parseFloat(s.ShopCost || 0)
    acc.rev += c
    acc.vol += v
    acc.cnt += 1
    if (!acc.byFuel[f]) acc.byFuel[f] = { vol: 0, rev: 0, cnt: 0 }
    acc.byFuel[f].vol += v
    acc.byFuel[f].rev += c
    acc.byFuel[f].cnt += 1
    const p = { 1:'Наличные', 2:'Карта', 3:'Безнал', 4:'Талон' }[s.BasePaymentTypeKey] || 'Другое'
    acc.byPay[p] = (acc.byPay[p] || 0) + c
    return acc
  }, { rev: 0, vol: 0, cnt: 0, byFuel: {}, byPay: {} })

  const start = new Date(shift.DatetimeShiftBegin)
  const end = shift.DatetimeShiftEnd ? new Date(shift.DatetimeShiftEnd) : null
  const dur = end ? Math.round((end - start) / 3600000 * 10) / 10 + ' ч' : 'в работе'

  return (
    <div>
      {/* Header info */}
      <div style={{ background: C.input, borderRadius: '8px', padding: '14px', marginBottom: '16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '12px' }}>
          <div>
            <div style={{ fontSize: '10px', color: C.muted, textTransform: 'uppercase', marginBottom: '3px' }}>Оператор</div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: C.text }}>{shift.OperatorName || '—'}</div>
          </div>
          <div>
            <div style={{ fontSize: '10px', color: C.muted, textTransform: 'uppercase', marginBottom: '3px' }}>Начало</div>
            <div style={{ fontSize: '13px', color: C.text }}>{shift.DatetimeShiftBegin?.slice(0,16).replace('T',' ')}</div>
          </div>
          <div>
            <div style={{ fontSize: '10px', color: C.muted, textTransform: 'uppercase', marginBottom: '3px' }}>Конец</div>
            <div style={{ fontSize: '13px', color: C.text }}>{end ? shift.DatetimeShiftEnd.slice(0,16).replace('T',' ') : '—'}</div>
          </div>
          <div>
            <div style={{ fontSize: '10px', color: C.muted, textTransform: 'uppercase', marginBottom: '3px' }}>Длительность</div>
            <div style={{ fontSize: '13px', fontWeight: 600, color: C.primary }}>{dur}</div>
          </div>
        </div>
      </div>

      {/* KPI */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '10px', marginBottom: '16px' }}>
        <div style={{ background: C.primary + '10', border: `1px solid ${C.primary}30`, borderRadius: '8px', padding: '12px' }}>
          <div style={{ fontSize: '10px', color: C.muted, textTransform: 'uppercase', marginBottom: '4px' }}>Выручка</div>
          <div style={{ fontSize: '20px', fontWeight: 700, color: C.primary }}>{fk(totals.rev)} сом</div>
        </div>
        <div style={{ background: C.green + '10', border: `1px solid ${C.green}30`, borderRadius: '8px', padding: '12px' }}>
          <div style={{ fontSize: '10px', color: C.muted, textTransform: 'uppercase', marginBottom: '4px' }}>Объём</div>
          <div style={{ fontSize: '20px', fontWeight: 700, color: C.green }}>{totals.vol.toFixed(1)} л</div>
        </div>
        <div style={{ background: C.amber + '10', border: `1px solid ${C.amber}30`, borderRadius: '8px', padding: '12px' }}>
          <div style={{ fontSize: '10px', color: C.muted, textTransform: 'uppercase', marginBottom: '4px' }}>Чеков</div>
          <div style={{ fontSize: '20px', fontWeight: 700, color: C.amber }}>{totals.cnt}</div>
        </div>
      </div>

      {/* По топливу */}
      <div style={{ marginBottom: '16px' }}>
        <div style={{ fontSize: '12px', fontWeight: 600, color: C.text, marginBottom: '10px' }}>Продажи по топливу</div>
        <div style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: '8px', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
            <thead>
              <tr style={{ background: '#fafbfc' }}>
                <th style={{ textAlign: 'left', padding: '8px 12px', fontSize: '10px', color: C.muted, textTransform: 'uppercase', letterSpacing: '.3px', borderBottom: `1px solid ${C.divider}` }}>Топливо</th>
                <th style={{ textAlign: 'right', padding: '8px 12px', fontSize: '10px', color: C.muted, textTransform: 'uppercase', letterSpacing: '.3px', borderBottom: `1px solid ${C.divider}` }}>Литры</th>
                <th style={{ textAlign: 'right', padding: '8px 12px', fontSize: '10px', color: C.muted, textTransform: 'uppercase', letterSpacing: '.3px', borderBottom: `1px solid ${C.divider}` }}>Чеков</th>
                <th style={{ textAlign: 'right', padding: '8px 12px', fontSize: '10px', color: C.muted, textTransform: 'uppercase', letterSpacing: '.3px', borderBottom: `1px solid ${C.divider}` }}>Выручка</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(totals.byFuel).map(([f, t]) => {
                const c = { 'АИ-92': C.primary, 'АИ-95': C.green, 'ДТ': C.amber }[f] || C.muted
                return (
                  <tr key={f} style={{ borderBottom: `1px solid ${C.divider}` }}>
                    <td style={{ padding: '9px 12px' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: c }} />
                        <span style={{ color: c, fontWeight: 600 }}>{f}</span>
                      </span>
                    </td>
                    <td style={{ padding: '9px 12px', textAlign: 'right', color: C.text2 }}>{t.vol.toFixed(2)} л</td>
                    <td style={{ padding: '9px 12px', textAlign: 'right', color: C.muted }}>{t.cnt}</td>
                    <td style={{ padding: '9px 12px', textAlign: 'right', color: C.text, fontWeight: 600 }}>{fk(t.rev)} сом</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Способы оплаты */}
      <div>
        <div style={{ fontSize: '12px', fontWeight: 600, color: C.text, marginBottom: '10px' }}>Способы оплаты</div>
        {Object.entries(totals.byPay).map(([p, v], i) => {
          const pct = totals.rev > 0 ? Math.round(v/totals.rev*100) : 0
          const colors = [C.primary, C.green, C.amber, C.purple]
          return (
            <div key={p} style={{ marginBottom: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '4px' }}>
                <span style={{ color: C.text2 }}>{p}</span>
                <span style={{ fontWeight: 600, color: C.text }}>{fk(v)} сом · {pct}%</span>
              </div>
              <div style={{ height: '5px', background: '#f3f4f6', borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: pct+'%', background: colors[i] || C.primary }} />
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════
   ПРОДАЖИ
════════════════════════════════════════════════ */
function PageSales() {
  const [sales, setSales] = useState([])
  const [loading, setLoading] = useState(true)
  const [fuel, setFuel] = useState('')
  const [pay, setPay] = useState('')
  const [search, setSearch] = useState('')
  const [dateFrom, setDateFrom] = useState(todayISO())
  const [dateTo, setDateTo] = useState(todayISO())
  const [page, setPage] = useState(1)
  const PER_PAGE = 50

  useEffect(() => { load() }, [dateFrom, dateTo])

  async function load() {
    setLoading(true)
    try {
      const { data } = await supabase.from('azs_selling')
        .select('*')
        .gte('TransactionDatetime', dateFrom + 'T00:00:00')
        .lte('TransactionDatetime', dateTo + 'T23:59:59')
        .order('TransactionDatetime', { ascending: false })
      setSales(data || [])
      setPage(1)
    } catch (e) { console.error(e) }
    setLoading(false)
  }

  const filtered = sales.filter(s => {
    if (fuel && fixFuel(s.FuelName) !== fuel) return false
    if (pay && String(s.BasePaymentTypeKey) !== pay) return false
    if (search) {
      const q = search.toLowerCase()
      if (!String(s.OperatorName || '').toLowerCase().includes(q) && !String(s.ShiftKey || '').includes(q)) return false
    }
    return true
  })

  const totalRev = filtered.reduce((a,s) => a + parseFloat(s.ShopCost||0), 0)
  const totalVol = filtered.reduce((a,s) => a + parseFloat(s.Volume||0), 0)
  const avgCheck = filtered.length > 0 ? totalRev / filtered.length : 0

  const fuelStats = {}
  filtered.forEach(s => {
    const f = fixFuel(s.FuelName)
    if (!fuelStats[f]) fuelStats[f] = { vol: 0, rev: 0, cnt: 0 }
    fuelStats[f].vol += parseFloat(s.Volume || 0)
    fuelStats[f].rev += parseFloat(s.ShopCost || 0)
    fuelStats[f].cnt += 1
  })

  const totalPages = Math.ceil(filtered.length / PER_PAGE)
  const pageData = filtered.slice((page-1) * PER_PAGE, page * PER_PAGE)

  function exportCsv() {
    const rows = [['Время','Топливо','Литры','Цена','Сумма','Оплата','Оператор','Смена']]
    filtered.forEach(s => {
      rows.push([
        s.TransactionDatetime?.slice(0,19).replace('T',' '),
        fixFuel(s.FuelName),
        parseFloat(s.Volume||0).toFixed(2),
        parseFloat(s.PersonPrice||0).toFixed(2),
        parseFloat(s.ShopCost||0).toFixed(2),
        ({ 1:'Наличные', 2:'Карта', 3:'Безнал', 4:'Талон' })[s.BasePaymentTypeKey] || '—',
        s.OperatorName || '',
        s.ShiftKey || ''
      ])
    })
    const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n')
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `sales_${dateFrom}_${dateTo}.csv`
    a.click()
  }

  return (
    <div>
      <PageHeader
        title="Продажи"
        subtitle={loading ? 'Загрузка...' : `${filtered.length} транзакций · ${fk(totalRev)} сом · ${fk(totalVol)} л`}
        actions={
          <>
            <Btn sm outlined onClick={load}>↻</Btn>
            <Btn sm outlined onClick={exportCsv}>↓ Экспорт CSV</Btn>
          </>
        }
      />

      <div style={{ padding: '20px 24px' }}>
        {/* KPI */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '12px', marginBottom: '20px' }}>
          <Stat label="Выручка"     value={fk(totalRev)+' сом'} unit="за период" color={C.primary} icon="💰" />
          <Stat label="Объём"        value={totalVol.toFixed(1)+' л'} unit="литров" color={C.green} icon="⛽" />
          <Stat label="Чеков"        value={filtered.length} unit="транзакций" color={C.amber} icon="🧾" />
          <Stat label="Средний чек"  value={fk(avgCheck)+' сом'} unit="на 1 чек" color={C.purple} icon="📊" />
        </div>

        {/* По топливу */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '12px', marginBottom: '20px' }}>
          {['АИ-92','АИ-95','ДТ'].map(f => {
            const t = fuelStats[f] || { vol: 0, rev: 0, cnt: 0 }
            const c = { 'АИ-92': C.primary, 'АИ-95': C.green, 'ДТ': C.amber }[f]
            return (
              <div key={f} style={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: '10px', padding: '16px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: c }} />
                    <span style={{ fontSize: '13px', fontWeight: 600, color: C.text }}>{f}</span>
                  </div>
                  <span style={{ fontSize: '11px', color: C.muted }}>{t.cnt} чек</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                  <div>
                    <div style={{ fontSize: '11px', color: C.muted, marginBottom: '2px' }}>Литров</div>
                    <div style={{ fontSize: '15px', fontWeight: 700, color: C.text }}>{t.vol.toFixed(1)}</div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '11px', color: C.muted, marginBottom: '2px' }}>Выручка</div>
                    <div style={{ fontSize: '15px', fontWeight: 700, color: c }}>{fk(t.rev)} сом</div>
                  </div>
                </div>
              </div>
            )
          })}
        </div>

        {/* Фильтры */}
        <Card p="14px 16px">
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <input type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="🔍 Поиск..."
              style={{ flex: 1, minWidth: '180px', background: C.input, border: `1px solid ${C.border}`, borderRadius: '7px', padding: '8px 12px', color: C.text, fontSize: '13px', outline: 'none', fontFamily: 'inherit' }}
            />
            <select value={fuel} onChange={e => setFuel(e.target.value)}
              style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '7px 28px 7px 12px', fontSize: '13px', color: C.text, outline: 'none', cursor: 'pointer', appearance: 'none',
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%239ca3af' stroke-width='1.5' fill='none'/%3E%3C/svg%3E")`,
                backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center' }}>
              <option value="">Все виды</option>
              <option>АИ-92</option><option>АИ-95</option><option>ДТ</option>
            </select>
            <select value={pay} onChange={e => setPay(e.target.value)}
              style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '7px 28px 7px 12px', fontSize: '13px', color: C.text, outline: 'none', cursor: 'pointer', appearance: 'none',
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%239ca3af' stroke-width='1.5' fill='none'/%3E%3C/svg%3E")`,
                backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center' }}>
              <option value="">Все оплаты</option>
              <option value="1">Наличные</option><option value="2">Карта</option>
              <option value="3">Безнал</option><option value="4">Талон</option>
            </select>
            <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
              style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '7px 12px', fontSize: '13px', color: C.text, outline: 'none', fontFamily: 'inherit' }} />
            <span style={{ color: C.muted }}>—</span>
            <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
              style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '7px 12px', fontSize: '13px', color: C.text, outline: 'none', fontFamily: 'inherit' }} />
            <Btn sm outlined onClick={() => { setFuel(''); setPay(''); setSearch(''); setDateFrom(todayISO()); setDateTo(todayISO()) }}>Сброс</Btn>
          </div>
        </Card>

        <div style={{ height: '14px' }} />

        {/* Таблица */}
        <Card p="0">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
            <thead>
              <tr style={{ background: '#fafbfc' }}>
                {['Время','Смена','ТРК','Топливо','Литры','Цена','Сумма','Оплата','Оператор'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '10px 14px', fontSize: '10px', color: C.muted, fontWeight: 500, letterSpacing: '.3px', textTransform: 'uppercase', borderBottom: `1px solid ${C.border}` }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={9} style={{ textAlign: 'center', padding: '40px', color: C.muted }}>Загрузка...</td></tr>}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: '40px', color: C.muted }}>Нет продаж</td></tr>
              )}
              {pageData.map((s, i) => {
                const f = fixFuel(s.FuelName)
                const c = { 'АИ-92': C.primary, 'АИ-95': C.green, 'ДТ': C.amber }[f] || C.muted
                const p = ({ 1:'Нал', 2:'Карта', 3:'Безнал', 4:'Талон' })[s.BasePaymentTypeKey] || '—'
                return (
                  <tr key={i} style={{ borderBottom: `1px solid ${C.divider}` }}>
                    <td style={{ padding: '9px 14px', color: C.text2 }}>{s.TransactionDatetime?.slice(0,16).replace('T',' ')}</td>
                    <td style={{ padding: '9px 14px', color: C.primary, fontWeight: 600 }}>#{s.ShiftKey || '—'}</td>
                    <td style={{ padding: '9px 14px', color: C.muted }}>{s.TrkNumber || '—'}</td>
                    <td style={{ padding: '9px 14px' }}><Tag color={c} sm>{f}</Tag></td>
                    <td style={{ padding: '9px 14px', color: C.text2 }}>{parseFloat(s.Volume||0).toFixed(2)} л</td>
                    <td style={{ padding: '9px 14px', color: C.muted }}>{parseFloat(s.PersonPrice||0).toFixed(1)}</td>
                    <td style={{ padding: '9px 14px', color: C.text, fontWeight: 600 }}>{fk(s.ShopCost)} сом</td>
                    <td style={{ padding: '9px 14px', color: C.text2 }}>{p}</td>
                    <td style={{ padding: '9px 14px', color: C.muted }}>{s.OperatorName || '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>

          {/* Пагинация */}
          {totalPages > 1 && (
            <div style={{ padding: '12px 16px', borderTop: `1px solid ${C.divider}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ fontSize: '12px', color: C.muted }}>
                Стр {page} из {totalPages} · {filtered.length} записей
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <Btn sm outlined disabled={page === 1} onClick={() => setPage(page - 1)}>← Назад</Btn>
                <Btn sm outlined disabled={page === totalPages} onClick={() => setPage(page + 1)}>Вперёд →</Btn>
              </div>
            </div>
          )}
        </Card>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════
   ПОСТУПЛЕНИЕ ТОПЛИВА (заглушка пока — следующий этап)
════════════════════════════════════════════════ */
const PageFuelSupply = () => <PageStub title="Поступление топлива" subtitle="Накладные с плотностью и температурой" icon="🚛" />
const PageTanks      = () => <PageStub title="Резервуары"          subtitle="Остатки в ёмкостях АЗС" icon="⊖" />
const PageProducts       = () => <PageStub title="Товары"            subtitle="Каталог товаров магазина" icon="⊞" />
const PageStockArrival   = () => <PageStub title="Приход товаров"    subtitle="Поступления в магазин" icon="↓" />
const PageStock          = () => <PageStub title="Остатки"           subtitle="Складской учёт" icon="⊟" />
const PageFinance        = () => <PageStub title="Движение денег"    subtitle="Журнал транзакций" icon="₽" />
const PageAccounts       = () => <PageStub title="Счета"             subtitle="Управление счетами" icon="⊜" />
const PageReportPL       = () => <PageStub title="P&L отчёт"         subtitle="Прибыль и убытки" icon="⊿" />
const PageReportCF       = () => <PageStub title="Cashflow"          subtitle="Движение денежных средств" icon="⥃" />
const PageCashier        = () => <PageStub title="Касса"             subtitle="Интерфейс кассира" icon="⊞" />
const PageCounterparties = () => <PageStub title="Контрагенты"       subtitle="Поставщики и клиенты" icon="◯" />
const PageHandbook       = () => <PageStub title="Справочник"        subtitle="Категории и настройки" icon="☷" />
const PageUsers          = () => <PageStub title="Пользователи"      subtitle="Сотрудники и роли" icon="◇" />
const PageSettings       = () => <PageStub title="Настройки"         subtitle="Параметры системы" icon="⚙" />
const PageShop           = () => <PageStub title="Магазин"           subtitle="Продажи магазина" icon="🛒" />
const PageMyReport       = () => <PageStub title="Мой отчёт"         subtitle="Отчёт по смене" icon="⊟" />