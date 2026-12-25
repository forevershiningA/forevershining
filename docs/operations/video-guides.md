# Memorial video guides

The homepage shows the first eight featured entries in the order defined in
`scripts/video/guides.mjs`. The library at `/memorials/video-guides` shows
every published entry. Each slug also has a watch page with a transcript.

1. Register a capture scenario in `scripts/render-configurator-video.mjs` and
   render the vertical format into the default output directory. The generator
   pairs `public/videos/social/*-vertical.mp4` with `*-vertical-poster.webp`.
   Files outside the published list are reported as drafts. Files in public
   are accessible by direct URL, including drafts.
2. Check the actual recording, captions, poster, brand and destination.
   The transcript comes from the scenario captions, so regenerate the video
   if they change. Use a public designer route without required query parameters.
3. Add a row in `published` with scenario ID, permanent slug, title, category,
   summary and action label. Add a final `false` for library-only videos.
   Reuse existing category names to group related videos.
4. Run `pnpm video:guides` and `pnpm video:guides --check`. The normal vertical
   renderer also refreshes this catalog. Commit the scenario, registration,
   catalog configuration, generated JSON, MP4 and poster together.
5. Check playback and the designer link on mobile. Run
   `pnpm exec playwright test tests/e2e/video-guides.visual.spec.ts --project=visual-mobile`.

The catalog generator uses the local ffmpeg-static executable. Page rendering
uses the generated JSON and does not need FFmpeg or access to the media directory.
