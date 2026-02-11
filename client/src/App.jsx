import { useState, useEffect, createContext, useContext } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom'
import axios from 'axios'
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts'

const API = axios.create({ baseURL: '/api' })
const AuthContext = createContext()

const useAuth = () => useContext(AuthContext)

function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    const savedUser = localStorage.getItem('user')
    if (token && savedUser) {
      API.defaults.headers.common['Authorization'] = `Bearer ${token}`
      setUser(JSON.parse(savedUser))
    }
    setLoading(false)
  }, [])

  const login = async (email, password) => {
    const { data } = await API.post('/login', { email, password })
    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data.user))
    API.defaults.headers.common['Authorization'] = `Bearer ${data.token}`
    setUser(data.user)
  }

  const register = async (email, password, name) => {
    const { data } = await API.post('/register', { email, password, name })
    localStorage.setItem('token', data.token)
    localStorage.setItem('user', JSON.stringify(data.user))
    API.defaults.headers.common['Authorization'] = `Bearer ${data.token}`
    setUser(data.user)
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    delete API.defaults.headers.common['Authorization']
    setUser(null)
  }

  if (loading) return <div className="flex items-center justify-center h-screen">Loading...</div>

  return <AuthContext.Provider value={{ user, login, register, logout }}>{children}</AuthContext.Provider>
}

function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [isRegister, setIsRegister] = useState(false)
  const [error, setError] = useState('')
  const { login, register } = useAuth()
  const navigate = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    try {
      if (isRegister) {
        await register(email, password, name)
      } else {
        await login(email, password)
      }
      navigate('/')
    } catch (err) {
      setError(err.response?.data?.error || 'Error')
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600">
      <div className="bg-white p-8 rounded-xl shadow-2xl w-96">
        <h1 className="text-2xl font-bold text-center mb-6">🏆 Award System</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && (
            <input type="text" placeholder="Name" value={name} onChange={e => setName(e.target.value)}
              className="w-full p-3 border rounded-lg" required />
          )}
          <input type="email" placeholder="Email" value={email} onChange={e => setEmail(e.target.value)}
            className="w-full p-3 border rounded-lg" required />
          <input type="password" placeholder="Password" value={password} onChange={e => setPassword(e.target.value)}
            className="w-full p-3 border rounded-lg" required />
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <button type="submit" className="w-full bg-blue-600 text-white p-3 rounded-lg hover:bg-blue-700">
            {isRegister ? 'Register' : 'Login'}
          </button>
        </form>
        <p className="text-center mt-4 text-sm text-gray-600">
          {isRegister ? 'Have an account?' : "Don't have an account?"}{' '}
          <button onClick={() => setIsRegister(!isRegister)} className="text-blue-600 hover:underline">
            {isRegister ? 'Login' : 'Register'}
          </button>
        </p>
        <p className="text-center mt-2 text-xs text-gray-400">Admin: admin@smb.com / admin123</p>
      </div>
    </div>
  )
}

function Layout({ children }) {
  const { user, logout } = useAuth()
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3 flex justify-between items-center">
          <Link to="/" className="text-xl font-bold text-blue-600">🏆 Award System</Link>
          <div className="flex items-center gap-4">
            <Link to="/" className="text-gray-600 hover:text-blue-600">Dashboard</Link>
            <Link to="/nominate" className="text-gray-600 hover:text-blue-600">Nominate</Link>
            <Link to="/rankings" className="text-gray-600 hover:text-blue-600">Rankings</Link>
            {user?.role === 'admin' && <Link to="/admin" className="text-gray-600 hover:text-blue-600">Admin</Link>}
            <span className="text-sm text-gray-500">{user?.name}</span>
            <button onClick={logout} className="text-red-500 hover:text-red-700">Logout</button>
          </div>
        </div>
      </nav>
      <main className="max-w-7xl mx-auto px-4 py-6">{children}</main>
    </div>
  )
}

