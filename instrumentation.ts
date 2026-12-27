// Next's start-up hook. A server with an engine of its own and no ONTOLOGY_PLATFORM does not
// start: the error thrown here ends the process, naming the setting. Sectors named in
// ONTOLOGY_SEED_SECTORS (or in the ONTOLOGY_SEED_ENV_FILE file) are then seeded in the
// background, in this process and with no token (lib/host/seed-start.ts says as whom): the
// start never waits for them, and never fails because of them.

export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { ownPlatform } = await import("@/lib/host/env");
  ownPlatform();
  if (process.env.ONTOLOGY_SEED_SECTORS || process.env.ONTOLOGY_SEED_ENV_FILE) {
    void import("@/lib/host/seed-start")
      .then(({ seedAtStart }) => seedAtStart())
      .catch((error: unknown) => console.log(`[seed] seeding did not start: ${String(error)}`));
  }
}
