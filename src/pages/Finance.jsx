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

const INCOME_CATS = ['⛽ Выручка топливо', '🛒 Выручка магазин', '💳 Безнал', '🏦 Инкассация', '📥 Прочий приход']
const EXPENSE_CATS = ['🧹 Уборка', '🔧 Ремонт', '💡 Коммунальные', '🚗 Транспорт', '🍕 Питание', '📦 Материалы', '👷 Зарплата', '⛽ Закуп топлива', '🧾 Налоги', '📋 Другое']
const ACCOUNTS = ['💵 Касса (нал)', '🏦 Р/С МБизнес', '💳 МБанк личный']

export default function Finance() {
  const { user } = useAuth()
  const [cashflows, setCashflows] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState({
    type: 'all', // all, income, expense
    account: 'all',
    category: 'all',
    dateFrom: '',
    dateTo: ''
  })
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({
    type: 'income',
    category: '',
    amount: '',
    account: '',
    note: '',
    date: new Date().toISOString().slice(0, 10)
  })

  useEffect(() => { loadCashflows() }, [])

  async function loadCashflows() {
    setLoading(true)
    let query = supabase
      .from('cashflow')
      .select('*')
      .order('date', { ascending: false })

    if (filter.dateFrom) query = query.gte('date', filter.dateFrom)
    if (filter.dateTo) query = query.lte('date', filter.dateTo)

    const { data, error } = await query
    if (error) console.error(error)
    else setCashflows(data || [])
    setLoading(false)
  }

  function filteredCashflows() {
    return cashflows.filter(cf => {
      if (filter.type !== 'all' && cf.type !== filter.type) return false
      if (filter.account !== 'all' && cf.account !== filter.account) return false
      if (filter.category !== 'all' && cf.category !== filter.category) return false
      return true
    })
  }

  async function saveCashflow() {
    if (!form.category || !form.amount || !form.account) return alert('Заполните все поля')

    const cf = {
      type: form.type,
      category: form.category,
      amount: parseFloat(form.amount),
      account: form.account,
      note: form.note,
      date: form.date,
      created_by: user.id
    }

    const { error } = await supabase
      .from('cashflow')
      .insert(cf)

    if (error) {
      console.error(error)
      alert('Ошибка сохранения')
    } else {
      loadCashflows()
      setShowAdd(false)
      setForm({
        type: 'income',
        category: '',
        amount: '',
        account: '',
        note: '',
        date: new Date().toISOString().slice(0, 10)
      })
    }
  }

  function calculateTotals() {
    const filtered = filteredCashflows()
    const income = filtered.filter(cf => cf.type === 'income').reduce((sum, cf) => sum + cf.amount, 0)
    const expense = filtered.filter(cf => cf.type === 'expense').reduce((sum, cf) => sum + cf.amount, 0)
    return { income, expense, net: income - expense }
  }

  const totals = calculateTotals()

  if (loading) return <div style={{ padding: 20 }}>Загрузка...</div>

  return (
    <div style={{ padding: 20, background: C.bg, minHeight: '100vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 style={{ color: C.text, margin: 0 }}>Движение денег</h1>
        <button
          onClick={() => setShowAdd(true)}
          style={{
            background: C.primary,
            color: 'white',
            border: 'none',
            padding: '10px 20px',
            borderRadius: 8,
            cursor: 'pointer'
          }}
        >
          + Добавить операцию
        </button>
      </div>

      {/* Фильтры */}
      <div style={{
        background: C.card,
        border: `1px solid ${C.border}`,
        borderRadius: 8,
        padding: 16,
        marginBottom: 20,
        display: 'flex',
        flexWrap: 'wrap',
        gap: 16,
        alignItems: 'center'
      }}>
        <div>
          <label style={{ display: 'block', marginBottom: 4, fontSize: 14, color: C.text2 }}>Тип</label>
          <select
            value={filter.type}
            onChange={e => setFilter({...filter, type: e.target.value})}
            style={{ padding: 8, border: `1px solid ${C.border}`, borderRadius: 4 }}
          >
            <option value="all">Все</option>
            <option value="income">Приход</option>
            <option value="expense">Расход</option>
          </select>
        </div>
        <div>
          <label style={{ display: 'block', marginBottom: 4, fontSize: 14, color: C.text2 }}>Счёт</label>
          <select
            value={filter.account}
            onChange={e => setFilter({...filter, account: e.target.value})}
            style={{ padding: 8, border: `1px solid ${C.border}`, borderRadius: 4 }}
          >
            <option value="all">Все</option>
            {ACCOUNTS.map(acc => <option key={acc} value={acc}>{acc}</option>)}
          </select>
        </div>
        <div>
          <label style={{ display: 'block', marginBottom: 4, fontSize: 14, color: C.text2 }}>Категория</label>
          <select
            value={filter.category}
            onChange={e => setFilter({...filter, category: e.target.value})}
            style={{ padding: 8, border: `1px solid ${C.border}`, borderRadius: 4 }}
          >
            <option value="all">Все</option>
            {[...INCOME_CATS, ...EXPENSE_CATS].map(cat => <option key={cat} value={cat}>{cat}</option>)}
          </select>
        </div>
        <div>
          <label style={{ display: 'block', marginBottom: 4, fontSize: 14, color: C.text2 }}>С даты</label>
          <input
            type="date"
            value={filter.dateFrom}
            onChange={e => setFilter({...filter, dateFrom: e.target.value})}
            style={{ padding: 8, border: `1px solid ${C.border}`, borderRadius: 4 }}
          />
        </div>
        <div>
          <label style={{ display: 'block', marginBottom: 4, fontSize: 14, color: C.text2 }}>По дату</label>
          <input
            type="date"
            value={filter.dateTo}
            onChange={e => setFilter({...filter, dateTo: e.target.value})}
            style={{ padding: 8, border: `1px solid ${C.border}`, borderRadius: 4 }}
          />
        </div>
        <button
          onClick={loadCashflows}
          style={{
            background: C.primary,
            color: 'white',
            border: 'none',
            padding: '8px 16px',
            borderRadius: 4,
            cursor: 'pointer',
            alignSelf: 'end'
          }}
        >
          Применить
        </button>
      </div>

      {/* Итоги */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: 16,
        marginBottom: 20
      }}>
        <div style={{
          background: C.card,
          border: `1px solid ${C.border}`,
          borderRadius: 8,
          padding: 16,
          textAlign: 'center'
        }}>
          <div style={{ color: C.green, fontSize: 24, fontWeight: 'bold' }}>{totals.income.toLocaleString()} ₽</div>
          <div style={{ color: C.text2, fontSize: 14 }}>Приход</div>
        </div>
        <div style={{
          background: C.card,
          border: `1px solid ${C.border}`,
          borderRadius: 8,
          padding: 16,
          textAlign: 'center'
        }}>
          <div style={{ color: C.red, fontSize: 24, fontWeight: 'bold' }}>{totals.expense.toLocaleString()} ₽</div>
          <div style={{ color: C.text2, fontSize: 14 }}>Расход</div>
        </div>
        <div style={{
          background: C.card,
          border: `1px solid ${C.border}`,
          borderRadius: 8,
          padding: 16,
          textAlign: 'center'
        }}>
          <div style={{ color: totals.net >= 0 ? C.green : C.red, fontSize: 24, fontWeight: 'bold' }}>{totals.net.toLocaleString()} ₽</div>
          <div style={{ color: C.text2, fontSize: 14 }}>Чистый доход</div>
        </div>
      </div>

      {/* Таблица операций */}
      <div style={{
        background: C.card,
        border: `1px solid ${C.border}`,
        borderRadius: 8,
        overflow: 'hidden'
      }}>
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr style={{ background: C.input }}>
              <th style={{ padding: 12, textAlign: 'left', borderBottom: `1px solid ${C.border}`, color: C.text2 }}>Дата</th>
              <th style={{ padding: 12, textAlign: 'left', borderBottom: `1px solid ${C.border}`, color: C.text2 }}>Тип</th>
              <th style={{ padding: 12, textAlign: 'left', borderBottom: `1px solid ${C.border}`, color: C.text2 }}>Категория</th>
              <th style={{ padding: 12, textAlign: 'left', borderBottom: `1px solid ${C.border}`, color: C.text2 }}>Сумма</th>
              <th style={{ padding: 12, textAlign: 'left', borderBottom: `1px solid ${C.border}`, color: C.text2 }}>Счёт</th>
              <th style={{ padding: 12, textAlign: 'left', borderBottom: `1px solid ${C.border}`, color: C.text2 }}>Примечание</th>
            </tr>
          </thead>
          <tbody>
            {filteredCashflows().map(cf => (
              <tr key={cf.id} style={{ borderBottom: `1px solid ${C.border}` }}>
                <td style={{ padding: 12, color: C.text }}>{new Date(cf.date).toLocaleDateString('ru')}</td>
                <td style={{ padding: 12 }}>
                  <span style={{
                    background: cf.type === 'income' ? C.green : C.red,
                    color: 'white',
                    padding: '2px 8px',
                    borderRadius: 12,
                    fontSize: 12
                  }}>
                    {cf.type === 'income' ? 'Приход' : 'Расход'}
                  </span>
                </td>
                <td style={{ padding: 12, color: C.text }}>{cf.category}</td>
                <td style={{ padding: 12, color: cf.type === 'income' ? C.green : C.red, fontWeight: 'bold' }}>
                  {cf.type === 'income' ? '+' : '-'}{cf.amount.toLocaleString()} ₽
                </td>
                <td style={{ padding: 12, color: C.text }}>{cf.account}</td>
                <td style={{ padding: 12, color: C.text2 }}>{cf.note}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {filteredCashflows().length === 0 && (
          <div style={{ textAlign: 'center', padding: 40, color: C.muted }}>
            Нет операций за выбранный период
          </div>
        )}
      </div>

      {/* Модальное окно добавления */}
      {showAdd && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div style={{
            background: C.card, padding: 20, borderRadius: 12, width: 400, maxWidth: '90vw'
          }}>
            <h3>Новая операция</h3>
            <div style={{ marginBottom: 10 }}>
              <label style={{ display: 'block', marginBottom: 4 }}>Тип</label>
              <select
                value={form.type}
                onChange={e => setForm({...form, type: e.target.value})}
                style={{ width: '100%', padding: 10, border: `1px solid ${C.border}`, borderRadius: 4 }}
              >
                <option value="income">Приход</option>
                <option value="expense">Расход</option>
              </select>
            </div>
            <div style={{ marginBottom: 10 }}>
              <label style={{ display: 'block', marginBottom: 4 }}>Категория</label>
              <select
                value={form.category}
                onChange={e => setForm({...form, category: e.target.value})}
                style={{ width: '100%', padding: 10, border: `1px solid ${C.border}`, borderRadius: 4 }}
              >
                <option value="">Выберите категорию</option>
                {(form.type === 'income' ? INCOME_CATS : EXPENSE_CATS).map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div style={{ marginBottom: 10 }}>
              <label style={{ display: 'block', marginBottom: 4 }}>Сумма</label>
              <input
                type="number"
                value={form.amount}
                onChange={e => setForm({...form, amount: e.target.value})}
                style={{ width: '100%', padding: 10, border: `1px solid ${C.border}`, borderRadius: 4 }}
              />
            </div>
            <div style={{ marginBottom: 10 }}>
              <label style={{ display: 'block', marginBottom: 4 }}>Счёт</label>
              <select
                value={form.account}
                onChange={e => setForm({...form, account: e.target.value})}
                style={{ width: '100%', padding: 10, border: `1px solid ${C.border}`, borderRadius: 4 }}
              >
                <option value="">Выберите счёт</option>
                {ACCOUNTS.map(acc => <option key={acc} value={acc}>{acc}</option>)}
              </select>
            </div>
            <div style={{ marginBottom: 10 }}>
              <label style={{ display: 'block', marginBottom: 4 }}>Дата</label>
              <input
                type="date"
                value={form.date}
                onChange={e => setForm({...form, date: e.target.value})}
                style={{ width: '100%', padding: 10, border: `1px solid ${C.border}`, borderRadius: 4 }}
              />
            </div>
            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', marginBottom: 4 }}>Примечание</label>
              <input
                value={form.note}
                onChange={e => setForm({...form, note: e.target.value})}
                style={{ width: '100%', padding: 10, border: `1px solid ${C.border}`, borderRadius: 4 }}
              />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={saveCashflow} style={{ flex: 1, background: C.green, color: 'white', border: 'none', padding: 10, borderRadius: 4, cursor: 'pointer' }}>
                Сохранить
              </button>
              <button onClick={() => setShowAdd(false)} style={{ flex: 1, background: C.muted, color: 'white', border: 'none', padding: 10, borderRadius: 4, cursor: 'pointer' }}>
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}