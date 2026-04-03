"use client";
import React from "react";
import type { AppState, Habit } from "../../lib/typy";
import type { getLvl } from "../../lib/pomocne";
import { getActiveHabits } from "../../lib/pomocne";

interface PrehledProps {
  ld: ReturnType<typeof getLvl>;
  st: AppState;
  orderedCols: Array<{ id: string; title: string; icon: string; cls: string; subtitle: string; color?: string }>;
  habitMap: Map<string, Habit>;
  todayDone: string[];
  todayCount: Record<string, number>;
  isReadonly: boolean;
  seedTestData: () => void;
}

export function Prehled({ ld, st, orderedCols, habitMap, todayDone, todayCount, isReadonly, seedTestData }: PrehledProps) {
  return <div />;
}
