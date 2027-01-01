# Mitmachen

[English](../../CONTRIBUTING.md) | [简体中文](zh.md) | [Español](es.md) | [Français](fr.md) | [日本語](ja.md) | Deutsch | [Português (Brasil)](pt.md) | [Italiano](it.md) | [한국어](ko.md) | [हिन्दी](hi.md) | [Polski](pl.md) | [Русский](ru.md) | [עברית](he.md) | [Suomi](fi.md) | [العربية](ar.md) | [Bahasa Indonesia](id.md) | [Türkçe](tr.md) | [Tiếng Việt](vi.md) | [नेपाली](ne.md) | [ไทย](th.md)

Am einfachsten überlässt du die Einrichtung deiner KI. Kopiere einen Prompt von [opencities.dev](https://opencities.dev), oder sag deinem Coding-Agenten, er soll [AGENTS.md](../../AGENTS.md) lesen. Die Datei ist auf Englisch, aber dein Agent kann mit dir Deutsch sprechen.

## Unsere sechs Grundsätze

1. **Offenheit.** Füge nichts Illegales und nichts Privates hinzu. Füge nur hinzu, was alle nutzen dürfen: deine eigene Arbeit oder offen lizenzierte Quellen mit Nennung. Kopiere nie von Google, Apple oder anderen geschlossenen Karten. Wenn du bei den Rechten unsicher bist, lass es weg.
   - **[Zeige nie ein Land](../../AGENTS.md#name-places-without-a-country)** auf der Website: weder Name, Kürzel, Flagge noch Grenze, nur die Stadt und ihr Bundesland oder ihre Provinz, oder [die Stadt, zu der der Ort gehört](../../AGENTS.md#is-it-part-of-a-city).
2. **Es funktioniert und macht nichts kaputt.** Alle Prüfungen laufen durch, die Tour funktioniert, und die anderen Orte bleiben, wie sie sind.
3. **Geschwindigkeit.** Jeder Ort bleibt innerhalb unserer [Grenzwerte für die Geschwindigkeit](../../README.md#keep-every-place-fast), auch auf dem Handy. Er muss nicht so schnell wie möglich sein.
4. **Dem echten Ort treu.** Zeige nichts offensichtlich Falsches und täusche niemanden absichtlich. Kleine Fehler sind in Ordnung, denn sie lassen sich später korrigieren.
5. **Einfachheit.** Die Änderung überlädt den Bildschirm nicht.
6. **Freude.** Wenn die ersten fünf erfüllt sind, mach es so schön, wie die verfügbaren Quellen es erlauben: für Entwickler und für Spieler, die den Ort einfach genießen wollen, vor allem beim Erkunden als Avatar.

## Was mit deinem Pull Request passiert

1. **Automatische Prüfungen** kontrollieren Format, Position, Größe und Quellen.
2. **Ein Mensch** sieht sich das Ergebnis in 3D an. Kleine Änderungen an einem Ort, etwa ein Gebäude, werden nach bestandener Prüfung automatisch übernommen.
3. Sobald der Pull Request angenommen ist, erscheint dein Beitrag auf opencities.dev, und dein GitHub-Benutzername kommt auf die Seite der Mitwirkenden.

**Für Städte und Gebäude kannst du so viele Pull Requests öffnen, wie du möchtest.** Für die ganze App prüfen wir höchstens 2 pro Person und Tag, der Rest wartet bis zum nächsten Tag. Zur ganzen App zählt, was den Viewer, die Website oder anderen Code ändert, den alle Städte nutzen, auch wenn es mit einer Stadt kommt.

**Schreib bei Änderungen an der ganzen App in einer Zeile dazu, welche unserer fünf Kennzahlen sie verbessern:** neue Mitwirkende, zufriedene Mitwirkende, die wiederkommen, neue Entwickler, zufriedene Entwickler, die dabeibleiben, oder Tempo, Stabilität und Skalierbarkeit, auch durch große Umstellungen. Sonst schreib, dass es um andere Wartung geht. Das bestimmt nur, was wir zuerst prüfen. Städte, Gebäude und das Aussehen der Karte brauchen das nicht.

## Gute erste Beiträge

- Klicke auf der Website auf ein Gebäude, das du kennst, und dann auf „Dieses Gebäude verbessern“.
- Füge deine Heimatstadt hinzu. Für jeden neuen Ort gelten [dieselben Regeln](../../AGENTS.md#the-rules-for-every-new-place).
- Baue ein Wahrzeichen mit [so vielen Details, wie du möchtest](../../AGENTS.md#add-a-building-or-improve-one). Aus der Nähe sieht man alle, aus der Ferne eine einfache Version.
- Korrigiere eine Höhe oder ein Dach, das falsch aussieht.
- Korrigiere eine Übersetzung oder füge eine Sprache hinzu, in [`site/src/i18n`](../../site/src/i18n).

Du musst keine Fakten und keine Geschichte schreiben. [Exa findet sie live](../../AGENTS.md#what-a-buildings-page-says), wenn jemand ein Gebäude öffnet, in der Sprache dieser Person.

## Eine Stadt betreuen

Wenn du eine Stadt gut kennst, kannst du sie betreuen und Änderungen an ihr prüfen. Eröffne ein Issue, um zu fragen.

## Deine Arbeit und die Lizenzen

Mit deinem Beitrag stimmst du zu, dass dein Code unter der [MIT-Lizenz](../../LICENSE) und deine Stadtdaten unter der [ODbL](../../DATA-LICENSE.md) geteilt werden. Füge nur hinzu, was du teilen darfst.

Sei freundlich und geh von guten Absichten aus.
