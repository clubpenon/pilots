# Waypoints

`waypoints.gpx` is the **reference**. It is the only file edited by hand (e.g. with Viking). Every other file in this
folder is generated from it, so never edit those. Only the dated files `waypoints_<YYYY-MM-DD>.<ext>` are published on
the Downloads page; `waypoints.gpx` and this README are not.

## Regenerating

```
npm run waypoints            # needs gpsbabel installed
npm run waypoints -- --date 2026-12-13
```

- It runs **only when someone runs it**, never in `npm run build` or CI. The generated files are committed, and CI just
  publishes them.
- It replaces the previous dated set with a new one dated today (or `--date`), and updates the links and the "Current
  version" line in `src/content/docs/{en,es}/resources/downloads.md`.
- GPSBabel writes the GPX, KML and CUP; `scripts/generate-waypoints.mjs` writes the CompeGPS, `.wpt`, GEO (`.FS.wpt`)
  and UTM files, which GPSBabel cannot produce. The CUP style is `scripts/gpsbabel/cup.style`.
- The script refuses to run on bad data: duplicate names, commas or quotes in names, quotes in the short text, characters
  outside Latin-1.

## Nomenclature

Names follow Spanish (Mexico):

| Prefix | Meaning |
| --- | --- |
| A | **A**terrizaje: landing |
| D | **D**espegue: launch |
| E | **E**xterior: outside the usual area (E01…, short text "Ext1"…) |
| R | **R**estringida: restricted zone (R01…, short text "RA01"…) |
| B | **B**aliza: turnpoint / marker |

A35 and A36 are the Club's own additions; the rest comes from the MonarcaOpen 2026 set (including A97).

## Short and long text: `<cmt>` and `<desc>`

Each waypoint has a name (`A01`) and up to two texts. In the reference GPX:

- `<cmt>`: **short** text. In GPX it is what is sent to the GPS ("comment").
- `<desc>`: **long** description, for humans. If missing, `<cmt>` is used; if both are missing, the name.

| Format | Name | Short text (`cmt`) | Long text (`desc`) |
| --- | --- | --- | --- |
| `.gpx` | `name` | `cmt` | `desc` |
| `.cup` | `code` | `name` (the CUP's "long name") | `desc` |
| `.GoogleEarth.kml` | `name` | not included | `description` (the long text) |
| `.CompeGPS.wpt`, `.wpt`, `.FS.wpt`, `.utm` | name | the one text field | not included |

The KML is for people, so it gets the long text; the formats made for instruments get the short text. In the CUP,
commas in the texts are replaced by semicolons and double quotes by apostrophes, because they are the CUP's separator
and delimiter.

## CUP columns

`name,code,country,lat,lon,elev,style,rwdir,rwlen,freq,desc`

- `name`: long name (our short text); `code`: short name shown on the GPS (our waypoint name).
- `country`: unused. `style`: 1 = normal waypoint. `elev`: meters.
- `rwdir`, `rwlen`, `freq`: runway heading in degrees, runway length with unit, and radio frequency. They only apply to
  airfield/landing-field styles (2–5) and are always empty here.
- `desc`: free text (our long description).
