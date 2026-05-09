import { useState, useEffect, useRef } from 'react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import { BarChart, Bar, LineChart, Line, AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, CartesianGrid } from 'recharts'
import Products from './Products'
import Finance from './Finance'
import Reports from './Reports'
import Shifts from './Shifts'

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
        { id: 'shifts',       icon: '⟳',  label: 'Смены' },
        { id: 'sales',        icon: '⛽', label: 'Продажи' },
        { id: 'fuel-supply',  icon: '🚛', label: 'Поступление топлива' },
        { id: 'tanks',        icon: '⊖',  label: 'Резервуары' },
        { id: 'calibrations', icon: '🔧', label: 'Поверки' },
      ],
    },

    {
      group: 'Финансы',
      items: [
        { id: 'finance',     icon: '₽',  label: 'Движение денег' },
        { id: 'accounts',    icon: '⊜',  label: 'Счета' },
        { id: 'reports-pl',  icon: '⊿',  label: 'P&L' },
        { id: 'reports-cf',  icon: '⥃',  label: 'Cashflow' },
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
      { id: 'dashboard', icon: '◫', label: 'Главная' },
      { id: 'cashier',   icon: '📝', label: 'Сдать отчёт' },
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

/* ════════════════════════════════════════════════
   API — РАБОТА С SUPABASE
════════════════════════════════════════════════ */
const API = {
  
  // Поверки
    async getCalibrations(filters = {}) {
      let q = supabase.from('pitstop_calibrations').select('*').order('date', { ascending: false }).order('created_at', { ascending: false })
      if (filters.dateFrom) q = q.gte('date', filters.dateFrom)
      if (filters.dateTo)   q = q.lte('date', filters.dateTo)
      if (filters.shift_id) q = q.eq('shift_id', filters.shift_id)
      if (filters.fuel)     q = q.eq('fuel', filters.fuel)
      const { data } = await q
      return data || []
    },
    async addCalibration(item) {
      const { data, error } = await supabase.from('pitstop_calibrations').insert(item).select().single()
      if (error) console.error('addCalibration:', error)
      return data
    },
    async deleteCalibration(id) {
      await supabase.from('pitstop_calibrations').delete().eq('id', id)
    },
  // Cashflow
  async getCashflow(filters = {}) {
    let q = supabase.from('pitstop_cashflow').select('*').order('date', { ascending: false }).order('time', { ascending: false })
    if (filters.dateFrom) q = q.gte('date', filters.dateFrom)
    if (filters.dateTo)   q = q.lte('date', filters.dateTo)
    if (filters.type)     q = q.eq('type', filters.type)
    if (filters.shift_id) q = q.eq('shift_id', filters.shift_id)
    const { data } = await q
    return data || []
  },
  async addCashflow(item) {
    const { data, error } = await supabase.from('pitstop_cashflow').insert(item).select().single()
    if (error) console.error('addCashflow:', error)
    return data
  },
  async updateCashflow(id, item) {
    const { data } = await supabase.from('pitstop_cashflow').update(item).eq('id', id).select().single()
    return data
  },
  async deleteCashflow(id) {
    await supabase.from('pitstop_cashflow').delete().eq('id', id)
  },

  // Поступления топлива
  async getFuelSupplies(filters = {}) {
    let q = supabase.from('pitstop_fuel_supply').select('*').order('date', { ascending: false })
    if (filters.dateFrom) q = q.gte('date', filters.dateFrom)
    if (filters.dateTo)   q = q.lte('date', filters.dateTo)
    if (filters.fuel)     q = q.eq('fuel', filters.fuel)
    const { data } = await q
    return data || []
  },
  async addFuelSupply(item) {
    const { data } = await supabase.from('pitstop_fuel_supply').insert(item).select().single()
    return data
  },
  async deleteFuelSupply(id) {
    await supabase.from('pitstop_fuel_supply').delete().eq('id', id)
  },

  // Авансы
  async getAdvances(filters = {}) {
    let q = supabase.from('pitstop_advances').select('*').order('date', { ascending: false })
    if (filters.cashier)  q = q.eq('cashier', filters.cashier)
    if (filters.dateFrom) q = q.gte('date', filters.dateFrom)
    if (filters.dateTo)   q = q.lte('date', filters.dateTo)
    if (filters.shift_id) q = q.eq('shift_id', filters.shift_id)
    const { data } = await q
    return data || []
  },
  async addAdvance(item) {
    const { data } = await supabase.from('pitstop_advances').insert(item).select().single()
    return data
  },
  async deleteAdvance(id) {
    await supabase.from('pitstop_advances').delete().eq('id', id)
  },

  // Недостачи
  async getShortages(filters = {}) {
    let q = supabase.from('pitstop_shortages').select('*').order('date', { ascending: false })
    if (filters.cashier)  q = q.eq('cashier', filters.cashier)
    if (filters.dateFrom) q = q.gte('date', filters.dateFrom)
    if (filters.dateTo)   q = q.lte('date', filters.dateTo)
    if (filters.shift_id) q = q.eq('shift_id', filters.shift_id)
    const { data } = await q
    return data || []
  },
  async addShortage(item) {
    const { data } = await supabase.from('pitstop_shortages').insert(item).select().single()
    return data
  },
  async deleteShortage(id) {
    await supabase.from('pitstop_shortages').delete().eq('id', id)
  },

  // Сменные отчёты
  async getShiftReport(shift_id) {
    const { data } = await supabase.from('pitstop_shift_reports').select('*').eq('shift_id', shift_id).maybeSingle()
    return data
  },
  async getShiftReports(filters = {}) {
    let q = supabase.from('pitstop_shift_reports').select('*').order('date', { ascending: false })
    if (filters.cashier)  q = q.eq('cashier', filters.cashier)
    if (filters.dateFrom) q = q.gte('date', filters.dateFrom)
    if (filters.dateTo)   q = q.lte('date', filters.dateTo)
    const { data } = await q
    return data || []
  },
  async upsertShiftReport(item) {
    const { data, error } = await supabase.from('pitstop_shift_reports')
      .upsert(item, { onConflict: 'shift_id' })
      .select().single()
    if (error) console.error('upsertShiftReport:', error)
    return data
  },

  // Настройки
  async getSettings() {
    const { data } = await supabase.from('pitstop_settings').select('*')
    const obj = {}
    ;(data || []).forEach(s => obj[s.key] = s.value)
    return obj
  },
  async setSetting(key, value) {
    await supabase.from('pitstop_settings').upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: 'key' })
  },

  // Контрагенты
  async getCounterparties() {
    const { data } = await supabase.from('pitstop_counterparties').select('*').eq('active', true).order('name')
    return data || []
  },
  async addCounterparty(item) {
    const { data } = await supabase.from('pitstop_counterparties').insert(item).select().single()
    return data
  },
  async updateCounterparty(id, item) {
    const { data } = await supabase.from('pitstop_counterparties').update(item).eq('id', id).select().single()
    return data
  },
  async deleteCounterparty(id) {
    await supabase.from('pitstop_counterparties').delete().eq('id', id)
  },

  // Категории
  async getCategories() {
    const { data } = await supabase.from('pitstop_categories').select('*').eq('active', true).order('sort_order')
    return data || []
  },

  // Счета
  async getAccounts() {
    const { data } = await supabase.from('pitstop_accounts').select('*').eq('active', true).order('sort_order')
    return data || []
  },
  async updateAccountBalance(id, balance) {
    await supabase.from('pitstop_accounts').update({ balance }).eq('id', id)
  },

  // Замеры резервуаров
  async getTankMeasurements(filters = {}) {
    let q = supabase.from('pitstop_tank_measurements').select('*').order('created_at', { ascending: false })
    if (filters.tank_id) q = q.eq('tank_id', filters.tank_id)
    if (filters.limit)   q = q.limit(filters.limit)
    const { data } = await q
    return data || []
  },
  async addTankMeasurement(item) {
    const { data } = await supabase.from('pitstop_tank_measurements').insert(item).select().single()
    return data
  },

  // Расчёт литров по показаниям ТРК из azs_shift
  async getShiftLiters(shift_id) {
    // Получаем balance до и после смены для всех топлив
    try {
      const { data: balances } = await supabase.from('azs_balance')
        .select('*')
        .eq('ShiftKey', shift_id)
      return balances || []
    } catch (e) {
      console.error('getShiftLiters:', e)
      return []
    }
  },

  // Получить продажи смены из azs_selling
  async getShiftSales(shift_id) {
    const { data } = await supabase.from('azs_selling')
      .select('*')
      .eq('ShiftKey', shift_id)
      .order('TransactionDatetime')
    return data || []
  },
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
      {page === 'dashboard'      && (user?.role === 'cashier' ? <PageCashierDashboard /> : <PageDashboard setPage={setPage} />)}
      {page === 'shifts'         && <PageShifts />}
      {page === 'sales'          && <PageSales />}
      {page === 'fuel-supply'    && <PageFuelSupply />}
      {page === 'tanks'          && <PageTanks />}
      {page === 'finance'        && <PageFinance />}
      {page === 'accounts'       && <PageAccounts />}
      {page === 'reports-pl'     && <PageReportPL />}
      {page === 'reports-cf'     && <PageReportCF />}
      {page === 'calibrations'   && <PageCalibrations />}
      {page === 'cashier'        && (user?.role === 'cashier' ? <PageShiftSubmit /> : <PageCashier />)}
      {page === 'counterparties' && <PageCounterparties />}
      {page === 'handbook'       && <PageHandbook />}
      {page === 'users'          && <PageUsers />}
      {page === 'settings'       && <PageSettings />}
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
   КАТЕГОРИИ И СЧЕТА (потом из справочника / БД)
════════════════════════════════════════════════ */
const INC_CATS = [
  { name: '⛽ Выручка топливо',  color: C.primary },
  { name: '🛒 Выручка магазин',  color: C.green },
  { name: '💳 Безнал',           color: C.blue },
  { name: '🏦 Инкассация',        color: C.purple },
  { name: '📥 Прочий приход',     color: C.teal },
]

const EXP_CATS = [
  { name: '🧹 Уборка',            color: C.muted },
  { name: '🔧 Ремонт',            color: C.red },
  { name: '💡 Коммунальные',      color: C.amber },
  { name: '🚗 Транспорт',         color: C.blue },
  { name: '🍕 Питание',           color: C.green },
  { name: '📦 Материалы',         color: C.purple },
  { name: '👷 Зарплата',          color: '#f97316' },
  { name: '⛽ Закуп топлива',     color: C.primary },
  { name: '🧾 Налоги',             color: '#dc2626' },
  { name: '📋 Другое',             color: C.muted },
]

const ACCOUNTS = [
  { id: 1, name: 'Касса (нал)',    icon: '💵', balance: 124125, color: C.green,   type: 'cash' },
  { id: 2, name: 'Р/С МБизнес',    icon: '🏦', balance: 694349, color: C.blue,    type: 'bank' },
  { id: 3, name: 'МБанк личный',   icon: '💳', balance: 5138,   color: C.purple,  type: 'card' },
  { id: 4, name: 'Optima Bank',    icon: '🏧', balance: 0,      color: C.amber,   type: 'bank' },
]

/* ════════════════════════════════════════════════
   ДВИЖЕНИЕ ДЕНЕГ
════════════════════════════════════════════════ */
function PageFinance() {
  const [txns, setTxns] = useState([
    { id:1, date:'2026-05-08', time:'10:15', type:'income',  amount:109700,  account:'Касса (нал)',  category:'⛽ Выручка топливо', counterparty:'',                note:'Смена #702',          photo:null },
    { id:2, date:'2026-05-08', time:'09:40', type:'expense', amount:25000,   account:'Касса (нал)',  category:'👷 Зарплата',        counterparty:'Мамасалиева А.', note:'Аванс',               photo:null },
    { id:3, date:'2026-05-07', time:'18:22', type:'income',  amount:88471,   account:'Касса (нал)',  category:'⛽ Выручка топливо', counterparty:'',                note:'Смена #701',          photo:null },
    { id:4, date:'2026-05-07', time:'14:10', type:'expense', amount:2451890, account:'Р/С МБизнес',  category:'⛽ Закуп топлива',   counterparty:'Газпром нефть',   note:'37900л АИ-92',        photo:null },
    { id:5, date:'2026-05-06', time:'20:00', type:'income',  amount:104876,  account:'Касса (нал)',  category:'⛽ Выручка топливо', counterparty:'',                note:'Смена #700',          photo:null },
    { id:6, date:'2026-05-06', time:'11:30', type:'expense', amount:121280,  account:'Р/С МБизнес',  category:'🚗 Транспорт',        counterparty:'Транс Ош',         note:'Логистика май',       photo:null },
    { id:7, date:'2026-05-05', time:'19:45', type:'income',  amount:32450,   account:'Касса (нал)',  category:'🛒 Выручка магазин',  counterparty:'',                note:'Магазин 05.05',       photo:null },
    { id:8, date:'2026-05-05', time:'08:00', type:'transfer',amount:200000,  account:'Касса (нал)',  category:'⇄ Перевод',           counterparty:'Р/С МБизнес',     note:'Инкассация',          photo:null },
    { id:9, date:'2026-05-04', time:'15:20', type:'expense', amount:8500,    account:'Касса (нал)',  category:'🧹 Уборка',           counterparty:'Клининг плюс',    note:'Уборка территории',   photo:null },
  ])

  const [accountsState, setAccountsState] = useState(ACCOUNTS)
  const [modal, setModal] = useState(false)
  const [editTxn, setEditTxn] = useState(null)
  const [mType, setMType] = useState('income')

  // Фильтры
  const [filterType, setFilterType] = useState('all')
  const [filterAccount, setFilterAccount] = useState('')
  const [filterCategory, setFilterCategory] = useState('')
  const [search, setSearch] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  // Форма
  const [f, setF] = useState({})

  function openAdd(type) {
    setMType(type)
    setEditTxn(null)
    setF({
      date: todayISO(), amount: '', account: '',
      category: '', counterparty: '', note: '',
      account_to: '', // для перевода
      photo: null,
    })
    setModal(true)
  }

  function openEdit(txn) {
    setMType(txn.type)
    setEditTxn(txn)
    setF({
      date: txn.date,
      amount: String(txn.amount),
      account: txn.account,
      category: txn.category,
      counterparty: txn.counterparty || '',
      note: txn.note || '',
      account_to: txn.type === 'transfer' ? txn.counterparty : '',
      photo: txn.photo,
    })
    setModal(true)
  }

  function setField(key, value) {
    setF(prev => ({ ...prev, [key]: value }))
  }

  function handlePhoto(e) {
    const file = e.target.files[0]
    if (!file) return
    setField('photo', URL.createObjectURL(file))
  }

  function handleSave() {
    if (!f.amount || !f.account) {
      alert('Заполните сумму и счёт')
      return
    }
    if (mType !== 'transfer' && !f.category) {
      alert('Выберите категорию')
      return
    }
    if (mType === 'transfer' && !f.account_to) {
      alert('Выберите счёт получателя')
      return
    }

    const item = {
      id: editTxn?.id || Date.now(),
      date: f.date,
      time: editTxn?.time || nowTime(),
      type: mType,
      amount: parseFloat(f.amount),
      account: f.account,
      category: mType === 'transfer' ? '⇄ Перевод' : f.category,
      counterparty: mType === 'transfer' ? f.account_to : f.counterparty,
      note: f.note,
      photo: f.photo,
    }

    if (editTxn) {
      setTxns(p => p.map(t => t.id === editTxn.id ? item : t))
    } else {
      setTxns(p => [item, ...p])
    }

    // Обновляем балансы счетов
    setAccountsState(prev => prev.map(a => {
      if (mType === 'income' && a.name === item.account)  return { ...a, balance: a.balance + item.amount }
      if (mType === 'expense' && a.name === item.account) return { ...a, balance: a.balance - item.amount }
      if (mType === 'transfer') {
        if (a.name === item.account)      return { ...a, balance: a.balance - item.amount }
        if (a.name === item.counterparty) return { ...a, balance: a.balance + item.amount }
      }
      return a
    }))

    setModal(false)
  }

  function deleteTxn(id) {
    if (!confirm('Удалить транзакцию? Балансы счетов будут пересчитаны.')) return
    const txn = txns.find(t => t.id === id)
    if (!txn) return
    setTxns(p => p.filter(t => t.id !== id))
    // Откат баланса
    setAccountsState(prev => prev.map(a => {
      if (txn.type === 'income' && a.name === txn.account)  return { ...a, balance: a.balance - txn.amount }
      if (txn.type === 'expense' && a.name === txn.account) return { ...a, balance: a.balance + txn.amount }
      if (txn.type === 'transfer') {
        if (a.name === txn.account)      return { ...a, balance: a.balance + txn.amount }
        if (a.name === txn.counterparty) return { ...a, balance: a.balance - txn.amount }
      }
      return a
    }))
  }

  // Фильтрация
  const filtered = txns.filter(t => {
    if (filterType !== 'all' && t.type !== filterType) return false
    if (filterAccount && t.account !== filterAccount) return false
    if (filterCategory && t.category !== filterCategory) return false
    if (dateFrom && t.date < dateFrom) return false
    if (dateTo && t.date > dateTo) return false
    if (search) {
      const q = search.toLowerCase()
      const hay = `${t.note} ${t.category} ${t.counterparty} ${t.account}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  const totalInc = filtered.filter(t => t.type === 'income').reduce((a,t) => a + t.amount, 0)
  const totalExp = filtered.filter(t => t.type === 'expense').reduce((a,t) => a + t.amount, 0)
  const totalNet = totalInc - totalExp
  const totalBalance = accountsState.reduce((a, x) => a + x.balance, 0)

  function exportCsv() {
    const rows = [['Дата','Время','Тип','Сумма','Счёт','Категория','Контрагент','Заметка']]
    filtered.forEach(t => {
      rows.push([
        t.date, t.time,
        t.type === 'income' ? 'Доход' : t.type === 'expense' ? 'Расход' : 'Перевод',
        t.amount, t.account, t.category, t.counterparty || '', t.note || ''
      ])
    })
    const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n')
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `cashflow_${dateFrom || 'all'}_${dateTo || 'all'}.csv`
    a.click()
  }

  return (
    <div style={{ display: 'flex', height: '100vh', overflow: 'hidden' }}>

      {/* Левая панель — счета */}
      <div style={{
        width: '260px', flexShrink: 0,
        background: '#fff', borderRight: `1px solid ${C.border}`,
        overflow: 'auto',
      }}>
        <div style={{ padding: '20px 18px', borderBottom: `1px solid ${C.border}` }}>
          <div style={{ fontSize: '10px', color: C.muted, textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: '6px' }}>
            Всего на счетах
          </div>
          <div style={{ fontSize: '24px', fontWeight: 800, color: C.text, letterSpacing: '-.5px' }}>
            {fkFull(totalBalance)} <span style={{ fontSize: '13px', color: C.muted, fontWeight: 500 }}>сом</span>
          </div>
        </div>

        <div style={{ padding: '14px' }}>
          <div style={{ fontSize: '10px', color: C.muted, textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: '10px', padding: '0 4px' }}>
            Мои счета
          </div>
          {accountsState.map(a => (
            <button
              key={a.id}
              onClick={() => setFilterAccount(filterAccount === a.name ? '' : a.name)}
              style={{
                width: '100%',
                background: filterAccount === a.name ? a.color + '15' : 'transparent',
                border: `1px solid ${filterAccount === a.name ? a.color + '40' : C.divider}`,
                borderRadius: '8px',
                padding: '12px',
                marginBottom: '6px',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all .12s',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '16px' }}>{a.icon}</span>
                  <span style={{ fontSize: '12px', color: C.text2, fontWeight: 500 }}>{a.name}</span>
                </div>
              </div>
              <div style={{ fontSize: '15px', fontWeight: 700, color: a.balance >= 0 ? C.text : C.red, marginTop: '6px' }}>
                {fkFull(a.balance)} сом
              </div>
            </button>
          ))}
          <button style={{
            width: '100%', background: 'transparent',
            border: `1px dashed ${C.faint}`, borderRadius: '8px',
            padding: '10px', color: C.muted, fontSize: '12px',
            cursor: 'pointer', marginTop: '4px',
          }}>+ Добавить счёт</button>
        </div>

        <div style={{ padding: '0 14px 18px', borderTop: `1px solid ${C.border}`, marginTop: '10px', paddingTop: '14px' }}>
          <div style={{ fontSize: '10px', color: C.muted, textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: '10px', padding: '0 4px' }}>
            Сводка периода
          </div>
          <div style={{ background: C.green + '10', border: `1px solid ${C.green}30`, borderRadius: '8px', padding: '10px', marginBottom: '6px' }}>
            <div style={{ fontSize: '10px', color: C.muted }}>Доходы</div>
            <div style={{ fontSize: '15px', fontWeight: 700, color: C.green }}>+{fkFull(totalInc)} сом</div>
          </div>
          <div style={{ background: C.red + '10', border: `1px solid ${C.red}30`, borderRadius: '8px', padding: '10px', marginBottom: '6px' }}>
            <div style={{ fontSize: '10px', color: C.muted }}>Расходы</div>
            <div style={{ fontSize: '15px', fontWeight: 700, color: C.red }}>−{fkFull(totalExp)} сом</div>
          </div>
          <div style={{ background: totalNet >= 0 ? C.green + '15' : C.red + '15', border: `1px solid ${totalNet >= 0 ? C.green : C.red}40`, borderRadius: '8px', padding: '10px' }}>
            <div style={{ fontSize: '10px', color: C.muted }}>Чистый поток</div>
            <div style={{ fontSize: '17px', fontWeight: 800, color: totalNet >= 0 ? C.green : C.red }}>
              {totalNet >= 0 ? '+' : ''}{fkFull(totalNet)} сом
            </div>
          </div>
        </div>
      </div>

      {/* Правая часть */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
        {/* Header */}
        <div style={{ background: '#fff', borderBottom: `1px solid ${C.border}`, padding: '16px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <div style={{ fontSize: '18px', fontWeight: 700, color: C.text }}>Движение денег</div>
            <div style={{ fontSize: '12px', color: C.muted, marginTop: '2px' }}>{filtered.length} операций · {fkFull(totalNet)} сом чистого потока</div>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <Btn sm color={C.green} onClick={() => openAdd('income')}>+ Доход</Btn>
            <Btn sm color={C.red} onClick={() => openAdd('expense')}>− Расход</Btn>
            <Btn sm color={C.blue} onClick={() => openAdd('transfer')}>⇄ Перевод</Btn>
            <Btn sm outlined onClick={exportCsv}>↓ Экспорт</Btn>
          </div>
        </div>

        {/* Фильтры */}
        <div style={{ background: '#fff', borderBottom: `1px solid ${C.border}`, padding: '12px 24px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          {/* Type tabs */}
          <div style={{ display: 'flex', gap: '4px', background: C.input, padding: '3px', borderRadius: '8px' }}>
            {[{ v:'all',label:'Все' },{ v:'income',label:'Доходы' },{ v:'expense',label:'Расходы' },{ v:'transfer',label:'Переводы' }].map(t => (
              <button key={t.v} onClick={() => setFilterType(t.v)} style={{
                background: filterType === t.v ? '#fff' : 'transparent',
                border: filterType === t.v ? `1px solid ${C.border}` : '1px solid transparent',
                borderRadius: '6px', padding: '5px 12px',
                color: filterType === t.v ? C.text : C.muted,
                fontSize: '12px', fontWeight: filterType === t.v ? 600 : 400,
                cursor: 'pointer', boxShadow: filterType === t.v ? '0 1px 2px rgba(0,0,0,.05)' : 'none',
              }}>{t.label}</button>
            ))}
          </div>

          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="🔍 Поиск..."
            style={{ flex: 1, minWidth: '180px', background: C.input, border: `1px solid ${C.border}`, borderRadius: '7px', padding: '7px 12px', color: C.text, fontSize: '13px', outline: 'none', fontFamily: 'inherit' }}
          />

          <select value={filterCategory} onChange={e => setFilterCategory(e.target.value)}
            style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '6px 26px 6px 10px', fontSize: '12px', color: C.text, outline: 'none', cursor: 'pointer', appearance: 'none',
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%239ca3af' stroke-width='1.5' fill='none'/%3E%3C/svg%3E")`,
              backgroundRepeat: 'no-repeat', backgroundPosition: 'right 8px center' }}>
            <option value="">Все категории</option>
            {[...INC_CATS, ...EXP_CATS].map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
          </select>

          <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
            style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '6px 10px', fontSize: '12px', color: C.text, outline: 'none', fontFamily: 'inherit' }} />
          <span style={{ color: C.muted }}>—</span>
          <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
            style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '6px 10px', fontSize: '12px', color: C.text, outline: 'none', fontFamily: 'inherit' }} />

          <Btn sm outlined onClick={() => { setFilterType('all'); setFilterAccount(''); setFilterCategory(''); setSearch(''); setDateFrom(''); setDateTo('') }}>Сброс</Btn>
        </div>

        {/* Таблица */}
        <div style={{ flex: 1, overflow: 'auto', padding: '20px 24px' }}>
          <Card p="0">
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#fafbfc', position: 'sticky', top: 0, zIndex: 1 }}>
                  {['Дата','Сумма','Счёт','Категория','Контрагент','Заметка',''].map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '11px 14px', fontSize: '10px', color: C.muted, fontWeight: 500, letterSpacing: '.3px', textTransform: 'uppercase', borderBottom: `1px solid ${C.border}` }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 && (
                  <tr><td colSpan={7} style={{ textAlign: 'center', padding: '40px', color: C.muted }}>Нет операций</td></tr>
                )}
                {filtered.map(t => {
                  const cat = [...INC_CATS, ...EXP_CATS].find(c => c.name === t.category)
                  const catColor = cat?.color || C.muted
                  return (
                    <tr key={t.id} style={{ borderBottom: `1px solid ${C.divider}`, cursor: 'pointer' }}
                      onClick={() => openEdit(t)}
                      onMouseEnter={e => e.currentTarget.style.background = '#fafbfc'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                      <td style={{ padding: '11px 14px' }}>
                        <div style={{ fontSize: '12px', color: C.text }}>{t.date}</div>
                        <div style={{ fontSize: '10px', color: C.muted }}>{t.time}</div>
                      </td>
                      <td style={{ padding: '11px 14px' }}>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: t.type === 'income' ? C.green : t.type === 'expense' ? C.red : C.blue }}>
                          {t.type === 'income' ? '+' : t.type === 'expense' ? '−' : '⇄'} {fkFull(t.amount)} сом
                        </div>
                      </td>
                      <td style={{ padding: '11px 14px', color: C.text2, fontSize: '12px' }}>{t.account}</td>
                      <td style={{ padding: '11px 14px' }}>
                        <Tag color={t.type === 'transfer' ? C.blue : catColor} sm>{t.category}</Tag>
                      </td>
                      <td style={{ padding: '11px 14px', color: C.text2, fontSize: '12px' }}>{t.counterparty || '—'}</td>
                      <td style={{ padding: '11px 14px', color: C.muted, fontSize: '12px' }}>
                        {t.note || '—'}
                        {t.photo && <span style={{ marginLeft: '6px' }}>📎</span>}
                      </td>
                      <td style={{ padding: '11px 14px', textAlign: 'right' }}>
                        <button onClick={e => { e.stopPropagation(); deleteTxn(t.id) }}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, fontSize: '12px', padding: '4px' }}>🗑</button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Card>
        </div>
      </div>

      {/* Модалка */}
      {modal && (
        <Modal
          title={editTxn ? 'Редактировать операцию' : mType === 'income' ? '+ Новый доход' : mType === 'expense' ? '− Новый расход' : '⇄ Новый перевод'}
          onClose={() => setModal(false)}
        >
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <Field label="Дата" required>
              <Input value={f.date} onChange={v => setField('date', v)} type="date" />
            </Field>
            <Field label="Сумма (сом)" required>
              <Input value={f.amount} onChange={v => setField('amount', v)} placeholder="0" type="number" large />
            </Field>
          </div>

          <Field label={mType === 'transfer' ? 'Со счёта' : 'Счёт'} required>
            <Select value={f.account} onChange={v => setField('account', v)}
              options={accountsState.map(a => ({ value: a.name, label: `${a.icon} ${a.name} · ${fk(a.balance)} сом` }))}
              placeholder="Выберите счёт..." />
          </Field>

          {mType === 'transfer' && (
            <Field label="На счёт" required>
              <Select value={f.account_to} onChange={v => setField('account_to', v)}
                options={accountsState.filter(a => a.name !== f.account).map(a => ({ value: a.name, label: `${a.icon} ${a.name}` }))}
                placeholder="Выберите счёт получателя..." />
            </Field>
          )}

          {mType !== 'transfer' && (
            <>
              <Field label="Категория" required>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {(mType === 'income' ? INC_CATS : EXP_CATS).map(c => (
                    <button key={c.name} onClick={() => setField('category', c.name)} style={{
                      background: f.category === c.name ? c.color + '20' : C.input,
                      border: `1px solid ${f.category === c.name ? c.color : C.border}`,
                      borderRadius: '6px', padding: '6px 10px',
                      fontSize: '12px', color: f.category === c.name ? c.color : C.text2,
                      fontWeight: f.category === c.name ? 600 : 400,
                      cursor: 'pointer',
                    }}>{c.name}</button>
                  ))}
                </div>
              </Field>

              <Field label="Контрагент" hint="Поставщик, клиент, сотрудник">
                <Input value={f.counterparty} onChange={v => setField('counterparty', v)} placeholder="Например: Газпром нефть" />
              </Field>
            </>
          )}

          <Field label="Заметка">
            <Input value={f.note} onChange={v => setField('note', v)} placeholder="Комментарий..." />
          </Field>

          <Field label="Фото чека / документа">
            <label style={{ display: 'block', background: C.input, border: `1px dashed ${C.faint}`, borderRadius: '8px', padding: '14px', textAlign: 'center', cursor: 'pointer' }}>
              <input type="file" accept="image/*" capture="environment" onChange={handlePhoto} style={{ display: 'none' }} />
              {f.photo ? (
                <img src={f.photo} alt="чек" style={{ maxWidth: '100%', maxHeight: '140px', borderRadius: '6px' }} />
              ) : (
                <div>
                  <div style={{ fontSize: '22px', marginBottom: '4px' }}>📷</div>
                  <div style={{ fontSize: '12px', color: C.muted }}>Прикрепить фото</div>
                </div>
              )}
            </label>
          </Field>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '8px', marginTop: '8px' }}>
            <Btn outlined onClick={() => setModal(false)}>Отмена</Btn>
            <Btn color={mType === 'income' ? C.green : mType === 'expense' ? C.red : C.blue} onClick={handleSave}>
              {editTxn ? 'Сохранить изменения' : 'Добавить операцию'}
            </Btn>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ════════════════════════════════════════════════
   КАССА (интерфейс кассира)
════════════════════════════════════════════════ */
/* ════════════════════════════════════════════════
   КАССА — модуль кассира
════════════════════════════════════════════════ */
function PageCashier() {
  const { user } = useAuth()
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768)
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // State
  const [currentShift, setCurrentShift] = useState(null)
  const [allShifts, setAllShifts] = useState([])
  const [loading, setLoading] = useState(true)
  const [shiftSales, setShiftSales] = useState([])
  const [shiftReport, setShiftReport] = useState(null)
  const [shiftAdvances, setShiftAdvances] = useState([])
  const [shiftShortages, setShiftShortages] = useState([])
  const [shiftExpenses, setShiftExpenses] = useState([])
  const [salaryRate, setSalaryRate] = useState(0.5)
  const [tab, setTab] = useState('current')
  const [modal, setModal] = useState(null)
  const [f, setF] = useState({})
  const [toast, setToast] = useState('')

  const [periodFrom, setPeriodFrom] = useState(new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().slice(0,10))
  const [periodTo, setPeriodTo] = useState(todayISO())
  const [periodCashier, setPeriodCashier] = useState('')
  const [periodReports, setPeriodReports] = useState([])
  const [periodAdvances, setPeriodAdvances] = useState([])
  const [periodShortages, setPeriodShortages] = useState([])

  function showToast(m) { setToast(m); setTimeout(() => setToast(''), 2500) }
  function setField(k, v) { setF(prev => ({ ...prev, [k]: v })) }

  // ── Загрузка ──
  useEffect(() => { init() }, [])
  async function init() {
    setLoading(true)
    const settings = await API.getSettings()
    setSalaryRate(parseFloat(settings.salary_rate || '0.5'))
    const { data: shifts } = await supabase.from('azs_shift').select('*').order('ShiftKey', { ascending: false }).limit(50)
    setAllShifts(shifts || [])
    const open = (shifts || []).find(s => !s.DatetimeShiftEnd)
    const current = open || (shifts || [])[0]
    if (current) await loadShift(current)
    setLoading(false)
  }
  async function loadShift(shift) {
    setCurrentShift(shift)
    const [sales, report, cashflow] = await Promise.all([
      API.getShiftSales(shift.ShiftKey),
      API.getShiftReport(shift.ShiftKey),
      API.getCashflow({ shift_id: shift.ShiftKey }),
    ])
    setShiftSales(sales)
    setShiftReport(report)
    setShiftCashflow(cashflow)
  }

  // ── Расчёты ──
  const fuelStats = {}
  shiftSales.forEach(s => {
    const fuel = fixFuel(s.FuelName)
    if (!fuelStats[fuel]) fuelStats[fuel] = { vol: 0, rev: 0, cnt: 0, prices: [] }
    fuelStats[fuel].vol += parseFloat(s.Volume || 0)
    fuelStats[fuel].rev += parseFloat(s.ShopCost || 0)
    fuelStats[fuel].cnt += 1
    fuelStats[fuel].prices.push(parseFloat(s.PersonPrice || 0))
  })
  Object.keys(fuelStats).forEach(f => {
    const arr = fuelStats[f].prices
    fuelStats[f].avgPrice = arr.length ? (arr.reduce((a,x) => a+x, 0) / arr.length) : 0
  })
  const totalLiters = Object.values(fuelStats).reduce((a,x) => a + x.vol, 0)
  const totalFuelRev = Object.values(fuelStats).reduce((a,x) => a + x.rev, 0)
  const totalChecks = shiftSales.length

  const expensesOnly = shiftExpenses.filter(e => e.type === 'expense')
  const totalShiftExpenses = expensesOnly.reduce((a,e) => a + parseFloat(e.amount), 0)

  const cashH = parseFloat(shiftReport?.cash_handed || 0)
  const cardH = parseFloat(shiftReport?.card_handed || 0)
  const noncashH = parseFloat(shiftReport?.noncash_handed || 0)
  const talonH = parseFloat(shiftReport?.talon_handed || 0)
  const shopRev = parseFloat(shiftReport?.shop_revenue || 0)
  const totalSubmitted = cashH + cardH + noncashH + talonH

  const shouldSubmit = totalFuelRev + shopRev - totalShiftExpenses
  const autoShortage = shiftReport ? Math.max(0, shouldSubmit - totalSubmitted) : 0
  const surplus = shiftReport ? Math.max(0, totalSubmitted - shouldSubmit) : 0

  const totalAdvances = shiftAdvances.reduce((a,x) => a + parseFloat(x.amount), 0)
  const totalManualShortages = shiftShortages.reduce((a,x) => a + parseFloat(x.amount), 0)
  const totalShortages = autoShortage + totalManualShortages

  const grossSalary = totalLiters * salaryRate
  const netSalary = grossSalary - totalAdvances - totalShortages

  // ── Действия ──
  function openAdvance() { setF({ amount: '', note: '' }); setModal('advance') }
  function openShortage() { setF({ amount: '', reason: '', note: '' }); setModal('shortage') }
  function openExpense() { setF({ amount: '', category: '📋 Другое', counterparty: '', note: '' }); setModal('expense') }
  function openHandover() {
    setF({
      cash: shiftReport?.cash_handed || '',
      card: shiftReport?.card_handed || '',
      noncash: shiftReport?.noncash_handed || '',
      talon: shiftReport?.talon_handed || '',
      shop: shiftReport?.shop_revenue || '',
      note: shiftReport?.note || '',
    })
    setModal('handover')
  }

  async function saveAdvance() {
    if (!f.amount || !currentShift) return
    await API.addAdvance({
      date: todayISO(), cashier: currentShift.OperatorName || user?.name,
      amount: parseFloat(f.amount), shift_id: currentShift.ShiftKey,
      note: f.note, created_by: user?.email,
    })
    await loadShift(currentShift); setModal(null); showToast('✅ Аванс записан')
  }

  async function saveShortage() {
    if (!f.amount || !currentShift) return
    await API.addShortage({
      date: todayISO(), cashier: currentShift.OperatorName || user?.name,
      amount: parseFloat(f.amount), shift_id: currentShift.ShiftKey,
      reason: f.reason, note: f.note, created_by: user?.email,
    })
    await loadShift(currentShift); setModal(null); showToast('⚠️ Недостача записана')
  }

  async function saveExpense() {
    if (!f.amount || !currentShift) return
    await API.addCashflow({
      date: todayISO(), time: nowTime(), type: 'expense',
      amount: parseFloat(f.amount), account: 'Касса (нал)',
      category: f.category, counterparty: f.counterparty, note: f.note,
      shift_id: currentShift.ShiftKey, operator: currentShift.OperatorName,
      created_by: user?.email,
    })
    await loadShift(currentShift); setModal(null); showToast('💸 Расход записан')
  }

  async function saveHandover() {
    if (!currentShift) return
    const liters = totalLiters
    const cash = parseFloat(f.cash || 0), card = parseFloat(f.card || 0)
    const noncash = parseFloat(f.noncash || 0), talon = parseFloat(f.talon || 0)
    const shop = parseFloat(f.shop || 0)
    const sub = cash + card + noncash + talon
    const should = totalFuelRev + shop - totalShiftExpenses
    const autoSh = Math.max(0, should - sub)
    const totalSh = autoSh + totalManualShortages
    const sal = liters * salaryRate - totalAdvances - totalSh

    await API.upsertShiftReport({
      shift_id: currentShift.ShiftKey,
      cashier: currentShift.OperatorName || user?.name,
      date: currentShift.DatetimeShiftBegin?.slice(0,10) || todayISO(),
      cash_handed: cash, card_handed: card,
      noncash_handed: noncash, talon_handed: talon,
      shop_revenue: shop, advances: totalAdvances, shortages: totalSh,
      liters_total: liters, salary_rate: salaryRate, salary: sal,
      note: f.note,
    })
    await loadShift(currentShift); setModal(null); showToast('✅ Отчёт сохранён')
  }

  async function deleteAdv(id) { if (!confirm('Удалить?')) return; await API.deleteAdvance(id); await loadShift(currentShift) }
  async function deleteShort(id) { if (!confirm('Удалить?')) return; await API.deleteShortage(id); await loadShift(currentShift) }
  async function deleteExp(id) { if (!confirm('Удалить?')) return; await API.deleteCashflow(id); await loadShift(currentShift) }

  // Период
  async function loadPeriod() {
    const cashier = periodCashier || (user?.role === 'cashier' ? user?.name : null)
    const [reports, advs, shorts] = await Promise.all([
      API.getShiftReports({ dateFrom: periodFrom, dateTo: periodTo, cashier }),
      API.getAdvances({ dateFrom: periodFrom, dateTo: periodTo, cashier }),
      API.getShortages({ dateFrom: periodFrom, dateTo: periodTo, cashier }),
    ])
    setPeriodReports(reports); setPeriodAdvances(advs); setPeriodShortages(shorts)
  }
  useEffect(() => { if (tab === 'period') loadPeriod() }, [tab, periodFrom, periodTo, periodCashier])

  const allCashiers = [...new Set(allShifts.map(s => s.OperatorName).filter(Boolean))]

  const periodByCashier = {}
  periodReports.forEach(r => {
    const c = r.cashier
    if (!periodByCashier[c]) periodByCashier[c] = { reports: [], adv: 0, sh: 0, sal: 0, lit: 0, cash: 0, card: 0, nc: 0, tal: 0, shop: 0 }
    const x = periodByCashier[c]
    x.reports.push(r); x.lit += +r.liters_total || 0; x.sal += +r.salary || 0
    x.cash += +r.cash_handed || 0; x.card += +r.card_handed || 0
    x.nc += +r.noncash_handed || 0; x.tal += +r.talon_handed || 0
    x.shop += +r.shop_revenue || 0
  })
  periodAdvances.forEach(a => {
    if (!periodByCashier[a.cashier]) periodByCashier[a.cashier] = { reports: [], adv: 0, sh: 0, sal: 0, lit: 0, cash: 0, card: 0, nc: 0, tal: 0, shop: 0 }
    periodByCashier[a.cashier].adv += +a.amount
  })
  periodShortages.forEach(s => {
    if (!periodByCashier[s.cashier]) periodByCashier[s.cashier] = { reports: [], adv: 0, sh: 0, sal: 0, lit: 0, cash: 0, card: 0, nc: 0, tal: 0, shop: 0 }
    periodByCashier[s.cashier].sh += +s.amount
  })

  const pT = {
    liters: periodReports.reduce((a,r) => a + (+r.liters_total||0), 0),
    salary: periodReports.reduce((a,r) => a + (+r.salary||0), 0),
    adv: periodAdvances.reduce((a,r) => a + (+r.amount), 0),
    sh: periodShortages.reduce((a,r) => a + (+r.amount), 0),
    cash: periodReports.reduce((a,r) => a + (+r.cash_handed||0), 0),
    card: periodReports.reduce((a,r) => a + (+r.card_handed||0), 0),
    nc: periodReports.reduce((a,r) => a + (+r.noncash_handed||0), 0),
    tal: periodReports.reduce((a,r) => a + (+r.talon_handed||0), 0),
    shop: periodReports.reduce((a,r) => a + (+r.shop_revenue||0), 0),
  }

  const FC = (f) => ({ 'АИ-92': C.primary, 'АИ-95': C.green, 'ДТ': C.amber }[f] || C.muted)

  if (loading) return <div style={{ padding: '60px', textAlign: 'center', color: C.muted }}>Загрузка...</div>

  return (
    <div style={{ paddingBottom: isMobile ? '70px' : 0 }}>
      <PageHeader
        title="Касса"
        subtitle={currentShift ? `Смена #${currentShift.ShiftKey} · ${currentShift.OperatorName || '—'}` : 'Нет смены'}
        actions={!isMobile && (
          <>
            <select value={currentShift?.ShiftKey || ''}
              onChange={async e => { const s = allShifts.find(x => String(x.ShiftKey) === e.target.value); if (s) await loadShift(s) }}
              style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '7px 28px 7px 12px', fontSize: '13px', color: C.text, outline: 'none', cursor: 'pointer', appearance: 'none',
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%239ca3af' stroke-width='1.5' fill='none'/%3E%3C/svg%3E")`,
                backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center', minWidth: '180px' }}>
              {allShifts.map(s => (
                <option key={s.ShiftKey} value={s.ShiftKey}>
                  #{s.ShiftKey} · {s.DatetimeShiftBegin?.slice(0,10)} · {s.OperatorName || '—'}{!s.DatetimeShiftEnd ? ' (откр.)' : ''}
                </option>
              ))}
            </select>
            <Btn sm outlined onClick={() => setModal('report')}>📄 Суточный отчёт</Btn>
            <Btn sm outlined onClick={() => init()}>↻</Btn>
          </>
        )}
      />

      {toast && (
        <div style={{ background: C.green + '15', borderBottom: `1px solid ${C.green}40`, padding: '10px 24px', fontSize: '12px', color: C.green, fontWeight: 600 }}>{toast}</div>
      )}

      <div style={{ background: '#fff', borderBottom: `1px solid ${C.border}`, padding: '0 24px', display: 'flex', gap: '4px', overflowX: 'auto' }}>
        {[
          { id: 'current', label: 'Текущая смена', icon: '⊞' },
          { id: 'history', label: 'История смен',  icon: '📋' },
          { id: 'period',  label: 'За период',     icon: '📊' },
        ].map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{
            padding: '12px 16px', border: 'none', background: 'transparent',
            borderBottom: tab === t.id ? `2px solid ${C.primary}` : '2px solid transparent',
            color: tab === t.id ? C.primary : C.muted,
            fontSize: '13px', fontWeight: tab === t.id ? 600 : 400,
            cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap',
          }}><span>{t.icon}</span>{t.label}</button>
        ))}
      </div>

      <div style={{ padding: isMobile ? '14px' : '20px 24px' }}>

        {/* ════ ТЕКУЩАЯ СМЕНА ════ */}
        {tab === 'current' && currentShift && (
          <>
            {isMobile && (
              <div style={{ marginBottom: '14px', display: 'flex', gap: '8px' }}>
                <select value={currentShift?.ShiftKey || ''}
                  onChange={async e => { const s = allShifts.find(x => String(x.ShiftKey) === e.target.value); if (s) await loadShift(s) }}
                  style={{ flex: 1, background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '8px', padding: '10px 32px 10px 12px', fontSize: '13px', color: C.text, outline: 'none', appearance: 'none',
                    backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%239ca3af' stroke-width='1.5' fill='none'/%3E%3C/svg%3E")`,
                    backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center' }}>
                  {allShifts.map(s => <option key={s.ShiftKey} value={s.ShiftKey}>#{s.ShiftKey} · {s.OperatorName || '—'}</option>)}
                </select>
                <Btn sm outlined onClick={() => setModal('report')}>📄</Btn>
              </div>
            )}

            {/* KPI */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4,1fr)', gap: '10px', marginBottom: '14px' }}>
              <Stat label="Литров" value={totalLiters.toFixed(1)} unit="по показаниям" color={C.primary} icon="⛽" />
              <Stat label="Выручка" value={fk(totalFuelRev + shopRev)+' сом'} unit={`топливо+магазин`} color={C.green} icon="💰" />
              <Stat label="Недостача" value={fk(totalShortages)+' сом'} unit={autoShortage > 0 ? 'есть' : 'нет'} color={totalShortages > 0 ? C.red : C.muted} icon="⚠️" />
              <Stat label="К выплате" value={fk(netSalary)+' сом'} unit={`ставка ${salaryRate}`} color={netSalary >= 0 ? C.purple : C.red} icon="👷" />
            </div>

            {/* Сменный отчёт по ТРК */}
            <Card>
              <div style={{ fontSize: '13px', fontWeight: 600, color: C.text, marginBottom: '12px' }}>📊 Продажи топлива (по показаниям ТРК)</div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '500px' }}>
                  <thead>
                    <tr style={{ background: '#fafbfc' }}>
                      {['Топливо','Литров','Цена','Выручка','Чеков'].map(h => (
                        <th key={h} style={{ textAlign: h === 'Топливо' ? 'left' : 'right', padding: '10px 14px', fontSize: '10px', color: C.muted, fontWeight: 500, letterSpacing: '.3px', textTransform: 'uppercase', borderBottom: `1px solid ${C.divider}` }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {Object.keys(fuelStats).length === 0 && (
                      <tr><td colSpan={5} style={{ textAlign: 'center', padding: '30px', color: C.muted }}>Нет продаж в этой смене</td></tr>
                    )}
                    {Object.entries(fuelStats).map(([fuel, t]) => (
                      <tr key={fuel} style={{ borderBottom: `1px solid ${C.divider}` }}>
                        <td style={{ padding: '11px 14px' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: FC(fuel) }} />
                            <span style={{ fontWeight: 600, color: FC(fuel) }}>{fuel}</span>
                          </div>
                        </td>
                        <td style={{ padding: '11px 14px', textAlign: 'right', color: C.text2 }}>{t.vol.toFixed(2)} л</td>
                        <td style={{ padding: '11px 14px', textAlign: 'right', color: C.muted }}>{t.avgPrice.toFixed(2)}</td>
                        <td style={{ padding: '11px 14px', textAlign: 'right', color: C.text, fontWeight: 700 }}>{fk(t.rev)} сом</td>
                        <td style={{ padding: '11px 14px', textAlign: 'right', color: C.muted }}>{t.cnt}</td>
                      </tr>
                    ))}
                    <tr style={{ background: '#fafbfc', borderTop: `2px solid ${C.text}` }}>
                      <td style={{ padding: '12px 14px', fontWeight: 700 }}>ИТОГО</td>
                      <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 700, color: C.text }}>{totalLiters.toFixed(2)} л</td>
                      <td style={{ padding: '12px 14px', textAlign: 'right', color: C.muted }}>—</td>
                      <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 700, color: C.green }}>{fk(totalFuelRev)} сом</td>
                      <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 700 }}>{totalChecks}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </Card>

            <div style={{ height: '12px' }} />

            {/* Расходы из смены */}
            <Card>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: C.text }}>💸 Расходы во время смены</div>
                  <div style={{ fontSize: '11px', color: C.muted }}>Что кассир оплатил из выручки</div>
                </div>
                <Btn sm color={C.amber} onClick={openExpense}>+ Расход</Btn>
              </div>
              {expensesOnly.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '20px', color: C.muted, fontSize: '12px' }}>Расходов не было</div>
              ) : (
                <>
                  {expensesOnly.map(e => (
                    <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: `1px solid ${C.divider}` }}>
                      <div>
                        <div style={{ fontSize: '13px', color: C.text }}>{e.category} · <span style={{ color: C.muted }}>{e.note || e.counterparty || '—'}</span></div>
                        <div style={{ fontSize: '10px', color: C.muted }}>{e.time}</div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '13px', fontWeight: 700, color: C.red }}>−{fkFull(e.amount)} сом</span>
                        <button onClick={() => deleteExp(e.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, padding: '4px' }}>🗑</button>
                      </div>
                    </div>
                  ))}
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0 0', fontSize: '13px', fontWeight: 700 }}>
                    <span>Итого расходов:</span>
                    <span style={{ color: C.red }}>−{fkFull(totalShiftExpenses)} сом</span>
                  </div>
                </>
              )}
            </Card>

            <div style={{ height: '12px' }} />

            {/* Сдача денег */}
            <Card>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: C.text }}>💰 Сдача выручки</div>
                  <div style={{ fontSize: '11px', color: C.muted }}>{shiftReport ? 'Сохранено' : 'Не заполнено'}</div>
                </div>
                <Btn sm onClick={openHandover}>{shiftReport ? '✏️ Изменить' : '+ Заполнить'}</Btn>
              </div>

              {shiftReport ? (
                <>
                  <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4,1fr)', gap: '10px', marginBottom: '12px' }}>
                    {[
                      { label: 'Наличные', val: cashH, color: C.green, icon: '💵' },
                      { label: 'Карта', val: cardH, color: C.blue, icon: '💳' },
                      { label: 'Безнал', val: noncashH, color: C.purple, icon: '🏦' },
                      { label: 'Талоны', val: talonH, color: C.amber, icon: '🎫' },
                    ].map((m,i) => (
                      <div key={i} style={{ background: m.color + '10', border: `1px solid ${m.color}30`, borderRadius: '8px', padding: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                          <span style={{ fontSize: '14px' }}>{m.icon}</span>
                          <span style={{ fontSize: '10px', color: C.muted, textTransform: 'uppercase', letterSpacing: '.3px', fontWeight: 500 }}>{m.label}</span>
                        </div>
                        <div style={{ fontSize: '17px', fontWeight: 800, color: m.color }}>{fkFull(m.val)}</div>
                        <div style={{ fontSize: '10px', color: C.muted, marginTop: '2px' }}>сом</div>
                      </div>
                    ))}
                  </div>

                  {/* Расчёт недостачи */}
                  <div style={{ background: autoShortage > 0 ? C.red + '08' : surplus > 0 ? C.green + '08' : C.input, border: `1px solid ${autoShortage > 0 ? C.red + '30' : surplus > 0 ? C.green + '30' : C.border}`, borderRadius: '10px', padding: '14px' }}>
                    <div style={{ fontSize: '11px', color: C.muted, marginBottom: '8px', fontWeight: 600, letterSpacing: '.3px', textTransform: 'uppercase' }}>📐 Расчёт недостачи</div>
                    <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '10px', fontSize: '12px' }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                          <span style={{ color: C.text2 }}>Выручка топливо:</span>
                          <span style={{ fontWeight: 600 }}>{fkFull(totalFuelRev)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                          <span style={{ color: C.text2 }}>+ Магазин:</span>
                          <span style={{ fontWeight: 600 }}>{fkFull(shopRev)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                          <span style={{ color: C.text2 }}>− Расходы смены:</span>
                          <span style={{ fontWeight: 600, color: C.red }}>{fkFull(totalShiftExpenses)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderTop: `1px solid ${C.border}`, marginTop: '4px' }}>
                          <span style={{ fontWeight: 600 }}>Должно сдать:</span>
                          <span style={{ fontWeight: 700, color: C.text }}>{fkFull(shouldSubmit)}</span>
                        </div>
                      </div>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}>
                          <span style={{ color: C.text2 }}>Сдано фактически:</span>
                          <span style={{ fontWeight: 700, color: C.green }}>{fkFull(totalSubmitted)}</span>
                        </div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderTop: `1px solid ${C.border}`, marginTop: '4px' }}>
                          <span style={{ fontWeight: 700, fontSize: '13px' }}>{autoShortage > 0 ? '⚠️ НЕДОСТАЧА:' : surplus > 0 ? '✅ ИЗЛИШЕК:' : '✓ Сходится'}</span>
                          <span style={{ fontWeight: 800, fontSize: '15px', color: autoShortage > 0 ? C.red : surplus > 0 ? C.green : C.muted }}>
                            {autoShortage > 0 ? `−${fkFull(autoShortage)}` : surplus > 0 ? `+${fkFull(surplus)}` : '0'} сом
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div style={{ background: C.input, border: `1px dashed ${C.faint}`, borderRadius: '8px', padding: '24px', textAlign: 'center' }}>
                  <div style={{ fontSize: '24px', marginBottom: '6px', opacity: .5 }}>📝</div>
                  <div style={{ fontSize: '13px', color: C.muted }}>Заполните сколько денег сдали</div>
                </div>
              )}
            </Card>

            <div style={{ height: '12px' }} />

            {/* Авансы и Недостачи */}
            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '12px' }}>
              <Card>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: C.text }}>↓ Авансы</div>
                    <div style={{ fontSize: '11px', color: C.muted }}>Берёт кассир в счёт ЗП</div>
                  </div>
                  <Btn sm color={C.amber} onClick={openAdvance}>+ Аванс</Btn>
                </div>
                {shiftAdvances.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '20px', color: C.muted, fontSize: '12px' }}>Нет авансов</div>
                ) : (
                  <>
                    {shiftAdvances.map(a => (
                      <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: `1px solid ${C.divider}` }}>
                        <div>
                          <div style={{ fontSize: '13px', fontWeight: 600, color: C.amber }}>{fkFull(a.amount)} сом</div>
                          <div style={{ fontSize: '11px', color: C.muted }}>{a.note || '—'}</div>
                        </div>
                        <button onClick={() => deleteAdv(a.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, padding: '4px' }}>🗑</button>
                      </div>
                    ))}
                    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0 0', fontSize: '13px', fontWeight: 700 }}>
                      <span>Итого авансов:</span>
                      <span style={{ color: C.amber }}>−{fkFull(totalAdvances)} сом</span>
                    </div>
                  </>
                )}
              </Card>

              <Card>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <div>
                    <div style={{ fontSize: '13px', fontWeight: 600, color: C.text }}>⚠️ Недостачи</div>
                    <div style={{ fontSize: '11px', color: C.muted }}>Авто + ручные</div>
                  </div>
                  <Btn sm color={C.red} outlined onClick={openShortage}>+ Доп.</Btn>
                </div>
                {autoShortage > 0 && (
                  <div style={{ background: C.red + '10', borderRadius: '6px', padding: '8px 10px', marginBottom: '8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontSize: '12px', fontWeight: 600, color: C.red }}>Автоматическая</div>
                        <div style={{ fontSize: '10px', color: C.muted }}>Из расчёта сдачи</div>
                      </div>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: C.red }}>{fkFull(autoShortage)}</span>
                    </div>
                  </div>
                )}
                {shiftShortages.map(s => (
                  <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: `1px solid ${C.divider}` }}>
                    <div>
                      <div style={{ fontSize: '12px', fontWeight: 600, color: C.red }}>{fkFull(s.amount)} сом</div>
                      <div style={{ fontSize: '11px', color: C.muted }}>{s.reason || s.note || '—'}</div>
                    </div>
                    <button onClick={() => deleteShort(s.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, padding: '4px' }}>🗑</button>
                  </div>
                ))}
                {shiftShortages.length === 0 && autoShortage === 0 && (
                  <div style={{ textAlign: 'center', padding: '14px', color: C.muted, fontSize: '12px' }}>Недостач нет</div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0 0', fontSize: '13px', fontWeight: 700, borderTop: `1px solid ${C.border}`, marginTop: '6px' }}>
                  <span>Итого:</span>
                  <span style={{ color: C.red }}>−{fkFull(totalShortages)} сом</span>
                </div>
              </Card>
            </div>

            <div style={{ height: '12px' }} />

            {/* Расчёт ЗП */}
            <Card>
              <div style={{ fontSize: '13px', fontWeight: 600, color: C.text, marginBottom: '14px' }}>👷 Расчёт зарплаты</div>
              <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '14px' }}>
                <div>
                  {[
                    { label: `Литры × ставка`, calc: `${totalLiters.toFixed(1)} л × ${salaryRate} сом`, val: grossSalary, color: C.green },
                    { label: 'Минус авансы', calc: `${shiftAdvances.length} опер.`, val: -totalAdvances, color: C.amber },
                    { label: 'Минус недостачи', calc: `авто ${fk(autoShortage)} + ручн. ${fk(totalManualShortages)}`, val: -totalShortages, color: C.red },
                  ].map((r,i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: `1px solid ${C.divider}` }}>
                      <div>
                        <div style={{ fontSize: '12px', color: C.text2 }}>{r.label}</div>
                        <div style={{ fontSize: '10px', color: C.muted }}>{r.calc}</div>
                      </div>
                      <span style={{ fontSize: '14px', fontWeight: 700, color: r.color }}>
                        {r.val < 0 ? '−' : ''}{fkFull(Math.abs(r.val))} сом
                      </span>
                    </div>
                  ))}
                </div>
                <div style={{ background: netSalary >= 0 ? C.purple + '12' : C.red + '12', border: `1px solid ${netSalary >= 0 ? C.purple : C.red}30`, borderRadius: '10px', padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
                  <div style={{ fontSize: '11px', color: C.muted, textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: '8px' }}>К выплате</div>
                  <div style={{ fontSize: '36px', fontWeight: 800, color: netSalary >= 0 ? C.purple : C.red, letterSpacing: '-.5px' }}>{fkFull(netSalary)}</div>
                  <div style={{ fontSize: '12px', color: C.muted, marginTop: '4px' }}>сом</div>
                </div>
              </div>
            </Card>
          </>
        )}

        {/* ════ ИСТОРИЯ ════ */}
        {tab === 'history' && (
          <Card p="0">
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '600px' }}>
                <thead>
                  <tr style={{ background: '#fafbfc' }}>
                    {['№','Дата','Оператор','Длит.','Статус',''].map(h => (
                      <th key={h} style={{ textAlign: 'left', padding: '11px 14px', fontSize: '10px', color: C.muted, fontWeight: 500, letterSpacing: '.3px', textTransform: 'uppercase', borderBottom: `1px solid ${C.border}` }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {allShifts.map(s => {
                    const start = new Date(s.DatetimeShiftBegin)
                    const end = s.DatetimeShiftEnd ? new Date(s.DatetimeShiftEnd) : null
                    const dur = end ? Math.round((end - start) / 3600000) + 'ч' : '—'
                    return (
                      <tr key={s.ShiftKey} style={{ borderBottom: `1px solid ${C.divider}`, cursor: 'pointer' }}
                        onClick={() => { loadShift(s); setTab('current') }}
                        onMouseEnter={e => e.currentTarget.style.background = '#fafbfc'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <td style={{ padding: '12px 14px', color: C.primary, fontWeight: 700 }}>#{s.ShiftKey}</td>
                        <td style={{ padding: '12px 14px', color: C.text2 }}>{s.DatetimeShiftBegin?.slice(0,16).replace('T',' ')}</td>
                        <td style={{ padding: '12px 14px', color: C.text }}>{s.OperatorName || '—'}</td>
                        <td style={{ padding: '12px 14px', color: C.muted }}>{dur}</td>
                        <td style={{ padding: '12px 14px' }}><Tag color={end ? C.green : C.amber} sm>● {end ? 'Закрыта' : 'Открыта'}</Tag></td>
                        <td style={{ padding: '12px 14px', color: C.muted, textAlign: 'right' }}>→</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* ════ ЗА ПЕРИОД ════ */}
        {tab === 'period' && (
          <>
            <Card p="14px 16px">
              <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '12px', color: C.muted }}>Период:</span>
                <input type="date" value={periodFrom} onChange={e => setPeriodFrom(e.target.value)}
                  style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '7px 12px', fontSize: '13px', color: C.text, outline: 'none', fontFamily: 'inherit' }} />
                <span style={{ color: C.muted }}>—</span>
                <input type="date" value={periodTo} onChange={e => setPeriodTo(e.target.value)}
                  style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '7px 12px', fontSize: '13px', color: C.text, outline: 'none', fontFamily: 'inherit' }} />
                {!isMobile && (
                  <>
                    <Btn sm outlined onClick={() => { setPeriodFrom(todayISO()); setPeriodTo(todayISO()) }}>Сегодня</Btn>
                    <Btn sm outlined onClick={() => { setPeriodFrom(new Date(new Date().setDate(new Date().getDate()-7)).toISOString().slice(0,10)); setPeriodTo(todayISO()) }}>Неделя</Btn>
                    <Btn sm outlined onClick={() => { setPeriodFrom(new Date(new Date().setDate(new Date().getDate()-30)).toISOString().slice(0,10)); setPeriodTo(todayISO()) }}>30 дней</Btn>
                  </>
                )}
                {user?.role !== 'cashier' && (
                  <select value={periodCashier} onChange={e => setPeriodCashier(e.target.value)}
                    style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '7px 28px 7px 12px', fontSize: '13px', color: C.text, outline: 'none', cursor: 'pointer', appearance: 'none',
                      backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%239ca3af' stroke-width='1.5' fill='none'/%3E%3C/svg%3E")`,
                      backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center' }}>
                    <option value="">Все кассиры</option>
                    {allCashiers.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                )}
              </div>
            </Card>

            <div style={{ height: '14px' }} />

            <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4,1fr)', gap: '10px', marginBottom: '14px' }}>
              <Stat label="Литров" value={pT.liters.toFixed(0)} unit={`${periodReports.length} смен`} color={C.primary} icon="⛽" />
              <Stat label="Зарплата" value={fk(pT.salary)+' сом'} unit="за период" color={C.purple} icon="👷" />
              <Stat label="Авансы" value={fk(pT.adv)+' сом'} unit={`${periodAdvances.length} опер.`} color={C.amber} icon="↓" />
              <Stat label="Недостачи" value={fk(pT.sh)+' сом'} unit={`${periodShortages.length} опер.`} color={C.red} icon="⚠️" />
            </div>

            {/* По кассирам если "все" */}
            {!periodCashier && Object.keys(periodByCashier).length > 0 && (
              <>
                <Card>
                  <div style={{ fontSize: '13px', fontWeight: 600, color: C.text, marginBottom: '14px' }}>👥 По кассирам</div>
                  <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : 'repeat(2,1fr)', gap: '12px' }}>
                    {Object.entries(periodByCashier).map(([name, x]) => (
                      <div key={name} style={{ background: C.input, borderRadius: '8px', padding: '14px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
                          <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: C.primary, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600, fontSize: '14px' }}>
                            {name.slice(0,1)}
                          </div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontSize: '13px', fontWeight: 600, color: C.text }}>{name}</div>
                            <div style={{ fontSize: '11px', color: C.muted }}>{x.reports.length} смен · {x.lit.toFixed(0)} л</div>
                          </div>
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '12px' }}>
                          <div style={{ padding: '6px 0' }}>
                            <div style={{ color: C.muted, fontSize: '10px' }}>Авансы</div>
                            <div style={{ color: C.amber, fontWeight: 700 }}>{fk(x.adv)} сом</div>
                          </div>
                          <div style={{ padding: '6px 0' }}>
                            <div style={{ color: C.muted, fontSize: '10px' }}>Недостачи</div>
                            <div style={{ color: C.red, fontWeight: 700 }}>{fk(x.sh)} сом</div>
                          </div>
                          <div style={{ padding: '6px 0', gridColumn: '1 / -1', borderTop: `1px solid ${C.border}`, paddingTop: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <span style={{ color: C.text, fontWeight: 600 }}>К выплате:</span>
                            <span style={{ color: x.sal >= 0 ? C.purple : C.red, fontWeight: 800, fontSize: '15px' }}>{fkFull(x.sal)} сом</span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
                <div style={{ height: '14px' }} />
              </>
            )}

            <Card p="0">
              <div style={{ padding: '14px 16px', borderBottom: `1px solid ${C.divider}`, fontSize: '13px', fontWeight: 600 }}>
                История смен · {periodReports.length}
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', minWidth: '800px' }}>
                  <thead>
                    <tr style={{ background: '#fafbfc' }}>
                      {['Дата','Смена','Кассир','Литры','Нал','Карта','Безнал','Магаз.','Авансы','Недост.','ЗП'].map(h => (
                        <th key={h} style={{ textAlign: 'left', padding: '10px 12px', fontSize: '10px', color: C.muted, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '.3px', borderBottom: `1px solid ${C.divider}` }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {periodReports.length === 0 && (
                      <tr><td colSpan={11} style={{ textAlign: 'center', padding: '30px', color: C.muted }}>Нет данных за период</td></tr>
                    )}
                    {periodReports.map(r => (
                      <tr key={r.id} style={{ borderBottom: `1px solid ${C.divider}`, cursor: 'pointer' }}
                        onClick={() => { const sh = allShifts.find(s => s.ShiftKey === r.shift_id); if (sh) { loadShift(sh); setTab('current') } }}
                        onMouseEnter={e => e.currentTarget.style.background = '#fafbfc'}
                        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                        <td style={{ padding: '10px 12px', color: C.text2 }}>{r.date}</td>
                        <td style={{ padding: '10px 12px', color: C.primary, fontWeight: 600 }}>#{r.shift_id}</td>
                        <td style={{ padding: '10px 12px', color: C.text }}>{r.cashier}</td>
                        <td style={{ padding: '10px 12px', color: C.text }}>{(+r.liters_total).toFixed(1)}</td>
                        <td style={{ padding: '10px 12px', color: C.green }}>{fk(r.cash_handed)}</td>
                        <td style={{ padding: '10px 12px', color: C.blue }}>{fk(r.card_handed)}</td>
                        <td style={{ padding: '10px 12px', color: C.purple }}>{fk(r.noncash_handed)}</td>
                        <td style={{ padding: '10px 12px', color: C.muted }}>{fk(r.shop_revenue)}</td>
                        <td style={{ padding: '10px 12px', color: C.amber }}>−{fk(r.advances)}</td>
                        <td style={{ padding: '10px 12px', color: C.red }}>−{fk(r.shortages)}</td>
                        <td style={{ padding: '10px 12px', fontWeight: 700, color: (+r.salary) >= 0 ? C.purple : C.red }}>{fk(r.salary)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}
      </div>

      {/* ═════ МОДАЛКИ ═════ */}
      {modal === 'advance' && (
        <Modal title="↓ Записать аванс" onClose={() => setModal(null)}>
          <Field label="Сумма (сом)" required><Input value={f.amount} onChange={v => setField('amount', v)} type="number" placeholder="0" large /></Field>
          <Field label="Заметка"><Input value={f.note} onChange={v => setField('note', v)} placeholder="Например: на обед..." /></Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '8px' }}>
            <Btn outlined onClick={() => setModal(null)}>Отмена</Btn>
            <Btn color={C.amber} onClick={saveAdvance}>Записать аванс</Btn>
          </div>
        </Modal>
      )}

      {modal === 'shortage' && (
        <Modal title="⚠️ Дополнительная недостача" onClose={() => setModal(null)}>
          <div style={{ background: C.amber + '10', borderRadius: '8px', padding: '10px', marginBottom: '14px', fontSize: '12px', color: C.text2 }}>
            ℹ️ Недостача из расчёта сдачи добавляется автоматически. Эта форма — для ручной фиксации (брак, кража и т.д.)
          </div>
          <Field label="Сумма (сом)" required><Input value={f.amount} onChange={v => setField('amount', v)} type="number" placeholder="0" large /></Field>
          <Field label="Причина">
            <Select value={f.reason} onChange={v => setField('reason', v)}
              options={['Списание брака','Возврат клиента','Кража','Ошибка кассира','Иное']} placeholder="Выберите..." />
          </Field>
          <Field label="Заметка"><Input value={f.note} onChange={v => setField('note', v)} placeholder="Подробности..." /></Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '8px' }}>
            <Btn outlined onClick={() => setModal(null)}>Отмена</Btn>
            <Btn color={C.red} onClick={saveShortage}>Записать</Btn>
          </div>
        </Modal>
      )}

      {modal === 'expense' && (
        <Modal title="💸 Расход во время смены" onClose={() => setModal(null)}>
          <div style={{ background: C.amber + '10', borderRadius: '8px', padding: '10px', marginBottom: '14px', fontSize: '12px', color: C.text2 }}>
            ℹ️ Что кассир оплатил из выручки во время смены. Будет вычтено при расчёте сдачи.
          </div>
          <Field label="Сумма (сом)" required><Input value={f.amount} onChange={v => setField('amount', v)} type="number" placeholder="0" large /></Field>
          <Field label="Категория">
            <Select value={f.category} onChange={v => setField('category', v)}
              options={EXP_CATS.map(c => c.name)} placeholder="Выберите..." />
          </Field>
          <Field label="Кому платили"><Input value={f.counterparty} onChange={v => setField('counterparty', v)} placeholder="Поставщик / лицо..." /></Field>
          <Field label="Заметка"><Input value={f.note} onChange={v => setField('note', v)} placeholder="За что..." /></Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '8px' }}>
            <Btn outlined onClick={() => setModal(null)}>Отмена</Btn>
            <Btn color={C.red} onClick={saveExpense}>Записать расход</Btn>
          </div>
        </Modal>
      )}

      {modal === 'handover' && (
        <Modal title="💰 Сдача выручки" onClose={() => setModal(null)} size="lg">
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '14px' }}>
            <Field label="💵 Наличные"><Input value={f.cash} onChange={v => setField('cash', v)} type="number" placeholder="0" suffix="сом" /></Field>
            <Field label="💳 Карта"><Input value={f.card} onChange={v => setField('card', v)} type="number" placeholder="0" suffix="сом" /></Field>
            <Field label="🏦 Безнал"><Input value={f.noncash} onChange={v => setField('noncash', v)} type="number" placeholder="0" suffix="сом" /></Field>
            <Field label="🎫 Талоны"><Input value={f.talon} onChange={v => setField('talon', v)} type="number" placeholder="0" suffix="сом" /></Field>
          </div>
          <Field label="🛒 Выручка магазина"><Input value={f.shop} onChange={v => setField('shop', v)} type="number" placeholder="0" suffix="сом" /></Field>
          <Field label="Заметка"><Input value={f.note} onChange={v => setField('note', v)} placeholder="Комментарий..." /></Field>

          {(f.cash || f.card || f.noncash || f.talon) && (() => {
            const sub = (+f.cash||0)+(+f.card||0)+(+f.noncash||0)+(+f.talon||0)
            const should = totalFuelRev + (+f.shop||0) - totalShiftExpenses
            const sh = Math.max(0, should - sub)
            return (
              <div style={{ background: sh > 0 ? C.red + '10' : C.green + '10', border: `1px solid ${sh > 0 ? C.red : C.green}30`, borderRadius: '8px', padding: '12px', marginBottom: '14px', fontSize: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}>
                  <span>Должно сдать:</span><span style={{ fontWeight: 700 }}>{fkFull(should)} сом</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0' }}>
                  <span>Сдано:</span><span style={{ fontWeight: 700, color: C.green }}>{fkFull(sub)} сом</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderTop: `1px solid ${sh > 0 ? C.red : C.green}30`, marginTop: '4px' }}>
                  <span style={{ fontWeight: 700 }}>{sh > 0 ? '⚠️ Недостача:' : '✓ Всё сходится'}</span>
                  <span style={{ fontWeight: 800, color: sh > 0 ? C.red : C.green, fontSize: '14px' }}>{sh > 0 ? '−'+fkFull(sh) : '0'} сом</span>
                </div>
              </div>
            )
          })()}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '8px' }}>
            <Btn outlined onClick={() => setModal(null)}>Отмена</Btn>
            <Btn onClick={saveHandover}>💾 Сохранить отчёт</Btn>
          </div>
        </Modal>
      )}

      {modal === 'report' && (
        <ShiftReportModal
          onClose={() => setModal(null)}
          shift={currentShift}
          fuelStats={fuelStats}
          totalLiters={totalLiters}
          totalFuelRev={totalFuelRev}
          totalChecks={totalChecks}
          shopRev={shopRev}
          shiftReport={shiftReport}
          expenses={expensesOnly}
          totalShiftExpenses={totalShiftExpenses}
          shouldSubmit={shouldSubmit}
          totalSubmitted={totalSubmitted}
          autoShortage={autoShortage}
          surplus={surplus}
          shiftAdvances={shiftAdvances}
          totalAdvances={totalAdvances}
          shiftShortages={shiftShortages}
          totalManualShortages={totalManualShortages}
          totalShortages={totalShortages}
          salaryRate={salaryRate}
          grossSalary={grossSalary}
          netSalary={netSalary}
          cashH={cashH} cardH={cardH} noncashH={noncashH} talonH={talonH}
        />
      )}

      {/* Мобильное меню действий */}
      {isMobile && tab === 'current' && (
        <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: '#fff', borderTop: `1px solid ${C.border}`, padding: '8px', display: 'flex', gap: '6px', zIndex: 50 }}>
          <button onClick={openExpense} style={{ flex: 1, padding: '10px 4px', background: C.red + '15', border: `1px solid ${C.red}40`, borderRadius: '7px', color: C.red, fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}>💸 Расход</button>
          <button onClick={openAdvance} style={{ flex: 1, padding: '10px 4px', background: C.amber + '15', border: `1px solid ${C.amber}40`, borderRadius: '7px', color: C.amber, fontSize: '11px', fontWeight: 600, cursor: 'pointer' }}>↓ Аванс</button>
          <button onClick={openHandover} style={{ flex: 2, padding: '10px 4px', background: C.primary, border: 'none', borderRadius: '7px', color: '#fff', fontSize: '12px', fontWeight: 600, cursor: 'pointer' }}>💰 Сдать</button>
        </div>
      )}
    </div>
  )
}

