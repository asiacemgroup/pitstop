import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

const C = {
  bg: '#f5f6fa',
  card: '#ffffff',
  border: '#e8eaed',
  input: '#fafbfc',
  text: '#1a1d2e',
  text2: '#4b5563',
  muted: '#9ca3af',
  primary: '#5c6ac4',
  green: '#10b981',
  red: '#ef4444',
  amber: '#f59e0b',
}

export default function Shifts() {
  const { user } = useAuth()
  const [shifts, setShifts] = useState([])
  const [loading, setLoading] = useState(true)
  const [currentShift, setCurrentShift] = useState(null)
  const [showOpenShift, setShowOpenShift] = useState(false)
  const [form, setForm] = useState({
    operator: '',
    startCash: '',
    notes: ''
  })

  useEffect(() => {
    loadShifts()
    checkCurrentShift()
  }, [])

  async function loadShifts() {
    const { data, error } = await supabase
      .from('shifts')
      .select('*')
      .order('start_time', { ascending: false })
      .limit(50)

    if (error) console.error(error)
    else setShifts(data || [])
  }

  async function checkCurrentShift() {
    const { data, error } = await supabase
      .from('shifts')
      .select('*')
      .is('end_time', null)
      .single()

    if (error && error.code !== 'PGRST116') console.error(error)
    else setCurrentShift(data)
  }

  async function openShift() {
    if (!form.operator || !form.startCash) return alert('Заполните все поля')

    const shift = {
      operator: form.operator,
      start_cash: parseFloat(form.startCash),
      start_time: new Date().toISOString(),
      notes: form.notes,
      opened_by: user.id
    }

    const { data, error } = await supabase
      .from('shifts')
      .insert(shift)
      .select()
      .single()

    if (error) {
      console.error(error)
      alert('Ошибка открытия смены')
    } else {
      setCurrentShift(data)
      setShowOpenShift(false)
      setForm({ operator: '', startCash: '', notes: '' })
      loadShifts()
    }
  }

  async function closeShift() {
    if (!currentShift) return

    // Рассчитываем итоги смены
    const startTime = currentShift.start_time
    const endTime = new Date().toISOString()

    // Продажи за смену
    const { data: sales } = await supabase
      .from('azs_selling')
      .select('ShopCost')
      .gte('TransactionDatetime', startTime)
      .lte('TransactionDatetime', endTime)

    const fuelSales = sales?.reduce((sum, s) => sum + (parseFloat(s.ShopCost) || 0), 0) || 0

    // Cashflow за смену
    const { data: cashflows } = await supabase
      .from('cashflow')
      .select('type, amount')
      .gte('date', startTime.slice(0, 10))
      .lte('date', endTime.slice(0, 10))

    const cashIn = cashflows?.filter(cf => cf.type === 'income').reduce((sum, cf) => sum + cf.amount, 0) || 0
    const cashOut = cashflows?.filter(cf => cf.type === 'expense').reduce((sum, cf) => sum + cf.amount, 0) || 0

    const endCash = currentShift.start_cash + fuelSales + cashIn - cashOut

    const update = {
      end_time: endTime,
      end_cash: endCash,
      fuel_sales: fuelSales,
      cash_in: cashIn,
      cash_out: cashOut,
      closed_by: user.id
    }

    const { error } = await supabase
      .from('shifts')
      .update(update)
      .eq('id', currentShift.id)

    if (error) {
      console.error(error)
      alert('Ошибка закрытия смены')
    } else {
      setCurrentShift(null)
      loadShifts()
    }
  }

  if (loading) return <div style={{ padding: 20 }}>Загрузка смен...</div>

  return (
    <div style={{ padding: 20, background: C.bg, minHeight: '100vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 style={{ color: C.text, margin: 0 }}>Смены</h1>
        {!currentShift && (
          <button
            onClick={() => setShowOpenShift(true)}
            style={{
              background: C.primary,
              color: 'white',
              border: 'none',
              padding: '10px 20px',
              borderRadius: 8,
              cursor: 'pointer'
            }}
          >
            Открыть смену
          </button>
        )}
      </div>

      {/* Текущая смена */}
      {currentShift && (
        <div style={{
          background: C.card,
          border: `1px solid ${C.border}`,
          borderRadius: 8,
          padding: 20,
          marginBottom: 20,
          borderLeft: `4px solid ${C.green}`
        }}>
          <h3 style={{ color: C.text, marginTop: 0 }}>Текущая смена открыта</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
            <div>
              <div style={{ color: C.text2, fontSize: 14 }}>Оператор</div>
              <div style={{ color: C.text, fontWeight: 'bold' }}>{currentShift.operator}</div>
            </div>
            <div>
              <div style={{ color: C.text2, fontSize: 14 }}>Начало смены</div>
              <div style={{ color: C.text }}>{new Date(currentShift.start_time).toLocaleString('ru')}</div>
            </div>
            <div>
              <div style={{ color: C.text2, fontSize: 14 }}>Начальный остаток</div>
              <div style={{ color: C.text, fontWeight: 'bold' }}>{currentShift.start_cash.toLocaleString()} ₽</div>
            </div>
          </div>
          <div style={{ marginTop: 20 }}>
            <button
              onClick={closeShift}
              style={{
                background: C.red,
                color: 'white',
                border: 'none',
                padding: '10px 20px',
                borderRadius: 8,
                cursor: 'pointer'
              }}
            >
              Закрыть смену
            </button>
          </div>
        </div>
      )}

      {/* История смен */}
      <div style={{
        background: C.card,
        border: `1px solid ${C.border}`,
        borderRadius: 8,
        overflow: 'hidden'
      }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: C.input }}>
              <th style={{ padding: 12, textAlign: 'left', borderBottom: `1px solid ${C.border}`, color: C.text2 }}>Оператор</th>
              <th style={{ padding: 12, textAlign: 'left', borderBottom: `1px solid ${C.border}`, color: C.text2 }}>Начало</th>
              <th style={{ padding: 12, textAlign: 'left', borderBottom: `1px solid ${C.border}`, color: C.text2 }}>Конец</th>
              <th style={{ padding: 12, textAlign: 'right', borderBottom: `1px solid ${C.border}`, color: C.text2 }}>Нач. остаток</th>
              <th style={{ padding: 12, textAlign: 'right', borderBottom: `1px solid ${C.border}`, color: C.text2 }}>Продажи топлива</th>
              <th style={{ padding: 12, textAlign: 'right', borderBottom: `1px solid ${C.border}`, color: C.text2 }}>Приход/Расход</th>
              <th style={{ padding: 12, textAlign: 'right', borderBottom: `1px solid ${C.border}`, color: C.text2 }}>Кон. остаток</th>
            </tr>
          </thead>
          <tbody>
            {shifts.map(shift => (
              <tr key={shift.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                <td style={{ padding: 12, color: C.text }}>{shift.operator}</td>
                <td style={{ padding: 12, color: C.text }}>
                  {new Date(shift.start_time).toLocaleString('ru')}
                </td>
                <td style={{ padding: 12, color: C.text }}>
                  {shift.end_time ? new Date(shift.end_time).toLocaleString('ru') : 'Открыта'}
                </td>
                <td style={{ padding: 12, textAlign: 'right', color: C.text }}>
                  {shift.start_cash?.toLocaleString()} ₽
                </td>
                <td style={{ padding: 12, textAlign: 'right', color: C.green }}>
                  {shift.fuel_sales?.toLocaleString()} ₽
                </td>
                <td style={{ padding: 12, textAlign: 'right', color: C.text }}>
                  {(shift.cash_in || 0) - (shift.cash_out || 0) >= 0 ? '+' : ''}
                  {((shift.cash_in || 0) - (shift.cash_out || 0)).toLocaleString()} ₽
                </td>
                <td style={{ padding: 12, textAlign: 'right', color: C.primary, fontWeight: 'bold' }}>
                  {shift.end_cash?.toLocaleString()} ₽
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {shifts.length === 0 && (
          <div style={{ textAlign: 'center', padding: 40, color: C.muted }}>
            Нет смен в истории
          </div>
        )}
      </div>

      {/* Модальное окно открытия смены */}
      {showOpenShift && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div style={{
            background: C.card, padding: 20, borderRadius: 12, width: 400, maxWidth: '90vw'
          }}>
            <h3>Открыть смену</h3>
            <div style={{ marginBottom: 10 }}>
              <label style={{ display: 'block', marginBottom: 4 }}>Оператор</label>
              <input
                value={form.operator}
                onChange={e => setForm({...form, operator: e.target.value})}
                placeholder="Имя оператора"
                style={{ width: '100%', padding: 10, border: `1px solid ${C.border}`, borderRadius: 4 }}
              />
            </div>
            <div style={{ marginBottom: 10 }}>
              <label style={{ display: 'block', marginBottom: 4 }}>Начальный остаток кассы</label>
              <input
                type="number"
                value={form.startCash}
                onChange={e => setForm({...form, startCash: e.target.value})}
                placeholder="0"
                style={{ width: '100%', padding: 10, border: `1px solid ${C.border}`, borderRadius: 4 }}
              />
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', marginBottom: 4 }}>Примечания</label>
              <textarea
                value={form.notes}
                onChange={e => setForm({...form, notes: e.target.value})}
                rows={3}
                style={{ width: '100%', padding: 10, border: `1px solid ${C.border}`, borderRadius: 4 }}
              />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={openShift} style={{ flex: 1, background: C.green, color: 'white', border: 'none', padding: 10, borderRadius: 4, cursor: 'pointer' }}>
                Открыть смену
              </button>
              <button onClick={() => setShowOpenShift(false)} style={{ flex: 1, background: C.muted, color: 'white', border: 'none', padding: 10, borderRadius: 4, cursor: 'pointer' }}>
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}