import { ShieldCheck } from "lucide-react";
import AddPlayerForm from "./components/AddPlayerForm";
import BulkUpdatePanel from "./components/BulkUpdatePanel";
import PlayerDatabase from "./components/PlayerDatabase";
import EndSeasonPanel from "./components/EndSeasonPanel";
import "./admin.css";

export default function AdminPage({
  players,
  managers,
  onAdd,
  onRemove,
  onUpdateWeek,
  onUpdateFunFact,
  week,
  endOfSeason,
}) {
  return (
    <>
      <div className="page-heading">
        <div>
          <span className="eyebrow">LEAGUE MANAGEMENT</span>
          <h1>Admin data</h1>
          <p>Add the shared player pool and enter each week's values and points.</p>
        </div>
        <span className="admin-badge">
          <ShieldCheck size={16} /> ADMIN ACCESS
        </span>
      </div>
      <div className="admin-layout">
        <AddPlayerForm week={week} onAdd={onAdd} />
        <BulkUpdatePanel players={players} week={week} onUpdateWeek={onUpdateWeek} />
        <PlayerDatabase
          players={players}
          managers={managers}
          week={week}
          onRemove={onRemove}
          onUpdateWeek={onUpdateWeek}
          onUpdateFunFact={onUpdateFunFact}
        />
        <EndSeasonPanel {...endOfSeason} />
      </div>
    </>
  );
}
