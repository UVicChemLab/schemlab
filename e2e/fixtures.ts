import { test as base } from "@playwright/test";
import {
  cleanupBaseFixture,
  cleanupPermissionFixture,
  createBaseFixture,
  createPermissionFixture,
  type BaseFixture,
  type PermissionFixture,
} from "./helpers";

/**
 * `baseFx`  - four freshly created role accounts + three test organizations.
 * `permFx`  - `baseFx` plus four rows of every manageable resource kind
 *             (set/type/level/question) covering own/other/org ownership.
 *
 * Every fixture is unique per test and removed afterwards, so the local
 * production-copy data is never modified.
 */
export const test = base.extend<{
  baseFx: BaseFixture;
  permFx: PermissionFixture;
}>({
  baseFx: async ({}, use) => {
    const fx = await createBaseFixture();
    // eslint-disable-next-line react-hooks/rules-of-hooks -- Playwright fixture callback, not React.
    await use(fx);
    await cleanupBaseFixture(fx);
  },
  permFx: async ({}, use) => {
    const fx = await createPermissionFixture();
    // eslint-disable-next-line react-hooks/rules-of-hooks -- Playwright fixture callback, not React.
    await use(fx);
    await cleanupPermissionFixture(fx);
  },
});

export { expect } from "@playwright/test";