/* ════════════════════════════════════════════════
   СУТОЧНЫЙ ОТЧЁТ (бумажная квитанция)
════════════════════════════════════════════════ */
function ShiftReportModal(p) {
  const reportRef = useRef(null)
  function printReport() { window.print() }

  if (!p.shift) return (
    <Modal title="Суточный отчёт" onClose={p.onClose}>
      <div style={{ padding: '40px', textAlign: 'center', color: C.muted }}>Нет данных смены</div>
    </Modal>
  )

  const start = p.shift.DatetimeShiftBegin
  const end = p.shift.DatetimeShiftEnd
  const dur = end ? Math.round((new Date(end) - new Date(start)) / 3600000 * 10) / 10 + ' ч' : 'в работе'

  return (
    <Modal title="📄 Суточный отчёт" onClose={p.onClose} size="lg">
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .print-area, .print-area * { visibility: visible; }
          .print-area { position: absolute; left: 0; top: 0; width: 100%; }
          .no-print { display: none !important; }
        }
      `}</style>

      <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginBottom: '14px' }} className="no-print">
        <Btn sm outlined onClick={printReport}>🖨️ Печать / PDF</Btn>
      </div>

      <div ref={reportRef} className="print-area" style={{
        background: '#fff', border: `1px solid ${C.border}`, borderRadius: '8px',
        padding: '32px', fontFamily: 'Menlo, Monaco, "Courier New", monospace',
        fontSize: '12px', lineHeight: '1.7', color: '#000',
      }}>
        {/* Шапка */}
        <div style={{ textAlign: 'center', marginBottom: '20px', paddingBottom: '14px', borderBottom: '2px solid #000' }}>
          <div style={{ fontSize: '18px', fontWeight: 800, letterSpacing: '2px', marginBottom: '4px' }}>PIT STOP</div>
          <div style={{ fontSize: '13px', fontWeight: 700, marginBottom: '2px' }}>СУТОЧНЫЙ ОТЧЁТ КАССИРА</div>
          <div style={{ fontSize: '11px', color: '#666' }}>г. Ош, Кыргызстан</div>
        </div>

        {/* Данные смены */}
        <div style={{ marginBottom: '16px' }}>
          <Row left="Смена №:" right={`#${p.shift.ShiftKey}`} bold />
          <Row left="Кассир:"  right={p.shift.OperatorName || '—'} bold />
          <Row left="Дата:"    right={start?.slice(0,10) || '—'} />
          <Row left="Начало:"  right={start?.slice(11,16) || '—'} />
          <Row left="Конец:"   right={end?.slice(11,16) || 'в работе'} />
          <Row left="Длительность:" right={dur} />
        </div>

        <Divider />

        {/* Продажи топлива */}
        <SectionTitle>ПРОДАЖИ ПО ТОПЛИВУ</SectionTitle>
        {Object.keys(p.fuelStats).length === 0 ? (
          <div style={{ textAlign: 'center', color: '#666', padding: '8px 0' }}>— нет продаж —</div>
        ) : (
          Object.entries(p.fuelStats).map(([fuel, t]) => (
            <Row key={fuel} left={`${fuel.padEnd(8)} ${t.vol.toFixed(2)} л × ${t.avgPrice.toFixed(2)}`} right={fkFull(t.rev) + ' сом'} />
          ))
        )}
        <Divider />
        <Row left="ВЫРУЧКА ТОПЛИВО:"  right={fkFull(p.totalFuelRev) + ' сом'} bold />
        <Row left="Чеков:"             right={String(p.totalChecks)} />
        <Row left="ВЫРУЧКА МАГАЗИН:"   right={fkFull(p.shopRev) + ' сом'} />
        <Divider double />
        <Row left="ИТОГО ВЫРУЧКА:"     right={fkFull(p.totalFuelRev + p.shopRev) + ' сом'} bold big />
        <Divider double />

        {/* Сданные деньги */}
        <SectionTitle>СДАНО ДЕНЕГ</SectionTitle>
        <Row left="Наличные:" right={fkFull(p.cashH) + ' сом'} />
        <Row left="Карта:"     right={fkFull(p.cardH) + ' сом'} />
        <Row left="Безнал:"    right={fkFull(p.noncashH) + ' сом'} />
        <Row left="Талоны:"    right={fkFull(p.talonH) + ' сом'} />
        <Divider />
        <Row left="ИТОГО СДАНО:" right={fkFull(p.totalSubmitted) + ' сом'} bold />
        <Divider double />

        {/* Расходы */}
        <SectionTitle>РАСХОДЫ ВО ВРЕМЯ СМЕНЫ</SectionTitle>
        {p.expenses.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#666', padding: '8px 0' }}>— расходов не было —</div>
        ) : (
          p.expenses.map(e => (
            <Row key={e.id} left={`${e.category} ${e.note ? '· '+e.note : ''}`} right={fkFull(e.amount) + ' сом'} />
          ))
        )}
        <Divider />
        <Row left="ИТОГО РАСХОДОВ:" right={fkFull(p.totalShiftExpenses) + ' сом'} bold />
        <Divider double />

        {/* Расчёт недостачи */}
        <SectionTitle>СВЕРКА ПО КАССЕ</SectionTitle>
        <Row left={`Должно сдать (${fkFull(p.totalFuelRev)}+${fkFull(p.shopRev)}−${fkFull(p.totalShiftExpenses)}):`} right={fkFull(p.shouldSubmit) + ' сом'} />
        <Row left="Сдано фактически:" right={fkFull(p.totalSubmitted) + ' сом'} />
        <Divider />
        {p.autoShortage > 0 ? (
          <Row left="⚠️ НЕДОСТАЧА:" right={'−' + fkFull(p.autoShortage) + ' сом'} bold big />
        ) : p.surplus > 0 ? (
          <Row left="✓ ИЗЛИШЕК:" right={'+' + fkFull(p.surplus) + ' сом'} bold big />
        ) : (
          <Row left="✓ КАССА СХОДИТСЯ" right="0 сом" bold />
        )}
        <Divider double />

        {/* Авансы */}
        <SectionTitle>АВАНСЫ</SectionTitle>
        {p.shiftAdvances.length === 0 ? (
          <div style={{ textAlign: 'center', color: '#666', padding: '8px 0' }}>— авансов не было —</div>
        ) : (
          p.shiftAdvances.map(a => (
            <Row key={a.id} left={a.note || 'Аванс'} right={fkFull(a.amount) + ' сом'} />
          ))
        )}
        <Divider />
        <Row left="ИТОГО АВАНСОВ:" right={fkFull(p.totalAdvances) + ' сом'} bold />

        {/* Доп. недостачи */}
        {p.shiftShortages.length > 0 && (
          <>
            <Divider double />
            <SectionTitle>ДОП. НЕДОСТАЧИ (РУЧНЫЕ)</SectionTitle>
            {p.shiftShortages.map(s => (
              <Row key={s.id} left={s.reason || s.note || 'Недостача'} right={fkFull(s.amount) + ' сом'} />
            ))}
            <Divider />
            <Row left="ИТОГО ДОП. НЕДОСТАЧ:" right={fkFull(p.totalManualShortages) + ' сом'} bold />
          </>
        )}

        <Divider double />

        {/* Зарплата */}
        <SectionTitle>РАСЧЁТ ЗАРПЛАТЫ</SectionTitle>
        <Row left={`Литров × ставка (${p.totalLiters.toFixed(1)} × ${p.salaryRate}):`} right={fkFull(p.grossSalary) + ' сом'} />
        <Row left="− Авансы:"     right={'−' + fkFull(p.totalAdvances) + ' сом'} />
        <Row left="− Недостачи:"  right={'−' + fkFull(p.totalShortages) + ' сом'} />
        <Divider />
        <div style={{ background: '#000', color: '#fff', padding: '10px 12px', margin: '8px 0', textAlign: 'center', fontSize: '15px', fontWeight: 800, letterSpacing: '1px' }}>
          К ВЫПЛАТЕ: {fkFull(p.netSalary)} СОМ
        </div>

        {/* Подпись */}
        <div style={{ marginTop: '32px', display: 'flex', justifyContent: 'space-between', gap: '40px' }}>
          <div style={{ flex: 1, borderTop: '1px solid #000', paddingTop: '6px', textAlign: 'center', fontSize: '11px' }}>
            Подпись кассира
          </div>
          <div style={{ flex: 1, borderTop: '1px solid #000', paddingTop: '6px', textAlign: 'center', fontSize: '11px' }}>
            Подпись принимающего
          </div>
        </div>

        <div style={{ textAlign: 'center', fontSize: '10px', color: '#999', marginTop: '20px', paddingTop: '10px', borderTop: '1px solid #ddd' }}>
          Распечатано {new Date().toLocaleString('ru')} · PIT STOP Management System
        </div>
      </div>
    </Modal>
  )
}

