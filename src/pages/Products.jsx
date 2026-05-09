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

export default function Products() {
  const { user } = useAuth()
  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [showAdd, setShowAdd] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({
    name: '', category: '', price: '', stock: '', barcode: ''
  })

  useEffect(() => { loadProducts() }, [])

  async function loadProducts() {
    setLoading(true)
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .order('name')
    if (error) console.error(error)
    else setProducts(data || [])
    setLoading(false)
  }

  async function saveProduct() {
    if (!form.name || !form.price) return alert('Заполните название и цену')

    const product = {
      name: form.name,
      category: form.category || 'Общее',
      price: parseFloat(form.price),
      stock: parseInt(form.stock) || 0,
      barcode: form.barcode || null,
      updated_at: new Date().toISOString()
    }

    let result
    if (editing) {
      result = await supabase
        .from('products')
        .update(product)
        .eq('id', editing.id)
    } else {
      result = await supabase
        .from('products')
        .insert(product)
    }

    if (result.error) {
      console.error(result.error)
      alert('Ошибка сохранения')
    } else {
      loadProducts()
      setShowAdd(false)
      setEditing(null)
      setForm({ name: '', category: '', price: '', stock: '', barcode: '' })
    }
  }

  async function deleteProduct(id) {
    if (!confirm('Удалить товар?')) return
    const { error } = await supabase
      .from('products')
      .delete()
      .eq('id', id)
    if (error) console.error(error)
    else loadProducts()
  }

  function editProduct(p) {
    setEditing(p)
    setForm({
      name: p.name,
      category: p.category,
      price: p.price,
      stock: p.stock,
      barcode: p.barcode
    })
    setShowAdd(true)
  }

  if (loading) return <div style={{ padding: 20 }}>Загрузка...</div>

  return (
    <div style={{ padding: 20, background: C.bg, minHeight: '100vh' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <h1 style={{ color: C.text, margin: 0 }}>Товары</h1>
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
          + Добавить товар
        </button>
      </div>

      {showAdd && (
        <div style={{
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <div style={{
            background: C.card, padding: 20, borderRadius: 12, width: 400, maxWidth: '90vw'
          }}>
            <h3>{editing ? 'Редактировать товар' : 'Новый товар'}</h3>
            <input
              placeholder="Название"
              value={form.name}
              onChange={e => setForm({...form, name: e.target.value})}
              style={{ width: '100%', padding: 10, marginBottom: 10, border: `1px solid ${C.border}`, borderRadius: 4 }}
            />
            <input
              placeholder="Категория"
              value={form.category}
              onChange={e => setForm({...form, category: e.target.value})}
              style={{ width: '100%', padding: 10, marginBottom: 10, border: `1px solid ${C.border}`, borderRadius: 4 }}
            />
            <input
              type="number"
              placeholder="Цена"
              value={form.price}
              onChange={e => setForm({...form, price: e.target.value})}
              style={{ width: '100%', padding: 10, marginBottom: 10, border: `1px solid ${C.border}`, borderRadius: 4 }}
            />
            <input
              type="number"
              placeholder="Остаток"
              value={form.stock}
              onChange={e => setForm({...form, stock: e.target.value})}
              style={{ width: '100%', padding: 10, marginBottom: 10, border: `1px solid ${C.border}`, borderRadius: 4 }}
            />
            <input
              placeholder="Штрих-код"
              value={form.barcode}
              onChange={e => setForm({...form, barcode: e.target.value})}
              style={{ width: '100%', padding: 10, marginBottom: 20, border: `1px solid ${C.border}`, borderRadius: 4 }}
            />
            <div style={{ display: 'flex', gap: 10 }}>
              <button onClick={saveProduct} style={{ flex: 1, background: C.green, color: 'white', border: 'none', padding: 10, borderRadius: 4, cursor: 'pointer' }}>
                Сохранить
              </button>
              <button onClick={() => { setShowAdd(false); setEditing(null); setForm({ name: '', category: '', price: '', stock: '', barcode: '' }) }} style={{ flex: 1, background: C.muted, color: 'white', border: 'none', padding: 10, borderRadius: 4, cursor: 'pointer' }}>
                Отмена
              </button>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 20 }}>
        {products.map(p => (
          <div key={p.id} style={{
            background: C.card,
            border: `1px solid ${C.border}`,
            borderRadius: 8,
            padding: 16,
            position: 'relative'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
              <div>
                <h3 style={{ margin: 0, color: C.text }}>{p.name}</h3>
                <p style={{ margin: '4px 0', color: C.text2, fontSize: 14 }}>{p.category}</p>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => editProduct(p)} style={{ background: C.primary, color: 'white', border: 'none', padding: '4px 8px', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>
                  ✏
                </button>
                <button onClick={() => deleteProduct(p.id)} style={{ background: C.red, color: 'white', border: 'none', padding: '4px 8px', borderRadius: 4, cursor: 'pointer', fontSize: 12 }}>
                  🗑
                </button>
              </div>
            </div>
            <div style={{ marginTop: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14 }}>
                <span style={{ color: C.text2 }}>Цена:</span>
                <span style={{ color: C.text, fontWeight: 'bold' }}>{p.price} ₽</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginTop: 4 }}>
                <span style={{ color: C.text2 }}>Остаток:</span>
                <span style={{ color: p.stock < 10 ? C.red : C.green, fontWeight: 'bold' }}>{p.stock}</span>
              </div>
              {p.barcode && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 14, marginTop: 4 }}>
                  <span style={{ color: C.text2 }}>Штрих-код:</span>
                  <span style={{ color: C.text }}>{p.barcode}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {products.length === 0 && (
        <div style={{ textAlign: 'center', padding: 40, color: C.muted }}>
          Нет товаров. Добавьте первый товар.
        </div>
      )}
    </div>
  )
}