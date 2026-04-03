import { useState, useEffect } from 'react'
import './App.css'

type PaymentStatus = 'available' | 'unavailable' | 'down' | 'issues'
type Region = 'australia' | 'uk' | 'new-zealand' | 'canada' | 'poland' | 'germany' | 'middle-east' | 'austria' | 'netherlands'

interface PaymentProvider {
  id: string
  name: string
  icon: string
  regions: Region[]
}

const regionLabels: Record<Region, string> = {
  australia: 'Australia',
  uk: 'United Kingdom',
  'new-zealand': 'New Zealand',
  canada: 'Canada',
  poland: 'Poland',
  germany: 'Germany',
  'middle-east': 'Middle East',
  austria: 'Austria',
  netherlands: 'Netherlands',
}

const allRegions: Region[] = ['australia', 'austria', 'canada', 'germany', 'middle-east', 'netherlands', 'new-zealand', 'poland', 'uk']

const statusLabels: Record<PaymentStatus, string> = {
  available: 'Available',
  unavailable: 'Unavailable',
  down: 'Down',
  issues: 'Issues',
}

const statusDots: Record<PaymentStatus, string> = {
  available: 'bg-green-500',
  unavailable: 'bg-gray-500',
  down: 'bg-red-500',
  issues: 'bg-orange-500',
}

const defaultProviders: PaymentProvider[] = [
  { id: 'visa', name: 'Visa', icon: 'VISA.svg', regions: [...allRegions] },
  { id: 'mastercard', name: 'Mastercard', icon: 'MASTERCARD.svg', regions: [...allRegions] },
  { id: 'apple-pay', name: 'Apple Pay', icon: 'APPLE PAY.svg', regions: [...allRegions] },
  { id: 'google-pay', name: 'Google Pay', icon: 'GOOGLE PAY.svg', regions: [...allRegions] },
  { id: 'paysafe', name: 'Paysafecard', icon: 'PAYSAFECARD.svg', regions: [...allRegions] },
  { id: 'neteller', name: 'Neteller', icon: 'NETELLER.svg', regions: [...allRegions] },
  { id: 'skrill', name: 'Skrill', icon: 'SKRILL.svg', regions: [...allRegions] },
  { id: 'payid', name: 'Pay ID', icon: 'PAYID.svg', regions: ['australia'] },
  { id: 'faster-payments', name: 'Faster Payments', icon: 'FASTER PAYMENTS.svg', regions: ['uk'] },
  { id: 'interac', name: 'Interac', icon: 'INTERAC.svg', regions: ['canada'] },
  { id: 'instant-bank', name: 'Instant Bank Transfer', icon: 'INSTANT BANK TRANSFER.svg', regions: ['poland', 'germany', 'austria', 'netherlands'] },
  { id: 'blik', name: 'Blik', icon: 'BLIK.svg', regions: ['poland'] },
  { id: 'rapid', name: 'Rapid', icon: 'RAPID.svg', regions: ['poland', 'germany', 'austria', 'netherlands'] },
  { id: 'revolut', name: 'Revolut', icon: 'REVOLUT.svg', regions: ['germany'] },
  { id: 'wise', name: 'Wise', icon: 'Wise.svg', regions: ['germany'] },
  { id: 'klarna', name: 'Klarna', icon: 'KLARNA.svg', regions: ['germany', 'austria', 'netherlands'] },
  { id: 'eps', name: 'EPS', icon: 'EPS.svg', regions: ['austria'] },
  { id: 'n26', name: 'N26', icon: 'N26.svg', regions: ['austria'] },
  { id: 'ideal', name: 'iDEAL', icon: 'IDEAL.svg', regions: ['netherlands'] },
]

const STORAGE_KEY_PROVIDERS = 'payment-providers'
const STORAGE_KEY_STATUS = 'payment-status'
const STORAGE_KEY_PRIORITY = 'payment-priority'
const STORAGE_KEY_UPDATED = 'payment-last-updated'
const STORAGE_KEY_EMERGENCY = 'payment-emergency'
const ADMIN_PASSWORD = import.meta.env.VITE_ADMIN_PASSWORD || '1234'
const BASE_PATH = import.meta.env.BASE_URL

