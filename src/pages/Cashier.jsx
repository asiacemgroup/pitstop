import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'

const C = {
  bg: '#1e2033',
  card: '#252838',
  border: '#2e3147',
  input: '#1a1d2e',
  red: '#e8001e',
  green: '#00cc66',
  amber: '#ffaa00',
  blue: '#4488ff',
  purple: '#aa55ff',
}

const FUELS = [
  { name: 'АИ-92', price: 77.9, color: C.red,   bg: '#2a1020', border: '#4a1030' },
  { name: 'АИ-95', price: 80.9, color: C.green,  bg: '#0d2010', border: '#143214' },
  { name: 'ДТ',    price: 86.9, color: C.amber,  bg: '#201a08', border: '#352800' },
]

const INCOME_CATS  = ['⛽ Выручка топливо', '🛒 Выручка магазин', '💳 Безнал', '🏦 Инкассация', '📥 Прочий приход']
const EXPENSE_CATS = ['🧹 Уборка', '🔧 Ремонт', '💡 Коммунальные', '🚗 Транспорт', '🍕 Питание', '📦 Материалы', '👷 Зарплата', '⛽ Закуп топлива', '🧾 Налоги', '📋 Другое']

const ACCOUNTS = ['💵 Касса (нал)', '🏦 Р/С МБизнес', '💳 МБанк личный']

