import { useCallback, useEffect, useRef, useState } from "react";

/** A short-lived status message, cleared after `duration` ms. */
export default function useNotice(duration = 3500) {
  const [notice, setNotice] = useState("");
  const timer = useRef(null);

  const announce = useCallback(
    (message) => {
      window.clearTimeout(timer.current);
      setNotice(message);
      timer.current = window.setTimeout(() => setNotice(""), duration);
    },
    [duration],
  );

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return { notice, announce };
}