function Dashboard() {
  const [stats, setStats] = useState({ total: 0, byCategory: {} })
  const [recent, setRecent] = useState([])

  useEffect(() => {
    API.get('/nominations').then(({ data }) => {
      setRecent(data.slice(0, 5))
      const byCategory = {}
      data.forEach(n => { byCategory[n.category] = (byCategory[n.category] || 0) + 1 })
      setStats({ total: data.length, byCategory })
    })
  }, [])

  const chartData = Object.entries(stats.byCategory).map(([name, value]) => ({ name: name.split(' ')[0], value }))

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">Dashboard</h1>
      <div className="grid grid-cols-4 gap-4">
        {['Emerging Star', 'Individual Excellence', 'Leadership Excellence', 'Team Excellence'].map(cat => (
          <div key={cat} className="bg-white p-4 rounded-lg shadow">
            <p className="text-sm text-gray-500">{cat}</p>
            <p className="text-2xl font-bold">{stats.byCategory[cat] || 0}</p>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="font-semibold mb-4">Nominations by Category</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData}>
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="#3b82f6" />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="font-semibold mb-4">Recent Nominations</h2>
          <div className="space-y-2">
            {recent.map(n => (
              <div key={n.id} className="flex justify-between items-center p-2 bg-gray-50 rounded">
                <span>{n.candidate_name}</span>
                <span className="text-sm text-gray-500">{n.category}</span>
                <span className="font-semibold text-blue-600">{n.total_score.toFixed(1)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function Nominate() {
  const [form, setForm] = useState({ candidate_name: '', job_title: '', job_level: '', achievements: '', category: 'Individual Excellence', quarter: 'Q1 2025' })
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const { data } = await API.post('/nominations', form)
      setResult(data)
      setForm({ ...form, candidate_name: '', job_title: '', job_level: '', achievements: '' })
    } catch (err) {
      alert(err.response?.data?.error || 'Error')
    }
    setLoading(false)
  }

  const radarData = result ? [
    { dim: 'Performance', score: result.performance },
    { dim: 'Innovation', score: result.innovation },
    { dim: 'Collaboration', score: result.collaboration },
    { dim: 'Culture', score: result.culture },
    { dim: 'Growth', score: result.growth },
  ] : []

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">Submit Nomination</h1>
      <div className="grid grid-cols-2 gap-6">
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Candidate Name</label>
            <input type="text" value={form.candidate_name} onChange={e => setForm({...form, candidate_name: e.target.value})}
              className="w-full p-2 border rounded" required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Job Title</label>
            <input type="text" value={form.job_title} onChange={e => setForm({...form, job_title: e.target.value})}
              className="w-full p-2 border rounded" required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Job Level</label>
            <input type="text" value={form.job_level} onChange={e => setForm({...form, job_level: e.target.value})}
              className="w-full p-2 border rounded" placeholder="e.g., Senior Engineer, Manager" required />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Category</label>
            <select value={form.category} onChange={e => setForm({...form, category: e.target.value})}
              className="w-full p-2 border rounded">
              <option>Emerging Star</option>
              <option>Individual Excellence</option>
              <option>Leadership Excellence</option>
              <option>Team Excellence</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Quarter</label>
            <select value={form.quarter} onChange={e => setForm({...form, quarter: e.target.value})}
              className="w-full p-2 border rounded">
              <option>Q1 2025</option>
              <option>Q2 2025</option>
              <option>Q3 2025</option>
              <option>Q4 2025</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Achievements</label>
            <textarea value={form.achievements} onChange={e => setForm({...form, achievements: e.target.value})}
              className="w-full p-2 border rounded h-32" placeholder="Describe key achievements, impact, and contributions..." required />
          </div>
          <button type="submit" disabled={loading}
            className="w-full bg-blue-600 text-white p-3 rounded hover:bg-blue-700 disabled:opacity-50">
            {loading ? 'Analyzing...' : 'Submit & Analyze'}
          </button>
        </form>

        {result && (
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="font-semibold mb-4">AI Analysis Result</h2>
            <div className="text-center mb-4">
              <span className="text-4xl font-bold text-blue-600">{result.total.toFixed(1)}</span>
              <span className="text-gray-500"> / 100</span>
            </div>
            <ResponsiveContainer width="100%" height={250}>
              <RadarChart data={radarData}>
                <PolarGrid />
                <PolarAngleAxis dataKey="dim" />
                <PolarRadiusAxis domain={[0, 100]} />
                <Radar dataKey="score" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.5} />
              </RadarChart>
            </ResponsiveContainer>
            <p className="mt-4 text-sm text-gray-600 bg-gray-50 p-3 rounded">{result.analysis}</p>
          </div>
        )}
      </div>
    </div>
  )
}

function Rankings() {
  const [nominations, setNominations] = useState([])
  const [category, setCategory] = useState('')
  const [quarter, setQuarter] = useState('')

  useEffect(() => {
    const params = new URLSearchParams()
    if (category) params.append('category', category)
    if (quarter) params.append('quarter', quarter)
    API.get(`/rankings?${params}`).then(({ data }) => setNominations(data))
  }, [category, quarter])

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Rankings</h1>
      <div className="flex gap-4 mb-6">
        <select value={category} onChange={e => setCategory(e.target.value)} className="p-2 border rounded">
          <option value="">All Categories</option>
          <option>Emerging Star</option>
          <option>Individual Excellence</option>
          <option>Leadership Excellence</option>
          <option>Team Excellence</option>
        </select>
        <select value={quarter} onChange={e => setQuarter(e.target.value)} className="p-2 border rounded">
          <option value="">All Quarters</option>
          <option>Q1 2025</option>
          <option>Q2 2025</option>
          <option>Q3 2025</option>
          <option>Q4 2025</option>
        </select>
      </div>
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr>
              <th className="px-4 py-3 text-left">Rank</th>
              <th className="px-4 py-3 text-left">Candidate</th>
              <th className="px-4 py-3 text-left">Category</th>
              <th className="px-4 py-3 text-left">Job Title</th>
              <th className="px-4 py-3 text-center">Score</th>
              <th className="px-4 py-3 text-center">Status</th>
            </tr>
          </thead>
          <tbody>
            {nominations.map((n, i) => (
              <tr key={n.id} className={`border-t ${n.is_winner ? 'bg-yellow-50' : ''}`}>
                <td className="px-4 py-3">
                  {i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}
                </td>
                <td className="px-4 py-3 font-medium">{n.candidate_name}</td>
                <td className="px-4 py-3 text-sm text-gray-500">{n.category}</td>
                <td className="px-4 py-3 text-sm">{n.job_title}</td>
                <td className="px-4 py-3 text-center">
                  <span className="font-bold text-blue-600">{n.total_score.toFixed(1)}</span>
                </td>
                <td className="px-4 py-3 text-center">
                  {n.is_winner && <span className="bg-yellow-400 text-yellow-900 px-2 py-1 rounded text-xs">🏆 Winner</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Admin() {
  const [nominations, setNominations] = useState([])
  const [category, setCategory] = useState('')
  const [quarter, setQuarter] = useState('Q1 2025')

  useEffect(() => {
    const params = new URLSearchParams()
    if (category) params.append('category', category)
    if (quarter) params.append('quarter', quarter)
    API.get(`/nominations?${params}`).then(({ data }) => setNominations(data))
  }, [category, quarter])

  const confirmWinner = async (id) => {
    if (!confirm('Confirm this candidate as winner?')) return
    await API.post(`/nominations/${id}/winner`)
    setNominations(nominations.map(n => n.id === id ? {...n, is_winner: 1} : n))
  }

  const generateSummary = async () => {
    const { data } = await API.post('/generate-summary', { quarter, category: category || 'All' })
    alert(`Summary generated!\n\nWinners: ${data.winners.length}\nReady to send to SMB HR Comms`)
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">Admin Panel</h1>
      <div className="flex gap-4 mb-6">
        <select value={category} onChange={e => setCategory(e.target.value)} className="p-2 border rounded">
          <option value="">All Categories</option>
          <option>Emerging Star</option>
          <option>Individual Excellence</option>
          <option>Leadership Excellence</option>
          <option>Team Excellence</option>
        </select>
        <select value={quarter} onChange={e => setQuarter(e.target.value)} className="p-2 border rounded">
          <option>Q1 2025</option>
          <option>Q2 2025</option>
          <option>Q3 2025</option>
          <option>Q4 2025</option>
        </select>
        <button onClick={generateSummary} className="ml-auto bg-green-600 text-white px-4 py-2 rounded hover:bg-green-700">
          📧 Generate Summary Email
        </button>
      </div>
      <div className="bg-white rounded-lg shadow">
        {nominations.map(n => (
          <div key={n.id} className={`p-4 border-b ${n.is_winner ? 'bg-yellow-50' : ''}`}>
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold">{n.candidate_name} {n.is_winner && '🏆'}</h3>
                <p className="text-sm text-gray-500">{n.job_title} · {n.job_level}</p>
                <p className="text-sm text-gray-500">{n.category} · {n.quarter}</p>
              </div>
              <div className="text-right">
                <p className="text-2xl font-bold text-blue-600">{n.total_score.toFixed(1)}</p>
                {!n.is_winner && (
                  <button onClick={() => confirmWinner(n.id)}
                    className="mt-2 bg-yellow-500 text-white px-3 py-1 rounded text-sm hover:bg-yellow-600">
                    Confirm Winner
                  </button>
                )}
              </div>
            </div>
            <p className="mt-2 text-sm">{n.achievements}</p>
            <p className="mt-2 text-xs text-gray-500 bg-gray-50 p-2 rounded">{n.ai_analysis}</p>
            <div className="mt-2 flex gap-4 text-xs text-gray-400">
              <span>Performance: {n.score_performance.toFixed(1)}</span>
              <span>Innovation: {n.score_innovation.toFixed(1)}</span>
              <span>Collaboration: {n.score_collaboration.toFixed(1)}</span>
              <span>Culture: {n.score_culture.toFixed(1)}</span>
              <span>Growth: {n.score_growth.toFixed(1)}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

function ProtectedRoute({ children }) {
  const { user } = useAuth()
  return user ? <Layout>{children}</Layout> : <Navigate to="/login" />
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/nominate" element={<ProtectedRoute><Nominate /></ProtectedRoute>} />
          <Route path="/rankings" element={<ProtectedRoute><Rankings /></ProtectedRoute>} />
          <Route path="/admin" element={<ProtectedRoute><Admin /></ProtectedRoute>} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
