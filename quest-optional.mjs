// Optional modules of the parallel quest workstreams.
//
// The journey shell imports them through "@quest-optional/<name>". While a workstream has not
// landed, the alias points at the typed stand-in in components/quest/journey/optional/, so
// build, typecheck and tests keep working. Once the real file exists, the alias points there.
// next.config.ts (webpack and Turbopack) and vitest.config.mts share this list.

import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));

/** alias name -> where the real module lives, without extension. */
const REAL = {
  "castle-missions": "components/quest/castle/missions",
  "harbor-missions": "components/quest/harbor/missions",
  "mine-missions": "components/quest/mine/missions",
  registry: "lib/quest/registry",
  "destiny-altar": "components/quest/destiny/destiny-altar",
};

const EXTENSIONS = [".ts", ".tsx", "/index.ts", "/index.tsx"];

/** Project-relative path (forward slashes) of the module to use for each alias. */
function resolveAll() {
  const out = {};
  for (const [name, real] of Object.entries(REAL)) {
    const found = EXTENSIONS.some((ext) => existsSync(path.join(root, real + ext)));
    out[`@quest-optional/${name}`] = found ? real : `components/quest/journey/optional/${name}`;
  }
  return out;
}

/** For Turbopack's `resolveAlias`: "./"-relative paths. */
export function questOptionalRelative() {
  return Object.fromEntries(Object.entries(resolveAll()).map(([k, v]) => [k, `./${v}`]));
}

/** For webpack and Vite: absolute paths. */
export function questOptionalAbsolute() {
  return Object.fromEntries(Object.entries(resolveAll()).map(([k, v]) => [k, path.join(root, v)]));
}
