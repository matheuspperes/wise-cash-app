# Current Stack Inventory

## Runtime and Framework
- Runtime: Node.js 20+
- Framework: Next.js 15.x
- UI runtime: React 18

## Testing
- Test runner: Vitest (`npm test`, `npm run test:watch`)
- IndexedDB in tests: fake-indexeddb
- Tests colocated as `lib/**/*.test.ts`

## Package Management
- Official non-Python manager: npm
- Lockfile: package-lock.json

## Optional Python Context
- Python manager policy: uv (for Python projects)

## Key Constraints
- Automated unit tests required for lib/ logic (Vitest + fake-indexeddb); UI validated manually; E2E out of scope
- Repository-first recommendation
- Re-evaluation every 6 months or major stack change
