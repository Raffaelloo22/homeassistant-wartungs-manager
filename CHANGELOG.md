# Änderungsverlauf

## 1.6.0

- Neue schreibgeschützte Dashboard-Karte für die Geräteakte mit Suche, Foto, Kaufdaten, Verbrauchsmaterial und aufklappbarem Wartungslog. Der Link im Kopf führt zur Geräteübersicht.
- Dashboard-Anleitung mit Beispielen und Screenshots für Geräte, Wartungen und Nachkäufe.
- Automatische Tests der Gerätekarte auf Deutsch, Englisch und Französisch.

## 1.5.0

- Gerät und Wartungsaufgabe lassen sich im visuellen Karteneditor ohne Eingabe der Aufgaben-ID auswählen.

- Offene Nachkäufe als schreibgeschützte To-do-Liste in Home Assistant.
- Aufklappbare Aufgabenhinweise und derselbe Erledigungsdialog auf Karte und im Wartungs-Manager.
- Fällige Wartungen per Home-Assistant-Aktion abrufen und einmal pro Fälligkeit mit optionalem Materialabzug erledigen (#29).
- Einzelabruf per `ha_wartung.get_task` und Ereignisse für Fälligkeit, Erledigung, Änderung und Löschung.
- Die Dashboard-Karte filtert nach Gerät, Bereich oder Kategorie und bietet pro Wartung einen Erledigungsdialog.
- Gerätefotos lassen sich im Modellformular per Drag-and-drop mit Vorschau hinzufügen oder ersetzen.
- Batteriesensoren mit Prozentwert werden auch bei vorhandenen Geräten und diagnostischen Entitäten erkannt. Die Auswahl lässt sich pro Gerät festlegen oder ausschalten (#28).

## 1.4.0

- Die Analyse zeigt verschiebbare Kennzahlen und Diagramme für erledigte Aufgaben und Kosten. Einzelne Jahre zeigen Monatsbalken, «Alle» zeigt den Jahresverlauf als Linien. Beträge werden nur für die Anzeige gerundet.
- Das Geräteinventar gruppiert nach Kategorie, Hersteller oder Bereich. Kaufpreise und weitere Kosten werden getrennt ausgewiesen. Einzelne Geräte lassen sich ausblenden.
- Beide Inventare unterstützen verschiebbare Spalten und PDF-Ausgabe. Verbrauchsmaterial zeigt kompaktere Kacheln.
- Geräte erhalten eine eigene Info-Seite. Filter, Historie, Datenprüfung und Übernahme von Modellangaben wurden überarbeitet.

## 1.3.2

- Englische und französische Übersetzungen in Ansichten, Formularen, Hinweisen und Fehlermeldungen ergänzt. Batteriehinweise behalten ihre Sprache auch bei Sensoraktualisierungen.
- Bestands-PDF und Home-Assistant-Benachrichtigungen berücksichtigen die Sprachwahl.
- Automatische Sprachprüfung für Deutsch, Englisch und Französisch im Release-Ablauf ergänzt.

## 1.3.1

- In der Geräteakte kennzeichnet ein Strich fehlende Angaben zu Gerät und Gerätemodell.
- Verbrauchsmaterial zeigt Bestand und Status ohne Balken. «Bearbeiten» steht über «Nachkaufen», der optionale Shop-Link daneben. Aufgeklappte Geräte nutzen die ganze Kachelbreite.
- Der Marketplace installiert die Integration aus dem geprüften Paket `ha_wartung.zip`. Ab dieser Version weist GitHub die ZIP-Downloads aus. Updates und wiederholte Abrufe zählen mit.

## 1.3.0

- Die Reihe 1.3 startet mit der überarbeiteten Geräteakte, sichtbaren Bereichen, neuen Modellfiltern und der automatischen Hilfe zur Tagesauswahl aus 1.2.38. Die Datenstruktur bleibt unverändert.

## 1.2.38

- Beim Anlegen und Bearbeiten eines Geräts bleibt der Bereich sichtbar. Für manuelle Geräte wählst du ihn selbst. Bei verknüpften Geräten siehst du den Bereich und den Hinweis «Wird von Home Assistant übernommen».
- In der Geräteakte sind die Angaben und Aktionen für Gerät und Modell getrennt. Ein Klick auf das Foto in Liste oder Galerie öffnet die Grossansicht, ein Klick auf den Namen die Geräteakte.
- Beim Bearbeiten von Geräten und Modellen bleiben «Abbrechen» und «Speichern» oben sichtbar. Die Einführungstexte nutzen die verfügbare Breite.
- Gerätemodelle lassen sich nach fehlenden Geräten, Bildern oder Links filtern.
- Bei leerer Tagesauswahl öffnet sich die Erklärung zu «Heute erledigen» automatisch.
- Acht neue Screenshots zeigen einen fiktiven Haushalt, einschliesslich der Modellgalerie.

## 1.2.37

- Ein Klick auf das Foto in der Geräteakte öffnet dieselbe Grossansicht wie beim Gerätemodell. Beim Schliessen bleibst du in der Geräteakte.
- Listen und Galerien verwenden kleine Vorschaubilder. Die Geräteakte und die Grossansicht laden bei Bedarf ein separates Bild mit bis zu 1200 Pixeln nach. Der Hintergrund wechselt je nach Bildhelligkeit zwischen Grau und Weiss.
- Der Datenexport und der Import berücksichtigen die hochauflösenden Bilder. Bestehende Bildzuordnungen bleiben erhalten. Für ältere Vorschaubilder kannst du das Original erneut hochladen.

## 1.2.36

- Die Geräteakte und die Listen für Geräte und Gerätemodelle wählen jetzt wie die Galerien den Bildhintergrund automatisch. Helle Geräte erscheinen auf dunklem Grund, dunkle auf hellem. Die Farbe der Listenzeilen bleibt unverändert.

## 1.2.35

- **Gerätemodelle** ist der neue Name für «Gerätetypen». Die Einführung und das Geräteformular erklären, welche Angaben alle Geräte eines Modells teilen und welche zum einzelnen Gerät gehören.
- Beim Bearbeiten eines Modells siehst du, wie viele Geräte von der Änderung betroffen sind.
- In beiden Galerien erhalten helle Gerätebilder einen dunklen und dunkle Gerätebilder einen hellen Hintergrund. Transparente Bildränder bleiben bei der Farbauswahl unberücksichtigt.

## 1.2.34

- In der Liste und Galerie von **Geräten** und **Gerätemodellen** erscheinen Weblinks im gleichen Grau wie die Detailangaben. Die Unterstreichung bleibt erhalten.
- In der **Geräteakte** heisst das Feld «Standort» jetzt «Bereich», wie in Home Assistant.

## 1.2.33

- **Geräte und Gerätemodelle** zeigen in Liste und Galerie neben den Detailangaben einen anklickbaren **Link**, sofern eine Webadresse hinterlegt ist. Der Link öffnet sich in einem neuen Tab. Geräte ohne eigenen Link verwenden den Link ihres Gerätemodells.

## 1.2.32

**Vor dem Update** empfehlen wir eine JSON-Sicherung unter **Einstellungen → Daten exportieren und importieren**. Die neue Version stellt das Datenformat beim ersten Laden automatisch um. Für eine Rückkehr zur alten Version benötigst du die vorherige Sicherung.

- **Gerätemodelle** bündeln Hersteller, Modell, Kategorie, Batterie und Foto. Der Import aus Home Assistant berücksichtigt die Gerätemodelle.
- **Geräte und Gerätemodelle** lassen sich als Liste oder Galerie anzeigen. Farbige Abschnittstitel mit Anzahl und Trennlinie machen die Kategorien leichter erkennbar. Neue Filter zeigen Geräte ohne Bereich und Gerätemodelle ohne Foto.
- Fotos lassen sich direkt bei den Gerätemodellen verwalten und vergrössern. Beim Entfernen eines Modells bleiben die Geräte und ihre Historie bestehen. Gemeinsam genutzte Fotos bleiben erhalten.
- Kaufdaten stehen in der Historie. Fehlt ein Kaufeintrag, übernimmt der Wartungs-Manager das bisherige Kaufdatum oder den Kaufzeitraum. Vorhandene Kaufeinträge haben Vorrang.

## 1.2.31

- Die Geräteübersicht zeigt ein kleines Gerätefoto. Fehlt ein Foto, bleibt das Gerätesymbol sichtbar.
- In der Bildbibliothek können mehrere Geräte dasselbe Motiv verwenden. Bei neuen Geräten schlägt der Wartungs-Manager ein passendes Foto vor, wenn Hersteller und Modell eindeutig übereinstimmen.
- Unter **Einstellungen → Bildbibliothek** lassen sich Bildpakete importieren und die Zuordnungen prüfen. Die Datensicherung enthält auch die Bildbibliothek.
- Manuell erfassten Geräten lässt sich ein Home-Assistant-Bereich zuweisen. Verknüpfte Geräte übernehmen ihren Bereich weiterhin automatisch.

## 1.2.30

- Die Geräteakte zeigt Foto oder Symbol, Stammdaten, Notizen und Verknüpfungen in einer gemeinsamen Kachel. Duplizieren und Entfernen sind im Drei-Punkte-Menü erreichbar.
- Aufgaben und Historie stehen auf grossen Bildschirmen nebeneinander und auf schmalen untereinander. Der Gerätename entfällt in den einzelnen Aufgabenkarten.
- Die Geräteakte blendet die Such- und Filterleiste aus. Beim Zurückkehren zur Übersicht bleiben die gewählten Filter erhalten.

## 1.2.29

- «Heute erledigen» zeigt den Tagesfortschritt als Ring. Farbige Zeitangaben machen überfällige und bevorstehende Aufgaben leichter erkennbar.
- Geräte- und Aufgabenkarten übernehmen passende Symbole aus Home Assistant. Bei fehlenden oder mehrdeutigen Symbolen bleibt die bisherige Zuordnung erhalten.
- In der Geräteakte lassen sich kleine Gerätefotos hinterlegen. Gerätekarten zeigen den Batteriestand grafisch.
- Verbrauchsmaterial erhält Bestandsbalken. Das Log gruppiert Ereignisse nach Monaten und kann Käufe einblenden.
- In den Einstellungen führen acht Kennzahlen direkt zu den zugehörigen Einträgen. Ein Diagramm zeigt die erledigten Aufgaben pro Monat.

## 1.2.28

- In der Geräteakte stehen «Bearbeiten» und «Entfernen» bei erledigten Aufgaben untereinander. Lange Titel, Termine und der nächste Schritt einer Wartungsrotation haben mehr Platz.
- Kopfzeile, Navigation und Einstellungskacheln beginnen an derselben linken Kante.
- Bei sichtbarer Home-Assistant-Seitenleiste entfällt der zweite Menüknopf. Auf schmalen Bildschirmen und bei ausgeblendeter Seitenleiste bleibt er verfügbar.

## 1.2.27

- Die Aufgabenansicht zeigt den Fortschritt für heute. Auf Gerätekacheln steht der nächste Termin.
- Beim Verbrauchsmaterial zeigen «Ausreichend», «Knapp» und «Aufgebraucht» den Bestand an. Das Log stellt Ereignisse als Zeitverlauf dar.
- Home Assistant erhält eine Diagnosefunktion und übersetzte Reparaturhinweise. Die Geräteabfrage nutzt die neue Schnittstelle für das Geräteverzeichnis.
- Zusätzliche Tests prüfen unter anderem die Tagesauswahl, Fälligkeitsregeln und die Wiederherstellung von Daten.

## 1.2.26

- Datumsfelder akzeptieren gültige Zahlenangaben wie `3.12.26` ohne führende Nullen. Zweistellige und vierstellige Jahreszahlen werden unterstützt; unmögliche Kalenderdaten bleiben ungültig.


## 1.2.25

- Die Einführung zeigt nach dem Import das Gerätedossier, öffnet dort eine Wartungsaufgabe und führt anschliessend durch Verbrauchsmaterial, Log und Einstellungen zurück zur Geräteübersicht.
- Die Sensorauswahl für Messwert-Aufgaben ist ein gerätebezogenes Pulldown. Der aktuelle Sensorwert wird im Formular angezeigt und hervorgehoben.
- Änderungen am Frontend werden nach einem Home-Assistant-Neustart durch eine dateibasierte Modulversion zuverlässig neu geladen.

## 1.2.24

- Gerätesammelerfassung in «Import von Home Assistant» umbenannt.
- Messwert-Aufgaben erhalten einen Zielwert und können nach Eintritt der Fälligkeit durch einen späteren neuen Home-Assistant-Sensorbericht am Zielwert automatisch abgeschlossen werden. Die Erledigung wird in der Historie dokumentiert.
- Geführte Einführung für neue Nutzer ergänzt: Home-Assistant-Geräte importieren, Gerät erfassen, Wartungsaufgabe erstellen und anschliessend die Aufgabenansicht kennenlernen. Die Einführung startet bei einem leeren Verzeichnis und kann in den Einstellungen erneut geöffnet werden.

## 1.2.23

- Aufgaben werden nach Fälligkeitsdatum, Kategorienreihenfolge und Gerätename sortiert; Aufgaben ohne Fälligkeit stehen am Schluss.
- Die Filter «Jetzt» und «Bald» zeigen nur Aufgaben mit Fälligkeitsdatum. Der neue Filter «Ohne Fälligkeit» zeigt offene Aufgaben ohne Datum.

## 1.2.22

- Wiederherstellungen funktionieren auch dann, wenn verknüpfte Home-Assistant-Geräte oder Sensoren nicht mehr registriert sind; vorhandene Verknüpfungen werden weiterhin geprüft.
- Ungültige aktuelle Sensorwerte verdrängen keine gültige manuelle Messung. Beim Entfernen eines Erledigungseintrags werden dessen Messwertänderungen sicher zurückgenommen.
- Ein ungültiger Datenspeicher kann aus einer gültigen Rückfallkopie wiederhergestellt werden. Importierte Rückfallkopien werden vor dem Ersetzen geprüft.
- Wochenmeldungen speichern den Versandmarker vor dem Versand, damit Fehler keine doppelten Meldungen erzeugen.
- Verbrauchsmaterial ohne Mengenangabe kann gespeichert werden. Generische Speichervorgänge können keine internen Status- und Zeitstempel überschreiben.
- Ungültige Kostenwerte bei der Erledigung werden abgewiesen; technische Details ungültiger WebSocket-Anfragen werden nicht mehr an die Oberfläche weitergegeben.

## 1.2.21

- Die Auswahl für «Heute erledigen» wird um Mitternacht in der Home-Assistant-Zeitzone zurückgesetzt und beim Laden nach einem Tageswechsel bereinigt.
- Die gebuchte Ausführungszeit wurde aus Formularen und Datenmodell entfernt; gespeicherte Werte werden bereinigt.
- Aufgabenanzahlen bleiben bei deutscher Sprache deutsch. Notizen in Gerätekacheln nutzen die volle Kachelbreite.

## 1.2.20

- «Batterie ersetzen» füllt einen noch leeren Aufgabennamen mit «Batterie ersetzen» und setzt den Batterietyp des Geräts nur dann als Verbrauchsmaterial ein, wenn das Feld noch leer ist. Vorhandene Aufgaben- und Materialangaben bleiben unverändert.

## 1.2.19

- Schaltfläche «Batterie ersetzen» im Formular für Wartungsaufgaben ergänzt, wenn beim zugehörigen Gerät ein Batterietyp erfasst ist. Die Schaltfläche wählt diesen Batterietyp als Verbrauchsmaterial aus.

## 1.2.16

- Versionsdatum direkt hinter der Versionsnummer in den Einstellungen ergänzt. Die interne Datenrevision wird dort nicht mehr angezeigt.

## 1.2.15

- Batteriewarnungen in den Gerätekacheln sind kontrastreicher und fett hervorgehoben. Der blassrosa Hintergrund wurde entfernt.

## 1.2.14

- Info-Symbol direkt neben der Fälligkeitsregel im Aufgabenformular ergänzt. Eine aufklappbare Hilfe erklärt alle sieben Regelarten mit Beispielen, ohne eingegebene Formulardaten zu verwerfen.
- Unterschiede bei Einmalaufgaben, offenen Intervallen, Saison-Wochentagen, Messwertgrenzen und Geräteanzeigen erläutert.
- Allgemeine Einstellungen in drei eigene Kacheln für Batteriewarnung, Home-Assistant-Meldung und Währung aufgeteilt.
- Manuelle Gerätezuordnung benötigt wieder eine ausdrücklich gewählte Kategorie. Automatische Namens-/Hersteller-/Modellregeln und die Option «Automatisch zuordnen» entfernt; nicht zugeordnete Geräte erscheinen unter «Ohne Kategorie».

## 1.2.13

- Gerätekacheln zeigen den Batteriestand ohne zusätzlichen Warnschwellentext.
- Ausschliesslich der gemessene Prozentwert erscheint rot, wenn er unter dem aktuellen Schwellenwert liegt. Sensor- und Schwellenwertänderungen aktualisieren die Farbe unmittelbar; unbekannte Werte bleiben neutral.

## 1.2.12

- Verbrauchsmaterial-PDF auf A4-Querformat umgestellt, weiterhin eine kompakte Zeile je Artikel.
- Vor den Geräten erscheint bei Batterien der dynamische Gesamtbedarf aus derselben Berechnung wie in der App, beispielsweise «20 Geräte benötigen 24 Batterien». Unbekannte Mengen bleiben als solche erkennbar.
- Lange Listen behalten einen lesbaren Restzähler; Suche, Zuordnungsfilter, Logo sowie Datum, Uhrzeit und Seitenzahl bleiben erhalten.

## 1.2.11

- Gezielte Änderungsmarkierung für ausgewählte Geräte über die Admin-Schnittstelle. Sie verwendet die aktuelle Home-Assistant-Zeit und verändert ausschliesslich den Änderungszeitstempel; Gerätedaten, Erfassungsdatum und Aufgaben bleiben erhalten.

## 1.2.10

- Gerätefilter «Änderungen» berücksichtigt Erfassungsdatum und letzten Änderungszeitpunkt unabhängig voneinander: gestern erfasst und heute bearbeitet erscheint in beiden Tagesfiltern. Aufgaben und Historie bleiben ausgenommen.
- Neu erfasste Importgeräte ohne Erfassungsdatum erhalten einen Zeitstempel. Mitgelieferte Datierungen und bestehende Geräte bleiben unverändert; eine Datenwiederherstellung wird nicht als neue Erfassung datiert.

## 1.2.9

- Geräte nach Änderungen filtern: heute, gestern, vergangene 7 oder 30 Tage. Aufgaben, Historie und laufende Home-Assistant-Messwerte ändern den Gerätezeitstempel nicht. Ältere Geräte ohne verlässlichen Zeitstempel bleiben unter „Alle“ sichtbar.
- „Duplizieren“ in der Geräteakte: Stammdaten vor dem Anlegen prüfen, eindeutigen Namen erhalten und die Kopie als aktives Gerät speichern. Seriennummer, HA-/Sensorzuordnungen, Geräteverknüpfungen, Aufgaben und Historie werden nicht übernommen; Bestände bleiben unverändert. Wiederholte Speicherversuche erzeugen keine zusätzliche Kopie.

## 1.2.8

- Hinweistext im Verbrauchsmaterial entfernt.
- Gerätezuordnung direkt rechts neben die Artikelanzahl in die gemeinsame Filterleiste verschoben; auf schmalen Bildschirmen passt sich die Zeile an.

## 1.2.7

- Zuordnungsfilter „Gerätezuordnung: Alle | mit | ohne“ für Kacheln, Liste und PDF; der PDF-Export berücksichtigt die Auswahl zusätzlich auf der Serverseite.
- Zusatzzeilen unter dem PDF-Titel entfernt; Datum und Uhrzeit stehen mittig in der Fusszeile jeder Seite.

## 1.2.6

- PDF-Lagerliste verdichtet: eine Schriftfamilie und eine feste Zeile je Artikel, Bestand und Einheit nebeneinander.
- Lange Angaben werden sichtbar gekürzt; Gruppentitel erscheinen nur einmal. Seitenumbrüche teilen keine Materialzeilen mehr.
- Wartungs-Manager-Logo in der Fusszeile jeder PDF-Seite.

## 1.2.5

- PDF-Export der gefilterten Verbrauchsmaterial-Lagerliste, mit Titel, Datum, Gruppen und Seitenzahlen.

- Option „Nicht nachkaufen“ für Batterietypen: automatische Nachkaufaufträge und Nachkaufaktion ausblenden, beispielsweise für Akkus. Die Nachkaufgrenze bleibt für ein späteres Wiedereinschalten erhalten.

## 1.2.4

- Batterietyp im Geräteformular aus den erfassten Typen auswählen; bestehende Sondertypen bleiben erhalten.

- Batteriekacheln zeigen die Anzahl zugeordneter Geräte und den summierten Batteriebedarf, auch auf Smartphones. Unbekannte Mengen werden ausdrücklich gekennzeichnet.

- Optionaler Zuordnungsfilter im Verbrauchsmaterial blendet Batterien und weitere Artikel ohne zugeordnete Geräte aus. Kombinierbar mit der Textsuche in Kacheln und Liste; Bestände und Zuordnungen bleiben erhalten.

## 1.2.3

- Grauer Hintergrund füllt auch bei kurzen oder leeren Ansichten die gesamte Bildschirmhöhe.
- Auswahl des Batterieschwellenwert-Helfers unter die Batteriewarnung verschoben.
- Währung und Meldungseinstellungen speichern geänderte Felder beim Verlassen automatisch.
- Meldungen täglich, wöchentlich oder monatlich planen; bestehende Wochenpläne bleiben erhalten.
- Verbrauchsmaterial innerhalb jeder Listengruppe alphabetisch nach der Bezeichnung sortiert.

## 1.2.2

- Verbrauchsmaterial-Liste in Batterien und weiteres Material gruppiert; die Bezeichnung öffnet direkt das Bearbeitungsfenster.
- Darstellungsumschalter rechtsbündig, Gerätenamen näher an der Bezeichnung und Hinweistext ausschliesslich in der Kachelansicht.
- Sofortiger Jahresfilter im Log, kombinierbar mit der Textsuche.
- Allgemeine Angaben, Batterieschwellenwert und Wochenmeldung direkt in der ersten Einstellungskachel statt in separaten Fenstern.

## 1.2.1

- Kompakte Liste als reine Lagerliste mit Menge, Bezeichnung und zugeordneten Geräten, ohne Aktionsknöpfe und Nachkaufgrenzen. Suche, Artikelanzahl und Darstellungsumschalter stehen in einer gemeinsamen Zeile.

- „Entfernen“ für Batterietypen und weiteres Verbrauchsmaterial in das jeweilige Bearbeitungsfenster verschoben. Kacheln und mobile Aktionsmenüs zeigen nur noch die übrigen Aktionen; die bestehende Sicherheitsabfrage bleibt erhalten.

## 1.2.0

- Sofortige Textsuche im Verbrauchsmaterial, einschliesslich Batterien, Notizen und zugeordneter Geräte.
- Umschalter zwischen Kacheln und einer kompakten Liste mit Beständen, Nachkaufgrenzen und Aktionen.
- Optionale Shop-Links für Batterietypen und weitere Materialien, direkt beim Artikel und bei zugehörigen Nachkaufaufträgen erreichbar.

## 1.1.1

- Konfigurationsschema für die ausschliessliche Einrichtung über Home-Assistant-Geräte & Dienste ergänzt; dadurch entfällt die hassfest-Warnung.
- GitHub-Actions auf die aktuellen Hauptversionen mit nativer Node-24-Laufzeit aktualisiert.
- Testanmeldungen im Home-Assistant-Lebenszyklus über den gespeicherten Refresh-Token erneuern; ungültige neue Zugangsdaten werden sofort als Testfehler gemeldet.
- Geräte-, Aufgaben- und Verbrauchsmaterialdaten sowie vorhandene Funktionen bleiben erhalten.

## 1.1.0

Erste öffentliche Version des Wartungs-Managers.

- Lokales Geräteverzeichnis mit manuellen Geräteakten und Verknüpfungen zu Home-Assistant-Geräten.
- Einmalige, wiederkehrende, saisonale, rotierende und sensorgestützte Wartungsaufgaben, bearbeitbare Historie und Rückgängig-Funktion für Erledigungen.
- Bestand für Batterien und weiteres Verbrauchsmaterial mit Notizen, Zuordnungen, Bestandsabzügen und Nachkaufaufträgen.
- Kompakte Verbrauchsmaterialansicht auf Smartphones, anpassungsfähige Navigation und ausgeglichene Abstände im Kopfbereich.
- Einstellbare Währung für Kosten und auswählbarer Helfer für die Batterieschwelle mit kompatiblen Standardwerten für bestehende Installationen.
- Leerer Anfangsdatenbestand, MIT-Lizenz, mitgelieferte Symbole sowie Einrichtung auf Deutsch und Englisch.
- Paketmetadaten für Marketplace/HACS und automatisierte Veröffentlichungsprüfung.

Die Domäne und der Speichername bleiben `ha_wartung`; vorhandene Wartungsverzeichnisse aus früheren privaten Installationen bleiben erhalten.
