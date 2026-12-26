# Wartungs-Manager · Qualitätsprüfung vom 26.12.2026

Diese Selbstprüfung folgt den [Regeln der Home Assistant Integration Quality Scale](https://contributors.home-assistant.io/core/quality-scale/rules/). Sie bewertet den lokalen Entwicklungsstand auf Basis von 1.3.2. Die benutzerdefinierte Integration hat dadurch keine offizielle Core-Einstufung. «Entfällt» gilt für den aktuellen Funktionsumfang. Bei eigenen Entitäten, Diensten oder neuen Verbindungen müssen die betreffenden Regeln neu geprüft werden.

## Bronze

| Regel | Ergebnis | Begründung |
|---|---|---|
| action-setup | Entfällt | Keine eigenen HA-Aktionen. Der WebSocket-Befehl wird in async_setup registriert. |
| appropriate-polling | Entfällt | Kein externes Gerät wird abgefragt. Der Minutentakt verarbeitet lokale Daten. |
| brands | Teilweise | Lokale Symbole im Verzeichnis brand gemäss [Hinweisen für Custom Integrations](https://github.com/home-assistant/brands/blob/master/CUSTOM_INTEGRATIONS_CLEANUP.md). Ein Core-Eintrag mit Logo fehlt. |
| common-modules | Entfällt | Keine Entitätsplattformen oder Update-Coordinatoren. |
| config-flow, unique-config-entry | Erfüllt | config_flow.py bestätigt genau einen Haushalt. Zweite Einrichtung wird abgewiesen. |
| config-flow-test-coverage | Erfüllt | Alle Anweisungen abgedeckt. Einrichtung und Duplikat auch in HA geprüft. |
| dependency-transparency | Offen | ReportLab 5.1.0 ist festgelegt. Die öffentliche Build-Pipeline für diese Distribution ist noch zu belegen. |
| docs-actions, docs-conditions, docs-triggers | Entfällt | Keine eigenen Automationsbausteine. |
| docs-high-level-description, docs-installation-instructions, docs-removal-instructions | Erfüllt | README beschreibt Zweck, Einrichtung und verbleibende Daten nach Entfernung. |
| entity-event-setup, entity-unique-id, has-entity-name | Entfällt | Das Panel verwendet vorhandene Entitäten. |
| runtime-data | Erfüllt | Directory liegt in ConfigEntry.runtime_data. WebSocket-Zugriff nur bei geladenem Eintrag. |
| test-before-configure | Entfällt | Keine Verbindung oder Zugangsdaten zu prüfen. |
| test-before-setup | Erfüllt | Directory.load prüft die Daten vor der Panelregistrierung und berücksichtigt die Rückfallkopie. |

## Silber

| Regel | Ergebnis | Begründung |
|---|---|---|
| action-exceptions | Entfällt | Keine eigenen HA-Aktionen. |
| config-entry-unloading | Erfüllt | Panel und Intervall werden entfernt. Reload und erneute Einrichtung im HA-Test geprüft. |
| docs-configuration-parameters, docs-installation-parameters | Entfällt | Kein Optionsdialog oder Eingabeparameter im Config Flow. README erklärt die Einstellungen im Panel. |
| entity-unavailable, parallel-updates | Entfällt | Keine eigenen Entitätsplattformen. |
| integration-owner | Erfüllt | manifest.json führt @Raffaelloo22 als Verantwortlichen. |
| log-when-unavailable, reauthentication-flow | Entfällt | Kein erreichbarkeitsabhängiger Dienst oder Konto. |
| test-coverage | Lokal gemessen | Jedes Modul liegt lokal über der [Schwelle von 95 %](https://contributors.home-assistant.io/core/quality-scale/test-coverage/), insgesamt 96,45 %. Kein Nachweis für eine vollständige Prüfung im Core-Testsystem. Die isolierten Tests ersetzen keine offizielle Core-Prüfung. |

## Gold

| Regel | Ergebnis | Begründung |
|---|---|---|
| devices, dynamic-devices, stale-devices | Entfällt | Geräteakten sind lokale Datensätze. Die Integration erzeugt keine HA-Geräte. |
| diagnostics | Erfüllt | diagnostics.py liefert Ladestatus und vier Summen. Der HA-Endpunkt ist im Lifecycle-Test geprüft. |
| discovery, discovery-update-info | Entfällt | Der manuelle Import vorhandener Geräte ist keine Netzwerkerkennung. |
| docs-data-update, docs-examples | Erfüllt | README erklärt Minutentakt, Messwertquelle und eine Automationsvorlage. |
| docs-known-limitations, docs-supported-devices, docs-supported-functions | Erfüllt | README beschreibt manuelle Akten, HA-Verknüpfungen, Sensoren, Berechtigungen und Grenzen. |
| docs-troubleshooting, docs-use-cases | Erfüllt | README enthält Anwendungsfälle, Diagnose, Wiederherstellung und Support. |
| entity-category, entity-device-class, entity-disabled-by-default, entity-translations, icon-translations | Entfällt | Keine eigenen Entitäten, Aktionen oder Statistikplattformen. |
| exception-translations | Teilweise | Beide Speicherfehler beim Start verwenden Übersetzungsschlüssel in DE, EN und FR. Das Panel übersetzt bekannte WebSocket-Fehler. Für dynamische Ausnahmen und unbekannte Fehler fehlt ein lückenloser Nachweis über HA-Übersetzungsschlüssel. |
| reconfiguration-flow | Entfällt | Keine konfigurierbaren Verbindungsparameter. |
| repair-issues | Erfüllt | invalid_storage meldet fehlende oder ungültige Rückfallkopien bei ungültigen Hauptdaten. Der Test prüft Meldung und Aufhebung mit nachgebildeter Issue Registry. |

## Platin

| Regel | Ergebnis | Begründung |
|---|---|---|
| async-dependency | Entfällt | Keine externe Client-Bibliothek. Die lokale PDF-Erzeugung läuft im Executor. |
| inject-websession | Entfällt | Kein HTTP-Client. |
| strict-typing | Offen | Fehlende Typannotationen und ungeprüfte dynamische Daten. Die lokale strikte mypy-Prüfung ohne vollständige HA-Typumgebung ist nicht grün. |

## Nachweise und nächste Arbeiten

- 322 Python-Tests erfolgreich. `coverage run --source=custom_components/ha_wartung -m unittest discover -s tests` erfasst 2774 von 2876 Anweisungen in zehn Modulen. Config Flow 100 %, Bildverarbeitung 100 %, engine.py 95,44 % (941/986). Keine Zweigabdeckung. Einzelne Tests isolieren Funktionen über den Syntaxbaum.
- 31 Frontend-Testskripte und separater Chromium-Sprachtest mit 49 Szenarien je Sprache und Beispieldaten. Die Weboberfläche ist plattformübergreifend. Separate native Clients für macOS und iOS liegen hier nicht vor.
- Frühere Lifecycle-Tests mit HA 2026.11.0 und 2026.11.2 sind kein aktueller Nachweis für diesen Stand.
- `mypy --strict custom_components/ha_wartung` meldet 476 Fehler in acht Dateien einschliesslich fehlender Importinformationen. Prüfung mit vollständiger HA-Typumgebung wiederholen. Abhängigkeit und Branding vor einer Core-Einreichung belegen.
