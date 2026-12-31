# Frank!Framework UI-library (gevendord)

De console gebruikt `@frankframework/ui-angular` en `@frankframework/ui-styles` uit een branch die
(nog) niet op npm staat. De tarballs hier zijn daar zelf van gebouwd.

| | |
|---|---|
| Repo | https://github.com/nielslam/ui |
| Branch | `black-action-colour` ("Styles: the action colour is black instead of indigo") |
| Commit | `bda7b96c0b99fd2b892ecd8dc8bc1068d4dcc0cb` |
| Versie in package.json | `0.1.0-next.3` (zelfde nummer als npm, andere inhoud: zwarte actiekleur) |

`package.json` verwijst met `file:vendor/frankframework-ui/…tgz` naar beide tarballs. De
`overrides`-regel (`"@frankframework/ui-styles": "$@frankframework/ui-styles"`) zorgt dat de
afhankelijkheid van ui-angular op ui-styles ook de gevendorde tarball pakt en niet de npm-versie.

## Opnieuw bouwen

Node 24 en pnpm 10 (via npx, niets globaal nodig):

```sh
git clone --branch black-action-colour https://github.com/nielslam/ui.git
cd ui
git rev-parse HEAD
P="npx -y -p node@24.21.0 -p pnpm@10.34.10 -- pnpm"
$P install --frozen-lockfile
$P --filter @frankframework/ui-styles build
$P --filter @frankframework/ui-angular build
mkdir -p ../pack
(cd packages/styles && $P pack --pack-destination ../../../pack)
(cd packages/angular && $P pack --pack-destination ../../../pack)
```

Kopieer de twee `.tgz`'s hierheen met de korte commit-sha in de naam
(`frankframework-ui-angular-0.1.0-next.3-<sha>.tgz`), pas de paden in `package.json` aan en draai
`npx -y -p node@24.21.0 -- npm install`.

## Naar de npm-release

Zodra de zwarte actiekleur in een npm-release zit: vervang beide `file:`-verwijzingen door die versie
(vastpinnen, vóór 1.0 kan een minor breken), haal de `overrides`-regel weg, `npm install`, en verwijder
deze map.
