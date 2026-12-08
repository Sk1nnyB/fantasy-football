import { useState } from "react";
import AccountModal from "./components/AccountModal";
import PlayerDetailModal from "./components/PlayerDetailModal";
import Sidebar from "./components/Sidebar";
import Topbar from "./components/Topbar";
import AuthPage from "./pages/AuthPage";
import HomePage from "./pages/home/HomePage";
import MarketPage from "./pages/market/MarketPage";
import TablePage from "./pages/table/TablePage";
import AdminPage from "./pages/admin/AdminPage";
import RulesPage from "./pages/rules/RulesPage";
import { isFirebaseConfigured } from "./lib/firebase";
import { STARTING_BUDGET } from "./constants/league";
import useAuth from "./hooks/useAuth";
import useLeagueData from "./hooks/useLeagueData";
import useTransfers from "./hooks/useTransfers";
import useAdminActions from "./hooks/useAdminActions";
import useNotice from "./hooks/useNotice";
import useTheme from "./hooks/useTheme";
import { getActiveWeek, getMarketStatus } from "./domain/season";
import { getMarketPlayers, getOwnedPlayers, getSquadValue, searchPlayers } from "./domain/players";
import { getManagerTotalPoints, getManagerWeekPoints } from "./domain/scoring";
import { buildDemoProfile, DEMO_USER } from "./domain/profile";
import { getNotifications } from "./domain/notifications";
import useNotificationState from "./hooks/useNotificationState";

