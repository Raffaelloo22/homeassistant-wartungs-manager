# Wartungs-Manager

<img src="custom_components/ha_wartung/brand/icon.png" alt="Wartungs-Manager-Symbol" width="64" height="64">

Wartungsplanung, Geräteakten und Verbrauchsmaterialverwaltung für Home Assistant – mit automatisierten zeit- und sensorabhängigen Aufgaben sowie einem Wartungslog.

Mit einem umfangreicheren Smart Home tauchen immer wieder praktische Fragen auf:

- Welche Knopfzelle braucht der Fenstersensor in der Küche?
- Habe ich die Batterie im Autoschlüssel nicht erst vor fünf Monaten gewechselt?
- Wann ist die nächste Entkalkung der Kaffeemaschine fällig?
- Habe ich beim Geschirrspüler zuletzt entkalkt oder die Intensivreinigung durchgeführt?
- Was steht im Garten an, wenn der Winter kommt?

Der Wartungs-Manager bündelt Geräteakten, Wartungsaufgaben und Verbrauchsmaterial an einem Ort. Er berechnet Fälligkeiten, zeigt erfasste Batterietypen und dokumentiert bestätigte Erledigungen – von Batteriewechseln bis zu saisonalen Gartenarbeiten.

Einmal Regeln und Zuordnungen festlegen: Der Wartungs-Manager berechnet Fälligkeiten, zeigt Batteriewarnungen an und erstellt Nachkaufaufträge bei niedrigen Beständen. Bestätigte Erledigungen schreiben die Historie und die nächste Wartung fort; verknüpftes Verbrauchsmaterial wird nach deiner Bestätigung vom Bestand abgezogen.

