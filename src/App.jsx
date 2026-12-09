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
import WeeklyPage from "./pages/weekly/WeeklyPage";
import { isFirebaseConfigured } from "./lib/firebase";
import { CURRENT_SEASON, STARTING_BUDGET } from "./constants/league";
import useAuth from "./hooks/useAuth";
import useLeagueData from "./hooks/useLeagueData";
import useTransfers from "./hooks/useTransfers";
import useAdminActions from "./hooks/useAdminActions";
import useSeasonActions from "./hooks/useSeasonActions";
import useStratagems from "./hooks/useStratagems";
import { getPickWeek, getStratagemSummary, hasUnlimitedTransfers } from "./domain/stratagems";
import { planPicks } from "./domain/lineup";
import { TRIPLE_CAPTAIN } from "./constants/stratagems";
import { isSeasonArchived } from "./domain/seasonArchive";
import useNotice from "./hooks/useNotice";
import useTheme from "./hooks/useTheme";
import { getPlayedWeekCount } from "./domain/season";
import { getGroupMarketStatus } from "./domain/groups";
import { IS_TEST_ENVIRONMENT } from "./constants/environment";
import {
  ACTIVE_GROUP,
  ACTIVE_LEAGUE,
  buildLocalLeague,
  buildLocalProfile,
  LOCAL_USER,
} from "./environments";
import TestEnvironmentBanner from "./components/TestEnvironmentBanner";
import { getMarketPlayers, getOwnedPlayers, getSquadValue, searchPlayers } from "./domain/players";
import { getManagerTotalPoints, getManagerWeekPoints } from "./domain/scoring";
import { getRankMovement } from "./domain/standings";
import { getHonours } from "./domain/achievements";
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
  const { players, setPlayers, managers, setManagers, dataError, playersLoaded } =
    useLeagueData(user);
  const { notice, announce } = useNotice();
  const { theme, setTheme } = useTheme();
  const [page, setPage] = useState("home");
  const [authMode, setAuthMode] = useState("login");
  // The test environment signs you straight in as its test manager.
  const [demoMode, setDemoMode] = useState(IS_TEST_ENVIRONMENT);
  const [lockOverride, setLockOverride] = useState(null);
  const [mobileNav, setMobileNav] = useState(false);
  const [search, setSearch] = useState("");
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [showAccountModal, setShowAccountModal] = useState(false);

  if (demoMode && !user && !profile) setProfile(buildLocalProfile({ players, managers }));

  const marketStatus = getGroupMarketStatus(ACTIVE_GROUP, new Date(), lockOverride);
  const effectiveUser = user || (demoMode ? LOCAL_USER : null);
  const displayName =
    profile?.name || effectiveUser?.displayName || effectiveUser?.email?.split("@")[0] || "Manager";
  const isAdmin = profile?.role === "admin";
  const budget = profile?.budget ?? STARTING_BUDGET;
  const owned = getOwnedPlayers(players, effectiveUser?.uid, profile?.squad);
  const marketPlayers = getMarketPlayers(players, effectiveUser?.uid, profile?.squad);
  const pickWeek = getPickWeek(marketStatus);
  const playedWeeks = getPlayedWeekCount(marketStatus);
  // Captain % uses managers' current captains: the coming week's, or the
  // last week's once the season is over.
  const captainWeek = pickWeek ?? (playedWeeks || null);
  // Your points in the latest week whose game has been played.
  const weeklyPoints = getManagerWeekPoints(players, profile || {}, playedWeeks);
  // Admins enter points for the week just played (on its game day), and can
  // still correct it until the next game; before any game, week 1's prices.
  const adminWeek = Math.max(1, playedWeeks);
  const seasonComplete = marketStatus.phase === "complete";
  // Your own entry uses your live profile, so your squad and its history are
  // current (and present at all in demo mode).
  const myKey = effectiveUser?.uid ?? "";
  const leagueManagers = managers.map((manager) =>
    manager.uid === myKey && profile
      ? {
          ...manager,
          squad: profile.squad,
          playerHistory: profile.playerHistory,
          lineupOrder: profile.lineupOrder,
          captainId: profile.captainId,
          weeklyPicks: profile.weeklyPicks,
          stratagems: profile.stratagems,
          stratagemUses: profile.stratagemUses,
        }
      : manager,
  );
  const scoredManagers = leagueManagers.map((manager) => ({
    ...manager,
    points: getManagerTotalPoints(manager, players, playedWeeks),
  }));
  const movement = getRankMovement(leagueManagers, players, playedWeeks);
  const me = leagueManagers.find((manager) => manager.uid === myKey) ?? {
    uid: myKey,
    name: displayName,
    squad: profile?.squad,
    playerHistory: profile?.playerHistory,
  };
  const myHonours = getHonours(me, leagueManagers, players, {
    weekCount: playedWeeks,
    seasonComplete,
  });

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

  const { playStratagem, stratagemWhen } = useStratagems({
    user: effectiveUser,
    profile,
    setProfile,
    demoMode,
    marketStatus,
    notify: announce,
  });
  const savePicks = (next) => updateManagerProfile(planPicks(profile || {}, pickWeek, next));

  const { saveSeasonResults, resetSeason } = useSeasonActions({
    season: CURRENT_SEASON,
    managers: leagueManagers,
    players,
    weekCount: playedWeeks,
    setManagers,
    setPlayers,
    setProfile,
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
    clearAll: clearAllNotifications,
  } = useNotificationState(effectiveUser?.uid, allNotifications, playersLoaded && Boolean(profile));

  const enterDemo = () => {
    setDemoMode(true);
    setProfile(buildLocalProfile({ players, managers }, profile?.formation));
  };

  /** Test environment: throw away this session's changes. */
  const resetTestData = () => {
    const fresh = buildLocalLeague();
    setPlayers(fresh.players);
    setManagers(fresh.managers);
    setProfile(buildLocalProfile(fresh));
    setLockOverride(null);
    announce("Test data reset to week 4.");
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
          groupName={ACTIVE_GROUP.name}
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
        {IS_TEST_ENVIRONMENT && (
          <TestEnvironmentBanner
            groupName={ACTIVE_GROUP.name}
            currentWeek={marketStatus.currentWeek}
            playedWeeks={playedWeeks}
            locked={marketStatus.locked}
            onToggleLock={() => setLockOverride(!marketStatus.locked)}
            onReset={resetTestData}
          />
        )}
        <Topbar
          leagueName={ACTIVE_LEAGUE.name}
          page={page}
          marketStatus={marketStatus}
          onOpenMenu={() => setMobileNav(true)}
          notifications={{
            notifications,
            unreadIds,
            onMarkAllRead: markAllRead,
            onSelect: openNotification,
            onClear: clearNotification,
            onClearAll: clearAllNotifications,
          }}
        />
        <div className="page-content">
          {visiblePage === "home" && (
            <HomePage
              owned={owned}
              managers={scoredManagers}
              movement={movement}
              honours={myHonours}
              budget={budget}
              week={marketStatus.currentWeek}
              pointsWeek={playedWeeks}
              seasonStatus={marketStatus}
              weeklyPoints={weeklyPoints}
              displayName={displayName}
              teamValue={getSquadValue(owned)}
              setPage={changePage}
              formation={profile?.formation}
              lineupOrder={profile?.lineupOrder}
              onFormationChange={(formation) => savePicks({ formation })}
              onLineupChange={(lineupOrder) => savePicks({ lineupOrder })}
              onSelectPlayer={setSelectedPlayer}
              captainId={profile?.captainId ?? null}
              captainMultiplier={
                pickWeek && profile?.stratagems?.[pickWeek] === TRIPLE_CAPTAIN ? 3 : 2
              }
              onCaptainChange={(captainId) => savePicks({ captainId })}
              pickWeek={pickWeek}
              stratagems={getStratagemSummary(profile, stratagemWhen)}
              onPlayStratagem={playStratagem}
            />
          )}
          {visiblePage === "market" && (
            <MarketPage
              players={searchPlayers(marketPlayers, search)}
              managers={leagueManagers}
              captainWeek={captainWeek}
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
              unlimitedTransfers={hasUnlimitedTransfers(profile, pickWeek)}
              onSelectPlayer={setSelectedPlayer}
            />
          )}
          {visiblePage === "table" && (
            <TablePage
              players={players}
              managers={scoredManagers}
              week={playedWeeks}
              seasonComplete={seasonComplete}
              movement={movement}
              meKey={myKey}
            />
          )}
          {visiblePage === "weekly" && (
            <WeeklyPage
              players={players}
              managers={leagueManagers}
              meKey={myKey}
              weekCount={playedWeeks}
              onSelectPlayer={setSelectedPlayer}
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
              week={adminWeek}
              endOfSeason={{
                season: CURRENT_SEASON,
                seasonComplete,
                archived: isSeasonArchived(managers, CURRENT_SEASON),
                weekCount: playedWeeks,
                onSaveResults: saveSeasonResults,
                onReset: resetSeason,
              }}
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
          managers={leagueManagers}
          captainWeek={captainWeek}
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