export default function App() {
  const {
    user,
    profile,
    setProfile,
    authReady,
    authError,
    signIn,
    signUp,
    logOut,
    updateManagerProfile,
  } = useAuth();
  const { players, setPlayers, managers, dataError, playersLoaded } = useLeagueData(user);
  const { notice, announce } = useNotice();
  const { theme, setTheme } = useTheme();
  const [page, setPage] = useState("home");
  const [authMode, setAuthMode] = useState("login");
  const [demoMode, setDemoMode] = useState(false);
  const [mobileNav, setMobileNav] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [showAccountModal, setShowAccountModal] = useState(false);

  const marketStatus = getMarketStatus();
  const activeWeek = getActiveWeek(marketStatus);
  const effectiveUser = user || (demoMode ? DEMO_USER : null);
  const displayName =
    profile?.name || effectiveUser?.displayName || effectiveUser?.email?.split("@")[0] || "Manager";
  const isAdmin = profile?.role === "admin";
  const budget = profile?.budget ?? STARTING_BUDGET;
  const owned = getOwnedPlayers(players, effectiveUser?.uid, profile?.squad);
  const marketPlayers = getMarketPlayers(players, effectiveUser?.uid, profile?.squad);
  const weeklyPoints = getManagerWeekPoints(
    players,
    { squad: profile?.squad || {}, playerHistory: profile?.playerHistory || {} },
    activeWeek,
  );
  const scoredManagers = managers.map((manager) => ({
    ...manager,
    points: getManagerTotalPoints(manager, players, marketStatus.currentWeek || 0),
  }));

  const { buyPlayer, sellPlayer, swapPlayers } = useTransfers({
    user: effectiveUser,
    profile,
    setProfile,
    demoMode,
    owned,
    players,
    setPlayers,
    notify: announce,
    marketStatus,
  });
  const { addPlayer, removePlayer, updatePlayerForWeek, updateFunFact } = useAdminActions({
    managers,
    setPlayers,
    notify: announce,
  });

  const allNotifications = getNotifications({
    players,
    owned,
    manager: profile,
    marketStatus,
  });
  const {
    notifications,
    unreadIds,
    markAllRead,
    clear: clearNotification,
  } = useNotificationState(effectiveUser?.uid, allNotifications, playersLoaded && Boolean(profile));

  const enterDemo = () => {
    setDemoMode(true);
    setProfile(buildDemoProfile(players, profile?.formation));
  };

  const handleAuth = async (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    try {
      if (authMode === "signup") await signUp(String(form.get("name")).trim(), email, password);
      else await signIn(email, password);
    } catch (error) {
      announce(error.message.replace("Firebase: ", ""));
    }
  };

  const leave = async () => {
    if (user) await logOut();
    setDemoMode(false);
    setPage("home");
  };

  const changePage = (nextPage) => {
    setPage(nextPage);
    setMobileNav(false);
    setSearch("");
  };

  /** Follow a notification to the page or player it is about. */
  const openNotification = ({ action }) => {
    if (!action) return;
    if ("page" in action) changePage(action.page);
    else setSelectedPlayer(players.find((player) => player.id === action.playerId) ?? null);
  };

  if (!authReady) {
    return (
      <div className="loading-screen">
        <span className="crest">SL</span>
        <span>Opening the dressing room...</span>
      </div>
    );
  }
  if (!effectiveUser) {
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
  }

  // Only admins see the admin page; anyone else gets their pitch.
  const visiblePage = page === "admin" && !isAdmin ? "home" : page;
  const toast = notice || dataError || authError;

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <Sidebar
          page={page}
          isAdmin={isAdmin}
          displayName={displayName}
          photoURL={profile?.photoURL}
          marketPlayerCount={marketPlayers.length}
          onChangePage={changePage}
          onAccountClick={() => setShowAccountModal(true)}
        />
      </aside>
      {mobileNav && (
        <button
          className="mobile-scrim"
          aria-label="Close navigation"
          onClick={() => setMobileNav(false)}
        />
      )}
      <main className="main-area">
        <Topbar
          page={page}
          marketStatus={marketStatus}
          onOpenMenu={() => setMobileNav(true)}
          notifications={{
            notifications,
            unreadIds,
            onMarkAllRead: markAllRead,
            onSelect: openNotification,
            onClear: clearNotification,
          }}
        />
        <div className="page-content">
          {visiblePage === "home" && (
            <HomePage
              owned={owned}
              managers={scoredManagers}
              budget={budget}
              week={marketStatus.currentWeek}
              seasonStatus={marketStatus}
              weeklyPoints={weeklyPoints}
              displayName={displayName}
              teamValue={getSquadValue(owned)}
              setPage={changePage}
              formation={profile?.formation}
              lineupOrder={profile?.lineupOrder}
              onFormationChange={(formation) => updateManagerProfile({ formation })}
              onLineupChange={(lineupOrder) => updateManagerProfile({ lineupOrder })}
              onSelectPlayer={setSelectedPlayer}
            />
          )}
          {visiblePage === "market" && (
            <MarketPage
              players={searchPlayers(marketPlayers, search)}
              managers={managers}
              owned={owned}
              squad={profile?.squad || {}}
              budget={budget}
              search={search}
              setSearch={setSearch}
              onBuy={buyPlayer}
              onSell={sellPlayer}
              onSwap={swapPlayers}
              marketStatus={marketStatus}
              weeklyTransfer={profile?.weeklyTransfer || null}
              onSelectPlayer={setSelectedPlayer}
            />
          )}
          {visiblePage === "table" && (
            <TablePage
              players={players}
              managers={scoredManagers}
              week={marketStatus.currentWeek}
            />
          )}
          {visiblePage === "how" && <RulesPage />}
          {visiblePage === "admin" && (
            <AdminPage
              players={players}
              managers={managers}
              onAdd={addPlayer}
              onRemove={removePlayer}
              onUpdateWeek={updatePlayerForWeek}
              onUpdateFunFact={updateFunFact}
              week={activeWeek}
            />
          )}
        </div>
        {toast && (
          <div className="toast-note" role="status">
            {toast}
          </div>
        )}
        <PlayerDetailModal
          player={
            selectedPlayer && (players.find((p) => p.id === selectedPlayer.id) ?? selectedPlayer)
          }
          managers={managers}
          acquisition={selectedPlayer ? (profile?.squad?.[selectedPlayer.id] ?? null) : null}
          onClose={() => setSelectedPlayer(null)}
        />
        <AccountModal
          open={showAccountModal}
          onClose={() => setShowAccountModal(false)}
          displayName={displayName}
          clubName={profile?.club || ""}
          onSave={async (updates) => {
            await updateManagerProfile(updates);
            announce("Settings saved");
          }}
          onLogout={leave}
          theme={theme}
          onThemeChange={setTheme}
        />
      </main>
    </div>
  );
}
