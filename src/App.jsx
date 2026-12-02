import { useEffect, useMemo, useState } from 'react'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  runTransaction,
  setDoc,
  updateDoc,
} from 'firebase/firestore'
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth'
import {
  ArrowDownUp,
  ArrowLeftRight,
  Bell,
  ChevronDown,
  CircleHelp,
  ClipboardList,
  Home,
  LogOut,
  Menu,
  Plus,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Users,
  X,
} from 'lucide-react'
import { auth, db, isFirebaseConfigured } from './firebase'
import { seedManagers, seedPlayers } from './seed'

const sections = [
  { id: 'home', label: 'My pitch', icon: Home },
  { id: 'market', label: 'Buy players', icon: ArrowDownUp },
  { id: 'sell', label: 'Sell players', icon: ArrowLeftRight },
]
const value = (amount) => `£${Number(amount || 0).toFixed(1)}m`

function App() {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [players, setPlayers] = useState(seedPlayers)
  const [managers, setManagers] = useState(seedManagers)
  const [page, setPage] = useState('home')
  const [authMode, setAuthMode] = useState('login')
  const [authReady, setAuthReady] = useState(!isFirebaseConfigured)
  const [demoMode, setDemoMode] = useState(false)
  const [notice, setNotice] = useState('')
  const [mobileNav, setMobileNav] = useState(false)
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (!isFirebaseConfigured) return undefined
    return onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser)
      setDemoMode(false)
      if (currentUser) {
        const profileRef = doc(db, 'users', currentUser.uid)
        const profileSnap = await getDoc(profileRef)
        if (!profileSnap.exists()) {
          await setDoc(profileRef, {
            name: currentUser.displayName || currentUser.email?.split('@')[0] || 'Manager',
            role: 'member',
            createdAt: new Date().toISOString(),
          })
          setProfile({ role: 'member' })
        } else setProfile(profileSnap.data())
      } else setProfile(null)
      setAuthReady(true)
    })
  }, [])

  useEffect(() => {
    if (!user || !db) return undefined
    const unsubPlayers = onSnapshot(query(collection(db, 'players')), (snapshot) => {
      setPlayers(snapshot.docs.map((item) => ({ id: item.id, ...item.data() })))
    }, () => setNotice('Could not load players. Check your Firestore rules.'))
    const unsubManagers = onSnapshot(query(collection(db, 'users')), (snapshot) => {
      const entries = snapshot.docs.map((item) => ({ uid: item.id, ...item.data() }))
      if (entries.length) setManagers(entries.map((manager, index) => ({ ...manager, points: manager.points || 0, rank: index + 1 })))
    })
    return () => { unsubPlayers(); unsubManagers() }
  }, [user])

  const effectiveUser = user || (demoMode ? { uid: 'demo', displayName: 'Alex Morgan', email: 'alex@SundayLeague' } : null)
  const displayName = profile?.name || effectiveUser?.displayName || effectiveUser?.email?.split('@')[0] || 'Manager'
  const isAdmin = profile?.role === 'admin'
  const owned = useMemo(() => players.filter((player) => player.ownerUid === effectiveUser?.uid), [players, effectiveUser?.uid])
  const marketPlayers = useMemo(() => players.filter((player) => player.listed && player.ownerUid !== effectiveUser?.uid), [players, effectiveUser?.uid])
  const filteredMarket = marketPlayers.filter((player) => `${player.name} ${player.club} ${player.position}`.toLowerCase().includes(search.toLowerCase()))
  const teamValue = owned.reduce((total, player) => total + Number(player.value || 0), 0)
  const latestRound = 'Gameweek 08'

  const announce = (message) => {
    setNotice(message)
    window.setTimeout(() => setNotice(''), 3500)
  }

  const enterDemo = () => {
    setDemoMode(true)
    setProfile({ name: 'Alex Morgan', role: 'member' })
  }

  const handleAuth = async (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const email = String(form.get('email')).trim()
    const password = String(form.get('password'))
    try {
      if (authMode === 'signup') {
        const name = String(form.get('name')).trim()
        const credential = await createUserWithEmailAndPassword(auth, email, password)
        await updateProfile(credential.user, { displayName: name })
        await setDoc(doc(db, 'users', credential.user.uid), { name, role: 'member', createdAt: new Date().toISOString() })
      } else await signInWithEmailAndPassword(auth, email, password)
    } catch (error) {
      announce(error.message.replace('Firebase: ', ''))
    }
  }

  const leave = async () => {
    if (user) await signOut(auth)
    setDemoMode(false)
    setPage('home')
  }

  const buyPlayer = async (player) => {
    if (owned.length >= 7) {
      announce('Your squad is full. Sell a player before signing another.')
      return
    }
    if (!db || demoMode) {
      setPlayers((current) => current.map((item) => item.id === player.id ? { ...item, ownerUid: effectiveUser.uid, listed: false, listedPrice: null } : item))
      announce(`${player.name} signed for your squad`)
      return
    }
    try {
      await runTransaction(db, async (transaction) => {
        const playerRef = doc(db, 'players', player.id)
        const fresh = await transaction.get(playerRef)
        if (!fresh.exists() || !fresh.data().listed) throw new Error('This player is no longer available.')
        transaction.update(playerRef, { ownerUid: user.uid, listed: false, listedPrice: null })
      })
      announce(`${player.name} signed for your squad`)
    } catch (error) { announce(error.message) }
  }

  const listPlayer = async (player) => {
    const listed = !player.listed
    if (!db || demoMode) {
      setPlayers((current) => current.map((item) => item.id === player.id ? { ...item, listed, listedPrice: listed ? Number(player.value) : null } : item))
      announce(listed ? `${player.name} listed on the market` : `${player.name} removed from the market`)
      return
    }
    try {
      await updateDoc(doc(db, 'players', player.id), { listed, listedPrice: listed ? Number(player.value) : null })
      announce(listed ? `${player.name} listed on the market` : `${player.name} removed from the market`)
    } catch (error) { announce(error.message) }
  }

  const savePlayer = async (event) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const player = {
      name: String(form.get('name')).trim(),
      position: String(form.get('position')),
      club: String(form.get('club')).trim(),
      number: Number(form.get('number')),
      value: Number(form.get('value')),
      ownerUid: String(form.get('ownerUid')).trim(),
      listed: false,
    }
    if (!player.name || !player.ownerUid) return
    try {
      if (db) await addDoc(collection(db, 'players'), player)
      else setPlayers((current) => [...current, { ...player, id: `p${Date.now()}` }])
      event.currentTarget.reset()
      announce(`${player.name} added to the league`)
    } catch (error) { announce(error.message) }
  }

  const removePlayer = async (player) => {
    try {
      if (db) await deleteDoc(doc(db, 'players', player.id))
      else setPlayers((current) => current.filter((item) => item.id !== player.id))
      announce(`${player.name} removed`)
    } catch (error) { announce(error.message) }
  }

  if (!authReady) return <div className="loading-screen"><span className="crest">SL</span><span>Opening the dressing room...</span></div>
  if (!effectiveUser) return <AuthPage mode={authMode} setMode={setAuthMode} onSubmit={handleAuth} onDemo={enterDemo} configured={isFirebaseConfigured} notice={notice} />

  const changePage = (nextPage) => { setPage(nextPage); setMobileNav(false); setSearch('') }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
        <div className="brand"><span className="brand-mark">SL</span><span><strong>Sunday League</strong><small>Season 2025 / 26</small></span><button className="icon-button sidebar-close" onClick={() => setMobileNav(false)} aria-label="Close navigation"><X size={18} /></button></div>
        <div className="league-select"><span className="league-badge">PL</span><span><strong>Friends League</strong><small>12 managers</small></span><ChevronDown size={16} /></div>
        <p className="nav-caption">LEAGUE</p>
        <nav className="main-nav" aria-label="Main navigation">
          {sections.map(({ id, label, icon: Icon }) => <button key={id} className={`nav-item ${page === id ? 'active' : ''}`} onClick={() => changePage(id)}><Icon size={18} /><span>{label}</span>{id === 'market' && marketPlayers.length > 0 && <span className="nav-count">{marketPlayers.length}</span>}</button>)}
          <button className={`nav-item ${page === 'table' ? 'active' : ''}`} onClick={() => changePage('table')}><Users size={18} /><span>League table</span></button>
        </nav>
        <div className="sidebar-bottom">
          {isAdmin && <><p className="nav-caption">MANAGEMENT</p><button className={`nav-item ${page === 'admin' ? 'active' : ''}`} onClick={() => changePage('admin')}><ShieldCheck size={18} /><span>Admin data</span></button></>}
          <div className="sidebar-help"><CircleHelp size={17} /><span>Need a hand?</span><button aria-label="Help">↗</button></div>
          <button className="account-row" onClick={leave}><span className="avatar">{displayName.slice(0, 1).toUpperCase()}</span><span className="account-copy"><strong>{displayName}</strong><small>{isAdmin ? 'League admin' : 'Manager'}</small></span><LogOut size={17} /></button>
        </div>
      </aside>
      {mobileNav && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setMobileNav(false)} />}
      <main className="main-area">
        <header className="topbar"><button className="icon-button mobile-menu" onClick={() => setMobileNav(true)} aria-label="Open navigation"><Menu size={20} /></button><div className="breadcrumb"><span>Friends League</span><span className="crumb-sep">/</span><strong>{pageTitle(page)}</strong></div><div className="topbar-right"><span className="round-pill"><span className="live-dot" /> {latestRound}</span><button className="icon-button notification-button" aria-label="Notifications"><Bell size={18} /><i /></button><span className="top-avatar">{displayName.slice(0, 1).toUpperCase()}</span></div></header>
        <div className="page-content">
          {page === 'home' && <HomePage owned={owned} managers={managers} displayName={displayName} teamValue={teamValue} setPage={changePage} />}
          {page === 'market' && <MarketPage players={filteredMarket} search={search} setSearch={setSearch} onBuy={buyPlayer} />}
          {page === 'sell' && <SellPage players={owned} onList={listPlayer} />}
          {page === 'table' && <TablePage managers={managers} />}
          {page === 'admin' && isAdmin && <AdminPage players={players} managers={managers} onSave={savePlayer} onRemove={removePlayer} />}
          {page === 'admin' && !isAdmin && <HomePage owned={owned} managers={managers} displayName={displayName} teamValue={teamValue} setPage={changePage} />}
        </div>
        {notice && <div className="toast-note" role="status">{notice}</div>}
      </main>
    </div>
  )
}

