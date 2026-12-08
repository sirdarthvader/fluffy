# fluffy-ts Roadmap

This roadmap is the source of truth for what fluffy-ts is trying to prove, what is intentionally out of scope, and what must be true before each release window.

## Thesis

fluffy-ts demonstrates how a React framework stitches together file-based routing, server rendering, and browser hydration, using Vite as the build and development substrate.

From Phase 3 on, the dev server also exposes how it handles each request. A request runs through named stages and records a trace. During development, a stage can be disabled or replaced.

## Terms

- **Stage**: one named step of a request. The server runs four: discover routes, match route, render, and build document. The browser runs one: hydrate.
- **Trace**: the record of one request. For each stage it holds a short input, a short output, and a duration.
- **Switch**: a query parameter, such as `?fluffy=no-hydrate`, that disables or alters one stage during development.
- **Lab**: an exercise that replaces one built-in stage with your own implementation, then runs it against tests and your app.

## Adding A Stage

A new request stage ships with all three of these, in the same phase:

1. An entry in the trace.
2. A switch that disables or alters it.
3. A lab for implementing it.

Constraints:

- Core records the trace and supports switches and labs. The trace panel and the lab content live in `@fluffy-ts/cli`, not in core.
- Traces, the panel, switches, and labs run in `fluffy dev` only. Production output does not include them.
- The list of stages is fixed. A lab replaces one built-in stage during development. It is not an API for adding stages.
- Core stays small enough to read end to end.

## From-Scratch Boundary

fluffy-ts owns the framework layer:

- file-based routing conventions
- route discovery
- server rendering orchestration
- browser hydration
- development tooling: traces, the trace panel, switches, and labs
- CLI commands
- app scaffolding
- documentation and release cadence

fluffy-ts does not own platform plumbing:

- bundling
- TypeScript transformation
- hot module replacement
- package installation
- React rendering internals
- production hosting infrastructure

For now, Vite is the bundler and development substrate. React and React DOM are the renderer. Node and Express are acceptable server plumbing while the framework interface is still taking shape.

## Roadmap Format

Each phase should keep this shape:

```md
## Phase N: Name

Status: Planned | Active | Complete | Deferred

Released: the version that closed the phase, added once it is Complete.

### Goal

One sentence describing the user-visible capability.

### Success Criteria

- A verifiable outcome.
- Another verifiable outcome.

### In Scope

- Work that belongs in this phase.

### Out Of Scope

- Work that should not be pulled into this phase.

### Pull Requests

1. One pull request, in merge order, small enough to review in one sitting.
2. The last one closes the phase.

### Verification

- Commands, examples, or manual checks that prove the phase works.

### Release Notes

- What changed.
- What someone can try after the tag is published.
```

## Release Cadence

Versions follow the phases. All published packages share one version, and until 1.0.0 it moves like this:

- **Patch** (0.1.0 to 0.1.1): a pull request inside a phase that changes a published package without breaking it.
- **Minor** (0.1.x to 0.2.0): a pull request that breaks something, or the pull request that closes a phase.
- **Major** (1.0.0): only at the Stable Release Window.

npm reads `^0.4.0` as "below 0.5.0". Apps pick up patches automatically and take a minor release only when someone upgrades them. That is why a breaking change never ships as a patch.

Every phase ends with a closing pull request. It marks the phase Complete, fills in its `Released:` line, and carries a minor changeset. Breaking changes inside a phase also bump the minor, so the version that closes Phase N is not always 0.N.0. The `Released:` line is the record.

Phases 2 to 6 are the exception: they shipped together in one pull request and one minor release, 0.3.0. Their pull request lists are the plan that work followed.

Every pull request keeps CI green on its own. When it changes a published package, it carries a changeset: patch, or minor if it breaks something. A breaking changeset starts with `Breaking:` and says what to change.

## Phase 1: First Working Vertical Slice

Status: Complete

Released: 0.1.0

### Goal

A developer can scaffold a fluffy-ts app, run it locally, render a file-based route on the server, and hydrate it in the browser.

### Success Criteria

- `@fluffy-ts/create-app` creates an app with `src/pages/index.tsx`.
- The generated app installs and runs with documented commands.
- `fluffy dev` starts the development server.
- Files in `src/pages` are discovered as routes.
- The root route renders HTML on the server.
- The client hydrates the server-rendered route without replacing the app contract.
- The README explains the thesis, package layout, phase 1 status, and non-goals.

### In Scope

