import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type { RoundRecord } from '../game/round';

interface Schema extends DBSchema {
  rounds: {
    key: number;
    value: RoundRecord;
    indexes: { startedAt: number; position: string };
  };
}

let connection: Promise<IDBPDatabase<Schema>> | undefined;

function db(): Promise<IDBPDatabase<Schema>> {
  connection ??= openDB<Schema>('stone-recall', 1, {
    // For later schema changes: raise the version and add `if (oldVersion < n)` steps.
    upgrade(database, oldVersion) {
      if (oldVersion < 1) {
        const rounds = database.createObjectStore('rounds', { keyPath: 'id', autoIncrement: true });
        rounds.createIndex('startedAt', 'startedAt');
        rounds.createIndex('position', 'position');
      }
    },
    // Let a newer app version in another tab upgrade the database.
    blocking(_current, _blocked, event) {
      (event.target as IDBDatabase).close();
      connection = undefined;
    },
    terminated() {
      connection = undefined;
    },
  }).catch((error: unknown) => {
    connection = undefined;
    throw error;
  });
  return connection;
}

let lastSave: Promise<unknown> = Promise.resolve();

export function saveRound(round: RoundRecord): Promise<number> {
  const save = db().then((database) => database.add('rounds', round));
  lastSave = Promise.allSettled([lastSave, save]);
  return save;
}

/** Resolves once every save started so far has finished, successfully or not. */
export const savesSettled = (): Promise<unknown> => lastSave;

/** All rounds from oldest to newest. */
export async function loadRounds(): Promise<RoundRecord[]> {
  return (await db()).getAllFromIndex('rounds', 'startedAt');
}

export async function countRounds(): Promise<number> {
  return (await db()).count('rounds');
}
