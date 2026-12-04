import { readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { NextResponse } from 'next/server';

// ============================================================
// Huella de la compilación del frontend.
//
// El cliente la consulta cada pocos minutos y la compara con la que vio al
// abrir la página. Si cambió, muestra el aviso de «versión nueva».
//
// Se deriva de la fecha de modificación y la cantidad de archivos fuente
// (app, components, lib, content). En `next dev` (el modo de producción de
// este despliegue) cambia al guardar cualquier archivo; en un build de Docker
// el código fuente no existe en runtime y devuelve `null`, y el cliente usa
// la versión de `/api/system/meta` como respaldo.
// ============================================================

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const SOURCE_DIRS = ['app', 'components', 'lib', 'content', 'public'];
const SOURCE_EXT = /\.(?:ts|tsx|js|jsx|css)$/;
const CACHE_MS = 15_000;

type Acc = { newest: number; count: number };

let cached: { stamp: string | null; at: number } | null = null;

async function scan(dir: string, acc: Acc): Promise<void> {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  await Promise.all(
    entries.map(async (entry) => {
      if (entry.name.startsWith('.') || entry.name === 'node_modules') return;
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        await scan(full, acc);
        return;
      }
      if (!SOURCE_EXT.test(entry.name)) return;
      try {
        const info = await stat(full);
        acc.count += 1;
        if (info.mtimeMs > acc.newest) acc.newest = info.mtimeMs;
      } catch {
        // Archivo que desapareció mientras se recorría: se ignora.
      }
    }),
  );
}

async function computeStamp(): Promise<string | null> {
  try {
    const acc: Acc = { newest: 0, count: 0 };
    for (const dir of SOURCE_DIRS) {
      await scan(join(process.cwd(), dir), acc);
    }
    return acc.count > 0 ? `${acc.count}-${Math.round(acc.newest)}` : null;
  } catch {
    return null;
  }
}

export async function GET() {
  const now = Date.now();
  if (!cached || now - cached.at > CACHE_MS) {
    cached = { stamp: await computeStamp(), at: now };
  }
  return NextResponse.json(
    { stamp: cached.stamp },
    { headers: { 'cache-control': 'no-store, must-revalidate' } },
  );
}
