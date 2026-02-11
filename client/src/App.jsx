import { useState, useEffect, createContext, useContext } from 'react'
import { BrowserRouter, Routes, Route, Navigate, Link, useNavigate } from 'react-router-dom'
import { RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Radar, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip } from 'recharts'

const AuthContext = createContext()
const useAuth = () => useContext(AuthContext)

// 本地存储工具
const storage = {
  get: (key, def = null) => { try { return JSON.parse(localStorage.getItem(key)) || def } catch { return def } },
  set: (key, val) => localStorage.setItem(key, JSON.stringify(val))
}

// 初始化默认数据
const initData = () => {
  if (!storage.get('users')) {
    storage.set('users', [{ id: 1, email: 'admin@smb.com', password: 'admin123', name: 'Admin', role: 'admin' }])
  }
  if (!storage.get('nominations')) {
    storage.set('nominations', [
      { id: 1, candidate_name: '张三', job_title: 'Senior Engineer', job_level: 'P6', category: 'Individual Excellence', quarter: 'Q1 2025', achievements: '完成核心系统重构，性能提升50%', total_score: 85.5, score_performance: 90, score_innovation: 85, score_collaboration: 80, score_culture: 85, score_growth: 87, ai_analysis: '该候选人展现出色的技术能力和创新精神', is_winner: 0, nominator_id: 1 },
      { id: 2, candidate_name: '李四', job_title: 'Product Manager', job_level: 'P5', category: 'Emerging Star', quarter: 'Q1 2025', achievements: '主导新产品上线，用户增长200%', total_score: 82.3, score_performance: 85, score_innovation: 80, score_collaboration: 85, score_culture: 80, score_growth: 82, ai_analysis: '展现出优秀的产品思维和执行力', is_winner: 0, nominator_id: 1 },
      { id: 3, candidate_name: '王五', job_title: 'Team Lead', job_level: 'M1', category: 'Leadership Excellence', quarter: 'Q1 2025', achievements: '带领团队完成年度目标，团队满意度95%', total_score: 88.2, score_performance: 88, score_innovation: 85, score_collaboration: 92, score_culture: 90, score_growth: 86, ai_analysis: '出色的领导力和团队建设能力', is_winner: 1, nominator_id: 1 }
    ])
  }
}

// AI 评分模拟
const analyzeAchievements = (achievements, category) => {
  const len = achievements.length
  const base = Math.min(70 + len / 10, 95)
  const rand = () => base + (Math.random() - 0.5) * 15
  const scores = { performance: rand(), innovation: rand(), collaboration: rand(), culture: rand(), growth: rand() }
  const total = (scores.performance + scores.innovation + scores.collaboration + scores.culture + scores.growth) / 5
  const analyses = [
    '该候选人展现出色的专业能力和团队协作精神，在项目中发挥了关键作用。',
    '候选人具备优秀的创新思维，能够主动发现问题并提出解决方案。',
    '表现出强烈的责任心和执行力，对团队文化有积极贡献。',
    '在技术和业务方面都有显著成长，是团队的重要成员。'
  ]
  return { ...scores, total, analysis: analyses[Math.floor(Math.random() * analyses.length)] }
}

