import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import Sidebar from './Sidebar'
import BottomNav from './BottomNav'

export default function Layout({ children }) {
  const { user, loading } = useAuth()
  const navigate = useNavigate()
  const [isMobile, setIsMobile] = useState(window.innerWidth < 768)

  useEffect(() => {
    const handler = () => setIsMobile(window.innerWidth < 768)
    window.addEventListener('resize', handler)
    return () => window.removeEventListener('resize', handler)
  }, [])

  useEffect(() => {
    if (!loading && !user) navigate('/login')
  }, [user, loading, navigate])

  if (loading || !user) return null

  return (
    <div style={{ display: 'flex', minHeight: '100vh', background: '#1e2033' }}>
      {!isMobile && <Sidebar />}
      <div style={{
        flex: 1,
        marginLeft: isMobile ? 0 : '220px',
        paddingBottom: isMobile ? '70px' : 0,
        minHeight: '100vh',
        background: '#1e2033',
      }}>
        {children}
      </div>
      {isMobile && <BottomNav />}
    </div>
  )
}