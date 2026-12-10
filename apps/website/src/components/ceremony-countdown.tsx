import { useEffect, useState } from "react";
import { ceremonyCountdown } from "@wedding/domain/countdown/ceremony-countdown";

const formatUnit = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function CeremonyCountdown() {
  // Null until mounted: the static page renders a neutral fallback, so there is no hydration mismatch.
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    setNow(new Date());
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  if (now === null) return <p>&nbsp;</p>;

  const state = ceremonyCountdown(now);
  switch (state._tag) {
    case "JustMarried":
      return <p>Just married</p>;
    case "Today":
      return (
        <p>
          Today! {formatUnit(state.hours, "hour")}, {formatUnit(state.minutes, "minute")},{" "}
          {formatUnit(state.seconds, "second")} to go
        </p>
      );
    case "CountingDown":
      return (
        <p>
          {formatUnit(state.days, "day")}, {formatUnit(state.hours, "hour")},{" "}
          {formatUnit(state.minutes, "minute")}, {formatUnit(state.seconds, "second")} to go
        </p>
      );
  }
}