- Keep the existing package split: `@fluffy-ts/core`, `@fluffy-ts/cli`, and `@fluffy-ts/create-app`.
- Use Vite middleware for development.
- Use file-based routing through a `src/pages` convention.
- Support one server-rendered React route end to end.
- Keep the route module interface small.
- Document the working path from scaffold to local dev server.
- Keep `examples/minimal` as the permanent fixture for Phase 1 behavior.

### Out Of Scope

- React Server Components
- static site generation
- image optimization
- API routes
- nested layouts
- metadata conventions
- deployment adapters
- custom bundling
- framework plugins
- production performance work beyond the basic SSR path

### Verification

- `pnpm build`
- `pnpm typecheck`
- `pnpm smoke:example`
- Create a fresh app with `@fluffy-ts/create-app`.
- Run the generated app with `fluffy dev`.
- Open the app in a browser and confirm the route is server-rendered and hydrated.

### Release Notes

- Tag this phase once the scaffold, CLI, SSR route, hydration path, and README are all true.
- The write-up should explain the route discovery, SSR, and hydration pipeline as one connected flow.

## Phase 2: Cleanup And Route Params

Status: Complete

Released: 0.3.0

### Goal

Core contains only code that runs, pages receive their route params, and new apps depend on the current framework versions.

### Success Criteria

- Every source file in `packages/core/src` is imported by a published entry point.
- `@fluffy-ts/core` no longer depends on `react-router-dom`.
- `FluffyTsConfig` accepts only options the dev server reads.
- The server and the browser entry import one shared route matcher.
- A page at `src/pages/blog/[slug].tsx` receives `params.slug` on the server and in the browser, and hydrates without a mismatch warning.
- A freshly scaffolded app depends on the current versions of `@fluffy-ts/core` and `@fluffy-ts/cli`.

### In Scope

- This roadmap rewrite, before any code changes.
- Removing prototype files that nothing imports, and the dependencies only they use.
- Removing the config options that are accepted and ignored: `staticDir` and `ssr`.
- One route matcher module that runs in Node and in the browser, and returns params.
- Passing params to page components.
- Keeping scaffolded dependency versions in step with releases.

### Out Of Scope

- Splitting the request handler into stages (Phase 3).
- Any trace, panel, switch, or lab.
- Server data loading (Phase 7).
- Other scaffold template changes, such as its Tailwind and ESLint options.

### Pull Requests

1. Rewrite the roadmap around the new thesis. Docs only.
2. Remove the unused prototype files (`route-config.ts`, `router.tsx`, `server/vite/dev-server.ts`, `client-hydration.tsx`, `entry-client.tsx`), the unused core `vite.config.ts`, the unused `FluffyTsRouterProps` type, and the `react-router-dom` dependencies.
3. Remove the ignored `staticDir` and `ssr` config options. Breaking, so it ships as a minor release.
4. Share one route matcher between the server and the browser entry, and make it return params.
5. Pass route params to page components on the server and in the browser. Add a `blog/[slug].tsx` page to `examples/minimal`.
6. Scaffold apps with the current framework versions, and add a test that fails when the template falls behind.
7. Close Phase 2: mark it Complete, fill in its `Released:` line, and ship a minor release.

### Verification

- `pnpm build`, `pnpm typecheck`, `pnpm lint`, and `pnpm test`
- `pnpm smoke:example` checks that `/blog/hello` server-renders `hello`.
- Scaffold a fresh app and confirm its `package.json` asks for the current framework versions.

### Release Notes

- Pages receive `params` for dynamic segments.
- New apps start on the current framework, so they get the routing and trailing-slash fixes from 0.0.4 and 0.0.5.
- Core is smaller and no longer installs `react-router-dom`.

## Phase 3: Request Stages And Tracing

Status: Complete

Released: 0.3.0

### Goal

A request runs through a fixed list of named stages, and `fluffy dev --trace` prints what each one did.

### Success Criteria

- The dev server's page handler is a small runner that calls four stage functions in order: discover routes, match route, render, and build document.
- The split changes no behavior: every test and the smoke test pass, unedited, before and after it.
- Every page request produces a trace with a short input, a short output, and a duration for each stage.
- `fluffy dev --trace` prints each request's trace in the terminal. Without the flag, terminal output is unchanged.
- Core returns trace data. The CLI formats it.

### In Scope

- One module per stage, small enough to read in a minute.
- The runner and the shape of the trace.
- An `onTrace` option on the dev server.
- The `--trace` CLI flag.

### Out Of Scope

- Showing the trace in the browser (Phase 4).
- Timing the hydrate stage, which runs in the browser (Phase 4).
- Switches and labs.
- Any public API for adding or reordering stages.

