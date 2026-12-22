# Arcanum: Das letzte Licht

Ein Escape Room im Browser. Fünf Räume in einem Zauberturm, zwanzig schwere Rätsel, zwei Enden. Auf Deutsch, ohne Konto, ohne Installation.

**Spielen:** https://almi2000.github.io/arcanum/

> Wer selbst rätseln will, schaut besser nicht in `docs/SPOILER-raetsel.md`, `src/puzzles/`, `src/content/` und `tests/`. Dort stehen die Lösungen.

## Steuerung

| | Maus und Tastatur | Handy |
|---|---|---|
| Umsehen | ziehen | wischen |
| Gehen | WASD oder Pfeiltasten, oder auf den Boden klicken | Stick links unten, oder auf den Boden tippen |
| Benutzen | klicken | tippen |
| Zurück aus der Nahansicht | Esc, Rechtsklick oder „Zurück“ | „Zurück“ |
| Notizbuch, Skizze, Hinweise | N, F, H | Knöpfe oben rechts |

Gegenstände aus dem Inventar einmal anklicken, um sie in die Hand zu nehmen, ein zweites Mal, um sie zu drehen und zu kombinieren. Die Skizze hält die aktuelle Ansicht im Notizbuch fest. Hinweise gibt es in Stufen und erst nach einer Wartezeit.

Im Notizbuch bringt dich der Reiter „Turm“ direkt in jeden Raum, in dem du schon warst.

Der Spielstand liegt im Browser und wird nach jedem Schritt gespeichert.

## Entwicklung

```
npm run dev          # http://localhost:8321, braucht keine Pakete
npm test             # Rätsellogik: lösbar, eindeutig, keine Sackgassen
npm install          # nur für Durchlauf und Grafikwerkzeuge
npm run playthrough  # spielt in Chrome mit echten Klicks bis zu beiden Enden
```

`npm run playthrough -- --seg=3` spielt nur einen Raum, `--touch` in Handygröße, `--v` nennt jeden Zug. Der Server muss dabei laufen.

- `src/engine/`: Darstellung, Bewegung, Nahansicht, Inventar, Notizbuch, Ton, Speichern
- `src/puzzles/`: Rätsellogik ohne Grafik, dazu ein Löser
- `src/rooms/`: verbindet Logik und 3D-Objekte je Raum
- `src/content/`: Texte, Zeichen, Bilder
- `tools/blender/`: baut die Räume und berechnet das Licht vor

Die Seite wird ohne Build-Schritt direkt aus `main` ausgeliefert.

### Räume neu bauen

Nötig sind Blender 4.5 und `npm install`. `node tools/fetch-assets.mjs` lädt die freien Rohdaten nach `.cache/`. Danach je Raum:

```
tools/blender/run.sh room1 bake
node tools/pack.mjs r1
```

Mit `bake cpu` rechnet Blender auf dem Prozessor und mit niedrigster Priorität, wenn die Grafikkarte gerade gebraucht wird. Das dauert deutlich länger.

Lizenzen und Quellen stehen in [THIRD_PARTY.md](THIRD_PARTY.md).
