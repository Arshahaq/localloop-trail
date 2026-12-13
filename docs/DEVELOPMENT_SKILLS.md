# Development Skills and Tooling — LocalLoop

Status as of 12 Dec 2026, from inspecting the build environment (Phase 0).
Nothing is listed as installed unless it was verified in the environment.

## Environment inspected

| Item | Finding |
|---|---|
| Repository | Empty workspace, not a git repo. Greenfield build, no migration concerns. |
| Node / npm | Node 22.23.5, npm 10.9.9 |
| Git | 2.43.0 |
| Package registry | npmjs.org reachable |
| Playwright | `playwright` 1.63.0 and `@playwright/mcp` 0.0.68 installed globally |
| Browsers | Chromium preinstalled in `/opt/pw-browsers`; `google-chrome` 158 present. `npx playwright install` is blocked (cdn.playwright.dev not allowed), so tests must use the preinstalled browsers. |
| PostgreSQL | v16 binaries and `psql` present, so SQL migrations and RLS can be validated locally. Docker is installed but its daemon is not running. |
| Supabase | No project, URL or keys available. No `supabase` CLI. |
| Blocked hosts | `images.unsplash.com`, `upload.wikimedia.org`, `tile.openstreetmap.org` return 403 from this sandbox. |

## Skills already available (verified)

| Skill | Location | Use in this project |
|---|---|---|
| frontend-design | `/mnt/skills/public/frontend-design` (read in full) | Design plan before UI code: tokens, type, layout, anti-template review. Applied together with the palette in the project brief, which takes priority. |
| Playwright (library + MCP) | global npm | E2E tests, screenshots, console and network checks. |
| file-reading, pdf, docx, xlsx, pptx | `/mnt/skills/public` | Not needed for the app itself. |

## Skills requested but NOT installed

None of these exist in the environment. I did not attempt to install them, and they are not claimed as installed.

| Requested skill | Status | Substitute |
|---|---|---|
| Vercel Web Interface Guidelines | Not installed | Manual review against the published guidelines |
| Vercel React Best Practices | Not installed | `eslint-plugin-react-hooks`, code review |
| Vercel Composition Patterns | Not installed | Manual review |
| Taste Skill (anti-AI-slop) | Not installed | `frontend-design` anti-template checklist |
| Framer DESIGN.md | Not installed | Own `docs/DESIGN_SYSTEM.md` |
| UI/UX Pro Max | Not installed | `frontend-design` |
| Playwright CLI skill | Not installed | Playwright npm package directly |
| Accessibility / WCAG audit | Not installed | `@axe-core/playwright` inside the E2E suite |
| SEO | Not installed | Manual meta tags, semantic HTML |
| React + TypeScript best practices | Not installed | `typescript-eslint`, strict `tsconfig` |
| Supabase development | Not installed | Official docs, local Postgres for RLS tests |
| Web security | Not installed | Manual RLS review, input validation with zod |
| Performance | Not installed | Vite bundle analysis, Lighthouse if available |
| Responsive design | Not installed | Playwright viewport tests |
| Motion design | Not installed | Framer Motion with reduced-motion support |
| Git / GitHub workflows | Not installed | `git` CLI |

If you want any of these installed as real skills, they need to be added through your Claude Code marketplace on your machine. I can't verify publishers or run marketplace installs from this sandbox.