function pageTitle(page) {
  return ({ home: 'My pitch', market: 'Transfer market', sell: 'Sell players', table: 'League table', admin: 'Admin data' })[page] || 'My pitch'
}

function AuthPage({ mode, setMode, onSubmit, onDemo, configured, notice }) {
  return (
    <div className="auth-screen">
      <div className="auth-visual"><div className="auth-visual-grid" /><div className="auth-topline"><span className="brand-mark">SL</span><span>SUNDAY LEAGUE <b>·</b> EST. 2025</span></div><div className="auth-story"><span className="eyebrow"><Sparkles size={14} /> YOUR LEAGUE. YOUR RULES.</span><h1>Football is<br /><em>better together.</em></h1><p>Your mates. Your squad. Your shot at glory.</p><div className="mini-lineup"><span className="mini-shirt">10</span><span className="mini-shirt">7</span><span className="mini-shirt">9</span><span className="mini-line-label">SUNDAY, 3PM <i /> THE BIG ONE</span></div></div><span className="auth-visual-foot">THE PEOPLE'S PREMIER LEAGUE</span></div>
      <div className="auth-panel"><div className="auth-mobile-brand"><span className="brand-mark">SL</span><strong>Sunday League</strong></div><div className="auth-form-wrap"><span className="auth-kicker">WELCOME TO THE CLUB</span><h2>{mode === 'login' ? 'Good to have you back.' : 'Make yourself at home.'}</h2><p className="auth-intro">{mode === 'login' ? 'Sign in and get your team ready for the weekend.' : 'Create your manager account to join the league.'}</p>
          {!configured && <div className="config-note"><strong>Demo mode is ready.</strong><span>Connect Firebase to enable real accounts and shared league data.</span></div>}
          {configured && <form className="auth-form" onSubmit={onSubmit}>{mode === 'signup' && <label>Manager name<input name="name" type="text" placeholder="e.g. Alex Morgan" required /></label>}<label>Email address<input name="email" type="email" placeholder="you@example.com" autoComplete="email" required /></label><label>Password<input name="password" type="password" placeholder="At least 6 characters" minLength="6" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} required /></label><button className="button-primary auth-submit" type="submit">{mode === 'login' ? 'Sign in' : 'Create account'}<span>→</span></button></form>}
          {!configured && <button className="button-primary auth-submit" onClick={onDemo}>Enter the demo league <span>→</span></button>}
          {configured && <div className="auth-switch">{mode === 'login' ? 'New around here?' : 'Already in the league?'} <button onClick={() => setMode(mode === 'login' ? 'signup' : 'login')}>{mode === 'login' ? 'Create account' : 'Sign in'}</button></div>}
          {!configured && <div className="auth-switch demo-switch">Want to connect a real account? Add Firebase settings in <code>.env</code>.</div>}
          {notice && <p className="auth-error" role="alert">{notice}</p>}<div className="auth-terms">By joining, you agree to keep the group chat civil.<span> (No promises about match day.)</span></div></div><div className="auth-footer"><span>© SUNDAY LEAGUE</span><span>MADE FOR THE GROUP CHAT</span></div></div>
    </div>
  )
}

