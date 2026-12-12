"use client";

import { createContext, type ReactNode, useContext } from "react";
import type { SharedCopy } from "./copy";

const UnavailableCopyContext = createContext<SharedCopy["unavailable"] | null>(
  null,
);

export function UnavailableCopyProvider({
  copy,
  children,
}: {
  copy: SharedCopy["unavailable"];
  children: ReactNode;
}) {
  return (
    <UnavailableCopyContext value={copy}>{children}</UnavailableCopyContext>
  );
}

export function useUnavailableCopy() {
  return useContext(UnavailableCopyContext);
}
