# Dashboard-Karten, Aktionen und YAML-Beispiele

Als Administrator wählst du im visuellen Karteneditor zuerst das Gerät und dann die Aufgabe aus. Du kannst auch alle fälligen Wartungen oder eine schreibgeschützte Nachkaufliste anzeigen.

## Wartungen auf einem Aufgabenboard

Home-Assistant-Administratoren und Automationen können fällige und überfällige Wartungen abrufen. Das Board zeigt dieselben gespeicherten Regeln wie der Wartungs-Manager. Lager, Archiv, Papierkorb, reine Batteriewarnungen ohne Wartungsregel und Aufgaben ohne Fälligkeit sind ausgenommen.

```yaml
- action: ha_wartung.list_due_tasks
  response_variable: board
```

`board.tasks` enthält pro Aufgabe `task_id`, `occurrence_id`, `device_id`, `device_name`, `name`, `due`, `status`, `cycle` und `has_material`. Bei einer Rotation steht der aktuelle Schritt im Namen. Bei Messwerten kann das Datum leer sein. Verwende die Aufgaben-ID für den Abgleich und speichere die Fälligkeits-ID mit dem angezeigten Eintrag. Übergib bei einer Bestätigung beide Werte aus dem gewählten Eintrag (hier als Variable `selected`).

```yaml
- action: ha_wartung.complete_task
  data:
    task_id: "{{ selected.task_id }}"
    occurrence_id: "{{ selected.occurrence_id }}"
    consume_material: false
  response_variable: result
```

Die Aktion schreibt die Historie, aktualisiert «Heute erledigen» und berechnet den Folgetermin. Optional sind `event_date` (JJJJ-MM-TT, Standard heute), `note`, `cost` und `consume_material` (nur bei zugeordnetem Material aktivieren). Die Antwort enthält `log_id` und `already_saved`. Bei einem erneuten Aufruf mit denselben IDs erfolgt keine zweite Buchung. Bei einer geänderten Aufgabe die Liste aktualisieren und die neue Fälligkeit erneut bestätigen lassen.

Mit `ha_wartung.get_task` und `task_id` kannst du eine einzelne Wartung auch vor ihrer Fälligkeit abrufen. Die Antwort enthält unter `task` unter anderem `is_due`, `last_completed`, `area` und `category`. Zum Erledigen muss die aktuelle Fälligkeit vorliegen.

Für den Abgleich mit anderen Aufgabenlisten gibt es die Ereignisse `ha_wartung.task_due`, `ha_wartung.task_completed`, `ha_wartung.task_updated` und `ha_wartung.task_deleted`. Sie liefern Aufgaben-, Fälligkeits- und Geräte-ID sowie den Status, bei Erledigung zusätzlich die `log_id`. Beim Start die Liste einmal abrufen. Nach einem Ereignis gezielt nachladen oder gelöschte Aufgaben entfernen.

## Dashboard-Karte

Registriere `/ha_wartung/tasks-card.js?v=1.5.0-4` als JavaScript-Modulressource im Dashboard und füge eine manuelle Karte mit `type: custom:ha-wartung-tasks` hinzu. Als Administrator kannst du nach Gerät, Bereich und Kategorie filtern. Klappe den Aufgabenhinweis unter dem Gerätenamen auf. Über «Erledigt» öffnest du den gleichen Dialog wie im Wartungs-Manager. Prüfe vor dem Speichern Datum, optionale Notiz, Kosten und den bei verfügbarem Material vorausgewählten Bestandsabzug. Die Karte aktualisiert sich bei Änderungen und jede Minute. Optional schränkst du die Karte per YAML mit `task_ids` (Liste), `device_id`, `area` oder `category` ein.

Die schreibgeschützte To-do-Entität «Wartungs-Manager Nachkaufen» zeigt die offenen Nachkäufe. Ihr Zustand ist die Anzahl offener Einträge. Buche Einkäufe mit ihrer Menge im Wartungs-Manager. Die Liste aktualisiert sich automatisch. Prüfe die Entitäts-ID in Home Assistant.

```yaml
type: todo-list
entity: todo.wartungs_manager_nachkaufen
```

Für eine einzelne Aufgabe wähle in der Wartungskarte `task_id`. Sie bleibt auch vor dem Termin sichtbar. Für einen einzelnen Nachkauf gib stattdessen `entity` mit der To-do-Entität und `shopping_id` mit der `uid` aus `todo.get_items` an.