function HomePage({ owned, managers, displayName, teamValue, setPage }) {
  const positions = ['GK', 'DEF', 'MID', 'FWD']
  const formation = { GK: 1, DEF: 2, MID: 1, FWD: 1 }
  const starters = positions.flatMap((position) => owned.filter((player) => player.position === position).slice(0, formation[position]))
  const starterIds = new Set(starters.map((player) => player.id))
  const substitutes = owned.filter((player) => !starterIds.has(player.id)).slice(0, 2)
  const topThree = [...managers].sort((a, b) => Number(b.points || 0) - Number(a.points || 0)).slice(0, 3)
  const topPoints = Math.max(...topThree.map((manager) => Number(manager.points || 0)), 1)
  return <>
    <div className="welcome-row"><div><span className="eyebrow">SATURDAY IS CALLING</span><h1>Good morning, {displayName.split(' ')[0]}<span className="welcome-period">.</span></h1><p>Your team sheet is looking sharp. One more move could make it sharper.</p></div><button className="button-primary" onClick={() => setPage('market')}>Find a signing <span>→</span></button></div>
    <div className="stat-strip"><div className="stat-block"><span className="stat-label">SQUAD VALUE</span><strong>{value(teamValue)}</strong><small><span className="positive">↗ 2.4%</span> this gameweek</small></div><div className="stat-block"><span className="stat-label">SQUAD</span><strong>{owned.length}<small className="stat-denom"> / 7</small></strong><small>5 starters · 2 substitutes</small></div><div className="stat-block"><span className="stat-label">LEAGUE POSITION</span><strong>1<small className="stat-denom">st</small></strong><small><span className="positive">+7 pts</span> clear at the top</small></div><div className="stat-block stat-deadline"><span className="stat-label">NEXT DEADLINE</span><strong>Sat 11:30</strong><small>Gameweek 08 · in 2 days</small></div></div>
    <div className="home-grid"><section className="pitch-panel"><div className="section-head"><div><span className="eyebrow">YOUR STARTING FIVE</span><h2>The pitch</h2></div><button className="text-action" onClick={() => setPage('sell')}>Manage squad <span>→</span></button></div><div className="pitch"><div className="pitch-lines"><span className="halfway-line" /><span className="center-circle" /><span className="penalty-box penalty-top" /><span className="penalty-box penalty-bottom" /><span className="goal goal-top" /><span className="goal goal-bottom" /></div>{positions.map((position) => <div key={position} className={`pitch-row row-${position.toLowerCase()}`}>{starters.filter((player) => player.position === position).map((player) => <div key={player.id} className="pitch-player"><span className={`shirt shirt-${position.toLowerCase()}`}><b>{player.number || '·'}</b></span><span className="pitch-player-name">{player.name.split(' ').at(-1)}</span><span className="pitch-player-points">{player.points || '—'} <small>pts</small></span></div>)}</div>)}{starters.length === 0 && <div className="empty-pitch">Your first signing is waiting in the market.</div>}<div className="pitch-overlay-label">SUNDAY LEAGUE</div></div><div className="pitch-legend"><span><i className="legend-dot dot-green" /> Starting five</span><span className="formation-label">1–2–1</span></div><div className="substitutes"><div className="substitutes-heading"><span>SUBSTITUTES</span><small>{substitutes.length} / 2</small></div><div className="substitute-list">{substitutes.map((player) => <div className="substitute-player" key={player.id}><span className={`substitute-shirt shirt-${player.position.toLowerCase()}`}>{player.number || '·'}</span><span><strong>{player.name}</strong><small>{player.position} · {player.club}</small></span></div>)}{Array.from({ length: 2 - substitutes.length }, (_, index) => <div className="substitute-player substitute-empty" key={`empty-${index}`}><span className="substitute-shirt">+</span><span><strong>Open spot</strong><small>Sign a player to fill</small></span></div>)}</div></div></section>
      <aside className="right-rail"><section className="rail-section table-preview"><div className="section-head rail-heading"><div><span className="eyebrow">THE RACE</span><h2>League table</h2></div><button className="round-arrow" onClick={() => setPage('table')} aria-label="View league table">↗</button></div><div className="table-labels"><span>MANAGER</span><span>PTS</span></div>{topThree.map((manager, index) => <div className={`mini-manager ${manager.name === displayName ? 'you' : ''}`} key={manager.uid || manager.name}><span className="rank">{String(index + 1).padStart(2, '0')}</span><span className={`manager-avatar color-${index}`}>{manager.name?.slice(0, 1) || 'M'}</span><span className="manager-name">{manager.name || 'Manager'}{manager.name === displayName && <small>YOU</small>}</span><strong>{manager.points || 0}</strong></div>)}<button className="full-link" onClick={() => setPage('table')}>Full standings <span>→</span></button></section><section className="next-match"><span className="eyebrow">UP NEXT <b>·</b> GW08</span><div className="match-teams"><div><span className="team-crest">N</span><strong>NOR</strong></div><span className="match-vs">VS</span><div><span className="team-crest crest-rust">R</span><strong>RIV</strong></div></div><div className="match-meta"><span>Northside FC <b>v</b> Riverside Rovers</span><span>Sat, 15:00</span></div></section><section className="market-shortcut"><div><span className="eyebrow">TRANSFER ROOM</span><strong>{playersMarketLabel()}</strong><span>Fresh legs, fresh start.</span></div><button onClick={() => setPage('market')} aria-label="Browse transfer market">↗</button></section></aside></div>
  </>
}

