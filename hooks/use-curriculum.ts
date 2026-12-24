'use client';

import { useMemo, useSyncExternalStore } from 'react';
import { SUBJECTS } from '@/lib/data/subjects';
import {
  CustomCurriculumStore,
  mergeSubjectsWithCustom,
} from '@/lib/services/curriculum-repository';

const STORAGE_KEY = 'lgs7_custom_curriculum_v1';
const EMPTY_STORE: CustomCurriculumStore = { topics: [], outcomes: [] };
const listeners = new Set<() => void>();

let cachedRaw: string | null = null;
let cachedParsed: CustomCurriculumStore = EMPTY_STORE;

function emitChange() {
  listeners.forEach((listener) => listener());
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      callback();
    }
  };
  window.addEventListener('storage', handleStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener('storage', handleStorage);
  };
}

function getSnapshot(): CustomCurriculumStore {
  if (typeof window === 'undefined') return EMPTY_STORE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === cachedRaw) return cachedParsed;
    cachedRaw = raw;
    if (!raw) {
      cachedParsed = EMPTY_STORE;
      return cachedParsed;
    }
    const parsed = JSON.parse(raw) as Partial<CustomCurriculumStore>;
    cachedParsed = {
      topics: Array.isArray(parsed.topics) ? parsed.topics : [],
      outcomes: Array.isArray(parsed.outcomes) ? parsed.outcomes : [],
    };
    return cachedParsed;
  } catch {
    return EMPTY_STORE;
  }
}

function getServerSnapshot(): CustomCurriculumStore {
  return EMPTY_STORE;
}

export function notifyCurriculumChanged() {
  cachedRaw = null;
  emitChange();
}

export function useCurriculum() {
  const customStore = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const subjects = useMemo(
    () => mergeSubjectsWithCustom(SUBJECTS, customStore),
    [customStore]
  );

  const stats = useMemo(
    () =>
      subjects.reduce(
        (acc, subject) => ({
          subjects: acc.subjects + 1,
          units: acc.units + subject.unitCount,
          topics: acc.topics + subject.topicCount,
          outcomes: acc.outcomes + subject.outcomeCount,
        }),
        { subjects: 0, units: 0, topics: 0, outcomes: 0 }
      ),
    [subjects]
  );

  return {
    subjects,
    customStore,
    stats,
    refresh: notifyCurriculumChanged,
  };
}
