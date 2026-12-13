# Episode soundtrack recognition
This opt-in workflow sends short audio excerpts from an episode to AudD, a third-party music recognition service. Only scan episodes you are permitted to submit to the service. No clips or API credentials are saved in GitHub, and the output artifact contains candidate metadata only; artifacts on public repositories may be accessible to others.
1. Create an AudD account and review its pricing and data handling: https://dashboard.audd.io/
2. Add the repository secret AUDD_API_TOKEN.
3. In Actions, open Detect episode soundtrack (review only), Run workflow, and choose the episode number (default 7).
4. Download the soundtrack-review JSON artifact. Check each candidate against the exact recording on Epidemic Sound. Label hints are not proof, and unmatched samples do not establish that a song is absent.
5. Add verified track titles, artists and official links to window.PLUFFY.soundtrack in pluffy-data.js. Existing credits are not changed automatically.
The scan uses up to 24 short excerpts per episode, which can consume up to 24 recognition requests. It is manual-only until recognition coverage and cost have been tested. Longer episodes are sampled rather than fully covered. Sample offsets are not exact cue boundaries.