function playersMarketLabel() { return 'A few names are moving.' }

function MarketPage({ players, search, setSearch, onBuy }) {
  const [positionFilter, setPositionFilter] = useState('All players')
  const visible = players.filter((player) => positionFilter === 'All players' || player.position === positionFilter)
  return <><div className="page-heading"><div><span className="eyebrow">MAKE YOUR MOVE</span><h1>Transfer market</h1><p>Every great side needs one more signing.</p></div><span className="market-window"><span className="live-dot" /> WINDOW OPEN</span></div><div className="market-toolbar"><label className="search-box"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search players or clubs" /></label><label className="filter-box"><SlidersHorizontal size={16} /><select value={positionFilter} onChange={(event) => setPositionFilter(event.target.value)} aria-label="Filter players by position"><option>All players</option><option>GK</option><option>DEF</option><option>MID</option><option>FWD</option></select><ChevronDown size={15} /></label><span className="results-count">{visible.length} players listed</span></div>{visible.length ? <div className="market-grid">{visible.map((player, index) => <article className="player-card" key={player.id}><div className={`player-card-banner banner-${index % 4}`}><span className="player-position">{player.position}</span><span className="player-number">{String(player.number || '00').padStart(2, '0')}</span><span className="player-card-silhouette">{player.name.split(' ').map((part) => part[0]).join('')}</span><span className="player-club-mark">{player.club?.slice(0, 3).toUpperCase()}</span></div><div className="player-card-body"><span className="card-owner">{player.club || 'Independent'} <span>·</span> {player.ownerName || 'League manager'}</span><h3>{player.name}</h3><div className="player-metrics"><span><small>VALUE</small><strong>{value(player.listedPrice ?? player.value)}</strong></span><span><small>FORM</small><strong className="form-mark">{player.form || '—'}</strong></span><span><small>POINTS</small><strong>{player.points || '0'}</strong></span></div><button className="button-primary card-buy" onClick={() => onBuy(player)}>Sign player <Plus size={16} /></button></div></article>)}</div> : <div className="empty-state"><span className="empty-icon"><Search size={22} /></span><h2>No players on the market</h2><p>Check back soon, or ask a manager to list someone for sale.</p></div>}</>
}

