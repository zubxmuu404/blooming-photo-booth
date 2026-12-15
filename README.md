# Blooming Photo Booth

A mobile-friendly photo booth with three capture layouts, countdown, local photo selection, decorative frames, categorized stickers, Thai and English handwriting, and PNG export.

## Run

Use Node 22 or newer. Run `npm start` and open http://localhost:3000. Run `npm test` for the HTTP checks. The browser app can also run from `public/` on a static HTTPS host. Remote camera testing requires an HTTPS deployment. The HTTP service serves the studio with security headers, plus `/api/health` and `/api/catalog`.

## Data

Camera frames, selected photos and captions are held in browser memory. The app composites and exports locally. There is no account, database, photo upload endpoint, analytics or cloud API dependency.

## Creative Assets

The studio catalog contains the subset approved for this prototype and original project handwriting. Preserve the source records when refreshing it. This is a first implementation pending the owner's page designs and physical phone camera testing.