function App() {
  const [isAdmin, setIsAdmin] = useState(false)
  const [password, setPassword] = useState('')
  const [loginError, setLoginError] = useState<string | null>(null)
  const [providers, setProviders] = useState<PaymentProvider[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PROVIDERS)
      return saved ? JSON.parse(saved) : defaultProviders
    } catch { return defaultProviders }
  })
  const [status, setStatus] = useState<Record<string, PaymentStatus>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_STATUS)
      return saved ? JSON.parse(saved) : {}
    } catch { return {} }
  })
  const [priority, setPriority] = useState<Record<string, Record<Region, boolean>>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY_PRIORITY)
      return saved ? JSON.parse(saved) : {}
    } catch { return {} }
  })
  const [lastUpdated, setLastUpdated] = useState<string>(() => {
    return localStorage.getItem(STORAGE_KEY_UPDATED) || new Date().toLocaleString()
  })
  const [emergencyText, setEmergencyText] = useState<string>(() => {
    try {
      return localStorage.getItem(STORAGE_KEY_EMERGENCY) || ''
    } catch { return '' }
  })
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | 'all' | 'priority'>('all')
  const [regionFilter, setRegionFilter] = useState<Region | 'all'>('all')
  const [adminSearch, setAdminSearch] = useState('')
  
  // Modal state
  const [editingProvider, setEditingProvider] = useState<PaymentProvider | null>(null)
  const [editingPriority, setEditingPriority] = useState<boolean>(false)
  const [editingStatus, setEditingStatus] = useState<PaymentStatus | 'unchanged'>('unchanged')
  const [showAddModal, setShowAddModal] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)
  const [newProvider, setNewProvider] = useState<{ name: string; icon: string; regions: Region[] }>({ name: '', icon: '', regions: [] })
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const [expandedRegions, setExpandedRegions] = useState<Set<Region>>(new Set(allRegions))

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY_PROVIDERS, JSON.stringify(providers)) } catch {}
  }, [providers])

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY_STATUS, JSON.stringify(status)) } catch {}
  }, [status])

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY_PRIORITY, JSON.stringify(priority)) } catch {}
  }, [priority])

  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY_EMERGENCY, emergencyText) } catch {}
  }, [emergencyText])

  const updateTimestamp = () => {
    const now = new Date().toLocaleString()
    setLastUpdated(now)
    localStorage.setItem(STORAGE_KEY_UPDATED, now)
  }

  const handleAdminLogin = () => {
    if (password === ADMIN_PASSWORD) {
      setIsAdmin(true)
      setPassword('')
      setLoginError(null)
    } else {
      setLoginError('Invalid password')
    }
  }

  const getStatus = (providerId: string, region: Region): PaymentStatus => {
    const key = `${providerId}-${region}`
    return status[key] || 'available'
  }

  const setStatusForRegion = (providerId: string, region: Region, newStatus: PaymentStatus) => {
    const key = `${providerId}-${region}`
    if (newStatus === 'available') {
      setStatus(prev => {
        const updated = { ...prev }
        delete updated[key]
        return updated
      })
    } else {
      setStatus(prev => ({ ...prev, [key]: newStatus }))
    }
    updateTimestamp()
  }

  const isPriority = (providerId: string, region: Region): boolean => {
    return priority[providerId]?.[region] || false
  }

  const togglePriority = (providerId: string, region: Region) => {
    setPriority(prev => {
      const updated = { ...prev }
      if (!updated[providerId]) updated[providerId] = {} as Record<Region, boolean>
      if (updated[providerId][region]) {
        delete updated[providerId][region]
      } else {
        updated[providerId][region] = true
      }
      if (Object.keys(updated[providerId]).length === 0) {
        delete updated[providerId]
      }
      return updated
    })
    updateTimestamp()
  }

  const getProvidersForRegion = (region: Region): PaymentProvider[] => {
    return providers.filter(p => p.regions.includes(region))
  }

  const getStatusCounts = () => {
    let available = 0, unavailable = 0, down = 0, issues = 0
    allRegions.forEach(region => {
      getProvidersForRegion(region).forEach(p => {
        const s = getStatus(p.id, region)
        if (s === 'available') available++
        else if (s === 'unavailable') unavailable++
        else if (s === 'down') down++
        else if (s === 'issues') issues++
      })
    })
    return { available, unavailable, down, issues }
  }

  const counts = getStatusCounts()

  const updateProviderRegions = (providerId: string, regions: Region[]) => {
    setProviders(prev => prev.map(p => p.id === providerId ? { ...p, regions } : p))
    updateTimestamp()
  }

  const addProvider = (name: string, icon: string, regions: Region[]) => {
    // Validation
    if (!name.trim()) {
      setAddError('Provider name is required')
      return false
    }
    if (!icon.trim()) {
      setAddError('Icon filename is required')
      return false
    }
    if (regions.length === 0) {
      setAddError('Select at least one region')
      return false
    }
    // Check for duplicate ID
    const id = name.toLowerCase().replace(/[^a-z0-9]/g, '-')
    if (providers.some(p => p.id === id)) {
      setAddError('Provider with this name already exists')
      return false
    }
    
    setProviders(prev => [...prev, { id, name: name.trim(), icon: icon.trim(), regions }])
    setShowAddModal(false)
    setNewProvider({ name: '', icon: '', regions: [] })
    setAddError(null)
    updateTimestamp()
    return true
  }

  const deleteProvider = (providerId: string) => {
    setProviders(prev => prev.filter(p => p.id !== providerId))
    setStatus(prev => {
      const updated = { ...prev }
      Object.keys(updated).forEach(key => {
        if (key.startsWith(providerId + '-')) delete updated[key]
      })
      return updated
    })
    setPriority(prev => {
      const updated = { ...prev }
      delete updated[providerId]
      return updated
    })
    setEditingProvider(null)
    setDeleteConfirm(null)
    updateTimestamp()
  }

  const resetToDefaults = () => {
    if (confirm('Reset all providers to defaults? This will remove any custom providers and reset all status/priority data.')) {
      setProviders(defaultProviders)
      setStatus({})
      setPriority({})
      updateTimestamp()
    }
  }

  // Filter providers by search in admin
  const filteredProviders = adminSearch
    ? providers.filter(p => p.name.toLowerCase().includes(adminSearch.toLowerCase()))
    : providers

  // Public view
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0f0f1a] via-[#1a1a2e] to-[#0f0f1a] p-4 sm:p-6 no-scrollbar">
        <div className="max-w-7xl mx-auto">
          <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 sm:mb-8">
            <div className="flex items-center gap-4">
              <img src={`${BASE_PATH}icons/VEGAS_NOVA_LOGO.svg`} alt="Vegas Nova" className="h-8 sm:h-10" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-white">Payment Status</h1>
                <p className="text-white/50 mt-0.5 text-xs sm:text-sm">Real-time payment provider status by region</p>
              </div>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <input
                type="password"
                placeholder="Admin password"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setLoginError(null) }}
                onKeyDown={(e) => e.key === 'Enter' && handleAdminLogin()}
                className="flex-1 sm:flex-none px-4 py-2.5 min-h-[44px] bg-white/5 border border-white/10 rounded-lg text-white placeholder-white/30 focus:outline-none focus:border-white/30"
              />
              <button onClick={handleAdminLogin} className="px-4 py-2.5 min-h-[44px] bg-white/10 hover:bg-white/20 rounded-lg text-white transition-colors">Admin</button>
            </div>
          </header>
          {loginError && <p className="text-red-400 text-sm mb-4">{loginError}</p>}

          {/* Emergency Banner */}
          {emergencyText && (
            <div className="mb-6 p-4 bg-red-500/20 border border-red-500/50 rounded-xl">
              <div className="flex items-center gap-2">
                <svg className="w-5 h-5 text-red-400 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                </svg>
                <p className="text-red-300 font-medium">{emergencyText}</p>
              </div>
            </div>
          )}

          {/* Status Overview */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4 mb-6 sm:mb-8">
            <div className="bg-emerald-950/40 border border-emerald-500/30 rounded-xl p-3 sm:p-4">
              <div className="text-2xl sm:text-3xl font-bold text-emerald-400">{counts.available}</div>
              <div className="text-xs sm:text-sm text-emerald-400/70 font-medium uppercase tracking-wide">Available</div>
            </div>
            <div className="bg-slate-900/50 border border-slate-600/30 rounded-xl p-3 sm:p-4">
              <div className="text-2xl sm:text-3xl font-normal text-slate-400">{counts.unavailable}</div>
              <div className="text-xs sm:text-sm text-slate-500">Unavailable</div>
            </div>
            <div className="bg-red-950/50 border-2 border-red-500/50 rounded-xl p-3 sm:p-4 shadow-lg shadow-red-950/30">
              <div className="text-2xl sm:text-3xl font-bold text-red-400">{counts.down}</div>
              <div className="text-xs sm:text-sm text-red-300 font-semibold uppercase tracking-wide">Down</div>
            </div>
            <div className="bg-amber-950/40 border border-amber-500/40 rounded-xl p-3 sm:p-4">
              <div className="text-2xl sm:text-3xl font-semibold text-amber-400">{counts.issues}</div>
              <div className="text-xs sm:text-sm text-amber-400/80 font-medium uppercase tracking-wide">Issues</div>
            </div>
          </div>

          {/* Priority Banner */}
          {Object.keys(priority).length > 0 && (
            <div className="mb-6 p-3 sm:p-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl">
              <div className="flex items-center gap-2 text-yellow-400 font-medium mb-2">
                <span className="text-lg">⭐</span> Priority Payment Methods
              </div>
              <div className="flex flex-wrap gap-2">
                {providers.filter(p => allRegions.some(r => isPriority(p.id, r))).map(p => (
                  <span key={p.id} className="px-3 py-1 bg-yellow-500/20 rounded-full text-yellow-300 text-sm">{p.name}</span>
                ))}
              </div>
            </div>
          )}

          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3 sm:gap-4 mb-6">
            <div className="flex flex-wrap items-center gap-2 bg-white/5 rounded-lg p-2">
              <span className="text-white/50 text-xs uppercase tracking-wider px-1">Region</span>
              <button onClick={() => setRegionFilter('all')} className={`px-3 py-1.5 min-h-[36px] rounded-md text-sm transition-colors ${regionFilter === 'all' ? 'bg-white/20 text-white' : 'text-white/60 hover:bg-white/10'}`}>All</button>
              {allRegions.map((r) => (
                <button key={r} onClick={() => setRegionFilter(r)} className={`px-3 py-1.5 min-h-[36px] rounded-md text-sm transition-colors ${regionFilter === r ? 'bg-white/20 text-white' : 'text-white/60 hover:bg-white/10'}`}>{regionLabels[r]}</button>
              ))}
            </div>
            <div className="flex items-center gap-2 bg-white/5 rounded-lg p-2 sm:ml-auto">
              <span className="text-white/50 text-xs uppercase tracking-wider px-1">Status</span>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as PaymentStatus | 'all' | 'priority')}
                className="bg-white/10 border border-white/20 rounded-md px-3 py-1.5 min-h-[36px] text-white text-sm focus:outline-none focus:border-white/40"
              >
                <option value="all">All</option>
                <option value="priority">⭐ Priority</option>
                <option value="available">Available</option>
                <option value="unavailable">Unavailable</option>
                <option value="down">Down</option>
                <option value="issues">Issues</option>
              </select>
            </div>
          </div>

          {/* Provider Grid */}
          <div className="space-y-8">
            {(regionFilter === 'all' ? allRegions : [regionFilter]).map((region) => {
              let filtered = getProvidersForRegion(region)
              if (statusFilter === 'priority') {
                filtered = filtered.filter(p => isPriority(p.id, region))
              } else if (statusFilter !== 'all') {
                filtered = filtered.filter(p => getStatus(p.id, region) === statusFilter)
              }

              if (filtered.length === 0) {
                return (
                  <div key={region} className="text-center py-8 text-white/50">
                    {statusFilter === 'all' 
                      ? `No providers for ${regionLabels[region]}`
                      : `No ${statusFilter === 'priority' ? 'priority' : statusLabels[statusFilter]} providers for ${regionLabels[region]}`
                    }
                  </div>
                )
              }

              const availableCount = filtered.filter(p => getStatus(p.id, region) === 'available').length

              return (
                <div key={region}>
                  <div className="flex items-center justify-between mb-3 sm:mb-4">
                    <h2 className="text-base sm:text-lg font-medium text-white/60">{regionLabels[region]}</h2>
                    <div className="text-xs sm:text-sm"><span className="text-emerald-400">{availableCount}</span> <span className="text-white/30">/</span> <span className="text-white/50">{filtered.length} providers</span></div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2 sm:gap-4">
                    {filtered.map((provider) => {
                      const st = getStatus(provider.id, region)
                      const prio = isPriority(provider.id, region)
                      return (
                        <div key={provider.id} className={`relative flex flex-col items-center justify-center p-3 sm:p-4 rounded-xl border transition-all duration-300 hover:scale-[1.02] cursor-pointer min-h-[80px] sm:min-h-[100px] ${
                          st === 'available' ? 'bg-white/5 border-white/10' :
                          st === 'unavailable' ? 'bg-gray-900/50 border-gray-700/30' :
                          st === 'down' ? 'bg-red-950/30 border-red-500/50' :
                          'bg-amber-950/30 border-amber-500/50'
                        }`}>
                          {prio && <span className="absolute top-2 left-2 text-yellow-400 text-sm">⭐</span>}
                          <div className={`absolute top-2 right-2 w-2.5 sm:w-3 h-2.5 sm:h-3 rounded-full ${statusDots[st]}`} />
                          <div className={`w-14 sm:w-16 h-8 sm:h-10 flex items-center justify-center ${st === 'unavailable' ? 'opacity-40 grayscale' : ''}`}>
                            <img src={`${BASE_PATH}icons/${provider.icon}`} alt={provider.name} className="max-w-full max-h-full object-contain" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; (e.target as HTMLImageElement).parentElement!.innerHTML = `<span class=\"text-xs sm:text-sm font-medium text-white/70\">${provider.name}</span>` }} />
                          </div>
                          <span className="text-xs sm:text-sm font-medium text-white/70 mt-1.5 sm:mt-2 text-center">{provider.name}</span>
                          {st === 'issues' && <span className="text-[10px] sm:text-xs text-amber-400 mt-0.5 sm:mt-1">Known issues</span>}
                          {st === 'down' && <span className="text-[10px] sm:text-xs text-red-400 mt-0.5 sm:mt-1">Not working</span>}
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>

          <div className="mt-8 text-center text-white/30 text-xs sm:text-sm">Last updated: {lastUpdated}</div>
        </div>
      </div>
    )
  }

  // Admin view
  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0f0f1a] via-[#1a1a2e] to-[#0f0f1a] p-4 sm:p-6">
      <div className="max-w-7xl mx-auto">
        <header className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6 sm:mb-8">
          <div className="flex items-center gap-3 sm:gap-4">
            <img src={`${BASE_PATH}icons/VEGAS_NOVA_LOGO.svg`} alt="Vegas Nova" className="h-8 sm:h-10" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-white">Admin</h1>
              <p className="text-white/50 mt-0.5 sm:mt-1 text-sm sm:text-base">Manage payment providers</p>
            </div>
          </div>
          <button onClick={() => setIsAdmin(false)} className="px-4 py-2.5 min-h-[44px] bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 transition-colors">Logout</button>
        </header>

        {/* Emergency Banner Editor */}
        <div className="mb-6 sm:mb-8 p-4 bg-white/5 border border-white/10 rounded-xl">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base sm:text-lg font-semibold text-white flex items-center gap-2">
              <svg className="w-5 h-5 text-red-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              Emergency Banner
            </h2>
            {emergencyText && (
              <button onClick={() => setEmergencyText('')} className="px-3 py-1 text-xs bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 transition-colors">Clear</button>
            )}
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={emergencyText}
              onChange={(e) => setEmergencyText(e.target.value)}
              placeholder="e.g. Visa is down — suggest alternatives"
              className="flex-1 px-4 py-2.5 min-h-[44px] bg-white/10 border border-white/20 rounded-lg text-white placeholder-white/40 focus:outline-none focus:border-white/40 text-sm"
            />
            <p className="text-xs text-white/40 sm:self-center">Displays as red alert banner on public view</p>
          </div>
        </div>

        {/* Global Provider List */}
        <div className="mb-6 sm:mb-8">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
            <h2 className="text-lg sm:text-xl font-semibold text-white">Global Providers</h2>
            <div className="flex flex-wrap gap-2">
              <input
                type="text"
                placeholder="Search providers..."
                value={adminSearch}
                onChange={(e) => setAdminSearch(e.target.value)}
                className="px-3 py-2 min-h-[40px] bg-white/5 border border-white/10 rounded-lg text-white placeholder-white/30 focus:outline-none focus:border-white/30 text-sm"
              />
              <button onClick={() => setShowAddModal(true)} className="px-4 py-2 min-h-[40px] bg-emerald-500/20 hover:bg-emerald-500/30 rounded-lg text-emerald-400 transition-colors text-sm">+ Add Provider</button>
              <button onClick={resetToDefaults} className="px-4 py-2 min-h-[40px] bg-white/5 hover:bg-white/10 rounded-lg text-white/60 hover:text-white transition-colors text-sm">Reset</button>
            </div>
          </div>
          <p className="text-white/40 text-xs sm:text-sm mb-3 sm:mb-4">Click a provider to edit. Global priority/status apply to all regions.</p>
          <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-3">
            {filteredProviders.map((provider) => {
              const hasPriority = allRegions.some(r => isPriority(provider.id, r))
              const hasStatus = allRegions.some(r => getStatus(provider.id, r) !== 'available')
              return (
                <button
                  key={provider.id}
                  onClick={() => {
                    setEditingProvider(provider)
                    setEditingPriority(allRegions.every(r => isPriority(provider.id, r)))
                    setEditingStatus('unchanged')
                  }}
                  className={`relative flex flex-col items-center justify-center p-3 sm:p-4 border rounded-xl hover:border-white/30 transition-all ${
                    hasPriority ? 'bg-yellow-500/10 border-yellow-500/30' :
                    hasStatus ? 'bg-amber-950/30 border-amber-500/30' :
                    'bg-white/5 border-white/10'
                  }`}
                >
                  {hasPriority && <span className="absolute top-1 left-1 sm:top-2 sm:left-2 text-yellow-400 text-xs">⭐</span>}
                  <div className="w-14 sm:w-16 h-8 sm:h-10 flex items-center justify-center mb-1 sm:mb-2">
                    <img src={`${BASE_PATH}icons/${provider.icon}`} alt={provider.name} className="max-w-full max-h-full object-contain" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                  </div>
                  <span className="text-xs sm:text-sm text-white/70 text-center">{provider.name}</span>
                  <span className="text-[10px] sm:text-xs text-white/40 mt-0.5 sm:mt-1">{provider.regions.length} regions</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Regional Status */}
        <div className="space-y-4 sm:space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-semibold text-white">Regional Status</h2>
              <p className="text-white/40 text-xs sm:text-sm">Set status and priority per region.</p>
            </div>
            <div className="flex gap-2">
              <button onClick={() => setExpandedRegions(new Set(allRegions))} className="px-3 py-1.5 min-h-[36px] text-xs sm:text-sm bg-white/5 hover:bg-white/10 rounded-lg text-white/60 hover:text-white transition-colors">Expand All</button>
              <button onClick={() => setExpandedRegions(new Set())} className="px-3 py-1.5 min-h-[36px] text-xs sm:text-sm bg-white/5 hover:bg-white/10 rounded-lg text-white/60 hover:text-white transition-colors">Collapse All</button>
            </div>
          </div>
          
          {allRegions.map((region) => {
            const regionProviders = getProvidersForRegion(region)
            if (regionProviders.length === 0) return null
            const isExpanded = expandedRegions.has(region)
            return (
              <div key={region} className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
                <button 
                  onClick={() => {
                    const newExpanded = new Set(expandedRegions)
                    if (isExpanded) newExpanded.delete(region)
                    else newExpanded.add(region)
                    setExpandedRegions(newExpanded)
                  }}
                  className="w-full flex items-center justify-between p-3 sm:p-4 hover:bg-white/5 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <svg className={`w-4 h-4 text-white/50 transition-transform ${isExpanded ? 'rotate-90' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
                    <span className="text-base sm:text-lg font-medium text-white">{regionLabels[region]}</span>
                    <span className="text-xs sm:text-sm text-white/40">{regionProviders.length} providers</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {regionProviders.filter(p => getStatus(p.id, region) === 'down').length > 0 && (
                      <span className="px-2 py-0.5 bg-red-500/30 text-red-300 text-xs font-semibold rounded">{regionProviders.filter(p => getStatus(p.id, region) === 'down').length} Down</span>
                    )}
                    {regionProviders.filter(p => getStatus(p.id, region) === 'issues').length > 0 && (
                      <span className="px-2 py-0.5 bg-amber-500/30 text-amber-300 text-xs font-semibold rounded">{regionProviders.filter(p => getStatus(p.id, region) === 'issues').length} Issues</span>
                    )}
                  </div>
                </button>
                {isExpanded && (
                  <div className="px-3 sm:px-4 pb-3 sm:pb-4 space-y-2">
                    {regionProviders.map((provider) => {
                      const st = getStatus(provider.id, region)
                      const prio = isPriority(provider.id, region)
                      return (
                        <div key={provider.id} className="flex items-center justify-between gap-3 py-2 border-t border-white/5">
                          <div className="flex items-center gap-2">
                            <img src={`${BASE_PATH}icons/${provider.icon}`} alt={provider.name} className="h-5 object-contain" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none' }} />
                            <span className="text-white text-xs sm:text-sm">{provider.name}</span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button 
                              type="button"
                              onClick={(e) => { e.stopPropagation(); togglePriority(provider.id, region) }} 
                              className={`w-8 h-8 rounded transition-colors cursor-pointer ${prio ? 'bg-yellow-500/30 text-yellow-400 hover:bg-yellow-500/40' : 'bg-white/10 text-white/50 hover:bg-white/20'}`} 
                              aria-label={prio ? 'Remove priority' : 'Add priority'}
                            >
                              {prio ? '⭐' : '☆'}
                            </button>
                            <select
                              value={st}
                              onChange={(e) => setStatusForRegion(provider.id, region, e.target.value as PaymentStatus)}
                              className={`px-2 py-1.5 rounded text-xs sm:text-sm border ${
                                st === 'available' ? 'bg-white/10 border-white/20 text-white' :
                                st === 'unavailable' ? 'bg-gray-900/50 border-gray-600/30 text-gray-300' :
                                st === 'down' ? 'bg-red-950/50 border-red-500/50 text-red-300' :
                                'bg-amber-950/50 border-amber-500/50 text-amber-300'
                              }`}
                            >
                              <option value="available">Available</option>
                              <option value="unavailable">Unavailable</option>
                              <option value="down">Down</option>
                              <option value="issues">Issues</option>
                            </select>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>

        <div className="mt-6 sm:mt-8 text-center text-white/30 text-xs sm:text-sm">Changes are saved automatically</div>
      </div>

      {/* Edit Provider Modal */}
      {editingProvider && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => setEditingProvider(null)}>
          <div className="bg-[#1a1a2e] border border-white/20 rounded-xl p-4 sm:p-6 w-full max-w-md max-h-[90vh] overflow-y-auto" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg sm:text-xl font-semibold text-white mb-4">{editingProvider.name}</h3>
            
            {/* Global Status */}
            <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-white/5 rounded-lg">
              <h4 className="text-sm font-medium text-white/70 mb-2 sm:mb-3">Set Status for All Regions</h4>
              <select
                value={editingStatus}
                onChange={(e) => setEditingStatus(e.target.value as PaymentStatus | 'unchanged')}
                className="w-full px-3 py-2 rounded bg-white/10 text-white border border-white/20 text-sm"
              >
                <option value="unchanged">— Keep current —</option>
                <option value="available">Available (clear overrides)</option>
                <option value="unavailable">Unavailable</option>
                <option value="down">Down</option>
                <option value="issues">Issues</option>
              </select>
              <p className="text-[10px] sm:text-xs text-white/40 mt-2">Applies to {editingProvider.regions.length} region{editingProvider.regions.length !== 1 ? 's' : ''} where this provider is available.</p>
            </div>

            {/* Global Priority */}
            <div className="mb-4 sm:mb-6 p-3 sm:p-4 bg-white/5 rounded-lg">
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" checked={editingPriority} onChange={(e) => setEditingPriority(e.target.checked)} className="w-5 h-5 rounded accent-yellow-500" />
                <div>
                  <span className="text-white text-sm sm:text-base">Priority in All Regions</span>
                  <p className="text-[10px] sm:text-xs text-white/50">Use regional table below for per-region priority</p>
                </div>
              </label>
            </div>

            {/* Region Selection */}
            <div className="mb-4 sm:mb-6">
              <h4 className="text-sm font-medium text-white/70 mb-2 sm:mb-3">Available in Regions</h4>
              <div className="grid grid-cols-2 gap-1 sm:gap-2">
                {allRegions.map((region) => (
                  <label key={region} className="flex items-center gap-2 p-2 rounded hover:bg-white/5 cursor-pointer">
                    <input type="checkbox" checked={editingProvider.regions.includes(region)} onChange={(e) => {
                      const newRegions = e.target.checked ? [...editingProvider.regions, region] : editingProvider.regions.filter(r => r !== region)
                      setEditingProvider({ ...editingProvider, regions: newRegions })
                    }} className="w-4 h-4 rounded accent-emerald-500" />
                    <span className="text-white text-xs sm:text-sm">{regionLabels[region]}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-2 sm:gap-3">
              <button onClick={() => {
                updateProviderRegions(editingProvider.id, editingProvider.regions)
                // Apply global status if changed
                if (editingStatus !== 'unchanged') {
                  if (editingStatus === 'available') {
                    setStatus(prev => {
                      const updated = { ...prev }
                      allRegions.forEach(r => {
                        if (editingProvider.regions.includes(r)) {
                          delete updated[`${editingProvider.id}-${r}`]
                        }
                      })
                      return updated
                    })
                  } else {
                    setStatus(prev => {
                      const updated = { ...prev }
                      editingProvider.regions.forEach(r => {
                        updated[`${editingProvider.id}-${r}`] = editingStatus
                      })
                      return updated
                    })
                  }
                }
                // Apply global priority
                if (editingPriority) {
                  setPriority(prev => {
                    const updated = { ...prev }
                    updated[editingProvider.id] = {} as Record<Region, boolean>
                    editingProvider.regions.forEach(r => {
                      updated[editingProvider.id][r] = true
                    })
                    return updated
                  })
                } else {
                  setPriority(prev => {
                    const updated = { ...prev }
                    delete updated[editingProvider.id]
                    return updated
                  })
                }
                updateTimestamp()
                setEditingProvider(null)
              }} className="flex-1 px-4 py-2.5 min-h-[44px] bg-emerald-500/20 hover:bg-emerald-500/30 rounded-lg text-emerald-400 transition-colors text-sm sm:text-base">Save Changes</button>
              {deleteConfirm === editingProvider.id ? (
                <>
                  <button onClick={() => deleteProvider(editingProvider.id)} className="px-4 py-2.5 min-h-[44px] bg-red-500/30 hover:bg-red-500/50 rounded-lg text-red-300 transition-colors text-sm">Confirm Delete</button>
                  <button onClick={() => setDeleteConfirm(null)} className="px-4 py-2.5 min-h-[44px] bg-white/10 hover:bg-white/20 rounded-lg text-white transition-colors text-sm">Cancel</button>
                </>
              ) : (
                <button onClick={() => setDeleteConfirm(editingProvider.id)} className="px-4 py-2.5 min-h-[44px] bg-red-500/20 hover:bg-red-500/30 rounded-lg text-red-400 transition-colors text-sm">Delete</button>
              )}
              <button onClick={() => { setEditingProvider(null); setDeleteConfirm(null) }} className="px-4 py-2.5 min-h-[44px] bg-white/10 hover:bg-white/20 rounded-lg text-white transition-colors text-sm">Close</button>
            </div>
          </div>
        </div>
      )}

      {/* Add Provider Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4" onClick={() => { setShowAddModal(false); setAddError(null) }}>
          <div className="bg-[#1a1a2e] border border-white/20 rounded-xl p-4 sm:p-6 w-full max-w-md" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg sm:text-xl font-semibold text-white mb-4">Add New Provider</h3>
            {addError && <p className="text-red-400 text-sm mb-4">{addError}</p>}
            <div className="space-y-4">
              <div>
                <label className="block text-white/70 text-sm mb-1">Name *</label>
                <input type="text" value={newProvider.name} onChange={(e) => setNewProvider({ ...newProvider, name: e.target.value })} className="w-full px-4 py-2.5 min-h-[44px] bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-white/40 placeholder-white/30" placeholder="e.g. PayPal" />
              </div>
              <div>
                <label className="block text-white/70 text-sm mb-1">Icon filename *</label>
                <input type="text" value={newProvider.icon} onChange={(e) => setNewProvider({ ...newProvider, icon: e.target.value })} className="w-full px-4 py-2.5 min-h-[44px] bg-white/10 border border-white/20 rounded-lg text-white focus:outline-none focus:border-white/40 placeholder-white/30" placeholder="e.g. PAYPAL.svg" />
                <p className="text-[10px] sm:text-xs text-white/40 mt-1">File must exist in /public/icons/</p>
              </div>
              <div>
                <label className="block text-white/70 text-sm mb-2">Available in regions *</label>
                <div className="grid grid-cols-2 gap-1 sm:gap-2">
                  {allRegions.map((region) => (
                    <label key={region} className="flex items-center gap-2">
                      <input type="checkbox" checked={newProvider.regions.includes(region)} onChange={(e) => setNewProvider(prev => ({ ...prev, regions: e.target.checked ? [...prev.regions, region] : prev.regions.filter(r => r !== region) }))} className="w-4 h-4 rounded accent-emerald-500" />
                      <span className="text-white text-xs sm:text-sm">{regionLabels[region]}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-2 sm:gap-3 mt-6">
              <button onClick={() => addProvider(newProvider.name, newProvider.icon, newProvider.regions)} className="flex-1 px-4 py-2.5 min-h-[44px] bg-emerald-500/20 hover:bg-emerald-500/30 rounded-lg text-emerald-400 transition-colors text-sm sm:text-base">Add Provider</button>
              <button onClick={() => { setShowAddModal(false); setAddError(null) }} className="px-4 py-2.5 min-h-[44px] bg-white/10 hover:bg-white/20 rounded-lg text-white transition-colors text-sm">Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App