function SellPage({ players, onList }) {
  return <><div className="page-heading"><div><span className="eyebrow">SQUAD MANAGEMENT</span><h1>Sell players</h1><p>List a player and let the league come knocking.</p></div><span className="squad-count"><Users size={16} /> {players.length} in your squad</span></div><div className="sell-list">{players.map((player) => <article className="sell-row" key={player.id}><span className={`sell-shirt shirt-${player.position.toLowerCase()}`}><b>{player.number || '·'}</b></span><div className="sell-player-copy"><strong>{player.name}</strong><span>{player.position} <i>·</i> {player.club}</span></div><span className="sell-points"><small>POINTS</small><strong>{player.points || '—'}</strong></span><span className="sell-value"><small>VALUE</small><strong>{value(player.value)}</strong></span><span className={`listing-status ${player.listed ? 'is-listed' : ''}`}><i />{player.listed ? 'On market' : 'In squad'}</span><button className={`button-small ${player.listed ? 'button-muted' : ''}`} onClick={() => onList(player)}>{player.listed ? 'Remove listing' : 'List for sale'}</button></article>)}{players.length === 0 && <div className="empty-state"><h2>Your squad is empty</h2><p>Pick up a player from the transfer market to get started.</p></div>}</div><div className="tip-strip"><span className="tip-mark">i</span><span>When another manager signs your player, they join their squad and your player is removed from yours.</span></div></>
}

