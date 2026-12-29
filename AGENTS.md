<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## UI Components

- Use shadcn components for UI work. Reuse an existing component before creating a new one.
- When a needed component is missing, install it with the shadcn CLI (for example, `pnpm dlx shadcn@latest add <component>`).
- Update shadcn components with the shadcn CLI rather than replacing their generated implementation manually.

## Forms

- Always import `Form` from `next/form` and use it instead of a native `<form>` element.
- Always use React's `useActionState` for form submissions. Pass its returned `formAction` to `Form`'s `action` prop, and use its state and pending flag for submission results and pending UI.
- When a form action fails, preserve the submitted values; do not reset the form.
- To preserve values with `useActionState`, return the submitted non-sensitive values in the action state along with an incremented `submissionCount`, then key the `Form` by that count and initialize fields from the returned values. Do not retain sensitive fields such as passwords unless the user explicitly requires it.
- Use the generic `ActionState<TValues>` type from `@/lib/forms` for form action states instead of declaring the shared `errorMessage`, `values`, and `submissionCount` fields locally.

## API Endpoints

- Use tRPC for API endpoints. Add procedures to the routers in `trpc/routers/` instead of creating separate REST endpoints.

## Testing

- Use Jest for unit and component tests.
- Use the existing Testing Library utilities and repository test helpers for React components.
- Run focused tests with `pnpm test -- <path>`; run the full suite with `pnpm test`.