export default function Cashier() {
  const { user, logout } = useAuth()
  const [tab, setTab] = useState('home')

  // Смена
  const [shiftOpen, setShiftOpen] = useState(false)
  const [shiftStart, setShiftStart] = useState(null)

  // Продажи из Supabase
  const [todaySales, setTodaySales] = useState([])
  const [loadingSales, setLoadingSales] = useState(false)

  // Магазин
  const [shopAmount, setShopAmount] = useState('')
  const [shopSales, setShopSales] = useState([])

  // Cashflow
  const [cashflows, setCashflows] = useState([])
  const [cfType, setCfType] = useState('income')
  const [cfCat, setCfCat] = useState('')
  const [cfAmount, setCfAmount] = useState('')
  const [cfAccount, setCfAccount] = useState('')
  const [cfNote, setCfNote] = useState('')
  const [cfCounterparty, setCfCounterparty] = useState('')
  const [cfPhotoPreview, setCfPhotoPreview] = useState(null)
  const [showCfForm, setShowCfForm] = useState(false)

  // Зарплата
  const [salaryRate] = useState(0.5)

  // Отчёт
  const [reportDate, setReportDate] = useState(new Date().toISOString().slice(0, 10))

  // Toast
  const [toast, setToast] = useState('')

  function showToast(msg) {
    setToast(msg)
    setTimeout(() => setToast(''), 2500)
  }

  function fk(n) {
    if (!n && n !== 0) return '0'
    const a = Math.abs(n), s = n < 0 ? '-' : ''
    if (a >= 1000000) return s + (a / 1000000).toFixed(2) + 'М'
    if (a >= 1000) return s + (a / 1000).toFixed(0) + 'к'
    return s + Math.round(a)
  }

  function nowTime() {
    return new Date().toLocaleTimeString('ru', { hour: '2-digit', minute: '2-digit' })
  }

  function fixFuel(name) {
    if (!name) return name
    const s = String(name).trim()
    if (/^9[,.]?2[0-9]*[eE][+]?[0-9]+$/.test(s) || s === '92E5') return 'АИ-95'
    return s
  }

  function payName(k) {
    return { 1: 'Нал', 2: 'Карта', 3: 'Безнал', 4: 'Талон' }[k] || '—'
  }

  async function loadTodaySales() {
    setLoadingSales(true)
    try {
      const today = new Date().toISOString().slice(0, 10)
      const { data } = await supabase
        .from('azs_selling')
        .select('TransactionDatetime,FuelName,Volume,ShopCost,BasePaymentTypeKey')
        .gte('TransactionDatetime', today + 'T00:00:00')
        .lte('TransactionDatetime', today + 'T23:59:59')
        .order('TransactionDatetime', { ascending: false })
      setTodaySales(data || [])
    } catch (e) { console.error(e) }
    setLoadingSales(false)
  }

  useEffect(() => {
    if (shiftOpen) loadTodaySales()
  }, [shiftOpen])

  // Итоги
  const totalFuelRev = todaySales.reduce((a, s) => a + parseFloat(s.ShopCost || 0), 0)
  const totalFuelVol = todaySales.reduce((a, s) => a + parseFloat(s.Volume || 0), 0)
  const totalShopRev = shopSales.reduce((a, s) => a + s.amount, 0)
  const salary = totalFuelVol * salaryRate
  const totalIncome  = cashflows.filter(c => c.type === 'income').reduce((a, c) => a + c.amount, 0)
  const totalExpense = cashflows.filter(c => c.type === 'expense').reduce((a, c) => a + c.amount, 0)
  const netCash = totalIncome - totalExpense

  function handleShopSale() {
    if (!shopAmount) return
    const amt = parseFloat(shopAmount)
    setShopSales(p => [{ id: Date.now(), amount: amt, time: nowTime() }, ...p])
    setCashflows(p => [{ id: Date.now()+1, type: 'income', cat: '🛒 Выручка магазин', amount: amt, account: '💵 Касса (нал)', note: 'Магазин', counterparty: '', photo: null, time: nowTime() }, ...p])
    setShopAmount('')
    showToast('✅ Продажа магазина записана!')
  }

  function handleCfPhoto(e) {
    const file = e.target.files[0]
    if (!file) return
    setCfPhotoPreview(URL.createObjectURL(file))
  }

  function handleAddCf() {
    if (!cfCat || !cfAmount) return
    setCashflows(p => [{
      id: Date.now(),
      type: cfType,
      cat: cfCat,
      amount: parseFloat(cfAmount),
      account: cfAccount,
      note: cfNote,
      counterparty: cfCounterparty,
      photo: cfPhotoPreview,
      time: nowTime(),
    }, ...p])
    setCfCat(''); setCfAmount(''); setCfAccount(''); setCfNote(''); setCfCounterparty(''); setCfPhotoPreview(null)
    setShowCfForm(false)
    showToast(cfType === 'income' ? '✅ Приход записан!' : '✅ Расход записан!')
  }

  const tabs = [
    { id: 'home',     icon: '🏠', label: 'Главная' },
    { id: 'sales',    icon: '⛽', label: 'Продажи' },
    { id: 'shop',     icon: '🛒', label: 'Магазин' },
    { id: 'cashflow', icon: '💰', label: 'Касса' },
    { id: 'report',   icon: '📊', label: 'Отчёт' },
  ]

  const inp = {
    width: '100%', background: C.input, border: `1px solid ${C.border}`,
    borderRadius: '8px', padding: '10px 12px', color: '#e8eaf0',
    fontSize: '13px', outline: 'none', fontFamily: 'inherit',
  }

  const lbl = {
    fontSize: '10px', color: '#4a5070', letterSpacing: '1px',
    textTransform: 'uppercase', marginBottom: '6px', display: 'block',
  }

  const card = {
    background: C.card, border: `1px solid ${C.border}`,
    borderRadius: '10px', padding: '14px', marginBottom: '12px',
  }

  const sec = {
    fontSize: '9px', color: '#4a5070', letterSpacing: '1px',
    textTransform: 'uppercase', marginBottom: '10px',
  }

  return (
    <div style={{ background: C.bg, minHeight: '100vh', paddingBottom: '80px' }}>

      {/* Header */}
      <div style={{ background: C.card, borderBottom: `1px solid ${C.border}`, padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'sticky', top: 0, zIndex: 50 }}>
        <div>
          <div style={{ fontSize: '15px', fontWeight: 900, fontStyle: 'italic', letterSpacing: '2px' }}>
            <span style={{ color: '#f0f0f0' }}>PIT </span><span style={{ color: C.red }}>STOP</span>
          </div>
          <div style={{ fontSize: '9px', color: '#4a5070' }}>{user?.name}</div>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <div style={{ background: shiftOpen ? '#0d2010' : '#2a1020', border: `1px solid ${shiftOpen ? '#143214' : '#4a1030'}`, borderRadius: '20px', padding: '4px 12px', fontSize: '10px', color: shiftOpen ? C.green : C.red, fontWeight: 600 }}>
            {shiftOpen ? '● Открыта' : '● Закрыта'}
          </div>
          <button onClick={logout} style={{ background: 'transparent', border: `1px solid ${C.border}`, borderRadius: '6px', padding: '4px 10px', color: '#4a5070', fontSize: '10px', cursor: 'pointer' }}>Выйти</button>
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div style={{ background: '#0d2010', borderBottom: `1px solid #143214`, padding: '10px 16px', fontSize: '12px', color: C.green, textAlign: 'center', fontWeight: 600 }}>
          {toast}
        </div>
      )}

      <div style={{ padding: '14px 16px' }}>

        {/* ГЛАВНАЯ */}
        {tab === 'home' && (
          <div>
            <div style={card}>
              <div style={sec}>Управление сменой</div>
              {shiftOpen ? (
                <div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px', marginBottom: '12px' }}>
                    {[
                      { label: 'Продаж',   value: todaySales.length,          color: C.blue  },
                      { label: 'Выручка',  value: fk(totalFuelRev) + ' сом',  color: C.amber },
                      { label: 'Зарплата', value: fk(salary) + ' сом',        color: C.purple},
                    ].map((k, i) => (
                      <div key={i} style={{ background: C.input, border: `1px solid ${C.border}`, borderRadius: '8px', padding: '10px', textAlign: 'center' }}>
                        <div style={{ fontSize: '9px', color: '#4a5070', marginBottom: '3px' }}>{k.label}</div>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: k.color }}>{k.value}</div>
                      </div>
                    ))}
                  </div>
                  <button onClick={() => { setShiftOpen(false); showToast('🔒 Смена закрыта') }} style={{ width: '100%', background: '#2a1020', border: `1px solid #4a1030`, borderRadius: '8px', padding: '12px', color: C.red, fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}>
                    🔒 Закрыть смену
                  </button>
                </div>
              ) : (
                <button onClick={() => { setShiftOpen(true); setShiftStart(nowTime()); loadTodaySales(); showToast('🔑 Смена открыта!') }} style={{ width: '100%', background: C.red, border: 'none', borderRadius: '8px', padding: '14px', color: '#fff', fontSize: '14px', fontWeight: 700, cursor: 'pointer' }}>
                  🔑 Открыть смену
                </button>
              )}
            </div>

            <div style={sec}>Быстрые действия</div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '14px' }}>
              {[
                { icon: '⛽', label: 'Продажи топлива', t: 'sales',    color: C.red,    bg: '#2a1020' },
                { icon: '🛒', label: 'Магазин',          t: 'shop',     color: C.green,  bg: '#0d2010' },
                { icon: '💰', label: 'Движение кассы',   t: 'cashflow', color: C.amber,  bg: '#201a08' },
                { icon: '📊', label: 'Мой отчёт',        t: 'report',   color: C.blue,   bg: '#0f1525' },
              ].map(q => (
                <button key={q.t} onClick={() => { if (!shiftOpen && q.t !== 'report') { showToast('⚠️ Сначала откройте смену'); return } setTab(q.t) }} style={{ background: q.bg, border: `1px solid ${C.border}`, borderRadius: '10px', padding: '16px', cursor: 'pointer', textAlign: 'center' }}>
                  <div style={{ fontSize: '24px', marginBottom: '6px' }}>{q.icon}</div>
                  <div style={{ fontSize: '12px', color: q.color, fontWeight: 600 }}>{q.label}</div>
                </button>
              ))}
            </div>

            {todaySales.length > 0 && (
              <div style={card}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <div style={sec}>Последние продажи</div>
                  <button onClick={loadTodaySales} style={{ background: 'transparent', border: 'none', color: C.blue, fontSize: '10px', cursor: 'pointer' }}>↻ Обновить</button>
                </div>
                {todaySales.slice(0, 5).map((s, i) => (
                  <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: `1px solid ${C.border}`, fontSize: '11px' }}>
                    <span style={{ color: '#4a5070' }}>{s.TransactionDatetime?.slice(11, 16)}</span>
                    <span style={{ color: '#8890b0' }}>{fixFuel(s.FuelName)} · {parseFloat(s.Volume || 0).toFixed(1)}л</span>
                    <span style={{ color: C.green, fontWeight: 600 }}>{fk(s.ShopCost)} сом</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ПРОДАЖИ */}
        {tab === 'sales' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <div style={sec}>Продажи из базы данных</div>
              <button onClick={loadTodaySales} style={{ background: C.blue, border: 'none', borderRadius: '6px', padding: '6px 12px', color: '#fff', fontSize: '10px', cursor: 'pointer' }}>
                {loadingSales ? '...' : '↻ Обновить'}
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px', marginBottom: '12px' }}>
              {[
                { label: 'Выручка', value: fk(totalFuelRev) + ' сом', color: C.green },
                { label: 'Литров',  value: totalFuelVol.toFixed(1) + ' л', color: C.blue },
                { label: 'Чеков',   value: todaySales.length, color: C.amber },
              ].map((k, i) => (
                <div key={i} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: '8px', padding: '10px', textAlign: 'center' }}>
                  <div style={{ fontSize: '9px', color: '#4a5070', marginBottom: '3px' }}>{k.label}</div>
                  <div style={{ fontSize: '14px', fontWeight: 700, color: k.color }}>{k.value}</div>
                </div>
              ))}
            </div>

            <div style={card}>
              <div style={sec}>По топливу</div>
              {FUELS.map(f => {
                const fs = todaySales.filter(s => fixFuel(s.FuelName) === f.name)
                const rev = fs.reduce((a, s) => a + parseFloat(s.ShopCost || 0), 0)
                const vol = fs.reduce((a, s) => a + parseFloat(s.Volume || 0), 0)
                return (
                  <div key={f.name} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: `1px solid ${C.border}`, fontSize: '11px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <div style={{ width: '7px', height: '7px', borderRadius: '50%', background: f.color }} />
                      <span style={{ color: '#8890b0' }}>{f.name}</span>
                    </div>
                    <span style={{ color: '#4a5070' }}>{vol.toFixed(1)} л · {fs.length} чек</span>
                    <span style={{ color: f.color, fontWeight: 600 }}>{fk(rev)} сом</span>
                  </div>
                )
              })}
            </div>

            <div style={card}>
              <div style={sec}>Все транзакции ({todaySales.length})</div>
              {todaySales.length === 0 && <div style={{ textAlign: 'center', color: '#4a5070', fontSize: '12px', padding: '20px' }}>Нет продаж за сегодня</div>}
              {todaySales.map((s, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: `1px solid ${C.border}`, fontSize: '11px' }}>
                  <span style={{ color: '#4a5070', minWidth: '38px' }}>{s.TransactionDatetime?.slice(11, 16)}</span>
                  <span style={{ color: '#8890b0', flex: 1, margin: '0 6px' }}>{fixFuel(s.FuelName)} · {parseFloat(s.Volume || 0).toFixed(1)}л</span>
                  <span style={{ color: '#4a5070', minWidth: '30px' }}>{payName(s.BasePaymentTypeKey)}</span>
                  <span style={{ color: C.green, fontWeight: 600, minWidth: '50px', textAlign: 'right' }}>{fk(s.ShopCost)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* МАГАЗИН */}
        {tab === 'shop' && (
          <div>
            <div style={card}>
              <div style={sec}>Выручка магазина</div>
              <div style={{ marginBottom: '14px' }}>
                <label style={lbl}>Сумма (сом)</label>
                <input type="number" value={shopAmount} onChange={e => setShopAmount(e.target.value)} placeholder="0" style={{ ...inp, fontSize: '24px', fontWeight: 700 }} />
              </div>
              <button onClick={handleShopSale} disabled={!shopAmount} style={{ width: '100%', background: shopAmount ? C.green : '#2e3147', border: 'none', borderRadius: '8px', padding: '14px', color: '#fff', fontSize: '14px', fontWeight: 700, cursor: shopAmount ? 'pointer' : 'not-allowed' }}>
                ✅ Записать
              </button>
            </div>
            {shopSales.length > 0 && (
              <div style={card}>
                <div style={sec}>История · итого {fk(totalShopRev)} сом</div>
                {shopSales.map(s => (
                  <div key={s.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: `1px solid ${C.border}`, fontSize: '11px' }}>
                    <span style={{ color: '#4a5070' }}>{s.time}</span>
                    <span style={{ color: C.green, fontWeight: 600 }}>{fk(s.amount)} сом</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CASHFLOW — как Finmap */}
        {tab === 'cashflow' && (
          <div>
            {/* Итого */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '8px', marginBottom: '12px' }}>
              <div style={{ background: '#0d2010', border: `1px solid #143214`, borderRadius: '8px', padding: '10px', textAlign: 'center' }}>
                <div style={{ fontSize: '9px', color: '#4a5070', marginBottom: '3px' }}>Приход</div>
                <div style={{ fontSize: '15px', fontWeight: 700, color: C.green }}>+{fk(totalIncome)}</div>
              </div>
              <div style={{ background: '#2a1020', border: `1px solid #4a1030`, borderRadius: '8px', padding: '10px', textAlign: 'center' }}>
                <div style={{ fontSize: '9px', color: '#4a5070', marginBottom: '3px' }}>Расход</div>
                <div style={{ fontSize: '15px', fontWeight: 700, color: C.red }}>-{fk(totalExpense)}</div>
              </div>
              <div style={{ background: netCash >= 0 ? '#0d2010' : '#2a1020', border: `1px solid ${netCash >= 0 ? '#143214' : '#4a1030'}`, borderRadius: '8px', padding: '10px', textAlign: 'center' }}>
                <div style={{ fontSize: '9px', color: '#4a5070', marginBottom: '3px' }}>Итого</div>
                <div style={{ fontSize: '15px', fontWeight: 700, color: netCash >= 0 ? C.green : C.red }}>{fk(netCash)}</div>
              </div>
            </div>

            {/* Кнопки добавить */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginBottom: '12px' }}>
              <button onClick={() => { setCfType('income'); setShowCfForm(true) }} style={{ background: '#0d2010', border: `1px solid #143214`, borderRadius: '8px', padding: '12px', color: C.green, fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}>
                + Приход
              </button>
              <button onClick={() => { setCfType('expense'); setShowCfForm(true) }} style={{ background: '#2a1020', border: `1px solid #4a1030`, borderRadius: '8px', padding: '12px', color: C.red, fontSize: '13px', fontWeight: 700, cursor: 'pointer' }}>
                − Расход
              </button>
            </div>

            {/* Форма добавления */}
            {showCfForm && (
              <div style={card}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: cfType === 'income' ? C.green : C.red }}>
                    {cfType === 'income' ? '↑ Новый приход' : '↓ Новый расход'}
                  </div>
                  <button onClick={() => setShowCfForm(false)} style={{ background: 'transparent', border: 'none', color: '#4a5070', fontSize: '16px', cursor: 'pointer' }}>✕</button>
                </div>

                <div style={{ marginBottom: '10px' }}>
                  <label style={lbl}>Сумма (сом)</label>
                  <input type="number" value={cfAmount} onChange={e => setCfAmount(e.target.value)} placeholder="0" style={{ ...inp, fontSize: '20px', fontWeight: 700 }} />
                </div>

                <div style={{ marginBottom: '10px' }}>
                  <label style={lbl}>Счёт</label>
                  <select value={cfAccount} onChange={e => setCfAccount(e.target.value)} style={{ ...inp, cursor: 'pointer' }}>
                    <option value="">Выберите счёт...</option>
                    {ACCOUNTS.map(a => <option key={a} value={a}>{a}</option>)}
                  </select>
                </div>

                <div style={{ marginBottom: '10px' }}>
                  <label style={lbl}>Категория</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                    {(cfType === 'income' ? INCOME_CATS : EXPENSE_CATS).map(cat => (
                      <button key={cat} onClick={() => setCfCat(cat)} style={{ background: cfCat === cat ? (cfType === 'income' ? '#0d2010' : '#2a1020') : C.input, border: `1px solid ${cfCat === cat ? (cfType === 'income' ? C.green : C.red) : C.border}`, borderRadius: '5px', padding: '5px 8px', fontSize: '10px', color: cfCat === cat ? (cfType === 'income' ? C.green : C.red) : '#8890b0', cursor: 'pointer' }}>
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ marginBottom: '10px' }}>
                  <label style={lbl}>Контрагент (необязательно)</label>
                  <input type="text" value={cfCounterparty} onChange={e => setCfCounterparty(e.target.value)} placeholder="Поставщик, клиент..." style={inp} />
                </div>

                <div style={{ marginBottom: '10px' }}>
                  <label style={lbl}>Заметка</label>
                  <input type="text" value={cfNote} onChange={e => setCfNote(e.target.value)} placeholder="Комментарий..." style={inp} />
                </div>

                <div style={{ marginBottom: '12px' }}>
                  <label style={lbl}>Фото чека (необязательно)</label>
                  <label style={{ display: 'block', background: C.input, border: `1px dashed ${C.border}`, borderRadius: '8px', padding: '14px', textAlign: 'center', cursor: 'pointer' }}>
                    <input type="file" accept="image/*" capture="environment" onChange={handleCfPhoto} style={{ display: 'none' }} />
                    {cfPhotoPreview ? (
                      <img src={cfPhotoPreview} alt="фото" style={{ maxWidth: '100%', maxHeight: '120px', borderRadius: '6px' }} />
                    ) : (
                      <div>
                        <div style={{ fontSize: '22px', marginBottom: '4px' }}>📷</div>
                        <div style={{ fontSize: '11px', color: '#4a5070' }}>Сфотографировать чек</div>
                      </div>
                    )}
                  </label>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                  <button onClick={() => setShowCfForm(false)} style={{ background: 'transparent', border: `1px solid ${C.border}`, borderRadius: '8px', padding: '12px', color: '#8890b0', fontSize: '13px', cursor: 'pointer' }}>
                    Отмена
                  </button>
                  <button onClick={handleAddCf} disabled={!cfCat || !cfAmount} style={{ background: (!cfCat || !cfAmount) ? '#2e3147' : cfType === 'income' ? C.green : C.red, border: 'none', borderRadius: '8px', padding: '12px', color: '#fff', fontSize: '13px', fontWeight: 700, cursor: (!cfCat || !cfAmount) ? 'not-allowed' : 'pointer' }}>
                    Сохранить
                  </button>
                </div>
              </div>
            )}

            {/* Журнал транзакций */}
            {cashflows.length > 0 && (
              <div style={card}>
                <div style={sec}>Журнал движения кассы</div>
                {cashflows.map(cf => (
                  <div key={cf.id} style={{ padding: '8px 0', borderBottom: `1px solid ${C.border}` }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', marginBottom: '2px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ color: cf.type === 'income' ? C.green : C.red, fontWeight: 700 }}>
                          {cf.type === 'income' ? '↑' : '↓'}
                        </span>
                        <span style={{ color: '#c0c8e0' }}>{cf.cat}</span>
                      </div>
                      <span style={{ color: cf.type === 'income' ? C.green : C.red, fontWeight: 700 }}>
                        {cf.type === 'income' ? '+' : '-'}{fk(cf.amount)} сом
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '10px', color: '#4a5070' }}>
                      <span>{cf.account} {cf.counterparty ? '· ' + cf.counterparty : ''}</span>
                      <span>{cf.time}</span>
                    </div>
                    {cf.note && <div style={{ fontSize: '10px', color: '#4a5070', marginTop: '2px' }}>{cf.note}</div>}
                    {cf.photo && <img src={cf.photo} alt="чек" style={{ maxWidth: '70px', maxHeight: '50px', borderRadius: '4px', marginTop: '4px', objectFit: 'cover' }} />}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ОТЧЁТ */}
        {tab === 'report' && (
          <div>
            <div style={card}>
              <div style={sec}>Выберите дату</div>
              <input type="date" value={reportDate} onChange={e => setReportDate(e.target.value)} style={inp} />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '12px' }}>
              {[
                { label: 'Выручка топливо', value: fk(totalFuelRev) + ' сом', color: C.red,    bg: '#2a1020' },
                { label: 'Выручка магазин', value: fk(totalShopRev) + ' сом', color: C.green,  bg: '#0d2010' },
                { label: 'Литров продано',  value: totalFuelVol.toFixed(1) + ' л', color: C.blue, bg: '#0f1525' },
                { label: 'Чеков',           value: todaySales.length,             color: C.amber, bg: '#201a08' },
                { label: 'Расходы',         value: fk(totalExpense) + ' сом',     color: C.red,  bg: '#2a1020' },
                { label: 'Приход кассы',    value: fk(totalIncome) + ' сом',      color: C.green, bg: '#0d2010' },
              ].map((k, i) => (
                <div key={i} style={{ background: k.bg, border: `1px solid ${C.border}`, borderRadius: '8px', padding: '12px' }}>
                  <div style={{ fontSize: '9px', color: '#4a5070', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '4px' }}>{k.label}</div>
                  <div style={{ fontSize: '16px', fontWeight: 800, fontStyle: 'italic', color: k.color }}>{k.value}</div>
                </div>
              ))}
            </div>

            <div style={card}>
              <div style={sec}>Движение кассы</div>
              {cashflows.length === 0 ? (
                <div style={{ textAlign: 'center', color: '#4a5070', fontSize: '12px', padding: '16px' }}>Нет записей</div>
              ) : (
                <>
                  {cashflows.map(cf => (
                    <div key={cf.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 0', borderBottom: `1px solid ${C.border}`, fontSize: '11px' }}>
                      <span style={{ color: '#4a5070' }}>{cf.time}</span>
                      <span style={{ color: '#8890b0', flex: 1, margin: '0 6px' }}>{cf.cat}</span>
                      <span style={{ color: cf.type === 'income' ? C.green : C.red, fontWeight: 600 }}>
                        {cf.type === 'income' ? '+' : '-'}{fk(cf.amount)}
                      </span>
                    </div>
                  ))}
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', fontSize: '13px', fontWeight: 700, borderTop: `1px solid ${C.border}`, marginTop: '4px' }}>
                    <span style={{ color: '#8890b0' }}>Итого</span>
                    <span style={{ color: netCash >= 0 ? C.green : C.red }}>{netCash >= 0 ? '+' : ''}{fk(netCash)} сом</span>
                  </div>
                </>
              )}
            </div>

            <div style={{ background: '#2a1020', border: `1px solid #4a1030`, borderRadius: '10px', padding: '16px', textAlign: 'center' }}>
              <div style={{ fontSize: '9px', color: '#4a5070', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '6px' }}>
                Моя зарплата ({salaryRate} сом/л × {totalFuelVol.toFixed(1)} л)
              </div>
              <div style={{ fontSize: '32px', fontWeight: 900, fontStyle: 'italic', color: C.red }}>
                {fk(salary)} сом
              </div>
              <div style={{ fontSize: '10px', color: '#4a5070', marginTop: '4px' }}>
                продано {totalFuelVol.toFixed(1)} л · выручка {fk(totalFuelRev)} сом
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Bottom Nav */}
      <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, background: C.card, borderTop: `1px solid ${C.border}`, display: 'flex', zIndex: 100 }}>
        {tabs.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '9px 2px', background: 'transparent', border: 'none', cursor: 'pointer', borderTop: tab === t.id ? `2px solid ${C.red}` : '2px solid transparent' }}>
            <span style={{ fontSize: '17px', marginBottom: '2px' }}>{t.icon}</span>
            <span style={{ fontSize: '9px', color: tab === t.id ? C.red : '#4a5070', fontWeight: tab === t.id ? 600 : 400 }}>{t.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}