function TablePage({ managers }) {
  const sorted = [...managers].sort((a, b) => Number(b.points || 0) - Number(a.points || 0))
  return <><div className="page-heading"><div><span className="eyebrow">ALL TO PLAY FOR</span><h1>League table</h1><p>One league. Bragging rights for life.</p></div><span className="table-gameweek">GAMEWEEK 08</span></div><div className="standings-table"><div className="standings-head"><span>POS</span><span>MANAGER</span><span>CLUB</span><span>PLAYED</span><span>POINTS</span></div>{sorted.map((manager, index) => <div className={`standing-row ${index === 0 ? 'first-place' : ''}`} key={manager.uid || manager.name}><span className="standing-rank">{String(index + 1).padStart(2, '0')}</span><span className="standing-person"><span className={`manager-avatar color-${index % 3}`}>{manager.name?.slice(0, 1) || 'M'}</span><strong>{manager.name || 'Manager'}</strong>{manager.role === 'admin' && <ShieldCheck size={14} />}</span><span className="standing-club">{manager.club || 'Sunday League FC'}</span><span className="standing-played">7</span><strong className="standing-points">{manager.points || 0}<small> pts</small></strong></div>)}</div></>
}

function AdminPage({ players, managers, onSave, onRemove }) {
  return <><div className="page-heading"><div><span className="eyebrow">LEAGUE MANAGEMENT</span><h1>Admin data</h1><p>Add players and maintain your league database.</p></div><span className="admin-badge"><ShieldCheck size={16} /> ADMIN ACCESS</span></div><div className="admin-layout"><section className="admin-form-panel"><div className="admin-panel-head"><span className="admin-icon"><ClipboardList size={18} /></span><div><h2>Add a player</h2><p>New players are added to the league pool.</p></div></div><form className="player-form" onSubmit={onSave}><label>Player name<input name="name" placeholder="e.g. Morgan Hayes" required /></label><div className="form-two"><label>Position<select name="position"><option>GK</option><option>DEF</option><option>MID</option><option>FWD</option></select></label><label>Shirt number<input name="number" type="number" min="1" max="99" placeholder="10" /></label></div><div className="form-two"><label>Club<input name="club" placeholder="e.g. Northside FC" required /></label><label>Value (£m)<input name="value" type="number" min="0" step="0.1" placeholder="8.5" required /></label></div><label>Owner user ID<input name="ownerUid" placeholder="Firebase account UID" required /><small>Find this in Firebase Authentication or use <code>demo</code> in demo mode.</small></label><button className="button-primary admin-submit" type="submit"><Plus size={17} /> Add to league</button></form></section><section className="admin-roster"><div className="admin-roster-head"><div><h2>Player database</h2><p>{players.length} players · {managers.length} managers</p></div><span className="database-tag">LIVE DATA</span></div>{players.map((player) => <div className="database-row" key={player.id}><span className="db-position">{player.position}</span><span className="db-player-name"><strong>{player.name}</strong><small>{player.club} · {value(player.value)}</small></span><button className="icon-button remove-player" aria-label={`Remove ${player.name}`} onClick={() => onRemove(player)}><X size={16} /></button></div>)}</section></div></>
}

export default App