# Pluffy Studio — private creator dashboard

This separate Cloudflare Worker serves a read-only episode inventory and management shortcuts only after server-side authentication. Do not deploy it as a GitHub Pages HTML file. No credentials belong in GitHub.

## One-time setup (owner only)

From a local clone of this repository, open a terminal in the repository root. You need Node.js and access to the Cloudflare account that owns the existing pluffy-minis R2 bucket.

1. Run `npx wrangler login`.
2. Run `npx wrangler deploy --config cloudflare/wrangler.studio.json`. This initially returns 503 until secrets are configured. Check that the rate-limit namespace ID is unused in your account or change it to a unique one before deploying.
3. Run `npx wrangler secret put ADMIN_USER --config cloudflare/wrangler.studio.json` and enter your preferred username. It does not need to be a real email address.
4. Run `npx wrangler secret put ADMIN_PASSWORD --config cloudflare/wrangler.studio.json` and enter a NEW randomly generated password of at least 16 characters, preferably 24+. Never put it in a command argument or source file.
5. Open the workers.dev URL printed by Wrangler in a private browsing window. The browser prompts for your credentials. Unauthenticated requests must return 401; incorrect credentials must return 401/429. Close the private window to sign out. Confirm the real episode inventory is displayed, then bookmark the Worker URL.

Optional: If public GitHub tree requests are rate-limited, set GITHUB_READ_TOKEN as a Worker secret using a minimally scoped read-only token. Never store this token in the repo. For stronger protection, add Cloudflare Access with a verified email and MFA in front of the Worker.

The dashboard reads R2 object names and the GitHub main tree, reports missing vs unknown, and opens existing management tools. It does not itself upload, edit, delete, moderate, or expose private analytics. Existing video access policies are unchanged. The separate Worker is not deployed by the GitHub Pages workflow.
