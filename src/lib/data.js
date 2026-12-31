let arenaPromise = null;
let oppPromise = null;

export function loadArenaProblems() {
  if (!arenaPromise) {
    arenaPromise = import("virtual:arena-problems")
      .then((mod) => (Array.isArray(mod.ARENA_PROBLEMS) ? mod.ARENA_PROBLEMS : []))
      .catch(() => []);
  }
  return arenaPromise;
}

export function loadFallbackOpportunities() {
  if (!oppPromise) {
    oppPromise = import("virtual:opportunities-data")
      .then((mod) => ({
        hackathons: Array.isArray(mod.OPP_HACKATHONS) ? mod.OPP_HACKATHONS : [],
        jobs: Array.isArray(mod.OPP_JOBS) ? mod.OPP_JOBS : [],
      }))
      .catch(() => ({ hackathons: [], jobs: [] }));
  }
  return oppPromise;
}
