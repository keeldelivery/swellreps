# Netlify deployment — SeaGym v0.0.14

Upload `SeaGym_v0.0.14_Netlify.zip` to the existing Netlify site. The archive contains the deployable files directly at its root, including `index.html`, PWA files, headers and redirects. For a repository build, Netlify's publish directory is `dist` as set in `netlify.toml`.

Before changing the production site, export a JSON backup from the current origin. After uploading, verify the visible version, import or confirm existing data as appropriate, check History and any in-progress workout, then test offline reopening and safe PWA updates. Browser storage remains tied to the site's origin.

This release has not been uploaded to GitHub or deployed to Netlify. Do not replace the current production build until the owner has checked the archive and tested it on Android/Vivaldi. Prior output folders remain available for rollback.
