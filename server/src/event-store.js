import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

export function createEventStore(filePath) {
  mkdirSync(dirname(filePath), { recursive: true });
  if (!existsSync(filePath)) {
    writeFileSync(filePath, '[]', { mode: 0o600 });
  }

  const ids = new Set(JSON.parse(readFileSync(filePath, 'utf8')));

  return {
    async has(id) {
      return ids.has(id);
    },
    async add(id) {
      ids.add(id);
      writeFileSync(filePath, JSON.stringify([...ids]), { mode: 0o600 });
    },
    async claim(id) {
      if (ids.has(id)) {
        return false;
      }
      ids.add(id);
      writeFileSync(filePath, JSON.stringify([...ids]), { mode: 0o600 });
      return true;
    },
    async release(id) {
      ids.delete(id);
      writeFileSync(filePath, JSON.stringify([...ids]), { mode: 0o600 });
    }
  };
}
