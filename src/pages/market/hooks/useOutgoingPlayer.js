import { useState } from "react";

export default function useOutgoingPlayer(owned) {
  const [outgoingId, setOutgoingId] = useState("");
  const outgoingPlayer = owned.find((player) => player.id === outgoingId);
  return { outgoingId, setOutgoingId, outgoingPlayer };
}
