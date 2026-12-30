# Posters

The pictures of every template in the gallery and behind the previews (decision 244). Nothing here runs in the app: it only makes `apps/web/public/images/templates` and `apps/web/src/lib/template-posters.ts`.

```powershell
pnpm dev                              # in another window: the script photographs /lab/poster/<template>
node tooling/posters/take.mjs         # all of them, about two minutes
node tooling/posters/take.mjs kiln    # one of them
```

Take them again after a template's opening or the example content changes. A template without a picture fails the test in `template-posters.test.ts`. It needs Microsoft Edge.