### Pull Requests

1. Split the page handler into named stage functions and a runner. No behavior change.
2. Record a trace for each request and expose it through `onTrace`.
3. Add `fluffy dev --trace`.
4. Close Phase 3: mark it Complete, fill in its `Released:` line, and ship a minor release.

### Verification

- `pnpm test` and `pnpm smoke:example` pass before and after PR 1, with no test edits.
- A test requests `/` and asserts that the trace lists the four stages in order.
- Run `fluffy dev --trace` in `examples/minimal`, open `/`, and see one line per stage.

### Release Notes

- Explain a request as a pipeline of stages, using a real trace.

## Phase 4: Trace Panel

Status: Complete

Released: 0.3.0

### Goal

In development, a browser panel steps through the trace of the request that rendered the current page, showing the recorded values and the source of each stage.

### Success Criteria

- In `fluffy dev`, every page has a panel button. The panel shows this request's trace one stage at a time, with Next and Back.
- The browser times hydration and adds it as the last step.
- Each step shows the source of the stage function that ran.
- The panel renders outside the page's React root, so it cannot cause a hydration mismatch.
- The panel lives in `@fluffy-ts/cli`. Core exposes the trace and nothing about how it is shown.

### In Scope

- A development-only way for the browser to read the trace of its own request: the server embeds it in the page as JSON.
- The panel, in `@fluffy-ts/cli`. A new package would need its own npm trusted-publishing setup before its first release.
- The hydrate step.
- Each stage's source, shown in its step.

### Out Of Scope

- Switches and labs.
- Traces of earlier requests. The panel shows the current page only.
- Styling options for the panel.

### Pull Requests

1. Let the browser read its own request's trace during development.
2. Add the panel, with Next and Back through the server stages.
3. Time hydration in the browser and add it as the last step.
4. Show each stage's source code in its step.
5. Close Phase 4: mark it Complete, fill in its `Released:` line, and ship a minor release.

### Verification

- A test fetches a page and reads that request's stages from its embedded trace.
- Open `/` in `examples/minimal`, step through the panel, and confirm five steps with recorded values.
- React reports no hydration warning while the panel is open.

### Release Notes

- Show the panel on a real request, step by step.

## Phase 5: Stage Switches

Status: Complete

Released: 0.3.0

### Goal

In development, a query parameter disables or alters one stage, so its effect on the page is visible.

### Success Criteria

- `?fluffy=no-hydrate`: the page HTML arrives, but the hydration script does not load, so buttons do nothing.
- `?fluffy=no-ssr`: the server sends an empty root, and the browser renders the page with `createRoot`.
- `?fluffy=slow-js`: the hydration script arrives 3 seconds late.
- `?fluffy=mismatch`: the server and the browser render different text, and React reports the mismatch.
- The trace and the panel mark the affected stage and say what to look for.
- An unknown switch returns a message that lists the valid ones.
- Switches only work in `fluffy dev`.

### In Scope

- Reading the switch from the query string, per request.
- The four switches above.
- One short explanation per switch in the panel.

### Out Of Scope

- Several switches in one request.
- Switches for stages that do not exist yet. Each new stage brings its own.

### Pull Requests

1. Read switches from the URL, and add `no-hydrate`.
2. Add `no-ssr`.
3. Add `slow-js`.
4. Add `mismatch`.
5. Close Phase 5: mark it Complete, fill in its `Released:` line, and ship a minor release.

### Verification

- The smoke test requests each switch and checks the HTML: no hydration script for `no-hydrate`, and an empty root for `no-ssr`.
- Open each switch in a browser and confirm the panel explains what changed.

### Release Notes

- One short note per stage on what breaks without it.

## Phase 6: Labs

Status: Complete

Released: 0.3.0

### Goal

A developer replaces one built-in stage with their own implementation, tests it, and runs their app on it.

### Success Criteria

- `fluffy lab match` adds a lab to the app: a file with an empty `matchRoute`, and tests that fail.
- While the lab file exists, `fluffy dev` uses the lab's `matchRoute`, and the trace marks the stage as replaced.
- When the lab's tests pass, the app routes correctly using the lab's code.
- Deleting the lab file returns the app to the built-in stage.
- Every stage from Phases 3 and 4 has a lab: discover routes, match route, render, build document, and hydrate.
- Lab content lives in `@fluffy-ts/cli`. Core only knows how to load a replacement for one of its fixed stages, during development.

### In Scope

