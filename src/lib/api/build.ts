import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { connection } from "next/server";

const why = (e: unknown) => (e instanceof Error ? e.message : String(e));

export async function pathsOrNone<T>(what: string, read: () => Promise<readonly T[]>): Promise<T[]> {
  try {
    return [...(await read())];
  } catch (e) {
    console.warn(`[build] ${what}: the API could not be read (${why(e)}). No pages baked; each renders on its first visit.`);
    return [];
  }
}

export async function orOnRequest<T>(what: string, read: () => Promise<T>): Promise<T> {
  try {
    return await read();
  } catch (e) {
    if (process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) {
      console.warn(`[build] ${what}: the API could not be read (${why(e)}). Not baked; it renders on request.`);
      await connection();
    }
    throw e;
  }
}
