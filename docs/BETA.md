# Running the online beta

Use Node 24 and PostgreSQL. The static edition runs without a database. The online edition serves the same files plus a same-origin API. Only the public dist tree belongs on a static host. Keep the application, database, credentials, private logs, source and test data outside the document root.

## Local setup

Run npm ci. Supply the standard PostgreSQL client environment for a dedicated database and role. Use a private socket or a private network and credentials from the environment. The service creates tables and indexes on startup. It does not create the database.

For a new local cluster on Linux, put PostgreSQL's bin directory on PATH and run the following once from the project directory. Keep .work private and back up the data directory separately. Use an existing local cluster only if intentionally configured for this project.

```sh
mkdir -p .work
mkdir -m 700 .work/sky-socket
initdb -D .work/sky-data --auth=peer --auth-host=reject --encoding=UTF8 --locale=C
pg_ctl -D .work/sky-data -l "$PWD/.work/pg.log" -o "-c listen_addresses='' -k $PWD/.work/sky-socket -p 54983" start
createdb -h "$PWD/.work/sky-socket" -p 54983 sky_hunters
```

For subsequent starts, run pg_isready with the socket and port first. If the private cluster is stopped, repeat only pg_ctl start. Start the server from this directory.

```sh
export PGHOST="$PWD/.work/sky-socket" PGPORT=54983 PGDATABASE=sky_hunters PORT=49173
npm run online
```

The service binds to 127.0.0.1. Open http://127.0.0.1:49173/?beta#wroclaw. Use the same host and port to keep guest progress. Stop the process with Ctrl+C. For this dedicated cluster, pg_ctl -D .work/sky-data stop shuts down the database.

## Docker and Coolify

Build from the repository root with `docker build -t sky-hunters .`. The image runs Node 24 as the unprivileged node user. The production process listens on port 3000 inside the private container network. Keep the port unpublished and expose only the TLS reverse proxy. The local process still binds to loopback by default.

Set `SKY_ORIGIN=https://skyhunters.67projects.app` and provide `PGHOST`, `PGPORT`, `PGUSER`, `PGPASSWORD` and `PGDATABASE` at runtime. Use a separate private PostgreSQL database and keep credentials out of build arguments and Git. The process refuses to start in production without an HTTPS origin. A successful `GET /healthz` checks database connectivity. The proxy handles compression. The server applies the cache rules from `dist/_headers` and revalidates static files with ETags.

Use the Dockerfile build pack on the main branch. For automatic releases use a signed GitHub push webhook scoped to this application. Keep preview deployments disabled and keep the Coolify API token out of GitHub. Verify the deployment commit, health, TLS, and the same-origin ranking API after each release. For a database change, take a fresh backup and check its completion first. Roll back to a known good commit and restore a matching backup if the schema is incompatible.

## Operation

- A player may remain a guest. Registration creates a private random recovery code, shown once. Keep it in a password manager. The database stores a digest. The code grants account access until deletion. There is no email reset. Sessions are HTTP-only cookies with a 30-day lifetime. Logging out revokes the current session.
- Login shows the same account records on a second device. Guest data, old shots, local XP and badges do not merge. A shared device retains its local album after account logout. Deleting the account removes all sessions, account scores and public cards.
- The server binds a round to an account, station, quest and optional UTC day. PostgreSQL enforces one daily reservation per account. The server checks ranges and timing, recalculates points with model.js and accepts one result. Unfinished attempts do not appear in the leaderboard. The seven-day table sums daily results over seven UTC dates. Highest-scoring shots are public through #card=UUID. Regular solo shots only sync the result. Raw image files never reach the API.
- The client still supplies camera movement and elapsed time. These checks do not prove human play. Multiple accounts and automated shots remain possible. Avoid prize pools. Future changes to the renderer or quest keys may alter re-rendered cards.
- Aggregate counters are opt-in. The server stores only UTC day, event name and total. Run the following to inspect them. Counts are approximate and cannot establish unique-player retention. Error totals omit message content.

```sql
SELECT day, event, total FROM sky_stats ORDER BY day DESC, event;
```

## Umami

In Profile → Statistics, opt in to enable production analytics. Previous aggregate-only consent does not enable Umami. The game sends one pageview on load or opt-in and named events for atlas, panorama, start, shot, pass, timeout, repeat and share. Share counts opening the share flow. Only the production origin sends to stats.67projects.app/api/send. The payload omits account identifiers, query strings, hashes and referrer paths. The endpoint receives network metadata including the IP address. No external script runs in the game.

## Verification and release

- Use npm run test:full, python3 scripts/browser-test.py 49173 and node scripts/api-test.cjs. The API suite creates and removes a uniquely named schema. Use a dedicated test database with CREATE privileges. The optional --load flag runs 1,000 simulated accounts on loopback. Never load-test public map or photo providers.
- Set SKY_ORIGIN to the exact public HTTPS origin without a trailing slash. Forward /api/* to the node port on the same origin. Do not cache API traffic. Use a TLS reverse proxy, compressed static delivery with the headers from dist/_headers and a stable origin. Purge changed assets on release or rollback. The preview server uses no-cache.
- Apply trusted edge rate limits for registration, login and API calls. For HTTPS, configure the trusted reverse proxy to overwrite X-Real-IP with one validated client address on every API request. Never pass the incoming header through. Missing or malformed addresses return HTTP 400. Direct local HTTP ignores this header. Players sharing a public IP share the per-minute limits of 3,000 API requests, 100 registrations and 60 logins. Keep credentials, request bodies and cookies out of logs. Review the public alias policy, retention and privacy notice for the intended operator before opening registration.
- Use backups and test restoration before upgrades. Verify TLS, headers, cache hit rate, database health, error alerts, expiry, logout, mobile controls and invitation links on the deployed host. Smoke-test the CDN separately from the API. Review third-party map usage and license credits before launch.
