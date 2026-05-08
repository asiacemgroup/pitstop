import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts'
import { useAuth } from '../context/AuthContext'

export default function Dashboard() {
  const { user } = useAuth()
  const [data, setData] = useState({
    totalRev: 0, totalNet: 0, totalVol: 0, cashBalance: 715097,
    revByFuel: { 'АИ-92': 0, 'АИ-95': 0, 'ДТ': 0 },
    dailyData: [], lastShifts: []
  })
  const [loading, setLoading] = useState(true)
  const [activeMonth, setActiveMonth] = useState(0)

  useEffect(() => { loadData() }, [activeMonth])

  async function loadData() {
    setLoading(true)
    try {
      // Фильтр по месяцу
      let fromDate = '2026-03-01'
      let toDate = '2026-05-31'
      if (activeMonth === 3) { fromDate = '2026-03-01'; toDate = '2026-03-31' }
      if (activeMonth === 4) { fromDate = '2026-04-01'; toDate = '2026-04-30' }
      if (activeMonth === 5) { fromDate = '2026-05-01'; toDate = '2026-05-31' }

      // Загружаем продажи
      const { data: sales } = await supabase
        .from('azs_selling')
        .select('TransactionDatetime,FuelName,ShopCost,Volume,ShiftKey')
        .gte('TransactionDatetime', fromDate)
        .lte('TransactionDatetime', toDate)

      if (!sales) return

      let totalRev = 0, totalVol = 0
      const revByFuel = { 'АИ-92': 0, 'АИ-95': 0, 'ДТ': 0 }
      const dailyMap = {}

      sales.forEach(s => {
        const rev = parseFloat(s.ShopCost || 0)
        const vol = parseFloat(s.Volume || 0)
        const fuel = fixFuel(s.FuelName)
        const date = s.TransactionDatetime?.slice(5, 10)

        totalRev += rev
        totalVol += vol
        if (revByFuel[fuel] !== undefined) revByFuel[fuel] += rev
        if (date) {
          if (!dailyMap[date]) dailyMap[date] = { date, total: 0, 'АИ-92': 0, 'АИ-95': 0, 'ДТ': 0 }
          dailyMap[date].total += rev
          if (revByFuel[fuel] !== undefined) dailyMap[date][fuel] = (dailyMap[date][fuel] || 0) + rev
        }
      })

      // Последние смены
      const { data: shifts } = await supabase
        .from('azs_shift')
        .select('ShiftKey,DatetimeShiftBegin,DatetimeShiftEnd,OperatorName')
        .order('ShiftKey', { ascending: false })
        .limit(7)

      const dailyData = Object.values(dailyMap)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-30)

      setData({
        totalRev,
        totalNet: totalRev * 0.16,
        totalVol,
        cashBalance: 715097,
        revByFuel,
        dailyData,
        lastShifts: shifts || []
      })
    } catch (e) {
      console.error(e)
    }
    setLoading(false)
  }

  function fixFuel(name) {
    if (!name) return name
    const s = String(name).trim()
    if (/^9[,.]?2[0-9]*[eE][+]?[0-9]+$/.test(s) || s === '92E5') return 'АИ-95'
    return s
  }

  function fk(n) {
    const a = Math.abs(n), s = n < 0 ? '-' : ''
    if (a >= 1000000) return s + (a / 1000000).toFixed(2) + 'М'
    if (a >= 1000) return s + (a / 1000).toFixed(0) + 'к'
    return s + Math.round(a)
  }

  const totF = Object.values(data.revByFuel).reduce((a, v) => a + v, 0)

  const kpis = [
    { label: 'Чистая прибыль', value: fk(data.totalNet), unit: 'сом', bg: '#1a0308', border: '#350510', color: '#ff1a35', sub: '+18.8% апрель' },
    { label: 'Выручка', value: fk(data.totalRev), unit: 'сом', bg: '#0f1020', border: '#182040', color: '#4488ff', sub: '3 месяца' },
    { label: 'Баланс счёта', value: fk(data.cashBalance), unit: 'сом', bg: '#0d1e20', border: '#0f2e32', color: '#00aacc', sub: 'текущий' },
    { label: 'Объём продаж', value: fk(data.totalVol), unit: 'литров', bg: '#1a1508', border: '#352a05', color: '#ffcc00', sub: '3 месяца' },
  ]

  const fuelColors = { 'АИ-92': '#e8001e', 'АИ-95': '#00cc66', 'ДТ': '#ffaa00' }

  return (
    <div style={{ padding: '0', background: '#0c0c0f', minHeight: '100vh' }}>

      {/* Navbar */}
      <div style={{
        background: '#111113',
        borderBottom: '1px solid #1e1e22',
        padding: '10px 20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        position: 'sticky',
        top: 0,
        zIndex: 50,
      }}>
        <div style={{ fontSize: '12px', color: '#555558', letterSpacing: '0.5px' }}>
          Добро пожаловать, <span style={{ color: '#f0f0f0' }}>{user?.name}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ fontSize: '11px', color: '#444448' }}>
            {new Date().toLocaleDateString('ru', { day: 'numeric', month: 'long', year: 'numeric' })}
          </div>
          <div style={{
            width: '30px', height: '30px',
            background: '#e8001e',
            borderRadius: '50%',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: '11px', fontWeight: 700, color: '#fff'
          }}>
            {user?.name?.slice(0, 1)}
          </div>
        </div>
      </div>

      <div style={{ padding: '14px 20px' }}>

        {/* Фильтр месяцев */}
        <div style={{
          background: '#111113',
          border: '1px solid #1e1e22',
          borderRadius: '8px',
          padding: '10px 14px',
          marginBottom: '14px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          flexWrap: 'wrap',
        }}>
          <span style={{ fontSize: '9px', color: '#444448', letterSpacing: '1px', textTransform: 'uppercase' }}>Период:</span>
          {[
            { val: 0, label: 'Все' },
            { val: 3, label: 'Март' },
            { val: 4, label: 'Апрель' },
            { val: 5, label: 'Май' },
          ].map(m => (
            <button key={m.val} onClick={() => setActiveMonth(m.val)} style={{
              background: activeMonth === m.val ? '#e8001e' : '#0c0c0f',
              border: `1px solid ${activeMonth === m.val ? '#e8001e' : '#222226'}`,
              borderRadius: '4px',
              padding: '4px 12px',
              color: activeMonth === m.val ? '#fff' : '#666670',
              fontSize: '10px',
              fontWeight: activeMonth === m.val ? 700 : 400,
              cursor: 'pointer',
              letterSpacing: '0.5px',
            }}>
              {m.label}
            </button>
          ))}
          {loading && <span style={{ fontSize: '10px', color: '#444448', marginLeft: 'auto' }}>Загрузка...</span>}
        </div>

        {/* KPI карточки */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '10px',
          marginBottom: '14px',
        }}>
          {kpis.map((k, i) => (
            <div key={i} style={{
              background: k.bg,
              border: `1px solid ${k.border}`,
              borderRadius: '8px',
              padding: '14px',
              position: 'relative',
              overflow: 'hidden',
            }}>
              <div style={{ fontSize: '8px', color: k.color, letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '6px', opacity: 0.8 }}>
                {k.label}
              </div>
              <div style={{ fontSize: '22px', fontWeight: 800, fontStyle: 'italic', color: k.color, lineHeight: 1, letterSpacing: '-0.5px' }}>
                {k.value}
              </div>
              <div style={{ fontSize: '9px', color: '#3a3a3e', marginTop: '3px' }}>{k.unit}</div>
              <div style={{ fontSize: '9px', color: '#555558', marginTop: '6px' }}>{k.sub}</div>
              <div style={{
                height: '2px',
                background: '#1c1c20',
                borderRadius: '1px',
                marginTop: '8px',
                overflow: 'hidden',
              }}>
                <div style={{ height: '100%', width: '65%', background: k.color, borderRadius: '1px' }} />
              </div>
            </div>
          ))}
        </div>

        {/* График + топливо */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '1fr 280px',
          gap: '10px',
          marginBottom: '14px',
        }}>
          {/* График */}
          <div style={{
            background: '#111113',
            border: '1px solid #1e1e22',
            borderRadius: '8px',
            padding: '14px',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px' }}>
              <div>
                <div style={{ fontSize: '9px', color: '#444448', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '2px' }}>
                  Ежедневная выручка
                </div>
                <div style={{ fontSize: '20px', fontWeight: 800, fontStyle: 'italic', color: '#4488ff' }}>
                  {fk(data.totalRev)} <span style={{ fontSize: '11px', color: '#444448', fontStyle: 'normal', fontWeight: 400 }}>сом</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                {Object.entries(fuelColors).map(([f, c]) => (
                  <div key={f} style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <div style={{ width: '8px', height: '3px', background: c, borderRadius: '1px' }} />
                    <span style={{ fontSize: '9px', color: '#555558' }}>{f}</span>
                  </div>
                ))}
              </div>
            </div>
            <ResponsiveContainer width="100%" height={130}>
              <BarChart data={data.dailyData} barSize={6}>
                <XAxis dataKey="date" tick={{ fontSize: 8, fill: '#333336' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 8, fill: '#333336' }} axisLine={false} tickLine={false} tickFormatter={v => fk(v)} />
                <Tooltip
                  contentStyle={{ background: '#111113', border: '1px solid #222226', borderRadius: '6px', fontSize: '11px' }}
                  formatter={(val, name) => [fk(val) + ' сом', name]}
                />
                <Bar dataKey="АИ-92" stackId="a" fill="#e8001e" radius={[0,0,0,0]} />
                <Bar dataKey="АИ-95" stackId="a" fill="#00cc66" radius={[0,0,0,0]} />
                <Bar dataKey="ДТ" stackId="a" fill="#ffaa00" radius={[2,2,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Топливо */}
          <div style={{
            background: '#111113',
            border: '1px solid #1e1e22',
            borderRadius: '8px',
            padding: '14px',
          }}>
            <div style={{ fontSize: '9px', color: '#444448', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '12px' }}>
              Выручка по топливу
            </div>
            {Object.entries(data.revByFuel).map(([fuel, rev]) => {
              const p = totF > 0 ? Math.round(rev / totF * 100) : 0
              const c = fuelColors[fuel]
              return (
                <div key={fuel} style={{ marginBottom: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <div style={{ width: '8px', height: '8px', borderRadius: '50%', background: c }} />
                      <span style={{ fontSize: '11px', color: '#888890' }}>{fuel}</span>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <span style={{ fontSize: '11px', fontWeight: 700, color: c }}>{fk(rev)}</span>
                      <span style={{ fontSize: '9px', color: '#444448', marginLeft: '4px' }}>{p}%</span>
                    </div>
                  </div>
                  <div style={{ height: '3px', background: '#1e1e22', borderRadius: '2px', overflow: 'hidden' }}>
                    <div style={{ height: '100%', width: p + '%', background: c, borderRadius: '2px' }} />
                  </div>
                </div>
              )
            })}

            {/* Cashflow */}
            <div style={{ marginTop: '16px', borderTop: '1px solid #1e1e22', paddingTop: '12px' }}>
              <div style={{ fontSize: '9px', color: '#444448', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '8px' }}>
                Cashflow
              </div>
              {[
                { l: 'Март', v: -241593, c: '#e8001e' },
                { l: 'Апрель', v: 794759, c: '#00cc66' },
                { l: 'Май', v: 161931, c: '#00cc66' },
              ].map(cf => (
                <div key={cf.l} style={{ display: 'flex', justifyContent: 'space-between', padding: '3px 0', fontSize: '10px' }}>
                  <span style={{ color: '#555558' }}>{cf.l}</span>
                  <span style={{ color: cf.c, fontWeight: 700 }}>{fk(cf.v)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Последние смены */}
        <div style={{
          background: '#111113',
          border: '1px solid #1e1e22',
          borderRadius: '8px',
          padding: '14px',
        }}>
          <div style={{ fontSize: '9px', color: '#444448', letterSpacing: '1px', textTransform: 'uppercase', marginBottom: '10px' }}>
            Последние смены
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '11px' }}>
              <thead>
                <tr>
                  {['№ Смены', 'Начало', 'Конец', 'Оператор', 'Статус'].map(h => (
                    <th key={h} style={{ textAlign: 'left', padding: '6px 8px', color: '#333336', fontSize: '9px', letterSpacing: '0.8px', textTransform: 'uppercase', borderBottom: '1px solid #1e1e22' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.lastShifts.map((s, i) => (
                  <tr key={i} style={{ borderBottom: '1px solid #161618' }}>
                    <td style={{ padding: '7px 8px', color: '#4488ff', fontWeight: 600 }}>#{s.ShiftKey}</td>
                    <td style={{ padding: '7px 8px', color: '#888890' }}>
                      {s.DatetimeShiftBegin?.slice(0, 16).replace('T', ' ')}
                    </td>
                    <td style={{ padding: '7px 8px', color: '#888890' }}>
                      {s.DatetimeShiftEnd ? s.DatetimeShiftEnd.slice(0, 16).replace('T', ' ') : '—'}
                    </td>
                    <td style={{ padding: '7px 8px', color: '#c0c8e0' }}>{s.OperatorName || '—'}</td>
                    <td style={{ padding: '7px 8px' }}>
                      <span style={{
                        background: s.DatetimeShiftEnd ? '#0d1a0d' : '#1a0308',
                        color: s.DatetimeShiftEnd ? '#00cc66' : '#e8001e',
                        padding: '2px 8px',
                        borderRadius: '10px',
                        fontSize: '9px',
                        fontWeight: 600,
                      }}>
                        {s.DatetimeShiftEnd ? 'Закрыта' : 'Открыта'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  )
}