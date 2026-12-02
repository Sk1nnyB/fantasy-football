import { useState } from "react";
import {
  Bell,
  ChevronDown,
  CircleHelp,
  LogOut,
  Menu,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";
import AuthPage from "./pages/AuthPage";
import HomePage from "./pages/home/HomePage";
import MarketPage from "./pages/market/MarketPage";
import TablePage from "./pages/table/TablePage";
import AdminPage from "./pages/admin/AdminPage";
import HowItWorksPage from "./pages/rules/RulesPage";
import { isFirebaseConfigured } from "./lib/firebase";
import {
  NAV_SECTIONS,
  SEASON_LENGTH_WEEKS,
  SQUAD_SIZE,
  STARTING_BUDGET,
  LEAGUE_NAME,
} from "./constants/league";
import useAuth from "./hooks/useAuth";
import useLeagueActions from "./hooks/useLeagueActions";
import useLeagueData from "./hooks/useLeagueData";
import {
  getManagerTotalPoints,
  getMarketStatus,
  getMarketPlayers,
  getManagerWeekPoints,
  getOwnedPlayers,
  getPageTitle,
  getSquadValue,
  searchPlayers,
} from "./utils/league";

function App() {
  const {
    user,
    profile,
    setProfile,
    authReady,
    authError,
    signIn,
    signUp,
    logOut,
  } = useAuth();
  const { players, setPlayers, managers, dataError } = useLeagueData(user);
  const [page, setPage] = useState("home");
  const [authMode, setAuthMode] = useState("login");
  const [demoMode, setDemoMode] = useState(false);
  const [notice, setNotice] = useState("");
  const [mobileNav, setMobileNav] = useState(false);
  const [search, setSearch] = useState("");
  const marketStatus = getMarketStatus();
  const activeWeek =
    marketStatus.currentWeek ?? marketStatus.nextWeek ?? SEASON_LENGTH_WEEKS;

  const effectiveUser =
    user ||
    (demoMode
      ? { uid: "demo", displayName: "Alex Morgan", email: "alex@SundayLeague" }
      : null);
  const displayName =
    profile?.name ||
    effectiveUser?.displayName ||
    effectiveUser?.email?.split("@")[0] ||
    "Manager";
  const isAdmin = profile?.role === "admin";
  const owned = getOwnedPlayers(players, effectiveUser?.uid, profile?.squad);
  const marketPlayers = getMarketPlayers(
    players,
    effectiveUser?.uid,
    profile?.squad,
  );
  const filteredMarket = searchPlayers(marketPlayers, search);
  const teamValue = getSquadValue(owned);
  const weeklyPoints = getManagerWeekPoints(
    players,
    {
      squad: profile?.squad || {},
      playerHistory: profile?.playerHistory || {},
    },
    activeWeek,
  );
  const scoredManagers = managers.map((manager) => ({
    ...manager,
    points: getManagerTotalPoints(
      manager,
      players,
      marketStatus.currentWeek || 0,
    ),
  }));

  const announce = (message) => {
    setNotice(message);
    window.setTimeout(() => setNotice(""), 3500);
  };
  const {
    buyPlayer,
    swapPlayers,
    addPlayer,
    removePlayer,
    updatePlayerForWeek,
  } = useLeagueActions({
    user: effectiveUser,
    profile,
    setProfile,
    demoMode,
    owned,
    players,
    managers,
    setPlayers,
    notify: announce,
    marketStatus,
  });

  const enterDemo = () => {
    const demoSquad = Object.fromEntries(
      players
        .filter((player) => (player.ownerUids || []).includes("demo"))
        .map((player) => [
          player.id,
          { acquiredWeek: 1, purchasePrice: Number(player.value || 0) },
        ]),
    );
    const spent = Object.values(demoSquad).reduce(
      (total, item) => total + item.purchasePrice,
      0,
    );
    const playerHistory = Object.fromEntries(
      Object.entries(demoSquad).map(([playerId, acquisition]) => [
        playerId,
        [{ ...acquisition, soldWeek: null }],
      ]),
    );
    setDemoMode(true);
    setProfile({
      name: "Alex Morgan",
      role: "member",
      budget: Math.max(0, STARTING_BUDGET - spent),
      squad: demoSquad,
      playerHistory,
    });
  };

  const handleAuth = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    try {
      if (authMode === "signup") {
        const name = String(form.get("name")).trim();
        await signUp(name, email, password);
      } else await signIn(email, password);
    } catch (error) {
      announce(error.message.replace("Firebase: ", ""));
    }
  };

  const leave = async () => {
    if (user) await logOut();
    setDemoMode(false);
    setPage("home");
  };

  const savePlayer = async (event) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const ownerUids = form.getAll("ownerUids").map(String).filter(Boolean);
    const value = Number(form.get("value"));
    const player = {
      name: String(form.get("name")).trim(),
      position: "MID",
      club: String(form.get("club")).trim(),
      number: Number(form.get("number")),
      value,
      ownerUids,
      listed: true,
      listedPrice: value,
      valueHistory: { [activeWeek]: value },
      weeklyPoints: { [activeWeek]: 0 },
    };
    if (!player.name) return;
    const saved = await addPlayer(player);
    if (saved) formElement.reset();
  };

  if (!authReady)
    return (
      <div className="loading-screen">
        <span className="crest">SL</span>
        <span>Opening the dressing room...</span>
      </div>
    );
  if (!effectiveUser)
    return (
      <AuthPage
        mode={authMode}
        setMode={setAuthMode}
        onSubmit={handleAuth}
        onDemo={enterDemo}
        configured={isFirebaseConfigured}
        notice={notice || authError}
      />
    );

  const changePage = (nextPage) => {
    setPage(nextPage);
    setMobileNav(false);
    setSearch("");
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="brand">
          <span className="brand-mark">FL</span>
          <span>
            <strong>{LEAGUE_NAME}</strong>
            <small>Season 1</small>
          </span>
        </div>
        <p className="nav-caption">LEAGUE</p>
        <nav className="main-nav" aria-label="Main navigation">
          {NAV_SECTIONS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`nav-item ${page === id ? "active" : ""}`}
              onClick={() => changePage(id)}
            >
              <Icon size={18} />
              <span>{label}</span>
              {id === "market" && marketPlayers.length > 0 && (
                <span className="nav-count">{marketPlayers.length}</span>
              )}
            </button>
          ))}
          <button
            className={`nav-item ${page === "table" ? "active" : ""}`}
            onClick={() => changePage("table")}
          >
            <Users size={18} />
            <span>League table</span>
          </button>
        </nav>
        <div className="sidebar-bottom">
          {isAdmin && (
            <>
              <p className="nav-caption">MANAGEMENT</p>
              <button
                className={`nav-item ${page === "admin" ? "active" : ""}`}
                onClick={() => changePage("admin")}
              >
                <ShieldCheck size={18} />
                <span>Admin data</span>
              </button>
            </>
          )}
          <div className="sidebar-help">
            <CircleHelp size={17} />
            <span>Need a hand?</span>
            <button aria-label="Help">↗</button>
          </div>
          <button className="account-row" onClick={leave}>
            <span className="avatar">
              {displayName.slice(0, 1).toUpperCase()}
            </span>
            <span className="account-copy">
              <strong>{displayName}</strong>
              <small>{isAdmin ? "League admin" : "Manager"}</small>
            </span>
            <LogOut size={17} />
          </button>
        </div>
      </aside>
      {mobileNav && (
        <button
          className="mobile-scrim"
          aria-label="Close navigation"
          onClick={() => setMobileNav(false)}
        />
      )}
      <main className="main-area">
        <header className="topbar">
          <button
            className="icon-button mobile-menu"
            onClick={() => setMobileNav(true)}
            aria-label="Open navigation"
          >
            <Menu size={20} />
          </button>
          <div className="breadcrumb">
            <span>Friends League</span>
            <span className="crumb-sep">/</span>
            <strong>{getPageTitle(page)}</strong>
          </div>
          <div className="topbar-right">
            <span className="round-pill">
              <span className="live-dot" />{" "}
              {seasonLabel(marketStatus, SEASON_LENGTH_WEEKS)}
            </span>
            <button
              className="icon-button notification-button"
              aria-label="Notifications"
            >
              <Bell size={18} />
              <i />
            </button>
            <span className="top-avatar">
              {displayName.slice(0, 1).toUpperCase()}
            </span>
          </div>
        </header>
        <div className="page-content">
          {page === "home" && (
            <HomePage
              owned={owned}
              managers={scoredManagers}
              budget={profile?.budget ?? STARTING_BUDGET}
              week={marketStatus.currentWeek}
              seasonStatus={marketStatus}
              weeklyPoints={weeklyPoints}
              displayName={displayName}
              teamValue={teamValue}
              setPage={changePage}
            />
          )}
          {page === "market" && (
            <MarketPage
              players={filteredMarket}
              owned={owned}
              squad={profile?.squad || {}}
              budget={profile?.budget ?? STARTING_BUDGET}
              search={search}
              setSearch={setSearch}
              onBuy={buyPlayer}
              onSwap={swapPlayers}
              marketStatus={marketStatus}
            />
          )}
          {page === "table" && (
            <TablePage
              players={players}
              managers={scoredManagers}
              week={marketStatus.currentWeek}
            />
          )}
          {page === "how" && <HowItWorksPage marketStatus={marketStatus} />}
          {page === "admin" && isAdmin && (
            <AdminPage
              players={players}
              managers={managers}
              onSave={savePlayer}
              onRemove={removePlayer}
              onUpdateWeek={updatePlayerForWeek}
              week={activeWeek}
            />
          )}
          {page === "admin" && !isAdmin && (
            <HomePage
              owned={owned}
              managers={managers}
              displayName={displayName}
              teamValue={teamValue}
              setPage={changePage}
            />
          )}
        </div>
        {(notice || dataError || authError) && (
          <div className="toast-note" role="status">
            {notice || dataError || authError}
          </div>
        )}
      </main>
    </div>
  );
}

export default App;

function seasonLabel(status, seasonLength) {
  if (status.phase === "preseason")
    return `Pre-season · Week 1 in ${status.daysUntilStart} days`;
  if (status.phase === "complete") return "Season complete";
  return `Week ${status.currentWeek} / ${seasonLength}`;
}
