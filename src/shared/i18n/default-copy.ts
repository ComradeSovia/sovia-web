import enUS from "./en-US.json";

export type SharedCopy = typeof enUS;

export function getDefaultSharedCopy(): SharedCopy {
  return enUS;
}
