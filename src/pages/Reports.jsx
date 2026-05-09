import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'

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

export default function Reports() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('pl')
  const [period, setPeriod] = useState('month')
  const [data, setData] = useState({})
  const [loading, setLoading] = useState(true)

  useEffect(() => { loadReports() }, [period])

  async function loadReports() {
    setLoading(true)
    const now = new Date()
    let fromDate, toDate

    if (period === 'month') {
      fromDate = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().slice(0, 10)
      toDate = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().slice(0, 10)
    } else if (period === 'quarter') {
      const quarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1)
      fromDate = quarterStart.toISOString().slice(0, 10)
      toDate = new Date(quarterStart.getFullYear(), quarterStart.getMonth() + 3, 0).toISOString().slice(0, 10)
    } else if (period === 'year') {
      fromDate = new Date(now.getFullYear(), 0, 1).toISOString().slice(0, 10)
      toDate = new Date(now.getFullYear(), 11, 31).toISOString().slice(0, 10)
    }

    // Загружаем продажи
    const { data: sales } = await supabase
      .from('azs_selling')
      .select('TransactionDatetime, FuelName, ShopCost, Volume')
      .gte('TransactionDatetime', fromDate)
      .lte('TransactionDatetime', toDate)

    // Загружаем cashflow
    const { data: cashflows } = await supabase
      .from('cashflow')
      .select('type, category, amount, date')
      .gte('date', fromDate)
      .lte('date', toDate)

    // Рассчитываем данные
    const salesData = sales || []
    const cfData = cashflows || []

    // P&L расчеты
    const fuelRevenue = salesData.reduce((sum, s) => sum + (parseFloat(s.ShopCost) || 0), 0)
    const fuelCost = fuelRevenue * 0.7 // Предполагаем 70% себестоимость топлива
    const shopRevenue = cfData.filter(cf => cf.category === '🛒 Выручка магазин').reduce((sum, cf) => sum + cf.amount, 0)
    const expenses = cfData.filter(cf => cf.type === 'expense').reduce((sum, cf) => sum + cf.amount, 0)
    const otherIncome = cfData.filter(cf => cf.type === 'income' && cf.category !== '🛒 Выручка магазин').reduce((sum, cf) => sum + cf.amount, 0)

    const plData = {
      revenue: fuelRevenue + shopRevenue + otherIncome,
      fuelRevenue,
      shopRevenue,
      otherIncome,
      costOfGoods: fuelCost,
      expenses,
      grossProfit: fuelRevenue + shopRevenue - fuelCost,
      netProfit: fuelRevenue + shopRevenue + otherIncome - fuelCost - expenses
    }

    // Cashflow по категориям
    const cfByCategory = {}
    cfData.forEach(cf => {
      if (!cfByCategory[cf.category]) cfByCategory[cf.category] = { income: 0, expense: 0 }
      cfByCategory[cf.category][cf.type] += cf.amount
    })

    const cfChartData = Object.entries(cfByCategory).map(([cat, amounts]) => ({
      category: cat,
      income: amounts.income,
      expense: amounts.expense,
      net: amounts.income - amounts.expense
    }))

    // Продажи топлива по дням
    const dailySales = {}
    salesData.forEach(s => {
      const date = s.TransactionDatetime?.slice(0, 10)
      if (date) {
        if (!dailySales[date]) dailySales[date] = { fuel: 0, shop: 0 }
        dailySales[date].fuel += parseFloat(s.ShopCost) || 0
      }
    })

    const dailyChartData = Object.entries(dailySales)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, amounts]) => ({
        date: new Date(date).toLocaleDateString('ru', { month: 'short', day: 'numeric' }),
        fuel: amounts.fuel,
        shop: amounts.shop
      }))

    setData({ pl: plData, cf: cfChartData, daily: dailyChartData })
    setLoading(false)
  }

  if (loading) return <div style={{ padding: 20 }}>Загрузка отчётов...</div>

  return (
    <div style={{ padding: 20, background: C.bg, minHeight: '100vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 style={{ color: C.text, margin: 0 }}>Отчёты</h1>
        <select
          value={period}
          onChange={e => setPeriod(e.target.value)}
          style={{
            padding: 8,
            border: `1px solid ${C.border}`,
            borderRadius: 4,
            background: C.card
          }}
        >
          <option value="month">Текущий месяц</option>
          <option value="quarter">Текущий квартал</option>
          <option value="year">Текущий год</option>
        </select>
      </div>

      {/* Вкладки */}
      <div style={{ display: 'flex', marginBottom: 20 }}>
        {[
          { id: 'pl', label: 'P&L' },
          { id: 'cf', label: 'Cashflow' },
          { id: 'sales', label: 'Продажи' }
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            style={{
              padding: '10px 20px',
              border: 'none',
              background: activeTab === tab.id ? C.primary : C.card,
              color: activeTab === tab.id ? 'white' : C.text,
              borderRadius: activeTab === tab.id ? '8px 8px 0 0' : '8px 8px 0 0',
              cursor: 'pointer',
              borderBottom: activeTab === tab.id ? 'none' : `1px solid ${C.border}`
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Содержимое вкладок */}
      <div style={{
        background: C.card,
        border: `1px solid ${C.border}`,
        borderRadius: '0 8px 8px 8px',
        padding: 20,
        minHeight: 400
      }}>
        {activeTab === 'pl' && (
          <div>
            <h2 style={{ color: C.text, marginBottom: 20 }}>Прибыли и убытки</h2>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
              <div>
                <h3 style={{ color: C.text }}>Доходы</h3>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span>Выручка топливо:</span>
                  <span style={{ color: C.green }}>{data.pl.fuelRevenue.toLocaleString()} ₽</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span>Выручка магазин:</span>
                  <span style={{ color: C.green }}>{data.pl.shopRevenue.toLocaleString()} ₽</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span>Прочие доходы:</span>
                  <span style={{ color: C.green }}>{data.pl.otherIncome.toLocaleString()} ₽</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', borderTop: `1px solid ${C.border}`, paddingTop: 8 }}>
                  <span>Итого доходы:</span>
                  <span style={{ color: C.green }}>{data.pl.revenue.toLocaleString()} ₽</span>
                </div>
              </div>
              <div>
                <h3 style={{ color: C.text }}>Расходы</h3>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span>Себестоимость топлива:</span>
                  <span style={{ color: C.red }}>{data.pl.costOfGoods.toLocaleString()} ₽</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span>Операционные расходы:</span>
                  <span style={{ color: C.red }}>{data.pl.expenses.toLocaleString()} ₽</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 'bold', borderTop: `1px solid ${C.border}`, paddingTop: 8 }}>
                  <span>Итого расходы:</span>
                  <span style={{ color: C.red }}>{(data.pl.costOfGoods + data.pl.expenses).toLocaleString()} ₽</span>
                </div>
              </div>
            </div>
            <div style={{ marginTop: 20, padding: 16, background: data.pl.netProfit >= 0 ? C.green + '20' : C.red + '20', borderRadius: 8 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 18, fontWeight: 'bold' }}>
                <span>Чистая прибыль:</span>
                <span style={{ color: data.pl.netProfit >= 0 ? C.green : C.red }}>
                  {data.pl.netProfit.toLocaleString()} ₽
                </span>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'cf' && (
          <div>
            <h2 style={{ color: C.text, marginBottom: 20 }}>Движение денежных средств</h2>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={data.cf}>
                <XAxis dataKey="category" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="income" fill={C.green} name="Приход" />
                <Bar dataKey="expense" fill={C.red} name="Расход" />
              </BarChart>
            </ResponsiveContainer>
            <div style={{ marginTop: 20 }}>
              {data.cf.map(item => (
                <div key={item.category} style={{ display: 'flex', justifyContent: 'space-between', padding: 8, borderBottom: `1px solid ${C.border}` }}>
                  <span>{item.category}</span>
                  <div>
                    <span style={{ color: C.green, marginRight: 16 }}>+{item.income.toLocaleString()} ₽</span>
                    <span style={{ color: C.red, marginRight: 16 }}>-{item.expense.toLocaleString()} ₽</span>
                    <span style={{ fontWeight: 'bold', color: item.net >= 0 ? C.green : C.red }}>
                      {item.net >= 0 ? '+' : ''}{item.net.toLocaleString()} ₽
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'sales' && (
          <div>
            <h2 style={{ color: C.text, marginBottom: 20 }}>Продажи по дням</h2>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={data.daily}>
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="fuel" stroke={C.primary} name="Топливо" />
              </LineChart>
            </ResponsiveContainer>
            <div style={{ marginTop: 20, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 16 }}>
              {data.daily.map(day => (
                <div key={day.date} style={{
                  background: C.input,
                  padding: 12,
                  borderRadius: 8,
                  textAlign: 'center'
                }}>
                  <div style={{ fontSize: 14, color: C.text2 }}>{day.date}</div>
                  <div style={{ fontSize: 18, fontWeight: 'bold', color: C.primary }}>{day.fuel.toLocaleString()} ₽</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}