[English documentation](README.en.md) · [Problem melden](https://github.com/Raffaelloo22/homeassistant-wartungs-manager/issues)

## Was automatisch passiert

| Ablauf | Auslöser | Ergebnis |
| --- | --- | --- |
| **Wartungstermine berechnen** | Eine gespeicherte Regel und das aktuelle Datum | Fällige, überfällige und kommende Aufgaben werden einsortiert. Nach einer Erledigung werden Intervall, Saisonzyklus oder nächster Rotationsschritt berücksichtigt. |
| **Sensorabhängig erinnern** | Ein zugeordneter numerischer Sensor meldet einen Wert unter der eingestellten Schwelle | Die Wartungsaufgabe wird fällig. Unbekannte oder ungültige Werte werden als ausstehend behandelt. |
| **Batteriewechsel anzeigen** | Ein gültiger Batteriestand unterschreitet den gemeinsamen Home-Assistant-Schwellenwert | In der geöffneten Aufgabenansicht erscheint eine Batterieaufgabe mit Anzahl und Typ, sofern diese erfasst sind. Batteriestand und Warnschwelle sind nachvollziehbar sichtbar. |
| **Materialverbrauch buchen** | Du erledigst eine verknüpfte Aufgabe und bestätigst den Bestandsabzug | Die vorgesehene Menge wird abgezogen und mit Material und Menge in der Historie dokumentiert. Der Dialog zeigt vorab den Bestand vorher und nachher. Bei Batterien stammt die Menge aus der Geräteakte. |
| **Nachkaufaufträge erstellen** | Nach einer Bestandsänderung liegt ein Artikel auf oder unter seiner individuellen Nachkaufgrenze | Unter **Aufgaben → Nachkaufen** erscheint der passende Artikel. Nach einem eingetragenen Einkauf steigt sein Bestand; reicht er wieder über die Grenze, ist der automatische Nachkauf erledigt. |
| **Geräteinformationen übernehmen** | Du bestätigst den Import ausgewählter HA-Gerätegruppen | Bezeichnung, Hersteller, Typ und HA-Verknüpfung werden übernommen; die Gerätegruppe liefert einen Vorschlag für die Kategorie. Bestehende Zuordnungen und mögliche Dubletten werden erkannt. Bereiche folgen der HA-Gerätezuordnung. |
| **Meldung zusammenstellen** | Der tägliche, wöchentliche oder monatliche Termin ist erreicht | Eine optionale Home-Assistant-Mitteilung fasst offene Wartungen und Nachkäufe zusammen. Dafür muss das Dashboard nicht geöffnet sein. |

Die tatsächliche Erledigung, verbrauchte Mengen und Einkäufe werden von dir bestätigt. Ein Nachkaufauftrag ist eine Einkaufserinnerung; er bestellt keine Ware. Prozentbasierte Batteriewarnungen werden im geöffneten Dashboard berechnet. Gespeicherte Wartungsregeln und Bestandsbuchungen verarbeitet die Integration in Home Assistant.

## Screenshots

Alle Screenshots zeigen einen fiktiven Haushalt. Eine neue Installation startet ohne Geräte oder Aufgaben. Die Einführung zeigt dir, wie du Geräte importierst, Gerätemodelle zuordnest und die erste Wartungsaufgabe erfasst.

![Galerie der Gerätemodelle mit Anzahl der verknüpften Geräte](docs/images/device-models-gallery.jpg)

**Neu in Version 1.6** · Finde direkt auf deinem Dashboard die Seriennummer, den Kaufpreis oder den letzten Filterwechsel eines Geräts. [Gerätekarte einrichten](docs/dashboard.md#geraetekarte)

<img src="docs/images/dashboard/geraeteakte.png" alt="Gerätekarte einer Kaffeemaschine mit Kaufdaten und Verbrauchsmaterial auf dem Home-Assistant-Dashboard" width="480">

<details>
<summary>Aufgaben mit Fälligkeiten, Batteriebedarf und Nachkäufen</summary>

![Aufgaben mit Wartungsterminen, Batterieangaben und Nachkäufen](docs/images/tasks-desktop.jpg)

</details>

<details>
<summary>Geräteübersicht mit Kategorien, Bereichen und Anpassungsfilter</summary>

![Geräteübersicht mit Suche, Filtern und gruppierten Gerätekacheln](docs/images/devices-desktop.jpg)

</details>

<details>
<summary>Geräteakte der Kaffeemaschine mit Aufgaben und Historie</summary>

![Kaffeemaschinen-Geräteakte mit Verbrauchsmaterial, Aufgaben und Wartungshistorie](docs/images/device-coffee-desktop.jpg)

</details>

<details>
<summary>Verbrauchsmaterial mit Batterien, eigenen Artikeln, Beständen und Nachkaufgrenzen</summary>

![Batterien und weiteres Verbrauchsmaterial mit Beständen, Notizen und Aktionen](docs/images/consumables-desktop.jpg)

</details>

<details>
<summary>Log mit erledigten Aufgaben, Datum, Erfassungszeit und Verbrauch</summary>

Das Log bündelt die Wartungs- und Serviceereignisse mit Gerätelinks, Textsuche und Jahresfilter. Bei gebuchtem Materialverbrauch werden Artikel und Menge angezeigt.

![Log mit Geräteverknüpfungen, Wartungseinträgen, Datum, Uhrzeit und Materialverbrauch](docs/images/log-desktop.jpg)

</details>

<details>
<summary>Einstellungen für Batteriewarnung, Meldungen und regionale Optionen</summary>

![Einstellungen für Batteriewarnung, Home-Assistant-Meldung, Währung und Sprache](docs/images/settings-desktop.jpg)

</details>

<details>
<summary>Verbrauchsmaterial auf dem Smartphone</summary>

<img src="docs/images/consumables-mobile.jpg" alt="Smartphone-Ansicht mit antippbaren Bestandszahlen, Notizen und kompakten Aktionen" width="320">

</details>

## Funktionen im Detail

### Geräte und Home Assistant

- Gruppiere Liste, Galerie oder Inventar nach Kategorie, Hersteller oder Bereich. Filtere Geräte und Modelle nach Hersteller oder finde fehlende Hersteller und Kategorien. Neben dem Modelllink kann jedes Gerät eine eigene Info-Seite haben.
- Klicke zum Sortieren auf eine Spaltenüberschrift. Klappe Gruppen ein, um nur ihre Summen zu sehen. Das PDF übernimmt eingeklappte Gruppen und nennt die aktiven Filter. Bei **Alle** bleiben Archiv und Papierkorb im Inventar ausgeklammert.
- Die Gerätehistorie weist Anschaffungskosten und weitere Kosten getrennt aus.
- Im **Inventar** kannst du die Spalten am Titel verschieben und am Rand in der Breite anpassen. Unten exportiert **diese Ansicht als PDF ausgeben** die gefilterten Geräte mit Gruppierung, Spaltenreihenfolge, Kaufpreisen, weiteren Kosten und Summen.

- Unter **Gerätemodelle** erscheint jedes Gerätemodell einmal. Wie unter **Geräte** kannst du zwischen **Liste** und **Galerie** wechseln. Die Suche findet auch verknüpfte Gerätenamen. Öffne die Geräteliste beim Gerätemodell, um zu den einzelnen Akten zu gelangen. Unter **Bearbeiten** kannst du Name des Gerätemodells, Hersteller, Typ, Kategorie, Batterietyp, Anzahl, Info-Seite und Bild pflegen sowie Geräte zuordnen oder lösen.
- In der Geräteakte stehen die individuellen Angaben oben und die gemeinsamen Modellangaben darunter. Ein Strich ( `-` ) kennzeichnet leere Felder in beiden Abschnitten.
- Unter **Neues Gerät** wählst du ein vorhandenes **Gerätemodell** oder legst ein neues an. Unter **Mein Gerät** erfasst du die Angaben zum einzelnen Gerät. Name, Bereich, Seriennummer, Home-Assistant-Verknüpfung, individuelle Batteriewarnung, Notizen, Aufgaben und Historie gehören zur einzelnen Geräteakte. Käufe erfasst du in der Geräteakte über **Aufgabe nachtragen → Kauf**. Vorhandene Kaufdaten werden beim Laden in die Historie übernommen, falls noch kein Kauf eingetragen ist. Änderungen an Kategorie und Batterie gelten für alle Geräte dieses Modells.
- Unter **Gerätemodelle → Bearbeiten → Entfernen** löschst du nach Bestätigung das Gerätemodell. Die Geräte verlieren das Modellbild, behalten aber alle weiteren Angaben, Aufgaben und Historieneinträge. Das Foto wird aus der Bibliothek gelöscht, wenn es kein anderes Gerät und kein anderes Gerätemodell mehr verwendet.
- Ziehe beim Bearbeiten eines Gerätemodells ein JPG-, PNG- oder WebP-Bild ins Fotofeld oder wähle eine Datei aus. Prüfe die Vorschau und speichere das Bild für alle verknüpften Geräte.
- Unter **Gerätemodelle** öffnet ein Klick auf das Bild die Grossansicht mit der Anzahl verknüpfter Modelle und Geräte. **Bild überall entfernen** entfernt das Motiv nach Bestätigung auch aus anderen Modellen und dem Papierkorb. Für ein einzelnes Gerätemodell wählst du **Bearbeiten → Bild entfernen**. Unter **Bilder ohne Zuordnung** findest du ungenutzte Motive. **Bilder importieren** übernimmt ein Bildpaket im Format `ha_wartung.photos.1` mit passenden Geräte-IDs. Vorhandene Fotos der enthaltenen Geräte werden ersetzt. Die übrigen Fotos bleiben erhalten. Die vollständige Datensicherung enthält auch die Bibliothek.
- Bestehende Geräte werden anhand des gemeinsamen Bildes oder, ohne Bild, anhand von Hersteller und Typ gruppiert. Unterschiedliche Kategorien, Batterien oder Stückzahlen bleiben als getrennte Varianten erhalten. Beim Import aus Home Assistant hat ein eindeutiger Treffer für Hersteller und Gerätemodell Vorrang vor der vorgeschlagenen Kategorie.
- HA-Geräte gesammelt übernehmen: nach Gerätegruppe und Text suchen, pro Gruppe bereits erfasste Geräte, neue Kandidaten und Konflikte sehen und die Auswahl vor der Übernahme prüfen. Die Sammelerfassung ist wiederholbar und berücksichtigt auch Lager, Archiv und Papierkorb beim Duplikatschutz.
- Geräte miteinander verknüpfen und die Verknüpfung von beiden Seiten bearbeiten; Gerät und zugehörige Komponenten über anklickbare Tags öffnen.
- Nach Kategorie, HA-Bereich und Text filtern. Die Suche findet Namen auch ohne Akzente oder Umlaute.
- Zwischen **Aktiv**, **Lager**, **Archiv** und **Papierkorb** wechseln. Lager und Archiv behalten ihre Akten und Historie, ohne Aufgaben in der aktiven Liste anzuzeigen. Geräte aus dem Papierkorb lassen sich wiederherstellen oder endgültig entfernen.
- Auf Gerätekacheln Aufgabenanzahl, zugehöriges Verbrauchsmaterial und Batteriestand sehen. Gemessene Batteriewerte unter dem eingestellten Schwellenwert erscheinen rot; Schwellenwert und Helfer bleiben in den Einstellungen zugänglich.
- Mit **Anpassungen von: Alle | Heute | Gestern | letzter Woche | letztem Monat** nach neu erfassten oder geänderten Gerätedaten filtern, gemeinsam mit Suche, Kategorie und Bereich. Erfassungsdatum und letzter Änderungszeitpunkt werden unabhängig geprüft: Gestern erfasst und heute bearbeitet erscheint unter beiden Tagesfiltern. Woche und Monat umfassen die vergangenen 7 bzw. 30 Tage einschliesslich heute; Tagesgrenzen folgen der Home-Assistant-Zeitzone. Aufgaben, Historie und Live-Messwerte zählen nicht als Geräteänderung. Für ältere Geräte wird kein Änderungsdatum erfunden: Sie bleiben unter **Alle** sichtbar und erhalten beim nächsten tatsächlichen Bearbeiten einen Zeitstempel.
- **Duplizieren** vor **Entfernen** in der Geräteakte öffnet einen bearbeitbaren Entwurf mit den Stammdaten. Die aktive Kopie erhält einen eindeutigen Namen und eine neue ID, ohne Seriennummer, HA-/Sensorzuordnung, Geräteverknüpfungen, Aufgaben oder Historie des Originals. Verbrauchsmaterialbestände werden dabei nicht verändert.

### Wartung nach Datum, Zyklus oder Sensor

| Fälligkeitsregel | Verwendung |
| --- | --- |
| **Termin** | Einmalige Aufgabe an einem Datum. Nach der Erledigung bleibt der Eintrag in der Historie und verschwindet aus den offenen Aufgaben. |
| **Intervall / Einplanen** | Wiederholung in Monaten und zusätzlichen Tagen ab der tatsächlichen letzten Erledigung. Ein erster Termin oder Planmonat ist möglich; ein noch unbekanntes Intervall bleibt zum Einplanen offen. |
| **Saison** | Jährlich zu einem Kalenderdatum, optional auf einen bestimmten Wochentag in dessen Nähe gelegt. Unerledigte Jahreszyklen bleiben sichtbar. |
| **Rotation** | Mehrere Arbeitsschritte abwechselnd in einem festen Monatsabstand ausführen. Nach der Erledigung folgt der nächste Schritt; nach dem letzten beginnt die Folge von vorne. |
| **Messwert** | Fällig, sobald ein numerischer HA-Sensor die eingestellte Schwelle unterschreitet. Das Formular zeigt den aktuellen Sensorwert und die Einheit. |
| **Nach Geräteanzeige** | Bei Bedarf gemäss Anzeige am Gerät erledigen. Aus mehreren Erledigungen wird ein unverbindlicher typischer Abstand ermittelt. |
| **Ohne Fälligkeit** | Eine Arbeit ohne festen Termin vorhalten und bei Bedarf dokumentieren. |

- **Heute erledigen** steht oben. Klicke eine Kachel unter **Zu erledigen**, um die Aufgabe für heute auszuwählen; ein erneuter Klick entfernt sie wieder. Die Auswahl gilt für alle Nutzer und wird um Mitternacht zurückgesetzt. Der Fortschrittsbalken zählt die erledigten Aufgaben der gemeinsamen Tagesauswahl. Suchfilter verändern den Fortschritt nicht. Machst du eine Erledigung am selben Tag rückgängig, erscheint die Aufgabe wieder in der Tagesauswahl. Darunter stehen **Zu erledigen**, **Bald fällig**, **Geplant**, **Nach Geräteanzeige** und **Nachkaufen**.
- **Jetzt** ist die Standardauswahl. **Bald** umfasst morgen bis einschliesslich in 14 Tagen, **Alle** zeigt alle offenen Aufgaben. Die Suche berücksichtigt Gerät und Aufgabentext.
- Das Info-Symbol neben **Fälligkeitsregel** öffnet Erklärungen und Beispiele zu allen sieben Regelarten direkt im Formular; die bisherigen Eingaben bleiben erhalten.
- Sensor und Verbrauchsmaterial über Suchfelder auswählen; bei Rotationen kann jeder Arbeitsschritt ein anderes Material verwenden.
- Wiederkehrende, aktuell erledigte Aufgaben bleiben in der Geräteakte mit ihrem nächsten Termin zugänglich.

### Verbrauchsmaterial und Nachkaufen

- Mit der sofortigen Textsuche Batterien und weitere Materialien nach Bezeichnung, Notizen, Einheit, Shop-Adresse oder zugeordnetem Gerät finden. Akzente und Umlaute werden wie in den anderen Suchfeldern berücksichtigt; **×** leert die Suche.
- Zwischen **Kacheln** und dem kompakten **Inventar** mit Menge, Bezeichnung und zugeordneten Geräten wechseln. Die Lagerliste gruppiert Batterien und weitere Materialien und sortiert innerhalb jeder Gruppe alphabetisch; ein Klick auf die Bezeichnung öffnet das Bearbeitungsfenster. Weitere Aktionen bleiben in der Kachelansicht verfügbar; „Entfernen“ steht im jeweiligen Bearbeitungsfenster. Die Suche gilt für beide Darstellungen.
- **Gerätezuordnung: Alle | mit | ohne** zeigt alle Artikel, nur Artikel mit Gerätezuordnung oder nur Artikel ohne Gerätezuordnung. Die Auswahl gilt zusammen mit der Textsuche für Kacheln, Inventar und PDF.
- Ziehe eine Spaltenüberschrift an die gewünschte Position. Reihenfolge und Breiten gelten für Batterien und weitere Materialien gemeinsam.
- **diese Ansicht als PDF ausgeben** am Ende des Inventars lädt die aktuell gefilterte, kompakte Lagerliste im **A4-Querformat** mit einer Zeile je Artikel herunter. Bei Batterien stehen Geräteanzahl und gesamter Batteriebedarf vor der Geräteliste, etwa „20 Geräte benötigen 24 Batterien“. Lange Angaben werden sichtbar mit „…“ gekürzt. Gruppentitel stehen einmal, Spaltenköpfe wiederholen sich bei Seitenwechsel; Der Titel steht ohne Zusatzzeilen; Datum und Uhrzeit stehen mittig in der Fusszeile, das Logo links und die Seitenzahl rechts. Der Zuordnungsfilter wird auch beim PDF-Export berücksichtigt.
- Pro Batterietyp oder Material einen optionalen **Shop-Link** hinterlegen. **Shop** öffnet die hinterlegte Adresse in einem neuen Tab – direkt beim Artikel oder beim zugehörigen Nachkaufauftrag.
- Batterietypen, Filter, Salz, Reinigungs- und Entkalkungsmittel oder andere eigene Artikel verwalten – jeweils mit Bestand, Nachkaufgrenze, Notizen und Gerätezuordnung.
- Beim Gerätemodell den Batterietyp aus den erfassten Typen auswählen und die Anzahl getrennt erfassen. Batteriekacheln zeigen den summierten Bedarf aller zugeordneten Geräte. Geräte erscheinen anhand ihres Batterietyps automatisch in der Verwendungsliste; zusätzliche manuelle Zuordnungen sind möglich. **Geräte anzeigen** nennt die benötigte Batterieanzahl je Gerät. Fest verbaute Akkus werden nicht als Wechselbatterievorrat geführt.
- Neue Batterietypen starten mit Bestand 1. Weitere Materialien unterstützen eigene Einheiten, Dezimalmengen und einen zunächst unbekannten Bestand; negative Bestände zeigen fehlende Mengen an.
- **Nicht nachkaufen** im Batterietyp-Bearbeitungsfenster unterdrückt typgebundene offene Nachkaufaufträge und die Nachkaufaktion, beispielsweise für Akkus. Die Nachkaufgrenze bleibt gespeichert; nach dem Ausschalten gelten wieder die normalen Bestandsgrenzen. Bereits gebuchte Einkäufe bleiben erhalten.
- Die Kacheln zeigen Bestand und Status ohne Balken. **Bearbeiten** steht über **Nachkaufen**. Ist ein Shop verlinkt, steht **Shop** links neben **Nachkaufen**. Die aufgeklappte Geräteliste nutzt die ganze Kachelbreite.
- Bestand direkt über die grosse Zahl bearbeiten. **Nachkaufen** erfasst auch unabhängig von der Grenze einen manuellen Nachkaufauftrag mit gewünschter Menge.
- Aufgaben mit Material verknüpfen. Die Erledigung zeigt die Verbrauchsmenge und den resultierenden Bestand vor dem bestätigten Abzug. Eine Geräte-Material-Verknüpfung dient der Zuordnung; für den Verbrauch wird das Material zusätzlich mit der Aufgabe verknüpft.
- **Eingekauft** fragt die tatsächlich gekaufte Menge ab und addiert sie zum Bestand. Automatische Nachkäufe bleiben bei weiterhin zu niedrigem Bestand offen. Artikelnotizen sind auch beim Nachkauf sichtbar und bearbeitbar.

### Historie, Korrekturen und Rückgängig

- Eine Erledigung erzeugt einen Historieneintrag mit dem ursprünglichen Aufgabentext und dem gewählten Datum. Datum per **Heute**, Tageswechsel oder Kalender wählen; Kosten und Notizen ergänzen.
- Wartung, Reparatur, Prüfung, Kauf und eigene Ereignisarten nachtragen. In der Geräteakte steht die vollständige Historie. **Log** bündelt die Wartungs- und weiteren Serviceereignisse mit Datum, Erfassungszeit, Textsuche, Jahresfilter und Gerätelink. Mit **Käufe anzeigen** blendest du Käufe ein. Reine Notizen findest du in der Geräteakte.
- Historieneinträge bearbeiten oder entfernen. Verknüpfte Wartungsdaten werden nachgeführt; beim Entfernen eines gebuchten Verbrauchs wird die protokollierte Menge dem aktuellen Bestand wieder gutgeschrieben.
- Eine gerade gespeicherte Erledigung für 30 Sekunden mit **Rückgängig** zurücknehmen. Dabei werden auch zugehöriger Materialverbrauch und Aufgabenzustand zurückgesetzt. Zwischenzeitliche Änderungen werden geschützt.

### Einstellungen und Datenqualität

- Kategorien und Ereignisarten hinzufügen, umbenennen, entfernen und per Drag-and-drop sortieren; die jeweilige Anzahl zugehöriger Einträge sehen.
- Batterieschwelle per Schieberegler direkt mit einem Home-Assistant-Helfer synchronisieren. Fehlt der Standardhelfer, kannst du ihn mit der Schaltfläche in den Batterieeinstellungen ausdrücklich anlegen; alternativ kann ein vorhandener Helfer gewählt werden.
- Die drei Einstellungskacheln trennen **Batteriewarnung**, **Meldung innerhalb Home Assistant** und **Regionale Einstellungen** für Währung und Sprache. Geänderte Felder speichern beim Verlassen automatisch; bei Fehlern bleiben die Eingaben erhalten. Meldungen täglich, wöchentlich oder monatlich mit passender Uhrzeit und Wochentag bzw. Monatstag planen; bei kurzen Monaten gilt für fehlende Monatstage der letzte Tag. Eine Testmeldung lässt sich weiterhin auslösen.
- **Datenprüfung** aufrufen: fehlende HA-Geräte und Sensoren, unvollständige Batterieangaben, ungültige Materialzuordnungen, verwaiste Verknüpfungen und mögliche Dubletten mit Links zu den betroffenen Akten prüfen. Die Prüfung verändert keine Daten.
- Verzeichnis inklusive Gerätemodellen und Einstellungen als JSON exportieren und nach ausdrücklicher Bestätigung wiederherstellen. **Daten zurücksetzen** entfernt Gerätedaten, Aufgaben und Vorräte; Kategorien, Ereignisarten und allgemeine Einstellungen bleiben erhalten.

Auf Desktop und Smartphone bleiben dieselben Funktionen verfügbar. Auf dem Smartphone verwenden die Reiter Symbole und Verbrauchsmaterial-Kacheln dieselben sichtbaren Aktionen wie am Desktop. Die geöffnete Oberfläche aktualisiert Daten regelmässig und übernimmt Batteriewerte aus Home Assistant; offene Formulare werden dabei geschützt.

### Analyse

Ziehe die Kennzahlen und die beiden Diagramme am grauen Griff oben in der Mitte an ihren Platz. Die Reihenfolge bleibt pro Nutzer im jeweiligen Browser gespeichert. Alternativ verschiebst du eine fokussierte Kachel mit Alt und den Pfeiltasten.

**Erledigte Aufgaben** und **Kostenübersicht** zeigen für das gewählte Jahr Monatsbalken. Wähle **Alle**, um die Jahressummen als Linien zu vergleichen. Die Kostenübersicht trennt Anschaffungen von allen weiteren Kosten. Nur die Anzeige wird auf ganze Währungseinheiten gerundet. **Im Inventar ausblenden** nimmt ein Gerät auch aus der Kostenübersicht heraus. Die Historie bleibt erhalten.

## Voraussetzungen

- Home Assistant **2026.11.0 oder neuer**.
- Ein Administratorenkonto in Home Assistant. Oberfläche und Schnittstelle sind nur für Administratoren zugänglich.
- Keine Cloud-Anmeldung und kein Abonnement. Auch Geräte ohne Home-Assistant-Zuordnung können erfasst werden.

Die Oberfläche ist auf Deutsch, Englisch und Französisch verfügbar. Standardmässig folgt die Sprache Home Assistant oder dem System; in den regionalen Einstellungen lässt sie sich festlegen. Die Sprachwahl gilt auch für die Bestandsliste als PDF und die Benachrichtigungen. Ohne eigene Sprachwahl verwenden Benachrichtigungen die in Home Assistant konfigurierte Sprache. Datumsformat: `dd.mm.yy`; Dezimalzeichen: Punkt. Die Währung für Kosten ist einstellbar. Vorhandene Installationen behalten CHF; eine neue Einrichtung verwendet die Home-Assistant-Währung, sofern vorhanden.

## Installation

[![ZIP-Downloads](https://raw.githubusercontent.com/Raffaelloo22/homeassistant-wartungs-manager/download-badges/downloads-de.svg)](https://github.com/Raffaelloo22/homeassistant-wartungs-manager/releases)

Der Marketplace verwendet ab Version 1.3.1 das geprüfte Installationspaket `ha_wartung.zip`. Gezählt werden Downloads von `ha_wartung.zip` ab dem ersten Release mit Installationsdatei. Updates und wiederholte Downloads zählen mit. Frühere Downloads sind unbekannt.

### Marketplace

[Repository in Home Assistant öffnen](https://my.home-assistant.io/redirect/hacs_repository/?owner=Raffaelloo22&repository=homeassistant-wartungs-manager&category=integration).

Suche im Marketplace nach **Wartungs-Manager**. Lade die Integration herunter und starte Home Assistant neu, wenn du dazu aufgefordert wirst.

Anschliessend unter **Einstellungen → Geräte & Dienste → Integration hinzufügen** nach **Wartungs-Manager** suchen. Nach der Einrichtung steht **Wartung** in der Seitenleiste zur Verfügung.

[Einrichtung direkt starten](https://my.home-assistant.io/redirect/config_flow_start/?domain=ha_wartung).

### Manuell

1. Einen Release herunterladen.
2. Den Ordner `custom_components/ha_wartung` in das Home-Assistant-Konfigurationsverzeichnis unter `custom_components` kopieren. Den Namen `ha_wartung` beibehalten.
3. Home Assistant neu starten.
4. Die Integration unter **Einstellungen → Geräte & Dienste** hinzufügen.

Pro Home-Assistant-Instanz gibt es ein Wartungsverzeichnis. Es startet leer; der Release enthält keine Haushaltsdaten, importierten Geräte oder Beispielaufgaben.

## Erste Schritte

1. Unter **Geräte** ein neues Gerät anlegen oder **Import von Home Assistant** wählen. Gerätegruppen und Vorschau vor der Übernahme prüfen.
2. Kategorie festlegen und bei Wechselbatterien Typ und Anzahl eintragen. Bei manuellen Geräten wählst du unter **Bereich** einen vorhandenen Home-Assistant-Bereich aus. Mit **Kein Bereich** entfernst du die Zuordnung. Verknüpfte Geräte übernehmen ihren Bereich automatisch aus Home Assistant.
3. In der Geräteakte **Neue Aufgabe** wählen. Neue Aufgaben starten mit **Ohne Fälligkeit**; bei Bedarf einen Termin, ein Intervall, eine Saison oder eine Rotation einstellen.
4. Unter **Verbrauchsmaterial** Bestände erfassen und Material mit Aufgaben und Geräten verknüpfen.
5. Unter **Aufgaben** Erledigungen erfassen. Der Dialog fragt einen Bestandsabzug ab. Für 30 Sekunden steht **Rückgängig** bereit; Historieneinträge lassen sich auch danach bearbeiten.

**Jetzt** enthält fällige oder zu klärende Aufgaben. **Bald** umfasst morgen bis einschliesslich in 14 Tagen. **Alle** zeigt alle offenen Aufgaben. Erledigte einmalige Aufgaben stehen in der Historie. Wiederkehrende Aufgaben stehen bis zur nächsten Fälligkeit unter **Erledigte Aufgaben** in der Geräteakte.

## Eigene Dashboards und Automationen (optional)

Der Wartungs-Manager bietet bereits alle nötigen Funktionen, ohne dass zusätzliche Karten oder Dashboards eingerichtet werden müssen. Wer Wartungsaufgaben in ein eigenes Dashboard, beispielsweise ein Familienboard, integrieren möchte, kann diese nun automatisch übernehmen und Erledigungen direkt zurückmelden.

Als Administrator wählst du im visuellen Karteneditor zuerst das Gerät und dann die Aufgabe aus. Du kannst auch alle fälligen Wartungen oder eine schreibgeschützte Nachkaufliste anzeigen.

Mit der optionalen Gerätekarte suchst du als Administrator nach Gerät, Hersteller oder Bereich. Du siehst Foto, Verbrauchsmaterial und Wartungslog. Die Karte ist schreibgeschützt. Über das Logo gelangst du zur Geräteübersicht.

[Dashboard-Karten, Aktionen und YAML-Beispiele](docs/dashboard.md)

## Batteriewarnung und Messwertaufgaben

Der Wartungs-Manager erkennt Batteriesensoren mit Prozentwert am verknüpften Home-Assistant-Gerät automatisch, auch bei bereits erfassten Geräten. Unter **Gerät bearbeiten → Batteriesensor** kannst du einen bestimmten Sensor auswählen oder mit **Kein Batteriesensor** die Zuordnung ausschalten.

Die Batteriewarnung verwendet standardmässig `input_number.batterien_schwellwert`. Die App legt diesen Helfer nicht automatisch an. Fehlt er, erscheint in den Batterieeinstellungen eine Schaltfläche zum ausdrücklichen Anlegen mit einem Startwert von 20%. Vorhandene Werte bleiben erhalten. In den allgemeinen Einstellungen kann stattdessen ein vorhandener `input_number`-Helfer gewählt werden. Der Schieberegler unter **Einstellungen → Batteriewarnung** schreibt direkt in den ausgewählten Helfer. Die Währung für Kosten lässt sich ebenfalls in den allgemeinen Einstellungen festlegen.

Eine Warnung erscheint bei gültigem Batteriestand strikt unter der Schwelle. Unbekannte und ungültige Werte lösen keine Prozentwarnung aus. Bei nicht verfügbarem Helfer gilt ein gekennzeichneter Ersatzwert von 20%. Lager-, Archiv- und Papierkorb-Geräte sowie Geräte mit deaktivierter Batteriewarnung sind ausgeschlossen.

Prozentwarnungen werden in der Oberfläche berechnet. Sie sind keine separat gespeicherten Wartungsregeln und derzeit **nicht Teil der Hintergrundmeldung**. Ein erfasster Batteriewechsel verändert den vom Gerät gemeldeten Prozentwert nicht.

Für **Messwert** werden Sensor, Fälligkeitsschwelle und Zielwert erfasst. Das Formular zeigt den aktuellen Wert samt Einheit. Unbekannte, nicht verfügbare, wiederhergestellte oder nicht numerische Werte bleiben ausstehend. Sobald ein Messwert die Aufgabe fällig macht, schliesst ein späterer neuer Home-Assistant-Bericht am oder über dem Zielwert sie automatisch ab. Der Abschluss erscheint in der Historie; ein verknüpfter Materialbestand wird dabei nicht automatisch abgebucht.

## Aktualisierung und Diagnose

Beim Einrichten bestätigst du den lokalen Betrieb ohne Zugangsdaten. Sprache, Währung, Batteriewarnung und Benachrichtigungen legst du im Wartungs-Manager unter **Einstellungen** fest.

Das geöffnete Dashboard prüft etwa einmal pro Minute auf Änderungen. Home Assistant prüft auch bei geschlossenem Dashboard jede Minute Messwertziele, geplante Meldungen und die Tagesauswahl. Die Sensorwerte stammen aus Home Assistant. Wie oft neue Werte eintreffen, hängt von der jeweiligen Geräteintegration ab.

**Beispiel für eine Automation**

Du kannst montags direkt aus einer Home-Assistant-Benachrichtigung die Aufgabenplanung öffnen. Dafür brauchst du ein Administratorkonto. Für regelmässige Zusammenfassungen genügt die eingebaute Meldung in den Einstellungen.

```yaml
alias: Wartungsplanung am Montag
triggers:
  - trigger: time
    at: "08:00:00"
conditions:
  - condition: time
    weekday: [mon]
actions:
  - action: persistent_notification.create
    data:
      message: "[Wartungs-Manager öffnen](/wartung)"
```

Unter **Einstellungen → Geräte & Dienste → Wartungs-Manager** kannst du über das Menü des Eintrags Diagnosedaten herunterladen. Der Beitrag der Integration enthält nur den Ladestatus und bei geladenem Verzeichnis die Anzahl der Geräte, Regeln, Historieneinträge und Nachkaufaufträge. Prüfe vor dem Teilen auch die von Home Assistant ergänzten Systeminformationen.

Falls das Verzeichnis ungültig ist und keine gültige Rückfallkopie vorliegt, erscheint unter **Einstellungen → System → Reparaturen** ein Hinweis. Sichere zuerst den aktuellen Stand. Stelle eine geprüfte Home-Assistant-Sicherung mit gültigen Wartungsdaten wieder her. Nach erfolgreichem Laden verschwindet der Hinweis.

## Daten, Sicherung und Updates

Die Daten liegen lokal im Home-Assistant-Integrationsspeicher ausserhalb des Code-Verzeichnisses. Eine vollständige Home-Assistant-Sicherung mit Konfigurationsverzeichnis enthält sie. Es gibt keine Telemetrie oder automatische Übermittlung der Wartungsdaten.

Unter **Einstellungen → Daten exportieren und importieren** kann das Verzeichnis zusätzlich als JSON gespeichert werden. Exporte enthalten unter Umständen Namen, Seriennummern, Notizen und Kaufdaten. Sie sind privat zu behandeln. Ein Import ersetzt nach Bestätigung das vorhandene Verzeichnis; er führt es nicht zusammen.

Updates über Marketplace installieren und anschliessend einem Neustart-Hinweis folgen. Vor dem Update eine aktuelle HA-Sicherung erstellen. Die Domäne und der Speichername bleiben `ha_wartung`; vorhandene Verzeichnisse bleiben beim Austausch einer älteren Installation derselben Integration erhalten. Zwei Repositories mit dieser Domäne dürfen nicht gleichzeitig installiert werden.

**Daten zurücksetzen** entfernt Geräte, Gerätemodelle, Aufgaben, Historie, Nachkäufe und Verbrauchsmaterial endgültig. Kategorien, Ereignisarten mit Reihenfolge sowie allgemeine Einstellungen bleiben erhalten. Home-Assistant-Geräte, Helfer, Entitäten und Automationen werden nicht entfernt.

## Entfernen und erneute Einrichtung

Die Integration unter **Einstellungen → Geräte & Dienste** entfernen, danach ihren Code über Marketplace entfernen und gegebenenfalls neu starten. Der Seitenleisteneintrag verschwindet. Wartungsdaten und Batterieschwellenwert-Helfer bleiben erhalten. Bei erneuter Einrichtung kann das gespeicherte Verzeichnis wieder geladen werden.

Wer die Wartungsdaten entfernen möchte, exportiert vorher benötigte Angaben und führt **Daten zurücksetzen** vor dem Entfernen der Integration aus. Dieser Vorgang behält allgemeine Einstellungen, Kategorien und Ereignisarten. Einen nicht mehr benötigten Helfer separat in Home Assistant entfernen und vorher prüfen, ob ihn andere Automationen oder Dashboards nutzen. `.storage`-Dateien nicht von Hand bearbeiten.

## Fehlerbehebung und Einschränkungen

- **Seitenleiste fehlt:** Als Administrator anmelden, Einrichtung prüfen und Seite neu laden. Nach Updates einem Neustart-Hinweis folgen.
- **Messwert ausstehend:** Der Sensor muss existieren und eine Zahl liefern. Ein Textwert wie `not_charging` ist kein Batterie-Prozentwert.
- **Batteriewarnung bleibt:** Entscheidend ist die gemeldete Prozentzahl. Nach einem Wechsel muss der Sensor einen neuen Wert melden.
- **Duplikate bei der Sammelerfassung:** Die Vorschau prüfen. Vorhandene HA-Zuordnungen und Namenskonflikte werden übersprungen; anders benannte manuelle Akten selbst beurteilen.
- **Bestand unerwartet:** Materialzuordnung und Verbrauchsmenge der Aufgabe prüfen. Negative Bestände zeigen bei weiterem Verbrauchsmaterial fehlende Mengen an.
- **Meldung innerhalb Home Assistant:** Sie erscheint als persistente Mitteilung in Home Assistant und wird nicht per E-Mail oder mobilem Push versendet. Ihre Vorschau umfasst sieben Tage; der Filter **Bald** auf dem Dashboard umfasst 14 Tage.

Fehler und Wünsche über [Issues](https://github.com/Raffaelloo22/homeassistant-wartungs-manager/issues) melden. Versionen, reproduzierbare Schritte und anonymisierte Screenshots oder Logs angeben. Keine Exporte, Zugriffstoken oder privaten Haushaltsangaben veröffentlichen. Sicherheitshinweise stehen in [SECURITY.md](SECURITY.md), Entwicklungsinformationen in [CONTRIBUTING.md](CONTRIBUTING.md).

## Unterstützen

Wenn dir der Wartungs-Manager hilft, kannst du die Weiterentwicklung mit einem Kaffee unterstützen:

<a href="https://buymeacoffee.com/raffaelloo"><img src="docs/assets/buy-me-a-coffee.webp" alt="Wartungs-Manager auf Buy Me a Coffee unterstützen" width="218"></a>

## Lizenz

[MIT](LICENSE). Copyright © 2026 Raffaelloo22.