- Loading a lab's stage in place of a built-in one, during development.
- The lab starters and their cases, in `@fluffy-ts/cli`.
- A command that adds a lab, and a command that runs its tests.
- One lab per existing stage.

### Out Of Scope

- Replacing stages in production.
- Adding stages or changing their order.
- Grading, progress tracking, or accounts.

### Pull Requests

1. Let `fluffy dev` load a lab's stage in place of a built-in one.
2. Add `fluffy lab match`, with its tests.
3. Add the discover routes lab.
4. Add the render lab.
5. Add the build document lab.
6. Add the hydrate lab.
7. Close Phase 6: mark it Complete, fill in its `Released:` line, and ship a minor release.

### Verification

- In `examples/minimal`, run `fluffy lab match`. Its tests fail, and pages return 404.
- Solve the lab. Its tests pass, and every page routes again.
- Delete the lab file. The trace shows the built-in stage again.

### Release Notes

- Walk through one lab, from empty file to working app.

## Phase 7: Route Data

Status: Planned

### Goal

Pages load server data, hand it to the browser safely, and fail in understandable ways. The new stage ships with its trace entry, switch, and lab.

### Success Criteria

- A page can export `getServerProps`, which receives the route params and the request.
- The data reaches the page as props, on the server and in the browser.
- Data is serialized into the HTML so that text such as `</script>` inside it cannot break the page.
- Hydration reads the serialized data and does not fetch it again.
- Route and data failures return development error pages that name the page and the failing stage.
- The trace has a load data stage between match route and render.
- `?fluffy=no-handoff` leaves the data out of the HTML, so the browser fetches it a second time, and the panel shows the extra request.
- A serializer lab shows, with a failing test, why `</script>` inside JSON is dangerous.

### In Scope

- The `getServerProps` contract and its context.
- Safe serialization into the document.
- A development endpoint that returns a page's data, used by `no-handoff`.
- Development error pages for route and data failures.

### Out Of Scope

- streaming data
- mutations
- client-side data cache
- form actions
- parallel route loading

### Pull Requests

1. Add the load data stage: run `getServerProps` and pass its result to the page on the server.
2. Serialize the data into the HTML, and hydrate with it.
3. Show development error pages for route and data failures.
4. Add the `no-handoff` switch.
5. Add the serializer lab.
6. Close Phase 7: mark it Complete, fill in its `Released:` line, and ship a minor release.

### Verification

- Add a page that reads params and server data.
- Refresh the page and confirm the server HTML contains the result.
- Hydrate the page and confirm it does not fetch the same data again.
- A test puts `</script>` in page data and confirms the page still hydrates.

### Release Notes

- Explain the page module contract and the data handoff from server to browser.

## Phase 8: Production Build

Status: Planned

### Goal

A fluffy-ts app can be built and started in production mode.

### Success Criteria

- `fluffy build` creates server and client output.
- `fluffy start` serves the built app.
- Client assets are loaded from the production build.
- Production output contains no trace, panel, switch, or lab code.
- The build output is documented.

### In Scope

- Vite production build integration.
- Server entry generation or resolution.
- Client asset manifest handling.
- Production start command.
- Deciding whether the build records a trace. The build is not a request stage, so Adding A Stage does not cover it.

### Out Of Scope

- multi-platform deployment adapters
- edge runtime support
- static export
- advanced chunk optimization

### Pull Requests

1. Add `fluffy build` for client and server output.
2. Add `fluffy start`, serving the built app from its asset manifest.
3. Add a test that fails if production output includes development-only code.
4. Close Phase 8: mark it Complete, fill in its `Released:` line, and ship a minor release.

### Verification

- Build a generated app.
- Start the production server.
- Confirm a route renders and hydrates using built assets.

### Release Notes

- Explain the difference between development middleware and production output.

## Stable Release Window

Status: Planned

fluffy-ts can be considered for its first stable release, 1.0.0, when these are true:

- A new user can create an app from scratch using only the README.
- The core route, SSR, hydration, and production build paths are covered by tests or documented verification steps.
- Every request stage has a trace entry, a switch, and a lab.
- The package interfaces are small and documented.
- Non-goals are still explicit.
- Releases are tagged and accompanied by short write-ups.
- The public README describes what works today, not what might work later.

## Standing Non-Goals

These should stay out unless the roadmap is deliberately revised:

- replacing Vite
- competing with Next.js feature-for-feature
- React Server Components
- image optimization
- deployment platform integrations
- large plugin architecture. Labs replace one fixed stage during development. They are not a plugin API.
- broad styling or UI opinions
