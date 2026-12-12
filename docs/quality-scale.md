# Wartungs-Manager · Qualitätsprüfung vom 12.12.2026

Diese Selbstprüfung folgt den [Regeln der Home Assistant Integration Quality Scale](https://contributors.home-assistant.io/core/quality-scale/rules/). Sie bewertet den lokalen Entwicklungsstand auf Basis von 1.2.26. Die benutzerdefinierte Integration hat dadurch keine offizielle Core-Einstufung. «Entfällt» gilt für den aktuellen Funktionsumfang. Bei eigenen Entitäten, Diensten oder neuen Verbindungen müssen die betreffenden Regeln neu geprüft werden.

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
| test-coverage | Lokal erfüllt | Alle neun Module liegen bei der gemessenen Anweisungsabdeckung über 95 %. Die isolierten Tests ersetzen keine offizielle Core-Prüfung. |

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
| exception-translations | Teilweise | Beide Speicherfehler beim Start verwenden Übersetzungsschlüssel in DE, EN und FR. Freitextfehler der eigenen WebSocket-Schnittstelle sind separat zu lokalisieren. |
| reconfiguration-flow | Entfällt | Keine konfigurierbaren Verbindungsparameter. |
| repair-issues | Erfüllt | invalid_storage meldet fehlende oder ungültige Rückfallkopien bei ungültigen Hauptdaten. Der Test prüft Meldung und Aufhebung mit nachgebildeter Issue Registry. |

## Platin

| Regel | Ergebnis | Begründung |
|---|---|---|
| async-dependency | Entfällt | Keine externe Client-Bibliothek. Die lokale PDF-Erzeugung läuft im Executor. |
| inject-websession | Entfällt | Kein HTTP-Client. |
| strict-typing | Offen | Fehlende Typannotationen und ungeprüfte dynamische Daten. Die lokale strikte mypy-Prüfung ohne vollständige HA-Typumgebung ist nicht grün. |

## Nachweise und nächste Arbeiten

- 301 Python-Tests mit `python3 -m coverage run --source=custom_components/ha_wartung -m unittest discover -s tests`. Die lokale Anweisungsabdeckung beträgt gerundet 98 %. __init__.py und engine.py erreichen je 97 %, die übrigen sieben Module 98–100 %. Die Tests laden teilweise einzelne Funktionen per AST. Die Messung umfasst die getrennten Containerläufe nicht.
- 23 Frontend-Testskripte erfolgreich. Die gemeinsame Weboberfläche wurde mit lokalen Beispieldaten in Chrome bei 320, 390, 760 und 1280 Pixeln in DE, EN und FR geprüft. Die Filter wurden auf den beiden schmalen Breiten ein- und ausgeklappt. Separate native Clients für macOS und iOS liegen hier nicht vor. Keine Gerätetests oder Installation im Haushalt.
- `scripts/test_ha_lifecycle.py` lief in isolierten HA-Containern mit 2026.11.0 und 2026.11.2. Geprüft wurden unter anderem Einrichtung, Berechtigungen, Reload, Neustart, erneute Einrichtung und der Diagnoseabruf.
- Die strikte lokale Prüfung ist bei device_copy.py und onboarding.py erfolgreich. Im Gesamtlauf bleiben 386 Meldungen in sieben Modulen einschliesslich fehlender Importinformationen. Als Nächstes Typen für die Datensätze definieren und die strikte Prüfung mit vollständigen HA-Abhängigkeiten wiederholen. Abhängigkeit und Branding vor einer Core-Einreichung belegen.
