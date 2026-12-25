# رحومة (Rahma) — app source

A read-only public mirror of the source code of «رحومة», a React Native (Expo) Android app.

- **Not the build repository.** The release build, CI and signing setup live in a private
  repository. Nothing here produces the published APK.
- **No signing key and no CI.** The release signing key, its build credentials and the
  GitHub Actions workflow are deliberately left out of this mirror.
- Android package: `dev.salehsec.nurse.app`

Published for reading and code review. This is a snapshot, not a development branch, so
pull requests are not expected to be merged.

## Stack

- Expo SDK 58 / React Native 0.88 / TypeScript
- Entry point `index.ts` → `App.tsx`; screens in `src/screens`, shared UI in `src/components`,
  content and data in `src/data`, theming in `src/theme.ts` and `src/palettes.ts`.
