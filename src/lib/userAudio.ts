// Мұғалім немесе оқушы өзі қосқан аудио жазбалар — тек осы құрылғыда (IndexedDB) сақталады,
// ешқайда жіберілмейді.

const DB_NAME = 'ulttyq-auen';
const STORE = 'audio';

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB жоқ'));
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await openDb();
  return new Promise<T>((resolve, reject) => {
    const r = fn(db.transaction(STORE, mode).objectStore(STORE));
    r.onsuccess = () => resolve(r.result as T);
    r.onerror = () => reject(r.error);
  }).finally(() => db.close());
}

export interface UserAudio {
  blob: Blob;
  name: string;
  added: number;
}

export const getUserAudio = (key: string) => tx<UserAudio | undefined>('readonly', (s) => s.get(key)).catch(() => undefined);
export const putUserAudio = (key: string, v: UserAudio) => tx<IDBValidKey>('readwrite', (s) => s.put(v, key));
export const deleteUserAudio = (key: string) => tx<undefined>('readwrite', (s) => s.delete(key));

export const USER_AUDIO_MAX = 40 * 1024 * 1024;
