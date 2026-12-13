import { useLocation, useRouter, type HistoryState } from "@tanstack/react-router";
import * as Schema from "effect/Schema";

const isOpenedFromList = Schema.is(Schema.Struct({ sheetFromList: Schema.Literal(true) }));

export const sheetOpenedFromList = { sheetFromList: true } as HistoryState;

export function useDismissSheet(fallback: () => void | Promise<void>) {
  const router = useRouter();
  const fromList = useLocation({ select: (location) => isOpenedFromList(location.state) });
  const dismiss = () => {
    if (fromList) router.history.back();
    else void fallback();
  };
  return { fromList, dismiss };
}
