# Watermarked delivery copies (stage 1)

Burn the exact text "created by tonysiganlapok" into the video pixels using FFmpeg. Text is in the upper-right, white with a dark outline, throughout the video; audio, duration and resolution are checked. Source files in the current R2 folder are never overwritten or deleted. Distribution copies are written under watermarked-v1/P.S. I Think, I Like You/ using the same episode names. A verification marker records the source revision and verified output hash. The workflow runs on the initial code push and can be rerun manually. It uses the existing Cloudflare GitHub secrets; the token must permit R2 object writes. Large files may exceed Wrangler's upload limits. Rendering consumes Actions minutes, storage and R2 requests.

## Required before relying on protection
1. Verify the workflow succeeds and visually check a sample watermarked copy. Do not change the public player until all uploaded episodes have verified copies.
2. Switch player videoBase and applicable inventory to the watermarked delivery location after verification. Future releases must be watermarked before public delivery.
3. The current source bucket has public r2.dev access. Merely switching URLs does not protect old raw URLs. Move/backup clean masters to a separate private bucket (verify the backup before removing public originals), or disable direct bucket access and use a Worker that serves only the watermarked prefix with Range/CORS support. Never expose the original file URL to downloaders. Review other bucket users before changing access.
4. Already downloaded originals cannot be recalled. A burned-in watermark is present in a downloaded distribution copy, but can be cropped or removed with editing. Keep clean masters for licensed distributors.
