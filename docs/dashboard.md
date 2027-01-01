# Geräte, Wartungen und Nachkäufe im eigenen Dashboard

Mit dem Wartungs-Manager kannst du die fälligen Wartungen für den ganzen Haushalt anzeigen oder eine einzelne Aufgabe im Blick behalten. Für ein eigenes Board (z.B. Familienboard) stehen zusätzlich Aktionen und Ereignisse zur Verfügung. Alle Beispiele verwenden fiktive Daten.

| Was möchtest du tun? | Einstieg |
| --- | --- |
| Kaufdaten, Seriennummer oder letzte Wartung nachschlagen | [Gerätekarte](#geraetekarte) · [Suche](#geraetesuche) · [Wartungslog](#wartungslog) |
| Ein Gerät und eine Aufgabe ohne YAML auswählen | [Karte einrichten](#karte) · [Visueller Editor](#editor) |
| Wartungen anzeigen | [Alle fälligen](#liste) · [Eine fällige](#faellig) · [Eine geplante](#geplant) |
| Eine Wartung mit Materialverbrauch verbuchen | [Erledigungsdialog](#dialog) |
| Eine Einkaufsliste einbinden | [Alle Nachkäufe](#nachkaufen) · [Ein Artikel](#einkauf) |
| Ein Familienboard synchronisieren | [IDs finden](#ids) · [Aktionen](#aktionen) · [Ereignisse](#ereignisse) |

<a id="geraetekarte"></a>

## Gerätekarte einrichten

Welchen Filter braucht die Kaffeemaschine und wann hast du ihn zuletzt gewechselt? Die Gerätekarte zeigt dir die Angaben zum Gerät und zum Gerätemodell zusammen. Sie ist schreibgeschützt und zeigt keine offenen Aufgaben. Zum Erledigen einer Wartung verwendest du die [Wartungskarte](#karte).

Du brauchst ein Administratorkonto und den Wartungs-Manager ab **1.6.0**. Die Gerätekarte funktioniert unabhängig von der Wartungskarte.

1. Öffne **Einstellungen → Dashboards → ⋮ → Ressourcen**. Aktiviere bei Bedarf den erweiterten Modus in deinem Profil.
2. Füge `/ha_wartung/device-card.js?v=1.6.0` als **JavaScript-Modul** hinzu. Wenn du die lokale Testkarte schon verwendest, ersetze deren Ressourcen-URL. Registriere die Karte nur einmal.
3. Lade das Dashboard neu. Wähle **Bearbeiten → Karte hinzufügen → Manuell** und füge dieses Beispiel ein.

```yaml
type: custom:wm-geraeteakte
```

<img src="images/dashboard/geraeteakte.png" alt="Gerätekarte der Kaffeemaschine mit Foto, Bereich, Kategorie, Kaufdaten und Verbrauchsmaterial" width="480">

### Mit einem bestimmten Gerät starten

```yaml
type: custom:wm-geraeteakte
device_id: "GERAETE_ID"
```

Ersetze `GERAETE_ID` durch die interne Geräte-ID des Wartungs-Managers. Du findest sie im JSON-Export unter `devices` beim Eintrag mit dem passenden Namen. Ohne `device_id` wählt die Karte das erste Gerät der Liste. Die Suche bleibt in beiden Varianten verfügbar.

<a id="geraetesuche"></a>

### Gerät suchen

Gib einen Teil des Gerätenamens, Herstellers, Typs, Bereichs oder der Seriennummer ein. Mit «Kaffee» findest du im Beispiel die Kaffeemaschine und die Kaffeemühle. Wähle einen Treffer aus oder drücke die Eingabetaste für den ersten Treffer.

<img src="images/dashboard/geraetesuche.png" alt="Zwei Suchtreffer für Kaffee im Bereich Küche" width="480">

<a id="wartungslog"></a>

### Wartungslog öffnen

Wähle **Wartungslog anzeigen**. Der neueste Eintrag steht oben. Im Beispiel siehst du den Filterwechsel vom 09.10.26, die Entkalkung und den Kauf. Die Karte rundet Beträge für die Anzeige auf ganze Währungseinheiten. Die gespeicherten Kosten bleiben unverändert.

<img src="images/dashboard/wartungslog.png" alt="Geöffnetes Wartungslog mit Filterwechsel, Entkalkung und Kauf der Kaffeemaschine" width="480">

Mit **Wartungslog ausblenden** klappst du die Historie wieder zu. Über **Wartungs-Manager** oben rechts öffnest du die Geräteübersicht zum Bearbeiten.

<a id="karte"></a>

## Wartungskarte einrichten

Für die Wartungskarte benötigst du ein Administratorkonto und den Wartungs-Manager ab **1.5.0**. Wenn du nur die [Nachkaufliste](#nachkaufen) anzeigen möchtest, genügt die Standardkarte von Home Assistant.

1. Öffne **Einstellungen → Dashboards → ⋮ → Ressourcen**. Falls der Menüpunkt fehlt, aktiviere den erweiterten Modus in deinem Profil.
2. Füge die folgende URL einmal als **JavaScript-Modul** hinzu. Ist das Modul bereits registriert, aktualisiere den vorhandenen Eintrag.

   ```text
   /ha_wartung/tasks-card.js?v=1.5.0-4
   ```

3. Lade das Dashboard neu. Wähle **Bearbeiten → Karte hinzufügen** und suche nach **Wartungs-Manager**.
4. Wähle Gerät und Aufgabe im visuellen Editor oder füge über **Manuell** eines der YAML-Beispiele ein. Ersetze die Platzhalter vor dem Speichern.

Für eine dauerhafte Auswahl kannst du Filter in der Kartenkonfiguration festlegen.

### Beispiel für die Kategorie Haushalt

```yaml
type: custom:ha-wartung-tasks
category: Haushalt
# area: Küche
# device_id: "GERÄTE_ID"
# task_ids: ["AUFGABEN_ID", "WEITERE_ID"]
```

Entferne das Kommentarzeichen nur bei den gewünschten Filtern. Alle aktiven Bedingungen müssen zutreffen.

<img src="images/dashboard/filter.png" alt="Geöffnete Filter mit zwei Treffern für Haushalt" width="430">

<a id="editor"></a>

## Eine Aufgabe ohne YAML auswählen

Wähle im Dashboard «Karte hinzufügen» und suche nach «Wartungs-Manager». Bei einer vorhandenen Karte öffnest du den visuellen Editor über das Stiftsymbol.

1. Wähle das Gerät. Die Liste enthält Geräte mit Wartungsaufgaben.
1. Wähle eine Aufgabe dieses Geräts oder belasse «Alle fälligen Aufgaben». Auch geplante Aufgaben stehen einzeln zur Auswahl.
1. Gib bei Bedarf einen Titel ein und speichere. Die Karte übernimmt die ID automatisch.

Beim Gerätewechsel wird die bisherige Aufgabenauswahl zurückgesetzt. Mit «Alle Geräte» kehrst du zur Übersicht zurück.

<img src="images/dashboard/editor.png" alt="Editor mit Gerät Kaffeemaschine und Aufgabe Wasserfilter wechseln" width="430">

<a id="liste"></a>

## Alle fälligen Aufgaben

Die Karte zeigt überfällige und heute fällige Wartungen sowie Aufgaben mit ausgelöstem Messwert. Oben steht die Trefferzahl. Mit «Filter» grenzt du die Liste nach Gerät, Bereich und Kategorie ein.

```yaml
type: custom:ha-wartung-tasks
```

Für diese Übersicht brauchst du keine ID. Die Karte aktualisiert sich bei Änderungen und jede Minute.

Aufgaben ohne Fälligkeit, automatische Batteriewarnungen ohne gespeicherte Wartungsregel und Geräte im Lager, Archiv oder Papierkorb sind ausgenommen.

<img src="images/dashboard/liste.png" alt="Vier fällige Wartungen mit Terminen, Messwert und Erledigt-Buttons" width="430">

<a id="faellig"></a>

## Fällige Aufgabe am Beispiel der Kaffeemaschine

Zeige gezielt die Kaffeemaschine an. Über das Dreieck unter dem Gerätenamen liest du den ganzen Hinweis. «Erledigt» öffnet den gleichen Dialog wie im Wartungs-Manager.

```yaml
type: custom:ha-wartung-tasks
title: Fällige Aufgabe
task_id: "AUFGABEN_ID"
```

Im visuellen Editor genügt die Auswahl von Kaffeemaschine und Wasserfilter wechseln. Die ID setzt die Karte selbst.

<img src="images/dashboard/faellig.png" alt="Fälliger Wasserfilterwechsel mit aufgeklapptem Hinweis und Erledigt-Button" width="430">

<a id="geplant"></a>

## Geplante Aufgabe am Beispiel der Waschmaschine

Für die Waschmaschine steht der nächste Termin am 25. März 2027 an. Die Einzelkarte zeigt ihn schon vorher. Sobald die Aufgabe fällig ist, erscheint «Erledigt».

```yaml
type: custom:ha-wartung-tasks
title: Geplante Aufgabe
task_id: "AUFGABEN_ID"
```

Wähle im Editor die Waschmaschine und «Reinigung mit Tabs». Ob der Button erscheint, entscheidet die Fälligkeit. Der Kartentitel bleibt unverändert.

<img src="images/dashboard/geplant.png" alt="Geplante Wartung der Waschmaschine am 25.03.2027 ohne Erledigt-Button" width="430">

<a id="dialog"></a>

## Erledigung erfassen

Mit «Erledigt» öffnest du den Dialog. Erst «Erledigung speichern» verbucht die Wartung.

1. Lies den Hinweis unter dem Aufgabennamen.
1. Prüfe den Materialabzug. Im Beispiel sinkt der Vorrat von drei auf zwei Filter. Bei verfügbarem Material ist das Häkchen gesetzt. Entferne es, wenn du nichts verbraucht hast.
1. Wähle das Datum mit − und + oder über den Kalender. Ergänze bei Bedarf Notiz und Kosten. Je nach Regel erscheinen zusätzliche Felder für den Saisonzyklus oder einen Messwert.
1. Speichere die Erledigung. Der Wartungs-Manager schreibt die Historie, aktualisiert «Heute erledigen» und berechnet bei wiederkehrenden Aufgaben den Folgetermin.

«Abbrechen» lässt Aufgabe und Bestand unverändert.

<img src="images/dashboard/dialog.png" alt="Erledigungsdialog mit Hinweis, Wasserfilterbestand von drei auf zwei, Datum, Notiz und Kosten" width="430">

<a id="nachkaufen"></a>

## Alle offenen Nachkäufe anzeigen

Diese [Standardkarte](https://www.home-assistant.io/dashboards/todo-list/) von Home Assistant zeigt alle offenen Nachkäufe. Hier gibt es nur einen offenen Artikel. Sobald weitere dazukommen, erscheinen sie automatisch in der Liste.

```yaml
type: todo-list
title: Alle offenen Nachkäufe
entity: todo.wartungs_manager_nachkaufen
hide_completed: true
hide_create: true
```

Die Liste ist schreibgeschützt. Buche den Einkauf mit der gekauften Menge im Wartungs-Manager. Der Zustand der Entität entspricht der Anzahl offener Einträge.

Prüfe die Entitäts-ID in deiner Installation. Sie kann vom Beispiel abweichen.

<img src="images/dashboard/nachkaufen.png" alt="Schreibgeschützte Home-Assistant-To-do-Liste mit einem offenen Einkauf" width="430">

<a id="einkauf"></a>

## Einen einzelnen Nachkauf anzeigen

Behalte das Entkalkungsmittel im Blick. Die Wartungs-Manager-Karte fragt die offenen Einträge der To-do-Liste ab und zeigt nur den Artikel mit der passenden UID.

```yaml
type: custom:ha-wartung-tasks
title: Einzelner Nachkauf
entity: todo.wartungs_manager_nachkaufen
shopping_id: "EINKAUFS_ID"
```

Kopiere die `uid` aus `todo.get_items` in `shopping_id`. Nach dem Einkauf zeigt die Karte «Kein offener Nachkauf».

<img src="images/dashboard/einkauf.png" alt="Einzelner offener Nachkauf für Miele-Entkalkungsmittel" width="430">

<a id="ids"></a>

## Welche ID brauche ich?

Eine Wartung hat eine dauerhafte `task_id`. Nur für YAML und Automationen brauchst du die vollständige ID. Sie bleibt auch nach einer Umbenennung gleich. Für den Titel kannst du einen kurzen Namen wählen.

- `task_id` — Zeigt eine Wartung auch vor ihrer Fälligkeit.
- `task_ids` — Filtert die fälligen Aufgaben nach einer Liste von IDs.
- `occurrence_id` — Kennzeichnet die konkrete Fälligkeit. Die Karte sendet sie beim Erledigen automatisch mit.
- `shopping_id` — Entspricht der UID eines Eintrags in der To-do-Liste.

Öffne in Home Assistant die Entwicklerwerkzeuge und wähle «Aktionen». Führe im YAML-Modus den passenden Leseabruf aus.

```yaml
action: ha_wartung.list_due_tasks
data: {}
```

Suche unter `tasks` nach Gerät und Aufgabe. Kopiere `task_id`. Für eine geplante Aufgabe wählst du Gerät und Aufgabe im visuellen Editor und öffnest danach den Code-Editor. Dort kannst du die `task_id` kopieren. Alternativ findest du sie im Datenexport unter `rules` als Schlüssel der Regel.

```yaml
action: todo.get_items
target:
  entity_id: todo.wartungs_manager_nachkaufen
data:
  status:
    - needs_action
```

Suche unter `items` nach der Bezeichnung in `summary` und kopiere die zugehörige `uid`.

<a id="aktionen"></a>

## Aufgaben abrufen und zurückmelden

Diese YAML-Blöcke sind einzelne Schritte für die Sequenz eines Home-Assistant-Skripts. Die Aktionen benötigen Administratorrechte.

`task_id` bleibt für die Aufgabe gleich, etwa für den regelmässigen Wasserfilterwechsel.

`occurrence_id` kennzeichnet die konkrete Fälligkeit. Speichere beide IDs beim Übernehmen ins Aufgabenboard und sende sie bei der Bestätigung gemeinsam zurück.

### Fällige Aufgaben auflisten

Die Antwort enthält unter `board.tasks` unter anderem beide IDs, Gerätename, Bereich, Kategorie, Fälligkeit und Materialzuordnung sowie den Hinweis in `review_note`.

```yaml
- action: ha_wartung.list_due_tasks
  response_variable: board
```

Bei einer Wartungsrotation enthält `name` den aktuellen Schritt. Bei Messwertaufgaben kann `due` leer sein. Verwende deshalb die `occurrence_id` zum Abgleich der Fälligkeit.

### Einzelne Aufgabe prüfen

Ersetze den Platzhalter durch die Aufgaben-ID. Auch vor dem Termin zeigt `result.task.is_due`, ob die Wartung ansteht.

```yaml
- action: ha_wartung.get_task
  data:
    task_id: "AUFGABEN_ID"
  response_variable: result
```

### Erledigung bestätigen

Nur nach Bestätigung ausführen. Ersetze beide Platzhalter durch die gespeicherten IDs. Ohne `event_date` gilt heute. Notiz, Kosten und Materialabzug sind optional.

```yaml
- action: ha_wartung.complete_task
  data:
    task_id: "AUFGABEN_ID"
    occurrence_id: "FÄLLIGKEITS_ID"
    note: "Neuen Filter eingesetzt"
    cost: 14.90
    consume_material: false
  response_variable: result
```

Setze `consume_material` nur bei zugeordnetem Material auf `true`. Die Aktion schreibt die Historie und berechnet den Folgetermin. Bei einer Wiederholung zeigt `result.already_saved` die bereits erfolgte Buchung an. Bei veralteten IDs neu laden und erneut bestätigen lassen.

Nur aktuell fällige Wartungen lassen sich über die Aktion erledigen. Die Buchung aktualisiert auch die Tagesauswahl. Für ein abweichendes Erledigungsdatum ergänze beispielsweise `event_date: "2026-12-15"` unter `data`. Das Datum darf nicht in der Zukunft liegen.

<a id="ereignisse"></a>

## Aufgabenboard synchron halten

- `ha_wartung.task_due` — Eine Wartung wird fällig. Übernimm sie ins Board.

- `ha_wartung.task_updated` — Aktualisiere den Eintrag anhand der Aufgaben-ID.

- `ha_wartung.task_completed` — Schliesse die erledigte Fälligkeit ab. Die `log_id` verweist auf den Historieneintrag.

- `ha_wartung.task_deleted` — Entferne die Aufgabe aus dem Board.

Rufe beim Start einmal die Liste ab. Die vier Ereignisse liefern Aufgaben-ID, Fälligkeits-ID, Geräte-ID und Status. Hinweise und Kosten bleiben aus den Ereignissen heraus. Danach kannst du auf Ereignisse reagieren. Diese Automation zeigt den Namen einer neu fälligen Wartung als Meldung in Home Assistant.

```yaml
alias: Fällige Wartung melden
triggers:
  - trigger: event
    event_type: ha_wartung.task_due
actions:
  - action: ha_wartung.get_task
    data:
      task_id: "{{ trigger.event.data.task_id }}"
    response_variable: result
  - action: persistent_notification.create
    data:
      title: "{{ result.task.device_name }}"
      message: "{{ result.task.name }}"
mode: queued
```