function Row({ left, right, bold, big }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: big ? '4px 0' : '2px 0', fontSize: big ? '14px' : '12px', fontWeight: bold ? 700 : 400 }}>
      <span style={{ flex: 1, paddingRight: '12px' }}>{left}</span>
      <span style={{ whiteSpace: 'nowrap' }}>{right}</span>
    </div>
  )
}
function Divider({ double }) {
  return <div style={{ borderTop: double ? '2px solid #000' : '1px dashed #999', margin: '6px 0' }} />
}
function SectionTitle({ children }) {
  return <div style={{ fontWeight: 800, fontSize: '13px', textAlign: 'center', padding: '8px 0 6px', letterSpacing: '1px' }}>{children}</div>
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
/* ════════════════════════════════════════════════
   КОНФИГУРАЦИЯ РЕЗЕРВУАРОВ
════════════════════════════════════════════════ */
const TANKS_CONFIG = [
  { id: 1, name: 'Резервуар №1', fuel: 'АИ-92', tank: '25', capacity: 25833, color: C.primary },
  { id: 2, name: 'Резервуар №2', fuel: 'АИ-95', tank: '10', capacity: 10634, color: C.green },
  { id: 3, name: 'Резервуар №3', fuel: 'ДТ',    tank: '8',  capacity: 8280,  color: C.amber },
]

/* ════════════════════════════════════════════════
   ПОСТУПЛЕНИЕ ТОПЛИВА
════════════════════════════════════════════════ */
function PageFuelSupply() {
  const [supplies, setSupplies] = useState([
    {
      id: 1, date: '2026-05-05', supplier: 'Газпром нефть', fuel: 'АИ-92',
      liters_doc: 8500, density: 0.745, temperature: 18, price: 65.50, total: 556750,
      doc_number: 'ТТН-2026/0512', driver: 'Иванов В.А.', vehicle: 'А123ВС01',
      tank: '25', level_before_cm: 95, level_after_cm: 124,
      liters_actual: 11200 - 8525, photo: null, note: '',
      created_at: '2026-05-05 14:32',
    },
    {
      id: 2, date: '2026-05-03', supplier: 'Роснефть', fuel: 'АИ-95',
      liters_doc: 4500, density: 0.738, temperature: 16, price: 70.20, total: 315900,
      doc_number: 'ТТН-2026/0498', driver: 'Петров С.М.', vehicle: 'В456ВН01',
      tank: '10', level_before_cm: 72, level_after_cm: 105,
      liters_actual: 5560 - 3421, photo: null, note: '',
      created_at: '2026-05-03 10:15',
    },
  ])

  const [modal, setModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [filterFuel, setFilterFuel] = useState('')
  const [filterSupplier, setFilterSupplier] = useState('')
  const [dateFrom, setDateFrom] = useState('')
  const [dateTo, setDateTo] = useState('')

  // Form state
  const [f, setF] = useState({
    date: todayISO(), supplier: '', fuel: 'АИ-92',
    liters_doc: '', density: '', temperature: '', price: '',
    doc_number: '', driver: '', vehicle: '',
    tank: '25', level_before_cm: '', level_after_cm: '',
    photo: null, note: '',
  })

  function setField(key, value) {
    setF(prev => ({ ...prev, [key]: value }))
  }

  // Auto-set tank when fuel changes
  useEffect(() => {
    const t = TANKS_CONFIG.find(t => t.fuel === f.fuel)
    if (t && f.tank !== t.tank) setField('tank', t.tank)
  }, [f.fuel])

  function openAdd() {
    setEditId(null)
    setF({
      date: todayISO(), supplier: '', fuel: 'АИ-92',
      liters_doc: '', density: '', temperature: '', price: '',
      doc_number: '', driver: '', vehicle: '',
      tank: '25', level_before_cm: '', level_after_cm: '',
      photo: null, note: '',
    })
    setModal(true)
  }

  function handlePhoto(e) {
    const file = e.target.files[0]
    if (!file) return
    setField('photo', URL.createObjectURL(file))
  }

  function handleSave() {
    if (!f.supplier || !f.liters_doc || !f.price) {
      alert('Заполните: поставщик, литры, цена')
      return
    }
    const litersBefore = cmToLiters(f.level_before_cm, f.tank)
    const litersAfter = cmToLiters(f.level_after_cm, f.tank)
    const actual = litersAfter - litersBefore
    const total = parseFloat(f.liters_doc) * parseFloat(f.price)

    const item = {
      id: editId || Date.now(),
      date: f.date,
      supplier: f.supplier,
      fuel: f.fuel,
      liters_doc: parseFloat(f.liters_doc),
      density: parseFloat(f.density) || null,
      temperature: parseFloat(f.temperature) || null,
      price: parseFloat(f.price),
      total,
      doc_number: f.doc_number,
      driver: f.driver,
      vehicle: f.vehicle,
      tank: f.tank,
      level_before_cm: parseFloat(f.level_before_cm) || 0,
      level_after_cm: parseFloat(f.level_after_cm) || 0,
      liters_actual: actual,
      photo: f.photo,
      note: f.note,
      created_at: new Date().toLocaleString('ru'),
    }

    if (editId) {
      setSupplies(p => p.map(s => s.id === editId ? item : s))
    } else {
      setSupplies(p => [item, ...p])
    }
    setModal(false)
  }

  function deleteSupply(id) {
    if (!confirm('Удалить поступление?')) return
    setSupplies(p => p.filter(s => s.id !== id))
  }

  // Расчёты для предпросмотра в форме
  const previewLitersBefore = cmToLiters(f.level_before_cm, f.tank)
  const previewLitersAfter = cmToLiters(f.level_after_cm, f.tank)
  const previewActual = previewLitersAfter - previewLitersBefore
  const previewDiff = previewActual - (parseFloat(f.liters_doc) || 0)
  const previewDiffPct = f.liters_doc > 0 ? (previewDiff / parseFloat(f.liters_doc) * 100).toFixed(1) : 0
  const previewTotal = (parseFloat(f.liters_doc) || 0) * (parseFloat(f.price) || 0)

  // Фильтрация
  const filtered = supplies.filter(s => {
    if (filterFuel && s.fuel !== filterFuel) return false
    if (filterSupplier && !s.supplier.toLowerCase().includes(filterSupplier.toLowerCase())) return false
    if (dateFrom && s.date < dateFrom) return false
    if (dateTo && s.date > dateTo) return false
    return true
  })

  // Статистика
  const stats = filtered.reduce((acc, s) => {
    acc.totalLiters += s.liters_doc
    acc.totalSum += s.total
    acc.count += 1
    if (!acc.byFuel[s.fuel]) acc.byFuel[s.fuel] = { liters: 0, sum: 0, count: 0 }
    acc.byFuel[s.fuel].liters += s.liters_doc
    acc.byFuel[s.fuel].sum += s.total
    acc.byFuel[s.fuel].count += 1
    return acc
  }, { totalLiters: 0, totalSum: 0, count: 0, byFuel: {} })

  const avgPrice = stats.totalLiters > 0 ? stats.totalSum / stats.totalLiters : 0

  return (
    <div>
      <PageHeader
        title="Поступление топлива"
        subtitle={`${filtered.length} поступлений · ${fk(stats.totalLiters)} л · ${fk(stats.totalSum)} сом`}
        actions={
          <>
            <Btn sm outlined>↓ Экспорт</Btn>
            <Btn sm onClick={openAdd}>+ Новое поступление</Btn>
          </>
        }
      />

      <div style={{ padding: '20px 24px' }}>
        {/* KPI */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '12px', marginBottom: '20px' }}>
          <Stat label="Поступлений"      value={stats.count}             unit="накладных"          color={C.primary} icon="🚛" />
          <Stat label="Объём закупки"    value={fk(stats.totalLiters)+' л'} unit="всего литров"    color={C.green}   icon="⛽" />
          <Stat label="Сумма закупки"    value={fk(stats.totalSum)+' сом'} unit="за период"        color={C.amber}   icon="💰" />
          <Stat label="Средняя цена"     value={avgPrice.toFixed(2)+' сом'} unit="за литр"          color={C.purple}  icon="📊" />
        </div>

        {/* По топливу */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '12px', marginBottom: '20px' }}>
          {['АИ-92','АИ-95','ДТ'].map(fuel => {
            const t = stats.byFuel[fuel] || { liters: 0, sum: 0, count: 0 }
            const c = { 'АИ-92': C.primary, 'АИ-95': C.green, 'ДТ': C.amber }[fuel]
            const avg = t.liters > 0 ? t.sum / t.liters : 0
            return (
              <Card key={fuel}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: c }} />
                    <span style={{ fontSize: '13px', fontWeight: 600, color: C.text }}>{fuel}</span>
                  </div>
                  <span style={{ fontSize: '11px', color: C.muted }}>{t.count} поступл.</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <div>
                    <div style={{ fontSize: '10px', color: C.muted, textTransform: 'uppercase', marginBottom: '2px' }}>Литров</div>
                    <div style={{ fontSize: '14px', fontWeight: 700, color: C.text }}>{fk(t.liters)}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '10px', color: C.muted, textTransform: 'uppercase', marginBottom: '2px' }}>Сумма</div>
                    <div style={{ fontSize: '14px', fontWeight: 700, color: c }}>{fk(t.sum)} сом</div>
                  </div>
                </div>
                <div style={{ borderTop: `1px solid ${C.divider}`, paddingTop: '8px', marginTop: '10px', display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: '11px', color: C.muted }}>Ср. цена</span>
                  <span style={{ fontSize: '12px', fontWeight: 600, color: C.text }}>{avg.toFixed(2)} сом/л</span>
                </div>
              </Card>
            )
          })}
        </div>

        {/* Фильтры */}
        <Card p="14px 16px">
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <input type="text" value={filterSupplier} onChange={e => setFilterSupplier(e.target.value)}
              placeholder="🔍 Поиск по поставщику..."
              style={{ flex: 1, minWidth: '200px', background: C.input, border: `1px solid ${C.border}`, borderRadius: '7px', padding: '8px 12px', color: C.text, fontSize: '13px', outline: 'none', fontFamily: 'inherit' }}
            />
            <select value={filterFuel} onChange={e => setFilterFuel(e.target.value)}
              style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '7px 28px 7px 12px', fontSize: '13px', color: C.text, outline: 'none', cursor: 'pointer', appearance: 'none',
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%239ca3af' stroke-width='1.5' fill='none'/%3E%3C/svg%3E")`,
                backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center' }}>
              <option value="">Все виды</option>
              <option>АИ-92</option><option>АИ-95</option><option>ДТ</option>
            </select>
            <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
              style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '7px 12px', fontSize: '13px', color: C.text, outline: 'none', fontFamily: 'inherit' }} />
            <span style={{ color: C.muted }}>—</span>
            <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
              style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '7px 12px', fontSize: '13px', color: C.text, outline: 'none', fontFamily: 'inherit' }} />
            <Btn sm outlined onClick={() => { setFilterFuel(''); setFilterSupplier(''); setDateFrom(''); setDateTo('') }}>Сброс</Btn>
          </div>
        </Card>

        <div style={{ height: '14px' }} />

        {/* Таблица */}
        <Card p="0">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
            <thead>
              <tr style={{ background: '#fafbfc' }}>
                {['Дата','Накладная','Поставщик','Топливо','Литры','Цена','Сумма','Плотн./Темп.','Замер','Сверка',''].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '10px 12px', fontSize: '10px', color: C.muted, fontWeight: 500, letterSpacing: '.3px', textTransform: 'uppercase', borderBottom: `1px solid ${C.border}` }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={11} style={{ textAlign: 'center', padding: '40px', color: C.muted }}>Нет поступлений</td></tr>
              )}
              {filtered.map(s => {
                const c = { 'АИ-92': C.primary, 'АИ-95': C.green, 'ДТ': C.amber }[s.fuel]
                const diff = s.liters_actual - s.liters_doc
                const diffPct = s.liters_doc > 0 ? (diff / s.liters_doc * 100).toFixed(1) : 0
                const diffOk = Math.abs(diffPct) < 1
                return (
                  <tr key={s.id} style={{ borderBottom: `1px solid ${C.divider}` }}>
                    <td style={{ padding: '10px 12px', color: C.text2 }}>{s.date}</td>
                    <td style={{ padding: '10px 12px', color: C.primary, fontWeight: 600 }}>{s.doc_number || '—'}</td>
                    <td style={{ padding: '10px 12px', color: C.text }}>{s.supplier}</td>
                    <td style={{ padding: '10px 12px' }}><Tag color={c} sm>{s.fuel}</Tag></td>
                    <td style={{ padding: '10px 12px', color: C.text2 }}>{fk(s.liters_doc)} л</td>
                    <td style={{ padding: '10px 12px', color: C.muted }}>{s.price?.toFixed(2)} сом</td>
                    <td style={{ padding: '10px 12px', color: C.text, fontWeight: 600 }}>{fk(s.total)} сом</td>
                    <td style={{ padding: '10px 12px', color: C.muted, fontSize: '11px' }}>
                      {s.density ? s.density.toFixed(3) : '—'} / {s.temperature ? s.temperature + '°' : '—'}
                    </td>
                    <td style={{ padding: '10px 12px', color: C.muted, fontSize: '11px' }}>
                      {s.level_before_cm}→{s.level_after_cm} см
                    </td>
                    <td style={{ padding: '10px 12px' }}>
                      {s.liters_actual > 0 && (
                        <span style={{ fontSize: '11px', fontWeight: 600, color: diffOk ? C.green : C.red }}>
                          {diff >= 0 ? '+' : ''}{diff.toFixed(0)} л ({diffPct}%)
                        </span>
                      )}
                    </td>
                    <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                      <button onClick={() => deleteSupply(s.id)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, fontSize: '12px', padding: '4px' }}
                        title="Удалить">🗑</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Card>
      </div>

      {/* Модалка */}
      {modal && (
        <Modal title={editId ? 'Редактировать поступление' : 'Новое поступление топлива'} onClose={() => setModal(false)} size="lg">
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <Field label="Дата" required>
              <Input value={f.date} onChange={v => setField('date', v)} type="date" />
            </Field>
            <Field label="Поставщик" required>
              <Input value={f.supplier} onChange={v => setField('supplier', v)} placeholder="Газпром нефть" />
            </Field>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <Field label="Вид топлива" required>
              <Select value={f.fuel} onChange={v => setField('fuel', v)} options={[
                { value: 'АИ-92', label: '🔵 АИ-92' },
                { value: 'АИ-95', label: '🟢 АИ-95' },
                { value: 'ДТ',    label: '🟠 ДТ' },
              ]} />
            </Field>
            <Field label="№ Накладной (ТТН)">
              <Input value={f.doc_number} onChange={v => setField('doc_number', v)} placeholder="ТТН-2026/0001" />
            </Field>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px' }}>
            <Field label="Литров (по накладной)" required>
              <Input value={f.liters_doc} onChange={v => setField('liters_doc', v)} placeholder="0" type="number" suffix="л" />
            </Field>
            <Field label="Цена за литр" required>
              <Input value={f.price} onChange={v => setField('price', v)} placeholder="0.00" type="number" suffix="сом" />
            </Field>
            <Field label="Итого">
              <div style={{ background: C.input, border: `1px solid ${C.border}`, borderRadius: '7px', padding: '9px 12px', fontSize: '14px', fontWeight: 700, color: C.primary }}>
                {fk(previewTotal)} сом
              </div>
            </Field>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <Field label="Плотность" hint="кг/л при 20°C">
              <Input value={f.density} onChange={v => setField('density', v)} placeholder="0.745" type="number" suffix="кг/л" />
            </Field>
            <Field label="Температура" hint="при сливе">
              <Input value={f.temperature} onChange={v => setField('temperature', v)} placeholder="18" type="number" suffix="°C" />
            </Field>
          </div>

          {/* Замер по градуировке */}
          <div style={{ background: C.primary + '08', border: `1px solid ${C.primary}25`, borderRadius: '8px', padding: '14px', marginBottom: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <div style={{ fontSize: '12px', fontWeight: 600, color: C.primary }}>📏 Замер по градуировочной таблице</div>
              <select value={f.tank} onChange={e => setField('tank', e.target.value)}
                style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '6px', padding: '5px 24px 5px 10px', fontSize: '11px', color: C.text, outline: 'none', cursor: 'pointer', appearance: 'none',
                  backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%239ca3af' stroke-width='1.5' fill='none'/%3E%3C/svg%3E")`,
                  backgroundRepeat: 'no-repeat', backgroundPosition: 'right 6px center' }}>
                <option value="25">Резервуар 25м³</option>
                <option value="10">Резервуар 10м³</option>
                <option value="8">Резервуар 8м³</option>
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
              <div>
                <label style={{ fontSize: '11px', color: C.text2, fontWeight: 500, display: 'block', marginBottom: '4px' }}>Уровень ДО слива</label>
                <Input value={f.level_before_cm} onChange={v => setField('level_before_cm', v)} placeholder="0" type="number" suffix="см" />
                <div style={{ fontSize: '11px', color: C.muted, marginTop: '4px' }}>
                  → <span style={{ color: C.text, fontWeight: 600 }}>{fkFull(previewLitersBefore)} л</span> по таблице
                </div>
              </div>
              <div>
                <label style={{ fontSize: '11px', color: C.text2, fontWeight: 500, display: 'block', marginBottom: '4px' }}>Уровень ПОСЛЕ слива</label>
                <Input value={f.level_after_cm} onChange={v => setField('level_after_cm', v)} placeholder="0" type="number" suffix="см" />
                <div style={{ fontSize: '11px', color: C.muted, marginTop: '4px' }}>
                  → <span style={{ color: C.text, fontWeight: 600 }}>{fkFull(previewLitersAfter)} л</span> по таблице
                </div>
              </div>
            </div>

            {/* Сверка */}
            {previewActual > 0 && (
              <div style={{ background: '#fff', borderRadius: '6px', padding: '10px 12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <div style={{ fontSize: '11px', color: C.muted }}>Фактически залито</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: C.text }}>{fkFull(previewActual)} л</div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '11px', color: C.muted }}>Расхождение с накладной</div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: Math.abs(previewDiffPct) < 1 ? C.green : Math.abs(previewDiffPct) < 3 ? C.amber : C.red }}>
                    {previewDiff >= 0 ? '+' : ''}{previewDiff.toFixed(0)} л ({previewDiffPct}%)
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Доставка */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <Field label="Водитель">
              <Input value={f.driver} onChange={v => setField('driver', v)} placeholder="Иванов В.А." />
            </Field>
            <Field label="Гос. номер машины">
              <Input value={f.vehicle} onChange={v => setField('vehicle', v)} placeholder="А123ВС01" />
            </Field>
          </div>

          <Field label="Заметка">
            <Input value={f.note} onChange={v => setField('note', v)} placeholder="Дополнительная информация..." />
          </Field>

          <Field label="Фото накладной">
            <label style={{ display: 'block', background: C.input, border: `1px dashed ${C.faint}`, borderRadius: '8px', padding: '14px', textAlign: 'center', cursor: 'pointer' }}>
              <input type="file" accept="image/*" capture="environment" onChange={handlePhoto} style={{ display: 'none' }} />
              {f.photo ? (
                <img src={f.photo} alt="накладная" style={{ maxWidth: '100%', maxHeight: '160px', borderRadius: '6px' }} />
              ) : (
                <div>
                  <div style={{ fontSize: '24px', marginBottom: '4px' }}>📷</div>
                  <div style={{ fontSize: '12px', color: C.muted }}>Сфотографировать накладную</div>
                </div>
              )}
            </label>
          </Field>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '8px', marginTop: '8px' }}>
            <Btn outlined onClick={() => setModal(false)}>Отмена</Btn>
            <Btn onClick={handleSave}>{editId ? 'Сохранить изменения' : '+ Добавить поступление'}</Btn>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ════════════════════════════════════════════════
   РЕЗЕРВУАРЫ
════════════════════════════════════════════════ */
function PageTanks() {
  // Текущие уровни (потом из БД)
  const [tanks, setTanks] = useState([
    { id: 1, name: 'Резервуар №1', fuel: 'АИ-92', tank: '25', capacity: 25833, color: C.primary, level_cm: 96, last_check: '2026-05-08 09:30', last_supply: '2026-05-05' },
    { id: 2, name: 'Резервуар №2', fuel: 'АИ-95', tank: '10', capacity: 10634, color: C.green, level_cm: 105, last_check: '2026-05-08 09:30', last_supply: '2026-05-03' },
    { id: 3, name: 'Резервуар №3', fuel: 'ДТ',    tank: '8',  capacity: 8280,  color: C.amber, level_cm: 67, last_check: '2026-05-08 09:30', last_supply: '2026-04-28' },
  ])

  const [measureModal, setMeasureModal] = useState(null)
  const [measureCm, setMeasureCm] = useState('')

  function openMeasure(tank) {
    setMeasureModal(tank)
    setMeasureCm(String(tank.level_cm))
  }

  function saveMeasure() {
    if (!measureCm) return
    const cm = parseFloat(measureCm)
    setTanks(p => p.map(t => t.id === measureModal.id
      ? { ...t, level_cm: cm, last_check: new Date().toLocaleString('ru') }
      : t
    ))
    setMeasureModal(null)
  }

  // Расчёт литров на основе текущего см
  const tanksWithLiters = tanks.map(t => {
    const liters = cmToLiters(t.level_cm, t.tank)
    const pct = (liters / t.capacity) * 100
    return { ...t, liters, pct }
  })

  const totalLiters = tanksWithLiters.reduce((a,t) => a + t.liters, 0)
  const totalCapacity = tanksWithLiters.reduce((a,t) => a + t.capacity, 0)
  const totalPct = (totalLiters / totalCapacity * 100).toFixed(1)

  return (
    <div>
      <PageHeader
        title="Резервуары"
        subtitle={`3 резервуара · Заполнено ${fk(totalLiters)} / ${fk(totalCapacity)} л · ${totalPct}%`}
        actions={
          <Btn sm outlined>↻ Обновить</Btn>
        }
      />

      <div style={{ padding: '20px 24px' }}>
        {/* KPI */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '12px', marginBottom: '24px' }}>
          <Stat label="Всего на складе"  value={fk(totalLiters)+' л'}  unit="фактических литров" color={C.primary} icon="⛽" />
          <Stat label="Вместимость"      value={fk(totalCapacity)+' л'} unit="максимум всего"     color={C.blue} icon="⊖" />
          <Stat label="Заполнение"        value={totalPct + '%'}        unit="общее"             color={parseFloat(totalPct) > 70 ? C.green : parseFloat(totalPct) > 30 ? C.amber : C.red} icon="📊" />
          <Stat label="Свободно"          value={fk(totalCapacity - totalLiters)+' л'} unit="можно залить" color={C.purple} icon="↓" />
        </div>

        {/* Резервуары - визуализация */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '16px', marginBottom: '24px' }}>
          {tanksWithLiters.map(t => {
            const status = t.pct > 70 ? 'high' : t.pct > 30 ? 'medium' : 'low'
            const statusColor = status === 'high' ? C.green : status === 'medium' ? C.amber : C.red
            const statusLabel = status === 'high' ? 'Достаточно' : status === 'medium' ? 'Средний уровень' : 'Низкий уровень'

            return (
              <Card key={t.id} p="0">
                {/* Header */}
                <div style={{ padding: '16px 18px', borderBottom: `1px solid ${C.divider}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '11px', color: C.muted, marginBottom: '2px' }}>{t.name}</div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: t.color }} />
                      <span style={{ fontSize: '15px', fontWeight: 700, color: C.text }}>{t.fuel}</span>
                    </div>
                  </div>
                  <Tag color={statusColor} sm>● {statusLabel}</Tag>
                </div>

                {/* Визуализация */}
                <div style={{ padding: '20px', display: 'flex', gap: '20px', alignItems: 'center' }}>
                  {/* Tank shape */}
                  <div style={{ position: 'relative', width: '80px', height: '160px', flexShrink: 0 }}>
                    <div style={{
                      position: 'absolute', inset: 0,
                      background: '#f3f4f6',
                      borderRadius: '12px',
                      border: `2px solid ${C.faint}`,
                      overflow: 'hidden',
                    }}>
                      {/* Fill */}
                      <div style={{
                        position: 'absolute', bottom: 0, left: 0, right: 0,
                        height: t.pct + '%',
                        background: `linear-gradient(180deg, ${t.color}88 0%, ${t.color} 100%)`,
                        transition: 'height .8s ease',
                      }} />
                      {/* Markings */}
                      {[25, 50, 75].map(m => (
                        <div key={m} style={{
                          position: 'absolute', left: 0, right: 0,
                          bottom: m + '%',
                          height: '1px', background: 'rgba(0,0,0,.06)',
                        }} />
                      ))}
                      {/* Percentage */}
                      <div style={{
                        position: 'absolute', inset: 0,
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '18px', fontWeight: 800,
                        color: t.pct > 50 ? '#fff' : C.text,
                        textShadow: t.pct > 50 ? '0 1px 2px rgba(0,0,0,.2)' : 'none',
                      }}>
                        {Math.round(t.pct)}%
                      </div>
                    </div>
                  </div>

                  {/* Info */}
                  <div style={{ flex: 1 }}>
                    <div style={{ marginBottom: '12px' }}>
                      <div style={{ fontSize: '10px', color: C.muted, textTransform: 'uppercase', marginBottom: '2px' }}>Текущий объём</div>
                      <div style={{ fontSize: '20px', fontWeight: 800, color: C.text, letterSpacing: '-.5px' }}>
                        {fkFull(t.liters)} <span style={{ fontSize: '12px', color: C.muted, fontWeight: 500 }}>л</span>
                      </div>
                    </div>
                    <div style={{ marginBottom: '10px' }}>
                      <div style={{ fontSize: '10px', color: C.muted, textTransform: 'uppercase', marginBottom: '2px' }}>Уровень</div>
                      <div style={{ fontSize: '13px', color: C.text, fontWeight: 600 }}>{t.level_cm} см</div>
                    </div>
                    <div style={{ marginBottom: '10px' }}>
                      <div style={{ fontSize: '10px', color: C.muted, textTransform: 'uppercase', marginBottom: '2px' }}>Вместимость</div>
                      <div style={{ fontSize: '12px', color: C.text2 }}>{fk(t.capacity)} л · {t.tank}м³</div>
                    </div>
                  </div>
                </div>

                {/* Footer */}
                <div style={{ padding: '12px 18px', borderTop: `1px solid ${C.divider}`, background: '#fafbfc' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: C.muted, marginBottom: '8px' }}>
                    <span>Замер: {t.last_check}</span>
                    <span>Поставка: {t.last_supply}</span>
                  </div>
                  <Btn sm outlined onClick={() => openMeasure(t)}>📏 Внести замер</Btn>
                </div>
              </Card>
            )
          })}
        </div>

        {/* Информация о градуировке */}
        <Card>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
            <div style={{ fontSize: '24px', flexShrink: 0 }}>ℹ️</div>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: C.text, marginBottom: '6px' }}>Как работает учёт</div>
              <div style={{ fontSize: '12px', color: C.text2, lineHeight: '1.6' }}>
                Объём в литрах рассчитывается автоматически по <strong>градуировочной таблице</strong> на основе уровня в см.
                Замеры рекомендуется проводить <strong>каждое утро</strong> и <strong>при поступлении топлива</strong>.
                Расхождение фактического остатка с расчётным (продажи + поступления) указывает на возможные потери, испарение или ошибки замера.
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Модалка замера */}
      {measureModal && (
        <Modal title={`Замер · ${measureModal.name}`} onClose={() => setMeasureModal(null)}>
          <div style={{ background: C.input, padding: '14px', borderRadius: '8px', marginBottom: '16px' }}>
            <div style={{ fontSize: '11px', color: C.muted, marginBottom: '4px' }}>Текущее значение в системе</div>
            <div style={{ fontSize: '14px', fontWeight: 600, color: C.text }}>
              {measureModal.level_cm} см · {fkFull(cmToLiters(measureModal.level_cm, measureModal.tank))} л
            </div>
          </div>

          <Field label="Новый замер уровня" required hint="Введите показание щупа в сантиметрах">
            <Input value={measureCm} onChange={setMeasureCm} placeholder="0" type="number" suffix="см" />
          </Field>

          {measureCm && (
            <div style={{ background: measureModal.color + '10', border: `1px solid ${measureModal.color}30`, borderRadius: '8px', padding: '12px', marginBottom: '12px' }}>
              <div style={{ fontSize: '11px', color: C.muted, marginBottom: '4px' }}>Объём по градуировке ({measureModal.tank}м³)</div>
              <div style={{ fontSize: '20px', fontWeight: 700, color: measureModal.color }}>
                {fkFull(cmToLiters(measureCm, measureModal.tank))} <span style={{ fontSize: '12px', color: C.muted, fontWeight: 500 }}>л</span>
              </div>
              <div style={{ fontSize: '11px', color: C.muted, marginTop: '4px' }}>
                Заполнение: {(cmToLiters(measureCm, measureModal.tank) / measureModal.capacity * 100).toFixed(1)}%
              </div>
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
            <Btn outlined onClick={() => setMeasureModal(null)}>Отмена</Btn>
            <Btn onClick={saveMeasure}>Сохранить замер</Btn>
          </div>
        </Modal>
      )}
    </div>
  )
} 

/* ════════════════════════════════════════════════
   КОНТРАГЕНТЫ
════════════════════════════════════════════════ */
function PageCounterparties() {
  const [items, setItems] = useState([
    { id: 1, type: 'supplier', name: 'Газпром нефть',  contact: 'Иванов В.А.', phone: '+996 555 100 200', email: 'gazprom@mail.kg', address: 'г. Бишкек, пр. Манаса 12', balance: -2451890, note: 'Основной поставщик АИ-92' },
    { id: 2, type: 'supplier', name: 'Роснефть',       contact: 'Петров С.М.', phone: '+996 555 200 300', email: 'rosneft@mail.kg', address: 'г. Бишкек', balance: -315900, note: 'Поставщик АИ-95' },
    { id: 3, type: 'supplier', name: 'Лукойл',          contact: 'Сидоров А.К.', phone: '+996 555 300 400', email: '', address: '', balance: 0, note: '' },
    { id: 4, type: 'supplier', name: 'Транс Ош',        contact: 'Алиев Б.', phone: '+996 555 400 500', email: '', address: 'г. Ош', balance: -121280, note: 'Транспортные услуги' },
    { id: 5, type: 'supplier', name: 'Клининг плюс',    contact: '', phone: '+996 555 500 600', email: '', address: '', balance: -8500, note: 'Уборка территории' },
    { id: 6, type: 'employee', name: 'Мамасалиева А.К.', contact: 'Кассир', phone: '+996 700 111 222', email: '', address: '', balance: -25000, note: 'Кассир смены' },
    { id: 7, type: 'employee', name: 'Камалова Э.Б.',    contact: 'Кассир', phone: '+996 700 333 444', email: '', address: '', balance: 0, note: '' },
    { id: 8, type: 'employee', name: 'Ибраимов Т.С.',    contact: 'Администратор', phone: '+996 700 555 666', email: '', address: '', balance: 0, note: '' },
    { id: 9, type: 'client',   name: 'Логист-КГ ОсОО',   contact: 'Бакиев Н.', phone: '+996 312 700 800', email: 'logist@kg.kg', address: '', balance: 145000, note: 'Корпоративный клиент' },
  ])

  const [modal, setModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [filterType, setFilterType] = useState('all')
  const [search, setSearch] = useState('')
  const [f, setF] = useState({})

  const TYPES = {
    supplier: { label: 'Поставщик', color: C.amber, icon: '🚚' },
    client:   { label: 'Клиент',     color: C.green, icon: '👤' },
    employee: { label: 'Сотрудник',  color: C.blue,  icon: '👷' },
  }

  function openAdd() {
    setEditId(null)
    setF({ type: 'supplier', name: '', contact: '', phone: '', email: '', address: '', note: '' })
    setModal(true)
  }

  function openEdit(item) {
    setEditId(item.id)
    setF({ ...item })
    setModal(true)
  }

  function setField(k, v) { setF(p => ({ ...p, [k]: v })) }

  function handleSave() {
    if (!f.name) return alert('Укажите название')
    if (editId) {
      setItems(p => p.map(i => i.id === editId ? { ...i, ...f } : i))
    } else {
      setItems(p => [{ id: Date.now(), balance: 0, ...f }, ...p])
    }
    setModal(false)
  }

  function deleteItem(id) {
    if (!confirm('Удалить контрагента?')) return
    setItems(p => p.filter(i => i.id !== id))
  }

  const filtered = items.filter(i => {
    if (filterType !== 'all' && i.type !== filterType) return false
    if (search) {
      const q = search.toLowerCase()
      const hay = `${i.name} ${i.contact} ${i.phone} ${i.email}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })

  const stats = {
    total: items.length,
    suppliers: items.filter(i => i.type === 'supplier').length,
    clients:   items.filter(i => i.type === 'client').length,
    employees: items.filter(i => i.type === 'employee').length,
    debt:      items.filter(i => i.balance < 0).reduce((a,i) => a + Math.abs(i.balance), 0),
    credit:    items.filter(i => i.balance > 0).reduce((a,i) => a + i.balance, 0),
  }

  return (
    <div>
      <PageHeader
        title="Контрагенты"
        subtitle={`Всего ${stats.total} · Поставщиков ${stats.suppliers} · Клиентов ${stats.clients} · Сотрудников ${stats.employees}`}
        actions={<Btn sm onClick={openAdd}>+ Новый контрагент</Btn>}
      />

      <div style={{ padding: '20px 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '12px', marginBottom: '20px' }}>
          <Stat label="Всего контрагентов" value={stats.total} unit="в базе" color={C.primary} icon="◯" />
          <Stat label="Кредиторская"        value={fk(stats.debt)+' сом'} unit="мы должны" color={C.red} icon="↓" />
          <Stat label="Дебиторская"         value={fk(stats.credit)+' сом'} unit="нам должны" color={C.green} icon="↑" />
          <Stat label="Сальдо"               value={fk(stats.credit - stats.debt)+' сом'} unit="общий итог" color={(stats.credit - stats.debt) >= 0 ? C.green : C.red} icon="⊜" />
        </div>

        <Card p="14px 16px">
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <input type="text" value={search} onChange={e => setSearch(e.target.value)}
              placeholder="🔍 Поиск по имени, телефону, email..."
              style={{ flex: 1, minWidth: '240px', background: C.input, border: `1px solid ${C.border}`, borderRadius: '7px', padding: '8px 12px', color: C.text, fontSize: '13px', outline: 'none', fontFamily: 'inherit' }}
            />
            <div style={{ display: 'flex', gap: '4px', background: C.input, padding: '3px', borderRadius: '8px' }}>
              {[{ v:'all',label:'Все' },{ v:'supplier',label:'Поставщики' },{ v:'client',label:'Клиенты' },{ v:'employee',label:'Сотрудники' }].map(t => (
                <button key={t.v} onClick={() => setFilterType(t.v)} style={{
                  background: filterType === t.v ? '#fff' : 'transparent',
                  border: filterType === t.v ? `1px solid ${C.border}` : '1px solid transparent',
                  borderRadius: '6px', padding: '6px 12px',
                  color: filterType === t.v ? C.text : C.muted,
                  fontSize: '12px', fontWeight: filterType === t.v ? 600 : 400,
                  cursor: 'pointer',
                }}>{t.label}</button>
              ))}
            </div>
          </div>
        </Card>

        <div style={{ height: '14px' }} />

        <Card p="0">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: '#fafbfc' }}>
                {['','Название','Контакт','Телефон','Email','Баланс',''].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '11px 14px', fontSize: '10px', color: C.muted, fontWeight: 500, letterSpacing: '.3px', textTransform: 'uppercase', borderBottom: `1px solid ${C.border}` }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={7} style={{ textAlign: 'center', padding: '40px', color: C.muted }}>Нет контрагентов</td></tr>
              )}
              {filtered.map(i => {
                const t = TYPES[i.type]
                return (
                  <tr key={i.id} style={{ borderBottom: `1px solid ${C.divider}`, cursor: 'pointer' }}
                    onClick={() => openEdit(i)}
                    onMouseEnter={e => e.currentTarget.style.background = '#fafbfc'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}>
                    <td style={{ padding: '12px 14px', width: '40px' }}>
                      <div style={{ width: '34px', height: '34px', borderRadius: '50%', background: t.color + '20', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}>
                        {t.icon}
                      </div>
                    </td>
                    <td style={{ padding: '12px 14px' }}>
                      <div style={{ fontSize: '13px', fontWeight: 600, color: C.text }}>{i.name}</div>
                      <Tag color={t.color} sm>{t.label}</Tag>
                    </td>
                    <td style={{ padding: '12px 14px', color: C.text2 }}>{i.contact || '—'}</td>
                    <td style={{ padding: '12px 14px', color: C.text2 }}>{i.phone || '—'}</td>
                    <td style={{ padding: '12px 14px', color: C.muted, fontSize: '12px' }}>{i.email || '—'}</td>
                    <td style={{ padding: '12px 14px' }}>
                      {i.balance !== 0 ? (
                        <span style={{ fontSize: '13px', fontWeight: 700, color: i.balance > 0 ? C.green : C.red }}>
                          {i.balance > 0 ? '+' : ''}{fkFull(i.balance)} сом
                        </span>
                      ) : <span style={{ color: C.muted }}>—</span>}
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                      <button onClick={e => { e.stopPropagation(); deleteItem(i.id) }}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, fontSize: '13px', padding: '4px' }}>🗑</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Card>
      </div>

      {modal && (
        <Modal title={editId ? 'Редактировать контрагента' : 'Новый контрагент'} onClose={() => setModal(false)}>
          <Field label="Тип" required>
            <Select value={f.type} onChange={v => setField('type', v)} options={[
              { value: 'supplier', label: '🚚 Поставщик' },
              { value: 'client',   label: '👤 Клиент' },
              { value: 'employee', label: '👷 Сотрудник' },
            ]} />
          </Field>
          <Field label="Название / ФИО" required>
            <Input value={f.name} onChange={v => setField('name', v)} placeholder={f.type === 'employee' ? 'Иванов И.И.' : 'ОсОО "Название"'} />
          </Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <Field label={f.type === 'employee' ? 'Должность' : 'Контактное лицо'}>
              <Input value={f.contact} onChange={v => setField('contact', v)} placeholder="" />
            </Field>
            <Field label="Телефон">
              <Input value={f.phone} onChange={v => setField('phone', v)} placeholder="+996 ..." />
            </Field>
          </div>
          <Field label="Email">
            <Input value={f.email} onChange={v => setField('email', v)} placeholder="email@example.com" type="email" />
          </Field>
          <Field label="Адрес">
            <Input value={f.address} onChange={v => setField('address', v)} placeholder="г. Ош, ..." />
          </Field>
          <Field label="Заметка">
            <Input value={f.note} onChange={v => setField('note', v)} placeholder="Дополнительная информация..." />
          </Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '8px' }}>
            <Btn outlined onClick={() => setModal(false)}>Отмена</Btn>
            <Btn onClick={handleSave}>{editId ? 'Сохранить' : 'Добавить'}</Btn>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ════════════════════════════════════════════════
   СПРАВОЧНИК
════════════════════════════════════════════════ */
function PageHandbook() {
  const [tab, setTab] = useState('income')
  const [items, setItems] = useState({
    income: [...INC_CATS.map((c, i) => ({ id: i+1, ...c, active: true }))],
    expense: [...EXP_CATS.map((c, i) => ({ id: i+1, ...c, active: true }))],
    fuel: [
      { id: 1, name: 'АИ-92', color: C.primary, price: 77.9, active: true },
      { id: 2, name: 'АИ-95', color: C.green,    price: 80.9, active: true },
      { id: 3, name: 'ДТ',     color: C.amber,    price: 86.9, active: true },
    ],
  })
  const [modal, setModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [f, setF] = useState({})

  const COLORS = [C.primary, C.green, C.amber, C.red, C.blue, C.purple, C.teal, C.pink, '#f97316', '#dc2626', C.muted]

  const TABS = [
    { id: 'income',  label: 'Статьи доходов',  icon: '↑' },
    { id: 'expense', label: 'Статьи расходов', icon: '↓' },
    { id: 'fuel',    label: 'Виды топлива',    icon: '⛽' },
  ]

  function openAdd() {
    setEditId(null)
    setF({ name: '', color: COLORS[0], price: '', active: true })
    setModal(true)
  }

  function openEdit(item) {
    setEditId(item.id)
    setF({ ...item, price: String(item.price || '') })
    setModal(true)
  }

  function setField(k, v) { setF(p => ({ ...p, [k]: v })) }

  function handleSave() {
    if (!f.name) return alert('Укажите название')
    const item = { ...f, price: parseFloat(f.price) || 0 }
    setItems(prev => ({
      ...prev,
      [tab]: editId
        ? prev[tab].map(i => i.id === editId ? { ...i, ...item } : i)
        : [...prev[tab], { id: Date.now(), ...item }]
    }))
    setModal(false)
  }

  function toggle(id) {
    setItems(prev => ({
      ...prev,
      [tab]: prev[tab].map(i => i.id === id ? { ...i, active: !i.active } : i)
    }))
  }

  function deleteItem(id) {
    if (!confirm('Удалить?')) return
    setItems(prev => ({ ...prev, [tab]: prev[tab].filter(i => i.id !== id) }))
  }

  const list = items[tab] || []

  return (
    <div>
      <PageHeader
        title="Справочник"
        subtitle="Категории, типы топлива и настройки"
        actions={<Btn sm onClick={openAdd}>+ Добавить</Btn>}
      />

      <div style={{ padding: '20px 24px' }}>
        <div style={{ display: 'flex', gap: '4px', background: '#fff', border: `1px solid ${C.border}`, padding: '4px', borderRadius: '10px', width: 'fit-content', marginBottom: '20px' }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)} style={{
              padding: '8px 18px', border: 'none', borderRadius: '7px',
              background: tab === t.id ? C.primary : 'transparent',
              color: tab === t.id ? '#fff' : C.text2,
              fontSize: '13px', fontWeight: tab === t.id ? 600 : 400,
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px',
            }}>
              <span style={{ fontSize: '14px' }}>{t.icon}</span>
              {t.label}
              <span style={{
                background: tab === t.id ? 'rgba(255,255,255,.25)' : C.input,
                color: tab === t.id ? '#fff' : C.muted,
                padding: '1px 7px', borderRadius: '10px', fontSize: '11px',
              }}>{items[t.id]?.length || 0}</span>
            </button>
          ))}
        </div>

        <Card p="0">
          <div style={{ padding: '14px 16px', borderBottom: `1px solid ${C.divider}`, background: '#fafbfc', fontSize: '11px', color: C.muted, fontWeight: 500, letterSpacing: '.3px', textTransform: 'uppercase' }}>
            {TABS.find(t => t.id === tab)?.label} · {list.length} записей
          </div>

          {list.length === 0 && (
            <div style={{ textAlign: 'center', padding: '40px', color: C.muted, fontSize: '13px' }}>Нет записей. Нажмите «+ Добавить»</div>
          )}

          {list.map(i => (
            <div key={i.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px', borderBottom: `1px solid ${C.divider}` }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                <div style={{ width: '5px', height: '32px', background: i.active ? i.color : C.faint, borderRadius: '3px' }} />
                <Tag color={i.active ? i.color : C.muted}>{i.name}</Tag>
                {tab === 'fuel' && i.price > 0 && (
                  <span style={{ fontSize: '12px', color: C.muted }}>· {i.price.toFixed(2)} сом/л</span>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '11px', fontWeight: 500, color: i.active ? C.green : C.muted }}>
                  {i.active ? '● Активна' : '○ Скрыта'}
                </span>
                <button onClick={() => openEdit(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, fontSize: '13px', padding: '4px 6px' }}>✏️</button>
                <button onClick={() => toggle(i.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, fontSize: '13px', padding: '4px 6px' }}>👁</button>
                <button onClick={() => deleteItem(i.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, fontSize: '13px', padding: '4px 6px' }}>🗑</button>
              </div>
            </div>
          ))}
        </Card>
      </div>

      {modal && (
        <Modal title={editId ? 'Редактировать' : 'Добавить'} onClose={() => setModal(false)}>
          <Field label="Название" required>
            <Input value={f.name} onChange={v => setField('name', v)} placeholder={tab === 'fuel' ? 'АИ-100' : 'Название категории'} />
          </Field>
          {tab === 'fuel' && (
            <Field label="Цена за литр" hint="Текущая цена для дашборда">
              <Input value={f.price} onChange={v => setField('price', v)} placeholder="0.00" type="number" suffix="сом" />
            </Field>
          )}
          <Field label="Цвет">
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {COLORS.map(c => (
                <button key={c} onClick={() => setField('color', c)} style={{
                  width: '32px', height: '32px', borderRadius: '50%', background: c,
                  border: f.color === c ? '3px solid ' + C.text : '2px solid transparent',
                  cursor: 'pointer',
                }} />
              ))}
            </div>
          </Field>
          {f.name && (
            <div style={{ background: C.input, padding: '12px', borderRadius: '8px', marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '11px', color: C.muted }}>Превью:</span>
              <Tag color={f.color}>{f.name}</Tag>
            </div>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '8px' }}>
            <Btn outlined onClick={() => setModal(false)}>Отмена</Btn>
            <Btn onClick={handleSave}>{editId ? 'Сохранить' : 'Добавить'}</Btn>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ════════════════════════════════════════════════
   ПОЛЬЗОВАТЕЛИ
════════════════════════════════════════════════ */
function PageUsers() {
  const [users, setUsers] = useState([
    { id: 1, name: 'Рустамбек К.',    email: 'owner@pitstop.kg',   role: 'owner',   phone: '+996 700 100 100', active: true,  last_login: '2026-05-09 10:15' },
    { id: 2, name: 'Ибраимов Т.С.',    email: 'admin@pitstop.kg',   role: 'admin',   phone: '+996 700 200 200', active: true,  last_login: '2026-05-08 18:30' },
    { id: 3, name: 'Мамасалиева А.К.', email: 'cashier@pitstop.kg', role: 'cashier', phone: '+996 700 300 300', active: true,  last_login: '2026-05-09 08:00' },
    { id: 4, name: 'Камалова Э.Б.',    email: 'kamalova@pitstop.kg', role: 'cashier', phone: '+996 700 400 400', active: true,  last_login: '2026-05-08 22:00' },
    { id: 5, name: 'Бывший сотрудник',  email: 'old@pitstop.kg',     role: 'cashier', phone: '',                 active: false, last_login: '2026-03-15 14:00' },
  ])
  const [modal, setModal] = useState(false)
  const [editId, setEditId] = useState(null)
  const [f, setF] = useState({})

  const ROLES = {
    owner:   { label: 'Владелец',       color: C.purple, icon: '👑' },
    admin:   { label: 'Администратор',   color: C.blue,   icon: '⚙' },
    cashier: { label: 'Кассир',          color: C.green,  icon: '💳' },
  }

  function openAdd() {
    setEditId(null)
    setF({ name: '', email: '', phone: '', role: 'cashier', password: '', active: true })
    setModal(true)
  }

  function openEdit(u) {
    setEditId(u.id)
    setF({ ...u, password: '' })
    setModal(true)
  }

  function setField(k, v) { setF(p => ({ ...p, [k]: v })) }

  function handleSave() {
    if (!f.name || !f.email) return alert('Укажите имя и email')
    if (!editId && !f.password) return alert('Укажите пароль')
    if (editId) {
      setUsers(p => p.map(u => u.id === editId ? { ...u, name: f.name, email: f.email, phone: f.phone, role: f.role, active: f.active } : u))
    } else {
      setUsers(p => [{ id: Date.now(), name: f.name, email: f.email, phone: f.phone, role: f.role, active: f.active, last_login: '—' }, ...p])
    }
    setModal(false)
  }

  function toggle(id) {
    setUsers(p => p.map(u => u.id === id ? { ...u, active: !u.active } : u))
  }

  function deleteUser(id) {
    if (!confirm('Удалить пользователя?')) return
    setUsers(p => p.filter(u => u.id !== id))
  }

  return (
    <div>
      <PageHeader
        title="Пользователи"
        subtitle={`${users.length} пользователей · ${users.filter(u => u.active).length} активных`}
        actions={<Btn sm onClick={openAdd}>+ Новый пользователь</Btn>}
      />

      <div style={{ padding: '20px 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '12px', marginBottom: '20px' }}>
          <Stat label="Всего"          value={users.length} unit="пользователей" color={C.primary} icon="◇" />
          <Stat label="Владельцы"      value={users.filter(u => u.role === 'owner').length} unit="полный доступ" color={C.purple} icon="👑" />
          <Stat label="Администраторы"  value={users.filter(u => u.role === 'admin').length} unit="управление" color={C.blue} icon="⚙" />
          <Stat label="Кассиры"         value={users.filter(u => u.role === 'cashier').length} unit="на смене" color={C.green} icon="💳" />
        </div>

        <Card p="0">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: '#fafbfc' }}>
                {['','Имя','Email','Телефон','Роль','Последний вход','Статус',''].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '11px 14px', fontSize: '10px', color: C.muted, fontWeight: 500, letterSpacing: '.3px', textTransform: 'uppercase', borderBottom: `1px solid ${C.border}` }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map(u => {
                const r = ROLES[u.role]
                return (
                  <tr key={u.id} style={{ borderBottom: `1px solid ${C.divider}` }}>
                    <td style={{ padding: '12px 14px', width: '40px' }}>
                      <div style={{ width: '34px', height: '34px', borderRadius: '50%', background: r.color, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '13px', fontWeight: 600 }}>
                        {u.name.slice(0, 1)}
                      </div>
                    </td>
                    <td style={{ padding: '12px 14px', fontWeight: 600, color: C.text }}>{u.name}</td>
                    <td style={{ padding: '12px 14px', color: C.text2, fontSize: '12px' }}>{u.email}</td>
                    <td style={{ padding: '12px 14px', color: C.muted, fontSize: '12px' }}>{u.phone || '—'}</td>
                    <td style={{ padding: '12px 14px' }}>
                      <Tag color={r.color} sm>{r.icon} {r.label}</Tag>
                    </td>
                    <td style={{ padding: '12px 14px', color: C.muted, fontSize: '11px' }}>{u.last_login}</td>
                    <td style={{ padding: '12px 14px' }}>
                      <Tag color={u.active ? C.green : C.muted} sm>{u.active ? '● Активен' : '○ Заблок.'}</Tag>
                    </td>
                    <td style={{ padding: '12px 14px', textAlign: 'right' }}>
                      <button onClick={() => openEdit(u)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, fontSize: '13px', padding: '4px 6px' }}>✏️</button>
                      <button onClick={() => toggle(u.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, fontSize: '13px', padding: '4px 6px' }}>{u.active ? '🚫' : '✓'}</button>
                      <button onClick={() => deleteUser(u.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, fontSize: '13px', padding: '4px 6px' }}>🗑</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Card>
      </div>

      {modal && (
        <Modal title={editId ? 'Редактировать пользователя' : 'Новый пользователь'} onClose={() => setModal(false)}>
          <Field label="Имя и фамилия" required>
            <Input value={f.name} onChange={v => setField('name', v)} placeholder="Иванов И.И." />
          </Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <Field label="Email" required>
              <Input value={f.email} onChange={v => setField('email', v)} placeholder="email@pitstop.kg" type="email" />
            </Field>
            <Field label="Телефон">
              <Input value={f.phone} onChange={v => setField('phone', v)} placeholder="+996 ..." type="tel" />
            </Field>
          </div>
          <Field label="Роль" required>
            <Select value={f.role} onChange={v => setField('role', v)} options={[
              { value: 'owner',   label: '👑 Владелец' },
              { value: 'admin',   label: '⚙ Администратор' },
              { value: 'cashier', label: '💳 Кассир' },
            ]} />
          </Field>
          <Field label={editId ? 'Новый пароль (если меняете)' : 'Пароль'} required={!editId}>
            <Input value={f.password} onChange={v => setField('password', v)} placeholder="Минимум 6 символов" type="password" />
          </Field>
          {editId && (
            <Field label="Статус">
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                <input type="checkbox" checked={f.active} onChange={e => setField('active', e.target.checked)} style={{ accentColor: C.primary }} />
                <span style={{ fontSize: '13px', color: C.text }}>Активен (может входить в систему)</span>
              </label>
            </Field>
          )}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '8px' }}>
            <Btn outlined onClick={() => setModal(false)}>Отмена</Btn>
            <Btn onClick={handleSave}>{editId ? 'Сохранить' : 'Создать пользователя'}</Btn>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ════════════════════════════════════════════════
   НАСТРОЙКИ
════════════════════════════════════════════════ */
function PageSettings() {
  const [salaryRate, setSalaryRate] = useState('0.5')
  const [prices, setPrices] = useState({ '92': '77.9', '95': '80.9', 'dt': '86.9' })
  const [notifs, setNotifs] = useState({ shifts: true, low_fuel: true, daily_report: false })
  const [saved, setSaved] = useState(false)

  function save() {
    setSaved(true)
    setTimeout(() => setSaved(false), 2000)
  }

  return (
    <div>
      <PageHeader title="Настройки" subtitle="Конфигурация системы" />

      <div style={{ padding: '20px 24px', maxWidth: '720px' }}>

        {/* Зарплата */}
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
            <span style={{ fontSize: '18px' }}>👷</span>
            <div style={{ fontSize: '15px', fontWeight: 600, color: C.text }}>Зарплата кассиров</div>
          </div>
          <div style={{ fontSize: '12px', color: C.muted, marginBottom: '16px' }}>Ставка за каждый проданный литр топлива</div>
          <Field label="Ставка за литр" hint={`При продаже 1000 л зарплата = ${fk(parseFloat(salaryRate || 0) * 1000)} сом`}>
            <Input value={salaryRate} onChange={setSalaryRate} type="number" suffix="сом/л" />
          </Field>
          <Btn onClick={save}>{saved ? '✓ Сохранено' : 'Сохранить'}</Btn>
        </Card>

        <div style={{ height: '14px' }} />

        {/* Цены топлива */}
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '4px' }}>
            <span style={{ fontSize: '18px' }}>⛽</span>
            <div style={{ fontSize: '15px', fontWeight: 600, color: C.text }}>Цены на топливо</div>
          </div>
          <div style={{ fontSize: '12px', color: C.muted, marginBottom: '16px' }}>Текущие розничные цены (отображаются в дашборде)</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '14px' }}>
            <Field label="АИ-92">
              <Input value={prices['92']} onChange={v => setPrices(p => ({ ...p, '92': v }))} type="number" suffix="сом/л" />
            </Field>
            <Field label="АИ-95">
              <Input value={prices['95']} onChange={v => setPrices(p => ({ ...p, '95': v }))} type="number" suffix="сом/л" />
            </Field>
            <Field label="ДТ">
              <Input value={prices['dt']} onChange={v => setPrices(p => ({ ...p, 'dt': v }))} type="number" suffix="сом/л" />
            </Field>
          </div>
          <Btn onClick={save}>{saved ? '✓ Сохранено' : 'Обновить цены'}</Btn>
        </Card>

        <div style={{ height: '14px' }} />

        {/* Уведомления */}
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
            <span style={{ fontSize: '18px' }}>🔔</span>
            <div style={{ fontSize: '15px', fontWeight: 600, color: C.text }}>Уведомления</div>
          </div>
          {[
            { key: 'shifts',       label: 'Открытие/закрытие смен', desc: 'Уведомлять об операциях со сменами' },
            { key: 'low_fuel',     label: 'Низкий уровень топлива', desc: 'Когда остаток в резервуаре < 20%' },
            { key: 'daily_report', label: 'Ежедневный отчёт',        desc: 'Сводка за день каждый вечер на email' },
          ].map(n => (
            <label key={n.key} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 0', borderBottom: `1px solid ${C.divider}`, cursor: 'pointer' }}>
              <div>
                <div style={{ fontSize: '13px', color: C.text, fontWeight: 500 }}>{n.label}</div>
                <div style={{ fontSize: '11px', color: C.muted, marginTop: '2px' }}>{n.desc}</div>
              </div>
              <div style={{ position: 'relative', width: '40px', height: '22px' }}>
                <input type="checkbox" checked={notifs[n.key]} onChange={e => setNotifs(p => ({ ...p, [n.key]: e.target.checked }))}
                  style={{ position: 'absolute', opacity: 0, width: '100%', height: '100%', cursor: 'pointer', zIndex: 1 }} />
                <div style={{
                  position: 'absolute', inset: 0,
                  background: notifs[n.key] ? C.primary : C.faint,
                  borderRadius: '11px', transition: 'background .15s',
                }}>
                  <div style={{
                    position: 'absolute', top: '2px',
                    left: notifs[n.key] ? '20px' : '2px',
                    width: '18px', height: '18px',
                    background: '#fff', borderRadius: '50%',
                    transition: 'left .15s', boxShadow: '0 1px 3px rgba(0,0,0,.2)',
                  }} />
                </div>
              </div>
            </label>
          ))}
        </Card>

        <div style={{ height: '14px' }} />

        {/* О компании */}
        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '16px' }}>
            <span style={{ fontSize: '18px' }}>🏢</span>
            <div style={{ fontSize: '15px', fontWeight: 600, color: C.text }}>О компании</div>
          </div>
          <Field label="Название АЗС">
            <Input value="PIT STOP" onChange={() => {}} />
          </Field>
          <Field label="Адрес">
            <Input value="г. Ош, Кыргызстан" onChange={() => {}} />
          </Field>
          <Field label="Часовой пояс">
            <Select value="Asia/Bishkek" onChange={() => {}} options={[
              { value: 'Asia/Bishkek', label: '🌏 Asia/Bishkek (UTC+6)' },
            ]} />
          </Field>
          <Btn onClick={save}>{saved ? '✓ Сохранено' : 'Сохранить'}</Btn>
        </Card>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════
   СЧЕТА (отдельная страница)
════════════════════════════════════════════════ */
function PageAccounts() {
  return (
    <div>
      <PageHeader
        title="Счета"
        subtitle="Управление банковскими счетами и кассами"
        actions={<Btn sm>+ Новый счёт</Btn>}
      />
      <div style={{ padding: '20px 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: '14px', marginBottom: '20px' }}>
          {ACCOUNTS.map(a => (
            <Card key={a.id}>
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  <div style={{ width: '48px', height: '48px', background: a.color + '15', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '20px' }}>
                    {a.icon}
                  </div>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 600, color: C.text }}>{a.name}</div>
                    <div style={{ fontSize: '11px', color: C.muted, marginTop: '2px' }}>
                      {a.type === 'cash' ? 'Наличные' : a.type === 'bank' ? 'Банковский счёт' : 'Карта'}
                    </div>
                  </div>
                </div>
                <Tag color={C.green} sm>● Активен</Tag>
              </div>
              <div style={{ borderTop: `1px solid ${C.divider}`, marginTop: '16px', paddingTop: '14px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                <div>
                  <div style={{ fontSize: '10px', color: C.muted, textTransform: 'uppercase' }}>Баланс</div>
                  <div style={{ fontSize: '22px', fontWeight: 800, color: a.balance >= 0 ? C.text : C.red, letterSpacing: '-.5px' }}>
                    {fkFull(a.balance)} <span style={{ fontSize: '12px', color: C.muted, fontWeight: 500 }}>сом</span>
                  </div>
                </div>
                <Btn sm outlined>Подробнее →</Btn>
              </div>
            </Card>
          ))}
        </div>

        <Card>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: C.text }}>Общий баланс</div>
              <div style={{ fontSize: '11px', color: C.muted, marginTop: '2px' }}>Сумма по всем счетам</div>
            </div>
            <div style={{ fontSize: '28px', fontWeight: 800, color: C.text }}>
              {fkFull(ACCOUNTS.reduce((a,x) => a + x.balance, 0))} <span style={{ fontSize: '14px', color: C.muted, fontWeight: 500 }}>сом</span>
            </div>
          </div>
        </Card>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════
   P&L ОТЧЁТ
════════════════════════════════════════════════ */
function PageReportPL() {
  const [period, setPeriod] = useState('5')

  const PL = {
    3: { rev: 2538587, cogs: 2026685, gross: 511902, opex: 167852, net: 344050, fuel_rev: 2330000, shop_rev: 208587 },
    4: { rev: 2988689, cogs: 2342954, gross: 645736, opex: 83857,  net: 561879, fuel_rev: 2740000, shop_rev: 248689 },
    5: { rev: 408199,  cogs: 318721,  gross: 89478,  opex: 76174,  net: 13304,  fuel_rev: 380000,  shop_rev: 28199 },
  }

  const pl = PL[parseInt(period)] || PL[5]
  const grossMargin = (pl.gross / pl.rev * 100).toFixed(1)
  const netMargin = (pl.net / pl.rev * 100).toFixed(1)

  return (
    <div>
      <PageHeader
        title="P&L отчёт"
        subtitle="Прибыли и убытки"
        actions={
          <>
            <Select value={period} onChange={setPeriod} options={[
              { value: '3', label: 'Март 2026' },
              { value: '4', label: 'Апрель 2026' },
              { value: '5', label: 'Май 2026' },
            ]} />
            <Btn sm outlined>↓ Экспорт PDF</Btn>
          </>
        }
      />
      <div style={{ padding: '20px 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '12px', marginBottom: '20px' }}>
          <Stat label="Выручка"          value={fk(pl.rev)+' сом'}  unit="за период" color={C.primary} icon="💰" />
          <Stat label="Валовая прибыль"  value={fk(pl.gross)+' сом'} unit={`${grossMargin}% маржа`} color={C.green} icon="📈" />
          <Stat label="Чистая прибыль"   value={fk(pl.net)+' сом'}   unit={`${netMargin}% маржа`} color={C.green} icon="✓" />
          <Stat label="Опер. расходы"    value={fk(pl.opex)+' сом'}  unit="за период" color={C.amber} icon="📉" />
        </div>

        <Card>
          <div style={{ fontSize: '14px', fontWeight: 600, color: C.text, marginBottom: '16px' }}>Отчёт о прибылях и убытках</div>

          {[
            { label: '📥 ДОХОДЫ',                                  bold: true, header: true },
            { label: 'Выручка от продажи топлива',                  val: pl.fuel_rev, indent: true },
            { label: 'Выручка магазина',                            val: pl.shop_rev, indent: true },
            { label: 'ИТОГО ВЫРУЧКА',                                val: pl.rev, bold: true, sep: true },
            { label: '📤 СЕБЕСТОИМОСТЬ',                            bold: true, header: true },
            { label: 'Себестоимость топлива',                       val: -Math.round(pl.cogs * 0.92), indent: true },
            { label: 'Себестоимость товаров магазина',              val: -Math.round(pl.cogs * 0.08), indent: true },
            { label: 'ИТОГО СЕБЕСТОИМОСТЬ',                          val: -pl.cogs, bold: true, sep: true },
            { label: '📊 ВАЛОВАЯ ПРИБЫЛЬ',                          val: pl.gross, bold: true, highlight: true },
            { label: '💸 ОПЕРАЦИОННЫЕ РАСХОДЫ',                      bold: true, header: true },
            { label: 'Зарплата персонала',                          val: -Math.round(pl.opex * 0.5), indent: true },
            { label: 'Аренда и коммунальные',                       val: -Math.round(pl.opex * 0.2), indent: true },
            { label: 'Транспорт и логистика',                       val: -Math.round(pl.opex * 0.15), indent: true },
            { label: 'Прочие расходы',                              val: -Math.round(pl.opex * 0.15), indent: true },
            { label: 'ИТОГО ОПЕР. РАСХОДЫ',                          val: -pl.opex, bold: true, sep: true },
            { label: '✅ ЧИСТАЯ ПРИБЫЛЬ',                            val: pl.net, bold: true, highlight: true, big: true },
          ].map((r, i) => (
            <div key={i} style={{
              display: 'flex', justifyContent: 'space-between',
              padding: r.header ? '14px 0 6px' : '8px 0',
              borderBottom: r.sep ? `1px solid ${C.text}` : (!r.header && !r.highlight) ? `1px solid ${C.divider}` : 'none',
              background: r.highlight ? (r.val >= 0 ? C.green + '10' : C.red + '10') : 'transparent',
              padding: r.highlight ? '12px' : (r.header ? '14px 0 6px' : '8px 0'),
              paddingLeft: r.indent ? '20px' : (r.highlight ? '12px' : '0'),
              marginTop: r.header ? '12px' : 0,
              marginBottom: r.highlight ? '8px' : 0,
              borderRadius: r.highlight ? '8px' : 0,
            }}>
              <span style={{
                fontSize: r.big ? '15px' : (r.bold ? '13px' : '12px'),
                color: r.indent ? C.text2 : (r.highlight ? (r.val >= 0 ? C.green : C.red) : C.text),
                fontWeight: r.bold ? 700 : 400,
                textTransform: r.bold && !r.indent ? 'uppercase' : 'none',
                letterSpacing: r.bold && !r.indent ? '.3px' : 0,
              }}>{r.label}</span>
              {!r.header && (
                <span style={{
                  fontSize: r.big ? '18px' : (r.bold ? '14px' : '13px'),
                  fontWeight: r.bold ? 800 : 500,
                  color: r.highlight ? (r.val >= 0 ? C.green : C.red) : (r.val < 0 ? C.red : C.text),
                }}>
                  {r.val < 0 ? '−' : ''}{fkFull(Math.abs(r.val))} сом
                </span>
              )}
            </div>
          ))}
        </Card>

        <div style={{ height: '14px' }} />

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
          <Card>
            <div style={{ fontSize: '13px', fontWeight: 600, color: C.text, marginBottom: '14px' }}>Ключевые метрики</div>
            {[
              { label: 'Валовая маржа',     val: grossMargin + '%', color: C.green },
              { label: 'Чистая маржа',       val: netMargin + '%',   color: C.primary },
              { label: 'Выручка / расходы',  val: ((pl.rev / (pl.cogs + pl.opex)) * 100).toFixed(0) + '%', color: C.amber },
              { label: 'Доля топлива',       val: ((pl.fuel_rev / pl.rev) * 100).toFixed(0) + '%', color: C.blue },
            ].map((m, i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: i < 3 ? `1px solid ${C.divider}` : 'none' }}>
                <span style={{ fontSize: '12px', color: C.text2 }}>{m.label}</span>
                <span style={{ fontSize: '14px', fontWeight: 700, color: m.color }}>{m.val}</span>
              </div>
            ))}
          </Card>

          <Card>
            <div style={{ fontSize: '13px', fontWeight: 600, color: C.text, marginBottom: '14px' }}>Структура выручки</div>
            <div style={{ marginBottom: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '6px' }}>
                <span style={{ color: C.text2 }}>⛽ Топливо</span>
                <span style={{ fontWeight: 600, color: C.primary }}>{fk(pl.fuel_rev)} сом · {((pl.fuel_rev/pl.rev)*100).toFixed(0)}%</span>
              </div>
              <div style={{ height: '6px', background: C.divider, borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: ((pl.fuel_rev/pl.rev)*100)+'%', background: C.primary }} />
              </div>
            </div>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '6px' }}>
                <span style={{ color: C.text2 }}>🛒 Магазин</span>
                <span style={{ fontWeight: 600, color: C.green }}>{fk(pl.shop_rev)} сом · {((pl.shop_rev/pl.rev)*100).toFixed(0)}%</span>
              </div>
              <div style={{ height: '6px', background: C.divider, borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: ((pl.shop_rev/pl.rev)*100)+'%', background: C.green }} />
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════
   CASHFLOW ОТЧЁТ
════════════════════════════════════════════════ */
function PageReportCF() {
  const months = [
    { m: 'Декабрь',  inc: 1850000, exp: 1620000, net: 230000  },
    { m: 'Январь',   inc: 2100000, exp: 1815000, net: 285000  },
    { m: 'Февраль',  inc: 2380000, exp: 2068000, net: 312000  },
    { m: 'Март',     inc: 2538587, exp: 2780180, net: -241593 },
    { m: 'Апрель',   inc: 2988689, exp: 2193930, net: 794759  },
    { m: 'Май',      inc: 408199,  exp: 246268,  net: 161931  },
  ]

  const totalInc = months.reduce((a,m) => a + m.inc, 0)
  const totalExp = months.reduce((a,m) => a + m.exp, 0)

  return (
    <div>
      <PageHeader
        title="Cashflow"
        subtitle="Движение денежных средств за 6 месяцев"
        actions={<Btn sm outlined>↓ Экспорт PDF</Btn>}
      />

      <div style={{ padding: '20px 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '12px', marginBottom: '20px' }}>
          <Stat label="Поступления"  value={fk(totalInc)+' сом'} unit="за 6 мес." color={C.green} icon="↑" />
          <Stat label="Выплаты"       value={fk(totalExp)+' сом'} unit="за 6 мес." color={C.red}   icon="↓" />
          <Stat label="Чистый поток"  value={fk(totalInc-totalExp)+' сом'} unit="за период" color={(totalInc-totalExp)>=0?C.green:C.red} icon="🔄" />
          <Stat label="Текущий баланс" value={fk(823612)+' сом'} unit="на счетах" color={C.blue} icon="🏦" />
        </div>

        <Card>
          <div style={{ fontSize: '14px', fontWeight: 600, color: C.text, marginBottom: '14px' }}>Динамика по месяцам</div>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={months} barSize={28}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
              <XAxis dataKey="m" tick={{ fontSize: 11, fill: C.muted }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} tickFormatter={v => fk(v)} width={50} />
              <Tooltip contentStyle={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: '8px', fontSize: '12px' }}
                formatter={(v, n) => [fk(v) + ' сом', n === 'inc' ? 'Доход' : n === 'exp' ? 'Расход' : 'Чистый']} />
              <Bar dataKey="inc" name="inc" fill={C.green} radius={[3,3,0,0]} />
              <Bar dataKey="exp" name="exp" fill={C.red}   radius={[3,3,0,0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>

        <div style={{ height: '14px' }} />

        <Card p="0">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: '#fafbfc' }}>
                {['Месяц','Поступления','Выплаты','Чистый поток','Накопительно'].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '11px 16px', fontSize: '10px', color: C.muted, fontWeight: 500, letterSpacing: '.3px', textTransform: 'uppercase', borderBottom: `1px solid ${C.border}` }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {months.map((m, i) => {
                const cum = months.slice(0, i+1).reduce((a,x) => a + x.net, 0)
                return (
                  <tr key={m.m} style={{ borderBottom: `1px solid ${C.divider}` }}>
                    <td style={{ padding: '12px 16px', fontWeight: 600, color: C.text }}>{m.m}</td>
                    <td style={{ padding: '12px 16px', color: C.green, fontWeight: 600 }}>+{fkFull(m.inc)} сом</td>
                    <td style={{ padding: '12px 16px', color: C.red, fontWeight: 600 }}>−{fkFull(m.exp)} сом</td>
                    <td style={{ padding: '12px 16px', fontWeight: 700, color: m.net >= 0 ? C.green : C.red }}>
                      {m.net >= 0 ? '+' : ''}{fkFull(m.net)} сом
                    </td>
                    <td style={{ padding: '12px 16px', fontWeight: 600, color: cum >= 0 ? C.text : C.red }}>
                      {cum >= 0 ? '+' : ''}{fkFull(cum)} сом
                    </td>
                  </tr>
                )
              })}
              <tr style={{ background: '#fafbfc', borderTop: `2px solid ${C.text}` }}>
                <td style={{ padding: '14px 16px', fontWeight: 700, fontSize: '13px', textTransform: 'uppercase', letterSpacing: '.3px' }}>ИТОГО</td>
                <td style={{ padding: '14px 16px', color: C.green, fontWeight: 700 }}>+{fkFull(totalInc)} сом</td>
                <td style={{ padding: '14px 16px', color: C.red, fontWeight: 700 }}>−{fkFull(totalExp)} сом</td>
                <td colSpan={2} style={{ padding: '14px 16px', fontSize: '15px', fontWeight: 800, color: (totalInc-totalExp)>=0?C.green:C.red }}>
                  {(totalInc-totalExp)>=0?'+':''}{fkFull(totalInc-totalExp)} сом
                </td>
              </tr>
            </tbody>
          </table>
        </Card>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════
   МОЙ ОТЧЁТ (для кассира)
════════════════════════════════════════════════ */
function PageMyReport() {
  const { user } = useAuth()
  const [date, setDate] = useState(todayISO())
  const [sales, setSales] = useState([])
  const [loading, setLoading] = useState(false)
  const SALARY_RATE = 0.5

  useEffect(() => { load() }, [date])

  async function load() {
    setLoading(true)
    try {
      const { data } = await supabase.from('azs_selling')
        .select('TransactionDatetime,FuelName,Volume,ShopCost,BasePaymentTypeKey')
        .gte('TransactionDatetime', date + 'T00:00:00')
        .lte('TransactionDatetime', date + 'T23:59:59')
      setSales(data || [])
    } catch (e) { console.error(e) }
    setLoading(false)
  }

  const totalRev = sales.reduce((a,s) => a + parseFloat(s.ShopCost || 0), 0)
  const totalVol = sales.reduce((a,s) => a + parseFloat(s.Volume || 0), 0)
  const salary = totalVol * SALARY_RATE

  const fuelStats = {}
  sales.forEach(s => {
    const f = fixFuel(s.FuelName)
    if (!fuelStats[f]) fuelStats[f] = { vol: 0, rev: 0, cnt: 0 }
    fuelStats[f].vol += parseFloat(s.Volume || 0)
    fuelStats[f].rev += parseFloat(s.ShopCost || 0)
    fuelStats[f].cnt += 1
  })

  return (
    <div>
      <PageHeader
        title="Мой отчёт"
        subtitle={user?.name}
        actions={
          <input type="date" value={date} onChange={e => setDate(e.target.value)}
            style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '7px 12px', fontSize: '13px', color: C.text, outline: 'none', fontFamily: 'inherit' }} />
        }
      />
      <div style={{ padding: '20px 24px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '12px', marginBottom: '20px' }}>
          <Stat label="Выручка" value={fk(totalRev)+' сом'} unit="за день" color={C.primary} icon="💰" />
          <Stat label="Литров" value={totalVol.toFixed(1)+' л'} unit="продано" color={C.green} icon="⛽" />
          <Stat label="Чеков" value={sales.length} unit="транзакций" color={C.amber} icon="🧾" />
          <Stat label="Зарплата" value={fk(salary)+' сом'} unit={`${SALARY_RATE} сом/л`} color={C.purple} icon="👷" />
        </div>
      </div>
    </div>
  )
}

/* ════════════════════════════════════════════════
   ДАШБОРД КАССИРА
════════════════════════════════════════════════ */
function PageCashierDashboard() {
  const { user } = useAuth()
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768)
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const [selectedCashier, setSelectedCashier] = useState(user?.name || '')
  const [periodFrom, setPeriodFrom] = useState(new Date(new Date().setDate(1)).toISOString().slice(0,10))
  const [periodTo, setPeriodTo]     = useState(todayISO())

  const [reports, setReports]       = useState([])
  const [allCashiers, setAllCashiers] = useState([])
  const [allShifts, setAllShifts]   = useState([])
  const [salaryRate, setSalaryRate] = useState(0.5)
  const [loading, setLoading]       = useState(true)
  const [reportShift, setReportShift] = useState(null)

  useEffect(() => { init() }, [])
  useEffect(() => { if (!loading) loadData() }, [selectedCashier, periodFrom, periodTo])

  async function init() {
    setLoading(true)
    const settings = await API.getSettings()
    setSalaryRate(parseFloat(settings.salary_rate || '0.5'))

    const { data: shifts } = await supabase.from('azs_shift')
      .select('*').order('ShiftKey', { ascending: false }).limit(200)
    setAllShifts(shifts || [])

    const cashiers = [...new Set((shifts || []).map(s => s.OperatorName).filter(Boolean))]
    setAllCashiers(cashiers)

    setLoading(false)
  }

  async function loadData() {
    const cashier = selectedCashier || null
    const r = await API.getShiftReports({ dateFrom: periodFrom, dateTo: periodTo, cashier })
    setReports(r)
  }

  // Расчёты на основе сданных отчётов (там уже всё посчитано)
  const totalLiters    = reports.reduce((a,r) => a + (+r.liters_total||0), 0)
  const totalCash      = reports.reduce((a,r) => a + (+r.cash_handed||0), 0)
  const totalCard      = reports.reduce((a,r) => a + (+r.card_handed||0), 0)
  const totalNoncash   = reports.reduce((a,r) => a + (+r.noncash_handed||0), 0)
  const totalTalon     = reports.reduce((a,r) => a + (+r.talon_handed||0), 0)
  const totalShortages = reports.reduce((a,r) => a + (+r.shortages||0), 0)
  const totalSalary    = reports.reduce((a,r) => a + (+r.salary||0), 0)
  const totalSubmitted = totalCash + totalCard + totalNoncash + totalTalon

  const byDay = {}
  reports.forEach(r => {
    if (!byDay[r.date]) byDay[r.date] = { date: r.date, liters: 0, salary: 0, submitted: 0 }
    byDay[r.date].liters += (+r.liters_total||0)
    byDay[r.date].salary += (+r.salary||0)
    byDay[r.date].submitted += (+r.cash_handed||0) + (+r.card_handed||0) + (+r.noncash_handed||0) + (+r.talon_handed||0)
  })
  const daysSorted = Object.values(byDay).sort((a,b) => a.date.localeCompare(b.date))

  if (loading) return <div style={{ padding: '60px', textAlign: 'center', color: C.muted }}>Загрузка...</div>

  return (
    <div>
      <PageHeader
        title={`Привет, ${user?.name || 'Кассир'}!`}
        subtitle={`${selectedCashier || 'Все кассиры'} · ${periodFrom} — ${periodTo}`}
      />

      <div style={{ padding: isMobile ? '14px' : '20px 24px' }}>

        <Card p="14px 16px">
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '12px', color: C.muted, fontWeight: 500 }}>👤 Имя:</span>
            <select value={selectedCashier} onChange={e => setSelectedCashier(e.target.value)}
              style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '7px 28px 7px 12px', fontSize: '13px', color: C.text, outline: 'none', cursor: 'pointer', appearance: 'none',
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%239ca3af' stroke-width='1.5' fill='none'/%3E%3C/svg%3E")`,
                backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center', minWidth: '180px' }}>
              <option value="">Все кассиры</option>
              {allCashiers.map(c => <option key={c} value={c}>{c}</option>)}
            </select>

            <span style={{ fontSize: '12px', color: C.muted, fontWeight: 500, marginLeft: '8px' }}>📅 Период:</span>
            <input type="date" value={periodFrom} onChange={e => setPeriodFrom(e.target.value)}
              style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '7px 12px', fontSize: '13px', color: C.text, outline: 'none', fontFamily: 'inherit' }} />
            <span style={{ color: C.muted }}>—</span>
            <input type="date" value={periodTo} onChange={e => setPeriodTo(e.target.value)}
              style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '7px 12px', fontSize: '13px', color: C.text, outline: 'none', fontFamily: 'inherit' }} />

            {!isMobile && (
              <>
                <Btn sm outlined onClick={() => { setPeriodFrom(todayISO()); setPeriodTo(todayISO()) }}>Сегодня</Btn>
                <Btn sm outlined onClick={() => {
                  const d = new Date(); d.setDate(d.getDate() - 7)
                  setPeriodFrom(d.toISOString().slice(0,10)); setPeriodTo(todayISO())
                }}>Неделя</Btn>
                <Btn sm outlined onClick={() => {
                  setPeriodFrom(new Date(new Date().setDate(1)).toISOString().slice(0,10))
                  setPeriodTo(todayISO())
                }}>Месяц</Btn>
              </>
            )}
          </div>
        </Card>

        <div style={{ height: '14px' }} />

        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4,1fr)', gap: '10px', marginBottom: '14px' }}>
          <Stat label="Литров" value={totalLiters.toFixed(0)} unit={`${reports.length} смен`} color={C.primary} icon="⛽" />
          <Stat label="Сдано выручки" value={fk(totalSubmitted)+' сом'} unit="за период" color={C.green} icon="💰" />
          <Stat label="Недостачи" value={fk(totalShortages)+' сом'} unit="за период" color={C.red} icon="⚠️" />
          <Stat label="К выплате" value={fk(totalSalary)+' сом'} unit={`ставка ${salaryRate}`} color={totalSalary >= 0 ? C.purple : C.red} icon="👷" />
        </div>

        <Card>
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px', flexWrap: 'wrap' }}>
            <div style={{ width: '72px', height: '72px', background: C.purple + '15', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '34px', flexShrink: 0 }}>
              💰
            </div>
            <div style={{ flex: 1, minWidth: '200px' }}>
              <div style={{ fontSize: '11px', color: C.muted, textTransform: 'uppercase', letterSpacing: '.5px' }}>Заработано за период</div>
              <div style={{ fontSize: isMobile ? '28px' : '36px', fontWeight: 800, color: totalSalary >= 0 ? C.purple : C.red, letterSpacing: '-.5px', lineHeight: 1.1 }}>
                {fkFull(totalSalary)} <span style={{ fontSize: '14px', color: C.muted, fontWeight: 500 }}>сом</span>
              </div>
              <div style={{ fontSize: '12px', color: C.muted, marginTop: '6px' }}>
                {totalLiters.toFixed(1)} л × {salaryRate} сом/л
                {totalShortages > 0 && <> − недостачи <strong style={{ color: C.red }}>{fkFull(totalShortages)}</strong></>}
              </div>
            </div>
          </div>
        </Card>

        <div style={{ height: '14px' }} />

        <Card>
          <div style={{ fontSize: '13px', fontWeight: 600, color: C.text, marginBottom: '14px' }}>💳 Сдано денег по способам</div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? 'repeat(2,1fr)' : 'repeat(4,1fr)', gap: '10px' }}>
            {[
              { label: 'Наличные', val: totalCash, color: C.green, icon: '💵' },
              { label: 'Карта', val: totalCard, color: C.blue, icon: '💳' },
              { label: 'Безнал', val: totalNoncash, color: C.purple, icon: '🏦' },
              { label: 'Талоны', val: totalTalon, color: C.amber, icon: '🎫' },
            ].map((m, i) => {
              const pct = totalSubmitted > 0 ? (m.val / totalSubmitted * 100).toFixed(0) : 0
              return (
                <div key={i} style={{ background: m.color + '10', border: `1px solid ${m.color}30`, borderRadius: '8px', padding: '12px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                    <span style={{ fontSize: '14px' }}>{m.icon}</span>
                    <span style={{ fontSize: '10px', color: C.muted, textTransform: 'uppercase', letterSpacing: '.3px', fontWeight: 500 }}>{m.label}</span>
                  </div>
                  <div style={{ fontSize: '17px', fontWeight: 800, color: m.color }}>{fkFull(m.val)}</div>
                  <div style={{ fontSize: '10px', color: C.muted, marginTop: '2px' }}>сом · {pct}%</div>
                </div>
              )
            })}
          </div>
        </Card>

        <div style={{ height: '14px' }} />

        {daysSorted.length > 1 && (
          <>
            <Card>
              <div style={{ fontSize: '13px', fontWeight: 600, color: C.text, marginBottom: '14px' }}>📈 Динамика по дням</div>
              <ResponsiveContainer width="100%" height={220}>
                <BarChart data={daysSorted} barSize={isMobile ? 14 : 24}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f3f4f6" vertical={false} />
                  <XAxis dataKey="date" tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false}
                    tickFormatter={d => d.slice(5).replace('-','.')} />
                  <YAxis tick={{ fontSize: 10, fill: C.muted }} axisLine={false} tickLine={false} tickFormatter={v => fk(v)} width={50} />
                  <Tooltip contentStyle={{ background: '#fff', border: `1px solid ${C.border}`, borderRadius: '8px', fontSize: '12px' }}
                    formatter={(v, n) => [fk(v) + ' сом', n === 'salary' ? 'Зарплата' : 'Сдано']} />
                  <Bar dataKey="submitted" name="submitted" fill={C.green} radius={[3,3,0,0]} />
                  <Bar dataKey="salary" name="salary" fill={C.purple} radius={[3,3,0,0]} />
                </BarChart>
              </ResponsiveContainer>
              <div style={{ display: 'flex', gap: '14px', justifyContent: 'center', marginTop: '8px', fontSize: '11px', color: C.muted }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '10px', height: '10px', borderRadius: '2px', background: C.green }} />Сдано выручки
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <div style={{ width: '10px', height: '10px', borderRadius: '2px', background: C.purple }} />Зарплата
                </div>
              </div>
            </Card>
            <div style={{ height: '14px' }} />
          </>
        )}

        <Card p="0">
          <div style={{ padding: '14px 16px', borderBottom: `1px solid ${C.divider}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ fontSize: '13px', fontWeight: 600 }}>📋 Смены за период</div>
            <div style={{ fontSize: '11px', color: C.muted }}>{reports.length} смен</div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', minWidth: '700px' }}>
              <thead>
                <tr style={{ background: '#fafbfc' }}>
                  {['Дата','№','Кассир','Литров','Сдано','Недост.','ЗП','Статус',''].map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '10px 12px', fontSize: '10px', color: C.muted, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '.3px', borderBottom: `1px solid ${C.divider}` }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {reports.length === 0 && (
                  <tr><td colSpan={9} style={{ textAlign: 'center', padding: '40px', color: C.muted }}>
                    Нет смен за выбранный период
                  </td></tr>
                )}
                {reports.map(r => {
                  const subm = (+r.cash_handed||0)+(+r.card_handed||0)+(+r.noncash_handed||0)+(+r.talon_handed||0)
                  return (
                    <tr key={r.id} style={{ borderBottom: `1px solid ${C.divider}` }}>
                      <td style={{ padding: '10px 12px', color: C.text2 }}>{r.date}</td>
                      <td style={{ padding: '10px 12px', color: C.primary, fontWeight: 600 }}>#{r.shift_id}</td>
                      <td style={{ padding: '10px 12px', color: C.text }}>{r.cashier}</td>
                      <td style={{ padding: '10px 12px', color: C.text }}>{(+r.liters_total).toFixed(1)} л</td>
                      <td style={{ padding: '10px 12px', color: C.green, fontWeight: 600 }}>{fk(subm)}</td>
                      <td style={{ padding: '10px 12px', color: C.red }}>−{fk(r.shortages)}</td>
                      <td style={{ padding: '10px 12px', fontWeight: 700, color: (+r.salary) >= 0 ? C.purple : C.red }}>{fk(r.salary)}</td>
                      <td style={{ padding: '10px 12px' }}>
                        <Tag color={r.closed ? C.green : C.amber} sm>{r.closed ? '✓ Сдан' : '○ Черновик'}</Tag>
                      </td>
                      <td style={{ padding: '10px 12px', textAlign: 'right' }}>
                        <button onClick={() => {
                          const sh = allShifts.find(s => s.ShiftKey === r.shift_id)
                          if (sh) setReportShift(sh)
                        }} style={{ background: 'none', border: `1px solid ${C.border}`, borderRadius: '5px', padding: '4px 8px', fontSize: '11px', cursor: 'pointer', color: C.text2 }}>
                          📄 Отчёт
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>

      </div>

      {reportShift && (
        <CashierShiftReport shift={reportShift} onClose={() => setReportShift(null)} salaryRate={salaryRate} />
      )}
    </div>
  )
}

/* Обёртка для суточного отчёта (загружает данные смены и рендерит ShiftReportModal) */
function CashierShiftReport({ shift, onClose, salaryRate }) {
  const [data, setData] = useState(null)

  useEffect(() => { load() }, [shift.ShiftKey])

  async function load() {
    const [sales, report, cashflow] = await Promise.all([
      API.getShiftSales(shift.ShiftKey),
      API.getShiftReport(shift.ShiftKey),
      API.getCashflow({ shift_id: shift.ShiftKey }),
    ])

    const fuelStats = {}
    sales.forEach(s => {
      const fuel = fixFuel(s.FuelName)
      if (!fuelStats[fuel]) fuelStats[fuel] = { vol: 0, rev: 0, cnt: 0, prices: [] }
      fuelStats[fuel].vol += parseFloat(s.Volume || 0)
      fuelStats[fuel].rev += parseFloat(s.ShopCost || 0)
      fuelStats[fuel].cnt += 1
      fuelStats[fuel].prices.push(parseFloat(s.PersonPrice || 0))
    })
    Object.keys(fuelStats).forEach(f => {
      const a = fuelStats[f].prices
      fuelStats[f].avgPrice = a.length ? (a.reduce((x,y) => x+y, 0) / a.length) : 0
    })

    const expenses = cashflow.filter(c => c.type === 'expense')
    const incomes = cashflow.filter(c => c.type === 'income')

    const totalLiters = Object.values(fuelStats).reduce((a,x) => a + x.vol, 0)
    const totalFuelRev = Object.values(fuelStats).reduce((a,x) => a + x.rev, 0)
    const totalChecks = sales.length
    const totalShiftExpenses = expenses.reduce((a,e) => a + parseFloat(e.amount), 0)
    const totalIncomes = incomes.reduce((a,e) => a + parseFloat(e.amount), 0)

    const cashH = +(report?.cash_handed || 0), cardH = +(report?.card_handed || 0)
    const noncashH = +(report?.noncash_handed || 0), talonH = +(report?.talon_handed || 0)
    const totalSubmitted = cashH + cardH + noncashH + talonH
    const shouldSubmit = totalFuelRev + totalIncomes - totalShiftExpenses
    const autoShortage = report ? Math.max(0, shouldSubmit - totalSubmitted) : 0
    const surplus = report ? Math.max(0, totalSubmitted - shouldSubmit) : 0
    const grossSalary = totalLiters * salaryRate
    const netSalary = +(report?.salary || (grossSalary - autoShortage))

    setData({
      shift, fuelStats, totalLiters, totalFuelRev, totalChecks,
      shopRev: totalIncomes,
      shiftReport: report, expenses, totalShiftExpenses,
      shouldSubmit, totalSubmitted, autoShortage, surplus,
      shiftAdvances: [], totalAdvances: 0,
      shiftShortages: [], totalManualShortages: 0,
      totalShortages: autoShortage,
      salaryRate, grossSalary, netSalary,
      cashH, cardH, noncashH, talonH,
    })
  }

  if (!data) return (
    <Modal title="📄 Суточный отчёт" onClose={onClose}>
      <div style={{ padding: '40px', textAlign: 'center', color: C.muted }}>Загрузка...</div>
    </Modal>
  )

  return <ShiftReportModal {...data} onClose={onClose} />
}

/* ════════════════════════════════════════════════
   СДАЧА СМЕННОГО ОТЧЁТА (для кассира)
════════════════════════════════════════════════ */
function PageShiftSubmit() {
  const { user } = useAuth()
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768)
  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  const [loading, setLoading] = useState(true)
  const [salaryRate, setSalaryRate] = useState(0.5)
  const [allMyShifts, setAllMyShifts] = useState([])
  const [currentShift, setCurrentShift] = useState(null)
  const [shiftSales, setShiftSales] = useState([])
  const [shiftReport, setShiftReport] = useState(null)
  const [shiftCashflow, setShiftCashflow] = useState([])

  const [modal, setModal] = useState(null)
  const [f, setF] = useState({})
  const [toast, setToast] = useState('')

  function showToast(m) { setToast(m); setTimeout(() => setToast(''), 2500) }
  function setField(k, v) { setF(p => ({ ...p, [k]: v })) }

  useEffect(() => { init() }, [])

  async function init() {
    try {
      setLoading(true)
      const settings = await API.getSettings()
      setSalaryRate(parseFloat(settings.salary_rate || '0.5'))

      const { data: shifts } = await supabase.from('azs_shift')
        .select('*')
        .order('ShiftKey', { ascending: false })
        .limit(50)
      setAllMyShifts(shifts || [])

      if ((shifts || []).length > 0) {
        let target = (shifts || [])[0]
        for (const s of (shifts || [])) {
          const r = await API.getShiftReport(s.ShiftKey)
          if (!r || !r.closed) { target = s; break }
        }
        await loadShift(target)
      }
    } catch (e) {
      console.error('init error:', e)
    }
    setLoading(false)
  }

  async function loadShift(shift) {
    setCurrentShift(shift)
    const [sales, report, cashflow] = await Promise.all([
      API.getShiftSales(shift.ShiftKey),
      API.getShiftReport(shift.ShiftKey),
      API.getCashflow({ shift_id: shift.ShiftKey }),
    ])
    setShiftSales(sales)
    setShiftReport(report)
    setShiftCashflow(cashflow)
  }

  // ── Расчёты ──
  const fuelStats = {}
  shiftSales.forEach(s => {
    const fuel = fixFuel(s.FuelName)
    if (!fuelStats[fuel]) fuelStats[fuel] = { vol: 0, rev: 0, cnt: 0, prices: [] }
    fuelStats[fuel].vol += parseFloat(s.Volume || 0)
    fuelStats[fuel].rev += parseFloat(s.ShopCost || 0)
    fuelStats[fuel].cnt += 1
    fuelStats[fuel].prices.push(parseFloat(s.PersonPrice || 0))
  })
  Object.keys(fuelStats).forEach(k => {
    const a = fuelStats[k].prices
    fuelStats[k].avgPrice = a.length ? (a.reduce((x,y) => x+y, 0) / a.length) : 0
  })
  const totalLiters = Object.values(fuelStats).reduce((a,x) => a + x.vol, 0)
  const totalFuelRev = Object.values(fuelStats).reduce((a,x) => a + x.rev, 0)
  const totalChecks = shiftSales.length

  const expenses = shiftCashflow.filter(c => c.type === 'expense')
  const incomes = shiftCashflow.filter(c => c.type === 'income')
  const totalExpenses = expenses.reduce((a,e) => a + parseFloat(e.amount), 0)
  const totalIncomes = incomes.reduce((a,e) => a + parseFloat(e.amount), 0)

  const totalShortages = expenses
    .filter(e => (e.category || '').includes('Недостача'))
    .reduce((a, e) => a + parseFloat(e.amount), 0)

  const totalRevenue = totalFuelRev + totalIncomes
  const cashFlow = totalRevenue - totalExpenses

  const grossSalary = totalLiters * salaryRate
  const netSalary = grossSalary - totalShortages

  const isClosed = shiftReport?.closed === true
  const canEdit = !isClosed

  // ── Действия ──
  function openExpense() {
    if (!canEdit) return
    setF({ amount: '', category: '👷 Аванс кассиру', counterparty: '', note: '' })
    setModal('expense')
  }
  function openIncome() {
    if (!canEdit) return
    setF({ amount: '', category: '🛒 Выручка магазин', counterparty: '', note: '' })
    setModal('income')
  }

  async function saveCashflow(type) {
    if (!f.amount || !currentShift) return
    await API.addCashflow({
      date: todayISO(), time: nowTime(), type,
      amount: parseFloat(f.amount),
      account: 'Касса (нал)',
      category: f.category, counterparty: f.counterparty, note: f.note,
      shift_id: currentShift.ShiftKey, operator: currentShift.OperatorName,
      created_by: user?.email,
    })
    await loadShift(currentShift)
    setModal(null)
    showToast(type === 'expense' ? '💸 Расход записан' : '💵 Приход записан')
  }

  async function deleteCashflow(id) {
    if (!canEdit) return
    if (!confirm('Удалить запись?')) return
    await API.deleteCashflow(id)
    await loadShift(currentShift)
  }

  function openConfirm() { setModal('confirm') }

  async function submitReport() {
    await API.upsertShiftReport({
      shift_id: currentShift.ShiftKey,
      cashier: currentShift.OperatorName || user?.name,
      date: currentShift.DatetimeShiftBegin?.slice(0,10) || todayISO(),
      cash_handed: 0,
      card_handed: 0,
      noncash_handed: 0,
      talon_handed: 0,
      shop_revenue: totalIncomes,
      advances: 0,
      shortages: totalShortages,
      liters_total: totalLiters,
      salary_rate: salaryRate,
      salary: netSalary,
      note: '',
      closed: true,
      closed_at: new Date().toISOString(),
    })
    await loadShift(currentShift)
    setModal(null)
    showToast('✅ Отчёт сдан!')
  }

  const FC = (fuel) => ({ 'АИ-92': C.primary, 'АИ-95': C.green, 'ДТ': C.amber }[fuel] || C.muted)

  if (loading) return <div style={{ padding: '60px', textAlign: 'center', color: C.muted }}>Загрузка...</div>

  if (!currentShift) {
    return (
      <div>
        <PageHeader title="📝 Сдать отчёт" subtitle="Нет смен" />
        <div style={{ padding: '40px' }}>
          <Card>
            <div style={{ textAlign: 'center', padding: '40px 20px' }}>
              <div style={{ fontSize: '48px', marginBottom: '12px', opacity: .5 }}>🤷</div>
              <div style={{ fontSize: '14px', color: C.text, fontWeight: 600 }}>Смен не найдено</div>
              <div style={{ fontSize: '12px', color: C.muted, marginTop: '6px' }}>Откройте смену в кассовой программе АЗС</div>
            </div>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div style={{ paddingBottom: isMobile ? '80px' : 0 }}>
      <PageHeader
        title="📝 Сдать отчёт"
        subtitle={`Смена #${currentShift.ShiftKey} · ${currentShift.DatetimeShiftBegin?.slice(0,10)}`}
        actions={!isMobile && (
          <select value={currentShift?.ShiftKey || ''}
            onChange={async e => { const s = allMyShifts.find(x => String(x.ShiftKey) === e.target.value); if (s) await loadShift(s) }}
            style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '7px 28px 7px 12px', fontSize: '13px', color: C.text, outline: 'none', cursor: 'pointer', appearance: 'none',
              backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%239ca3af' stroke-width='1.5' fill='none'/%3E%3C/svg%3E")`,
              backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center', minWidth: '180px' }}>
            {allMyShifts.map(s => <option key={s.ShiftKey} value={s.ShiftKey}>#{s.ShiftKey} · {s.DatetimeShiftBegin?.slice(0,10)} · {s.OperatorName || '—'}</option>)}
          </select>
        )}
      />

      {toast && (
        <div style={{ background: C.green + '15', borderBottom: `1px solid ${C.green}40`, padding: '10px 24px', fontSize: '12px', color: C.green, fontWeight: 600 }}>{toast}</div>
      )}

      <div style={{ padding: isMobile ? '14px' : '20px 24px' }}>

        {isMobile && (
          <div style={{ marginBottom: '12px' }}>
            <select value={currentShift?.ShiftKey || ''}
              onChange={async e => { const s = allMyShifts.find(x => String(x.ShiftKey) === e.target.value); if (s) await loadShift(s) }}
              style={{ width: '100%', background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '8px', padding: '10px 32px 10px 12px', fontSize: '13px', color: C.text, outline: 'none', appearance: 'none',
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%239ca3af' stroke-width='1.5' fill='none'/%3E%3C/svg%3E")`,
                backgroundRepeat: 'no-repeat', backgroundPosition: 'right 12px center' }}>
              {allMyShifts.map(s => <option key={s.ShiftKey} value={s.ShiftKey}>#{s.ShiftKey} · {s.OperatorName || '—'}</option>)}
            </select>
          </div>
        )}

        {isClosed && (
          <div style={{ background: C.green + '10', border: `1px solid ${C.green}40`, borderRadius: '10px', padding: '14px 18px', marginBottom: '14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ fontSize: '24px' }}>✅</div>
              <div>
                <div style={{ fontSize: '14px', fontWeight: 700, color: C.green }}>Отчёт сдан</div>
                <div style={{ fontSize: '12px', color: C.muted }}>Сдан: {shiftReport.closed_at?.slice(0,16).replace('T',' ')} · Изменить может только владелец</div>
              </div>
            </div>
          </div>
        )}

        <Card>
          <div style={{ fontSize: '13px', fontWeight: 600, color: C.text, marginBottom: '12px' }}>⛽ Продажи топлива (автоматически)</div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px', minWidth: '420px' }}>
              <thead>
                <tr style={{ background: '#fafbfc' }}>
                  {['Топливо','Литров','Цена','Выручка'].map(h => (
                    <th key={h} style={{ textAlign: h === 'Топливо' ? 'left' : 'right', padding: '10px 14px', fontSize: '10px', color: C.muted, fontWeight: 500, letterSpacing: '.3px', textTransform: 'uppercase', borderBottom: `1px solid ${C.divider}` }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {Object.keys(fuelStats).length === 0 && (
                  <tr><td colSpan={4} style={{ textAlign: 'center', padding: '20px', color: C.muted }}>Нет продаж</td></tr>
                )}
                {Object.entries(fuelStats).map(([fuel, t]) => (
                  <tr key={fuel} style={{ borderBottom: `1px solid ${C.divider}` }}>
                    <td style={{ padding: '11px 14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: FC(fuel) }} />
                        <span style={{ fontWeight: 600, color: FC(fuel) }}>{fuel}</span>
                      </div>
                    </td>
                    <td style={{ padding: '11px 14px', textAlign: 'right', color: C.text2 }}>{t.vol.toFixed(2)} л</td>
                    <td style={{ padding: '11px 14px', textAlign: 'right', color: C.muted }}>{t.avgPrice.toFixed(2)}</td>
                    <td style={{ padding: '11px 14px', textAlign: 'right', color: C.text, fontWeight: 700 }}>{fk(t.rev)} сом</td>
                  </tr>
                ))}
                <tr style={{ background: '#fafbfc', borderTop: `2px solid ${C.text}` }}>
                  <td style={{ padding: '12px 14px', fontWeight: 700 }}>ИТОГО</td>
                  <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 700 }}>{totalLiters.toFixed(2)} л</td>
                  <td style={{ padding: '12px 14px', textAlign: 'right', color: C.muted }}>{totalChecks} чек</td>
                  <td style={{ padding: '12px 14px', textAlign: 'right', fontWeight: 700, color: C.green }}>{fk(totalFuelRev)} сом</td>
                </tr>
              </tbody>
            </table>
          </div>
        </Card>

        <div style={{ height: '12px' }} />

        <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: C.text }}>💸 Расходы из кассы</div>
                <div style={{ fontSize: '11px', color: C.muted }}>Авансы, оплаты, недостачи</div>
              </div>
              {canEdit && <Btn sm color={C.red} onClick={openExpense}>+ Расход</Btn>}
            </div>
            {expenses.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '20px', color: C.muted, fontSize: '12px' }}>Расходов не было</div>
            ) : (
              <>
                {expenses.map(e => (
                  <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: `1px solid ${C.divider}` }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '12px', color: C.text, fontWeight: 500 }}>{e.category}</div>
                      <div style={{ fontSize: '10px', color: C.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {[e.counterparty, e.note].filter(Boolean).join(' · ') || e.time}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: C.red }}>−{fkFull(e.amount)}</span>
                      {canEdit && <button onClick={() => deleteCashflow(e.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, padding: '4px' }}>🗑</button>}
                    </div>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0 0', fontSize: '13px', fontWeight: 700 }}>
                  <span>Итого расходов:</span>
                  <span style={{ color: C.red }}>−{fkFull(totalExpenses)} сом</span>
                </div>
              </>
            )}
          </Card>

          <Card>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: C.text }}>💵 Приходы в кассу</div>
                <div style={{ fontSize: '11px', color: C.muted }}>Магазин, карта, безнал, талоны</div>
              </div>
              {canEdit && <Btn sm color={C.green} onClick={openIncome}>+ Приход</Btn>}
            </div>
            {incomes.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '20px', color: C.muted, fontSize: '12px' }}>Приходов не было</div>
            ) : (
              <>
                {incomes.map(e => (
                  <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: `1px solid ${C.divider}` }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: '12px', color: C.text, fontWeight: 500 }}>{e.category}</div>
                      <div style={{ fontSize: '10px', color: C.muted, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {[e.counterparty, e.note].filter(Boolean).join(' · ') || e.time}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span style={{ fontSize: '13px', fontWeight: 700, color: C.green }}>+{fkFull(e.amount)}</span>
                      {canEdit && <button onClick={() => deleteCashflow(e.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, padding: '4px' }}>🗑</button>}
                    </div>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 0 0', fontSize: '13px', fontWeight: 700 }}>
                  <span>Итого приходов:</span>
                  <span style={{ color: C.green }}>+{fkFull(totalIncomes)} сом</span>
                </div>
              </>
            )}
          </Card>
        </div>

        <Card>
          <div style={{ fontSize: '13px', fontWeight: 600, color: C.text, marginBottom: '14px' }}>📐 Сверка по смене</div>
          <div style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 1fr', gap: '14px' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: '13px' }}>
                <span style={{ color: C.text2 }}>Выручка топливо:</span>
                <span style={{ fontWeight: 600 }}>{fkFull(totalFuelRev)} сом</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: '13px' }}>
                <span style={{ color: C.text2 }}>+ Приходы:</span>
                <span style={{ fontWeight: 600, color: C.green }}>+{fkFull(totalIncomes)} сом</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', fontSize: '14px', fontWeight: 700, borderTop: `1px solid ${C.border}`, marginTop: '4px' }}>
                <span>Общая выручка:</span>
                <span>{fkFull(totalRevenue)} сом</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: '13px' }}>
                <span style={{ color: C.text2 }}>− Расходы:</span>
                <span style={{ fontWeight: 600, color: C.red }}>−{fkFull(totalExpenses)} сом</span>
              </div>
              {totalShortages > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: '13px' }}>
                  <span style={{ color: C.red }}>⚠️ В т.ч. недостачи:</span>
                  <span style={{ fontWeight: 600, color: C.red }}>−{fkFull(totalShortages)} сом</span>
                </div>
              )}
              <div style={{ background: cashFlow >= 0 ? C.green + '15' : C.red + '15', border: `1px solid ${cashFlow >= 0 ? C.green : C.red}40`, borderRadius: '8px', padding: '10px 12px', marginTop: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '13px', fontWeight: 700 }}>Итог по кассе:</span>
                <span style={{ fontSize: '16px', fontWeight: 800, color: cashFlow >= 0 ? C.green : C.red }}>
                  {cashFlow >= 0 ? '+' : ''}{fkFull(cashFlow)} сом
                </span>
              </div>
            </div>
            <div style={{ background: netSalary >= 0 ? C.purple + '12' : C.red + '12', border: `1px solid ${netSalary >= 0 ? C.purple : C.red}30`, borderRadius: '10px', padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center' }}>
              <div style={{ fontSize: '11px', color: C.muted, textTransform: 'uppercase', letterSpacing: '.5px', marginBottom: '6px' }}>Ваша зарплата за смену</div>
              <div style={{ fontSize: isMobile ? '32px' : '40px', fontWeight: 800, color: netSalary >= 0 ? C.purple : C.red, letterSpacing: '-1px' }}>
                {fkFull(netSalary)}
              </div>
              <div style={{ fontSize: '12px', color: C.muted, marginTop: '4px' }}>сом</div>
              <div style={{ fontSize: '11px', color: C.muted, marginTop: '10px', lineHeight: 1.5 }}>
                {totalLiters.toFixed(1)} л × {salaryRate} = <strong>{fkFull(grossSalary)}</strong>
                {totalShortages > 0 && <><br />− недостача <strong style={{ color: C.red }}>{fkFull(totalShortages)}</strong></>}
              </div>
            </div>
          </div>
        </Card>

        {canEdit && !isMobile && (
          <div style={{ marginTop: '20px', textAlign: 'center' }}>
            <button onClick={openConfirm} style={{
              background: C.primary, border: 'none', borderRadius: '10px',
              padding: '16px 40px', color: '#fff', fontSize: '15px', fontWeight: 700,
              cursor: 'pointer', boxShadow: '0 4px 12px rgba(92,106,196,.3)',
            }}>✓ Проверить и сдать отчёт</button>
            <div style={{ fontSize: '11px', color: C.muted, marginTop: '8px' }}>После сдачи изменить отчёт нельзя</div>
          </div>
        )}
      </div>

      {canEdit && isMobile && (
        <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: '#fff', borderTop: `1px solid ${C.border}`, padding: '10px', zIndex: 50 }}>
          <button onClick={openConfirm} style={{
            width: '100%', background: C.primary, border: 'none', borderRadius: '8px',
            padding: '14px', color: '#fff', fontSize: '14px', fontWeight: 700, cursor: 'pointer',
          }}>✓ Проверить и сдать отчёт</button>
        </div>
      )}

      {modal === 'expense' && (
        <Modal title="💸 Расход из кассы" onClose={() => setModal(null)}>
          <Field label="Сумма" required>
            <Input value={f.amount} onChange={v => setField('amount', v)} type="number" placeholder="0" suffix="сом" large />
          </Field>
          <Field label="Категория">
            <Select value={f.category} onChange={v => setField('category', v)}
              options={['👷 Аванс кассиру','🏦 Передано владельцу','⚠️ Недостача','🧹 Уборка','🔧 Ремонт','🚗 Транспорт','🍕 Питание','📦 Материалы','🧾 Налоги','📋 Другое']} />
          </Field>
          <Field label="Кому / за что">
            <Input value={f.counterparty} onChange={v => setField('counterparty', v)} placeholder="Иванов А., поставщик..." />
          </Field>
          <Field label="Заметка">
            <Input value={f.note} onChange={v => setField('note', v)} placeholder="Подробности..." />
          </Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '8px' }}>
            <Btn outlined onClick={() => setModal(null)}>Отмена</Btn>
            <Btn color={C.red} onClick={() => saveCashflow('expense')}>Записать расход</Btn>
          </div>
        </Modal>
      )}

      {modal === 'income' && (
        <Modal title="💵 Приход в кассу" onClose={() => setModal(null)}>
          <Field label="Сумма" required>
            <Input value={f.amount} onChange={v => setField('amount', v)} type="number" placeholder="0" suffix="сом" large />
          </Field>
          <Field label="Категория">
            <Select value={f.category} onChange={v => setField('category', v)}
              options={['🛒 Выручка магазин','💳 Карта','🏦 Безнал','🎫 Талоны','📥 Прочий приход']} />
          </Field>
          <Field label="От кого">
            <Input value={f.counterparty} onChange={v => setField('counterparty', v)} placeholder="Источник прихода..." />
          </Field>
          <Field label="Заметка">
            <Input value={f.note} onChange={v => setField('note', v)} placeholder="Подробности..." />
          </Field>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '8px' }}>
            <Btn outlined onClick={() => setModal(null)}>Отмена</Btn>
            <Btn color={C.green} onClick={() => saveCashflow('income')}>Записать приход</Btn>
          </div>
        </Modal>
      )}

      {modal === 'confirm' && (
        <Modal title="⚠️ Проверьте перед сдачей" onClose={() => setModal(null)} size="lg">
          <div style={{ background: C.amber + '12', border: `1px solid ${C.amber}40`, borderRadius: '8px', padding: '14px', marginBottom: '14px' }}>
            <div style={{ fontSize: '13px', fontWeight: 700, color: C.amber, marginBottom: '4px' }}>⚠️ Внимание!</div>
            <div style={{ fontSize: '12px', color: C.text2, lineHeight: 1.5 }}>
              После сдачи отчёт <strong>нельзя будет изменить</strong>. Изменения сможет внести только владелец.
            </div>
          </div>

          <div style={{ background: C.input, borderRadius: '8px', padding: '14px', marginBottom: '14px', fontSize: '13px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>Смена:</span><strong>#{currentShift.ShiftKey} от {currentShift.DatetimeShiftBegin?.slice(0,10)}</strong></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>Кассир:</span><strong>{currentShift.OperatorName || '—'}</strong></div>
            <div style={{ borderTop: `1px dashed ${C.faint}`, margin: '8px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>Литров продано:</span><span>{totalLiters.toFixed(2)} л</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>Выручка топливо:</span><span>{fkFull(totalFuelRev)} сом</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>Приходы:</span><span style={{ color: C.green }}>+{fkFull(totalIncomes)} ({incomes.length})</span></div>
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span>Расходы:</span><span style={{ color: C.red }}>−{fkFull(totalExpenses)} ({expenses.length})</span></div>
            {totalShortages > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0' }}><span style={{ color: C.red }}>В т.ч. недостача:</span><span style={{ color: C.red, fontWeight: 700 }}>−{fkFull(totalShortages)}</span></div>}
            <div style={{ borderTop: `1px dashed ${C.faint}`, margin: '8px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '4px 0', fontWeight: 700 }}><span>Итог по кассе:</span><span style={{ color: cashFlow >= 0 ? C.green : C.red }}>{cashFlow >= 0 ? '+' : ''}{fkFull(cashFlow)} сом</span></div>
            <div style={{ borderTop: `2px solid ${C.text}`, margin: '10px 0' }} />
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: '15px', fontWeight: 800 }}>
              <span>ЗАРПЛАТА:</span><span style={{ color: netSalary >= 0 ? C.purple : C.red }}>{fkFull(netSalary)} сом</span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '8px' }}>
            <Btn outlined onClick={() => setModal(null)}>← Назад, проверю</Btn>
            <Btn color={C.green} onClick={submitReport}>✓ Всё верно, сдать!</Btn>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ════════════════════════════════════════════════
   ПОВЕРКИ ТРК
════════════════════════════════════════════════ */
function PageCalibrations() {
  const { user } = useAuth()
  const [items, setItems] = useState([])
  const [allShifts, setAllShifts] = useState([])
  const [loading, setLoading] = useState(true)

  const [dateFrom, setDateFrom] = useState(new Date(new Date().setDate(new Date().getDate() - 30)).toISOString().slice(0,10))
  const [dateTo, setDateTo] = useState(todayISO())
  const [filterFuel, setFilterFuel] = useState('')

  const [modal, setModal] = useState(false)
  const [f, setF] = useState({})
  const [toast, setToast] = useState('')

  function showToast(m) { setToast(m); setTimeout(() => setToast(''), 2500) }
  function setField(k, v) { setF(p => ({ ...p, [k]: v })) }

  useEffect(() => { init() }, [])
  useEffect(() => { if (!loading) load() }, [dateFrom, dateTo, filterFuel])

  async function init() {
    setLoading(true)
    const { data: shifts } = await supabase.from('azs_shift')
      .select('ShiftKey,DatetimeShiftBegin,OperatorName')
      .order('ShiftKey', { ascending: false }).limit(50)
    setAllShifts(shifts || [])
    await load()
    setLoading(false)
  }

  async function load() {
    const data = await API.getCalibrations({ dateFrom, dateTo, fuel: filterFuel })
    setItems(data)
  }

  function openAdd() {
    setF({
      date: todayISO(),
      time: nowTime(),
      shift_id: '',
      fuel: 'АИ-92',
      volume: '',
      trk_number: '',
      note: '',
    })
    setModal(true)
  }

  async function save() {
    if (!f.volume || !f.fuel) { alert('Укажите топливо и литры'); return }
    await API.addCalibration({
      date: f.date,
      time: f.time,
      shift_id: f.shift_id ? parseInt(f.shift_id) : null,
      fuel: f.fuel,
      volume: parseFloat(f.volume),
      trk_number: f.trk_number ? parseInt(f.trk_number) : null,
      operator: user?.name,
      note: f.note,
      created_by: user?.email,
    })
    await load()
    setModal(false)
    showToast('🔧 Поверка записана')
  }

  async function deleteItem(id) {
    if (!confirm('Удалить поверку?')) return
    await API.deleteCalibration(id)
    await load()
    showToast('🗑 Удалено')
  }

  // Статистика
  const stats = items.reduce((acc, i) => {
    acc.total += parseFloat(i.volume)
    acc.cnt += 1
    if (!acc.byFuel[i.fuel]) acc.byFuel[i.fuel] = { vol: 0, cnt: 0 }
    acc.byFuel[i.fuel].vol += parseFloat(i.volume)
    acc.byFuel[i.fuel].cnt += 1
    return acc
  }, { total: 0, cnt: 0, byFuel: {} })

  const FC = (fuel) => ({ 'АИ-92': C.primary, 'АИ-95': C.green, 'ДТ': C.amber }[fuel] || C.muted)

  return (
    <div>
      <PageHeader
        title="Поверки ТРК"
        subtitle={`${stats.cnt} поверок · ${stats.total.toFixed(1)} л за период`}
        actions={<Btn sm onClick={openAdd}>+ Новая поверка</Btn>}
      />

      {toast && (
        <div style={{ background: C.green + '15', borderBottom: `1px solid ${C.green}40`, padding: '10px 24px', fontSize: '12px', color: C.green, fontWeight: 600 }}>{toast}</div>
      )}

      <div style={{ padding: '20px 24px' }}>

        {/* Инфо-блок */}
        <Card>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
            <div style={{ fontSize: '22px', flexShrink: 0 }}>ℹ️</div>
            <div style={{ fontSize: '12px', color: C.text2, lineHeight: 1.6 }}>
              <strong>Как это работает:</strong> при поверке ТРК топливо проходит через счётчик, но чек не пробивается, и топливо возвращается в резервуар. Эти записи ведутся для аудита, чтобы объяснить разницу между показаниями счётчиков ТРК и фактическими продажами по чекам.
              <br /><br />
              <strong>Важно:</strong> поверки <strong>не вычитаются</strong> из выручки и зарплаты кассиров (т.к. в продажах их и так нет — чек же не выбит).
            </div>
          </div>
        </Card>

        <div style={{ height: '14px' }} />

        {/* KPI */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: '12px', marginBottom: '20px' }}>
          <Stat label="Всего поверок" value={stats.cnt} unit="за период" color={C.primary} icon="🔧" />
          <Stat label="Общий объём" value={stats.total.toFixed(1)+' л'} unit="прогнано через ТРК" color={C.amber} icon="⛽" />
          <Stat label="АИ-92" value={(stats.byFuel['АИ-92']?.vol || 0).toFixed(1)+' л'} unit={`${stats.byFuel['АИ-92']?.cnt || 0} раз`} color={C.primary} icon="🔵" />
          <Stat label="АИ-95 / ДТ" value={((stats.byFuel['АИ-95']?.vol || 0) + (stats.byFuel['ДТ']?.vol || 0)).toFixed(1)+' л'} unit={`${(stats.byFuel['АИ-95']?.cnt || 0) + (stats.byFuel['ДТ']?.cnt || 0)} раз`} color={C.green} icon="🟢" />
        </div>

        {/* Фильтры */}
        <Card p="14px 16px">
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '12px', color: C.muted }}>Период:</span>
            <input type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)}
              style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '7px 12px', fontSize: '13px', color: C.text, outline: 'none', fontFamily: 'inherit' }} />
            <span style={{ color: C.muted }}>—</span>
            <input type="date" value={dateTo} onChange={e => setDateTo(e.target.value)}
              style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '7px 12px', fontSize: '13px', color: C.text, outline: 'none', fontFamily: 'inherit' }} />
            <select value={filterFuel} onChange={e => setFilterFuel(e.target.value)}
              style={{ background: '#fff', border: `1px solid ${C.faint}`, borderRadius: '7px', padding: '7px 28px 7px 12px', fontSize: '13px', color: C.text, outline: 'none', cursor: 'pointer', appearance: 'none',
                backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' stroke='%239ca3af' stroke-width='1.5' fill='none'/%3E%3C/svg%3E")`,
                backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center' }}>
              <option value="">Все виды топлива</option>
              <option>АИ-92</option><option>АИ-95</option><option>ДТ</option>
            </select>
            <Btn sm outlined onClick={() => { setDateFrom(new Date(new Date().setDate(new Date().getDate()-30)).toISOString().slice(0,10)); setDateTo(todayISO()); setFilterFuel('') }}>Сброс</Btn>
          </div>
        </Card>

        <div style={{ height: '14px' }} />

        {/* Таблица */}
        <Card p="0">
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
            <thead>
              <tr style={{ background: '#fafbfc' }}>
                {['Дата','Время','Смена','Топливо','Литров','ТРК','Кто проводил','Заметка',''].map(h => (
                  <th key={h} style={{ textAlign: 'left', padding: '11px 14px', fontSize: '10px', color: C.muted, fontWeight: 500, letterSpacing: '.3px', textTransform: 'uppercase', borderBottom: `1px solid ${C.border}` }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={9} style={{ textAlign: 'center', padding: '40px', color: C.muted }}>Загрузка...</td></tr>}
              {!loading && items.length === 0 && (
                <tr><td colSpan={9} style={{ textAlign: 'center', padding: '40px', color: C.muted }}>
                  Поверок за период нет. Нажмите «+ Новая поверка»
                </td></tr>
              )}
              {items.map(i => (
                <tr key={i.id} style={{ borderBottom: `1px solid ${C.divider}` }}>
                  <td style={{ padding: '11px 14px', color: C.text2 }}>{i.date}</td>
                  <td style={{ padding: '11px 14px', color: C.muted }}>{i.time || '—'}</td>
                  <td style={{ padding: '11px 14px', color: C.primary, fontWeight: 600 }}>{i.shift_id ? '#' + i.shift_id : '—'}</td>
                  <td style={{ padding: '11px 14px' }}><Tag color={FC(i.fuel)} sm>{i.fuel}</Tag></td>
                  <td style={{ padding: '11px 14px', color: C.text, fontWeight: 700 }}>{parseFloat(i.volume).toFixed(2)} л</td>
                  <td style={{ padding: '11px 14px', color: C.text2 }}>{i.trk_number ? 'ТРК ' + i.trk_number : '—'}</td>
                  <td style={{ padding: '11px 14px', color: C.text2 }}>{i.operator || '—'}</td>
                  <td style={{ padding: '11px 14px', color: C.muted, fontSize: '12px' }}>{i.note || '—'}</td>
                  <td style={{ padding: '11px 14px', textAlign: 'right' }}>
                    <button onClick={() => deleteItem(i.id)}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', color: C.muted, fontSize: '13px', padding: '4px' }}>🗑</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      </div>

      {/* Модалка добавления */}
      {modal && (
        <Modal title="🔧 Новая поверка ТРК" onClose={() => setModal(false)}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
            <Field label="Дата" required>
              <Input value={f.date} onChange={v => setField('date', v)} type="date" />
            </Field>
            <Field label="Время">
              <Input value={f.time} onChange={v => setField('time', v)} placeholder="HH:MM" />
            </Field>
          </div>

          <Field label="Смена" hint="Привязать к конкретной смене (необязательно)">
            <Select value={String(f.shift_id || '')} onChange={v => setField('shift_id', v)}
              options={[{ value: '', label: 'Не выбрано' }, ...allShifts.map(s => ({
                value: String(s.ShiftKey),
                label: `#${s.ShiftKey} · ${s.DatetimeShiftBegin?.slice(0,10)} · ${s.OperatorName || '—'}`,
              }))]} />
          </Field>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '14px' }}>
            <Field label="Топливо" required>
              <Select value={f.fuel} onChange={v => setField('fuel', v)} options={[
                { value: 'АИ-92', label: '🔵 АИ-92' },
                { value: 'АИ-95', label: '🟢 АИ-95' },
                { value: 'ДТ',    label: '🟠 ДТ' },
              ]} />
            </Field>
            <Field label="Литров" required>
              <Input value={f.volume} onChange={v => setField('volume', v)} type="number" placeholder="0" suffix="л" />
            </Field>
            <Field label="№ ТРК">
              <Input value={f.trk_number} onChange={v => setField('trk_number', v)} type="number" placeholder="1" />
            </Field>
          </div>

          <Field label="Заметка">
            <Input value={f.note} onChange={v => setField('note', v)} placeholder="Например: плановая поверка..." />
          </Field>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '8px' }}>
            <Btn outlined onClick={() => setModal(false)}>Отмена</Btn>
            <Btn onClick={save}>Записать поверку</Btn>
          </div>
        </Modal>
      )}
    </div>
  )
}