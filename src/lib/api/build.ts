import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { connection } from "next/server";

/**
 * THE API DOES NOT DECIDE WHETHER THE SITE DEPLOYS (2026-12-10). Pages are
 * baked from the API while the site builds, and on 2026-12-10 the API answered
 * 500 to every public read, so the whole deploy failed ("Failed to collect page
 * data for /[locale]/comics/[slug]"). These two guards keep a deploy going
 * through an outage without caching anything empty or wrong. Each says what it
 * skipped in the build log.
 *
 * Server code only: pages, layouts, server components, the sitemap.
 */

const why = (e: unknown) => (e instanceof Error ? e.message : String(e));

/**
 * A detail page's paths (`generateStaticParams`). When the API can't be read,
 * none are baked. `dynamicParams` is on, so each page is made on its first
 * visit and cached for its `revalidate`, like a page added after the deploy.
 */
export async function pathsOrNone<T>(what: string, read: () => Promise<readonly T[]>): Promise<T[]> {
  try {
    return [...(await read())];
  } catch (e) {
    console.warn(`[build] ${what}: the API could not be read (${why(e)}). No pages baked; each renders on its first visit.`);
    return [];
  }
}

/**
 * A read a page renders from. While the site builds, a failure hands the page
 * to request time (`connection()`): it is not baked, and each visit renders it
 * with live data until the next deploy bakes it again. At any other time the
 * error is thrown as it always was, so a revalidation that fails keeps the
 * page already cached.
 */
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