function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    initData()
    const savedUser = storage.get('currentUser')
    if (savedUser) setUser(savedUser)
    setLoading(false)
  }, [])

  const login = (email, password) => {
    const users = storage.get('users', [])
    const found = users.find(u => u.email === email && u.password === password)
    if (!found) throw new Error('邮箱或密码错误')
    storage.set('currentUser', found)
    setUser(found)
  }

  const register = (email, password, name) => {
    const users = storage.get('users', [])
    if (users.find(u => u.email === email)) throw new Error('邮箱已存在')
    const newUser = { id: Date.now(), email, password, name, role: 'user' }
    storage.set('users', [...users, newUser])
    storage.set('currentUser', newUser)
    setUser(newUser)
  }

  const logout = () => {
    localStorage.removeItem('currentUser')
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

  const handleSubmit = (e) => {
    e.preventDefault()
    setError('')
    try {
      if (isRegister) register(email, password, name)
      else login(email, password)
      navigate('/')
    } catch (err) { setError(err.message) }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-500 to-purple-600">
      <div className="bg-white p-8 rounded-xl shadow-2xl w-96">
        <h1 className="text-2xl font-bold text-center mb-6">🏆 Award System</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          {isRegister && <input type="text" placeholder="姓名" value={name} onChange={e => setName(e.target.value)} className="w-full p-3 border rounded-lg" required />}
          <input type="email" placeholder="邮箱" value={email} onChange={e => setEmail(e.target.value)} className="w-full p-3 border rounded-lg" required />
          <input type="password" placeholder="密码" value={password} onChange={e => setPassword(e.target.value)} className="w-full p-3 border rounded-lg" required />
          {error && <p className="text-red-500 text-sm">{error}</p>}
          <button type="submit" className="w-full bg-blue-600 text-white p-3 rounded-lg hover:bg-blue-700">{isRegister ? '注册' : '登录'}</button>
        </form>
        <p className="text-center mt-4 text-sm text-gray-600">
          {isRegister ? '已有账号？' : '没有账号？'}
          <button onClick={() => setIsRegister(!isRegister)} className="text-blue-600 hover:underline ml-1">{isRegister ? '登录' : '注册'}</button>
        </p>
        <p className="text-center mt-2 text-xs text-gray-400">管理员: admin@smb.com / admin123</p>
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
            <Link to="/" className="text-gray-600 hover:text-blue-600">首页</Link>
            <Link to="/nominate" className="text-gray-600 hover:text-blue-600">提名</Link>
            <Link to="/rankings" className="text-gray-600 hover:text-blue-600">排行榜</Link>
            {user?.role === 'admin' && <Link to="/admin" className="text-gray-600 hover:text-blue-600">管理</Link>}
            <span className="text-sm text-gray-500">{user?.name}</span>
            <button onClick={logout} className="text-red-500 hover:text-red-700">退出</button>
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
    const nominations = storage.get('nominations', [])
    setRecent(nominations.slice(0, 5))
    const byCategory = {}
    nominations.forEach(n => { byCategory[n.category] = (byCategory[n.category] || 0) + 1 })
    setStats({ total: nominations.length, byCategory })
  }, [])

  const chartData = Object.entries(stats.byCategory).map(([name, value]) => ({ name: name.split(' ')[0], value }))

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">数据概览</h1>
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
          <h2 className="font-semibold mb-4">各类别提名数</h2>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={chartData}><XAxis dataKey="name" /><YAxis /><Tooltip /><Bar dataKey="value" fill="#3b82f6" /></BarChart>
          </ResponsiveContainer>
        </div>
        <div className="bg-white p-6 rounded-lg shadow">
          <h2 className="font-semibold mb-4">最近提名</h2>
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
  const { user } = useAuth()
  const [form, setForm] = useState({ candidate_name: '', job_title: '', job_level: '', achievements: '', category: 'Individual Excellence', quarter: 'Q1 2025' })
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)

  const handleSubmit = (e) => {
    e.preventDefault()
    setLoading(true)
    setTimeout(() => {
      const scores = analyzeAchievements(form.achievements, form.category)
      const nomination = {
        id: Date.now(), ...form,
        total_score: scores.total,
        score_performance: scores.performance,
        score_innovation: scores.innovation,
        score_collaboration: scores.collaboration,
        score_culture: scores.culture,
        score_growth: scores.growth,
        ai_analysis: scores.analysis,
        is_winner: 0,
        nominator_id: user.id
      }
      const nominations = storage.get('nominations', [])
      storage.set('nominations', [...nominations, nomination])
      setResult({ ...scores, performance: scores.performance, innovation: scores.innovation, collaboration: scores.collaboration, culture: scores.culture, growth: scores.growth })
      setForm({ ...form, candidate_name: '', job_title: '', job_level: '', achievements: '' })
      setLoading(false)
    }, 1000)
  }

  const radarData = result ? [
    { dim: '绩效', score: result.performance },
    { dim: '创新', score: result.innovation },
    { dim: '协作', score: result.collaboration },
    { dim: '文化', score: result.culture },
    { dim: '成长', score: result.growth },
  ] : []

  return (
    <div className="max-w-4xl mx-auto">
      <h1 className="text-2xl font-bold mb-6">提交提名</h1>
      <div className="grid grid-cols-2 gap-6">
        <form onSubmit={handleSubmit} className="bg-white p-6 rounded-lg shadow space-y-4">
          <div><label className="block text-sm font-medium mb-1">候选人姓名</label><input type="text" value={form.candidate_name} onChange={e => setForm({...form, candidate_name: e.target.value})} className="w-full p-2 border rounded" required /></div>
          <div><label className="block text-sm font-medium mb-1">职位</label><input type="text" value={form.job_title} onChange={e => setForm({...form, job_title: e.target.value})} className="w-full p-2 border rounded" required /></div>
          <div><label className="block text-sm font-medium mb-1">职级</label><input type="text" value={form.job_level} onChange={e => setForm({...form, job_level: e.target.value})} className="w-full p-2 border rounded" placeholder="如: P5, M1" required /></div>
          <div><label className="block text-sm font-medium mb-1">奖项类别</label>
            <select value={form.category} onChange={e => setForm({...form, category: e.target.value})} className="w-full p-2 border rounded">
              <option>Emerging Star</option><option>Individual Excellence</option><option>Leadership Excellence</option><option>Team Excellence</option>
            </select>
          </div>
          <div><label className="block text-sm font-medium mb-1">季度</label>
            <select value={form.quarter} onChange={e => setForm({...form, quarter: e.target.value})} className="w-full p-2 border rounded">
              <option>Q1 2025</option><option>Q2 2025</option><option>Q3 2025</option><option>Q4 2025</option>
            </select>
          </div>
          <div><label className="block text-sm font-medium mb-1">主要成就</label><textarea value={form.achievements} onChange={e => setForm({...form, achievements: e.target.value})} className="w-full p-2 border rounded h-32" placeholder="描述候选人的关键成就、影响和贡献..." required /></div>
          <button type="submit" disabled={loading} className="w-full bg-blue-600 text-white p-3 rounded hover:bg-blue-700 disabled:opacity-50">{loading ? '分析中...' : '提交并分析'}</button>
        </form>
        {result && (
          <div className="bg-white p-6 rounded-lg shadow">
            <h2 className="font-semibold mb-4">AI 分析结果</h2>
            <div className="text-center mb-4"><span className="text-4xl font-bold text-blue-600">{result.total.toFixed(1)}</span><span className="text-gray-500"> / 100</span></div>
            <ResponsiveContainer width="100%" height={250}>
              <RadarChart data={radarData}><PolarGrid /><PolarAngleAxis dataKey="dim" /><PolarRadiusAxis domain={[0, 100]} /><Radar dataKey="score" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.5} /></RadarChart>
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
    let data = storage.get('nominations', [])
    if (category) data = data.filter(n => n.category === category)
    if (quarter) data = data.filter(n => n.quarter === quarter)
    setNominations(data.sort((a, b) => b.total_score - a.total_score))
  }, [category, quarter])

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">排行榜</h1>
      <div className="flex gap-4 mb-6">
        <select value={category} onChange={e => setCategory(e.target.value)} className="p-2 border rounded">
          <option value="">全部类别</option><option>Emerging Star</option><option>Individual Excellence</option><option>Leadership Excellence</option><option>Team Excellence</option>
        </select>
        <select value={quarter} onChange={e => setQuarter(e.target.value)} className="p-2 border rounded">
          <option value="">全部季度</option><option>Q1 2025</option><option>Q2 2025</option><option>Q3 2025</option><option>Q4 2025</option>
        </select>
      </div>
      <div className="bg-white rounded-lg shadow overflow-hidden">
        <table className="w-full">
          <thead className="bg-gray-50"><tr><th className="px-4 py-3 text-left">排名</th><th className="px-4 py-3 text-left">候选人</th><th className="px-4 py-3 text-left">类别</th><th className="px-4 py-3 text-left">职位</th><th className="px-4 py-3 text-center">得分</th><th className="px-4 py-3 text-center">状态</th></tr></thead>
          <tbody>
            {nominations.map((n, i) => (
              <tr key={n.id} className={`border-t ${n.is_winner ? 'bg-yellow-50' : ''}`}>
                <td className="px-4 py-3">{i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : i + 1}</td>
                <td className="px-4 py-3 font-medium">{n.candidate_name}</td>
                <td className="px-4 py-3 text-sm text-gray-500">{n.category}</td>
                <td className="px-4 py-3 text-sm">{n.job_title}</td>
                <td className="px-4 py-3 text-center"><span className="font-bold text-blue-600">{n.total_score.toFixed(1)}</span></td>
                <td className="px-4 py-3 text-center">{n.is_winner ? <span className="bg-yellow-400 text-yellow-900 px-2 py-1 rounded text-xs">🏆 获奖</span> : null}</td>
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
    let data = storage.get('nominations', [])
    if (category) data = data.filter(n => n.category === category)
    if (quarter) data = data.filter(n => n.quarter === quarter)
    setNominations(data.sort((a, b) => b.total_score - a.total_score))
  }, [category, quarter])

  const confirmWinner = (id) => {
    if (!confirm('确认该候选人获奖？')) return
    const all = storage.get('nominations', [])
    storage.set('nominations', all.map(n => n.id === id ? {...n, is_winner: 1} : n))
    setNominations(nominations.map(n => n.id === id ? {...n, is_winner: 1} : n))
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">管理面板</h1>
      <div className="flex gap-4 mb-6">
        <select value={category} onChange={e => setCategory(e.target.value)} className="p-2 border rounded">
          <option value="">全部类别</option><option>Emerging Star</option><option>Individual Excellence</option><option>Leadership Excellence</option><option>Team Excellence</option>
        </select>
        <select value={quarter} onChange={e => setQuarter(e.target.value)} className="p-2 border rounded">
          <option>Q1 2025</option><option>Q2 2025</option><option>Q3 2025</option><option>Q4 2025</option>
        </select>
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
                {!n.is_winner && <button onClick={() => confirmWinner(n.id)} className="mt-2 bg-yellow-500 text-white px-3 py-1 rounded text-sm hover:bg-yellow-600">确认获奖</button>}
              </div>
            </div>
            <p className="mt-2 text-sm">{n.achievements}</p>
            <p className="mt-2 text-xs text-gray-500 bg-gray-50 p-2 rounded">{n.ai_analysis}</p>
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
