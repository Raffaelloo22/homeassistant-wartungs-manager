const operationId = () => typeof crypto.randomUUID === 'function' ? crypto.randomUUID() : '10000000-1000-4000-8000-100000000000'.replace(/[018]/g,c=>(Number(c)^crypto.getRandomValues(new Uint8Array(1))[0]&15>>Number(c)/4).toString(16));
const E = value => String(value ?? '').replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dateText = value => String(value??'').replace(/^(\d{4})-(\d{2})-(\d{2})$/,(_,y,m,d)=>`${d}.${m}.${y.slice(-2)}`).replace(/^(\d{4})-(\d{2})$/,(_,y,m)=>`${m}.${y.slice(-2)}`);
// Sort imprecise periods by their stated year/month without changing the displayed precision.
const historySortKey = log => {
  const raw=String(log.event_date||log.event_period||'').trim();
  let m=raw.match(/^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/);
  if(m)return Number(m[1])*10000+Number(m[2]||0)*100+Number(m[3]||0);
  m=raw.match(/^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})$/);
  if(m)return Number(m[3].length===2?'20'+m[3]:m[3])*10000+Number(m[2])*100+Number(m[1]);
  const year=raw.match(/\b(\d{4})\b/);if(!year)return -1;
  const month=/ende/i.test(raw)?12:/mitte/i.test(raw)?6:/anfang/i.test(raw)?1:0;
  return Number(year[1])*10000+month*100;
};
const compareHistory = (a,b) => historySortKey(b)-historySortKey(a)||(Date.parse(b.recorded_at)||0)-(Date.parse(a.recorded_at)||0)||String(a.id).localeCompare(String(b.id));
const datesInText = value => String(value??'').replace(/\b(\d{4})-(\d{2})-(\d{2})\b/g,(_,y,m,d)=>`${d}.${m}.${y.slice(-2)}`).replace(/\b(\d{2})\.(\d{2})\.(\d{4})\b/g,(_,d,m,y)=>`${d}.${m}.${y.slice(-2)}`);
const dateTimeText = (value,locale='de-CH') => new Date(value).toLocaleString(locale,{day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit'});
const dateInputValue = (value,kind='date') => {
  const raw=String(value||'').trim();if(!raw)return '';
  let year,month,day=1;
  const iso=raw.match(kind==='month'?/^(\d{4})-(\d{2})$/:/^(\d{4})-(\d{2})-(\d{2})$/);
  if(iso){year=Number(iso[1]);month=Number(iso[2]);day=Number(iso[3]||1);}else{
    const short=raw.match(kind==='month'?/^(\d{2})\.(\d{2})$/:/^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})$/);
    if(!short)throw Error(kind==='month'?'Bitte den Monat als mm.yy eingeben.':'Bitte das Datum als d.m.yy oder d.m.yyyy eingeben.');
    const yearText=short[kind==='month'?2:3],y=Number(yearText);year=yearText.length===4?y:y+(y>=70?1900:2000);month=Number(short[kind==='month'?1:2]);if(kind!=='month')day=Number(short[1]);
  }
  const test=new Date(0);test.setUTCHours(0,0,0,0);test.setUTCFullYear(year,month-1,day);if(year<1||year>9999||test.getUTCFullYear()!==year||test.getUTCMonth()!==month-1||test.getUTCDate()!==day)throw Error('Dieses Datum ist ungültig.');
  return `${String(year).padStart(4,'0')}-${String(month).padStart(2,'0')}`+(kind==='month'?'':`-${String(day).padStart(2,'0')}`);
};
const decimalInputText = value => String(value??'').replace(/[’']/g,'').replace(/,/g,'.').replace(/−/g,'-');
const batteryType = value => value.replace(/^\d+\s*[×x]\s*/,'').replace(/^CR123A.*$/i,'CR123A').replace(/^9\s*V$/i,'9V').trim();
const searchText = value => String(value??'').normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase().replace(/[ßẞ]/g,'ss').replace(/æ/g,'ae').replace(/œ/g,'oe').replace(/ø/g,'o').replace(/ł/g,'l').replace(/[đð]/g,'d').replace(/ı/g,'i').replace(/ae/g,'a').replace(/oe/g,'o').replace(/ue/g,'u').replace(/[^\p{L}\p{N}\s]/gu,'').replace(/\s+/g,' ').trim();
const errorMessage = error => {
  if(typeof error === 'string' && error.trim())return error;
  for(const value of [error?.message,error?.error?.message,error?.body?.message,error?.data?.message,error?.error]){
    if(typeof value === 'string' && value.trim())return value;
  }
  if(error?.code==='connection_lost'||error?.code==='not_connected')return 'Verbindung zu Home Assistant unterbrochen. Bitte kurz warten und erneut speichern. Deine Eingaben bleiben erhalten.';
  return 'Die Änderung konnte nicht gespeichert werden. Bitte die Verbindung prüfen und erneut versuchen. Deine Eingaben bleiben erhalten.';
};
const S = {no_due:'Ohne Fälligkeit',planning:'Einplanen',overdue:'Überfällig',due:'Fällig',soon:'Bald fällig',scheduled:'Geplant',measurement_pending:'Messwert ausstehend',ok:'In Ordnung',archived:'Archiviert',on_demand:'Nach Geräteanzeige'};
const UI_UPCOMING_DAYS=14; // Dashboard filter and groups; backend/digest keeps its seven-day window.
const UI_TRANSLATIONS={
  en:{
    "Daten wurden geändert. Bitte Ansicht aktualisieren.": "The data has changed. Refresh the view.",
    "Die Daten wurden zwischenzeitlich geändert. Deine Eingaben bleiben erhalten. Verlasse das Feld erneut, um es nochmals zu speichern.": "The data has changed. Your entries are still here. Leave the field again to save.",
    "Die Daten wurden zwischenzeitlich geändert. Deine Eingaben bleiben erhalten. Bitte prüfe sie und klicke erneut auf Speichern.": "The data has changed. Your entries are still here. Check them and save again.",
    "Keine Auswahl": "No tasks selected", "Alles erledigt": "All done", "Eine Aufgabe übrig": "One task left", "Aufgaben übrig": "tasks left", "Tagesauswahl erklären": "About today’s tasks", "Gerätefoto (optional)": "Device photo (optional)", "Foto entfernen": "Remove photo", "Foto konnte nicht geladen werden.": "Could not load photo.", "Erledigte Aufgaben pro Monat": "Tasks completed per month", "Monat unbekannt": "Unknown month",
    "Käufe anzeigen":"Show purchases", "Käufe ausblenden":"Hide purchases", "Batteriewarnungen": "Battery warnings", "Anschaffungswert": "Purchase value", "Wartungskosten": "Maintenance costs", "Keine passenden Einträge.": "No matching entries.", "Erfasste Käufe aktiver Geräte": "Recorded purchases of active devices", "Wartungen mit Kosten": "Maintenance entries with costs", "Details schliessen": "Close details",
    "Aktive Geräte": "Active devices", "Jetzt fällige Aufgaben": "Tasks due now", "Nächste 14 Tage": "Next 14 days", "Offene Nachkäufe": "Open purchases",
    "Erledigt heute": "Completed", "Ausreichend": "Sufficient", "Knapp": "Low", "Aufgebraucht": "Out of stock", "Wartungsverzeichnis ist nicht geladen.": "Maintenance directory is not loaded.", "Ungültige Anfrage. Bitte Ansicht aktualisieren.": "Invalid request. Refresh the view.", "Änderung konnte nicht gespeichert werden. Bitte aktualisieren.": "Could not save the change. Refresh the view.", "Zwischenzeitlich geändert. Bitte Ansicht aktualisieren.": "Data changed. Refresh the view.", "Der Tag hat gewechselt. Bitte die Tagesauswahl aktualisieren.": "The day has changed. Refresh today’s tasks.", "Die Auswahl enthält eine nicht mehr verfügbare Aufgabe.": "The selection contains a task that is no longer available.", "Ungültiger Tagesfortschritt.": "Invalid daily progress.", "Nächster Termin": "Next due",
    'Wartungs-Manager':'Maintenance Manager','Aufgaben':'Tasks','Geräte':'Devices','Verbrauchsmaterial':'Consumables','Log':'Log','Einstellungen':'Settings','Zu erledigen':'To do','Heute erledigen':'Do today','Für heute erledigen':'Mark for today','Heute-Aufgaben auswählen':'Select tasks for today','Noch keine Aufgaben für heute ausgewählt. Wähle unten Aufgaben aus.':'No tasks selected for today. Select tasks below.','Bald fällig':'Due soon','Geplant':'Planned','Nach Geräteanzeige':'When prompted by device','Nachkaufen':'To buy','Aufgabe hinzufügen':'Add task','Erste Schritte':'Getting started','Einführung':'Introduction','Weiter':'Next','Zurück':'Back','Einführung beenden':'Finish introduction','Einführung schliessen':'Close introduction','Import von Home Assistant':'Import from Home Assistant','Home-Assistant-Geräte importieren':'Import Home Assistant devices','Gerät erfassen':'Add a device','Wartungsaufgabe erfassen':'Create a maintenance task','Aufgaben verwalten':'Manage tasks','Die kurze Einführung zeigt Import, Geräteerfassung und das Anlegen einer Wartungsaufgabe.':'This short guide covers importing devices, adding a device, and creating a maintenance task.',"Wähle zuerst die Gerätegruppen für den Import. Prüfe dann in der Vorschau, welche Geräte du übernehmen möchtest. Fehlende Gerätemodelle werden automatisch angelegt.":"Choose device groups, then review the devices to import. Missing device models are created automatically.",'Nicht jedes Gerät ist in Home Assistant vorhanden oder für die App geeignet. Ergänze fehlende Geräte hier manuell.':'Not every device is available in Home Assistant or relevant to the app. Add missing devices here manually.','Wähle ein Gerät und lege eine Aufgabe mit passender Fälligkeitsregel an. Messwert-Aufgaben können sich anhand neuer Sensorberichte automatisch erledigen.':'Choose a device and create a task with a suitable due rule. Measurement tasks can complete automatically from new sensor reports.','Hier findest du fällige, bald fällige und geplante Aufgaben. Du kannst Aufgaben für heute vormerken und ihre Erledigung später dokumentieren.':'Here you can see due, upcoming, and planned tasks. Mark tasks for today and record their completion when finished.','Zielwert für Erledigung (≥)':'Completion target (≥)','Ein neuer Home-Assistant-Messwert am Zielwert erledigt die Aufgabe automatisch.':'A new Home Assistant sensor report at or above the target completes the task automatically.','Nachkauf hinzufügen':'Add purchase request','Gerät oder Aufgabe suchen':'Search device or task','Jetzt':'Now','Bald':'Soon','Alle':'All','Heute':'Today','Gestern':'Yesterday','letzte Woche':'Last week','letzten Monat':'Last month','Anpassungen von':'Changes since','Alle Kategorien':'All categories','Alle Bereiche':'All areas','Kategorie filtern':'Filter category','Bereich':'Area','Kein Bereich':'No area','Bereich nicht verfügbar':'Area unavailable','Jahr filtern':'Filter year','Darstellung':'View','Kacheln':'Cards','Galerie':'Gallery','Geräteansicht':'Device view','Liste':'List','PDF':'PDF','Gerätezuordnung:':'Device assignment:','mit':'with','ohne':'without','Batterien':'Batteries','Weitere Verbrauchsmaterialien':'Other consumables','Batterietyp hinzufügen':'Add battery type','Weiteres Verbrauchsmaterial hinzufügen':'Add consumable','Benötigt für':'Needed by','Geräte anzeigen':'Show devices','Kein aktives Gerät zugeordnet':'No active device assigned','Batterie':'Battery','Stück':'pieces','Bestand ändern':'Change stock','Bearbeiten':'Edit','Entfernen':'Remove','Eingekauft':'Purchased','Speichern':'Save','Abbrechen':'Cancel','Zurück zur Geräteübersicht':'Back to device list','Daten bearbeiten':'Edit details','Neue Aufgabe':'New task','Aufgabe nachtragen':'Record task','Batteriewechsel erfassen':'Record battery change','Duplizieren':'Duplicate','Manuelle Geräteakte':'Manual device record','Kategorie:':'Category:','Historie':'History','Erledigte Aufgaben':'Completed tasks','Keine offenen Aufgaben.':'No open tasks.','Noch keine Einträge.':'No entries yet.','Gerätebestand':'Device status','Aktiv':'Active','Lager':'Storage','Archiv':'Archive','Papierkorb':'Trash','Neues Gerät':'New device','Sammelerfassung von Home Assistant Geräten':'Bulk add Home Assistant devices','Aufgaben':'Tasks','Erledigt':'Complete','Planen':'Plan','Prüfen':'Check','Erfassen':'Record','Überfällig seit':'Overdue since','Fällig':'Due','Status':'Status','Nach Geräteanzeige':'When prompted by device','Keine passenden Aufgaben.':'No matching tasks.','Keine offenen Einkäufe.':'No open purchases.','Keine Aufgaben für diese Auswahl.':'No tasks for this selection.','Vorrat:':'Stock:','Noch kein Verbrauchsmaterial erfasst.':'No consumables added yet.','Keine passenden Artikel. Passe die Suche oder den Zuordnungsfilter an.':'No matching items. Adjust the search or assignment filter.','Gerät suchen':'Search device','Gerätename, Bereich oder Typ':'Device name, area, or type','Gerätenamen oder Bereich eingeben.':'Enter a device name or area.','Keine weiteren passenden Geräte gefunden.':'No more matching devices.','Auf einen Kategorienamen klicken, um die zugeordneten Geräte anzuzeigen.':'Select a category name to view its devices.','Kategorien bearbeiten':'Edit categories','Umbenennen':'Rename','Kategorie hinzufügen':'Add category','Allgemeine Einstellungen':'General settings','Batteriewarnung':'Battery warning','Meldung innerhalb Home Assistant':'Home Assistant notification','Meldung in Home Assistant anzeigen':'Show notification in Home Assistant','Häufigkeit':'Frequency','Täglich':'Daily','Wöchentlich':'Weekly','Monatlich':'Monthly','Lokale Uhrzeit':'Local time','Zeitzone:':'Time zone:','Währung':'Currency','Währung (z. B. CHF, EUR, USD)':'Currency (e.g. CHF, EUR, USD)','Daten exportieren und importieren':'Export and import data','Daten exportieren':'Export data','Daten importieren':'Import data','Daten zurücksetzen':'Reset data','Version':'Version','Erledigung gespeichert.':'Completion saved.','Rückgängig':'Undo','Meldung schliessen':'Dismiss message','Aufgabe':'Task','Termin':'Date','Ohne':'None','Ohne Fälligkeit':'No due date','Fälligkeitsregel':'Due rule','Monate (0 = offen)':'Months (0 = open)','Zusätzliche Tage':'Additional days','Einmalige Aufgabe an diesem Datum.':'One-off task on this date.','Hinweis / offene Frage':'Note / open question','Verbrauchsmaterial':'Consumables','Notizen':'Notes','Gerätename':'Device name','Hersteller':'Manufacturer','Seriennummer':'Serial number','Batterietyp':'Battery type','Anzahl Batterien im Gerät':'Number of batteries in device','Status':'Status','Ereignisart':'Event type','Datum':'Date','Zeitraum':'Period','Menge':'Quantity','Notiz':'Note','Shop-Link':'Shop link','Geräte verknüpfen':'Link devices','Verknüpfte Geräte':'Linked devices','Gerät suchen':'Search devices','Gerät oder Material suchen':'Search device or material','Keine passenden Einträge.':'No matching entries.','Noch keine erledigten Aufträge erfasst.':'No completed tasks recorded yet.','Daten prüfen':'Check data','Prüfung starten':'Run check','Datenprüfung':'Data check','Keine Auffälligkeiten gefunden.':'No issues found.','Keine Wartungsaufgabe':'No maintenance task','Gerät':'Device','Alle Jahre':'All years','Unbekannt':'Unknown','Suchbegriff löschen':'Clear search','Gefilterte Lagerliste als PDF herunterladen':'Download filtered stock list as PDF'
,'Gerätedossier ansehen':'View device record','Wähle unter «Neues Gerät» ein vorhandenes Gerätemodell oder lege einmalig ein neues an. Unter «Mein Gerät» erfasst du zum Beispiel den Namen «Fenstersensor Küche» und den Bereich «Küche».':'If a device is missing from the Home Assistant import, add it manually with “New device.” The form lets you enter its details, category, battery type, and notes.','Hier siehst du das Gerätedossier mit Stammdaten, Aufgaben und Historie. Im nächsten Schritt geht es zurück zur Aufgabenübersicht.':'This device record shows its details, tasks, and history. Next, return to the task overview.','Aufgabenübersicht':'Task overview','In dieser Übersicht findest du fällige, bald fällige und geplante Aufgaben. Öffne im nächsten Schritt eine Aufgabe, um ihre Angaben anzusehen.':'This overview lists due, upcoming, and planned tasks. In the next step, open a task to view its details.','Aufgabe öffnen':'Open a task','Ein Beispiel aus der Aufgabenliste ist geöffnet. Die Angaben werden hier nur angezeigt; mit «Weiter» kehrst du zur Einführung zurück.':'A sample task is open. Its details are read-only here; select “Next” to return to the guide.','Hier erscheinen Aufgaben zu deinen Geräten. Wenn noch keine Aufgabe vorhanden ist, kannst du sie in einem Gerätedossier anlegen.':'Tasks for your devices appear here. If there are no tasks yet, you can add one from a device record.'  },
  fr:{
    "Daten wurden geändert. Bitte Ansicht aktualisieren.": "Les données ont changé. Actualisez la vue.",
    "Die Daten wurden zwischenzeitlich geändert. Deine Eingaben bleiben erhalten. Verlasse das Feld erneut, um es nochmals zu speichern.": "Les données ont changé. Vos saisies sont conservées. Quittez à nouveau le champ pour enregistrer.",
    "Die Daten wurden zwischenzeitlich geändert. Deine Eingaben bleiben erhalten. Bitte prüfe sie und klicke erneut auf Speichern.": "Les données ont changé. Vos saisies sont conservées. Vérifiez-les et enregistrez à nouveau.",
    "Keine Auswahl": "Aucune tâche sélectionnée", "Alles erledigt": "Tout est terminé", "Eine Aufgabe übrig": "Une tâche restante", "Aufgaben übrig": "tâches restantes", "Tagesauswahl erklären": "Aide sur la sélection du jour", "Gerätefoto (optional)": "Photo de l’appareil (facultatif)", "Foto entfernen": "Retirer la photo", "Foto konnte nicht geladen werden.": "Impossible de charger la photo.", "Erledigte Aufgaben pro Monat": "Tâches terminées par mois", "Monat unbekannt": "Mois inconnu",
    "Käufe anzeigen":"Afficher les achats", "Käufe ausblenden":"Masquer les achats", "Batteriewarnungen": "Alertes de batterie", "Anschaffungswert": "Valeur d’achat", "Wartungskosten": "Frais d’entretien", "Keine passenden Einträge.": "Aucune entrée correspondante.", "Erfasste Käufe aktiver Geräte": "Achats enregistrés des appareils actifs", "Wartungen mit Kosten": "Entretiens avec frais", "Details schliessen": "Fermer les détails",
    "Aktive Geräte": "Appareils actifs", "Jetzt fällige Aufgaben": "Tâches à échéance", "Nächste 14 Tage": "14 prochains jours", "Offene Nachkäufe": "Achats en attente",
    "Erledigt heute": "Terminé", "Ausreichend": "Suffisant", "Knapp": "Stock faible", "Aufgebraucht": "Épuisé", "Wartungsverzeichnis ist nicht geladen.": "Le répertoire de maintenance n’est pas chargé.", "Ungültige Anfrage. Bitte Ansicht aktualisieren.": "Requête incorrecte. Actualisez la vue.", "Änderung konnte nicht gespeichert werden. Bitte aktualisieren.": "Enregistrement impossible. Actualisez la vue.", "Zwischenzeitlich geändert. Bitte Ansicht aktualisieren.": "Les données ont changé. Actualisez la vue.", "Der Tag hat gewechselt. Bitte die Tagesauswahl aktualisieren.": "Le jour a changé. Actualisez la sélection du jour.", "Die Auswahl enthält eine nicht mehr verfügbare Aufgabe.": "La sélection contient une tâche qui n’est plus disponible.", "Ungültiger Tagesfortschritt.": "Progression du jour non valide.", "Nächster Termin": "Prochaine échéance",
    'Wartungs-Manager':'Gestionnaire de maintenance','Aufgaben':'Tâches','Geräte':'Appareils','Verbrauchsmaterial':'Consommables','Log':'Journal','Einstellungen':'Paramètres','Zu erledigen':'À faire','Bald fällig':'À venir','Geplant':'Prévu','Nach Geräteanzeige':'À la demande de l’appareil','Nachkaufen':'À acheter','Aufgabe hinzufügen':'Ajouter une tâche','Erste Schritte':'Premiers pas','Einführung':'Guide de démarrage','Weiter':'Suivant','Zurück':'Retour','Einführung beenden':'Terminer le guide','Einführung schliessen':'Fermer le guide','Import von Home Assistant':'Importer depuis Home Assistant','Home-Assistant-Geräte importieren':'Importer des appareils Home Assistant','Gerät erfassen':'Ajouter un appareil','Wartungsaufgabe erfassen':'Créer une tâche d’entretien','Aufgaben verwalten':'Gérer les tâches','Die kurze Einführung zeigt Import, Geräteerfassung und das Anlegen einer Wartungsaufgabe.':'Ce guide présente l’importation, l’ajout d’un appareil et la création d’une tâche d’entretien.',"Wähle zuerst die Gerätegruppen für den Import. Prüfe dann in der Vorschau, welche Geräte du übernehmen möchtest. Fehlende Gerätemodelle werden automatisch angelegt.":"Choisissez les groupes, puis vérifiez les appareils à importer. Les modèles manquants sont créés automatiquement.",'Nicht jedes Gerät ist in Home Assistant vorhanden oder für die App geeignet. Ergänze fehlende Geräte hier manuell.':'Tous les appareils ne sont pas disponibles dans Home Assistant ou utiles dans l’application. Ajoutez manuellement les appareils manquants ici.','Wähle ein Gerät und lege eine Aufgabe mit passender Fälligkeitsregel an. Messwert-Aufgaben können sich anhand neuer Sensorberichte automatisch erledigen.':'Choisissez un appareil et créez une tâche avec une règle adaptée. Les tâches basées sur une mesure peuvent se terminer automatiquement à partir de nouveaux relevés du capteur.','Hier findest du fällige, bald fällige und geplante Aufgaben. Du kannst Aufgaben für heute vormerken und ihre Erledigung später dokumentieren.':'Vous trouverez ici les tâches échues, à venir et planifiées. Vous pouvez sélectionner les tâches du jour et enregistrer leur réalisation ensuite.','Zielwert für Erledigung (≥)':'Valeur cible de fin (≥)','Ein neuer Home-Assistant-Messwert am Zielwert erledigt die Aufgabe automatisch.':'Un nouveau relevé Home Assistant atteignant la valeur cible termine automatiquement la tâche.','Nachkauf hinzufügen':'Ajouter une demande d’achat','Gerät oder Aufgabe suchen':'Rechercher un appareil ou une tâche','Jetzt':'Maintenant','Bald':'Bientôt','Alle':'Tout','Heute':'Aujourd’hui','Gestern':'Hier','letzte Woche':'La semaine dernière','letzten Monat':'Le mois dernier','Anpassungen von':'Modifications depuis','Alle Kategorien':'Toutes les catégories','Alle Bereiche':'Toutes les zones','Kategorie filtern':'Filtrer par catégorie','Bereich':'Zone','Kein Bereich':'Aucune zone','Bereich nicht verfügbar':'Zone indisponible','Jahr filtern':'Filtrer par année','Darstellung':'Affichage','Kacheln':'Cartes','Galerie':'Galerie','Geräteansicht':'Vue des appareils','Liste':'Liste','PDF':'PDF','Gerätezuordnung:':'Appareils associés :','mit':'avec','ohne':'sans','Batterien':'Piles','Weitere Verbrauchsmaterialien':'Autres consommables','Batterietyp hinzufügen':'Ajouter un type de pile','Weiteres Verbrauchsmaterial hinzufügen':'Ajouter un consommable','Benötigt für':'Nécessaire pour','Geräte anzeigen':'Afficher les appareils','Kein aktives Gerät zugeordnet':'Aucun appareil actif associé','Batterie':'Pile','Stück':'pièces','Bestand ändern':'Modifier le stock','Bearbeiten':'Modifier','Entfernen':'Retirer','Eingekauft':'Acheté','Speichern':'Enregistrer','Abbrechen':'Annuler','Zurück zur Geräteübersicht':'Retour à la liste des appareils','Daten bearbeiten':'Modifier les détails','Neue Aufgabe':'Nouvelle tâche','Aufgabe nachtragen':'Ajouter une tâche passée','Batteriewechsel erfassen':'Enregistrer le remplacement des piles','Duplizieren':'Dupliquer','Manuelle Geräteakte':'Fiche d’appareil manuelle','Kategorie:':'Catégorie :','Historie':'Historique','Erledigte Aufgaben':'Tâches terminées','Keine offenen Aufgaben.':'Aucune tâche en cours.','Noch keine Einträge.':'Aucune entrée pour le moment.','Gerätebestand':'État des appareils','Aktiv':'Actif','Lager':'Stockage','Archiv':'Archives','Papierkorb':'Corbeille','Neues Gerät':'Nouvel appareil','Sammelerfassung von Home Assistant Geräten':'Ajout groupé d’appareils Home Assistant','Import von Home Assistant':'Importer depuis Home Assistant','Erledigt':'Terminé','Planen':'Planifier','Prüfen':'Vérifier','Erfassen':'Enregistrer','Überfällig seit':'En retard depuis','Fällig':'Échéance','Status':'État','Keine passenden Aufgaben.':'Aucune tâche correspondante.','Keine offenen Einkäufe.':'Aucun achat en attente.','Keine Aufgaben für diese Auswahl.':'Aucune tâche pour cette sélection.','Vorrat:':'Stock :','Noch kein Verbrauchsmaterial erfasst.':'Aucun consommable enregistré.','Keine passenden Artikel. Passe die Suche oder den Zuordnungsfilter an.':'Aucun article correspondant. Modifiez la recherche ou le filtre d’association.','Gerät suchen':'Rechercher un appareil','Gerätename, Bereich oder Typ':'Nom, zone ou type de l’appareil','Gerätenamen oder Bereich eingeben.':'Saisissez un nom d’appareil ou une zone.','Keine weiteren passenden Geräte gefunden.':'Aucun autre appareil correspondant.','Auf einen Kategorienamen klicken, um die zugeordneten Geräte anzuzeigen.':'Sélectionnez une catégorie pour afficher ses appareils.','Kategorien bearbeiten':'Modifier les catégories','Umbenennen':'Renommer','Kategorie hinzufügen':'Ajouter une catégorie','Allgemeine Einstellungen':'Paramètres généraux','Batteriewarnung':'Alerte de pile','Meldung innerhalb Home Assistant':'Notification Home Assistant','Meldung in Home Assistant anzeigen':'Afficher une notification dans Home Assistant','Häufigkeit':'Fréquence','Täglich':'Chaque jour','Wöchentlich':'Chaque semaine','Monatlich':'Chaque mois','Lokale Uhrzeit':'Heure locale','Zeitzone:':'Fuseau horaire :','Währung':'Devise','Währung (z. B. CHF, EUR, USD)':'Devise (p. ex. CHF, EUR, USD)','Daten exportieren und importieren':'Exporter et importer les données','Daten exportieren':'Exporter les données','Daten importieren':'Importer les données','Daten zurücksetzen':'Réinitialiser les données','Version':'Version','Erledigung gespeichert.':'Tâche terminée.','Rückgängig':'Annuler','Meldung schliessen':'Fermer le message','Aufgabe':'Tâche','Termin':'Date','Ohne':'Aucune','Ohne Fälligkeit':'Sans échéance','Fälligkeitsregel':'Règle d’échéance','Monate (0 = offen)':'Mois (0 = ouvert)','Zusätzliche Tage':'Jours supplémentaires','Einmalige Aufgabe an diesem Datum.':'Tâche ponctuelle à cette date.','Hinweis / offene Frage':'Note / question ouverte','Notizen':'Notes','Gerätename':'Nom de l’appareil','Hersteller':'Fabricant','Seriennummer':'Numéro de série','Batterietyp':'Type de pile','Anzahl Batterien im Gerät':'Nombre de piles dans l’appareil','Ereignisart':'Type d’événement','Datum':'Date','Zeitraum':'Période','Menge':'Quantité','Notiz':'Note','Shop-Link':'Lien vers la boutique','Verknüpfte Geräte':'Appareils associés','Keine passenden Einträge.':'Aucune entrée correspondante.','Noch keine erledigten Aufträge erfasst.':'Aucune tâche terminée enregistrée.','Daten prüfen':'Vérifier les données','Prüfung starten':'Lancer la vérification','Datenprüfung':'Contrôle des données','Keine Auffälligkeiten gefunden.':'Aucune anomalie détectée.','Keine Wartungsaufgabe':'Aucune tâche de maintenance','Gerät':'Appareil','Alle Jahre':'Toutes les années','Unbekannt':'Inconnu','Suchbegriff löschen':'Effacer la recherche','Gefilterte Lagerliste als PDF herunterladen':'Télécharger la liste filtrée au format PDF','Gerätedossier ansehen':'Consulter la fiche de l’appareil','Wähle unter «Neues Gerät» ein vorhandenes Gerätemodell oder lege einmalig ein neues an. Unter «Mein Gerät» erfasst du zum Beispiel den Namen «Fenstersensor Küche» und den Bereich «Küche».':'Si un appareil manque dans l’import Home Assistant, ajoutez-le manuellement avec « Nouvel appareil ». Le formulaire permet de saisir ses informations, sa catégorie, son type de pile et des notes.','Hier siehst du das Gerätedossier mit Stammdaten, Aufgaben und Historie. Im nächsten Schritt geht es zurück zur Aufgabenübersicht.':'Cette fiche présente les informations, les tâches et l’historique de l’appareil. À l’étape suivante, retournez à la liste des tâches.','Aufgabenübersicht':'Liste des tâches','In dieser Übersicht findest du fällige, bald fällige und geplante Aufgaben. Öffne im nächsten Schritt eine Aufgabe, um ihre Angaben anzusehen.':'Cette liste présente les tâches à faire, à venir et planifiées. À l’étape suivante, ouvrez une tâche pour consulter ses détails.','Aufgabe öffnen':'Ouvrir une tâche','Ein Beispiel aus der Aufgabenliste ist geöffnet. Die Angaben werden hier nur angezeigt; mit «Weiter» kehrst du zur Einführung zurück.':'Un exemple de tâche est ouvert. Ses informations sont affichées en lecture seule ; sélectionnez « Suivant » pour revenir au guide.','Hier erscheinen Aufgaben zu deinen Geräten. Wenn noch keine Aufgabe vorhanden ist, kannst du sie in einem Gerätedossier anlegen.':'Les tâches de vos appareils apparaissent ici. Si aucune tâche n’existe encore, vous pouvez en ajouter une depuis la fiche d’un appareil.'
  }
};
Object.assign(UI_TRANSLATIONS.en, {
  "Hier findest du deine einzelnen Geräte mit ihren Bereichen, Aufgaben und ihrer Wartungshistorie.": "Find individual devices, their areas, tasks and maintenance history here.",
  "Hier verwaltest du gemeinsame Angaben wie Foto, Kategorie und Batterietyp. Änderungen am Gerätemodell gelten für alle verknüpften Geräte.": "Manage shared details such as photos, categories and battery types. Changes to a model apply to all linked devices.",
  "Mein Gerät": "My device",
  "Gerätemodell auswählen": "Select model",
  "Wähle ein vorhandenes Gerätemodell aus oder lege ein neues an.": "Choose an existing model or create a new one.",
  "Änderungen an diesem Gerätemodell betreffen ein Gerät.": "Changes to this model affect one device.",
  "Änderungen an diesem Gerätemodell betreffen {n} Geräte.": "Changes to this model affect {n} devices.",
  "Diesem Gerätemodell ist noch kein Gerät zugeordnet.": "No devices are linked to this model yet.",
  "Wähle die Gerätegruppen für die Vorschau. Beim Import werden fehlende Gerätemodelle automatisch angelegt.": "Choose device groups to preview. Missing models are created automatically during import.",
  "Bitte mindestens eine Gerätegruppe auswählen.": "Select at least one device group.",
  "Ungültige Zuordnung zum Gerätemodell.": "Invalid model assignment.",
  "Ungültiges Gerätemodell oder fehlende Bestätigung.": "Invalid device model or missing confirmation.",
  "Ungültige Gerätemodelle.": "Invalid device models.",
  "Kategorie und Batterie werden am Gerätemodell gepflegt.": "Manage the category and battery on the device model."
});
Object.assign(UI_TRANSLATIONS.fr, {
  "Hier findest du deine einzelnen Geräte mit ihren Bereichen, Aufgaben und ihrer Wartungshistorie.": "Retrouvez ici vos appareils, leurs zones, leurs tâches et leur historique d’entretien.",
  "Hier verwaltest du gemeinsame Angaben wie Foto, Kategorie und Batterietyp. Änderungen am Gerätemodell gelten für alle verknüpften Geräte.": "Gérez la photo, la catégorie et le type de pile du modèle. Les modifications concernent tous les appareils associés.",
  "Mein Gerät": "Mon appareil",
  "Gerätemodell auswählen": "Choisir un modèle",
  "Wähle ein vorhandenes Gerätemodell aus oder lege ein neues an.": "Choisissez un modèle existant ou créez-en un.",
  "Änderungen an diesem Gerätemodell betreffen ein Gerät.": "Les modifications de ce modèle concernent un appareil.",
  "Änderungen an diesem Gerätemodell betreffen {n} Geräte.": "Les modifications de ce modèle concernent {n} appareils.",
  "Diesem Gerätemodell ist noch kein Gerät zugeordnet.": "Aucun appareil n’est encore associé à ce modèle.",
  "Wähle die Gerätegruppen für die Vorschau. Beim Import werden fehlende Gerätemodelle automatisch angelegt.": "Sélectionnez les groupes à prévisualiser. Les modèles manquants sont créés lors de l’import.",
  "Bitte mindestens eine Gerätegruppe auswählen.": "Sélectionnez au moins un groupe d’appareils.",
  "Ungültige Zuordnung zum Gerätemodell.": "Association de modèle non valide.",
  "Ungültiges Gerätemodell oder fehlende Bestätigung.": "Modèle non valide ou confirmation manquante.",
  "Ungültige Gerätemodelle.": "Modèles non valides.",
  "Kategorie und Batterie werden am Gerätemodell gepflegt.": "Modifiez la catégorie et la pile dans le modèle d’appareil."
});
Object.assign(UI_TRANSLATIONS.en,{'Gerätemodelle':'Device models','Gerätemodell':'Device model','Neues Gerätemodell':'New device model','Gerätemodell bearbeiten':'Edit device model','Name des Gerätemodells':'Model name','Neu zugeordnete Geräte wechseln zu diesem Gerätemodell.':'Newly linked devices switch to this model.','Der Name des Gerätemodells ist ungültig oder bereits vergeben.':'Invalid or duplicate model name.','Keine Gerätemodelle.':'No device models.'});
Object.assign(UI_TRANSLATIONS.fr,{'Gerätemodelle':"Modèles d’appareils",'Gerätemodell':"Modèle d’appareil",'Neues Gerätemodell':"Nouveau modèle d’appareil",'Gerätemodell bearbeiten':"Modifier le modèle d’appareil",'Name des Gerätemodells':'Nom du modèle','Neu zugeordnete Geräte wechseln zu diesem Gerätemodell.':'Les nouveaux appareils associés passent à ce modèle.','Der Name des Gerätemodells ist ungültig oder bereits vergeben.':'Nom de modèle invalide ou déjà utilisé.','Keine Gerätemodelle.':'Aucun modèle d’appareil.'});
Object.assign(UI_TRANSLATIONS.en,{'Bitte das Datum als d.m.yy oder d.m.yyyy eingeben.':'Please enter a date as d.m.yy or d.m.yyyy.','Dieses Datum ist ungültig.':'This date is invalid.'});
Object.assign(UI_TRANSLATIONS.fr,{'Bitte das Datum als d.m.yy oder d.m.yyyy eingeben.':'Saisissez une date au format j.m.aa ou j.m.aaaa.','Dieses Datum ist ungültig.':'Cette date est invalide.'});
Object.assign(UI_TRANSLATIONS.en,{
  'Keine Fälligkeit':'No due date','In Ordnung':'OK','Messwert ausstehend':'Measurement pending','Einplanen':'Plan','Wartungsaufgabe':'Maintenance task','Batterieaufgabe unter dem zentralen Schwellenwert (${E(this.batteryThreshold().value)} %) automatisch anzeigen':'Automatically show a battery task below the central threshold (${E(this.batteryThreshold().value)}%)','Helfer für den Batterieschwellenwert':'Battery threshold helper','Batterieaufgaben erscheinen unter 20 Prozent. Wird mit Home Assistant synchronisiert.':'Battery tasks appear below 20 percent. Synced with Home Assistant.','Standard: Sprache von Home Assistant oder System.':'Default: follows Home Assistant or system language.','Verwerfe sie':'Discard changes','Währung (z. B. CHF, EUR, USD)':'Currency (e.g. CHF, EUR, USD)','Zuletzt geändert':'Last changed','Bereich unbekannt':'Area unknown','Ohne Kategorie':'Uncategorized','Gerät wurde gespeichert.':'Device saved.','Keine passenden Geräte gefunden.':'No matching devices found.','Alle offenen Aufgaben.':'All open tasks.','Ereignisdatum':'Event date','Ereignisdatum (optional)':'Event date (optional)','Zeitraum (optional)':'Period (optional)','Ereignisart':'Event type','Kosten (optional)':'Cost (optional)','Kosten in':'Cost in','Beschreibung':'Description','Notiz (optional)':'Note (optional)','Quelle (optional)':'Source (optional)','Wartung':'Maintenance','Reparatur':'Repair','Prüfung':'Inspection','Kauf':'Purchase','Installation':'Installation','Batteriewechsel':'Battery replacement','Aufgabe bearbeiten':'Edit task','Aufgabe entfernen':'Remove task','Gerät entfernen':'Remove device','Gerät anlegen':'Add device','Gerätedaten':'Device details','Daten speichern':'Save details','Benötigt für':'Needed by','Nachkaufen bei diesem Bestand oder weniger':'Restock at this quantity or less','Nicht nachkaufen':'Do not restock','Nachkaufauftrag erfassen':'Create purchase request','Gewünschte Menge in Stück':'Requested quantity','Notiz':'Note','Material hinzufügen':'Add material','Verbrauchsmaterial hinzufügen':'Add consumable','Shop-Link für Nachkauf':'Purchase shop link','Gerätezuordnung bearbeiten':'Edit device assignments','Änderungen werden beim Verlassen eines Feldes gespeichert.':'Changes save when you leave a field.','Wochentag':'Weekday','Tag im Monat':'Day of month','Benachrichtigung innerhalb von Home Assistant.':'Home Assistant notification.','Löschen':'Delete','Wiederherstellen':'Restore','Endgültig entfernen':'Permanently remove','Im Papierkorb':'In trash','Bestand':'Stock','Verbrauchsmaterial:':'Consumables:','diese Ansicht als PDF ausgeben':'Export this view as PDF','PDF wurde erstellt.':'PDF created.','Gefilterte Lagerliste als PDF herunterladen':'Download filtered stock list as PDF','Gerätenotizen':'Device notes','Verknüpfte Geräte bearbeiten':'Edit linked devices','Geräte auswählen und verknüpfen. Änderungen werden mit „Speichern“ übernommen.':'Select devices to link. Changes are applied when you save.','Gerätenamen oder Bereich eingeben.':'Enter a device name or area.','10 von':'10 of','Treffer. Bitte die Suche eingrenzen.':'matches. Refine your search.','Datum unbekannt':'Date unknown','Uhrzeit unbekannt':'Time unknown','Erfasst am':'Recorded on','Weitere Aktionen':'More actions','Hinweise':'Notes','Nächster Termin:':'Next date:','Wird gespeichert …':'Saving …','Gespeichert.':'Saved.','Verwerfen':'Discard','Testmeldung anzeigen':'Show test notification','Sprache':'Language','Deutsch (DE)':'German (DE)','English (EN)':'English (EN)','Français (FR)':'French (FR)','Meldung':'Notification','Allgemeine Einstellungen':'General settings','Die Sprache folgt Home Assistant.':'Language follows Home Assistant.','Automatisch zuordnen':'Assign automatically','Aktuelle Messwerte':'Current readings','Sensor suchen':'Search sensors','Verbrauchsmaterial suchen':'Search consumables','Filter':'Filter','Keine passenden Artikel.':'No matching items.','Material ohne Gerätezuordnung ausblenden':'Hide materials without device assignments','Alle Bereiche':'All areas','Alle Jahre':'All years','Datenprüfung':'Data check','Prüfung starten':'Start check','Noch keine Prüfung durchgeführt.':'No check performed yet.','Daten werden geprüft …':'Checking data …','Geräte und Aufgaben geprüft':'Devices and tasks checked','Wird mit Home Assistant synchronisiert.':'Synced with Home Assistant.'
});
Object.assign(UI_TRANSLATIONS.fr,{
  'Keine Fälligkeit':'Sans échéance','In Ordnung':'OK','Messwert ausstehend':'Mesure en attente','Einplanen':'Planifier','Wartungsaufgabe':'Tâche de maintenance','Heute erledigen':'À faire aujourd’hui','Für heute erledigen':'Déplacer vers « À faire aujourd’hui »','Heute-Aufgaben auswählen':'Sélectionner les tâches du jour','Noch keine Aufgaben für heute ausgewählt. Wähle unten Aufgaben aus.':'Aucune tâche sélectionnée pour aujourd’hui. Choisissez des tâches ci-dessous.','Helfer für den Batterieschwellenwert':'Assistant du seuil de pile','Standard: Sprache von Home Assistant oder System.':'Par défaut : langue de Home Assistant ou du système.','Bereich unbekannt':'Zone inconnue','Ohne Kategorie':'Sans catégorie','Gerät wurde gespeichert.':'Appareil enregistré.','Keine passenden Geräte gefunden.':'Aucun appareil correspondant.','Ereignisdatum':'Date de l’événement','Ereignisdatum (optional)':'Date de l’événement (facultatif)','Zeitraum (optional)':'Période (facultative)','Ereignisart':'Type d’événement','Kosten (optional)':'Coût (facultatif)','Kosten in':'Coût en','Beschreibung':'Description','Notiz (optional)':'Note (facultative)','Wartung':'Maintenance','Reparatur':'Réparation','Prüfung':'Inspection','Kauf':'Achat','Installation':'Installation','Batteriewechsel':'Remplacement des piles','Aufgabe bearbeiten':'Modifier la tâche','Aufgabe entfernen':'Retirer la tâche','Gerät entfernen':'Retirer l’appareil','Gerät anlegen':'Ajouter un appareil','Gerätedaten':'Détails de l’appareil','Daten speichern':'Enregistrer','Benötigt für':'Nécessaire pour','Nachkaufen bei diesem Bestand oder weniger':'Racheter à partir de cette quantité','Nicht nachkaufen':'Ne pas racheter','Nachkaufauftrag erfassen':'Créer une demande d’achat','Gewünschte Menge in Stück':'Quantité souhaitée','Material hinzufügen':'Ajouter un consommable','Verbrauchsmaterial hinzufügen':'Ajouter un consommable','Shop-Link für Nachkauf':'Lien d’achat','Gerätezuordnung bearbeiten':'Modifier les appareils associés','Wochentag':'Jour de la semaine','Tag im Monat':'Jour du mois','Löschen':'Supprimer','Wiederherstellen':'Restaurer','Endgültig entfernen':'Retirer définitivement','Bestand':'Stock','diese Ansicht als PDF ausgeben':'Exporter cette vue en PDF','PDF wurde erstellt.':'PDF créé.','Gerätenotizen':'Notes de l’appareil','Verknüpfte Geräte bearbeiten':'Modifier les appareils associés','Datum unbekannt':'Date inconnue','Uhrzeit unbekannt':'Heure inconnue','Erfasst am':'Enregistré le','Weitere Aktionen':'Autres actions','Hinweise':'Notes','Nächster Termin:':'Prochaine date :','Wird gespeichert …':'Enregistrement…','Gespeichert.':'Enregistré.','Verwerfen':'Annuler','Testmeldung anzeigen':'Afficher une notification de test','Sprache':'Langue','Deutsch (DE)':'Allemand (DE)','English (EN)':'Anglais (EN)','Français (FR)':'Français (FR)','Meldung':'Notification','Noch keine Prüfung durchgeführt.':'Aucune vérification effectuée.','Daten werden geprüft …':'Vérification des données…','Wird mit Home Assistant synchronisiert.':'Synchronisé avec Home Assistant.'
});
Object.assign(UI_TRANSLATIONS.en,{'Batterie: kein Sensor':'Battery: no sensor','Batterie: unbekannt':'Battery: unknown','Unbekannt':'Unknown','Standard: Sprache von Home Assistant oder System.':'Default: follows Home Assistant or system language.','Geräte dieser Kategorie anzeigen':'Show devices in this category','Keine passende Kategorie':'No matching category','Haushalt':'Household','Heizung':'Heating','Garten':'Garden','Sicherheit':'Security','Zutritt':'Access','Beschattung':'Shading','Licht':'Lighting','Audio und Medien':'Audio and media','Temperatursensoren':'Temperature sensors','Kameras':'Cameras','Buttons':'Buttons','Smart Home':'Smart home'});
Object.assign(UI_TRANSLATIONS.fr,{'Batterie: kein Sensor':'Pile : aucun capteur','Batterie: unbekannt':'Pile : inconnue','Unbekannt':'Inconnu','Haushalt':'Maison','Heizung':'Chauffage','Garten':'Jardin','Sicherheit':'Sécurité','Zutritt':'Accès','Beschattung':'Stores','Licht':'Éclairage','Audio und Medien':'Audio et médias','Temperatursensoren':'Capteurs de température','Kameras':'Caméras','Buttons':'Boutons','Smart Home':'Maison connectée'});
Object.assign(UI_TRANSLATIONS.en,{'Internet und WLAN':'Internet and Wi-Fi','Netzwerk & Büro':'Network and office','Fahrzeuge':'Vehicles','Gefahrenmelder':'Safety sensors','Tür- und Fenstermelder':'Door and window sensors','Bewegungsmelder':'Motion sensors','Sensoren':'Sensors','Ohne Kategorie':'Uncategorized','Keine Geräte.':'No devices.','Geräte erfasst.':'devices added.','Aufgaben bearbeiten':'Edit tasks','Aufgabe hinzufügen':'Add task','Erste Schritte':'Getting started','Einführung':'Introduction','Weiter':'Next','Zurück':'Back','Einführung beenden':'Finish introduction','Einführung schliessen':'Close introduction','Import von Home Assistant':'Import from Home Assistant','Home-Assistant-Geräte importieren':'Import Home Assistant devices','Gerät erfassen':'Add a device','Wartungsaufgabe erfassen':'Create a maintenance task','Aufgaben verwalten':'Manage tasks','Die kurze Einführung zeigt Import, Geräteerfassung und das Anlegen einer Wartungsaufgabe.':'This short guide covers importing devices, adding a device, and creating a maintenance task.',"Wähle zuerst die Gerätegruppen für den Import. Prüfe dann in der Vorschau, welche Geräte du übernehmen möchtest. Fehlende Gerätemodelle werden automatisch angelegt.":"Choose device groups, then review the devices to import. Missing device models are created automatically.",'Nicht jedes Gerät ist in Home Assistant vorhanden oder für die App geeignet. Ergänze fehlende Geräte hier manuell.':'Not every device is available in Home Assistant or relevant to the app. Add missing devices here manually.','Wähle ein Gerät und lege eine Aufgabe mit passender Fälligkeitsregel an. Messwert-Aufgaben können sich anhand neuer Sensorberichte automatisch erledigen.':'Choose a device and create a task with a suitable due rule. Measurement tasks can complete automatically from new sensor reports.','Hier findest du fällige, bald fällige und geplante Aufgaben. Du kannst Aufgaben für heute vormerken und ihre Erledigung später dokumentieren.':'Here you can see due, upcoming, and planned tasks. Mark tasks for today and record their completion when finished.','Zielwert für Erledigung (≥)':'Completion target (≥)','Ein neuer Home-Assistant-Messwert am Zielwert erledigt die Aufgabe automatisch.':'A new Home Assistant sensor report at or above the target completes the task automatically.','Verbrauch:':'Usage:','Vorrat:':'Stock:','Keine offenen Aufgaben.':'No open tasks.','Keine offenen Einkäufe.':'No open purchases.','Im Archiv':'In archive','Nach Geräteanzeige':'When prompted by device','Hilfe zu den Fälligkeitsregeln':'Help with due rules','Fälligkeitsregeln erklären':'Explain due rules','Wartungsrotation':'Maintenance rotation','Jährliche Saison':'Annual season','Messwert':'Measurement','Planen':'Plan','Erfassen':'Record','Abbrechen':'Cancel','Wiederholen':'Repeat','Keine Wartungsaufgabe':'No maintenance task','Gerät nicht verknüpft':'Device not linked','Gerät in Home Assistant':'Device in Home Assistant','Zuordnung entfernen':'Remove assignment','Gerätename, Hersteller, Typ oder Bereich suchen':'Search device name, manufacturer, type, or area','Home Assistant Geräte':'Home Assistant devices','Daten exportieren und importieren':'Export and import data','Alle Wartungsdaten als JSON-Datei speichern oder aus einer solchen Datei wiederherstellen: Geräte inklusive Archiv und Papierkorb, Aufgaben, Historie, Verbrauchsmaterial und Einstellungen.':'Save all maintenance data as a JSON file or restore it from a file: devices including archive and trash, tasks, history, consumables, and settings.','Geräte, Aufgaben, Historie und Verbrauchsmaterial zurücksetzen. Kategorien, Ereignisarten und allgemeine Einstellungen bleiben erhalten.':'Reset devices, tasks, history, and consumables. Categories, event types, and general settings are kept.','Kategorien':'Categories','Ereignisarten':'Event types','Entfernen':'Remove','Umbenennen':'Rename','Kategorien bearbeiten':'Edit categories','Ereignisarten bearbeiten':'Edit event types','Daten werden geprüft …':'Checking data …','Noch keine Prüfung durchgeführt.':'No check performed yet.','Daten seit der Prüfung geändert. Bitte erneut prüfen.':'Data has changed since the check. Please run it again.','Batterietyp noch offen':'Battery type needed','Bitte die Suche eingrenzen.':'Please refine the search.','Verknüpfte Geräte':'Linked devices','Manuelle Geräteakte':'Manual device record','Aktiv':'Active','Lager':'Storage','Archiv':'Archive','Papierkorb':'Trash','Keine passenden Geräte im Papierkorb.':'No matching devices in trash.','Der Papierkorb ist leer.':'The trash is empty.'});
Object.assign(UI_TRANSLATIONS.fr,{'Internet und WLAN':'Internet et Wi-Fi','Netzwerk & Büro':'Réseau et bureau','Fahrzeuge':'Véhicules','Gefahrenmelder':'Détecteurs de danger','Tür- und Fenstermelder':'Détecteurs de portes et fenêtres','Bewegungsmelder':'Détecteurs de mouvement','Sensoren':'Capteurs','Keine Geräte.':'Aucun appareil.','Geräte erfasst.':'appareils ajoutés.','Aufgabe hinzufügen':'Ajouter une tâche','Erste Schritte':'Premiers pas','Einführung':'Guide de démarrage','Weiter':'Suivant','Zurück':'Retour','Einführung beenden':'Terminer le guide','Einführung schliessen':'Fermer le guide','Import von Home Assistant':'Importer depuis Home Assistant','Home-Assistant-Geräte importieren':'Importer des appareils Home Assistant','Gerät erfassen':'Ajouter un appareil','Wartungsaufgabe erfassen':'Créer une tâche d’entretien','Aufgaben verwalten':'Gérer les tâches','Die kurze Einführung zeigt Import, Geräteerfassung und das Anlegen einer Wartungsaufgabe.':'Ce guide présente l’importation, l’ajout d’un appareil et la création d’une tâche d’entretien.',"Wähle zuerst die Gerätegruppen für den Import. Prüfe dann in der Vorschau, welche Geräte du übernehmen möchtest. Fehlende Gerätemodelle werden automatisch angelegt.":"Choisissez les groupes, puis vérifiez les appareils à importer. Les modèles manquants sont créés automatiquement.",'Nicht jedes Gerät ist in Home Assistant vorhanden oder für die App geeignet. Ergänze fehlende Geräte hier manuell.':'Tous les appareils ne sont pas disponibles dans Home Assistant ou utiles dans l’application. Ajoutez manuellement les appareils manquants ici.','Wähle ein Gerät und lege eine Aufgabe mit passender Fälligkeitsregel an. Messwert-Aufgaben können sich anhand neuer Sensorberichte automatisch erledigen.':'Choisissez un appareil et créez une tâche avec une règle adaptée. Les tâches basées sur une mesure peuvent se terminer automatiquement à partir de nouveaux relevés du capteur.','Hier findest du fällige, bald fällige und geplante Aufgaben. Du kannst Aufgaben für heute vormerken und ihre Erledigung später dokumentieren.':'Vous trouverez ici les tâches échues, à venir et planifiées. Vous pouvez sélectionner les tâches du jour et enregistrer leur réalisation ensuite.','Zielwert für Erledigung (≥)':'Valeur cible de fin (≥)','Ein neuer Home-Assistant-Messwert am Zielwert erledigt die Aufgabe automatisch.':'Un nouveau relevé Home Assistant atteignant la valeur cible termine automatiquement la tâche.','Verbrauch:':'Utilisation :','Vorrat:':'Stock :','Keine offenen Aufgaben.':'Aucune tâche en cours.','Keine offenen Einkäufe.':'Aucun achat en attente.','Hilfe zu den Fälligkeitsregeln':'Aide sur les règles d’échéance','Fälligkeitsregeln erklären':'Expliquer les règles d’échéance','Wartungsrotation':'Rotation de maintenance','Jährliche Saison':'Saison annuelle','Messwert':'Mesure','Erfassen':'Enregistrer','Abbrechen':'Annuler','Keine Wartungsaufgabe':'Aucune tâche de maintenance','Gerät in Home Assistant':'Appareil dans Home Assistant','Zuordnung entfernen':'Retirer l’association','Gerätename, Hersteller, Typ oder Bereich suchen':'Rechercher un nom, fabricant, type ou une zone','Kategorien':'Catégories','Ereignisarten':'Types d’événement','Kategorien bearbeiten':'Modifier les catégories','Ereignisarten bearbeiten':'Modifier les types d’événement','Daten werden geprüft …':'Vérification des données…','Noch keine Prüfung durchgeführt.':'Aucune vérification effectuée.','Batterietyp noch offen':'Type de pile à définir','Bitte die Suche eingrenzen.':'Veuillez préciser la recherche.','Manuelle Geräteakte':'Fiche manuelle','Keine passenden Geräte im Papierkorb.':'Aucun appareil correspondant dans la corbeille.','Der Papierkorb ist leer.':'La corbeille est vide.'});
Object.assign(UI_TRANSLATIONS.en,{'Akku-Batterie':'Rechargeable battery','Info-Seite (optional)':'Info page (optional)','Info-Seite öffnen':'Open info page','Plantermin':'Planned date','Einmalige Aufgabe an diesem Datum.':'One-off task on this date.','Nach Erledigung folgt der nächste Schritt ab dem tatsächlichen Datum. Am Ende beginnt die Reihenfolge erneut.':'After completion, the next step is scheduled from the actual completion date. The sequence restarts after the final step.','Verwendet den von Home Assistant gemeldeten Sensorwert. Unbekannte oder nicht verfügbare Werte erscheinen als «Messwert ausstehend». Ein neuer Sensorbericht am Zielwert erledigt die zuvor fällige Aufgabe automatisch.':'Uses the sensor value reported by Home Assistant. Unknown or unavailable values appear as “measurement pending.” A new sensor report at the target automatically completes the task once it is due.'});
Object.assign(UI_TRANSLATIONS.fr,{'Akku-Batterie':'Pile rechargeable','Info-Seite (optional)':'Page d’information (facultatif)','Info-Seite öffnen':'Ouvrir la page d’information','Plantermin':'Date prévue','Einmalige Aufgabe an diesem Datum.':'Tâche ponctuelle à cette date.','Nach Erledigung folgt der nächste Schritt ab dem tatsächlichen Datum. Am Ende beginnt die Reihenfolge erneut.':'Après la réalisation, l’étape suivante est planifiée à partir de la date effective. La séquence recommence après la dernière étape.','Verwendet den von Home Assistant gemeldeten Sensorwert. Unbekannte oder nicht verfügbare Werte erscheinen als «Messwert ausstehend». Ein neuer Sensorbericht am Zielwert erledigt die zuvor fällige Aufgabe automatisch.':'Utilise la valeur du capteur transmise par Home Assistant. Les valeurs inconnues ou indisponibles apparaissent comme « mesure en attente ». Une nouvelle mesure atteignant la valeur cible termine automatiquement la tâche une fois celle-ci échue.'});
Object.assign(UI_TRANSLATIONS.en,{'Schwellenwert-Helfer anlegen':'Create threshold helper','Der Helfer wird nur angelegt, wenn du die Schaltfläche unten betätigst.':'The helper is created only when you press the button below.','Der vorhandene Wert bleibt erhalten.':'The existing value is preserved.','Helfer angelegt. Home Assistant aktualisiert die Anzeige.':'Helper created. Home Assistant is updating the display.','Der Helfer ist bereits vorhanden. Home Assistant aktualisiert die Anzeige.':'The helper already exists. Home Assistant is updating the display.','Helfer wird angelegt …':'Creating helper …','Bitte wähle zuerst den Standardhelfer aus, um ihn anzulegen.':'Select the default helper first to create it.'});
Object.assign(UI_TRANSLATIONS.en,{'Sensor (zu diesem Gerät)':'Sensor (for this device)','Sensor auswählen':'Select a sensor','Zugeordnet:':'Assigned:','Aktueller Wert:':'Current value:','Keine Sensor-Anbindung':'No sensor assigned','Das Gerät ist keinem Home-Assistant-Gerät zugeordnet.':'This device is not linked to a Home Assistant device.','Für dieses Gerät sind keine Sensoren verfügbar.':'No sensors are available for this device.','Der bisherige Sensor ist diesem Gerät nicht zugeordnet.':'The previous sensor is not assigned to this device.'});
Object.assign(UI_TRANSLATIONS.fr,{'Sensor (zu diesem Gerät)':'Capteur (pour cet appareil)','Sensor auswählen':'Sélectionner un capteur','Zugeordnet:':'Associé :','Aktueller Wert:':'Valeur actuelle :','Keine Sensor-Anbindung':'Aucun capteur associé','Das Gerät ist keinem Home-Assistant-Gerät zugeordnet.':'Cet appareil n’est associé à aucun appareil Home Assistant.','Für dieses Gerät sind keine Sensoren verfügbar.':'Aucun capteur n’est disponible pour cet appareil.','Der bisherige Sensor ist diesem Gerät nicht zugeordnet.':'L’ancien capteur n’est pas associé à cet appareil.'});
Object.assign(UI_TRANSLATIONS.fr,{'Schwellenwert-Helfer anlegen':'Créer le curseur de seuil','Der Helfer wird nur angelegt, wenn du die Schaltfläche unten betätigst.':'Le curseur est créé uniquement lorsque vous appuyez sur le bouton ci-dessous.','Der vorhandene Wert bleibt erhalten.':'La valeur existante est conservée.','Helfer angelegt. Home Assistant aktualisiert die Anzeige.':'Curseur créé. Home Assistant actualise l’affichage.','Der Helfer ist bereits vorhanden. Home Assistant aktualisiert die Anzeige.':'Le curseur existe déjà. Home Assistant actualise l’affichage.','Helfer wird angelegt …':'Création du curseur…','Bitte wähle zuerst den Standardhelfer aus, um ihn anzulegen.':'Sélectionnez d’abord le curseur par défaut pour le créer.'});
Object.assign(UI_TRANSLATIONS.en,{
  'Gerätedossier':'Device record',
  'Aufgabe im Gerät erfassen':'Create a task from the device',
  'Verbrauchsmaterial verwalten':'Manage consumables',
  'Log und Historie':'Log and history',
  'Zur Geräteübersicht':'Back to devices',
  'Im Gerätedossier findest du Stammdaten, Verknüpfungen, Aufgaben und die Historie. Geräte ohne Home-Assistant-Entsprechung kannst du über «Neues Gerät» manuell erfassen.':'The device record contains its details, links, tasks, and history. Add devices that are not available in Home Assistant manually with “New device.”',
  'Importiere oder erfasse zuerst ein Gerät. Im Gerätedossier verwaltest du Stammdaten, Verknüpfungen, Aufgaben und die Historie.':'First import or add a device. Its record is where you manage details, links, tasks, and history.',
  'Lege die Wartungsaufgabe direkt im Gerätedossier über «Neue Aufgabe» an. Beispiel Batterie: Bei hinterlegtem Batterietyp wird «Batterie ersetzen» vorgeschlagen und der passende Typ im Verbrauchsmaterial vorausgewählt.':'Create the maintenance task from the device record with “New task.” Battery example: when the device has a battery type, “Replace battery” is suggested and that type is preselected as the consumable.',
  'Öffne nach dem Import oder Erfassen ein Gerät und wähle «Neue Aufgabe». Beispiel Batterie: Bei hinterlegtem Batterietyp wird «Batterie ersetzen» vorgeschlagen und der passende Typ im Verbrauchsmaterial vorausgewählt.':'After importing or adding a device, open its record and choose “New task.” Battery example: when the device has a battery type, “Replace battery” is suggested and that type is preselected as the consumable.',
  'Hier pflegst du Batterietypen und weitere Verbrauchsmaterialien. Bestände, Nachkaufschwellen, Gerätezuordnungen, Notizen und Shop-Links helfen bei der Planung.':'Manage battery types and other consumables here. Stock, restock thresholds, device assignments, notes, and shop links help you plan ahead.',
  'Im Log findest du erledigte Aufgaben und weitere Ereignisse mit Datum, Uhrzeit und Notizen. Über die Suche und den Jahresfilter kannst du Einträge eingrenzen.':'The log shows completed tasks and other events with dates, times, and notes. Use search and the year filter to narrow down entries.',
  'Hier passt du Batteriewarnungen, Home-Assistant-Meldungen, Währung und Sprache an. Kategorien und Ereignisarten lassen sich ebenfalls verwalten.':'Configure battery warnings, Home Assistant notifications, currency, and language here. You can also manage categories and event types.',
  'Zum Abschluss kehrst du zur Geräteübersicht zurück. Von dort öffnest du jederzeit ein Gerätedossier und setzt die Pflege fort.':'The guide ends at the device overview. From there, open any device record to continue managing it.',
  'Die Einführung führt vom Home-Assistant-Import über die Gerätemodelle, das Gerätedossier und eine Batterie-Wartungsaufgabe zu Verbrauchsmaterial, Log und Einstellungen. Zum Schluss geht es zurück zur Geräteübersicht.':'The guide covers importing Home Assistant devices, choosing a device model, reviewing a device record, creating a battery maintenance task, and then viewing consumables, the log, and settings. It ends back at the device overview.'
});
Object.assign(UI_TRANSLATIONS.fr,{
  'Gerätedossier':'Fiche de l’appareil',
  'Aufgabe im Gerät erfassen':'Créer une tâche depuis l’appareil',
  'Verbrauchsmaterial verwalten':'Gérer les consommables',
  'Log und Historie':'Journal et historique',
  'Zur Geräteübersicht':'Retour à la liste des appareils',
  'Im Gerätedossier findest du Stammdaten, Verknüpfungen, Aufgaben und die Historie. Geräte ohne Home-Assistant-Entsprechung kannst du über «Neues Gerät» manuell erfassen.':'La fiche de l’appareil contient ses informations, associations, tâches et historique. Ajoutez manuellement les appareils absents de Home Assistant avec « Nouvel appareil ».',
  'Importiere oder erfasse zuerst ein Gerät. Im Gerätedossier verwaltest du Stammdaten, Verknüpfungen, Aufgaben und die Historie.':'Importez ou ajoutez d’abord un appareil. Sa fiche permet de gérer ses informations, associations, tâches et historique.',
  'Lege die Wartungsaufgabe direkt im Gerätedossier über «Neue Aufgabe» an. Beispiel Batterie: Bei hinterlegtem Batterietyp wird «Batterie ersetzen» vorgeschlagen und der passende Typ im Verbrauchsmaterial vorausgewählt.':'Créez la tâche d’entretien dans la fiche de l’appareil avec « Nouvelle tâche ». Exemple de pile : si un type est renseigné, « Remplacer la pile » est proposé et ce type est présélectionné comme consommable.',
  'Öffne nach dem Import oder Erfassen ein Gerät und wähle «Neue Aufgabe». Beispiel Batterie: Bei hinterlegtem Batterietyp wird «Batterie ersetzen» vorgeschlagen und der passende Typ im Verbrauchsmaterial vorausgewählt.':'Après avoir importé ou ajouté un appareil, ouvrez sa fiche et choisissez « Nouvelle tâche ». Exemple de pile : si un type est renseigné, « Remplacer la pile » est proposé et ce type est présélectionné comme consommable.',
  'Hier pflegst du Batterietypen und weitere Verbrauchsmaterialien. Bestände, Nachkaufschwellen, Gerätezuordnungen, Notizen und Shop-Links helfen bei der Planung.':'Gérez ici les types de piles et autres consommables. Les stocks, seuils de réapprovisionnement, associations, notes et liens vers les boutiques facilitent la planification.',
  'Im Log findest du erledigte Aufgaben und weitere Ereignisse mit Datum, Uhrzeit und Notizen. Über die Suche und den Jahresfilter kannst du Einträge eingrenzen.':'Le journal répertorie les tâches terminées et les autres événements avec leur date, heure et notes. Utilisez la recherche et le filtre annuel pour affiner la liste.',
  'Hier passt du Batteriewarnungen, Home-Assistant-Meldungen, Währung und Sprache an. Kategorien und Ereignisarten lassen sich ebenfalls verwalten.':'Configurez ici les alertes de pile, notifications Home Assistant, devise et langue. Vous pouvez également gérer les catégories et les types d’événement.',
  'Zum Abschluss kehrst du zur Geräteübersicht zurück. Von dort öffnest du jederzeit ein Gerätedossier und setzt die Pflege fort.':'Le guide se termine sur la liste des appareils. Ouvrez une fiche à tout moment pour continuer la gestion.',
  'Die Einführung führt vom Home-Assistant-Import über die Gerätemodelle, das Gerätedossier und eine Batterie-Wartungsaufgabe zu Verbrauchsmaterial, Log und Einstellungen. Zum Schluss geht es zurück zur Geräteübersicht.':'Le guide présente l’importation Home Assistant, les modèles d’appareils, la fiche d’un appareil, la création d’une tâche d’entretien pour une pile, puis les consommables, le journal et les paramètres. Il se termine sur la liste des appareils.'
});
Object.assign(UI_TRANSLATIONS.en,{
  'Regionale Einstellungen':'Regional settings','Sprache & Währung':'Language & currency','Helfer für den Batterieschwellenwert':'Battery threshold helper','Standard: Batterien Schwellwert':'Default: battery threshold','Nachkaufen bei diesem Bestand oder weniger':'Restock at this quantity or less','Akku-Batterie':'Rechargeable battery','Nicht nachkaufen':'Do not restock','Bestand in Stück':'Stock quantity','Batterietyp':'Battery type','Batterietyp (z. B. CR2025)':'Battery type (e.g. CR2025)','Notizen':'Notes','Shop-Link (optional)':'Shop link (optional)','Benötigt für':'Needed by','Gerät suchen':'Search devices','Gerätename, Bereich oder Typ':'Device name, area, or type','Keine weiteren passenden Geräte gefunden.':'No more matching devices found.','Keine passenden Geräte gefunden.':'No matching devices found.','Batterieaufgaben erscheinen unter 20 Prozent. Wird mit Home Assistant synchronisiert.':'Battery tasks appear below 20 percent. Synced with Home Assistant.','Schwellenwert-Helfer nicht verfügbar. Ersatzwert: 20 %. Bearbeiten ist erst wieder möglich, wenn der Helfer verfügbar ist.':'Battery threshold helper unavailable. Using 20% as a fallback. Editing will be available again when the helper is available.','Verlasse das Feld, um die geänderte Helfer-Auswahl zu speichern, oder verwirf sie. Der Schieberegler bleibt bis dahin gesperrt.':'Leave the field to save the helper selection, or discard the change. The slider stays locked until then.','Währungsänderungen ändern die Anzeige, rechnen vorhandene Beträge aber nicht um.':'Changing the currency changes how amounts are displayed; existing amounts are not converted.','Ein vorhandener Helfer behält seinen Wert; der Standardhelfer wird nur nach deiner Bestätigung angelegt.':'An existing helper keeps its value. The default helper is created only after you confirm.','Standard: Sprache von Home Assistant oder System.':'Default: follows the Home Assistant or system language.','Wochentag':'Weekday','Tag im Monat':'Day of month','Montag':'Monday','Dienstag':'Tuesday','Mittwoch':'Wednesday','Donnerstag':'Thursday','Freitag':'Friday','Samstag':'Saturday','Sonntag':'Sunday','In kürzeren Monaten wird die Meldung am letzten Tag des Monats angezeigt.':'In shorter months, the notification is sent on the last day of the month.','Die Meldung erscheint als Benachrichtigung innerhalb von Home Assistant.':'The notification appears in Home Assistant.','Zeitzone:':'Time zone:','Fälligkeitsregel':'Due rule','Plantermin':'Planned date','Einmalige Aufgabe an diesem Datum.':'One-off task on this date.','Aufgabe':'Task','Hinweis / offene Frage':'Note / open question','Verbrauchsmaterial':'Consumables','Bei Erledigung Bestand reduzieren':'Reduce stock when completed','Batterietyp oder Material suchen':'Search battery type or material','Kein Verbrauchsmaterial':'No consumable','Bitte einen Batterietyp angeben.':'Enter a battery type.','Bitte einen gültigen Anfangsbestand angeben.':'Enter a valid initial stock quantity.','Bitte einen ganzzahligen Bestand angeben.':'Enter a whole-number stock quantity.','Bitte eine gültige Nachkauf-Schwelle eingeben.':'Enter a valid restock threshold.','Dieser Batterietyp existiert bereits. Bitte den Bestand ändern.':'This battery type already exists. Change its stock instead.','Bitte einen gültigen Shop-Link mit http:// oder https:// ohne Zugangsdaten eingeben.':'Enter a valid shop link starting with http:// or https:// and without credentials.'
});
Object.assign(UI_TRANSLATIONS.fr,{
  'Regionale Einstellungen':'Paramètres régionaux','Sprache & Währung':'Langue et devise','Helfer für den Batterieschwellenwert':'Curseur du seuil de pile','Standard: Batterien Schwellwert':'Valeur par défaut : seuil des piles','Nachkaufen bei diesem Bestand oder weniger':'Racheter à partir de cette quantité','Akku-Batterie':'Pile rechargeable','Nicht nachkaufen':'Ne pas racheter','Bestand in Stück':'Stock en unités','Batterietyp':'Type de pile','Batterietyp (z. B. CR2025)':'Type de pile (p. ex. CR2025)','Notizen':'Notes','Shop-Link (optional)':'Lien vers la boutique (facultatif)','Benötigt für':'Nécessaire pour','Gerät suchen':'Rechercher des appareils','Gerätename, Bereich oder Typ':'Nom, zone ou type de l’appareil','Keine weiteren passenden Geräte gefunden.':'Aucun autre appareil correspondant.','Keine passenden Geräte gefunden.':'Aucun appareil correspondant.','Batterieaufgaben erscheinen unter 20 Prozent. Wird mit Home Assistant synchronisiert.':'Les tâches de pile apparaissent sous 20 %. Synchronisé avec Home Assistant.','Schwellenwert-Helfer nicht verfügbar. Ersatzwert: 20 %. Bearbeiten ist erst wieder möglich, wenn der Helfer verfügbar ist.':'Curseur de seuil indisponible. Valeur de remplacement : 20 %. La modification sera possible lorsque le curseur sera disponible.','Verlasse das Feld, um die geänderte Helfer-Auswahl zu speichern, oder verwirf sie. Der Schieberegler bleibt bis dahin gesperrt.':'Quittez le champ pour enregistrer le curseur sélectionné ou annulez la modification. Le curseur reste verrouillé jusque-là.','Währungsänderungen ändern die Anzeige, rechnen vorhandene Beträge aber nicht um.':'Le changement de devise modifie l’affichage, mais ne convertit pas les montants existants.','Ein vorhandener Helfer behält seinen Wert; der Standardhelfer wird nur nach deiner Bestätigung angelegt.':'Un curseur existant conserve sa valeur. Le curseur par défaut est créé uniquement après confirmation.','Standard: Sprache von Home Assistant oder System.':'Par défaut : suit la langue de Home Assistant ou du système.','Wochentag':'Jour de la semaine','Tag im Monat':'Jour du mois','Montag':'Lundi','Dienstag':'Mardi','Mittwoch':'Mercredi','Donnerstag':'Jeudi','Freitag':'Vendredi','Samstag':'Samedi','Sonntag':'Dimanche','In kürzeren Monaten wird die Meldung am letzten Tag des Monats angezeigt.':'Lors des mois plus courts, la notification est envoyée le dernier jour du mois.','Die Meldung erscheint als Benachrichtigung innerhalb von Home Assistant.':'La notification apparaît dans Home Assistant.','Zeitzone:':'Fuseau horaire :','Fälligkeitsregel':'Règle d’échéance','Plantermin':'Date prévue','Einmalige Aufgabe an diesem Datum.':'Tâche ponctuelle à cette date.','Aufgabe':'Tâche','Hinweis / offene Frage':'Note / question ouverte','Verbrauchsmaterial':'Consommables','Bei Erledigung Bestand reduzieren':'Réduire le stock à la fin de la tâche','Batterietyp oder Material suchen':'Rechercher un type de pile ou un consommable','Kein Verbrauchsmaterial':'Aucun consommable','Bitte einen Batterietyp angeben.':'Saisissez un type de pile.','Bitte einen gültigen Anfangsbestand angeben.':'Saisissez un stock initial valide.','Bitte einen ganzzahligen Bestand angeben.':'Saisissez un stock entier.','Bitte eine gültige Nachkauf-Schwelle eingeben.':'Saisissez un seuil de réapprovisionnement valide.','Dieser Batterietyp existiert bereits. Bitte den Bestand ändern.':'Ce type de pile existe déjà. Modifiez plutôt son stock.','Bitte einen gültigen Shop-Link mit http:// oder https:// ohne Zugangsdaten eingeben.':'Saisissez un lien de boutique valide commençant par http:// ou https:// et sans identifiants.'
});
Object.assign(UI_TRANSLATIONS.en,{'Batteriestand':'Battery level','Bild vergrössern':'Enlarge photo','letzter Woche':'Last week','letztem Monat':'Last month','Gerät bearbeiten':'Edit device'});
Object.assign(UI_TRANSLATIONS.fr,{'Batteriestand':'Niveau de batterie','Bild vergrössern':'Agrandir la photo','letzter Woche':'La semaine dernière','letztem Monat':'Le mois dernier','Gerät bearbeiten':'Modifier l’appareil'});
Object.assign(UI_TRANSLATIONS.en,{'Kategorie':'Category','Info-Seite (optional)':'Info page (optional)','Menge (Batterien: Anzahl aus Gerät)':'Quantity (batteries: amount from device)','Verbrauchsmenge pro Erledigung':'Amount used per completion','Erster / einmaliger Plantermin':'First or one-off planned date','Alternativ nur erster Planmonat':'Alternatively, first month only','Reihenfolge (ein Arbeitsschritt pro Zeile)':'Order (one step per line)','Monate zwischen den Arbeiten':'Months between steps','Erster Plantermin':'First planned date','Kalendermonat':'Calendar month','Kalendertag':'Calendar day','Erster Saisonzyklus (Jahr)':'First seasonal cycle (year)','Termin am nächstgelegenen Wochentag zum Kalendertag':'Nearest weekday to the calendar day','Fällig unter':'Due below','Zuordnung zum Saisonzyklus':'Seasonal cycle','Neue Messung bestätigen (optional)':'Confirm new measurement (optional)','Bezeichnung':'Name','Einheit (z. B. Säcke, kg, Stück)':'Unit (e.g. bags, kg, pieces)','Aktueller Bestand (leer = unbekannt)':'Current stock (leave blank if unknown)','Verwendeter Batterietyp':'Battery type used','Verwendete Anzahl':'Quantity used','Beschreibung':'Description','Ereignisdatum (optional)':'Event date (optional)','Zeitraum, falls genaues Datum unbekannt':'Period, if the exact date is unknown','Ereignis':'Event','Ereignisdatum':'Event date','Name':'Name','Gewünschte Menge':'Requested quantity','Einheit':'Unit','Zur Bestätigung DATEN ZURÜCKSETZEN eingeben':'Type DATEN ZURÜCKSETZEN to confirm','Gerätename':'Device name','Hersteller':'Manufacturer','Seriennummer':'Serial number','Status':'Status','Anzahl Batterien im Gerät':'Number of batteries in device','Nachkaufen bei diesem Bestand oder weniger':'Restock at this quantity or less'});
Object.assign(UI_TRANSLATIONS.fr,{'Kategorie':'Catégorie','Info-Seite (optional)':'Page d’information (facultatif)','Menge (Batterien: Anzahl aus Gerät)':'Quantité (piles : nombre indiqué pour l’appareil)','Verbrauchsmenge pro Erledigung':'Quantité consommée par réalisation','Erster / einmaliger Plantermin':'Première date prévue ou date unique','Alternativ nur erster Planmonat':'Autre possibilité : premier mois uniquement','Reihenfolge (ein Arbeitsschritt pro Zeile)':'Ordre (une étape par ligne)','Monate zwischen den Arbeiten':'Mois entre les étapes','Erster Plantermin':'Première date prévue','Kalendermonat':'Mois du calendrier','Kalendertag':'Jour du calendrier','Erster Saisonzyklus (Jahr)':'Premier cycle saisonnier (année)','Termin am nächstgelegenen Wochentag zum Kalendertag':'Jour de semaine le plus proche de la date choisie','Fällig unter':'Échéance sous','Zuordnung zum Saisonzyklus':'Cycle saisonnier','Neue Messung bestätigen (optional)':'Confirmer une nouvelle mesure (facultatif)','Bezeichnung':'Nom','Einheit (z. B. Säcke, kg, Stück)':'Unité (p. ex. sacs, kg, unités)','Aktueller Bestand (leer = unbekannt)':'Stock actuel (laisser vide s’il est inconnu)','Verwendeter Batterietyp':'Type de pile utilisé','Verwendete Anzahl':'Quantité utilisée','Beschreibung':'Description','Ereignisdatum (optional)':'Date de l’événement (facultatif)','Zeitraum, falls genaues Datum unbekannt':'Période si la date exacte est inconnue','Ereignis':'Événement','Ereignisdatum':'Date de l’événement','Name':'Nom','Gewünschte Menge':'Quantité souhaitée','Einheit':'Unité','Zur Bestätigung DATEN ZURÜCKSETZEN eingeben':'Saisissez DATEN ZURÜCKSETZEN pour confirmer','Gerätename':'Nom de l’appareil','Hersteller':'Fabricant','Seriennummer':'Numéro de série','Status':'État','Anzahl Batterien im Gerät':'Nombre de piles dans l’appareil','Nachkaufen bei diesem Bestand oder weniger':'Racheter à partir de cette quantité'});
Object.assign(UI_TRANSLATIONS.en,{'Sammelerfassung · Gerätegruppen':'Bulk capture · device groups','Sammelerfassung · Vorschau':'Bulk capture · preview','Gerät duplizieren':'Duplicate device','Erledigung erfassen':'Record completion','Batterieaufgabe entfernen':'Remove battery task','Verbrauchsmaterial entfernen':'Remove consumable','Batterietyp entfernen':'Remove battery type','Batteriebestand ändern':'Change battery stock','Historieneintrag entfernen':'Remove history entry','Historieneintrag bearbeiten':'Edit history entry','In den Papierkorb legen oder archivieren?':'Move to trash or archive?','Ereignisart entfernen':'Remove event type','Kategorie entfernen':'Remove category','Kategorie umbenennen':'Rename category','Papierkorb endgültig leeren':'Empty trash permanently','Gerät endgültig entfernen':'Permanently remove device','Nachkaufauftrag entfernen':'Remove purchase request','Nachkaufauftrag bearbeiten':'Edit purchase request','Einkauf erfassen':'Record purchase','Datenimport bestätigen':'Confirm data import','Zur Bestätigung DATEN ZURÜCKSETZEN eingeben':'Type DATEN ZURÜCKSETZEN to confirm','Alle Geräte-, Aufgaben- und Verbrauchsmaterialdaten werden endgültig gelöscht. Kategorien, Ereignisarten und allgemeine Einstellungen bleiben erhalten.':'All device, task, and consumable data will be permanently deleted. Categories, event types, and general settings will be kept.','Gelöscht werden alle Geräte inklusive Lager, Archiv und Papierkorb, Aufgaben, Historie, Nachkaufaufträge, Batterietypen und weiteres Verbrauchsmaterial mit Beständen, Nachkaufgrenzen und Notizen. Auch Geräteverknüpfungen, Materialzuordnungen, Importzuordnungen, Buchungsdaten und die interne Rückfallkopie werden entfernt.':'This deletes every device, including storage, archive, and trash; tasks, history, purchase requests, battery types, and other consumables with their stock, restock thresholds, and notes. Device links, material assignments, import mappings, stock transactions, and the internal recovery copy are also removed.','Erhalten bleiben Kategorien und Ereignisarten mit Bezeichnungen und Reihenfolge sowie übrige Einstellungen wie Wochenmeldung und Batterieschwellenwert. Die Integration mit Design und Symbol, alle Home-Assistant-Geräte, Helfer, Entitäten und Automationen, Originalnotizen in Evernote und bereits heruntergeladene Exportdateien bleiben unverändert.':'Categories and event types, including their names and order, remain, as do other settings such as the weekly notification and battery threshold. The integration, its design and icon, all Home Assistant devices, helpers, entities and automations, original Evernote notes, and downloaded exports remain unchanged.','Diese Aktion kann in der App nicht rückgängig gemacht werden. Exportiere vorher deine Daten, wenn du sie wiederherstellen möchtest.':'This action cannot be undone in the app. Export your data first if you may need to restore it.','Ich möchte die genannten Geräte-, Aufgaben- und Verbrauchsmaterialdaten endgültig löschen':'I want to permanently delete the listed device, task, and consumable data','Bitte die Warnung bestätigen und DATEN ZURÜCKSETZEN exakt eingeben.':'Confirm the warning and enter DATEN ZURÜCKSETZEN exactly.'});
Object.assign(UI_TRANSLATIONS.fr,{'Sammelerfassung · Gerätegruppen':'Ajout groupé · groupes d’appareils','Sammelerfassung · Vorschau':'Ajout groupé · aperçu','Gerät duplizieren':'Dupliquer l’appareil','Erledigung erfassen':'Enregistrer la réalisation','Batterieaufgabe entfernen':'Retirer la tâche de pile','Verbrauchsmaterial entfernen':'Retirer le consommable','Batterietyp entfernen':'Retirer le type de pile','Batteriebestand ändern':'Modifier le stock de piles','Historieneintrag entfernen':'Retirer l’entrée d’historique','Historieneintrag bearbeiten':'Modifier l’entrée d’historique','In den Papierkorb legen oder archivieren?':'Mettre à la corbeille ou archiver ?','Ereignisart entfernen':'Retirer le type d’événement','Kategorie entfernen':'Retirer la catégorie','Kategorie umbenennen':'Renommer la catégorie','Papierkorb endgültig leeren':'Vider définitivement la corbeille','Gerät endgültig entfernen':'Retirer définitivement l’appareil','Nachkaufauftrag entfernen':'Retirer la demande d’achat','Nachkaufauftrag bearbeiten':'Modifier la demande d’achat','Einkauf erfassen':'Enregistrer un achat','Datenimport bestätigen':'Confirmer l’importation des données','Zur Bestätigung DATEN ZURÜCKSETZEN eingeben':'Saisissez DATEN ZURÜCKSETZEN pour confirmer','Alle Geräte-, Aufgaben- und Verbrauchsmaterialdaten werden endgültig gelöscht. Kategorien, Ereignisarten und allgemeine Einstellungen bleiben erhalten.':'Toutes les données des appareils, des tâches et des consommables seront définitivement supprimées. Les catégories, les types d’événements et les paramètres généraux seront conservés.','Gelöscht werden alle Geräte inklusive Lager, Archiv und Papierkorb, Aufgaben, Historie, Nachkaufaufträge, Batterietypen und weiteres Verbrauchsmaterial mit Beständen, Nachkaufgrenzen und Notizen. Auch Geräteverknüpfungen, Materialzuordnungen, Importzuordnungen, Buchungsdaten und die interne Rückfallkopie werden entfernt.':'Cette action supprime tous les appareils, y compris ceux du stock, des archives et de la corbeille, ainsi que les tâches, l’historique, les demandes d’achat, les types de piles et les autres consommables avec leur stock, leurs seuils et leurs notes. Les liens entre appareils, les associations de consommables, les correspondances d’importation, les mouvements de stock et la copie de récupération interne seront aussi supprimés.','Erhalten bleiben Kategorien und Ereignisarten mit Bezeichnungen und Reihenfolge sowie übrige Einstellungen wie Wochenmeldung und Batterieschwellenwert. Die Integration mit Design und Symbol, alle Home-Assistant-Geräte, Helfer, Entitäten und Automationen, Originalnotizen in Evernote und bereits heruntergeladene Exportdateien bleiben unverändert.':'Les catégories et les types d’événements, avec leurs noms et leur ordre, seront conservés, ainsi que les autres paramètres comme la notification hebdomadaire et le seuil des piles. L’intégration, son design et son icône, tous les appareils, assistants, entités et automatisations Home Assistant, les notes Evernote originales et les exports déjà téléchargés resteront inchangés.','Diese Aktion kann in der App nicht rückgängig gemacht werden. Exportiere vorher deine Daten, wenn du sie wiederherstellen möchtest.':'Cette action ne peut pas être annulée dans l’application. Exportez vos données avant de continuer si vous souhaitez pouvoir les restaurer.','Ich möchte die genannten Geräte-, Aufgaben- und Verbrauchsmaterialdaten endgültig löschen':'Je souhaite supprimer définitivement les données indiquées des appareils, des tâches et des consommables','Bitte die Warnung bestätigen und DATEN ZURÜCKSETZEN exakt eingeben.':'Confirmez l’avertissement et saisissez exactement DATEN ZURÜCKSETZEN.'});
Object.assign(UI_TRANSLATIONS.en,{
  'Intervall / Einplanen':'Interval / plan','Jährliche Saison':'Annual season','Beispiel:':'Example:',
  'Einmalige Aufgabe ohne Termin und Wiederholung. Nach dem Erledigen bleibt sie in der Historie.':'One-off task with no date or recurrence. After completion, it remains in the history.',
  'Einmalige Sichtprüfung ohne festen Termin.':'One-off visual inspection without a fixed date.',
  'Einmalige Aufgabe an einem bestimmten Datum. Nach dem Erledigen entsteht kein Folgetermin.':'One-off task on a specific date. No next due date is created after completion.',
  'Bäume schneiden am 01.02.27.':'Prune the trees on 1 Feb 2027.',
  'Folgetermin ab tatsächlicher Erledigung plus Monaten und zusätzlichen Tagen. Zum Start einen Termin oder Planmonat angeben; im Planmonat ist sie den ganzen Monat fällig. Ohne Start: «Einplanen». Sind Monate und Tage beide 0, muss nach dem Erledigen erneut geplant werden.':'The next due date is calculated from the actual completion date plus months and extra days. Set an initial date or planning month; during a planning month, the task is due for the entire month. Without a start date, it is marked «Plan». If both months and days are 0, it must be planned again after completion.',
  'Alle 3 Monate: erledigt 10.01.27 → nächster Termin 10.04.27.':'Every 3 months: completed 10 Jan 2027 → next due 10 Apr 2027.',
  'Jährlicher Kalendertag ab dem ersten Saisonjahr. Optional der nächstgelegene Wochentag, bis zu 3 Tage davor oder danach. Eine Erledigung schliesst den jeweiligen Jahreszyklus ab.':'Annual calendar date, starting in the first season year. Optionally use the nearest weekday, up to 3 days before or after. Completing the task closes that year’s cycle.',
  '01.11.26 mit Samstag = Sa, 31.10.26 → nächster Termin Sa, 30.10.27.':'For 01 Nov 2026, choose Saturday = Sat, 31 Oct 2026 → next due Sat, 30 Oct 2027.',
  'Fällig bei einem gültigen Sensorwert unter der Sensorgrenze. Unbekannt oder nicht verfügbar: «Messwert ausstehend». Sobald die Aufgabe fällig war, erledigt ein späterer neuer Sensorbericht am Zielwert die Aufgabe automatisch.':'Due when a valid sensor reading is below the configured limit. Unknown or unavailable readings show «Measurement pending». After it becomes due, a later new sensor report at the target completes the task automatically.',
  'Akkustand Türschloss unter 30 %: 29 % Aufladen fällig, 30 % nicht.':'Door lock battery below 30%: at 29%, charging is due; at 30%, it is not.',
  'Arbeitsschritte der Reihe nach, jeweils im Monatsabstand ab der tatsächlichen Erledigung. Nach dem letzten Schritt beginnt die Reihenfolge von vorn.':'Work steps run in order, each scheduled by month from the actual completion date. After the last step, the sequence starts again.',
  'Reinigen → Entkalken → Prüfen, rotiert in dieser Abfolge alle 2 Monate.':'Clean → descale → inspect, rotating in this order every 2 months.',
  'Keine automatisch berechnete Fälligkeit. Die Regel bleibt für weitere Geräteaufforderungen bestehen; ein beobachteter Abstand dient nur als Orientierung.':'No due date is calculated automatically. The rule remains active for future device prompts; any observed interval is guidance only.',
  'Entkalken, wenn die Kaffeemaschine es meldet.':'Descale when the coffee machine prompts you.'
});
Object.assign(UI_TRANSLATIONS.fr,{
  'Ohne':'Aucune','Intervall / Einplanen':'Intervalle / planifier','Jährliche Saison':'Saison annuelle','Beispiel:':'Exemple :',
  'Einmalige Aufgabe ohne Termin und Wiederholung. Nach dem Erledigen bleibt sie in der Historie.':'Tâche ponctuelle sans date ni répétition. Après son achèvement, elle reste dans l’historique.',
  'Einmalige Sichtprüfung ohne festen Termin.':'Inspection visuelle ponctuelle sans date fixe.',
  'Einmalige Aufgabe an einem bestimmten Datum. Nach dem Erledigen entsteht kein Folgetermin.':'Tâche ponctuelle à une date précise. Aucune prochaine échéance n’est créée après son achèvement.',
  'Bäume schneiden am 01.02.27.':'Tailler les arbres le 1er février 2027.',
  'Folgetermin ab tatsächlicher Erledigung plus Monaten und zusätzlichen Tagen. Zum Start einen Termin oder Planmonat angeben; im Planmonat ist sie den ganzen Monat fällig. Ohne Start: «Einplanen». Sind Monate und Tage beide 0, muss nach dem Erledigen erneut geplant werden.':'La prochaine échéance est calculée à partir de la date réelle d’exécution, plus les mois et jours supplémentaires. Indiquez une date ou un mois de planification pour commencer ; pendant ce mois, la tâche est due tout le mois. Sans date initiale, elle est « à planifier ». Si les mois et les jours sont tous deux à 0, elle doit être replanifiée après son exécution.',
  'Alle 3 Monate: erledigt 10.01.27 → nächster Termin 10.04.27.':'Tous les 3 mois : effectué le 10 janv. 2027 → prochaine échéance le 10 avr. 2027.',
  'Jährlicher Kalendertag ab dem ersten Saisonjahr. Optional der nächstgelegene Wochentag, bis zu 3 Tage davor oder danach. Eine Erledigung schliesst den jeweiligen Jahreszyklus ab.':'Date calendaire annuelle à partir de la première année de saison. Vous pouvez choisir le jour de la semaine le plus proche, jusqu’à 3 jours avant ou après. L’exécution clôt le cycle de l’année.',
  '01.11.26 mit Samstag = Sa, 31.10.26 → nächster Termin Sa, 30.10.27.':'Pour le 01 nov. 2026, choisir samedi = sam. 31 oct. 2026 → prochaine échéance sam. 30 oct. 2027.',
  'Fällig bei einem gültigen Sensorwert unter der Sensorgrenze. Unbekannt oder nicht verfügbar: «Messwert ausstehend». Sobald die Aufgabe fällig war, erledigt ein späterer neuer Sensorbericht am Zielwert die Aufgabe automatisch.':'La tâche est due lorsque la mesure valide du capteur est sous la limite définie. Une mesure inconnue ou indisponible affiche « mesure en attente ». Une fois la tâche échue, un nouveau relevé ultérieur atteignant la valeur cible la termine automatiquement.',
  'Akkustand Türschloss unter 30 %: 29 % Aufladen fällig, 30 % nicht.':'Batterie de la serrure sous 30 % : à 29 %, la recharge est due ; à 30 %, elle ne l’est pas.',
  'Arbeitsschritte der Reihe nach, jeweils im Monatsabstand ab der tatsächlichen Erledigung. Nach dem letzten Schritt beginnt die Reihenfolge von vorn.':'Les étapes se suivent dans l’ordre, chacune à un mois d’intervalle à partir de son exécution réelle. Après la dernière étape, la séquence recommence.',
  'Reinigen → Entkalken → Prüfen, rotiert in dieser Abfolge alle 2 Monate.':'Nettoyer → détartrer → vérifier, selon cet ordre tous les 2 mois.',
  'Keine automatisch berechnete Fälligkeit. Die Regel bleibt für weitere Geräteaufforderungen bestehen; ein beobachteter Abstand dient nur als Orientierung.':'Aucune échéance n’est calculée automatiquement. La règle reste active pour les prochaines demandes de l’appareil ; l’intervalle observé est seulement indicatif.',
  'Entkalken, wenn die Kaffeemaschine es meldet.':'Détartrer lorsque la machine à café le demande.'
});
Object.assign(UI_TRANSLATIONS.en,{'Klicke auf die Kachel einer Aufgabe unter «Zu erledigen», um sie für heute auszuwählen. Wenn Du sie hier anklickst, wird sie wieder entfernt. Die Auswahl wird um Mitternacht zurückgesetzt.':'Click a task card under “To do” to select it for today. Click it here to remove it again. The selection resets at midnight.'});
Object.assign(UI_TRANSLATIONS.fr,{'Klicke auf die Kachel einer Aufgabe unter «Zu erledigen», um sie für heute auszuwählen. Wenn Du sie hier anklickst, wird sie wieder entfernt. Die Auswahl wird um Mitternacht zurückgesetzt.':'Cliquez sur la carte d’une tâche sous « À faire » pour la sélectionner pour aujourd’hui. Cliquez dessus ici pour la retirer. La sélection est réinitialisée à minuit.'});
const deviceCategories=['Haushalt','Heizung','Internet und WLAN','Netzwerk & Büro','Fahrzeuge','Garten','Licht','Beschattung','Gefahrenmelder','Tür- und Fenstermelder','Bewegungsmelder','Temperatursensoren','Sensoren','Zutritt','Kameras','Audio und Medien','Buttons','Smart Home'];
Object.assign(UI_TRANSLATIONS.en,{"Bild entfernen": "Remove image", "Schliessen": "Close", "Zugeordnete Geräte (inkl. Papierkorb)": "Linked devices (including trash)", "Dieses Bild endgültig aus der Bibliothek, allen Gerätemodellen und Geräteakten entfernen? Geräte und Historie bleiben erhalten.": "Permanently remove this image from the library, all device models and all device records? Device records and history will be preserved.", "Ungültige Bildauswahl oder fehlende Bestätigung.": "Invalid image selection or missing confirmation."});
Object.assign(UI_TRANSLATIONS.en,{'vorhandene Gerätefotos':'Existing device photos','Bildbibliothek':'Image library','Bilder importieren':'Import images','Kein Bild':'No image','Aktuelles Foto behalten':'Keep current photo','Ungültige Bildbibliothek.':'Invalid image library.','Ungültige Bildzuordnung.':'Invalid image assignment.','Das Bild wird einmal gespeichert und kann mehreren Geräten zugeordnet werden.':'Each image is stored once and can be shared by several devices.','Nur die enthaltenen Bildzuordnungen werden ersetzt. Alle weiteren Gerätedaten bleiben erhalten.':'Only included image assignments will be replaced. All other device data will be preserved.'});
Object.assign(UI_TRANSLATIONS.fr,{"Bild entfernen": "Retirer l’image", "Schliessen": "Fermer", "Zugeordnete Geräte (inkl. Papierkorb)": "Appareils associés (corbeille comprise)", "Dieses Bild endgültig aus der Bibliothek, allen Gerätemodellen und Geräteakten entfernen? Geräte und Historie bleiben erhalten.": "Retirer définitivement cette image de la bibliothèque, de tous les modèles et de toutes les fiches d’appareils ? Les fiches et leur historique seront conservés.", "Ungültige Bildauswahl oder fehlende Bestätigung.": "Sélection d’image non valide ou confirmation manquante."});
Object.assign(UI_TRANSLATIONS.fr,{'vorhandene Gerätefotos':'Photos d’appareils existantes','Bildbibliothek':'Bibliothèque d’images','Bilder importieren':'Importer des images','Kein Bild':'Aucune image','Aktuelles Foto behalten':'Conserver la photo actuelle','Ungültige Bildbibliothek.':'Bibliothèque d’images incorrecte.','Ungültige Bildzuordnung.':'Association d’image incorrecte.','Das Bild wird einmal gespeichert und kann mehreren Geräten zugeordnet werden.':'Chaque image est enregistrée une seule fois et peut servir à plusieurs appareils.','Nur die enthaltenen Bildzuordnungen werden ersetzt. Alle weiteren Gerätedaten bleiben erhalten.':'Seules les associations d’images incluses seront remplacées. Les autres données des appareils seront conservées.'});
Object.assign(UI_TRANSLATIONS.en,{'Bild überall entfernen':'Remove image everywhere','Bilder ohne Zuordnung':'Unassigned images','Alle Bilder sind zugeordnet.':'All images are assigned.','Nur einzelnen Geräten zugeordnete Bilder':'Images linked only to individual devices'});
Object.assign(UI_TRANSLATIONS.fr,{'Bild überall entfernen':'Supprimer l’image partout','Bilder ohne Zuordnung':'Images non attribuées','Alle Bilder sind zugeordnet.':'Toutes les images sont attribuées.','Nur einzelnen Geräten zugeordnete Bilder':'Images attribuées uniquement à des appareils individuels'});
Object.assign(UI_TRANSLATIONS.en,{'Gerätemodell suchen':'Search device models','Ansicht der Gerätemodelle':'Device model view','Zurück zu den Gerätemodellen':'Back to device models','Verknüpfte Geräte im Wartungs-Manager':'Linked devices in Maintenance Manager'});
Object.assign(UI_TRANSLATIONS.fr,{'Gerätemodell suchen':'Rechercher un modèle d’appareil','Ansicht der Gerätemodelle':'Vue des modèles d’appareils','Zurück zu den Gerätemodellen':'Retour aux modèles d’appareils','Verknüpfte Geräte im Wartungs-Manager':'Appareils liés dans le gestionnaire de maintenance'});
Object.assign(UI_TRANSLATIONS.en,{'Gerätemodell entfernen':'Remove device model','Dieses Gerätemodell endgültig entfernen? Die Geräte verlieren das Bild des Gerätemodells. Das Bild wird gelöscht, wenn kein anderes Gerät und kein anderes Gerätemodell es verwendet. Geräte, weitere Angaben, Aufgaben und Historie bleiben erhalten.':'Permanently remove this device model? Devices will lose the model photo. The photo will be deleted if no other device or model uses it. Devices, other details, tasks and history will be kept.'});
Object.assign(UI_TRANSLATIONS.fr,{'Gerätemodell entfernen':'Supprimer le modèle d’appareil','Dieses Gerätemodell endgültig entfernen? Die Geräte verlieren das Bild des Gerätemodells. Das Bild wird gelöscht, wenn kein anderes Gerät und kein anderes Gerätemodell es verwendet. Geräte, weitere Angaben, Aufgaben und Historie bleiben erhalten.':'Supprimer définitivement ce modèle d’appareil ? Les appareils perdront la photo du modèle. Elle sera supprimée si aucun autre appareil ou modèle ne l’utilise. Les appareils, les autres données, les tâches et l’historique seront conservés.'});
Object.assign(UI_TRANSLATIONS.en,{"ohne Bereich": "No area assigned", "Gerätemodelle verstehen": "Understanding device models", "Zwei gleiche Fenstersensoren in Küche und Bad teilen sich ein Gerätemodell mit Foto, Kategorie und Batterietyp. Jedes Gerät hat seinen eigenen Bereich, eigene Aufgaben und eine eigene Historie.":"Identical window sensors in the kitchen and bathroom share one device model with a photo, category and battery type. Each device has its own area, tasks and history."});
Object.assign(UI_TRANSLATIONS.fr,{"ohne Bereich": "Sans zone", "Gerätemodelle verstehen": "Comprendre les modèles d’appareils", "Zwei gleiche Fenstersensoren in Küche und Bad teilen sich ein Gerätemodell mit Foto, Kategorie und Batterietyp. Jedes Gerät hat seinen eigenen Bereich, eigene Aufgaben und eine eigene Historie.":"Deux capteurs de fenêtre identiques dans la cuisine et la salle de bains partagent un modèle avec sa photo, sa catégorie et son type de pile. Chaque appareil a sa zone, ses tâches et son historique."});
Object.assign(UI_TRANSLATIONS.en,{'Gerätemodelle filtern':'Filter device models','ohne Gerät':'Without a device','ohne Bild':'Without an image','ohne Link':'Without a link'});
Object.assign(UI_TRANSLATIONS.fr,{'Gerätemodelle filtern':'Filtrer les modèles d’appareils','ohne Gerät':'Sans appareil','ohne Bild':'Sans image','ohne Link':'Sans lien'});
Object.assign(UI_TRANSLATIONS.en,{'Wird von Home Assistant übernommen':'Provided by Home Assistant'});
Object.assign(UI_TRANSLATIONS.fr,{'Wird von Home Assistant übernommen':'Défini par Home Assistant'});
// UI labels shared by the panel, dialogs and accessibility attributes.
for(const [key,en,fr] of [
  ["Nachtragen","Add past entry","Ajouter une entrée passée"],
  ["Home-Assistant-Navigation öffnen","Open Home Assistant navigation","Ouvrir la navigation de Home Assistant"],
  ["Suchen","Search","Rechercher"],
  ["Jetzt: fällige Aufgaben bis heute · Bald: morgen bis einschließlich in 14 Tagen · Ohne: Aufgaben ohne Fälligkeitsdatum · Alle: alle offenen Aufgaben","Now: due today or overdue · Soon: tomorrow through the next 14 days · None: no due date · All: all open tasks","Maintenant : échéance aujourd’hui ou dépassée · Bientôt : les 14 prochains jours dès demain · Sans : sans échéance · Toutes : toutes les tâches ouvertes"],
  ["Änderungen am Gerät","Device changes","Modifications de l’appareil"],
  ["Erfassungen oder Änderungen an Gerätedaten, keine Aufgaben oder Historie. Woche: vergangene 7 Tage, Monat: vergangene 30 Tage einschliesslich heute.","Device additions and edits only, excluding tasks and history. Week: last 7 days. Month: last 30 days, including today.","Créations et modifications des appareils, hors tâches et historique. Semaine : 7 derniers jours. Mois : 30 derniers jours, aujourd’hui inclus."],
  ["Geräteinformationen","Device information","Informations sur l’appareil"],
  ["Log durchsuchen","Search log","Rechercher dans le journal"],
  ["Einführung starten","Start tour","Démarrer la visite guidée"],
  ["Gespeichert im Home-Assistant-Helfer","Stored in the Home Assistant helper","Enregistré dans l’assistant Home Assistant"],
  [". Der Helfer wird nur angelegt, wenn du die Schaltfläche unten betätigst.",". The helper is only created when you click the button below.",". L’assistant est créé uniquement si vous cliquez sur le bouton ci-dessous."],
  [". Der vorhandene Wert bleibt erhalten.",". The existing value is kept.",". La valeur actuelle est conservée."],
  ["Am Griff ziehen, um die Reihenfolge der Gerätekategorien zu ändern. Auf einen Kategorienamen klicken, um die zugeordneten Geräte anzuzeigen.","Drag the handle to reorder device categories. Select a category to see its devices.","Faites glisser la poignée pour réorganiser les catégories. Sélectionnez une catégorie pour afficher ses appareils."],
  ["Am Griff ziehen, um die Reihenfolge zu ändern. Diese Reihenfolge gilt beim Nachtragen und Bearbeiten einer Aufgabe. Änderungen an Bezeichnungen gelten auch für bestehende Einträge. Entfernte Arten bleiben in bisherigen Einträgen erhalten.","Drag to reorder event types for adding or editing entries. Renaming also affects existing entries. Removed types remain in past entries.","Faites glisser les types d’événements pour changer leur ordre lors de la saisie ou de la modification. Les noms modifiés s’appliquent aussi aux anciennes entrées. Les types supprimés restent dans l’historique."],
  ["Ersatz","Replacement","Remplacement"],
  ["Kauf / Bestellung","Purchase / order","Achat / commande"],
  ["Ereignisart hinzufügen","Add event type","Ajouter un type d’événement"],
  ["Prüft Home-Assistant-Verknüpfungen, Verbrauchsmaterial-Zuordnungen, Batteriedaten und mögliche doppelte Geräte. Es werden keine Daten verändert.","Check Home Assistant links, consumables, battery data and possible duplicate devices without changing any data.","Vérifiez les liens Home Assistant, les consommables, les piles et les éventuels doublons sans modifier les données."],
  ["Batterieschwellenwert in Prozent","Battery threshold in percent","Seuil des piles en pourcentage"],
  ["Batteriewarnung Helfer","Battery warning helper","Assistant d’alerte de pile"],
  ["Keine Batterie","No battery","Aucune pile"],
  ["Keine Zuordnung · Manuelles Gerät","Unlinked · Manual device","Sans association · Appareil manuel"],
  ["Gefundene Home Assistant Geräte","Matching Home Assistant devices","Appareils Home Assistant trouvés"],
  ["Beispiel: Einmalige Sichtprüfung ohne festen Termin.","Example: A one-off visual inspection with no fixed date.","Exemple : inspection visuelle unique sans date fixe."],
  ["Beispiel: Bäume schneiden am 01.02.27.","Example: Prune trees on 1 February 2027.","Exemple : tailler les arbres le 1er février 2027."],
  ["Beispiel: Alle 3 Monate: erledigt 10.01.27 → nächster Termin 10.04.27.","Example: Every 3 months. Completed on 10 Jan 2027 → next due on 10 Apr 2027.","Exemple : tous les 3 mois. Tâche effectuée le 10.01.27 → prochaine échéance le 10.04.27."],
  ["Beispiel: 01.11.26 mit Samstag = Sa, 31.10.26 → nächster Termin Sa, 30.10.27.","Example: 1 Nov 2026 with Saturday selected → Sat 31 Oct 2026, then Sat 30 Oct 2027.","Exemple : 01.11.26 avec samedi → sam. 31.10.26, puis sam. 30.10.27."],
  ["Beispiel: Akkustand Türschloss unter 30 %: 29 % Aufladen fällig, 30 % nicht.","Example: Recharge the door lock below 30%. Due at 29%, not at 30%.","Exemple : recharger la serrure sous 30 %. Recharge requise à 29 %, pas à 30 %."],
  ["Beispiel: Reinigen → Entkalken → Prüfen, rotiert in dieser Abfolge alle 2 Monate.","Example: Clean → descale → inspect. Move to the next step every 2 months.","Exemple : nettoyer → détartrer → contrôler. Passer à l’étape suivante tous les 2 mois."],
  ["Beispiel: Entkalken, wenn die Kaffeemaschine es meldet.","Example: Descale when prompted by the coffee machine.","Exemple : détartrer à la demande de la machine à café."],
  ["Kein Termin und keine Wiederholung. Nach dem Erledigen ist die Aufgabe abgeschlossen.","No due date or recurrence. Completing the task closes it.","Sans échéance ni répétition. La tâche est clôturée une fois effectuée."],
  ["Genau am Kalendertag","On the exact calendar date","À la date exacte"],
  ["Das Gerät ist keinem Home-Assistant-Gerät zugeordnet.","This device is not linked to a Home Assistant device.","Cet appareil n’est associé à aucun appareil Home Assistant."],
  ["Kein Verbrauchsmaterial","No consumables","Aucun consommable"],
  ["Bei Batterien wird die Anzahl aus den Gerätedaten verwendet. Der Abzug wird beim Erledigen abgefragt.","Battery quantities come from the device record. Confirm the stock deduction when completing the task.","Le nombre de piles provient de la fiche de l’appareil. Confirmez le retrait du stock à la fin de la tâche."],
  ["Verbrauchsmaterial je Arbeitsschritt","Consumables per step","Consommables par étape"],
  ["Die Zuordnung je Schritt hat Vorrang vor der allgemeinen Auswahl.","Step assignments take priority over the general selection.","Les affectations par étape ont priorité sur la sélection générale."],
  ["Zuerst die Arbeitsschritte der Rotation eingeben.","Enter the rotation steps first.","Saisissez d’abord les étapes de la rotation."],
  ["Fälligkeitsregeln erklärt","Due date rules explained","Explication des règles d’échéance"],
  ["Gefundenes Verbrauchsmaterial","Matching consumables","Consommables trouvés"],
  ["Batterietyp bearbeiten","Edit battery type","Modifier le type de pile"],
  ["Geräte auswählen, die dieses Verbrauchsmaterial benötigen. Änderungen werden mit „Speichern“ übernommen.","Select the devices that use this consumable, then click Save.","Sélectionnez les appareils utilisant ce consommable, puis cliquez sur Enregistrer."],
  ["Für dieses Gerät sind keine Sensoren verfügbar.","No sensors are available for this device.","Aucun capteur disponible pour cet appareil."],
  ["Der bisherige Sensor ist diesem Gerät nicht zugeordnet.","The previous sensor is not linked to this device.","Le capteur précédent n’est pas associé à cet appareil."],
  ["Der Schwellenwert-Helfer ist nicht verfügbar.","The threshold helper is unavailable.","L’assistant de seuil est indisponible."],
  ["Wird gespeichert …","Saving…","Enregistrement…"],
  ["Keine passenden Artikel. Passe die Suche oder den Zuordnungsfilter an.","No matching items. Adjust the search or device filter.","Aucun article correspondant. Modifiez la recherche ou le filtre d’affectation."],
  ["Noch kein Verbrauchsmaterial erfasst.","No consumables added yet.","Aucun consommable enregistré."],
  ["Keine Gerätemodelle.","No device models.","Aucun modèle d’appareil."],
  ["Stück","units","unités"],
  ["d.m.yy","d.m.yy","j.m.aa"],
  ["mm.yy","mm.yy","mm.aa"],
  ["Weitere Aktionen für","More actions for","Autres actions pour"],
  ["Aktionen für","Actions for","Actions pour"],
  ["Heute-Aufgaben auswählen:","Select for today:","Sélectionner pour aujourd’hui :"],
  ["Zugeordnet:","Assigned:","Associé :"],
  ["Die PDF-Datei konnte nicht erstellt werden.","Could not create the PDF.","Impossible de créer le PDF."],
  ["Wechsel erfassen","Record replacement","Enregistrer le remplacement"],
  ["Batterien gewechselt","Batteries replaced","Piles remplacées"],
  ["Anzahl nicht erfasst","Quantity not recorded","Quantité non renseignée"],
  ["Papierkorb leeren","Empty trash","Vider la corbeille"],
  ["Währungsänderungen ändern die Anzeige, rechnen vorhandene Beträge aber nicht um. Ein vorhandener Helfer behält seinen Wert; der Standardhelfer wird nur nach deiner Bestätigung angelegt.","Changing currency does not convert amounts. Existing helpers keep their value. Creating the default helper requires confirmation.","Changer de devise ne convertit pas les montants. Les assistants existants conservent leur valeur. La création de l’assistant par défaut nécessite votre confirmation."],
  ["Nach dem Anlegen öffnest du ein Gerät, um sein Dossier mit Stammdaten, Aufgaben und Historie anzusehen.","Open the new device to see its details, tasks and history.","Ouvrez le nouvel appareil pour consulter sa fiche, ses tâches et son historique."],
  ["Bitte eine Exportdatei auswählen.","Select an export file.","Sélectionnez un fichier exporté."],
  ["Die Datei enthält kein gültiges JSON.","This file does not contain valid JSON.","Le fichier ne contient pas de JSON valide."],
  ["Die Datei ist kein unterstützter vollständiger Wartungs-Manager-Export.","This is not a supported full Maintenance Manager export.","Ce fichier n’est pas un export complet compatible du gestionnaire de maintenance."],
  ["Keine neuen Geräte für diese Auswahl. Bereits erfasste Geräte und mögliche Dubletten werden übersprungen.","No new devices in this selection. Existing devices and possible duplicates are skipped.","Aucun nouvel appareil dans cette sélection. Les appareils existants et les doublons potentiels sont ignorés."],
  ["Prüfe die Auswahl. Anders benannte manuelle Geräteakten können nicht zuverlässig erkannt werden; wähle solche Geräte hier ab. Ein Textfilter ändert die Auswahl nicht.","Review your selection. Deselect manually added devices with different names, as they may not be detected. Filtering keeps your selection.","Vérifiez la sélection. Désélectionnez les appareils saisis manuellement sous un autre nom, qui peuvent ne pas être détectés. Le filtre conserve la sélection."],
  ["Geräte filtern","Filter devices","Filtrer les appareils"],
  ["Übersprungene Geräte anzeigen","Show skipped devices","Afficher les appareils ignorés"],
  ["Ich habe die Auswahl geprüft.","I have reviewed the selection.","J’ai vérifié la sélection."],
  ["Bitte mindestens ein neues Gerät auswählen.","Select at least one new device.","Sélectionnez au moins un nouvel appareil."],
  ["Bitte die Auswahl bestätigen.","Confirm the selection.","Confirmez la sélection."],
  ["Ausgewählte Geräte erfassen","Add selected devices","Ajouter les appareils sélectionnés"],
  ["Vorschau anzeigen","Show preview","Afficher l’aperçu"],
  ["Der Helfer ist bereits vorhanden.","The helper already exists.","Cet assistant existe déjà."],
  ["Für diese Entitäts-ID existiert bereits ein Eintrag. Bitte prüfe den Helfer in Home Assistant.","This entity ID is in use. Check the helper in Home Assistant.","Cet identifiant d’entité est déjà utilisé. Vérifiez l’assistant dans Home Assistant."],
  ["Home Assistant konnte den Helfer nicht unter der vorgesehenen Entitäts-ID anlegen.","Home Assistant could not create the helper with the requested entity ID.","Home Assistant n’a pas pu créer l’assistant avec cet identifiant."],
  ["Für dieses Gerät ist kein Batteriestand-Sensor zugeordnet.","No battery level sensor is linked to this device.","Aucun capteur de niveau de pile associé à cet appareil."],
  ["Batterietyp wurde nicht gefunden.","Battery type not found.","Type de pile introuvable."],
  ["Notizen dürfen höchstens 20000 Zeichen enthalten.","Notes cannot exceed 20,000 characters.","Les notes sont limitées à 20 000 caractères."],
  ["Bitte unterschiedliche, vorhandene Geräte verknüpfen.","Link different existing devices.","Associez des appareils distincts existants."],
  ["Temperatur und Wetter","Temperature and weather","Température et météo"],
  ["Strom & Smart Home","Power & smart home","Électricité et domotique"],
  ["Aktoren und Smart Plugs","Actuators and smart plugs","Actionneurs et prises connectées"],
  ["Audio & Medien","Audio & media","Audio et médias"],
  ["Smart Buttons","Smart buttons","Boutons connectés"],
  ["Entferntes Material","Removed item","Article supprimé"],
  ["Bisheriges Material (nicht mehr verfügbar)","Previous item (unavailable)","Ancien article (indisponible)"],
  ["Allgemeine Auswahl","General selection","Sélection générale"],
  ["Bitte das passende Verbrauchsmaterial auswählen.","Select the correct consumable.","Sélectionnez le consommable approprié."],
  ["Bitte einen Artikel aus den Treffern auswählen.","Choose an item from the results.","Sélectionnez un article parmi les résultats."],
  ["Material oder Bestand nicht verfügbar. Die Aufgabe kann ohne Bestandsabzug erledigt werden.","Item or stock unavailable. You can complete this task without deducting stock.","Article ou stock indisponible. Vous pouvez terminer la tâche sans déduction du stock."],
  ["Bisheriges Gerät (in Home Assistant nicht gefunden)","Previous device (not found in Home Assistant)","Appareil précédent (introuvable dans Home Assistant)"],
  ["Bitte das passende Gerät auswählen.","Select the correct device.","Sélectionnez l’appareil approprié."],
  ["Bitte ein Gerät aus den Treffern auswählen.","Choose a device from the results.","Sélectionnez un appareil parmi les résultats."],
  ["Bitte ein Gerät auswählen.","Select a device.","Sélectionnez un appareil."],
  ["Geräte im Papierkorb erscheinen nicht in Aufgaben oder Meldungen. Ihre Historie bleibt wiederherstellbar. Beim Leeren des Papierkorbs werden die Geräte samt Aufgaben und Historie endgültig entfernt.","Devices in the trash are excluded from tasks and notifications. You can restore their history until you empty the trash, which permanently deletes devices, tasks and history.","Les appareils dans la corbeille sont exclus des tâches et notifications. Leur historique reste récupérable. Vider la corbeille supprime définitivement les appareils, leurs tâches et leur historique."],
  ["Beim Speichern wird das Gerät samt Aufgaben und Historie in den Papierkorb verschoben. Es erscheint nicht mehr in Aufgaben oder Meldungen und kann unter Geräte → Papierkorb wiederhergestellt werden.","Saving moves the device, tasks and history to the trash. Tasks and notifications stop. Restore it under Devices → Trash.","L’enregistrement déplace l’appareil, ses tâches et son historique dans la corbeille et suspend ses notifications. Restaurez-le sous Appareils → Corbeille."],
  ["Lagergeräte sind noch vorhanden, aber aktuell nicht im Einsatz. Sie können später wieder aktiviert werden. Automatische Aufgaben und Meldungen sind ausgesetzt.","Stored devices are currently unused. Automatic tasks and notifications are paused until reactivation.","Les appareils en stock ne sont pas utilisés. Les tâches et notifications automatiques sont suspendues jusqu’à la réactivation."],
  ["Archivierte Geräte sind dauerhaft ausser Betrieb, zum Beispiel verkauft, entsorgt oder ersetzt. Geräteakte und Historie bleiben erhalten; automatische Aufgaben und Meldungen entfallen.","Archived devices are permanently out of service, for example sold, discarded or replaced. Records and history remain. Automatic tasks and notifications stop.","Les appareils archivés sont définitivement hors service, par exemple vendus, jetés ou remplacés. La fiche et l’historique restent disponibles. Les tâches et notifications automatiques cessent."],
  ["Bitte einen gültigen Gerätestatus auswählen.","Choose a valid device status.","Sélectionnez un état valide."],
  ["Erledigung rückgängig gemacht.","Completion undone.","Validation annulée."],
  ["Dieses Gerät kann nicht dupliziert werden.","This device cannot be duplicated.","Cet appareil ne peut pas être dupliqué."],
  ["Die Kopie wird als aktives Gerät angelegt. Seriennummer, Home-Assistant-Zuordnung, Geräteverknüpfungen, Aufgaben und Historie werden nicht übernommen.","The copy will be active. Serial number, Home Assistant link, device links, tasks and history are not copied.","La copie sera active. Le numéro de série, les liens Home Assistant et les associations, les tâches et l’historique ne sont pas copiés."],
  ["Duplikat anlegen","Create duplicate","Créer une copie"],
  ["Bitte zuerst ein Gerät anlegen.","Add a device first.","Ajoutez d’abord un appareil."],
  ["Aufgabe wurde nicht gefunden.","Task not found.","Tâche introuvable."],
  ["Die Geräteakte und die bisherigen Historieneinträge bleiben erhalten. Die Aufgabe erscheint danach nicht mehr in der Aufgabenliste oder Wochenmeldung.","The device record and history remain. This task will disappear from the task list and weekly notification.","La fiche et l’historique sont conservés. La tâche disparaîtra de la liste et de la notification hebdomadaire."],
  ["Gerät wurde nicht gefunden.","Device not found.","Appareil introuvable."],
  ["Der Batteriestand bleibt sichtbar. Du kannst die automatische Aufgabe in den Stammdaten des Geräts wieder einschalten.","The battery level stays visible. You can re-enable the automatic task in the device settings.","Le niveau de pile reste visible. Vous pouvez réactiver la tâche automatique dans la fiche de l’appareil."],
  ["Verbrauchsmaterial wurde nicht gefunden.","Consumable not found.","Consommable introuvable."],
  ["Offene Nachkäufe werden geschlossen. Bisherige Bestandsbuchungen und die Historie bleiben erhalten.","Open purchase requests will be closed. Past stock transactions and history remain.","Les demandes d’achat en cours seront clôturées. Les mouvements de stock et l’historique sont conservés."],
  ["Geräteangaben und bisherige Batteriewechsel bleiben erhalten. Du kannst den Typ später wieder hinzufügen.","Device details and past replacements remain. You can add the type again later.","Les données de l’appareil et les remplacements passés sont conservés. Vous pourrez réajouter ce type."],
  ["Bitte eine ganze Zahl zwischen -100000 und 100000 eingeben.","Enter a whole number from -100000 to 100000.","Saisissez un entier entre -100000 et 100000."],
  ["Batterietyp auswählen","Choose battery type","Sélectionner le type de pile"],
  ["Die verwendete Anzahl wird beim Speichern vom Bestand abgezogen. Negative Bestände zeigen fehlende Mengen an.","Saving deducts the quantity used. Negative stock indicates missing units.","La quantité utilisée sera déduite à l’enregistrement. Un stock négatif indique les unités manquantes."],
  ["Bitte den Batterietyp auswählen.","Choose a battery type.","Sélectionnez un type de pile."],
  ["Bitte eine ganze Anzahl zwischen 1 und 1000 angeben.","Enter a whole number from 1 to 1000.","Saisissez un entier de 1 à 1000."],
  ["Historieneintrag wurde nicht gefunden.","History entry not found.","Entrée d’historique introuvable."],
  ["Die gebuchte Batteriemenge wird dem Bestand wieder gutgeschrieben.","The batteries used will be returned to stock.","Les piles utilisées seront remises en stock."],
  ["Die gebuchte Verbrauchsmenge wird dem Bestand wieder gutgeschrieben.","The quantity used will be returned to stock.","La quantité utilisée sera remise en stock."],
  ["Die verknüpfte Aufgabe und ihre Fälligkeit werden anhand der verbleibenden Historie aktualisiert.","The linked task and due date will be updated using the remaining history.","La tâche associée et son échéance seront recalculées selon l’historique restant."],
  ["Eintrag entfernen","Remove entry","Supprimer l’entrée"],
  ["Diese Wartung ist mit einer Aufgabe verknüpft. Eine Datumskorrektur aktualisiert deren Fälligkeit; der Saison- oder Rotationszyklus bleibt erhalten.","This entry is linked to a task. Changing the date updates its due date and preserves the seasonal or rotation cycle.","Cette entrée est liée à une tâche. Corriger la date met à jour son échéance en conservant le cycle saisonnier ou de rotation."],
  ["Das archivierte Gerät in den Papierkorb legen? Beim Leeren des Papierkorbs werden Geräteakte, Aufgaben und Historie endgültig gelöscht.","Move the archived device to the trash? Emptying the trash permanently deletes its record, tasks and history.","Mettre cet appareil archivé à la corbeille ? Vider la corbeille supprime définitivement sa fiche, ses tâches et son historique."],
  ["Im Archiv bleibt die Geräteakte mit Historie für dauerhaft ausser Betrieb genommene Geräte erhalten. Im Papierkorb wird sie beim Leeren endgültig gelöscht.","Archiving keeps the record and history of a retired device. Emptying the trash permanently deletes them.","L’archivage conserve la fiche et l’historique d’un appareil retiré. Vider la corbeille les supprime définitivement."],
  ["Das Gerät erscheint in beiden Fällen nicht mehr in der aktiven Aufgabenliste.","In both cases the device leaves the active task list.","Dans les deux cas, l’appareil quitte la liste des tâches actives."],
  ["In den Papierkorb legen","Move to trash","Mettre à la corbeille"],
  ["Ereignisart umbenennen","Rename event type","Renommer le type d’événement"],
  ["Dieser Kategorie sind keine Geräte zugeordnet.","No devices assigned to this category.","Aucun appareil affecté à cette catégorie."],
  ["Kategorie entfernen bestätigen","Confirm category removal","Confirmer la suppression de la catégorie"],
  ["Bitte das Entfernen bestätigen.","Confirm removal.","Confirmez la suppression."],
  ["Danach können diese Geräte hier nicht mehr wiederhergestellt werden.","You will no longer be able to restore these devices here.","Vous ne pourrez plus restaurer ces appareils ici."],
  ["Endgültiges Entfernen bestätigen","Confirm permanent deletion","Confirmer la suppression définitive"],
  ["Gerät ist nicht im Papierkorb.","Device is not in the trash.","Cet appareil n’est pas dans la corbeille."],
  ["Danach ist keine Wiederherstellung im Wartungs-Manager möglich. Andere Geräte im Papierkorb bleiben erhalten.","You cannot restore this device afterwards. Other devices in the trash are unaffected.","Cet appareil ne pourra plus être restauré. Les autres appareils de la corbeille ne seront pas affectés."],
  ["Bitte das endgültige Entfernen bestätigen.","Confirm permanent deletion.","Confirmez la suppression définitive."],
  ["Für diesen Batterietyp ist Nachkaufen deaktiviert.","Restocking is disabled for this battery type.","Le réapprovisionnement est désactivé pour ce type de pile."],
  ["Erscheint unter Aufgaben → Nachkaufen.","Appears under Tasks → To buy.","Apparaît sous Tâches → À acheter."],
  ["Bitte eine gültige positive Menge eingeben.","Enter a valid positive quantity.","Saisissez une quantité positive valide."],
  ["Nachkaufauftrag speichern","Save purchase request","Enregistrer la demande d’achat"],
  ["Der Bestand bleibt unverändert. Bei erneutem Bedarf kann wieder ein automatischer Nachkaufauftrag entstehen.","Stock remains unchanged. A new purchase request may be created automatically when needed.","Le stock reste inchangé. Une nouvelle demande d’achat pourra être créée automatiquement si nécessaire."],
  ["Nachkaufauftrag gelöscht","Purchase request deleted","Demande d’achat supprimée"],
  ["Nachkaufauftrag wurde nicht gefunden oder ist bereits erledigt.","Purchase request missing or already completed.","Demande d’achat introuvable ou déjà traitée."],
  ["Diese Notizen gelten auch für das verknüpfte Verbrauchsmaterial.","These notes also apply to the linked consumable.","Ces notes s’appliquent également au consommable associé."],
  ["Bitte eine gültige positive Nachkaufmenge eingeben.","Enter a valid positive purchase quantity.","Saisissez une quantité d’achat positive valide."],
  ["Einkauf buchen","Record purchase","Enregistrer l’achat"],
  ["Wähle eine zuvor exportierte JSON-Datei. Anschliessend kannst du den Inhalt prüfen.","Select an exported JSON file to review its contents.","Choisissez un fichier JSON exporté pour en vérifier le contenu."],
  ["Dies betrifft Geräte inklusive Archiv und Papierkorb, Aufgaben, Historie, Verbrauchsmaterial und Einstellungen. Home-Assistant-Geräte und deren Konfiguration werden nicht verändert.","This affects all devices including the archive and trash, tasks, history, consumables and settings. Home Assistant devices and their configuration are unaffected.","Cela concerne tous les appareils, archives et corbeille comprises, les tâches, l’historique, les consommables et les paramètres. Les appareils Home Assistant et leur configuration restent inchangés."],
  ["Ich bestätige, dass alle bestehenden Wartungsdaten gelöscht und durch die Daten aus der Datei ersetzt werden","I confirm that all existing maintenance data will be deleted and replaced with the file contents","Je confirme la suppression de toutes les données de maintenance et leur remplacement par le contenu du fichier"],
  ["Bitte das Ersetzen der Daten bestätigen.","Confirm data replacement.","Confirmez le remplacement des données."],
  ["Bitte eine gültige HTTP- oder HTTPS-Adresse ohne Zugangsdaten eingeben.","Enter a valid HTTP or HTTPS address without credentials.","Saisissez une adresse HTTP ou HTTPS valide sans identifiants."],
  ["Inventar","Inventory","Inventaire"],
  ["Ohne Bereich","No area assigned","Sans zone"],
  ["Gruppierung","Group by","Regrouper par"],
  ["Keine","None","Aucune"],
  ["Alle Hersteller","All manufacturers","Tous les fabricants"],
  ["Alle Anpassungen","All changes","Toutes les modifications"],
  ["Anpassungen von heute","Today's changes","Modifications du jour"],
  ["Anpassungen von gestern","Yesterday's changes","Modifications d’hier"],
  ["Anpassungen von letzter Woche","Changes in the last 7 days","Modifications des 7 derniers jours"],
  ["Anpassungen von letztem Monat","Changes in the last 30 days","Modifications des 30 derniers jours"],
  ["Ohne Hersteller","Unknown manufacturer","Fabricant inconnu"],
  ["Kaufdatum","Purchase date","Date d’achat"],
  ["Kosten von Geräten mit der Markierung «Im Inventar ausblenden» sind nicht enthalten.","Costs for devices marked “Hide from inventory” are excluded.","Les coûts des appareils marqués « Masquer dans l’inventaire » sont exclus."],
  ["Im Inventar ausblenden","Hide from inventory","Masquer dans l’inventaire"],
  ["Analyse","Analytics","Analyse"],
  ["Kostenübersicht","Cost overview","Vue d’ensemble des coûts"],
  ["Kachel ziehen oder mit Alt und Pfeiltasten verschieben","Drag tile or use Alt and the arrow keys to move it","Faites glisser la tuile ou utilisez Alt et les touches fléchées pour la déplacer"],
  ["Empfehlung: Falls eine KI an Deine Home Assistant Instanz angeschlossen ist, lass dir die Gerätedaten aus Rechnungen oder anderen Informationsquellen durch die KI anreichern. Sie kann auch Gerätebilder suchen und freistellen.","Tip: If you have connected AI to Home Assistant, you can use it to fill in device details from invoices or other sources. It can also find device photos and remove their backgrounds.","Conseil : si une IA est connectée à votre instance Home Assistant, elle peut compléter les données des appareils à partir de factures ou d’autres sources. Elle peut aussi rechercher et détourer des photos des appareils."],
  ["Anschaffungskosten","Acquisition costs","Frais d’acquisition"],
  ["Ungültige Inventarauswahl.","Invalid inventory selection.","Sélection d’inventaire non valide."],
  ["Weitere Kosten","Other costs","Autres frais"],
  ["Kaufpreis","Purchase price","Prix d’achat"],
  ["Ohne Kaufpreis","Missing purchase price","Sans prix d’achat"],
  ["Zwischensumme","Subtotal","Sous-total"],
  ["Gesamtsumme","Grand total","Total général"],
  ["Typ","Type","Type"],
  ["Name, Bereich oder Typ","Name, area or type","Nom, zone ou type"],
  ["Anzahl","Quantity","Quantité"],
  ["Datei prüfen","Check file","Vérifier le fichier"],
  ["Gefundene Geräte","Matching devices","Appareils trouvés"],
  ["Bestand erhöhen","Increase stock","Augmenter le stock"],
  ["Bestand verringern","Decrease stock","Réduire le stock"],
  ["Bestand um eins erhöhen","Increase stock by one","Augmenter le stock d’une unité"],
  ["Bestand um eins verringern","Decrease stock by one","Réduire le stock d’une unité"],
  ["Datum im Kalender auswählen","Select date in calendar","Choisir la date dans le calendrier"],
  ["Einen Tag früher","One day earlier","Jour précédent"],
  ["Einen Tag später","One day later","Jour suivant"],
  ["Erledigung speichern","Save completion","Enregistrer la réalisation"],
  ["Erledigungsdatum","Completion date","Date de réalisation"],
  ["Erledigungsdatum im Kalender auswählen","Choose completion date in calendar","Choisir la date de réalisation dans le calendrier"],
  ["Archivieren","Archive","Archiver"],
  ["Daten endgültig zurücksetzen","Permanently reset data","Réinitialiser définitivement les données"],
  ["Exportdatei","Export file","Fichier exporté"],
  ["Batterie ersetzen","Replace battery","Remplacer la pile"],
  [". Der ausgewählte Helfer wird verwendet; sein bestehender Wert bleibt erhalten.",". The selected helper keeps its current value.",". L’assistant sélectionné conserve sa valeur actuelle."],
  ["Helfer wird angelegt …","Creating helper…","Création de l’assistant…"],
  ["Helfer angelegt. Home Assistant aktualisiert die Anzeige.","Helper created. Home Assistant is refreshing the display.","Assistant créé. Home Assistant actualise l’affichage."],
  ["Der Helfer ist bereits vorhanden. Home Assistant aktualisiert die Anzeige.","Helper already exists. Home Assistant is refreshing the display.","L’assistant existe déjà. Home Assistant actualise l’affichage."],
  ["Bitte wähle zuerst den Standardhelfer aus, um ihn anzulegen.","Select the default helper before creating it.","Sélectionnez l’assistant par défaut avant de le créer."],
  ["Batterie","Battery","Pile"],
  ["Batterien wechseln","Replace batteries","Remplacer les piles"],
  ["Kein passendes Verbrauchsmaterial gefunden.","No matching consumables.","Aucun consommable correspondant."],
  ["Keine passenden Home Assistant Geräte gefunden.","No matching Home Assistant devices.","Aucun appareil Home Assistant correspondant."],
  ["Akku-Batterie muss ein Wahrheitswert sein.", "Rechargeable must be true or false.", "Rechargeable doit être vrai ou faux."],
  ["Aktivierung muss ein Wahrheitswert sein.", "Enabled must be true or false.", "Activé doit être vrai ou faux."],
  ["Archivdatum darf nicht in der Zukunft liegen.", "Archive date cannot be in the future.", "La date d’archivage ne peut pas être future."],
  ["Archivierte Geräte können nicht abgeschlossen werden.", "Cannot complete tasks for archived devices.", "Impossible de terminer une tâche sur un appareil archivé."],
  ["Aufgabe und Geräteakte sind erforderlich.", "Task and device record required.", "Tâche et fiche d’appareil requises."],
  ["Aufgabe wurde gelöscht.", "Task deleted.", "Tâche supprimée."],
  ["Aufgabe wurde gelöscht. Bitte Ansicht aktualisieren.", "Task deleted. Refresh the view.", "Tâche supprimée. Actualisez la vue."],
  ["Aufgabe wurde nicht gefunden oder bereits gelöscht.", "Task missing or already deleted.", "Tâche introuvable ou déjà supprimée."],
  ["Austauschdatum darf nicht in der Zukunft liegen.", "Replacement date cannot be in the future.", "La date de remplacement ne peut pas être future."],
  ["Auswahl ist veraltet oder enthält mögliche Dubletten. Bitte Vorschau erneut öffnen.", "Selection outdated or possible duplicates. Reopen the preview.", "Sélection périmée ou doublons possibles. Rouvrez l’aperçu."],
  ["Batterie-Nachkauf wurde nicht gefunden.", "Battery restock not found.", "Réapprovisionnement de piles introuvable."],
  ["Batterieanzahl muss eine ganze Zahl zwischen 1 und 1000 sein.", "Enter a whole battery count from 1 to 1000.", "Indiquez un nombre entier de piles entre 1 et 1000."],
  ["Batterieanzahl muss zwischen 1 und 1000 liegen.", "Battery count must be between 1 and 1000.", "Le nombre de piles doit être compris entre 1 et 1000."],
  ["Batterietyp für Notizen wurde nicht gefunden.", "Battery type for notes not found.", "Type de pile introuvable pour les notes."],
  ["Batterietyp für den Shop-Link wurde nicht gefunden.", "Battery type for shop link not found.", "Type de pile introuvable pour le lien d’achat."],
  ["Batterietyp für die Akku-Einstellung wurde nicht gefunden.", "Battery type for rechargeable setting not found.", "Type de pile introuvable pour le réglage de recharge."],
  ["Batterietyp für die Nachkaufeinstellung wurde nicht gefunden.", "Battery type for restock setting not found.", "Type de pile introuvable pour le réapprovisionnement."],
  ["Batterietyp ist nicht mehr im Inventar.", "Battery type no longer in inventory.", "Ce type de pile ne figure plus dans le stock."],
  ["Batterietypen und Bestände fehlen.", "Missing battery types and stock levels.", "Types de piles et stocks manquants."],
  ["Batteriewechsel bitte über Historie bearbeiten ändern.", "Edit battery replacements in history.", "Modifiez les remplacements de piles dans l’historique."],
  ["Batteriewechsel darf nicht in der Zukunft liegen.", "Battery replacement cannot be in the future.", "Le remplacement des piles ne peut pas être futur."],
  ["Beim Duplizieren sind nur die angezeigten Stammdaten erlaubt.", "Only the displayed basic details may be copied.", "Seules les données de base affichées peuvent être copiées."],
  ["Beim Umbenennen dürfen keine Kategorien verloren gehen.", "Renaming must preserve all categories.", "Le changement de nom doit conserver toutes les catégories."],
  ["Bestand ausserhalb des erlaubten Bereichs.", "Stock outside allowed range.", "Stock hors limites."],
  ["Bestand muss eine ganze Zahl zwischen -100000 und 100000 sein.", "Stock must be an integer between -100000 and 100000.", "Le stock doit être un entier entre -100000 et 100000."],
  ["Bestand muss zwischen -100000 und 100000 und Nachkaufgrenze zwischen 0 und 100000 liegen.", "Stock must be between -100000 and 100000, restock threshold between 0 and 100000.", "Stock entre -100000 et 100000 et seuil de réapprovisionnement entre 0 et 100000 requis."],
  ["Bestehende Kategorien dürfen nicht entfernt werden. Bitte umbenennen oder umsortieren.", "Existing categories can only be renamed or reordered.", "Vous pouvez uniquement renommer ou réordonner les catégories existantes."],
  ["Bezeichnung ist erforderlich.", "Name required.", "Nom requis."],
  ["Bildname stimmt nicht überein.", "Image name mismatch.", "Le nom de l’image ne correspond pas."],
  ["Bitte 1 bis 100 unterschiedliche vorhandene Geräte auswählen.", "Select 1 to 100 distinct existing devices.", "Sélectionnez entre 1 et 100 appareils existants distincts."],
  ["Bitte Datum oder Zeitraum angeben, nicht beides.", "Enter either a date or a period.", "Indiquez une date ou une période."],
  ["Bitte Deutsch, Englisch oder Französisch auswählen.", "Select German, English or French.", "Sélectionnez l’allemand, l’anglais ou le français."],
  ["Bitte alle verfügbaren Ereignisarten genau einmal angeben.", "Include each available event type exactly once.", "Incluez chaque type d’événement disponible une seule fois."],
  ["Bitte den Bestandsabzug ausdrücklich bestätigen.", "Explicitly confirm the stock deduction.", "Confirmez explicitement la déduction du stock."],
  ["Bitte die Batterieanzahl beim Gerät prüfen.", "Check the battery count on the device.", "Vérifiez le nombre de piles de l’appareil."],
  ["Bitte die Sammelerfassung bestätigen.", "Confirm the bulk import.", "Confirmez l’import groupé."],
  ["Bitte eine Bezeichnung angeben.", "Enter a name.", "Indiquez un nom."],
  ["Bitte eine Bezeichnung mit höchstens 80 Zeichen eingeben.", "Enter a name of up to 80 characters.", "Indiquez un nom de 80 caractères maximum."],
  ["Bitte eine Einheit angeben.", "Enter a unit.", "Indiquez une unité."],
  ["Bitte eine Stückzahl zwischen 1 und 100000 eingeben.", "Enter a quantity between 1 and 100000.", "Indiquez une quantité entre 1 et 100000."],
  ["Bitte eine gültige Nachkauf-Schwelle für einen vorhandenen Batterietyp eingeben.", "Enter a valid restock threshold for an existing battery type.", "Indiquez un seuil valide pour un type de pile existant."],
  ["Bitte eine positive Nachkaufmenge angeben.", "Enter a positive restock quantity.", "Indiquez une quantité de réapprovisionnement positive."],
  ["Bitte eine verfügbare Ereignisart auswählen.", "Select an available event type.", "Sélectionnez un type d’événement disponible."],
  ["Bitte einen Batterietyp aus dem Batterie-Inventar wählen.", "Choose a battery type from inventory.", "Sélectionnez un type de pile du stock."],
  ["Bitte einen Batterietyp ohne Mengenangabe eingeben.", "Enter the battery type without a quantity.", "Indiquez le type de pile sans quantité."],
  ["Bitte einen Namen eingeben.", "Enter a name.", "Saisissez un nom."],
  ["Bitte einen Termin eingeben.", "Enter a date.", "Saisissez une date."],
  ["Bitte gültige Gerätegruppen auswählen.", "Select valid device groups.", "Choisissez des groupes d’appareils valides."],
  ["Bitte unterschiedliche Geräte auswählen.", "Select different devices.", "Sélectionnez des appareils distincts."],
  ["Bitte vorhandene Geräte für das Material auswählen.", "Select existing devices for this material.", "Sélectionnez des appareils existants pour ce consommable."],
  ["Buchungskennung fehlt.", "Transaction ID missing.", "Identifiant de transaction manquant."],
  ["Das ausgewählte HA-Gerät existiert nicht.", "Selected HA device does not exist.", "L’appareil HA sélectionné n’existe pas."],
  ["Das endgültige Löschen der Geräte- und Aufgabendaten muss ausdrücklich bestätigt werden.", "Explicitly confirm permanent deletion of device and task data.", "Confirmez explicitement la suppression définitive des données des appareils et des tâches."],
  ["Das verknüpfte Verbrauchsmaterial wurde entfernt. Bitte die Aufgabe bearbeiten.", "Linked consumable removed. Edit the task.", "Consommable associé supprimé. Modifiez la tâche."],
  ["Das zu duplizierende Gerät wurde nicht gefunden.", "Device to duplicate not found.", "Appareil à dupliquer introuvable."],
  ["Datum widerspricht der Reihenfolge der Wartungsrotation.", "Date conflicts with maintenance rotation order.", "La date ne respecte pas l’ordre de rotation."],
  ["Der Aufgabe ist kein Verbrauchsmaterial zugeordnet.", "No consumables assigned to this task.", "Aucun consommable associé à cette tâche."],
  ["Der Gesamtbestand darf 100000 nicht überschreiten.", "Total stock cannot exceed 100000.", "Le stock total ne peut pas dépasser 100000."],
  ["Der Messwert wurde inzwischen geändert. Rücknahme nicht möglich.", "Reading has changed. Cannot undo.", "La mesure a changé. Annulation impossible."],
  ["Der Monatstag muss zwischen 1 und 31 liegen.", "Day of month must be between 1 and 31.", "Le jour du mois doit être compris entre 1 et 31."],
  ["Der Sensor gehört nicht zum ausgewählten HA-Gerät.", "Sensor does not belong to the selected HA device.", "Ce capteur n’appartient pas à l’appareil HA sélectionné."],
  ["Der verknüpfte Batterietyp ist nicht mehr im Inventar.", "Linked battery type no longer in inventory.", "Le type de pile associé ne figure plus dans le stock."],
  ["Die Artikelliste ist für ein PDF zu umfangreich.", "Item list too large for PDF.", "Liste trop longue pour le PDF."],
  ["Die Batterieschwelle benötigt einen input_number-Helfer.", "Battery threshold requires an input_number helper.", "Le seuil de pile nécessite un assistant input_number."],
  ["Die Batteriewarnung muss ein- oder ausgeschaltet sein.", "Battery warning must be on or off.", "L’alerte de pile doit être activée ou désactivée."],
  ["Die Erledigung oder Aufgabe wurde inzwischen verändert. Bitte die Historie prüfen.", "Completion or task changed. Check history.", "La tâche ou sa réalisation a changé. Consultez l’historique."],
  ["Die Uhrzeit muss im Format HH:MM angegeben werden.", "Enter time as HH:MM.", "Indiquez l’heure au format HH:MM."],
  ["Die Uhrzeit wird in der Home-Assistant-Zeitzone angegeben.", "Time uses the Home Assistant time zone.", "L’heure utilise le fuseau horaire de Home Assistant."],
  ["Die Verbrauchsmenge muss grösser als null sein.", "Consumption must be greater than zero.", "La consommation doit être supérieure à zéro."],
  ["Diese Buchungskennung wurde bereits verwendet oder die Kopie endgültig entfernt.", "Transaction ID already used or copy permanently deleted.", "Identifiant déjà utilisé ou copie définitivement supprimée."],
  ["Diese Ereignisart ist bereits vorhanden.", "Event type already exists.", "Ce type d’événement existe déjà."],
  ["Diese Erledigung kann nicht mehr direkt rückgängig gemacht werden.", "This completion can no longer be undone directly.", "Cette réalisation ne peut plus être annulée directement."],
  ["Diese Erledigung kann nicht rückgängig gemacht werden.", "Cannot undo this completion.", "Impossible d’annuler cette réalisation."],
  ["Dieser Batterietyp existiert bereits. Typen werden nicht automatisch zusammengeführt.", "Battery type already exists. Types are not merged automatically.", "Ce type de pile existe déjà. La fusion n’est pas automatique."],
  ["Dieser Saisonzyklus wurde bereits abgeschlossen.", "Seasonal cycle already completed.", "Cycle saisonnier déjà terminé."],
  ["Ein Gerät darf nur einmal zugeordnet werden.", "A device may only be assigned once.", "Un appareil ne peut être associé qu’une fois."],
  ["Ein neues Gerät kann nicht direkt im Papierkorb angelegt werden.", "Cannot create a device in the trash.", "Impossible de créer un appareil dans la corbeille."],
  ["Eine verknüpfte Wartung benötigt Ereignistyp Wartung und ein Datum.", "Linked maintenance requires a maintenance event and a date.", "Un entretien associé nécessite un événement de maintenance et une date."],
  ["Endgültiges Leeren muss bestätigt werden.", "Confirm permanent removal of all items.", "Confirmez la suppression définitive de tous les éléments."],
  ["Ereignisart wurde nicht gefunden.", "Event type not found.", "Type d’événement introuvable."],
  ["Erledigung ist nicht mehr zum Rückgängigmachen verfügbar.", "Completion no longer available to undo.", "Cette réalisation ne peut plus être annulée."],
  ["Erledigungsdatum muss heute oder in der Vergangenheit liegen.", "Completion date must be today or earlier.", "La date de réalisation doit être antérieure ou égale à aujourd’hui."],
  ["Erster Planmonat benötigt das Format JJJJ-MM.", "First planned month must use YYYY-MM.", "Indiquez le premier mois prévu au format AAAA-MM."],
  ["Es gibt eine spätere Erledigung. Bitte zuerst diese rückgängig machen.", "Undo the later completion first.", "Annulez d’abord la réalisation plus récente."],
  ["Es sind bereits 100 Ereignisarten vorhanden.", "There are already 100 event types.", "Il existe déjà 100 types d’événements."],
  ["Für Saisonarbeiten ist der zugehörige Zyklus erforderlich.", "Seasonal tasks require a matching cycle.", "Les tâches saisonnières nécessitent le cycle correspondant."],
  ["Für die Rückbuchung muss der Materialbestand zuerst wieder erfasst werden.", "Restore the material stock before reversing this entry.", "Rétablissez le stock avant d’annuler cette opération."],
  ["Für diesen Eintrag ist keine direkte Rücknahme verfügbar.", "No direct undo for this entry.", "Annulation directe impossible pour cette entrée."],
  ["Für ein PDF sind höchstens 1000 Artikel erlaubt.", "A PDF can contain at most 1000 items.", "Un PDF peut contenir 1000 articles au maximum."],
  ["Gelöschte Batterietypen können nicht zugeordnet werden.", "Cannot assign deleted battery types.", "Impossible d’associer des types de piles supprimés."],
  ["Gerät ist archiviert. Zuerst wieder aktivieren.", "Reactivate the archived device first.", "Réactivez d’abord l’appareil archivé."],
  ["Gerät ist bereits archiviert.", "Device already archived.", "Appareil déjà archivé."],
  ["Gerät ist bereits im Papierkorb.", "Device already in trash.", "Appareil déjà dans la corbeille."],
  ["Gerät ist im Papierkorb. Zuerst wiederherstellen.", "Restore the device from trash first.", "Restaurez d’abord l’appareil depuis la corbeille."],
  ["Gerät oder Aufgabe ist nicht mehr aktiv.", "Device or task no longer active.", "Appareil ou tâche inactif."],
  ["Geräte im Papierkorb können nicht dupliziert werden.", "Cannot duplicate devices in trash.", "Impossible de dupliquer des appareils dans la corbeille."],
  ["Gerätename ist erforderlich.", "Device name required.", "Nom d’appareil requis."],
  ["Gerätename und ID sind erforderlich.", "Device name and ID required.", "Nom et identifiant d’appareil requis."],
  ["Geräteänderungszeitpunkt benötigt eine Zeitzone.", "Device modification time requires a time zone.", "La date de modification nécessite un fuseau horaire."],
  ["Historieneintrag darf nicht in der Zukunft liegen.", "History entry cannot be in the future.", "La date de l’entrée ne peut pas être future."],
  ["Historieneintrag passt nicht zum Termin der Wartungsregel.", "Entry does not match the maintenance date.", "L’entrée ne correspond pas à la date d’entretien."],
  ["Historieneintrag passt nicht zur Wartungsregel.", "Entry does not match the maintenance rule.", "L’entrée ne correspond pas à la règle d’entretien."],
  ["Import-ID kollidiert mit einem bestehenden Datensatz.", "Import ID conflicts with an existing record.", "L’identifiant importé existe déjà."],
  ["Intervall muss aus positiven ganzen Tagen/Monaten bestehen.", "Interval must use positive whole days or months.", "Utilisez un nombre entier positif de jours ou de mois."],
  ["Invalid PDF language.", "Invalid PDF language.", "Langue du PDF non valide."],
  ["Kategorie löschen muss bestätigt werden.", "Confirm category deletion.", "Confirmez la suppression de la catégorie."],
  ["Kategorie wurde nicht gefunden.", "Category not found.", "Catégorie introuvable."],
  ["Kategorie wurde zwischenzeitlich geändert.", "Category has changed.", "La catégorie a changé."],
  ["Kategorienamen müssen 1 bis 80 Zeichen lang sein.", "Category names must contain 1 to 80 characters.", "Les noms de catégories doivent comporter entre 1 et 80 caractères."],
  ["Kategorienamen müssen eindeutig sein.", "Category names must be unique.", "Les noms de catégories doivent être uniques."],
  ["Keine Messwertregel.", "Not a sensor rule.", "Ce n’est pas une règle de mesure."],
  ["Kosten müssen eine nicht negative Zahl sein.", "Cost must be a non-negative number.", "Le coût doit être un nombre positif ou nul."],
  ["Löschen muss bestätigt werden.", "Confirm deletion.", "Confirmez la suppression."],
  ["Löschzeitpunkt benötigt eine Zeitzone.", "Deletion time requires a time zone.", "La date de suppression nécessite un fuseau horaire."],
  ["Materialkennung fehlt.", "Material ID missing.", "Identifiant du consommable manquant."],
  ["Messwertregeln müssen dem neuen Sensor separat zugeordnet werden.", "Assign measurement rules separately to the new sensor.", "Associez séparément les règles de mesure au nouveau capteur."],
  ["Mindestens eine Ereignisart muss verfügbar bleiben.", "Keep at least one event type available.", "Conservez au moins un type d’événement."],
  ["Mindestens eine und höchstens 100 Kategorien sind erlaubt.", "Use between 1 and 100 categories.", "Utilisez de 1 à 100 catégories."],
  ["Nachfolger existiert bereits.", "Successor already exists.", "Le successeur existe déjà."],
  ["Nachkauf-Schwelle muss eine ganze Zahl zwischen 0 und 100000 sein.", "Restock threshold must be an integer between 0 and 100000.", "Le seuil de réapprovisionnement doit être un entier entre 0 et 100000."],
  ["Nicht nachkaufen muss ein Wahrheitswert sein.", "Do not restock must be true or false.", "Ne pas racheter doit être vrai ou faux."],
  ["Nicht unterstütztes Datenformat.", "Unsupported data format.", "Format de données non pris en charge."],
  ["Notizen müssen Text mit höchstens 20000 Zeichen sein.", "Notes must be text of up to 20000 characters.", "Le texte des notes est limité à 20000 caractères."],
  ["Rotation benötigt zwei bis 24 benannte Arbeitsschritte.", "Rotation requires 2 to 24 named steps.", "La rotation nécessite de 2 à 24 étapes nommées."],
  ["Rotationsabstand muss ein bis 120 Monate betragen.", "Rotation interval must be 1 to 120 months.", "L’intervalle de rotation doit être compris entre 1 et 120 mois."],
  ["Rotationsschritt hat sich geändert. Bitte aktualisieren.", "Rotation step changed. Refresh.", "L’étape de rotation a changé. Actualisez la vue."],
  ["Saisonmonat und Tag müssen ganze Zahlen sein.", "Season month and day must be integers.", "Le mois et le jour de saison doivent être entiers."],
  ["Sensor, gültiger Schwellenwert und Zielwert erforderlich.", "Sensor, valid threshold and target required.", "Capteur, seuil valide et cible requis."],
  ["Sensor, gültiger Schwellenwert und Zielwert oberhalb der Fälligkeitsschwelle erforderlich.", "Select a sensor, a valid threshold and a target above the due threshold.", "Choisissez un capteur, un seuil valide et une cible supérieure au seuil de déclenchement."],
  ["Sensorzuordnung ist ungültig.", "Invalid sensor assignment.", "Association de capteur non valide."],
  ["Unbekannte Aktion.", "Unknown action.", "Action inconnue."],
  ["Unbekannte Geräteakte im Import.", "Unknown device record in import.", "Fiche d’appareil inconnue dans l’import."],
  ["Unbekannter Regeltyp.", "Unknown rule type.", "Type de règle inconnu."],
  ["Unbekanntes HA-Gerät.", "Unknown HA device.", "Appareil HA inconnu."],
  ["Ungültige Akku-Einstellungen für Batterien.", "Invalid rechargeable battery settings.", "Paramètres des piles rechargeables non valides."],
  ["Ungültige Artikelgruppe im PDF.", "Invalid PDF item group.", "Groupe d’articles PDF non valide."],
  ["Ungültige Aufgaben-Auswahl für heute.", "Invalid task selection for today.", "Sélection des tâches du jour non valide."],
  ["Ungültige Aufgabenverknüpfung.", "Invalid task link.", "Lien de tâche non valide."],
  ["Ungültige Auswahl für Heute erledigen.", "Invalid selection for today.", "Sélection du jour non valide."],
  ["Ungültige Batterie-Notizen.", "Invalid battery notes.", "Notes de pile non valides."],
  ["Ungültige Batterie-Shop-Links.", "Invalid battery shop links.", "Liens d’achat des piles non valides."],
  ["Ungültige Datenfeldauswahl.", "Invalid field selection.", "Sélection de champs non valide."],
  ["Ungültige Einstellungen im Import.", "Invalid imported settings.", "Paramètres importés non valides."],
  ["Ungültige Geräteakte.", "Invalid device record.", "Fiche d’appareil non valide."],
  ["Ungültige Geräteliste im PDF.", "Invalid device list in PDF.", "Liste d’appareils non valide dans le PDF."],
  ["Ungültige Gerätesuche.", "Invalid device search.", "Recherche d’appareil non valide."],
  ["Ungültige Geräteverknüpfung.", "Invalid device link.", "Lien d’appareil non valide."],
  ["Ungültige Geräteverknüpfungen.", "Invalid device links.", "Liens d’appareils non valides."],
  ["Ungültige Gerätezuordnung.", "Invalid device assignment.", "Association d’appareil non valide."],
  ["Ungültige Importsammlung.", "Invalid import collection.", "Collection importée non valide."],
  ["Ungültige Kosten.", "Invalid cost.", "Coût non valide."],
  ["Ungültige Materialzuordnung für Arbeitsschritte.", "Invalid consumables for rotation steps.", "Consommables associés aux étapes non valides."],
  ["Ungültige Meldungseinstellungen.", "Invalid notification settings.", "Paramètres de notification non valides."],
  ["Ungültige Nachkaufeinstellungen für Batterien.", "Invalid battery restock settings.", "Paramètres de réapprovisionnement des piles non valides."],
  ["Ungültige PDF-Daten.", "Invalid PDF data.", "Données PDF non valides."],
  ["Ungültige Umbenennung.", "Invalid rename.", "Changement de nom non valide."],
  ["Ungültige allgemeine Einstellungen.", "Invalid general settings.", "Paramètres généraux non valides."],
  ["Ungültiger Batterietyp.", "Invalid battery type.", "Type de pile non valide."],
  ["Ungültiger Bereich.", "Invalid area.", "Zone non valide."],
  ["Ungültiger Bestand im PDF.", "Invalid stock in PDF.", "Stock non valide dans le PDF."],
  ["Ungültiger Ereignistyp.", "Invalid event type.", "Type d’événement non valide."],
  ["Ungültiger Historieneintrag.", "Invalid history entry.", "Entrée d’historique non valide."],
  ["Ungültiger Messwert.", "Invalid reading.", "Mesure non valide."],
  ["Ungültiger Rotationsstand.", "Invalid rotation state.", "État de rotation non valide."],
  ["Ungültiger Saisontermin.", "Invalid seasonal date.", "Date saisonnière non valide."],
  ["Ungültiger Saisonzyklus.", "Invalid seasonal cycle.", "Cycle saisonnier non valide."],
  ["Ungültiger Text im Historieneintrag.", "Invalid text in history entry.", "Texte non valide dans l’historique."],
  ["Ungültiger Wochentag.", "Invalid weekday.", "Jour de la semaine non valide."],
  ["Ungültiger Zuordnungsfilter im PDF.", "Invalid assignment filter in PDF.", "Filtre d’association non valide dans le PDF."],
  ["Ungültiges Feld im Historieneintrag.", "Invalid field in history entry.", "Champ non valide dans l’historique."],
  ["Ungültiges Meldungsintervall.", "Invalid notification interval.", "Intervalle de notification non valide."],
  ["Währung benötigt einen dreistelligen Code, zum Beispiel CHF oder EUR.", "Use a three-letter currency code such as CHF or EUR.", "Utilisez un code monétaire à trois lettres comme CHF ou EUR."],
  ["Ältere Arbeiten bitte als Historie nachtragen; Rotation bleibt unverändert.", "Record earlier work in history. Rotation stays unchanged.", "Ajoutez les travaux antérieurs à l’historique. La rotation reste inchangée."],
  ["Gestern", "Yesterday", "Hier"],
  ["Materialzuordnung prüfen", "Check consumables", "Vérifier les consommables"],
  ["Batteriezuordnung nicht verfügbar", "Battery link unavailable", "Association de pile indisponible"],
  ["Verbrauchsmaterial nicht verfügbar", "Consumable unavailable", "Consommable indisponible"],
  ["Home-Assistant-Sensor fehlt", "Missing Home Assistant sensor", "Capteur Home Assistant manquant"],
  ["Batteriewechsel ohne Materialzuordnung", "No consumable for battery change", "Remplacement de pile sans consommable"],
  ["Home-Assistant-Gerät fehlt", "Missing Home Assistant device", "Appareil Home Assistant manquant"],
  ["Bild hier ablegen oder auswählen", "Drop an image here or choose a file", "Déposez une image ici ou sélectionnez un fichier"],
  ["Batteriesensor", "Battery sensor", "Capteur de pile"],
  ["Automatisch erkennen", "Detect automatically", "Détection automatique"],
  ["Kein Batteriesensor", "No battery sensor", "Aucun capteur de pile"],
  ["Sensor nicht verfügbar", "Sensor unavailable", "Capteur indisponible"],
  ["Ungültiger Batteriesensor für dieses Gerät.", "Invalid battery sensor for this device.", "Capteur de pile non valide pour cet appareil."],
  ["Batteriesensor fehlt", "Missing battery sensor", "Capteur de pile manquant"],
  ["Batterietyp ergänzen", "Add battery type", "Ajouter un type de pile"],
  ["Batterieanzahl prüfen", "Check battery count", "Vérifier le nombre de piles"],
  ["Verknüpftes Gerät fehlt", "Missing linked device", "Appareil associé manquant"],
  ["Mehrere Akten für dasselbe Home-Assistant-Gerät", "Multiple records for one Home Assistant device", "Plusieurs fiches pour le même appareil Home Assistant"],
  ["Möglicherweise doppelt erfasst", "Possible duplicate", "Doublon possible"],
  ["Diese Geräteakten verwenden dieselbe Home-Assistant-Zuordnung. Bitte prüfen, ob beide benötigt werden.", "These records refer to the same Home Assistant device. Check whether both are needed.", "Ces fiches désignent le même appareil Home Assistant. Vérifiez si les deux sont nécessaires."],
  ["Abweichendes Kaufdatum prüfen", "Review conflicting purchase date", "Vérifier la date d’achat divergente"],
  ["Alte Geräteverknüpfungen prüfen", "Review old device links", "Vérifier les anciens liens entre appareils"],
  ["Lager und Archiv gleichzeitig gesetzt – Archiv verwendet", "Both stored and archived – treated as archived", "En stock et archivé – classé dans les archives"],
  ["Batterieanzahl ohne Batterietyp", "Battery count without a battery type", "Nombre de piles sans type de pile"],
  ["Hersteller oder Typ weicht vom Gerätemodell ab", "Manufacturer or type differs from the device model", "Le fabricant ou le type diffère du modèle"],
  ["Ungültige Kosten aus der Summe ausgeschlossen", "Invalid costs excluded from total", "Frais non valides exclus du total"],
  ["Batterieanzahl erfordert einen Batterietyp.", "A battery count requires a battery type.", "Indiquez le type de pile pour préciser la quantité."],
  ["Ein Gerät kann nicht gleichzeitig im Lager und im Archiv sein.", "A device cannot be in storage and archived at the same time.", "Un appareil ne peut pas être à la fois en stock et archivé."],
  ["Name sowie Hersteller/Typ stimmen überein. Dies ist nur ein Prüfhinweis; es wird nichts zusammengeführt.", "Name and manufacturer/type match. No records will be merged.", "Le nom et les informations sur le fabricant et le type correspondent. Aucune fusion ne sera effectuée."]
]){UI_TRANSLATIONS.en[key]=en;UI_TRANSLATIONS.fr[key]=fr;}
Object.assign(UI_TRANSLATIONS.fr,{
  "Geräte verknüpfen": "Associer des appareils",
  "Gerät oder Material suchen": "Rechercher un appareil ou un article",
  "Batterieaufgabe unter dem zentralen Schwellenwert (${E(this.batteryThreshold().value)} %) automatisch anzeigen": "Afficher automatiquement une tâche sous le seuil central",
  "Verwerfe sie": "Ignorer",
  "Zuletzt geändert": "Dernière modification",
  "Alle offenen Aufgaben.": "Toutes les tâches ouvertes.",
  "Quelle (optional)": "Source (facultative)",
  "Änderungen werden beim Verlassen eines Feldes gespeichert.": "Les modifications sont enregistrées lorsque vous quittez le champ.",
  "Benachrichtigung innerhalb von Home Assistant.": "Notification dans Home Assistant.",
  "Im Papierkorb": "Dans la corbeille",
  "Verbrauchsmaterial:": "Consommables :",
  "Geräte auswählen und verknüpfen. Änderungen werden mit „Speichern“ übernommen.": "Sélectionnez et associez des appareils, puis cliquez sur Enregistrer.",
  "10 von": "10 sur",
  "Treffer. Bitte die Suche eingrenzen.": "résultats. Affinez la recherche.",
  "Die Sprache folgt Home Assistant.": "La langue suit celle de Home Assistant.",
  "Automatisch zuordnen": "Affectation automatique",
  "Aktuelle Messwerte": "Mesures actuelles",
  "Sensor suchen": "Rechercher un capteur",
  "Verbrauchsmaterial suchen": "Rechercher des consommables",
  "Filter": "Filtre",
  "Keine passenden Artikel.": "Aucun article correspondant.",
  "Material ohne Gerätezuordnung ausblenden": "Masquer les articles sans appareil",
  "Geräte und Aufgaben geprüft": "Appareils et tâches vérifiés",
  "Geräte dieser Kategorie anzeigen": "Afficher les appareils de cette catégorie",
  "Keine passende Kategorie": "Aucune catégorie correspondante",
  "Aufgaben bearbeiten": "Modifier les tâches",
  "Im Archiv": "Dans les archives",
  "Wiederholen": "Réessayer",
  "Gerät nicht verknüpft": "Appareil non associé",
  "Home Assistant Geräte": "Appareils Home Assistant",
  "Alle Wartungsdaten als JSON-Datei speichern oder aus einer solchen Datei wiederherstellen: Geräte inklusive Archiv und Papierkorb, Aufgaben, Historie, Verbrauchsmaterial und Einstellungen.": "Exporter ou restaurer toutes les données de maintenance au format JSON, y compris les appareils archivés et supprimés, les tâches, l’historique, les consommables et les paramètres.",
  "Geräte, Aufgaben, Historie und Verbrauchsmaterial zurücksetzen. Kategorien, Ereignisarten und allgemeine Einstellungen bleiben erhalten.": "Réinitialiser les appareils, tâches, historiques et consommables. Les catégories, les types d’événements et les paramètres généraux sont conservés.",
  "Daten seit der Prüfung geändert. Bitte erneut prüfen.": "Les données ont changé depuis la vérification. Veuillez les vérifier à nouveau."
});
class WartungPanel extends HTMLElement {
  translateDetail(text){
    const fr=this.language()==='fr';
    const plural=n=>Number(n)===1?'':'s';
    const devices=n=>n+' '+(fr?'appareil':'device')+plural(n);
    const batteries=n=>n+' '+(fr?'pile'+plural(n):Number(n)===1?'battery':'batteries');
    const unit=u=>u==='Stück'?(fr?'unités':'units'):u;
    let m;
    if((m=text.match(/^(\d+) Geräte und (\d+) Aufgaben geprüft · (.*)$/))){
      const counts=devices(m[1])+(fr?' et ':' and ')+this.tr(m[2]+' Aufgaben');
      return (fr?'Vérification de ':'Checked ')+counts+' · '+(m[3]==='Keine Auffälligkeiten gefunden.'?(fr?'Aucune anomalie.':'No issues found.'):this.tr(m[3]));
    }
    if((m=text.match(/^(.+ %) · (Warnschwelle|Ersatzschwelle) (.+ %)$/)))return m[1]+' · '+(m[2]==='Warnschwelle'?(fr?'seuil':'threshold'):(fr?'seuil de secours':'fallback threshold'))+' '+m[3];
    if((m=text.match(/^Warnschwelle aus (.+)\. Die Warnung gilt strikt unter diesem Wert\.$/)))return (fr?'Alerte strictement en dessous du seuil de ':'Warning only below the threshold from ')+m[1]+'.';
    if((m=text.match(/^(.+) ist nicht verfügbar oder ungültig; Ersatzschwelle 20 %\.$/)))return m[1]+(fr?' indisponible ou invalide. Seuil de secours de 20 %.':' unavailable or invalid. Using 20% instead.');
    if((m=text.match(/^Aufgabe «(.+?)»(?:, Arbeitsschritt «(.+?)»)?: (.+)$/))){
      const label=(fr?'Tâche ':'Task ')+m[1]+(m[2]?(fr?', étape ':', step ')+m[2]:'')+': ';
      if(m[3].startsWith('Typ, Kennung'))return label+(fr?'Type, identifiant ou quantité non valide.':'Invalid type, ID or quantity.');
      if(m[3].startsWith('Das zugeordnete Verbrauchsmaterial'))return label+(fr?'Consommable associé introuvable.':'Linked consumable missing.');
      if(m[3].startsWith('Der Batterietyp «'))return label+(fr?'Type de pile manquant ':'Missing battery type ')+m[3].split('«')[1].split('»')[0];
    }
    if((m=text.match(/^(Der Sensor der Aufgabe|Für|Die Home-Assistant-Zuordnung von|Der zugeordnete Batteriesensor|Bei) «(.+)» (.+)$/))){
      if(m[3]==='ist nicht mehr registriert.')return m[2]+(fr?' — association introuvable dans Home Assistant.':' — linked entry no longer registered in Home Assistant.');
      if(m[3].startsWith('ist kein Verbrauchsmaterial verknüpft'))return m[2]+(fr?' — aucun consommable associé, donc aucune déduction du stock.':' — no consumable linked, so no stock can be deducted.');
      if(m[3].startsWith('ist der benötigte Batterietyp'))return m[2]+(fr?' — type de pile manquant.':' — battery type missing.');
      if(m[3].startsWith('fehlt eine ganze Batterieanzahl'))return m[2]+(fr?' — indiquez un nombre entier de piles entre 1 et 1000.':' — enter a whole battery count from 1 to 1000.');
      if(m[3].startsWith('verweist eine Verknüpfung'))return m[2]+(fr?' — appareil associé introuvable.':' — linked device no longer exists.');
    }

    if((m=text.match(/^(\d+) Geräte? benötig(?:t|en) (mindestens )?(\d+) Batterien?(?: · Anzahl bei (\d+) Gerät(?:en)? nicht erfasst)?$/))){
      const [,n,min,total,missing]=m;
      return devices(n)+(fr?(n==='1'?' nécessite ':' nécessitent '):(n==='1'?' needs ':' need '))+
        (min?(fr?'au moins ':'at least '):'')+batteries(total)+(missing?(fr?' · quantité inconnue pour ':' · quantity unknown for ')+devices(missing):'');
    }
    if((m=text.match(/^(\d+) Geräte? · Batterieanzahl nicht erfasst$/)))return devices(m[1])+(fr?' · nombre de piles inconnu':' · battery count unknown');
    if((m=text.match(/^(.+) · (\d+) Batterien?$/)))return m[1]+' · '+batteries(m[2]);
    if((m=text.match(/^(.+) · Anzahl nicht erfasst$/)))return m[1]+(fr?' · quantité inconnue':' · quantity unknown');
    if((m=text.match(/^(.+) Batterie( bearbeiten)?$/)))return (m[2]?(fr?'Modifier la pile ':'Edit '):fr?'Pile ':'')+m[1]+(fr?'':' battery');
    if((m=text.match(/^(\| )?Batterie: (.+)$/)))return (m[1]||'')+(fr?'Pile : ':'Battery: ')+({'kein Sensor':fr?'aucun capteur':'no sensor','unbekannt':fr?'inconnu':'unknown'}[m[2]]||m[2]);
    if((m=text.match(/^(.+) · Nachkaufen ab (.+)$/)))return unit(m[1])+(fr?' · Racheter à partir de ':' · Restock at ')+m[2];
    if((m=text.match(/^(.+): Bestand (.+?) (.+) ändern$/)))return (fr?'Modifier le stock de ':'Change stock for ')+m[1]+' ('+m[2]+' '+unit(m[3])+')';
    if((m=text.match(/^Shop für (.+) öffnen \(neuer Tab\)$/)))return fr?'Ouvrir la boutique pour '+m[1]+' (nouvel onglet)':'Open shop for '+m[1]+' (new tab)';
    if((m=text.match(/^(Weitere Aktionen für |Aktionen für |Heute-Aufgaben auswählen: |Zugeordnet: )(.+)$/)))return this.tr(m[1].trim())+' '+(m[2].endsWith(" nachkaufen")?this.tr(m[2]):m[2]);
    if((m=text.match(/^Historieneintrag vom (.+) (bearbeiten|entfernen)$/)))return this.tr(m[2]==='bearbeiten'?'Bearbeiten':'Entfernen')+(fr?' : entrée du ':' history entry for ')+m[1];
    if((m=text.match(/^\((\d+) (Geräte?|Eintrag|Einträge)\)$/)))return '('+(m[2].startsWith('G')?devices(m[1]):m[1]+' '+(fr?'entrée'+plural(m[1]):m[1]==='1'?'entry':'entries'))+')';
    if((m=text.match(/^(.+): Reihenfolge mit Pfeiltasten ändern oder ziehen$/)))return this.tr(m[1])+(fr?' : déplacer avec les flèches ou faire glisser':': use arrow keys or drag to reorder');
    if((m=text.match(/^Geräte der Kategorie (.+) anzeigen$/)))return (fr?'Afficher les appareils de la catégorie ':'Show devices in ')+this.tr(m[1]);
    if((m=text.match(/^Batterieaufgabe unter dem zentralen Schwellenwert \((.+)\) automatisch anzeigen$/)))return (fr?'Afficher automatiquement la tâche de pile sous le seuil global':'Automatically show a battery task below the global threshold')+' ('+m[1]+')';
    if((m=text.match(/^Verknüpfung mit (.+) entfernen$/)))return (fr?'Dissocier ':'Unlink ')+m[1];
    if((m=text.match(/^(.+) im Kalender wählen$/)))return fr?'Choisir dans le calendrier : '+this.tr(m[1]):'Select in calendar: '+this.tr(m[1]);
    if((m=text.match(/^Schwellenwert auf (.+) % gespeichert\.$/)))return fr?'Seuil enregistré à '+m[1]+' %.':'Threshold saved at '+m[1]+'%.';
    if((m=text.match(/^Bitte einen Wert zwischen (.+) und (.+) in Schritten von (.+) eingeben\.$/)))return fr?'Saisissez une valeur de '+m[1]+' à '+m[2]+' par pas de '+m[3]+'.':'Enter a value from '+m[1]+' to '+m[2]+' in steps of '+m[3]+'.';
    if((m=text.match(/^(.+) \(Bestand: (.+)\)$/)))return m[1]+(fr?' (stock : ':' (stock: ')+m[2]+')';
    if((m=text.match(/^Batterien (.+?)( nachkaufen)?( · Stück)?$/)))return (m[2]?(fr?'Racheter des piles ':'Buy '):fr?'Piles ':'')+m[1]+(fr?'':' batteries')+(m[3]?' · '+unit('Stück'):'');
    if((m=text.match(/^Batterie · (.+)$/)))return this.tr('Batterie')+' · '+m[1];
    if((m=text.match(/^(Vorrat: )?([0-9.,?-]+) Stück$/)))return (m[1]?(fr?'Stock : ':'Stock: '):'')+m[2]+' '+(fr?'unité':'unit')+plural(m[2]);
    if((m=text.match(/^Die automatische Batterieaufgabe für (.+) deaktivieren\?$/)))return fr?'Désactiver la tâche de pile automatique pour '+m[1]+' ?':'Disable the automatic battery task for '+m[1]+'?';
    if((m=text.match(/^Die Aufgabe «(.+)» für (.+) entfernen\?$/)))return fr?'Supprimer la tâche « '+m[1]+' » pour '+m[2]+' ?':'Remove “'+m[1]+'” for '+m[2]+'?';
    if((m=text.match(/^Den Eintrag «(.+)» vom (.+) entfernen\?$/)))return fr?'Supprimer « '+m[1]+' » du '+m[2]+' ?':'Remove “'+m[1]+'” dated '+m[2]+'?';
    if((m=text.match(/^(Die Kategorie )?«(.+)»( aus dem Verbrauchsmaterial| aus der Auswahl)? entfernen\?$/)))return (fr?'Supprimer ':'Remove ')+(m[1]?(fr?'la catégorie ':'category '):'')+'«'+this.tr(m[2])+'»'+(m[3]?(m[3].includes('Auswahl')?(fr?' de la liste':' from the list'):(fr?' des consommables':' from consumables')):'')+(fr?' ?':'?');
    if((m=text.match(/^(\d+) (?:Gerät ist|Geräte sind) zugeordnet\. Diese Geräte bleiben erhalten und stehen danach unter „Ohne Kategorie“\.$/)))return devices(m[1])+(fr?' → Sans catégorie. Aucun appareil ne sera supprimé.':' → Uncategorized. No devices will be deleted.');
    if((m=text.match(/^(\d+) bestehende Einträge behalten diese Ereignisart\.$/)))return (fr?'Ce type sera conservé dans les entrées existantes : ':'Existing entries keeping this event type: ')+m[1];
    if((m=text.match(/^Erfasst am (.+)$/)))return (fr?'Enregistré le ':'Recorded on ')+m[1];
    if((m=text.match(/^Ausgewählt: (.+)$/)))return (fr?'Sélection : ':'Selected: ')+m[1];
    if((m=text.match(/^(.+) nachkaufen$/)))return (fr?'Racheter ':'Buy ')+m[1];
    if((m=text.match(/^(\d+) verknüpfte Aufgabe/)))return m[1]+(fr?' tâches seront dissociées mais conservées.':' linked tasks will be unlinked but kept.');
    if((m=text.match(/^Der Batterieschwellenwert-Helfer konnte nicht angelegt werden: (.+)$/)))return (fr?'Création de l’assistant impossible : ':'Could not create threshold helper: ')+this.tr(m[1]);
    if((m=text.match(/^Beobachteter Abstand: (.+) Tage\. Orientierung: (.+)\. Maßgeblich bleibt die Geräteanzeige\.$/)))return fr?'Intervalle observé : '+m[1]+' jours. Estimation : '+m[2]+'. Suivez les indications de l’appareil.':'Observed interval: '+m[1]+' days. Estimate: '+m[2]+'. Follow the device prompt.';
    if((m=text.match(/^Intervall noch nicht ableitbar: (\d+) dokumentierte Erledigungen\.$/)))return (fr?'Intervalle inconnu. Réalisations : ':'Interval unknown. Recorded completions: ')+m[1];
    if((m=text.match(/^Die Aufgabe bleibt sichtbar, bis Home Assistant mindestens (.+?) % meldet\. (.+) Ein erfasster Wechsel .+$/))){
      const source=m[2].startsWith('Schwellenwert aus ')?m[2].slice(17):(fr?'Assistant indisponible, seuil par défaut de 20 %.':'Helper unavailable, using 20%.');
      return fr?'Tâche visible jusqu’à ce que Home Assistant indique au moins '+m[1]+' %. '+source+' Le remplacement déduit les piles du stock.':'Visible until Home Assistant reports at least '+m[1]+'%. '+source+' Recording a replacement deducts the batteries from stock.';
    }
    if((m=text.match(/^(\d+) von (\d+) (Artikeln|Geräten)\. Suche eingrenzen\.$/)))return m[1]+(fr?' sur ':' of ')+m[2]+(fr?'. Affinez la recherche.':'. Narrow your search.');
    return text;
  }

  constructor(){super();this.attachShadow({mode:'open'});this.shadowRoot.addEventListener('change',event=>{if(event.target?.name==='rechargeable'&&event.target.checked){const noRestock=this.shadowRoot.querySelector('[name=no_restock]');if(noRestock)noRestock.checked=true;}});this.tab='tasks';this.query='';this.logQuery='';this.logYearFilter='';this.taskQuery='';this.inventoryQuery='';this.inventoryLayout='cards';this.inventoryAssignment='all';this.taskPeriod='now';this.area='';this.categoryFilter='';this.selected=null;this.pending=false;this.deviceMode='active';this.deviceChangePeriod='all';}
  get narrow(){return this._narrow;}
  set narrow(value){
    this._narrow=value;
    this.syncSidebarToggle();
  }
  needsSidebarToggle(){
    return this._hass?.dockedSidebar==='always_hidden'||(this.narrow??globalThis.matchMedia?.('(max-width: 870px)').matches??false);
  }
  syncSidebarToggle(){
    const button=this.shadowRoot?.querySelector?.('.sidebar-toggle');
    if(button)button.hidden=!this.needsSidebarToggle();
  }
  set hass(value){const previous=this.uiLanguage,previousUser=this.activeTabUserId;this._hass=value;this.syncSidebarToggle();const userId=value?.user?.id||'';if(userId&&userId!==previousUser){this.activeTabUserId=userId;this.metricOrder=null;this.chartOrder=null;this.stockColumnOrder=null;this.columnOrder=null;this.assetSort=null;this.groupBy='category';try{const saved=localStorage.getItem('ha_wartung.active_tab:'+userId);if(['tasks','devices','types','batteries','analysis','log','settings'].includes(saved))this.tab=saved;}catch{}}if(this.isConnected&&!this.data&&!this.loading)this.boot();else if(this.data){if(previous&&previous!==this.language()){this.uiLanguage=this.language();this.draw();return;}this.uiLanguage=this.language();this.syncBatteryThresholdControl();this.updateBatteryBadges();this.updateBatteryWarnings();this.updateDeviceStatuses();this.updateBatteryTaskStructure();this.updateRuleSensorValue();}}
  persistActiveTab(){try{if(this.activeTabUserId)localStorage.setItem('ha_wartung.active_tab:'+this.activeTabUserId,this.tab);}catch{}}
  connectedCallback(){if(this._hass&&!this.data)this.boot();this.timer=setInterval(()=>this.refresh(),60000);}
  disconnectedCallback(){clearInterval(this.timer);clearTimeout(this.backgroundTimer);clearTimeout(this.undoTimer);this.undoEntry=null;}
  async api(action,payload={}){
    try{return await this._hass.callWS({type:'ha_wartung/request',action,payload});}
    catch(error){
      const message=errorMessage(error),localized=this.tr(message);
      if(localized!==message)throw Object.assign(new Error(localized),{code:error?.code,originalMessage:message});
      throw error;
    }
  }
  language(){const saved=this.data?.settings?.language;if(['de','en','fr'].includes(saved))return saved;const raw=this._hass?.language||this._hass?.locale?.language||globalThis.navigator?.language||globalThis.document?.documentElement?.lang||'de';const normalized=String(raw).toLowerCase().split(/[-_]/)[0];return ['de','en','fr'].includes(normalized)?normalized:'de';}
  localeTag(){return ({de:'de-CH',en:'en-GB',fr:'fr-CH'})[this.language()];}
  tr(value){let text=String(value),key=text.replace(/\u00ad/g,'').trim(),dictionary=UI_TRANSLATIONS[this.language()],translated=dictionary&&Object.hasOwn(dictionary,key)?dictionary[key]:undefined;if(translated)return translated;if(this.language()==='de')return text;if(this.language()!=='de'){const cost=text.match(/^Kosten in (.+) \(optional\)$/);if(cost)return this.language()==='en'?`Cost in ${cost[1]} (optional)`:`Coût en ${cost[1]} (facultatif)`;const requested=text.match(/^Gewünschte Menge in (.+)$/);if(requested){if(requested[1]==='Stück')requested[1]=this.tr('Stück');return this.language()==='en'?`Requested quantity in ${requested[1]}`:`Quantité souhaitée en ${requested[1]}`;}const threshold=text.match(/^Batterieaufgaben erscheinen unter (.+) Prozent\. Wird mit Home Assistant synchronisiert\.$/);if(threshold)return this.language()==='en'?`Battery tasks appear below ${threshold[1]} percent. Synced with Home Assistant.`:`Les tâches de pile apparaissent sous ${threshold[1]} %. Synchronisé avec Home Assistant.`;if(text.startsWith('Zeitzone: ')&&text.endsWith('. Die Meldung erscheint als Benachrichtigung innerhalb von Home Assistant.')){const zone=text.slice('Zeitzone: '.length,-'. Die Meldung erscheint als Benachrichtigung innerhalb von Home Assistant.'.length);return this.language()==='en'?`Time zone: ${zone}. The notification appears in Home Assistant.`:`Fuseau horaire : ${zone}. La notification apparaît dans Home Assistant.`;}}const count=text.match(/^(\d+) (Aufgabe|Aufgaben|Gerät|Geräte|Artikel|Treffer|Hinweise)$/);if(count){const n=Number(count[1]),word=count[2];if(this.language()==='en')return `${n} ${word.startsWith('Aufgabe')?'task'+(n===1?'':'s'):word.startsWith('Gerät')?'device'+(n===1?'':'s'):word==='Artikel'?(n===1?'item':'items'):word==='Treffer'?(n===1?'match':'matches'):(n===1?'notice':'notices')}`;return `${n} ${word.startsWith('Aufgabe')?'tâche'+(n===1?'':'s'):word.startsWith('Gerät')?'appareil'+(n===1?'':'s'):(word==='Artikel'?'article':word==='Treffer'?'résultat':'notification')+(n===1?'':'s')}`;}const articles=text.match(/^(\d+) von (\d+) Artikeln$/);if(articles)return this.language()==='en'?`${articles[1]} of ${articles[2]} items`:`${articles[1]} sur ${articles[2]} articles`;const needed=text.match(/^Benötigt für (\d+) Geräte?$/);if(needed)return this.language()==='en'?`Needed by ${needed[1]} device${needed[1]==='1'?'':'s'}`:`Nécessaire pour ${needed[1]} appareil${needed[1]==='1'?'':'s'}`;const battery=text.match(/^Batterie: (\d+(?:\.\d+)?) %$/);if(battery)return `${this.language()==='en'?'Battery':'Pile'}: ${battery[1]}%`;return this.translateDetail(text);}
  translateTree(root){if(!root||this.language()==='de')return;const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT);let node;while(node=walker.nextNode()){const source=node.nodeValue.trim();if(!source||node.parentElement?.closest?.('style,script,textarea,code,[translate=no]'))continue;const translated=this.tr(source);if(translated!==source)node.nodeValue=node.nodeValue.replace(source,()=>translated);}for(const element of [root,...root.querySelectorAll('*')])for(const name of ['aria-label','title','placeholder'])if(element.hasAttribute?.(name)){const source=element.getAttribute(name),translated=this.tr(source);if(source!==translated)element.setAttribute(name,translated);}}
  async boot(){this.loading=true;try{[this.data,this.reg]=await Promise.all([this.api('get'),this.api('registry')]);this.draw();this.maybeStartWalkthrough();}catch(e){this.shadowRoot.innerHTML='<p role="alert">'+E(errorMessage(e))+'</p>';}finally{this.loading=false;}}
  backgroundBusy(){
    const root=this.shadowRoot,active=root.activeElement;
    return !!(this.dialogOpen||this.pending||this.inlineSettingsSaving||this.tab==='settings'&&Object.keys(this.inlineSettingsDrafts||{}).length||this.thresholdSaving||root.querySelector('.task-menu[open], .dragging')||active&&(active.matches?.('input,select,textarea,[contenteditable="true"]')));
  }
  scheduleBackgroundFlush(){if(this.backgroundDeferred){clearTimeout(this.backgroundTimer);this.backgroundTimer=setTimeout(()=>this.flushBackgroundUpdates(),0);}}
  flushBackgroundUpdates(){if(this.backgroundDeferred&&!this.backgroundBusy())return this.refresh();}
  updateBatteryTaskStructure(){
    const key=JSON.stringify(this.batteryTasks().map(v=>v.device_id));
    if(key===this.batteryTaskKey)return;
    if(this.backgroundBusy()){this.backgroundDeferred=true;return;}
    if(this.tab==='tasks'||this.tab==='devices'&&this.selected)this.body();
    this.batteryTaskKey=key;
  }
  async refresh(){
    if(this.refreshing)return;
    if(this.backgroundBusy()){this.backgroundDeferred=true;return;}
    this.refreshing=true;
    try{
      const next=await this.api('get');
      if(this.backgroundBusy()){this.backgroundDeferred=true;return;}
      if(next.revision<this.data.revision)return;
      this.backgroundDeferred=false;
      if(JSON.stringify(next)!==JSON.stringify(this.data)){this.data=next;this.syncFilterOptions();this.body();}
      this.updateBatteryBadges();this.updateBatteryWarnings();this.updateDeviceStatuses();this.updateBatteryTaskStructure();
    }catch(e){this.notice(errorMessage(e),true);}finally{this.refreshing=false;}
  }
  areaOptions(){
    const areas=[...new Set(Object.values(this.data.devices).map(d=>d.area).filter(a=>a?.trim()))].sort();
    return [['__unassigned__','ohne Bereich'],...areas.map(a=>[a,a])];
  }
  manufacturerOf(item){
    return this.data.device_types?.[item.device_type_id]?.manufacturer?.trim()||item.manufacturer?.trim()||'';
  }
  manufacturerOptions(){
    const types=this.tab==='types',key=types?'typeManufacturer':'deviceManufacturer';
    const items=types?Object.values(this.data.device_types||{}):[...Object.values(this.data.devices),...(this.data.trash||[])];
    const names=new Map();
    for(const item of items){
      const name=this.manufacturerOf(item);
      if(name)names.set(name.toLowerCase(),name);
    }
    const options=[...names].sort((a,b)=>a[1].localeCompare(b[1],this.localeTag(),{numeric:true}));
    options.unshift(['__unassigned__',this.filterLabel('Ohne Hersteller')]);
    options.unshift(['',this.tr('Alle Hersteller')]);
    if(!options.some(([value])=>value===this[key]))this[key]='';
    return options.map(([value,label])=>`<option translate="no" value="${E(value)}"${value===this[key]?' selected':''}>${E(label)}</option>`).join('');
  }
  manufacturerFilter(){
    return `<select id="manufacturerfilter" aria-label="${E(this.tr('Hersteller'))}">${this.manufacturerOptions()}</select>`;
  }
  matchesManufacturer(item,filter){
    return !filter||(this.manufacturerOf(item).toLowerCase()||'__unassigned__')===filter;
  }
  typeMissingFilter(){
    const options=[['','Alle'],['device','ohne Gerät'],['image','ohne Bild'],['link','ohne Link']];
    return `<select id="typemissing" aria-label="${E(this.tr('Gerätemodelle filtern'))}">${options.map(([value,label])=>
      `<option value="${value}"${value===(this.typeMissing||'')?' selected':''}>${E(this.tr(label))}</option>`).join('')}</select>`;
  }
  filterLabel(label){
    return this.language()==='de'?label.replace(/^Ohne /,'ohne '):this.tr(label);
  }
  filterCategories(items){
    const used=new Set(items.filter(item=>!item.deleted_at).map(item=>this.category(item)));
    return ['Ohne Kategorie',...this.categories().filter(c=>c!=='Ohne Kategorie'&&used.has(c))];
  }
  typeFilterOptions(){
    const categories=this.filterCategories(Object.values(this.data.device_types||{}));
    if(!categories.includes(this.typeCategory))this.typeCategory='';
    return [['','Alle Kategorien'],...categories.map(c=>[c,c])]
      .map(([value,label])=>`<option value="${E(value)}" ${value===this.typeCategory?'selected':''}>${E(this.filterLabel(label))}</option>`).join('');
  }
  syncFilterOptions(){
    const maker=this.shadowRoot.querySelector('#manufacturerfilter');
    if(maker)maker.innerHTML=this.manufacturerOptions();
    if(this.tab==='types'){
      const select=this.shadowRoot.querySelector('#typecategory');
      if(select)select.innerHTML=this.typeFilterOptions();
      return;
    }
    const devices=Object.values(this.data.devices),resolved=this.resolveCategory(this.categoryFilter);
    const categories=this.filterCategories(devices);
    this.categoryFilter=categories.includes(resolved)?resolved:'';
    const areas=this.areaOptions();if(!areas.some(([value])=>value===this.area))this.area='';
    for(const [id,values,label,value] of [['categoryfilter',categories.map(c=>[c,this.filterLabel(c)]),'Alle Kategorien',this.categoryFilter],['area',areas,'Alle Bereiche',this.area]]){
      const select=this.shadowRoot.querySelector('#'+id);if(!select)continue;
      const html=[['',label],...values].map(([v,text])=>`<option value="${E(v)}" ${v===value?'selected':''}>${E(text)}</option>`).join('');
      if(select.innerHTML!==html)select.innerHTML=html;select.value=value;this.translateTree(select);
    }
    this.syncLogYearFilter();
  }
  logMonth(entry){
    const key=historySortKey(entry);
    if(key<0)return this.tr('Datum unbekannt');
    const year=Math.floor(key/10000),month=Math.floor(key/100)%100;
    if(!month||month>12||!/^\d{4}-\d{2}|^\d{1,2}\.\d{1,2}\./.test(entry.event_date||entry.event_period||''))return String(year);
    return new Date(year,month-1,1).toLocaleDateString(this.localeTag(),{month:'long',year:'numeric'});
  }
  eventSymbol(entry){
    const icons={purchase:['shopping','violet'],repair:['repair','today'],maintenance:['tasks','planned'],installation:['devices','accent']};
    const [icon,tone]=entry.battery_stock_movement?['cell','done']:Object.hasOwn(icons,entry.kind)?icons[entry.kind]:['log','accent'];
    return `<span class="event-symbol" data-tone="${tone}">${this.panelIcon(icon)}</span>`;
  }
  logEntries(){return Object.values(this.data.logs||{}).filter(log=>!log.deleted_at&&this.data.devices[log.device_id]&&log.kind!=='note'&&(this.includePurchases||log.kind!=='purchase'));}
  logEventYear(log){const key=historySortKey(log);return key<0?'unknown':String(Math.floor(key/10000));}
  logYearOptions(){
    const years=[...new Set(this.logEntries().map(log=>this.logEventYear(log)))];
    return [['','Alle Jahre'],...years.filter(year=>year!=='unknown').sort((a,b)=>Number(b)-Number(a)).map(year=>[year,year]),...(years.includes('unknown')?[['unknown','Unbekannt']]:[])];
  }
  syncLogYearFilter(){
    const options=this.logYearOptions();if(!options.some(([year])=>year===this.logYearFilter))this.logYearFilter='';
    const select=this.shadowRoot.querySelector('#logyear');if(!select)return;
    const html=options.map(([year,label])=>`<option value="${E(year)}" ${year===this.logYearFilter?'selected':''}>${E(label)}</option>`).join('');
    if(select.innerHTML!==html)select.innerHTML=html;select.value=this.logYearFilter;this.translateTree(select);
  }
  captureBodyState(){
    const main=this.shadowRoot.querySelector('.main'),el=this.shadowRoot.querySelector('#body');
    const active=this.shadowRoot.activeElement,focus=el?.contains?.(active)&&active?.dataset?.action?{action:active.dataset.action,id:active.dataset.id||''}:null;
    return {top:main?.scrollTop||0,left:main?.scrollLeft||0,focus,open:[...(el?.querySelectorAll('details[open]')||[])].map(detail=>this.disclosureKey(detail)).filter(Boolean)};
  }
  disclosureKey(detail){return detail.getAttribute('data-preserve-key')||(detail.classList.contains('settings-categories')?'categories':detail.classList.contains('settings-event-types')?'event-types':detail.classList.contains('settings-data-check')?'data-check':null);}
  restoreBodyState(state){
    for(const detail of this.shadowRoot.querySelector('#body')?.querySelectorAll('details')||[]){const key=this.disclosureKey(detail);if(key)detail.open=state.open.includes(key);}
    if(state.focus)[...(this.shadowRoot.querySelector('#body')?.querySelectorAll('button[data-action]')||[])].find(button=>button.dataset.action===state.focus.action&&(button.dataset.id||'')===state.focus.id)?.focus({preventScroll:true});
    const main=this.shadowRoot.querySelector('.main');if(main){main.scrollTop=state.top;main.scrollLeft=state.left;}
  }
  notice(message,error=false){const el=this.shadowRoot.querySelector('#notice');if(el){el.textContent=this.tr(message);el.className=error?'error':'success';}}
  async change(action,payload={}){if(this.pending)return;this.pending=true;try{const r=await this.api(action,{revision:this.data.revision,...payload});this.close();if(['complete','battery_replacement'].includes(action))this.offerCompletionUndo(r.id);this.data=await this.api('get');this.draw();this.notice('Gespeichert.');return r;}catch(e){let message=errorMessage(e);if(/Zwischenzeitlich geändert|Daten wurden geändert/.test(e?.originalMessage||message)){try{this.data=await this.api('get');message=this.tr('Die Daten wurden zwischenzeitlich geändert. Deine Eingaben bleiben erhalten. Bitte prüfe sie und klicke erneut auf Speichern.');}catch{}}this.notice(message,true);const d=this.shadowRoot.querySelector('dialog .errors');if(d)d.textContent=this.tr(message);throw new Error(message);}finally{this.pending=false;}}
  offerCompletionUndo(id){
    clearTimeout(this.undoTimer);this.undoEntry={id,expires:Date.now()+30000};this.renderCompletionUndo();
    this.undoTimer=setTimeout(()=>this.clearCompletionUndo(id),30000);
  }
  clearCompletionUndo(id){if(this.undoEntry?.id!==id)return;clearTimeout(this.undoTimer);this.undoEntry=null;this.renderCompletionUndo();}
  renderCompletionUndo(){
    const el=this.shadowRoot.querySelector('#completion-undo');if(!el)return;
    const entry=this.undoEntry;if(entry&&entry.expires<=Date.now()){this.undoEntry=null;clearTimeout(this.undoTimer);}
    el.hidden=!this.undoEntry;el.innerHTML=this.undoEntry?`<span>Erledigung gespeichert.</span>${this.button('undocomplete','Rückgängig',this.undoEntry.id)}${this.button('dismissundo','×',this.undoEntry.id,'aria-label="Meldung schliessen"')}`:'';this.translateTree(el);
  }
  button(action,label,id='',extra=''){return `<button data-action="${action}" data-id="${E(id)}" ${extra}>${E(this.tr(label))}</button>`;}
  inventoryNotes(notes){return typeof notes==='string'&&notes.trim()?'<p class="inventory-notes small" style="white-space:pre-wrap;overflow-wrap:anywhere">'+E(notes)+'</p>':'';}
  safeShopUrl(raw){
    if(typeof raw!=='string')return '';
    const value=raw.trim();
    if(!value||value.length>2048||/[\\\s\u0000-\u001f\u007f]/u.test(value)||!/^https?:\/\//i.test(value))return '';
    try{
      const url=new URL(value),host=url.hostname,authority=value.match(/^https?:\/\/([^/?#]*)/i)?.[1]||'';
      if(!['http:','https:'].includes(url.protocol)||url.username||url.password||authority.includes('@')||!host||url.port&&Number(url.port)<1)return '';
      if(!host.startsWith('[')&&(host.length>254||!host.replace(/\.$/,'').split('.').every(label=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(label))))return '';
      return value;
    }catch{return '';}
  }
  shopLink(raw,name){
    const url=this.safeShopUrl(raw);return url?'<a class="shop-link" href="'+E(url)+'" target="_blank" rel="noopener noreferrer" aria-label="'+E('Shop für '+name+' öffnen (neuer Tab)')+'">Shop <span aria-hidden="true">↗</span></a>':'';
  }
  shopField(value=''){return this.field('shop_url','Shop-Link (optional)',value,'url').replace('type="url"','type="url" maxlength="2048" autocomplete="url"');}
  shopFormValue(form){
    if(!form.has('shop_url'))return {};
    const value=String(form.get('shop_url')??'').trim();
    if(value&&!this.safeShopUrl(value))throw Error('Bitte einen gültigen Shop-Link mit http:// oder https:// ohne Zugangsdaten eingeben.');
    return {shop_url:value};
  }
  shoppingShopUrl(item){return item.battery_type?this.data.settings?.battery_shop_urls?.[item.battery_type]:this.data.settings?.consumables?.[item.consumable_id]?.shop_url;}
  inventoryItems(){
    const settings=this.data.settings||{},devices=ids=>[...new Set(ids)].map(id=>this.data.devices[id]).filter(device=>device&&!device.deleted_at);
    return [
      ...this.batteryInventory().map(row=>({kind:'battery',id:row.type,name:row.type+' Batterie',quantity:row.quantity,unit:'Stück',threshold:settings.battery_inventory_thresholds?.[row.type]??1,notes:settings.battery_notes?.[row.type],shop_url:settings.battery_shop_urls?.[row.type],devices:row.devices})),
      ...Object.values(settings.consumables||{}).map(material=>({...material,kind:'material',devices:devices(material.device_ids||[])}))
    ];
  }
  inventoryMatches(item){return (this.inventoryAssignment==='with'?item.devices.length>0:this.inventoryAssignment==='without'?item.devices.length===0:true)&&this.searchWordsMatch(this.inventoryQuery||'',[item.name,item.id,item.unit,item.notes,this.safeShopUrl(item.shop_url),...item.devices.flatMap(device=>[device.name,device.area,device.manufacturer,device.model])]);}
  inventoryUsage(item){
    if(item.kind!=='battery')return this.usageDeviceLinks(item.devices.map(device=>device.id),{inventory:true,key:item.id});
    return '<details class="small inventory-usage" data-preserve-key="battery-usage:'+E(item.id)+'"><summary><span class="inventory-usage-desktop">Geräte anzeigen</span><span class="inventory-usage-mobile">'+E(this.inventoryBatteryUsageText(item.devices,item.id))+'</span></summary><div class="usage-device-tags">'+(item.devices.map(device=>this.button('record',this.batteryUsageDeviceLabel(device,item.id),device.id)).join('')||'Kein aktives Gerät zugeordnet')+'</div></details>';
  }
  stockState(item){
    if(item.quantity==null||item.threshold==null||
       (item.kind==='battery'&&this.data.settings?.battery_no_restock?.includes(item.id)))return '';
    const [tone,label]=item.quantity<=0?['late','Aufgebraucht']:item.quantity<=item.threshold?['today','Knapp']:['done','Ausreichend'];
    return {tone,label};
  }
  stockBadge(item){
    const status=this.stockState(item);if(!status)return '';
    const {tone,label}=status;
    return '<span class="stock-badge" data-tone="'+tone+'">'+E(this.tr(label))+'</span>';
  }
  stockSymbol(item){
    const rechargeable=this.data.settings?.battery_rechargeable_types?.includes(item.id);
    const icon=item.kind!=='battery'?'batteries':rechargeable?'recharge':/^(CR|BR|LR|SR|AG)\s*\d/i.test(item.id)?'coin':'cell';
    return `<span class="stock-symbol" aria-hidden="true">${this.panelIcon(icon)}</span>`;
  }
  inventoryCard(item){
    const battery=item.kind==='battery',meta=battery?E(this.inventoryBatteryUsageText(item.devices,item.id)):E(item.unit)+' · Nachkaufen ab '+E(item.threshold);
    return `<div class="row inventory-item">
      <div class="info"><strong>${this.stockSymbol(item)}${E(item.name)}${this.stockBadge(item)}</strong>
        <div class="meta${battery?' inventory-device-count':''}">${meta}</div>
      </div>
      ${this.inventoryControls(item.kind,item.id,item.quantity,battery?item.id:item.name,item.unit,{shopUrl:item.shop_url})}
      ${this.inventoryUsage(item)}
      ${this.inventoryNotes(item.notes)}
    </div>`;
  }
  inventoryListRow(item,order=this.stockOrder()){
    const devices=item.devices.map(device=>device.name).join(', ')||'—';
    const cells=['<td><div class="inventory-list-stock"><strong'+(item.quantity<0?' class="inventory-stock-low"':'')+'>'+E(item.quantity??'?')+'</strong>'+(item.kind==='battery'?'':'<span class="small sub">'+E(item.unit)+'</span>')+'</div></td>','<td>'+this.button(item.kind==='battery'?'editbatterytype':'material',item.name,item.id,'type="button" class="inventory-list-name" aria-label="'+E(this.language()==='de'?item.name+' bearbeiten':this.tr('Bearbeiten')+' '+this.tr(item.name))+'" aria-haspopup="dialog"')+'</td>','<td class="inventory-list-devices sub">'+E(devices)+'</td>'];
    return '<tr class="inventory-list-row">'+order.map(i=>cells[i]).join('')+'</tr>';
  }
  inventoryGroups(rows){return [['battery','Batterien'],['material','Weitere Verbrauchsmaterialien']].map(([kind,label])=>({label,items:rows.filter(item=>item.kind===kind).sort((a,b)=>a.name.localeCompare(b.name,'de',{sensitivity:'base',numeric:true}))})).filter(group=>group.items.length);}
  inventoryPdfButton(){
    return '<div class="inventory-export">'+this.button('inventorypdf','diese Ansicht als PDF ausgeben','','type="button"'+(this.inventoryPdfPending?' disabled aria-busy="true"':''))+'</div>';
  }
  devicePdfFilters(){
    const lang=this.language();
    const parts=[];
    const selected=id=>this.shadowRoot.querySelector('#'+id)?.selectedOptions[0];
    const mode=this.shadowRoot.querySelector('[data-action="devicemode"][aria-pressed="true"]');
    if(mode){
      const scope=this.deviceMode==='all'?' ('+this.tr('Aktiv')+' + '+this.tr('Lager')+')':'';
      parts.push(this.tr('Status')+': '+mode.textContent.trim()+scope);
    }
    const search=this.searchQuery().trim();
    if(search)parts.push(this.tr('Suchen')+': «'+search+'»');
    for(const [id,key] of [['categoryfilter','Kategorie'],['area','Bereich'],['manufacturerfilter','Hersteller']]){
      const option=selected(id);
      if(option?.value)parts.push(this.tr(key)+': '+option.textContent.trim());
    }
    const changes=selected('devicechanges');
    if(changes?.value&&changes.value!=='all')parts.push(changes.textContent.trim());
    const group=selected('group-by');
    if(group)parts.push(this.tr('Gruppierung')+': '+group.textContent.trim());
    return (lang==='fr'?'Filtres':lang==='en'?'Filters':'Filter')+': '+parts.join(' · ');
  }
  devicePdfPayload(){
    // Read the rendered projection, excluding the expandable device details.
    const root=this.shadowRoot.querySelector('.asset-inventory');
    const tables=[...root.querySelectorAll('table')];
    const text=node=>node.textContent.replace(/\s+/g,' ').trim();
    const totals=node=>({
      label:node.dataset.countLabel+(Number(node.dataset.missing)
        ?' · '+node.dataset.missing+' '+this.tr('Ohne Kaufpreis').replace(/^./,c=>c.toLowerCase()):''),
      amounts:[...node.querySelectorAll('[data-amount]')].map(el=>el.dataset.amount)
    });
    const groups=tables.map(table=>{
      const toggle=table.closest('.device-category')?.querySelector('.inventory-toggle');
      const collapsed=toggle?.getAttribute('aria-expanded')==='false';
      const subtotal=table.parentElement.nextElementSibling;
      return {
        title:toggle?.firstChild?.textContent.trim()||'',collapsed,
        rows:collapsed?[]:[...table.tBodies[0].rows].map(row=>[...row.cells].map(cell=>
          cell.querySelector('summary')?.textContent??[...cell.childNodes].map(n=>n.nodeName==='BR'?'\n':n.textContent).join(''))),
        subtotal:subtotal?.matches('.asset-total')?totals(subtotal):''
      };
    });
    const headers=[...tables[0].querySelectorAll('th')];
    return {view:'devices',filters:this.devicePdfFilters(),language:this.language(),order:headers.map(h=>Number(h.dataset.column)),
      headings:headers.map(h=>text(h.querySelector('.asset-sort'))),groups,total:totals(root.querySelector(':scope > .asset-total'))};
  }
  inventoryPdfPayload(){
    const rows=this.inventoryItems().filter(item=>this.inventoryMatches(item));
    return {order:this.stockOrder(),language:this.language(),items:this.inventoryGroups(rows).flatMap(group=>group.items.map(item=>({kind:item.kind,name:item.kind==='battery'?this.tr(item.name):item.name,quantity:item.quantity??null,unit:item.unit==='Stück'?this.tr(item.unit):item.unit,devices:item.devices.map(device=>device.name),...(item.kind==='battery'?{usage:this.tr(this.inventoryBatteryUsageText(item.devices,item.id))}:{})}))),query:this.inventoryQuery||'',assignment_filter:this.inventoryAssignment||'all'};
  }
  saveInventoryPdf(result){
    if(result.content_type!=='application/pdf'||typeof result.data!=='string')throw Error('Die PDF-Datei konnte nicht erstellt werden.');
    const bytes=Uint8Array.from(atob(result.data),character=>character.charCodeAt(0)),url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'})),link=document.createElement('a');
    link.href=url;link.download=result.filename;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  }
  async downloadInventoryPdf(){
    if(this.inventoryPdfPending)return;
    this.inventoryPdfPending=true;const button=this.shadowRoot.querySelector('[data-action=inventorypdf]');if(button){button.disabled=true;button.setAttribute('aria-busy','true');}
    try{this.saveInventoryPdf(await this.api('inventory_pdf',this.tab==='devices'?this.devicePdfPayload():this.inventoryPdfPayload()));this.notice('PDF wurde erstellt.');}
    finally{this.inventoryPdfPending=false;const current=this.shadowRoot.querySelector('[data-action=inventorypdf]');if(current){current.disabled=false;current.removeAttribute('aria-busy');}}
  }
  syncInventoryToolbar(count,list){
    const counter=this.shadowRoot.querySelector('#inventory-count');if(counter&&counter.textContent!==count)counter.textContent=count;
    for(const layout of ['cards','list'])this.shadowRoot.querySelector('#inventory-layout [data-id="'+layout+'"]')?.setAttribute('aria-pressed',String(list===(layout==='list')));
    for(const mode of ['all','with','without'])this.shadowRoot.querySelector('#inventory-assignment [data-id="'+mode+'"]')?.setAttribute('aria-pressed',String((this.inventoryAssignment||'all')===mode));
  }
  inventoryView(){
    const items=this.inventoryItems(),rows=items.filter(item=>this.inventoryMatches(item)),list=this.inventoryLayout==='list',query=!!this.inventoryQuery?.trim();
    const filtered=query||(this.inventoryAssignment||'all')!=='all',count=filtered?rows.length+' von '+items.length+' Artikeln':items.length+' Artikel';
    this.syncInventoryToolbar(count,list);
    let html='';
    if(list){
      const order=this.stockOrder(),titles=['Bestand','Bezeichnung','Geräte'],widths=[12,28,60];
      const headers=order.map(i=>this.inventoryHeading(this.tr(titles[i]),'',i,true)).join('');
      for(const {label,items:group} of this.inventoryGroups(rows)){
        html+=`<section class="inventory-list-group"><h3>${label}<span class="tag count-tag">${group.length}</span></h3>
          <div class="asset-scroll inventory-list"><table aria-label="${E(label)}">
          <colgroup>${order.map(i=>`<col style="width:${widths[i]}%">`).join('')}</colgroup>
          <thead><tr>${headers}</tr></thead><tbody>${group.map(item=>this.inventoryListRow(item,order)).join('')}</tbody></table></div></section>`;
      }
    }else{
      html+='<div class="inventory-add-actions">'+this.button('addbatterytype','Batterietyp hinzufügen')+'</div><div class="device-grid">'+rows.filter(item=>item.kind==='battery').map(item=>this.inventoryCard(item)).join('')+'</div>';
      html+='<div class="inventory-add-actions">'+this.button('material','Weiteres Verbrauchsmaterial hinzufügen')+'</div><div class="device-grid">'+rows.filter(item=>item.kind==='material').map(item=>this.inventoryCard(item)).join('')+'</div>';
    }
    if(list&&rows.length)html+=this.inventoryPdfButton();
    if(!rows.length)html+='<p class="inventory-empty" role="status">'+(filtered?'Keine passenden Artikel. Passe die Suche oder den Zuordnungsfilter an.':'Noch kein Verbrauchsmaterial erfasst.')+'</p>';
    const missing=Object.values(this.data.devices).filter(device=>!device.deleted_at&&!this.archived(device)&&device.battery_type&&/nicht dokumentiert|zu klären|unbekannt/i.test(device.battery_type)&&this.searchWordsMatch(this.inventoryQuery||'',[device.name,device.battery_type]));
    if(!list&&missing.length)html+='<h3>Batterietyp noch offen</h3><p class="small">'+missing.map(device=>this.button('record',device.name,device.id)).join(' ')+'</p>';
    return html;
  }
  inventoryControls(kind,id,quantity,name,unit='Stück',options={}){
    const battery=kind==='battery';
    const stock=this.button(battery?'batterystock':'materialstock',quantity??'?',id,'class="stock-quantity stock-edit '+(quantity<0?'due':'')+'" aria-label="'+E(name+': Bestand '+(quantity??'unbekannt')+' '+unit+' ändern')+'" title="Bestand ändern"');
    const edit=this.button(battery?'editbatterytype':'material','Bearbeiten',id);
    const purchase=battery&&this.data.settings?.battery_no_restock?.includes(id)?'':this.button('requestpurchase','Nachkaufen',kind+':'+id,'class="inventory-purchase"');
    return `<div class="inventory-controls">${stock}<div class="inventory-actions" role="group" aria-label="${E('Aktionen für '+name)}">${edit}${this.shopLink(options.shopUrl,name)}${purchase}</div></div>`;
  }
  panelIcon(id){
    const paths={
      coin:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6.5"/><path d="M9 12h6m-3-3v6"/>',
      cell:'<rect x="6" y="4" width="12" height="18" rx="2"/><path d="M10 2h4m-5 8h6m-3-3v6m-3 5h6"/>',
      recharge:'<rect x="2" y="5" width="17" height="14" rx="3"/><path d="M22 10v4M12 8l-4 5h5l-3 3"/>',
      repair:'<path d="M21 6a6 6 0 0 1-8 7l-8 8-3-3 8-8a6 6 0 0 1 7-8l-4 4 4 4Z"/>',
      weather:'<path d="M6 20a4 4 0 1 1 1-8 6 6 0 0 1 11 1 3.5 3.5 0 0 1 0 7ZM4 4l1 1M10 2v2M2 9h2M6 9a4 4 0 0 1 7-2"/>',
      coffee:'<path d="M3 9h14v6q0 5-5 5H8q-5 0-5-5ZM17 10h2a3 3 0 0 1 0 6h-2M6 3v2m4-3v3m4-2v2"/>',
      window:'<path d="M4 3h16v18H4ZM12 3v18M4 12h16"/>',
      air:'<path d="M3 8h11a3 3 0 1 0-3-3M2 12h17a2.5 2.5 0 1 0-2.5-2.5M5 16h8a3 3 0 1 1-3 3"/>',
      washer:'<path d="M4 2h16v20H4ZM4 7h16M7 4.5h1"/><circle cx="12" cy="14.5" r="4.5"/>',
      warnings:'<rect x="2" y="6" width="17" height="12" rx="2"/><path d="M22 10v4M6 10v4"/>',
      completed:'<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
      purchases:'<path d="M4 3h16v18l-4-2-4 2-4-2-4 2ZM8 8h8M8 12h5"/>',
      costs:'<path d="M4 7V5a2 2 0 0 1 2-2h12v4M4 7h16v13H6a2 2 0 0 1-2-2ZM20 11h-5v5h5"/>',
      schedule:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18m-13 5 3 3 5-5"/>',
      shopping:'<path d="M2 3h3l3 12h11l3-9H6"/><circle cx="9" cy="20" r="1.3"/><circle cx="18" cy="20" r="1.3"/>',
      tasks:'<path d="m3 6 2 2 4-4m-6 12 2 2 4-4M12 6h9M12 16h9"/>',
      devices:'<rect x="3" y="3" width="18" height="13" rx="2"/><path d="M8 21h8m-4-5v5"/>',
      types:'<path d="m12 3 10 5-10 5L2 8zM2 12l10 5 10-5M2 16l10 5 10-5"/>',
      batteries:'<path d="m3 7 9-4 9 4v10l-9 4-9-4ZM3 7l9 4 9-4m-9 4v10M7.5 5l9 4"/>',
      log:'<path d="M3 11a9 9 0 1 1 2.7 7M3 4v7h7m2-4v5l3 2"/>',
      analysis:'<path d="M3 3v18h18M7 17v-5m5 5V5m5 12V9"/>',
      settings:'<path d="m9.5 3-.5 2.2-1.5.9-2.2-.6-2 3.5L5 10.6v2.8L3.3 15l2 3.5 2.2-.6 1.5.9.5 2.2h5l.5-2.2 1.5-.9 2.2.6 2-3.5-1.7-1.6v-2.8L20.7 9l-2-3.5-2.2.6-1.5-.9-.5-2.2Z"/><circle cx="12" cy="12" r="3.2"/>'
    };
    return `<svg class="tab-icon" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${paths[id]||''}</svg>`;
  }
  tabButton(id,label){
    return `<button data-action="tab" data-id="${E(id)}" data-tour-target="tab-${E(id)}" aria-label="${E(label)}" title="${E(label)}" aria-current="${this.tab===id?'page':'false'}">${this.panelIcon(id)}<span>${id==='batteries'?'Verbrauchs&shy;material':id==='settings'?'Einstel&shy;lungen':E(label)}</span></button>`;
  }
  archived(d){return !!(d.archived||d.archived_at);}
  panelStyles(){return `<style>
      :host{display:flex;flex-direction:column;height:100%;min-height:100vh;min-height:100dvh;color:var(--primary-text-color,#203646);background:var(--primary-background-color,#f5f8fa);font-family:var(--primary-font-family,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif);font-size:14px;line-height:1.4}
      *{box-sizing:border-box}header{flex:none;padding:12px 20px 0;background:var(--card-background-color,#fff);border-bottom:1px solid var(--divider-color,#d7e0e5)}h1{font-size:22px;line-height:1.25;margin:0;font-weight:650}h2{font-size:17px;margin:16px 0 8px}h3{font-size:15px;margin:10px 0 6px}p{line-height:1.45;margin:6px 0;max-width:78ch}.sub{color:var(--muted)}nav{display:flex;gap:3px;flex-wrap:wrap;margin-top:8px}
      button{font:inherit;font-size:13px;line-height:1.25;cursor:pointer;border:1px solid var(--divider-color,#b9cbd4);border-radius:5px;padding:5px 9px;min-height:28px;background:var(--card-background-color,#fff);color:inherit}button:hover{border-color:var(--primary-color,#24788c);background:var(--secondary-background-color,#edf4f6)}button:focus-visible,a:focus-visible,input:focus-visible,select:focus-visible,textarea:focus-visible,summary:focus-visible{outline:2px solid var(--primary-color,#24788c);outline-offset:2px}button[aria-current="page"],.primary{background:var(--primary-color,#24788c);color:var(--text-primary-color,#fff);border-color:var(--primary-color,#24788c)}nav button{border:0;border-radius:5px 5px 0 0;padding:7px 10px;min-height:32px}
      .toolbar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px 20px}.toolbar .searchbox{display:flex;align-items:center;gap:4px;flex:1;min-width:160px;max-width:640px}.searchbox input{flex:1;min-width:0;width:100%}.searchbox button{flex:none;font-size:21px;line-height:1;padding:3px 8px}.searchbox input::-webkit-search-cancel-button{display:none}.main{flex:1;min-height:0;overflow:auto}#body{padding:0 20px 24px}input,select,textarea{font:inherit;color:inherit;background:var(--card-background-color,#fff);border:1px solid var(--divider-color,#b9cbd4);border-radius:5px;padding:6px 8px;max-width:100%;min-height:32px}textarea{min-height:72px;resize:vertical}label{display:flex;flex-direction:column;gap:4px;margin:8px 0}label.check{flex-direction:row;align-items:center}.split{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px}.split>section{min-width:0}.record-layout{grid-template-columns:minmax(260px,.8fr) minmax(0,1.4fr)}
      .date-input{display:flex;gap:4px;align-items:center}.date-input>input{min-width:0;width:100%}.date-calendar{position:relative;display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;flex:none;border:1px solid var(--divider-color,#b9cbd4);border-radius:5px}.date-calendar input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}.date-calendar:focus-within{outline:2px solid var(--primary-color,#24788c)}
      .row{padding:8px 0;border-bottom:1px solid var(--divider-color,#d7e0e5);display:flex;gap:10px;align-items:center;justify-content:space-between}.row .info{min-width:0;flex:1}.row strong{font-weight:600}.row .meta{margin:3px 0;color:var(--muted);font-size:12px}.actions{display:flex;gap:4px;flex-wrap:wrap;align-items:center}.row>.actions{justify-content:flex-end}.record-layout .row{flex-direction:column;align-items:stretch}.record-layout .row>.actions{max-width:none;justify-content:flex-start}.record-layout .row .info{width:100%}.tag{display:inline-block;padding:2px 6px;border-radius:4px;font-size:11px;line-height:1.35;background:#e3edf2;color:#294f60;white-space:nowrap}.overdue,.due{background:#fae3e3;color:#9e2929}.soon,.planning{background:#f5eccc;color:#71500b}.ok{background:#def0e4;color:#23643d}.measurement_pending{background:#e7e5f5;color:#514a80}.empty{padding:14px;border:1px dashed var(--divider-color,#b9cbd4);border-radius:5px}.error{color:var(--error-color,#b33b3b);padding:6px 20px}.success{color:var(--success-color,#277454);padding:6px 20px}#notice:empty,.errors:empty{display:none}.fields{display:grid;grid-template-columns:1fr 1fr;gap:0 12px}
      dialog{width:min(640px,calc(100vw - 24px));max-height:90vh;overflow:auto;border:1px solid var(--divider-color,#a6bbc6);border-radius:8px;padding:16px;background:var(--card-background-color,#fff);color:inherit;font:inherit}dialog::backdrop{background:#112b4470}dialog .footer{display:flex;justify-content:flex-end;padding:12px 0 4px}dialog h2{margin-top:0}.errors{color:var(--error-color,#b33b3b)}a{color:var(--primary-color,#24788c)}.small{font-size:12px}.question{padding:8px 0;border-bottom:1px solid var(--divider-color,#d7e0e5)}.bulkrow{display:grid;grid-template-columns:auto 1fr 1fr;gap:8px;align-items:center;padding:6px 0}.bulkrow label{margin:0}
      .history-row{display:grid;grid-template-columns:100px max-content minmax(0,1fr) auto;gap:8px;align-items:baseline;padding:7px 0;border-bottom:1px solid var(--divider-color,#d7e0e5)}.history-date{font-size:12px;font-weight:600;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}.history-text{min-width:0;overflow-wrap:anywhere}.history-note{white-space:pre-line}.history-cost{font-size:12px;white-space:nowrap;color:var(--muted);margin-left:6px}.history-detail summary{cursor:pointer;overflow-wrap:anywhere}.history-detail[open] summary{margin-bottom:0;color:var(--muted)}.history-detail[open] .history-preview{display:none}.history-detail p{white-space:pre-line}.history-row>button{padding:3px 7px;min-height:26px}.edit-meta{border-top:1px solid var(--divider-color,#d7e0e5);padding-top:8px;margin-top:10px}.task-note{margin-top:4px}.task-note summary{cursor:pointer;color:var(--muted);font-size:12px}.task-note p{font-size:12px}.device-summary{display:flex;gap:6px 14px;flex-wrap:wrap;margin:5px 0 10px;color:var(--muted);font-size:12px}[hidden]{display:none!important}
      .task-tile,.history-row,.row{border:1px solid var(--divider-color,#d7e0e5);border-radius:6px;background:var(--card-background-color,#fff);margin:6px 0;padding:7px 10px}
      .task-tile{display:flex;align-items:center;gap:6px 12px;flex-wrap:wrap}.task-name{flex:1 1 150px;min-width:0;font-weight:600;overflow-wrap:anywhere}.task-device{flex:1 1 160px;min-width:0;font-size:12px;color:var(--muted);overflow-wrap:anywhere}.task-area{font-size:11px}.task-due{display:flex;align-items:center;gap:5px;flex-wrap:wrap}.task-tile>.actions{flex:none;margin-left:auto;justify-content:flex-end}.task-details{font-size:12px;color:var(--muted)}.task-details summary{cursor:pointer;padding:4px 0}.task-details[open]{flex:1 0 100%;border-top:1px solid var(--divider-color,#d7e0e5);padding-top:4px}.task-details p{white-space:pre-line;max-width:none;margin:4px 0}.record-layout{grid-template-columns:1fr;gap:10px}.history-row{padding:6px 10px}.row .meta{margin-bottom:0}
      .device-name{display:inline;text-align:left;padding:0;min-height:0;border:0;border-radius:2px;background:transparent;color:var(--primary-color,#24788c);font-size:14px;font-weight:600;line-height:1.4;overflow-wrap:anywhere}.device-name:hover{background:transparent;text-decoration:underline;text-underline-offset:3px}
      .task-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;align-items:start}.task-grid>.task-tile{margin:0}.task-tile{display:flex;flex-direction:row;gap:7px;align-items:center;padding:9px 10px}.task-heading{display:flex;align-items:baseline;gap:5px 8px;flex-wrap:wrap;flex:1 0 100%;min-width:0}.task-device-name{font-weight:600;overflow-wrap:anywhere}.task-separator{color:var(--muted)}.task-action{overflow-wrap:anywhere}.task-heading .task-due{display:inline-flex;gap:5px;align-items:baseline}.task-tile>.actions{margin-left:0;justify-content:flex-start;flex-wrap:wrap}.task-details{margin-left:auto}.task-details[open]{margin-left:0}.history-actions{display:flex;gap:4px;align-items:center}.history-actions button{min-height:26px;padding:3px 7px;font-size:12px}
      @media(max-width:850px){.task-grid{grid-template-columns:1fr}}
      @media(max-width:600px){.history-actions{grid-column:3;grid-row:1;flex-wrap:wrap;justify-content:flex-end}.history-actions button{min-height:28px}.task-heading{gap:5px}.history-row{grid-template-columns:85px minmax(0,1fr) auto}}
      .index-switch{display:inline-flex;margin:12px 0 4px;border:1px solid var(--divider-color,#b9cbd4);border-radius:6px;overflow:hidden}.index-switch button{border:0;border-radius:0;padding:6px 12px}.index-switch button+button{border-left:1px solid var(--divider-color,#b9cbd4)}.index-switch button[aria-pressed="true"]{background:var(--primary-color,#24788c);color:var(--text-primary-color,#fff)}.device-grid .row{break-inside:avoid;page-break-inside:avoid;margin:0 0 8px;align-items:center}.device-inline-status{font-size:12px;color:var(--muted);line-height:1.5}.device-status{display:inline-flex;gap:4px;flex-wrap:wrap}.device-grid .device-status{flex:1 0 100%}.device-grid .row>div{min-width:0}.stock-quantity{display:inline-block;min-width:2ch;text-align:center;font-size:26px;font-weight:750;line-height:1.1;font-variant-numeric:tabular-nums;border-radius:4px;padding:2px 5px}.battery-level{flex:none;white-space:nowrap;align-self:center}.battery-low{background:#fae3e3;color:#9e2929}.device-summary .battery-level{font-size:11px}
      @media(max-width:760px){.device-grid .row{flex-wrap:nowrap}.device-grid .row>div{flex:1}.battery-level{font-size:11px}}
      @media(max-width:1000px){.record-layout{grid-template-columns:1fr}.row>.actions{max-width:50%}.history-row{grid-template-columns:100px max-content minmax(0,1fr) auto}}
      @media(max-width:600px){.task-tile{gap:6px 8px}.task-name{flex-basis:100%}.task-device{flex-basis:50%}.task-tile>.actions{justify-content:flex-start;margin-left:0;flex-wrap:wrap}header{padding:10px 12px 0}.toolbar{padding:8px 12px}#body{padding:0 12px 18px}.split,.fields{grid-template-columns:1fr;gap:12px}.row{align-items:flex-start;flex-wrap:wrap;gap:6px}.row>.actions{max-width:none}.row .info{flex-basis:100%}.actions{gap:5px}h1{font-size:20px}nav{gap:0}nav button{font-size:12px;padding:7px 8px}.history-row{grid-template-columns:88px minmax(0,1fr) auto;gap:5px 7px}.history-row>.tag{justify-self:start}.history-text{grid-column:1/-1;grid-row:2}.history-row>button{grid-column:3;grid-row:1}.bulkrow{grid-template-columns:auto 1fr}.bulkrow select{grid-column:2}}
      @media(pointer:coarse){button,.history-row>button{min-height:36px}input,select{min-height:36px}}

      .stock-stepper{display:flex;align-items:center;justify-content:center;gap:16px;margin:22px 0}.stock-stepper>input{width:160px;min-width:0;text-align:center;font-size:44px;font-weight:750;line-height:1.2;border:0;background:transparent;font-variant-numeric:tabular-nums;appearance:textfield;-moz-appearance:textfield}.stock-stepper>input::-webkit-inner-spin-button,.stock-stepper>input::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}.stock-stepper>button{width:48px;min-height:48px;font-size:28px;line-height:1}
      :host{position:relative;isolation:isolate;--glass-border:color-mix(in srgb,var(--primary-text-color,#203646) 16%,transparent);--glass-surface:color-mix(in srgb,var(--card-background-color,#fff) 78%,transparent)}
      .main{background:radial-gradient(ellipse at 3% 5%,color-mix(in srgb,var(--primary-color,#24788c) 5%,transparent),transparent 58%),radial-gradient(ellipse at 92% 75%,color-mix(in srgb,var(--primary-color,#24788c) 3%,transparent),transparent 60%),color-mix(in srgb,var(--primary-background-color,#f5f8fa) 78%,#fff 22%)}
      header{background:var(--glass-surface);border-color:var(--glass-border)}
      .task-tile,.row,.history-row,.empty,.settings-sheet{background:var(--glass-surface);border-color:var(--glass-border);box-shadow:inset 0 1px 0 color-mix(in srgb,#fff 16%,transparent),0 2px 8px #00000006}
      @supports(backdrop-filter:blur(1px)){header,.toolbar,.task-tile,.row,.history-row,.empty,.settings-sheet,dialog,.task-menu-actions{backdrop-filter:blur(16px) saturate(115%);-webkit-backdrop-filter:blur(16px) saturate(115%)}}
      .toolbar{background:color-mix(in srgb,var(--card-background-color,#fff) 48%,transparent)}
      dialog,.task-menu-actions{background:color-mix(in srgb,var(--card-background-color,#fff) 94%,transparent);border-color:var(--glass-border)}
      input,select,textarea{background:color-mix(in srgb,var(--card-background-color,#fff) 86%,transparent)}
      .settings-sheet{border:1px solid var(--glass-border);border-radius:8px;padding:4px 16px 18px;margin-top:10px}
      .task-stand{font-size:12px;margin:3px 0 12px}.task-section{margin:0 0 22px}.task-section h2{display:flex;align-items:baseline;gap:9px;margin:0 0 8px;font-size:16px}.task-count{font-size:12px;font-weight:400;color:var(--muted)}
      .task-grid{gap:8px}.task-tile[data-today-task-toggle]{cursor:pointer}.task-tile[data-today-task-toggle]:hover{outline:1px solid color-mix(in srgb,var(--primary-color,#24788c) 55%,transparent)}.task-tile.today-task-selected{background:color-mix(in srgb,var(--primary-color,#24788c) 18%,var(--card-background-color,#27343a));border:1px solid color-mix(in srgb,var(--primary-color,#24788c) 72%,#ffffff22);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--primary-color,#24788c) 35%,transparent),0 5px 15px #0002}.task-tile[data-today-task-toggle]:focus-visible{outline:2px solid var(--primary-color,#24788c);outline-offset:2px}.today-task-section{margin-bottom:12px}.task-tile{display:grid;grid-template-columns:minmax(0,1fr) 94px auto;gap:10px;align-items:center;padding:10px 12px;position:relative;overflow:visible}.task-tile:has(.task-menu[open]){z-index:4}.task-content{min-width:0}.task-title{line-height:1.5;overflow-wrap:anywhere}.task-title .device-name{font-size:14px}.task-deadline{display:flex;flex-direction:column;gap:2px;font-size:11px;color:var(--muted);text-align:right;white-space:nowrap}.task-deadline strong{font-size:13px;font-weight:600;color:var(--primary-text-color,#203646);font-variant-numeric:tabular-nums}.task-deadline.is-overdue strong,.task-deadline.is-overdue>span{color:var(--error-color,#b33b3b)}
      .task-controls{display:flex;gap:5px;align-items:center;justify-content:flex-end}.task-primary{border-color:color-mix(in srgb,var(--primary-color,#24788c) 55%,transparent);font-weight:600}.task-menu{position:relative;flex:none}.task-menu>summary{list-style:none;cursor:pointer;width:28px;min-height:28px;display:flex;align-items:center;justify-content:center;border-radius:5px;font-size:22px;line-height:1}.task-menu>summary::-webkit-details-marker{display:none}.task-menu>summary:hover{background:var(--secondary-background-color,#edf4f6)}.task-menu-actions{position:absolute;right:0;top:calc(100% + 5px);z-index:8;display:flex;flex-direction:column;gap:3px;min-width:150px;max-width:min(320px,75vw);padding:6px;border:1px solid var(--glass-border);border-radius:7px;box-shadow:0 7px 22px #0003}.task-menu-actions>button{text-align:left;border-color:transparent;background:transparent}.task-card-note{min-width:0;margin-top:4px;font-size:12px;color:var(--muted)}.task-card-note>summary{display:list-item;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;cursor:pointer}.task-card-note>p{margin:4px 0 0;white-space:pre-line;overflow-wrap:anywhere;font-size:12px}.task-empty{font-size:13px;color:var(--muted);margin:4px 0}.shopping-reference{border-top:1px solid var(--glass-border);padding-top:12px}
      .category-order{max-width:760px;margin:10px 0}.category-order-row{display:flex;align-items:center;gap:10px;border-bottom:1px solid var(--glass-border);padding:7px 0}.category-order-row>strong{flex:1;min-width:0;font-size:13px;font-weight:500}.category-drag{cursor:grab;font-size:22px;color:var(--muted);padding:0 4px}.category-order-row.dragging{opacity:.45}.category-order-row.drop-target{outline:2px solid var(--primary-color,#24788c);outline-offset:2px}.category-order-row button:disabled{opacity:.35;cursor:default}
      @media(max-width:1150px){.task-tile{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:'content controls' 'deadline controls';gap:4px 8px}.task-content{grid-area:content}.task-deadline{grid-area:deadline;flex-direction:row;text-align:left;gap:5px;white-space:normal}.task-controls{grid-area:controls}}
      @media(max-width:850px){.task-grid{grid-template-columns:1fr}}
      @media(max-width:600px){.settings-sheet{padding:3px 10px 14px}.task-tile{padding:9px 10px}.task-primary{padding:5px 7px}.category-order-row{gap:5px}.category-order-row .actions{flex-wrap:nowrap}.category-order-row button{padding:5px 7px}}
      @media(pointer:coarse){.task-menu>summary{min-height:36px;min-width:32px}}
      @media(prefers-reduced-transparency:reduce){header,.toolbar,.task-tile,.row,.history-row,.empty,.settings-sheet,dialog,.task-menu-actions{background:var(--card-background-color,#fff);backdrop-filter:none;-webkit-backdrop-filter:none}}
      .task-grid>.task-tile,.task-grid>.row{background:linear-gradient(145deg,color-mix(in srgb,var(--card-background-color,#fff) 82%,#b9bec4 18%),color-mix(in srgb,var(--card-background-color,#fff) 93%,#8d959e 7%));box-shadow:inset 0 1px 0 #ffffff24,0 5px 13px #00000020,0 1px 3px #00000012;border-color:color-mix(in srgb,var(--divider-color,#7d8791) 70%,#fff 30%)}
      .task-tile,.task-grid>.row,.device-grid>.row,.log-list>.row{border:0;border-radius:12px;background:linear-gradient(145deg,color-mix(in srgb,var(--card-background-color,#fff) 88%,#b9bec4 12%),color-mix(in srgb,var(--card-background-color,#fff) 95%,#8d959e 5%));box-shadow:0 8px 22px #00000030,0 1px 3px #00000020}.task-grid{gap:12px}
      .log-entry{align-items:baseline;gap:12px}.log-date{flex:0 0 64px;font-size:12px;font-variant-numeric:tabular-nums}.log-entry .info{min-width:0;overflow-wrap:anywhere}.log-entry .small{white-space:pre-line}
      .task-grid>.task-tile,.task-grid>.row,.device-grid>.row,.log-list>.row,.task-tile,.row,.history-row,.empty,.settings-sheet{background:var(--tile-surface)}
      .header-title{display:flex;align-items:center;gap:8px}.sidebar-toggle{display:inline-flex;align-items:center;justify-content:center;flex:0 0 44px;width:44px;height:44px;min-height:44px;padding:10px;border:0;background:transparent;color:inherit;cursor:pointer}.sidebar-toggle[hidden]{display:none}.sidebar-toggle:hover{background:var(--secondary-background-color,#edf4f6)}.sidebar-toggle:focus-visible{outline:2px solid var(--primary-color,#24788c);outline-offset:2px}
      button.stock-edit{font-size:26px;font-weight:750;min-width:44px;min-height:44px;padding:4px 8px;border:0;background:transparent}button.stock-edit:hover{background:color-mix(in srgb,var(--primary-color,#24788c) 12%,transparent)}button.stock-edit:focus-visible{outline:2px solid var(--primary-color,#24788c);outline-offset:2px}
      .inventory-add-actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 16px}

/* Approved unified dashboard design. */

:host{
  container-type:inline-size;
  --ink:var(--primary-text-color,#eef4f5);
  --muted:var(--secondary-text-color,#b9c7cc);
  --canvas:var(--primary-background-color,#192126);
  --tile-surface:var(--card-background-color,var(--ha-card-background,#252e34));
  --edge:color-mix(in srgb,var(--ink) 12%,transparent);
  --wash:color-mix(in srgb,var(--ink) 7%,transparent);
  --field:color-mix(in srgb,var(--tile-surface) 95%,var(--ink));
  --accent:color-mix(in srgb,#009995 51%,var(--ink));
  --danger:color-mix(in srgb,#fb5245 55%,var(--ink));
  --tint:color-mix(in srgb,#009995 13%,var(--tile-surface));
  --glass-surface:var(--tile-surface);--glass-border:var(--edge);
  font-family:var(--primary-font-family,system-ui,sans-serif);
  color:var(--ink);background:var(--canvas);font-size:14px;line-height:1.45
}
*{box-sizing:border-box}header{background:var(--tile-surface);backdrop-filter:blur(18px);padding:16px 24px 0;border:0;box-shadow:0 5px 18px #10181c18;z-index:10}.header-title{gap:12px}h1{font-size:24px;letter-spacing:-.8px;font-weight:650}.sidebar-toggle{width:36px;flex-basis:36px;min-height:36px;height:36px;padding:6px}.header-brand{width:32px;height:32px;border-radius:9px;margin-right:1px}
nav{gap:24px;margin-top:14px}nav button{border-radius:0;padding:11px 0 13px;background:transparent;border:0;border-bottom:2px solid transparent;font-size:13px;font-weight:500;opacity:.72}nav button:hover{background:transparent;opacity:1}nav button[aria-current=page]{background:transparent;color:var(--accent);border-bottom-color:var(--accent);opacity:1}
.main{background:var(--canvas);padding:24px;scrollbar-color:#728087 transparent}#body{padding:0 0 24px}.toolbar{padding:0;margin-bottom:20px;background:transparent;gap:10px}.toolbar .searchbox{max-width:450px}.searchbox{position:relative}input,select,textarea{background:var(--field);border:1px solid var(--edge);border-radius:8px;min-height:36px;font-size:13px;padding:8px 10px}input::placeholder{color:var(--muted)}input:focus,select:focus,textarea:focus{outline:2px solid var(--accent);outline-offset:2px}.searchbox input{padding-right:36px}.searchbox #clearsearch{position:absolute;right:4px;background:transparent}
h2{font-size:15px;font-weight:650;letter-spacing:-.15px;margin:24px 0 12px}h3{font-size:13px;font-weight:650;margin:20px 0 10px}.task-stand{margin:0 0 18px;font-size:11px;opacity:.85}.task-section{margin:0 0 24px}.task-section h2{margin:0 0 12px}.task-count{font-size:11px;font-weight:500;margin-left:9px;opacity:.7}.small,.sub,.meta{font-size:11px;line-height:1.5}.task-grid{gap:12px;align-items:stretch}.task-tile,.task-grid>.task-tile{display:grid;grid-template-columns:minmax(0,1fr) 84px auto;grid-template-areas:'content deadline controls';min-width:0;gap:12px;padding:13px 14px;min-height:76px;margin:0;border:0;border-radius:10px;background:var(--tile-surface);box-shadow:0 1px 3px #0000000a}.task-content{grid-area:content;min-width:0}.task-title{font-size:13px;line-height:1.55}.task-title .device-name{color:var(--ink);font-size:13px;font-weight:650}.task-deadline{grid-area:deadline;font-size:10px;gap:3px;text-align:right;flex-direction:column;white-space:normal}.task-deadline strong{font-size:12px;font-weight:600}.task-controls{grid-area:controls;gap:4px}.task-menu-actions{background:var(--tile-surface);box-shadow:0 10px 24px #0004;border:1px solid var(--wash)}.task-primary{background:var(--tint);color:var(--accent);font-weight:600;white-space:nowrap}.task-primary:hover{background:var(--tint)}.task-menu>summary{color:var(--muted)}.task-empty{font-size:12px;color:var(--muted)}
button{font-family:inherit;font-size:12px;line-height:1.4;min-height:30px;padding:6px 10px;border:0;border-radius:7px;background:var(--wash);color:var(--ink);cursor:pointer;box-shadow:none}button:hover{background:var(--wash)}button:focus-visible,summary:focus-visible{outline:2px solid var(--accent);outline-offset:3px}.device-name{color:var(--accent);font-weight:600;padding:0;background:transparent;border-radius:2px}.device-name:hover{background:transparent;text-decoration:underline;text-underline-offset:3px}.task-controls .task-primary{background:var(--tint);color:var(--accent)}.task-menu>summary{width:26px;min-height:30px}.actions{gap:6px;align-items:center}.device-inline-status{font-size:11px;color:var(--muted)}.device-inline-status .due{color:var(--danger);background:transparent;font-weight:700}.device-grid>.row,.row,.history-row,.log-list>.row{border:0;border-radius:10px;background:var(--tile-surface);box-shadow:0 1px 3px #0000000a;padding:13px 14px;margin:0 0 12px;gap:12px;min-width:0}.row .info{min-width:0}.row .meta{margin-top:5px}.device-grid .row{margin-bottom:12px}.device-category{break-inside:avoid}.index-switch{margin:18px 0 4px;padding:3px;gap:2px;border:0;border-radius:8px;background:var(--field)}.index-switch button{font-size:12px;padding:6px 12px;border:0!important;border-radius:6px!important;background:transparent}.index-switch button[aria-pressed=true]{background:var(--tile-surface);color:var(--ink)}.inventory-add-actions{margin:12px 0 18px}.inventory-add-actions button,.actions>[data-action=device]:not([data-id]),[data-action=addcategory]{background:var(--tint);color:var(--accent)}.stock-edit{font-size:30px!important;min-width:48px!important;min-height:44px;font-weight:650!important;color:var(--ink);background:transparent!important;letter-spacing:-1px}.stock-edit:hover{background:var(--wash)!important}.stock-quantity.due{color:var(--danger)}.device-grid .row>.actions{flex-wrap:nowrap;justify-content:flex-end;max-width:none}.device-grid .row>.actions .stock-edit{margin-right:3px}.tag{background:var(--wash);border:0;border-radius:4px;color:var(--muted);font-size:10px;padding:3px 6px}.log-entry{gap:18px;align-items:baseline}.log-date{font-size:11px;flex-basis:80px;color:var(--muted)}.log-entry .info>strong{font-size:13px;font-weight:500}.log-entry .small{margin-top:5px;max-width:80ch}.log-list>.row{padding:13px 16px}.settings-sheet{margin:0;border:0;border-radius:12px;padding:6px 22px 22px;background:var(--tile-surface);box-shadow:0 1px 3px #0000000a}.settings-sheet>h2:not(:first-child){border-top:1px solid var(--wash);padding-top:22px;margin-top:24px}.category-order-row{padding:9px 0;border-bottom:1px solid var(--wash);gap:12px;grid-template-columns:16px minmax(0,1fr) auto}.category-order-row strong{font-size:12px;font-weight:500}.category-order-row .small{font-size:11px;color:var(--muted)}.category-drag{color:var(--muted)}.category-order-row button{font-size:11px;min-height:28px;padding:5px 9px}.category-order{margin-bottom:14px}.category-order-row [data-action=deletecategory]{background:transparent;color:var(--muted)}.category-order-row [data-action=deletecategory]:hover{background:#8d423c40;color:var(--danger)}.device-summary{border:0;background:var(--tile-surface);padding:16px;border-radius:10px;line-height:1.8}.record-layout{gap:24px}.record-layout h2{margin-top:22px}.history-row{box-shadow:none;background:var(--tile-surface)}.history-actions button{font-size:10px}.history-date{font-size:11px}.history-note{font-size:12px}.history-text{line-height:1.55}.history-detail{font-size:12px}
dialog{background:var(--tile-surface);color:var(--ink);border:1px solid var(--edge);border-radius:14px;padding:22px;box-shadow:0 24px 70px #0007;width:min(600px,calc(100vw - 32px))}dialog::backdrop{background:#111b2266;backdrop-filter:blur(4px)}dialog h2{font-size:19px;margin:0 0 16px}dialog .footer{gap:8px;margin-top:22px}dialog .primary{background:#82cfcd;color:#14343a;font-weight:650}.errors{color:var(--danger)}.stock-stepper>input{font-size:52px}.stock-stepper>button{background:var(--wash);border-radius:50%;width:44px;min-height:44px}.settings-sheet p{max-width:78ch}.settings-sheet>[data-action=digest]{margin-left:8px}.settings-card form[data-settings-form=currency] .currency-label{white-space:nowrap}.category-order{max-width:none}.category-order-row .category-name-link{display:inline-flex;align-items:baseline;justify-content:flex-start;gap:5px;flex:1;min-width:0;min-height:0;padding:0;background:transparent;color:var(--accent);text-align:left;font-size:12px;font-weight:550;white-space:nowrap}.category-order-row .category-name-link:hover{background:transparent;text-decoration:underline;text-underline-offset:3px}.category-name-link .small{font-size:11px;color:var(--muted);font-weight:400}.record-layout{display:grid;grid-template-columns:minmax(260px,.65fr) minmax(0,1.35fr)}.device-status .tag{background:transparent;padding:0;color:var(--muted)}.device-summary .device-status{gap:12px;align-self:flex-end;align-items:flex-end}.inventory-controls{display:flex;gap:8px;align-items:center;justify-content:flex-end;flex-wrap:wrap;min-width:0}dialog .footer .inventory-remove{margin-right:auto;background:transparent;border:0;box-shadow:none;color:var(--muted)}dialog .footer .inventory-remove:hover{text-decoration:underline;text-underline-offset:3px;color:var(--danger)}@container(max-width:700px){dialog .footer .inventory-remove{min-height:44px}}@container(max-width:700px){.inventory-actions>button{min-height:44px}}#notice:empty{display:none}#notice:not(:empty){padding:10px 12px;margin-bottom:14px;background:var(--tint);border-radius:7px;font-size:12px}
@container(max-width:1150px){.task-tile,.task-grid>.task-tile{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:'content controls' 'deadline controls';gap:5px 10px}.task-deadline{flex-direction:row;text-align:left;gap:6px}.task-deadline strong{font-size:11px}}
@container(max-width:700px){header{padding:12px 14px 0}h1{font-size:22px}.header-brand{width:29px;height:29px}nav{gap:19px;overflow-x:auto;flex-wrap:nowrap;scrollbar-width:none;margin-top:12px}nav button{flex:none;font-size:12px;padding-top:8px;padding-bottom:12px}.main{padding:18px 14px}.task-grid{grid-template-columns:minmax(0,1fr)}.task-tile,.task-grid>.task-tile{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:'content content' 'deadline controls';padding:12px 13px;gap:8px}.task-controls{justify-content:flex-end}.task-deadline{align-items:center;flex-wrap:wrap}.task-title .device-name,.task-title{font-size:13px}.task-primary{min-height:36px}.task-menu>summary{width:32px;min-height:36px}.device-grid .row>.actions{max-width:none}.device-grid .row>.info{flex:1 1 auto}.row{flex-wrap:wrap}.row .info{flex-basis:auto}.settings-sheet{padding:4px 14px 18px}.category-order-row{gap:8px;grid-template-columns:14px minmax(0,1fr) auto}.category-order-row .actions{gap:4px}.category-order-row button{padding:5px 6px}.category-order-row .small{display:block}.log-entry{gap:7px}.log-entry .info{flex:1;min-width:0}.log-date{flex:0 0 65px}.toolbar{gap:8px}.toolbar .searchbox{flex-basis:100%;max-width:none}.toolbar select{flex:1;min-width:0}.history-row{padding:10px}.sidebar-toggle{width:44px;flex-basis:44px;min-height:44px;height:44px}.record-layout{grid-template-columns:1fr}.index-switch button{padding:6px 9px}button{touch-action:manipulation}}
@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;transition:none!important}}
      nav button{display:inline-flex;align-items:center;justify-content:center;gap:7px}.tab-icon{flex:none}.header-title h1{min-width:0;overflow-wrap:anywhere}@container(max-width:420px){.header-title{gap:8px}.header-title h1{font-size:20px}.header-brand{width:26px;height:26px}nav{gap:16px}nav button{gap:6px}}
      @container(max-width:900px){nav{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:0;overflow:visible}nav button{min-width:0;min-height:44px;padding:10px 0;gap:0}nav button>span{display:none}nav .tab-icon{width:21px;height:21px}}
      .battery-threshold-setting{margin:10px 0 8px;gap:7px;font-size:12px}.battery-threshold-value{display:flex;align-items:center;gap:8px}.battery-threshold-value input{width:110px;font-size:18px;font-weight:650;font-variant-numeric:tabular-nums}#battery-threshold-status:empty{display:none}
      .related-editor{margin-top:20px;padding-top:4px;border-top:1px solid var(--edge)}.related-edit-row{padding:10px 12px;margin:10px 0;background:var(--wash);border-radius:8px}.related-edit-title{display:flex;align-items:center;justify-content:space-between;gap:10px}.related-edit-title strong{font-size:12px;overflow-wrap:anywhere}.related-edit-title button{flex:none}.related-edit-row label{margin-bottom:0;font-size:12px}.related-search-results{max-height:220px;overflow:auto}.related-search-results>button{display:flex;flex-direction:column;align-items:flex-start;gap:3px;text-align:left;width:100%;margin:4px 0;padding:9px 10px}.related-search-results strong{font-size:12px}.related-editor input[type=search]{width:100%}.device-relations{margin:16px 0}.device-relations p{margin:8px 0}
      .usage-editor .related-edit-row>label{display:none}.material-devices{margin-top:8px}.material-devices[open]>button{display:block;width:100%;text-align:left;margin-top:5px}.device-grid .row>.actions{flex-wrap:wrap}

      .settings-sheet{display:grid;gap:16px;padding:0;background:none;box-shadow:none}.general-settings-grid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));align-items:stretch;gap:12px}.general-settings-grid>.settings-card{height:100%}@container(max-width:900px){.general-settings-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}@container(max-width:700px){.general-settings-grid{grid-template-columns:minmax(0,1fr)}}.settings-card{min-width:0;padding:20px;border-radius:14px;background:var(--tile-surface);border:1px solid var(--edge);box-shadow:0 1px 3px #00000009}.settings-card>h2:first-child{margin-top:0}.settings-subsection{margin-top:20px;padding-top:18px;border-top:1px solid var(--edge)}.settings-subsection>h3{font-size:15px;margin:0 0 12px}[data-settings-form]{min-width:0;max-width:100%}[data-settings-form] .fields{grid-template-columns:repeat(2,minmax(0,1fr))}[data-settings-form="helper"] .fields{grid-template-columns:minmax(0,1fr)}[data-settings-form="helper"] .fields>label{white-space:nowrap}[data-settings-form] .fields>label{min-width:0}[data-settings-form] .fields input,[data-settings-form] .fields select{width:100%;min-width:0}[data-settings-form] .fields>p{grid-column:1/-1}@container(max-width:700px){[data-settings-form] .fields{grid-template-columns:minmax(0,1fr)}}[data-settings-status]:empty{display:none}.regional-settings-divider{margin:12px 0;border-top:1px solid var(--edge)}.settings-categories>summary{cursor:pointer;font-size:17px;font-weight:650;min-height:30px}.settings-categories[open]>summary{margin-bottom:14px}.battery-threshold-value{display:flex;align-items:center;gap:16px;width:min(100%,420px)}.battery-threshold-value input[type=range]{width:100%;min-width:0;flex:1;padding:0;border:0;accent-color:var(--accent);cursor:pointer}.battery-threshold-value output{min-width:58px;font-size:20px;font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}.rotation-material-row{margin-block:10px;padding-block:4px}

      .device-link-tags{display:flex;flex-wrap:wrap;gap:8px}.device-link-tags .device-link-tag{display:inline-flex;align-items:center;min-height:32px;max-width:100%;padding:6px 10px;border-radius:6px;background:#147d8b;color:#ffffff;font-size:12px;line-height:1.4;white-space:normal;overflow-wrap:anywhere;text-align:left}.device-link-tags .device-link-tag:hover{background:#188b99;text-decoration:underline;text-underline-offset:3px}@container(max-width:700px){.device-link-tags .device-link-tag{min-height:44px}}
      a.ha-device-link{display:inline-flex;align-items:center;min-height:32px;max-width:100%;box-sizing:border-box;padding:6px 10px;border-radius:6px;background:#18bcf2;color:#08354a;font-size:12px;line-height:1.4;text-decoration:none;white-space:normal;overflow-wrap:anywhere}a.ha-device-link:hover{background:#42c9f5;text-decoration:underline;text-underline-offset:3px}a.ha-device-link:focus-visible{outline:2px solid var(--accent);outline-offset:3px}@container(max-width:700px){a.ha-device-link{min-height:44px}}
      .event-type-list{list-style:none;padding:0;margin:12px 0}.event-type-list>li{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:9px 0;border-bottom:1px solid var(--edge)}.event-type-list>li>span{min-width:0;overflow-wrap:anywhere}.event-type-list .actions{flex-shrink:0}@container(max-width:700px){.event-type-list button{min-height:44px}}
      .trash-list{list-style:none;margin:12px 0 0;padding:0}.trash-list>li{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:9px 0;border-bottom:1px solid var(--edge)}.trash-list>li:last-child{border-bottom:0}.trash-list>li>span{min-width:0;overflow-wrap:anywhere}.trash-list>li>button{flex-shrink:0}@container(max-width:700px){.trash-list>li>button{min-height:44px}}
      .settings-card>h2,.settings-card>summary{font-family:inherit;font-size:15px;font-weight:650;line-height:1.5;letter-spacing:-.15px}.settings-card>summary{cursor:pointer;min-height:30px}.settings-card[open]>summary{margin-bottom:14px}.tag.count-tag{font-family:inherit;font-size:11px;font-weight:500;line-height:1.35;font-variant-numeric:tabular-nums;padding:3px 6px;border-radius:4px;background:var(--wash);color:var(--muted);letter-spacing:normal;opacity:1;vertical-align:middle}
      .settings-card .actions{gap:8px;flex-wrap:wrap}.settings-card>.settings-actions{margin:12px 0}.settings-card>button{margin:8px 8px 8px 0}.settings-card>button:last-child{margin-right:0}.settings-card .category-order-row,.settings-card .event-type-list>li,.settings-card .trash-list>li{gap:12px}
      .actions,.task-controls,.inventory-controls,.inventory-actions,.inventory-add-actions,.history-actions,.task-menu-actions,.usage-device-tags{gap:8px}.history-actions,.device-grid .row>.actions{flex-wrap:wrap}.usage-device-tags{display:flex;flex-wrap:wrap;align-items:center;margin-top:8px}.task-section>[data-action=addtask],.task-section>[data-action=shopping]{margin-top:8px}
      .task-device-results{display:flex;flex-direction:column;gap:8px;max-height:300px;overflow-y:auto;padding:3px}.task-device-results>button{display:flex;flex-direction:column;align-items:flex-start;gap:3px;flex-shrink:0;text-align:left;white-space:normal;overflow-wrap:anywhere;min-height:44px;padding:9px 10px}.task-device-results>button[aria-pressed=true]{background:var(--tint);outline:1px solid var(--accent)}.task-device-results+ p{margin-top:8px}
      .ha-device-assignment{margin:14px 0}.ha-device-selection{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0}.ha-device-selection>span{min-width:0;overflow-wrap:anywhere}.ha-device-selection>button{min-height:36px}.ha-device-assignment input[type=search],.ha-device-assignment select{width:100%}.ha-device-assignment .sensor-highlight,.ha-device-assignment select.sensor-assigned{color:#ffbd69;font-weight:600}.rule-measurement-help{width:100%;max-width:none;box-sizing:border-box;margin:6px 0 12px}@container(max-width:700px){.ha-device-selection>button{min-height:44px}}
      .device-status-hint{grid-column:1/-1;margin:0 0 10px}.event-type-list>.event-type-order-row{display:grid;grid-template-columns:18px minmax(0,1fr) auto;gap:12px}.event-type-drag{cursor:grab;touch-action:none;user-select:none;color:var(--muted);display:flex;align-items:center;justify-content:center;min-height:36px}.event-type-drag:focus-visible{outline:2px solid var(--accent);outline-offset:2px}.event-type-order-row.dragging{opacity:.5}.event-type-order-row.drop-target{box-shadow:inset 0 -2px var(--accent)}.index-switch{flex-wrap:wrap;max-width:100%}.trash-view>[data-action=emptytrash]{margin:8px 0 12px}@container(max-width:700px){.event-type-list>.event-type-order-row{grid-template-columns:18px minmax(0,1fr);gap:8px}.event-type-order-row>.actions{grid-column:2;justify-content:flex-start}.event-type-drag{min-height:44px}}
      .fields.history-date-fields{grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;gap:12px}.history-date-fields>label{min-width:0}.history-date-fields input{min-width:0;width:100%}
      dialog .footer{position:static;bottom:auto;background:transparent;border:0;box-shadow:none;flex-wrap:wrap}.fields.paired-fields{grid-template-columns:repeat(2,minmax(0,1fr));align-items:stretch;gap:12px}.paired-fields>label{min-width:0;justify-content:space-between}.paired-fields input{min-width:0;width:100%}
      .record-task-list{display:grid;grid-template-columns:minmax(0,1fr);align-content:start}.record-task-list>.task-tile{margin:0}

      .log-date{display:flex;flex-direction:column;gap:3px}.log-time{font-family:inherit;font-size:10px;font-weight:400;line-height:1.4;white-space:nowrap;color:var(--muted)}
      :host{--tile-gap:9px}.task-grid,.record-task-list{gap:var(--tile-gap)}.settings-sheet{gap:12px}.device-grid{column-gap:var(--tile-gap)}.device-grid>.row,.log-list>.row,.history-row{margin-bottom:var(--tile-gap)}.task-grid>.row,.task-grid>.task-tile{margin:0}.device-notes{margin-block:var(--tile-gap)}
      .shopping-controls{flex-shrink:0}.trash-list>li{flex-wrap:wrap}.trash-list>li>span{flex:1 1 160px}.trash-list>li>.actions{justify-content:flex-end}@container(max-width:700px){.trash-list .actions>button{min-height:44px}}
      .inventory-notes{margin-top:8px}.inventory-notes>summary{cursor:pointer}.inventory-notes>p{white-space:pre-wrap;overflow-wrap:anywhere;margin:6px 0 0}
      .device-manufacturer{font-size:11px;line-height:1.5;color:var(--muted)}
      .device-grid .row>.device-card-content{flex:1;min-width:0;width:100%}.device-card-heading{display:grid;grid-template-columns:minmax(0,1fr) max-content;align-items:center;gap:12px}.device-card-title{min-width:0;overflow-wrap:anywhere}.device-task-count{font-size:11px;line-height:1.5;white-space:nowrap;text-align:right;color:var(--muted)}
      .device-notes{margin:var(--tile-gap) 0;padding:14px 16px;border-radius:10px;background:var(--tile-surface);box-shadow:0 1px 3px #0000000a}.device-notes h3{margin:0 0 6px}.device-notes p{margin:0;max-width:none;font-size:13px;line-height:1.55;white-space:pre-wrap;overflow-wrap:anywhere}
.category-order-row{display:grid;grid-template-columns:18px minmax(0,1fr) auto}.category-order-row.dragging{opacity:.5}.category-order-row.drop-target{outline:0;box-shadow:inset 0 -2px var(--accent)}@container(max-width:700px){.category-order-row{grid-template-columns:18px minmax(0,1fr);gap:8px}.category-order-row>.actions{grid-column:2;justify-content:flex-start}}
.row:has(.task-menu[open]),.task-tile:has(.task-menu[open]){position:relative;z-index:20;overflow:visible}
.completion-date-stepper{display:flex;align-items:center;justify-content:center;gap:14px;margin:12px 0}.completion-date-stepper button{width:40px;min-height:40px;font-size:22px;padding:4px}.completion-date-stepper output{min-width:8ch;text-align:center;font-size:16px;font-weight:600;font-variant-numeric:tabular-nums}.completion-date-stepper button:disabled{opacity:.3;cursor:default}
.completion-date-picker{position:relative;display:inline-flex;align-items:center;justify-content:center;min-height:40px;padding:4px 8px;border-radius:7px;cursor:pointer}.completion-date-picker:hover{background:var(--wash)}.completion-date-picker:focus-within{outline:2px solid var(--accent);outline-offset:2px}.completion-date-picker input{position:absolute;inset:0;width:100%;height:100%;min-height:0;opacity:0;cursor:pointer}.completion-date-picker input::-webkit-calendar-picker-indicator{position:absolute;inset:0;width:100%;height:100%;margin:0;padding:0;cursor:pointer}
.event-type-order-row [data-action=deleteeventtype]{background:transparent;border:0;box-shadow:none;color:var(--muted)}.event-type-order-row [data-action=deleteeventtype]:hover{background:#8d423c40;color:var(--danger)}
.completed-tasks{margin-top:18px}.completed-tasks>summary{cursor:pointer;font-size:13px;font-weight:600}.completed-tasks[open]>summary{margin-bottom:9px}
.data-check-list{list-style:none;padding:0;margin:12px 0 0}.data-check-list>li{padding:12px 0;border-top:1px solid var(--edge)}.data-check-list>li>strong{font-size:13px}.data-check-list .actions{margin-top:8px}
#completion-undo{position:fixed;z-index:50;bottom:20px;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:12px;max-width:calc(100% - 24px);padding:10px 14px;background:var(--tile-surface);color:var(--ink);border-radius:10px;box-shadow:0 8px 28px #0005;font-size:13px}#completion-undo>span{min-width:0}#completion-undo [data-action=undocomplete]{background:var(--tint);color:var(--accent);font-weight:600;white-space:nowrap}#completion-undo [data-action=dismissundo]{background:transparent;font-size:20px;padding:2px 7px}

.device-grid>.row.inventory-item{container:stock-card / inline-size;display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:4px 10px;padding:10px 12px}
.inventory-item>.inventory-controls{grid-column:2/-1;flex-wrap:nowrap;gap:6px}
.inventory-item .inventory-actions>:is(button,.shop-link){min-height:30px;padding:4px 9px;font-size:13px;line-height:1.25;border-radius:6px;box-sizing:border-box}
.inventory-item .inventory-usage>summary{display:list-item;line-height:1.4;padding:4px 0;min-height:26px;overflow-wrap:anywhere}
@media(any-pointer:coarse){
  .inventory-item .inventory-actions>:is(button,.shop-link),.inventory-item .inventory-usage>summary{min-height:44px}
  .inventory-item .inventory-usage>summary{padding:12px 0}
}
.inventory-item .inventory-actions{display:grid;grid-template-columns:auto auto;align-items:stretch;gap:4px 0}
.inventory-actions>button{grid-column:2}
.inventory-actions>.shop-link{grid-area:2/1;margin-right:8px;justify-content:center}
.inventory-actions>.shop-link:last-child{grid-column:2;margin-right:0}
.inventory-actions>.inventory-purchase{grid-row:2}
.inventory-item>.inventory-usage,.inventory-item>.inventory-notes{grid-column:1/-1;margin:0;min-width:0}
.inventory-item .inventory-usage>summary{cursor:pointer;color:var(--muted)}
.inventory-item .usage-device-tags{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(225px,100%),1fr));align-items:stretch;gap:6px}
.inventory-item .usage-device-tags>button{text-align:left;white-space:normal;overflow-wrap:anywhere}
.inventory-usage-mobile{display:none}
@container(max-width:700px){
  .device-grid>.row.inventory-item{padding:9px 10px;column-gap:8px}
}
@container stock-card (max-width:510px){
  .inventory-item>.inventory-controls{display:contents}
  .inventory-item>.info{grid-column:1/3}
  .inventory-item .stock-edit{grid-column:3;grid-row:1;justify-self:end;padding:0 2px}
  .inventory-item .inventory-actions{grid-column:1/-1;justify-self:end}
  .inventory-item>.info>strong{font-size:16px;line-height:1.3;overflow-wrap:anywhere}
  .inventory-item>.info>.inventory-device-count,.inventory-usage-desktop{display:none}
  .inventory-usage-mobile{display:inline}
  .inventory-item .inventory-usage>summary{font-size:13px}
  .inventory-item .usage-device-tags>button{min-height:44px;font-size:13px}
}
@container stock-card (min-width:300px) and (max-width:510px){
  .inventory-item:has(>.inventory-usage:not([open])) .inventory-actions{grid-column:2/-1;grid-row:2}
  .inventory-item>.inventory-usage:not([open]){grid-column:1;grid-row:2}
}
.rule-kind-help{display:block;width:100%;max-width:none;box-sizing:border-box;grid-column:1/-1}

.rule-kind-field{margin:8px 0}.rule-kind-heading{display:flex;align-items:center;gap:6px}.rule-kind-heading>label{display:block;margin:0}.rule-kind-heading>.rule-kind-help-button{display:inline-flex;align-items:center;justify-content:center;flex:none;width:28px;min-height:28px;padding:4px;border:0;background:transparent;color:var(--accent)}.rule-kind-help-button>svg{display:block}.rule-kind-field>select{display:block;width:100%;margin-top:4px}.rule-kind-help{margin-top:8px;padding:12px;border-radius:8px;background:var(--wash);font-size:12px;line-height:1.5}.rule-kind-help dl{margin:0}.rule-kind-help dt{font-weight:650;margin-top:12px}.rule-kind-help dt:first-child{margin-top:0}.rule-kind-help dd{margin:3px 0 0;overflow-wrap:anywhere}@container(max-width:700px){.rule-kind-heading>.rule-kind-help-button{width:44px;min-height:44px}}
.rule-schedule-fields{grid-template-columns:repeat(3,minmax(0,1fr));align-items:start;gap:12px}.rule-schedule-fields>div{min-width:0}.rule-schedule-fields .rule-kind-field{min-width:0}.rule-kind-field>[data-kind]{margin:6px 0 0}.rule-schedule-fields>div[data-kind=date]>label,.rule-schedule-fields>label{min-height:calc(2.8em + 40px);justify-content:space-between}.rule-schedule-fields .rule-kind-heading{min-height:2.8em;align-items:flex-start}.rule-schedule-fields select{height:40px}.rule-schedule-fields .rule-kind-field>select{margin-top:0}.tall-textarea{min-height:144px}@container(max-width:700px){.rule-schedule-fields{grid-template-columns:minmax(0,1fr)}.rule-schedule-fields>div[data-kind=date]>label,.rule-schedule-fields>label{min-height:0;justify-content:flex-start}.rule-schedule-fields .rule-kind-heading{min-height:0}}
.battery-type-fields{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);align-items:end;margin-top:0}.battery-type-fields>label:not(.check){min-width:0;margin:8px 0}.battery-type-fields>label.check,.battery-restock-fields>label.check{flex-direction:row;justify-content:flex-start;align-items:center;align-self:end;min-height:36px;margin:8px 0;gap:8px;white-space:nowrap}.battery-type-fields>label.check>input,.battery-restock-fields>label.check>input{width:16px;min-width:16px;min-height:0;height:16px;flex:none}.battery-restock-fields{align-items:end}.battery-restock-fields>label:not(.check){font-family:inherit;font-size:inherit;line-height:inherit;white-space:normal;justify-content:flex-end}@container(max-width:700px){.battery-type-fields{grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px}.battery-type-fields>label.check{font-size:11px;min-height:44px}}
.inventory-assignment-filter{display:flex;align-items:center;flex:none;gap:8px;font-size:12px;color:var(--muted)}.inventory-assignment-filter .index-switch{margin:0;flex:none}.inventory-assignment-filter>span{white-space:nowrap}@container(max-width:700px){.inventory-assignment-filter button{min-height:44px}}
.toolbar.inventory-toolbar{flex-wrap:wrap}.toolbar.inventory-toolbar .searchbox{flex:0 1 450px;min-width:160px}#inventory-count{flex:none;white-space:nowrap} .inventory-assignment-filter{flex:0 0 auto;margin-left:0}#inventory-layout{flex:none;margin-left:14px}.inventory-view-switch{margin:0}.inventory-add-actions{gap:8px}.shop-link{display:inline-flex;align-items:center;justify-content:center;gap:5px;min-height:32px;padding:5px 9px;border-radius:6px;background:var(--wash);color:var(--accent);font-size:13px;line-height:1.25;text-decoration:none;white-space:nowrap}.shop-link:hover{background:var(--edge);text-decoration:underline;text-underline-offset:3px}.shopping-controls{flex-wrap:wrap}
@container(max-width:520px){.toolbar.inventory-toolbar{gap:8px}.toolbar.inventory-toolbar .searchbox{flex:1 1 100%;min-width:0;max-width:none}.inventory-assignment-filter{flex:0 0 auto;flex-wrap:wrap;row-gap:0;margin-left:0}#inventory-layout{margin-left:0}}
.inventory-list-group+.inventory-list-group{margin-top:20px}.inventory-list-group>h3{margin:0 0 10px}.asset-scroll.inventory-list table{min-width:540px}
.inventory-export{margin-top:16px}
.asset-scroll.inventory-list td{padding:6px 8px;vertical-align:middle}
.asset-scroll.inventory-list :is(td,th):first-child{text-align:left}
.inventory-list-stock{flex-wrap:wrap;overflow-wrap:anywhere;display:flex;align-items:baseline;justify-content:flex-start;gap:5px;font-variant-numeric:tabular-nums}.inventory-list-stock>strong{font-size:16px}.inventory-stock-low{color:var(--danger)}.inventory-list-name{font-size:13px;font-weight:600;line-height:1.5;overflow-wrap:anywhere;min-width:0;min-height:28px;padding:0;background:transparent;border:0;box-shadow:none;text-align:left;color:var(--accent);justify-self:start;border-radius:2px}.inventory-list-name:hover{background:transparent;text-decoration:underline;text-underline-offset:3px}.inventory-list-devices{font-size:12px;line-height:1.5;overflow-wrap:anywhere;min-width:0}
@container(max-width:700px){.shop-link{min-height:44px}.inventory-list-name{min-height:44px}.inventory-list-stock{flex-direction:column;gap:0;align-items:flex-start;white-space:normal;max-width:70px}.inventory-list-stock .small{font-size:10px;text-align:left}.inventory-view-switch button{min-height:44px;padding:6px 8px}}


.device-change-filter{display:flex;flex-direction:row;align-items:center;gap:8px;font-size:12px;color:var(--muted)}#manufacturerfilter{min-width:0;max-width:min(100%,240px);text-overflow:ellipsis}.device-change-filter select{min-width:130px}@container(max-width:700px){.toolbar>#categoryfilter,.toolbar>#area,.toolbar>#manufacturerfilter{max-width:100%;flex:1 1 calc(50% - 4px)}.device-change-filter{flex:1 1 100%;min-width:0}.device-change-filter select{flex:1;min-width:0}}
.header-title{gap:0}.header-title .sidebar-toggle{flex:0 0 44px;width:44px;height:44px;min-height:44px;padding:10px;box-sizing:border-box}.header-title .header-brand{display:inline-flex;align-items:center;justify-content:center;flex:none;margin-right:12px}.header-title .header-brand>svg{display:block;flex:none;width:100%;height:100%}
.walkthrough-target{position:relative!important;z-index:5!important;outline:3px solid var(--primary-color,#24788c)!important;outline-offset:4px!important;box-shadow:0 0 0 8px color-mix(in srgb,var(--primary-color,#24788c) 18%,transparent)!important}.walkthrough-card{position:fixed;z-index:20;left:50%;bottom:20px;transform:translateX(-50%);width:min(600px,calc(100vw - 24px));padding:20px 22px;border:1px solid color-mix(in srgb,var(--primary-color,#24788c) 65%,var(--divider-color,#d7e0e5));border-left:6px solid var(--primary-color,#24788c);border-radius:14px;background:linear-gradient(135deg,color-mix(in srgb,var(--primary-color,#24788c) 12%,var(--card-background-color,#fff)),var(--card-background-color,#fff) 60%);color:var(--primary-text-color,#203646);box-shadow:0 16px 44px #0009}.walkthrough-card h2{margin:8px 0;font-size:20px}.walkthrough-card p{max-width:none;font-size:15px;line-height:1.55}.walkthrough-progress{display:inline-block;padding:3px 9px;border-radius:999px;background:var(--primary-color,#24788c);color:var(--text-primary-color,#fff);font-size:12px;font-weight:650}.walkthrough-card .actions{justify-content:flex-end;margin-top:16px}.walkthrough-task-preview .footer{display:none}.walkthrough-task-preview .walkthrough-card{position:static;transform:none;width:100%;margin:18px 0 0}
header{border-bottom:1px solid var(--edge);box-shadow:none}
#mobile-filters{display:none}
@container(min-width:1151px){.task-grid>.task-tile{grid-template-columns:minmax(0,1fr) 110px auto}}
.today-task-section .sub{max-width:none;color:var(--muted)}
.today-task-section .task-tile:only-child{grid-column:1/-1}
@container(max-width:700px){
  #mobile-filters ha-icon{--mdc-icon-size:18px}
  .toolbar #mobile-filters:not([hidden]){display:inline-flex;align-items:center;gap:6px}
  #mobile-filters:not([hidden])[aria-expanded=false]~:is(#categoryfilter,#area,#manufacturerfilter,.device-change-filter,.inventory-assignment-filter){display:none}
  .toolbar .searchbox:has(+ #mobile-filters:not([hidden])){flex:1 1 150px}
  .toolbar.inventory-toolbar #inventory-layout{margin-inline-start:0}
}
header h1{font-size:22px;letter-spacing:-.45px}
h2,.task-section h2,dialog h2{font-size:17px}
h3,.task-title,.task-title .device-name,.device-card-title .device-name,.info>strong{font-size:15px}
button,input,select,textarea,dialog label,nav button{font-size:14px;font-family:inherit}
.small,.sub,.row .meta,.device-inline-status,.device-manufacturer,.tag,.task-card-note{font-size:13px}
.task-grid>.task-tile,.task-grid>.row,.device-grid>.row,.log-list>.row,.settings-card,.history-row{
  border:1px solid var(--edge);border-radius:13px;box-shadow:0 1px 3px #00000009;backdrop-filter:none
}
.today-task-section{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:4px 10px;
  background:radial-gradient(ellipse at 98% 0%,color-mix(in srgb,var(--accent) 16%,transparent),transparent 74%),var(--tint);
  border:1px solid color-mix(in srgb,var(--accent) 32%,transparent);border-radius:16px;padding:15px}
.today-task-section h2,.today-task-section p{margin:0}
.today-task-section:has(.daily-progress) h2{padding-inline-start:64px}
.today-task-section .task-grid{grid-column:1/-1;min-width:0;margin-top:10px}
.today-task-section .task-tile.today-task-selected{background:var(--tile-surface);border:1px solid var(--edge);box-shadow:none}
.today-task-selected .task-controls .task-primary{background:var(--accent);color:var(--canvas)}
.daily-progress{position:relative;padding-inline-start:64px;font-size:13px;grid-column:1;line-height:20px}
.day-ring{position:absolute;bottom:0;left:0;width:51px;height:51px;border-radius:50%;padding:4px;background:conic-gradient(var(--accent) var(--progress),var(--edge) 0)}
.day-ring b{display:grid;place-items:center;background:var(--tile-surface);height:100%;border-radius:50%;font-variant-numeric:tabular-nums}
.daily-progress progress{position:absolute;width:1px;height:1px;clip-path:inset(50%)}
.day-help{grid-column:2;grid-row:1/3}
.day-help summary{list-style:none;text-align:center;cursor:pointer;color:var(--accent);font-size:21px;min-width:42px;line-height:42px}
.day-help summary::-webkit-details-marker{display:none}
.day-help[open]{display:contents}
.day-help[open] summary{grid-column:2;grid-row:1/3}
.day-help p{grid-column:1/-1;margin-top:6px}
@media(prefers-reduced-motion:no-preference){
  #completion-undo:not([hidden]){animation:completion-in .28s ease-out}
  @keyframes completion-in{from{opacity:.4;translate:0 5px}to{opacity:1;translate:0 0}}
}
[data-tone=late]{--tone:var(--danger)}
[data-tone=today]{--tone:color-mix(in srgb,#fe8515 48%,var(--ink))}
[data-tone=soon]{--tone:color-mix(in srgb,#4198ff 56%,var(--ink))}
[data-tone=planned]{--tone:color-mix(in srgb,#4198ff 52%,var(--ink))}
[data-tone=done]{--tone:color-mix(in srgb,#1daa64 52%,var(--ink))}
.settings-metrics{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:var(--tile-gap);margin:0}
.settings-metrics>[data-tone=accent]{--tone:var(--accent)}
.settings-metrics>[data-tone=violet]{--tone:color-mix(in srgb,#9862ef 65%,var(--ink))}
.settings-metrics>button{
  display:flex;flex-direction:column-reverse;align-items:stretch;justify-content:space-between;position:relative;text-align:left;white-space:normal;color:var(--ink);min-width:0;
  padding:16px 18px;gap:6px;border:1px solid var(--edge);border-radius:13px;
  background:linear-gradient(115deg,transparent 35%,color-mix(in srgb,var(--tone) 8%,transparent)),var(--tile-surface)
}
.settings-metrics>button{cursor:grab;user-select:none;-webkit-user-select:none}
.year-chart{position:relative}
.settings-metrics>button .metric-handle,.year-chart>button.metric-handle{position:absolute;left:50%;top:0;transform:translateX(-50%);width:78px;height:24px;min-height:24px;padding:0;background:transparent;touch-action:none;display:grid;place-items:center;cursor:grab;color:var(--muted)}
.metric-handle::after{content:"";width:35px;height:5px;background:currentColor;border-radius:5px;opacity:.68}
.metric-handle:is(:hover,:focus-visible)::after,.settings-metrics>button:hover .metric-handle::after{opacity:1;background:var(--accent)}
.settings-metrics>button.moving,.year-chart.moving{opacity:.55;cursor:grabbing}
.settings-metrics>button.drop-target,.year-chart.drop-target{outline:2px dashed var(--accent);outline-offset:2px}
.metric-label{font-size:14px;line-height:1.35;font-weight:500;overflow-wrap:anywhere}
.metric-value{margin:0 42px 0 0;font-size:30px;font-weight:650;line-height:36px;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
.settings-metrics svg{position:absolute;top:16px;right:16px;width:36px;height:36px;padding:8px;border-radius:11px;color:var(--tone);background:color-mix(in srgb,currentColor 12%,transparent)}
.settings-metrics>button:is(:hover,:focus-visible,[aria-expanded=true]){border-color:var(--tone);box-shadow:inset 0 0 0 1px var(--tone)}
.metric-value.money{margin:0;padding-top:0;font-size:clamp(18px,2cqi,25px);line-height:1.3}
.metric-value.money small{display:block;color:var(--muted);font-size:12px;line-height:18px}
.settings-metrics>button:has(.money) svg{top:9px;width:28px;height:28px;padding:5px}
.metric-heading,.metric-row{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}
.metric-heading{margin-bottom:12px}
.metric-heading h2{margin:0}
.metric-row{padding:9px 0;border-top:1px solid var(--edge);overflow-wrap:anywhere}
.metric-row>div:first-child{flex:1;min-width:120px}
.metric-row>div:last-child{text-align:right;font-variant-numeric:tabular-nums}
.metric-row strong{display:block}
#metric-detail{scroll-margin-top:12px}
@container(max-width:780px){
  .settings-metrics{grid-template-columns:repeat(2,minmax(0,1fr))}
  .settings-metrics>button{padding:12px}
  .settings-metrics svg{top:12px;right:12px;width:32px;height:32px;padding:7px}
  .metric-value{font-size:25px;line-height:32px;margin-right:34px}
  .metric-label{font-size:13px}
}
.task-tile .task-deadline[data-tone],.stock-badge{
  color:var(--tone,var(--muted));background:color-mix(in srgb,currentColor 9%,transparent);
  padding:4px 8px;border-radius:8px;line-height:1.3;font-size:12px;
  width:fit-content;max-width:100%;justify-self:end;font-variant-numeric:tabular-nums
}
.task-deadline[data-tone] strong,.task-deadline[data-tone] span{color:inherit;opacity:1}
.stock-badge{display:inline-block;margin-inline-start:8px;font-weight:550;vertical-align:middle}
.device-symbol{--mdc-icon-size:19px;color:var(--accent);margin-inline-end:8px;vertical-align:middle}
.timeline .history-row{position:relative;margin-inline-start:17px}
.timeline .history-row::before,.timeline .history-row::after{content:"";position:absolute;background:var(--accent);pointer-events:none}
.timeline .history-row:not(:last-child)::before{inset-inline-start:-14px;top:21px;width:2px;height:calc(100% + var(--tile-gap) + 2px);opacity:.38}
.timeline .history-row::after{inset-inline-start:-17px;top:19px;width:8px;height:8px;border-radius:50%}
@container(max-width:1150px){.task-tile .task-deadline[data-tone]{justify-self:start}}
@container(max-width:700px){
  .today-task-section{padding:12px}
  .main button:not(.device-name),dialog button,.task-menu>summary,.history-row .history-actions button{min-height:44px}
  .task-menu>summary{min-width:44px}
  .inventory-item>.info>strong{flex-wrap:wrap}
  .task-grid>.task-tile,.record-task-list>.task-tile{grid-template-columns:minmax(0,1fr) auto;grid-template-areas:'content content' 'deadline controls';padding:12px;gap:8px}
  .task-tile .task-controls{justify-content:end}
  .task-tile .task-deadline[data-tone]{flex-wrap:wrap}
  .stock-badge{margin-block:3px}
}
.completed-tasks>.record-task-list{container-type:inline-size}
.record-task-list>.completed-task{
  grid-template-columns:minmax(0,1fr) auto;
  grid-template-areas:'content controls' 'deadline controls';
  gap:4px 14px;
}
.completed-task .task-title{font-weight:600;margin-bottom:4px}
.completed-task .task-content{align-self:end;overflow-wrap:anywhere}
.completed-task .task-deadline{
  align-self:start;flex-direction:row;align-items:baseline;flex-wrap:wrap;
  gap:0 5px;text-align:left;font-size:12px;
}
.completed-task .task-deadline strong{color:inherit;font-weight:inherit}
.completed-task .task-controls{display:grid;grid-template-columns:1fr;gap:6px}
.completed-task .task-controls button{width:100%;min-height:36px}
@container (max-width:345px){
  .record-task-list>.completed-task{grid-template-columns:minmax(0,1fr);grid-template-areas:'content' 'deadline' 'controls'}
  .completed-task .task-controls{margin-top:6px}
}
.device-symbol,.category-title{--symbol-color:color-mix(in srgb,hsl(var(--hue) 85% 61%) 64%,var(--ink))}
.device-symbol{display:inline-grid;place-items:center;background:color-mix(in srgb,var(--symbol-color) 13%,transparent);color:var(--symbol-color);width:36px;height:36px;border-radius:11px;margin:0;grid-area:icon}
.device-symbol svg{width:21px;height:21px}
:is(.task-grid,.record-task-list)>.task-tile:has(>.device-symbol){
  grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:'icon content controls' 'icon deadline controls';gap:4px 12px;padding:13px}
.task-tile:has(>.device-symbol) .task-content{align-self:end}
.task-action-text{display:block;font-size:13px;color:var(--muted);line-height:1.45}
.task-tile .task-deadline[data-tone]{align-self:start;justify-self:start;flex-direction:row;text-align:left;flex-wrap:wrap;align-items:baseline;gap:4px;font-size:12px;padding:0;background:none;min-width:0}
.task-deadline[data-tone]::before{content:'';width:6px;height:6px;background:currentColor;border-radius:50%;align-self:center}
@container(max-width:700px){
 .main:has(.task-section) .toolbar{flex-wrap:nowrap;gap:9px;margin-bottom:16px}
 .main:has(.task-section) .toolbar .searchbox{min-width:0}
 .main:has(.task-section) .toolbar select:not([hidden]){width:95px;flex:none}
}
.task-grid,.record-task-list{container-type:inline-size}
@container(max-width:460px){
 .task-tile:has(>.device-symbol) .task-controls{flex-direction:column;gap:0}
 .task-tile:has(>.device-symbol) .device-symbol{width:32px;height:32px}
 .task-tile:has(>.device-symbol) .task-primary{max-width:104px;white-space:normal;overflow-wrap:anywhere}
 :is(.task-grid,.record-task-list)>.task-tile:has(>.device-symbol){gap:4px 8px;padding:10px}
}
@container(max-width:305px){
 :is(.task-grid,.record-task-list)>.task-tile:has(>.device-symbol){grid-template-columns:auto minmax(0,1fr);grid-template-areas:'icon content' 'icon deadline' 'controls controls'}
 .task-tile:has(>.device-symbol) .task-controls{flex-direction:row;justify-content:end}
}
.device-category>.category-title{
  display:flex;align-items:center;gap:10px;margin:20px 0 12px;padding:9px 12px;
  border-inline-start:4px solid var(--symbol-color);border-radius:3px 8px 8px 3px;
  background:color-mix(in srgb,var(--symbol-color) 11%,transparent);
  color:var(--ink);font-size:16px;font-weight:700;line-height:1.35;overflow-wrap:anywhere
}
.device-category+.device-category>.category-title{margin-top:30px}
.category-title>.count-tag{flex:none;font-variant-numeric:tabular-nums;color:inherit}
.category-title::after{content:'';flex:1;border-top:1px solid color-mix(in srgb,var(--symbol-color) 52%,transparent)}
.device-grid .row[data-overdue]{border-left:3px solid var(--danger)}
.device-card-content{position:relative;padding-inline-start:47px}
.asset-inventory{min-width:0;max-width:100%}
.asset-inventory .category-title{padding:0}
.asset-inventory .category-title::after{display:none}
.asset-inventory .inventory-toggle{display:flex;align-items:center;gap:10px;width:100%;min-width:0;min-height:44px;padding:9px 12px;background:transparent;border:0;box-shadow:none;color:inherit;font:inherit;text-align:left;overflow-wrap:anywhere}
.inventory-toggle::before{content:"";flex:none;width:7px;height:7px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:rotate(-45deg)}
.inventory-toggle[aria-expanded=true]::before{transform:rotate(45deg) translate(-2px,-2px)}
.inventory-toggle::after{content:"";flex:1;border-top:1px solid color-mix(in srgb,var(--symbol-color) 52%,transparent)}
.asset-inventory .inventory-toggle:hover{background:color-mix(in srgb,var(--symbol-color) 9%,transparent)}
.category-title:has(.inventory-toggle[aria-expanded=false])+.asset-scroll{display:none}
.asset-scroll{overflow-x:auto;background:var(--card-background-color,var(--wash));border-radius:10px 10px 0 0}
.asset-scroll table{width:100%;min-width:850px;border-collapse:collapse;font-size:inherit;table-layout:fixed}
.asset-scroll th,.asset-scroll td{box-sizing:border-box;text-align:left;vertical-align:top;padding:10px 8px;overflow-wrap:anywhere;border-bottom:1px solid var(--divider-color)}
.asset-scroll th{position:relative;color:var(--muted);font-weight:600;padding-right:14px}
.group-selector{display:flex;align-items:center;flex-wrap:wrap;gap:8px;margin:12px 0 4px;color:var(--muted)}
.group-selector select{width:auto;max-width:100%}
.asset-scroll .asset-sort{background:transparent;border:0;box-shadow:none;font:inherit;color:inherit;min-height:24px;padding:0;text-align:inherit;white-space:normal;cursor:grab;touch-action:pan-y;user-select:none}
.asset-sort:hover,.asset-sort:focus-visible{color:var(--primary-color)}
.asset-scroll th.drop-target{box-shadow:inset 0 -3px var(--primary-color)}
.asset-scroll th[aria-sort=ascending] .asset-sort::after{content:" ↑"}
.asset-scroll th[aria-sort=descending] .asset-sort::after{content:" ↓"}
.asset-scroll .asset-count{text-align:center}
.asset-scroll .asset-money{text-align:right;font-variant-numeric:tabular-nums}
.asset-grip{position:absolute;right:0;top:0;height:100%;width:14px;cursor:col-resize;touch-action:none;user-select:none}
.asset-grip::after{content:'';position:absolute;inset:20% 5px 20% auto;width:2px;background:var(--divider-color);border-radius:2px}
.asset-grip:is(:hover,:focus-visible,.dragging)::after{background:var(--primary-color);width:3px}
.asset-scroll summary{cursor:pointer;font-weight:600;color:var(--primary-color)}
.asset-scroll details div{margin-top:8px}
.asset-scroll details button{display:block;text-align:left;white-space:normal;overflow-wrap:anywhere}
.asset-scroll details span,.asset-total span{font-size:.92em;color:var(--muted)}
.asset-total{display:flex;align-items:center;gap:6px 16px;flex-wrap:wrap;padding:12px;background:var(--wash);border-radius:0 0 10px 10px}
.asset-total strong:nth-of-type(2){margin-left:auto}.asset-total strong{font-variant-numeric:tabular-nums}
.asset-inventory>.asset-total{margin-top:20px;border:1px solid var(--primary-color);border-radius:10px;font-size:1.1em}
.device-switches{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;margin:16px 0 8px}
.device-switches>:is(.actions,.index-switch,.group-selector){margin:0}
.device-switches .group-selector{flex-direction:row}
.device-switches button,.toolbar :is(#logyear,[data-action=logpurchases]){box-sizing:border-box;min-height:38px;line-height:18px;padding-block:6px}
@container(max-width:700px){.device-switches button,.toolbar :is(#logyear,[data-action=logpurchases]){min-height:44px}}
.device-gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,200px),1fr));gap:14px;margin-top:16px}
.device-gallery .gallery-card{display:flex;flex-direction:column;align-items:stretch;gap:6px;padding:16px;min-width:0;border:1px solid var(--edge);border-radius:16px;background:var(--tile-surface);color:var(--ink);text-align:left;font-size:14px;line-height:1.45;white-space:normal;overflow-wrap:anywhere;hyphens:auto;box-shadow:0 2px 4px #1232}
.device-gallery .gallery-card:is(:hover,:focus-visible){border-color:var(--accent);box-shadow:0 3px 10px #1233}
/* Keep category grids aligned, including groups with just one item.
   At 2160px, at most five 390px cards or ten 200px photos fit. */
.main > :is(#body,.toolbar,#notice){max-width:var(--panel-width,1280px)}
.main:has(:is(.task-section,.device-grid,.type-list,.device-gallery)){--panel-width:2160px}
.task-section .task-grid,.device-grid,.type-list{
  display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,390px),1fr));
  gap:var(--tile-gap);align-items:start
}
.task-section[data-tour-target="tasks-list"] .task-grid{grid-auto-rows:1fr;align-items:stretch}
.device-grid>.row,.task-section .task-grid>.row{margin:0;min-width:0;overflow-wrap:anywhere}
.task-section .task-grid>.row:has(.shopping-controls){flex-wrap:wrap}
.type-list .type-card{display:grid;grid-template-columns:54px minmax(0,1fr) auto;align-items:center;gap:4px 10px;padding:10px;background:var(--tile-surface);border:1px solid var(--edge);border-radius:12px;overflow-wrap:anywhere;min-width:0}
.type-list .gallery-image{grid-area:1/1/3/2;height:54px;padding:4px}
.type-list .gallery-image .record-photo{height:46px;min-width:0}
.type-list .type-card strong{grid-column:2/-1;margin:0;align-self:end}
.type-list .type-card .sub{grid-column:2/-1;align-self:start}
.type-list details{grid-area:3/1/4/3;min-width:0}
.type-list .type-card>button[data-action="edittype"]{grid-area:3/3/4/4;margin:0}
.type-card details{margin:6px 0}
.type-card summary{color:var(--accent);cursor:pointer;font-weight:600;padding:6px 10px;border-radius:8px;background:color-mix(in srgb,var(--accent) 10%,transparent);width:fit-content}
dialog:has(.edit-heading){padding-top:0}
.edit-heading{position:sticky;top:0;z-index:5;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px 12px;padding:14px 0;margin-bottom:16px;background:var(--tile-surface);border-bottom:1px solid var(--edge)}
dialog .edit-heading h2{margin:0;min-width:0}
.edit-heading .errors{flex-basis:100%;margin:0;overflow-wrap:anywhere}
.edit-heading .errors:empty{display:none}
.edit-controls{display:flex;gap:8px;flex-wrap:wrap;margin-inline-start:auto}
dialog:has(.edit-heading) :is(input,select,textarea,button){scroll-margin-top:110px}
.directory-intro,.device-mode-hint{max-width:none}
.directory-intro{margin:0 0 16px;color:var(--muted);line-height:1.5}
.device-form-section{border:1px solid var(--edge);border-radius:14px;padding:14px;margin:16px 0;min-width:0}
.device-options{display:flex;flex-wrap:wrap;gap:10px 18px;margin:10px 0}
.device-options label.check{align-items:flex-start;gap:8px;margin:0;min-width:0}
.device-options label.check:first-child{flex:1 1 240px}
.device-options input[type="checkbox"]{flex:none;font:inherit;width:1em;height:1em;min-height:0;padding:0;margin:calc((1lh - 1em)/2) 0 0}
.device-form-section legend{padding:0 6px;font-size:16px;font-weight:600}
.device-form-section p{margin:4px 0 10px}
.device-form-section [data-type-info]:empty{display:none}
.model-impact{padding:10px 12px;background:color-mix(in srgb,var(--accent) 10%,transparent);border-radius:8px;font-weight:600;line-height:1.5}
.type-card details button{white-space:normal;overflow-wrap:anywhere;display:block;text-align:left;margin:4px 0;width:100%}
.type-card>button[data-action="edittype"]{margin-top:auto}
button.gallery-image{cursor:zoom-in;min-width:0;width:100%}
button.gallery-image:is(:hover,:focus-visible){outline:2px solid var(--accent)}
.type-master{min-width:0;border:0;padding:0;margin:10px 0 0}
.type-master[hidden]{display:none}
.gallery-details{color:var(--muted)}
.device-info-link{position:relative;color:inherit;text-decoration:underline;text-underline-offset:3px;font-weight:600}
.device-info-link:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.gallery-record strong button{background:transparent;padding:0;min-height:0;font:inherit;text-align:inherit;white-space:normal;overflow-wrap:anywhere}
.gallery-record strong button:hover{text-decoration:underline;text-underline-offset:3px}
.gallery-card strong{font-size:17px;line-height:1.35;margin-top:5px}
.gallery-image{display:grid;place-items:center;height:165px;border-radius:10px;padding:12px;box-sizing:border-box}
.gallery-image .record-photo{width:100%;height:141px;object-fit:contain;background:transparent}
:is(.gallery-image,.record-image[data-tone],.photo-preview,.list-image){background:color-mix(in srgb,var(--ink) 16%,var(--tile-surface))}
:is(.gallery-image,.record-image,.photo-preview,.list-image)[data-tone="light"]{background:#fff}
.gallery-status{color:var(--muted);margin-top:auto;padding-top:8px}
@container(max-width:540px){
  .device-gallery{grid-template-columns:repeat(auto-fill,minmax(min(100%,165px),1fr));gap:10px}
  .device-gallery .gallery-card{padding:10px;font-size:13px}
  .gallery-card strong{font-size:15px}
  .gallery-image{height:120px}
  .gallery-image .record-photo{height:96px}
}
.device-card-title .list-image{width:36px;height:36px;border-radius:8px;padding:0;cursor:zoom-in}
.list-image .record-photo{width:100%;height:100%;border-radius:inherit;background:transparent}
.device-card-title :is(.device-symbol,.list-image){position:absolute;left:0;top:50%;transform:translateY(-50%)}
.battery-meter{position:relative;display:inline-block;background:var(--edge);border-radius:6px}
.battery-meter{width:25px;height:11px;margin:0 7px 0 4px;vertical-align:middle;border:1px solid var(--muted);border-radius:3px}
.battery-meter:after{content:'';position:absolute;right:-4px;top:2px;width:2px;height:5px;background:var(--muted)}
.battery-meter:before{content:'';display:block;height:100%;border-radius:inherit;background:var(--tone);width:var(--level)}
.record-photo{display:block;object-fit:contain;border-radius:12px;background:var(--wash)}
.photo-field{grid-column:1/-1;display:flex;align-items:center;flex-wrap:wrap;gap:10px}
.photo-gallery{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,14em),1fr));gap:12px;margin-top:16px}
.photo-gallery figure{position:relative;margin:0;text-align:center}
.photo-gallery figcaption{text-wrap:balance;hyphens:auto;overflow-wrap:anywhere}
.type-photos{margin-top:12px}
.type-photos summary{cursor:pointer;color:var(--accent);font-weight:600}
.type-photos .tag{margin-inline-start:6px}
.photo-gallery button{padding:0;background:transparent;cursor:zoom-in;margin-bottom:6px}
.photo-gallery button:hover{outline:2px solid var(--accent)}
.photo-preview .record-photo{width:100%;height:min(48dvh,480px);padding:12px;box-sizing:border-box;background:transparent}
.photo-preview{border-radius:12px;overflow-wrap:anywhere}
dialog .footer .photo-remove{margin-inline-end:auto;color:var(--danger)}
.photo-field .photo-drop{display:grid;gap:6px;width:100%;padding:14px;box-sizing:border-box;border:2px dashed var(--divider-color,#888);border-radius:12px;cursor:pointer}
.photo-drop.drag-over,.photo-drop:focus-within{border-color:var(--primary-color);background:color-mix(in srgb,var(--primary-color) 10%,transparent)}
.photo-field [data-photo-preview] img{width:96px;height:96px;object-fit:contain;border-radius:10px}
.photo-field label{min-width:0;max-width:100%}
.stock-symbol,.event-symbol{display:inline-grid;place-items:center;vertical-align:middle;border-radius:10px;background:color-mix(in srgb,currentColor 12%,var(--tile-surface));color:var(--tone,var(--accent));width:32px;height:32px;flex:none}
.stock-symbol{margin-right:7px;color:color-mix(in srgb,#9862ef 61%,var(--ink))}
.inventory-item>.info>strong{display:flex;align-items:center;flex-wrap:wrap;row-gap:5px}
.inventory-item:has([data-tone=late]){border-left:3px solid var(--danger)}
.inventory-item:has([data-tone=today]){border-left:3px solid var(--warning-color,#ee9c41)}
.event-symbol[data-tone=violet]{--tone:color-mix(in srgb,#9862ef 65%,var(--ink))}
.log-list>.log-entry{display:grid;grid-template-columns:76px minmax(0,1fr) auto;align-items:start;position:relative;margin-left:44px}
.log-list>.log-entry:has(+.log-entry):before{content:'';position:absolute;left:-29px;top:30px;height:calc(100% + var(--tile-gap) + 2px);width:2px;background:var(--edge)}
.event-symbol{position:absolute;left:-44px;top:12px}
.log-cost{font-variant-numeric:tabular-nums;color:var(--ink);text-align:right}
.year-chart{min-width:0}
.annual-scroll{overflow-x:auto;padding-bottom:6px}
.annual-lines{position:relative;height:136px;margin:8px 0;background:repeating-linear-gradient(to bottom,transparent 0 29px,var(--edge) 29px 30px) 0 9px}
.annual-lines::before{content:"";position:absolute;inset:var(--zero) 0 auto;border-top:1px solid var(--muted)}
.annual-lines>div{color:var(--series,var(--accent))}
.annual-lines svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.annual-lines i{position:absolute;transform:translate(-50%,-50%);width:8px;height:8px;border-radius:50%;background:currentColor}
.annual-lines .series-1 polyline{stroke-dasharray:6 4}
.annual-lines .series-1 i{border-radius:1px;width:6px;height:6px}
.year-chart .annual-scroll ol{gap:0}
.year-chart .annual-scroll li{justify-content:start;font-variant-numeric:tabular-nums}
.year-chart .metric-heading{margin-bottom:14px;flex-wrap:wrap}
.year-chart h2{font-size:15px;margin:0}
.year-chart select{width:auto;min-width:94px;margin-left:auto}
.cost-legend{display:flex;gap:8px 24px;flex-wrap:wrap;margin-bottom:18px;font-size:13px}
.cost-chart .series-0{--series:var(--accent)}
.cost-chart .series-1{--series:#a67cdf}
.cost-legend span::before,.cost-chart b::before{content:'';display:inline-block;width:.62em;height:.62em;margin-right:.34em;border-radius:2px;background:var(--series)}
.cost-chart .cost-bars{display:flex;align-items:end;justify-content:center;gap:3px;height:90px;width:100%}
.cost-bars i{background:var(--series);width:min(36%,24px);border-radius:4px 4px 0 0}
.cost-chart b{font-variant-numeric:tabular-nums}
.year-chart ol{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:5px;list-style:none;padding:0;margin:0}
.year-chart li{display:flex;flex-direction:column;align-items:center;justify-content:end;gap:5px;font-size:12px;color:var(--muted)}
.year-chart b{font-weight:550;color:var(--ink)}
.year-chart li span{background:linear-gradient(var(--accent),color-mix(in srgb,var(--accent) 55%,transparent));width:min(75%,36px);border-radius:5px 5px 1px 1px}
@container(max-width:1050px){.cost-chart ol{grid-template-columns:repeat(6,minmax(0,1fr));row-gap:16px}}
@container(max-width:700px){
  .log-list>.log-entry{grid-template-columns:minmax(0,1fr) auto;padding:11px;gap:5px 8px}
  .log-entry .info{grid-row:2;grid-column:1/-1}
  .log-entry .log-date{display:flex;gap:6px;flex-wrap:wrap;align-items:baseline}
  .log-entry .log-cost{grid-column:2;grid-row:1;font-size:12px}
  .device-card-heading{gap:5px}
  .device-card-content{padding-inline-start:39px}
  .device-card-title :is(.device-symbol,.list-image){width:32px;height:32px;top:0;transform:none}
  .inventory-item>.info>strong{padding-bottom:0}
  .year-chart ol{grid-template-columns:repeat(6,minmax(0,1fr));row-gap:14px}
}
@container(max-width:580px){.cost-chart ol{grid-template-columns:repeat(3,minmax(0,1fr))}}
.main:has(.device-summary) .toolbar{display:none}
.main .record-back{display:flex;align-items:center;gap:10px;color:var(--accent);background:transparent;padding-inline:0;margin-bottom:12px;font-size:14px}
.record-back:before{content:'‹';font-size:21px}
article.device-summary{display:block;margin:0;border:1px solid color-mix(in srgb,var(--accent) 58%,var(--tile-surface));border-radius:17px;padding:0;line-height:1.45;color:var(--ink);font-size:14px;overflow-wrap:anywhere}
.record-identity{display:grid;grid-template-columns:clamp(168px,21%,240px) minmax(0,1fr);gap:16px 32px;padding:24px;align-items:center}
.record-image{display:grid;grid-template:100% / 100%;place-items:center;background:color-mix(in srgb,var(--canvas) 72%,transparent);border-radius:12px;align-self:center;aspect-ratio:1.08;width:100%;overflow:hidden}
button.record-image{padding:0;border:0;cursor:zoom-in}
button.record-image:focus-visible{outline:2px solid var(--primary-color);outline-offset:2px}
.record-image .record-photo{width:100%;height:100%;min-height:0;object-fit:contain}
.record-image[data-tone] .record-photo{background:transparent}
.record-image .device-symbol{grid-area:auto;width:100%;height:100%;--mdc-icon-size:78px}
.record-image svg{width:42%;height:auto}
.record-data{display:grid;gap:16px;min-width:0}
.record-heading{display:flex;align-items:center;justify-content:space-between;gap:12px;min-width:0}
.record-heading>:first-child{min-width:0}
.record-heading>button,.record-tools{flex:none}
.record-heading h2{font-size:clamp(22px,3cqi,31px);letter-spacing:-.7px;margin:0;line-height:1.2}
.device-summary dl{margin:0;display:grid;grid-template-columns:repeat(auto-fit,minmax(min(145px,100%),1fr));gap:16px}
.device-summary dt{color:var(--muted);font-size:13px}
.device-summary dd{margin:3px 0 0;font-weight:550;font-size:15px}
.device-summary .battery-level{font-size:inherit;padding:0;background:transparent}
.device-summary .wide{grid-column:1/-1}
.device-summary :is(.device-notes,.device-relations){margin:0 24px 18px;padding:0;box-shadow:none;background:none}
.record-links,.record-tools{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.record-links:not(:has(*)){display:none}
.record-tools{flex-wrap:nowrap}
.record-model{margin:0 24px;padding:14px 0 18px;border-top:1px solid var(--edge);display:grid;gap:12px}
.record-model h3{color:var(--accent);font-size:19px;margin:0}
.record-model .device-notes,.record-model .device-notes p{margin:0}
.record-actions{display:flex;align-items:center;gap:9px;padding:14px 24px;border-top:1px solid var(--edge);border-radius:0 0 17px 17px;background:color-mix(in srgb,var(--canvas) 35%,transparent)}
.record-actions button,.record-tools>button,.record-heading>button,.record-menu summary{min-height:40px;font-size:14px}
.record-tools>.record-menu>summary{background:var(--wash);width:40px;min-height:40px}
.record-actions>[data-action=newrule]{background:var(--accent);color:var(--canvas);font-weight:650}
.record-actions>[data-action=newrule]:before{content:'＋ ';font-weight:600}
.record-menu .task-menu-actions{min-width:min(220px,70vw);z-index:25}
.record-menu .task-menu-actions button{font-size:14px}
.record-menu .task-menu-actions button:hover{background:var(--wash)}
.timeline .history-row:has(.record-menu[open]){z-index:24;overflow:visible}
.split.record-layout{grid-template-columns:minmax(0,2fr) minmax(0,3fr);gap:28px}
.record-layout h2{font-size:18px;margin:26px 0 12px}
.record-layout .history-heading{display:flex;align-items:baseline;flex-wrap:wrap;gap:5px 18px;margin:26px 0 12px}
.record-layout .history-heading h2{margin:0;margin-inline-end:auto}
.history-heading span{font-size:13px;color:var(--muted);white-space:nowrap}
.history-heading strong{color:var(--ink);font-variant-numeric:tabular-nums}
.record-layout .history-row{grid-template-columns:75px minmax(0,1fr) auto;align-items:center;gap:2px 10px;padding:12px 14px}
.record-layout .history-date{grid-column:1;grid-row:1/3;color:var(--muted);font-size:13px}
.record-layout .history-text{grid-column:2;grid-row:2;font-size:14px}
.record-layout :is(.history-note,.history-detail){font-size:14px}
.record-layout .history-row>.tag{grid-column:2;grid-row:1;justify-self:start;padding:0;background:none;font-size:12px}
.record-layout .history-text.history-single{grid-row:1/3;font-size:13px;line-height:1.5;color:var(--muted)}
.history-row>.record-menu{grid-column:3;grid-row:1/3}
.record-task-list>.task-tile:not(.completed-task){grid-template-columns:minmax(0,1fr) auto;grid-template-areas:'content controls' 'deadline controls';gap:4px 9px}
.record-task-list .task-action-text{font-size:15px;color:var(--ink);font-weight:650;overflow-wrap:anywhere}
.record-task-list .task-content{align-self:end}
@container(max-width:940px){
  .split.record-layout{grid-template-columns:1fr;gap:0}
}
@container(max-width:700px){
  .record-identity{grid-template-columns:26% minmax(0,1fr);padding:16px;gap:14px}
  .record-data{display:contents}
  .record-identity .record-heading{grid-column:1/-1;grid-row:1}
  .record-image{grid-row:2;grid-column:1}
  .record-identity:has(dl) .record-links{grid-column:1/-1}
  .record-identity:not(:has(dl,.record-links>*)) .record-image{grid-column:1/-1;width:26%;justify-self:center}
  .record-image .device-symbol{--mdc-icon-size:38px}
  .record-heading{gap:8px}
  .record-heading button{font-size:13px;padding-inline:8px}
  .record-heading h2{font-size:20px}
  .device-summary dl{grid-template-columns:repeat(2,minmax(0,1fr));gap:13px}
  .device-summary dd{font-size:14px}
  .record-model{margin:0 16px;padding:12px 0}
  .record-actions{padding:10px;gap:6px;flex-wrap:wrap}
  .record-actions>button{padding:7px;font-size:13px;min-width:0;white-space:normal}
  .device-summary > :is(.device-notes,.device-relations){margin:0 16px 14px}
  .record-layout .history-row{grid-template-columns:59px minmax(0,1fr) auto;padding:10px;gap:3px 6px}
  .record-layout .history-date{font-size:12px}
}
</style>`;}
  draw(){
    if(!this.data)return;this.categoryFilter=this.resolveCategory(this.categoryFilter);this.syncLogYearFilter();
    const root=this.shadowRoot;
    root.innerHTML=`${this.panelStyles()}<header><div class="header-title"><button class="sidebar-toggle" ${this.needsSidebarToggle()?'':'hidden'} data-action="sidebarmenu" type="button" aria-label="Home-Assistant-Navigation öffnen" title="Home-Assistant-Navigation öffnen"><svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M3 6h18M3 12h18M3 18h18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button><span class="header-brand"><svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" aria-hidden="true" focusable="false" viewBox="0 0 256 256">
 <rect x="12" y="12" width="232" height="232" rx="56" fill="#147d8b"/>
 <path d="m166 85-38-33-64 55v86h128v-46" fill="none" stroke="#fff" stroke-width="20" stroke-linecap="round" stroke-linejoin="round"/>
 <path d="m192 94 14 8v16l-14 8-14-8v-16Z" fill="#fff"/>
</svg>
</span><h1>Wartungs-Manager</h1></div><nav>${[['tasks','Aufgaben'],['devices','Geräte'],['types','Gerätemodelle'],['batteries','Verbrauchsmaterial'],['analysis','Analyse'],['log','Log'],['settings','Einstellungen']].map(([id,label])=>this.tabButton(id,label)).join('')}</nav></header><div class="main"><div id="notice" role="status" aria-live="polite"></div><div class="toolbar${this.tab==='batteries'?' inventory-toolbar':''}" ${['tasks','devices','types','batteries','log'].includes(this.tab)?'':'hidden'}><div class="searchbox"><input id="search" type="search" aria-label="Suchen" placeholder="${this.tab==='types'?'Gerätemodell suchen':this.tab==='batteries'?'Verbrauchsmaterial suchen':this.tab==='log'?'Log durchsuchen':'Gerät oder Aufgabe suchen'}" value="${E(this.searchQuery())}"><button data-action="clearsearch" id="clearsearch" type="button" aria-label="Suchbegriff löschen" title="Suchbegriff löschen" ${(this.searchQuery())?'':'hidden'}>×</button></div><button id="mobile-filters" type="button" ${['devices','batteries'].includes(this.tab)?'':'hidden'} aria-expanded="${!!(this.tab==='devices'?(this.categoryFilter||this.area||this.deviceManufacturer||this.deviceChangePeriod!=='all'):this.inventoryAssignment!=='all')}" aria-controls="${this.tab==='devices'?'categoryfilter area devicechanges':'inventory-assignment'}"><ha-icon icon="mdi:filter-variant" aria-hidden="true"></ha-icon>${this.language()==='fr'?'Filtres':this.language()==='en'?'Filters':'Filter'}</button><span id="inventory-count" class="small sub" role="status" aria-live="polite" ${this.tab==='batteries'?'':'hidden'}></span><div class="inventory-assignment-filter" ${this.tab==='batteries'?'':'hidden'}><span id="inventory-assignment-label">Gerätezuordnung:</span><div id="inventory-assignment" class="index-switch" role="group" aria-labelledby="inventory-assignment-label">${[['all','Alle'],['with','mit'],['without','ohne']].map(([mode,label])=>this.button('inventoryassignment',label,mode,'type="button" aria-pressed="'+((this.inventoryAssignment||'all')===mode)+'"')).join('')}</div></div><div id="inventory-layout" class="index-switch inventory-view-switch" role="group" aria-label="Darstellung" ${this.tab==='batteries'?'':'hidden'}>${this.button('inventorylayout','Kacheln','cards','aria-pressed="'+(this.inventoryLayout!=='list')+'"')}${this.button('inventorylayout','Inventar','list','aria-pressed="'+(this.inventoryLayout==='list')+'"')}</div><select id="logyear" aria-label="Jahr filtern" ${this.tab==='log'?'':'hidden'}>${this.logYearOptions().map(([year,label])=>`<option value="${E(year)}" ${year===(this.logYearFilter||'')?'selected':''}>${E(label)}</option>`).join('')}</select>${this.tab==='log'?this.button('logpurchases',this.includePurchases?'Käufe ausblenden':'Käufe anzeigen','',`aria-pressed="${!!this.includePurchases}"`):''}<select id="taskperiod" aria-label="Zeitraum" title="Jetzt: fällige Aufgaben bis heute · Bald: morgen bis einschließlich in 14 Tagen · Ohne: Aufgaben ohne Fälligkeitsdatum · Alle: alle offenen Aufgaben" ${this.tab==='tasks'?'':'hidden'}>${[['now','Jetzt'],['soon','Bald'],['without','Ohne Fälligkeit'],['all','Alle']].map(([value,label])=>`<option value="${value}" ${this.taskPeriod===value?'selected':''}>${E(this.filterLabel(label))}</option>`).join('')}</select>${this.tab==='types'?`<select id="typecategory" aria-label="Kategorie filtern">${this.typeFilterOptions()}</select>${this.manufacturerFilter()}${this.typeMissingFilter()}`:''}<select id="categoryfilter" aria-label="Kategorie filtern" ${this.tab==='devices'?'':'hidden'}><option value="">Alle Kategorien</option>${this.filterCategories(Object.values(this.data.devices)).map(category=>`<option value="${E(category)}" ${this.categoryFilter===category?'selected':''}>${E(this.filterLabel(category))}</option>`).join('')}</select><select id="area" aria-label="Bereich" ${this.tab==='devices'?'':'hidden'}><option value="">Alle Bereiche</option>${this.areaOptions().map(([value,label])=>`<option value="${E(value)}" ${value===this.area?'selected':''}>${E(label)}</option>`).join('')}</select>${this.tab==='devices'?this.manufacturerFilter():''}<label class="device-change-filter" ${this.tab==='devices'?'':'hidden'}><select id="devicechanges" aria-label="Änderungen am Gerät" title="Erfassungen oder Änderungen an Gerätedaten, keine Aufgaben oder Historie. Woche: vergangene 7 Tage, Monat: vergangene 30 Tage einschliesslich heute.">${[['all','Alle Anpassungen'],['today','Anpassungen von heute'],['yesterday','Anpassungen von gestern'],['week','Anpassungen von letzter Woche'],['month','Anpassungen von letztem Monat']].map(([value,label])=>`<option value="${value}" ${(this.deviceChangePeriod||'all')===value?'selected':''}>${label}</option>`).join('')}</select></label></div><div id="body"></div></div><div id="completion-undo" role="status" aria-live="polite" hidden></div><dialog aria-label="Bearbeiten"></dialog>`;
    root.addEventListener('click',this.onClick ||= event=>{const b=event.target.closest('button[data-action]');for(const menu of root.querySelectorAll('.task-menu[open]'))if(b||!menu.contains(event.target))menu.open=false;if(b)this.act(b.dataset.action,b.dataset.id).catch(e=>this.notice(errorMessage(e),true));});root.addEventListener('keydown',this.onMenuKey ||= event=>{if(event.key==='Escape'){const menu=root.querySelector('.task-menu[open]');if(menu){menu.open=false;menu.querySelector('summary').focus();event.preventDefault();}}});
    root.addEventListener('click',this.onTodayTaskClick ||= event=>{const tile=event.target.closest('[data-today-task-toggle]');if(!tile||event.target.closest('button,a,input,select,textarea,summary,details'))return;this.toggleTodayTask(tile.dataset.todayTaskToggle);});root.addEventListener('keydown',this.onTodayTaskKey ||= event=>{if(!['Enter',' '].includes(event.key))return;const tile=event.target.closest('[data-today-task-toggle]');if(!tile||event.target!==tile)return;event.preventDefault();this.toggleTodayTask(tile.dataset.todayTaskToggle);});
    const filters=root.querySelector('#mobile-filters');
    if(filters)filters.onclick=()=>filters.setAttribute('aria-expanded',String(filters.getAttribute('aria-expanded')!=='true'));
    root.querySelector('#search').oninput=e=>this.filterChanged(this.searchKey(),e.target.value);for(const [id,key] of [['manufacturerfilter',this.tab==='types'?'typeManufacturer':'deviceManufacturer'],['typecategory','typeCategory'],['typemissing','typeMissing'],['categoryfilter','categoryFilter'],['area','area'],['devicechanges','deviceChangePeriod'],['taskperiod','taskPeriod'],['logyear','logYearFilter']]){const select=root.querySelector('#'+id);if(select)select.oninput=select.onchange=e=>this.filterChanged(key,e.target.value);}this.body();this.renderCompletionUndo();this.renderWalkthrough();this.translateTree(root);this.uiLanguage=this.language();root.addEventListener('focusout',this.onBackgroundFocusOut ||= ()=>this.scheduleBackgroundFlush());
  }
  searchKey(){return this.tab==='types'?'typeQuery':this.tab==='tasks'?'taskQuery':this.tab==='log'?'logQuery':this.tab==='batteries'?'inventoryQuery':'query';}
  searchQuery(){return this[this.searchKey()]||'';}
  searchWordsMatch(query,values){const text=searchText(values.filter(Boolean).join(' '));return searchText(query).split(' ').every(word=>text.includes(word));}
  taskMatches(v,ignorePeriod=false){
    const device=this.data.devices[v.device_id]||{},rule=this.data.rules[v.rule_id]||{};
    if(!this.searchWordsMatch(this.taskQuery,[device.name,v.device_name,v.name,rule.name,this.taskBatteryDetail(v)]))return false;
    if(ignorePeriod)return true;
    if(this.taskPeriod==='all')return true;
    const date=v.due;
    if(this.taskPeriod==='without')return !date;
    if(!date)return false;
    const today=this.data.today,limit=new Date(today+'T12:00:00Z');limit.setUTCDate(limit.getUTCDate()+UI_UPCOMING_DAYS);const end=limit.toISOString().slice(0,10);
    if(this.taskPeriod==='soon')return date>today&&date<=end;
    return date<=today;
  }
  taskSort(a,b){
    const dueA=a.due||'9999-12-31',dueB=b.due||'9999-12-31';
    const categories=this.categories(),deviceA=this.data.devices[a.device_id]||{},deviceB=this.data.devices[b.device_id]||{};
    const categoryA=this.category(deviceA),categoryB=this.category(deviceB);
    return dueA.localeCompare(dueB)
      ||(categories.indexOf(categoryA)<0?categories.length:categories.indexOf(categoryA))-(categories.indexOf(categoryB)<0?categories.length:categories.indexOf(categoryB))
      ||categoryA.localeCompare(categoryB,'de')
      ||(deviceA.name||a.device_name||'').localeCompare(deviceB.name||b.device_name||'','de');
  }
  taskGroup(v){
    if(v.status==='on_demand')return 'on_demand';
    const date=v.due;if(date){if(date<=this.data.today)return 'now';const limit=new Date(this.data.today+'T12:00:00Z');limit.setUTCDate(limit.getUTCDate()+UI_UPCOMING_DAYS);return date<=limit.toISOString().slice(0,10)?'soon':'planned';}
    return v.status==='soon'?'soon':v.status==='scheduled'?'planned':'now';
  }
  dailyProgress(){
    const plan=this.data.today_tasks;
    if(!plan||plan.date!==this.data.today)return '';
    const done=Object.keys(plan.completed||{}).length,total=done+this.todayTaskIds().size;
    if(!total)return '';
    const remaining=total-done;
    const text=remaining>1?remaining+' '+this.tr('Aufgaben übrig'):this.tr(remaining?'Eine Aufgabe übrig':'Alles erledigt');
    return `<div class="daily-progress"><span class="day-ring" style="--progress:${100*done/total}%" aria-hidden="true"><b>${done}/${total}</b></span><span>${E(text)}</span><progress value="${done}" max="${total}" aria-label="${E(this.tr('Erledigt heute'))}"></progress></div>`;
  }
  todayTaskId(v){return v.rule_id||'battery:'+v.device_id;}
  todayTaskIds(){return new Set(this.data?.today_tasks?.date===this.data?.today?this.data.today_tasks.rule_ids||[]:[]);}
  async toggleTodayTask(id){
    if(this.pending)return;
    const ids=this.todayTaskIds();if(ids.has(id))ids.delete(id);else ids.add(id);
    this.pending=true;
    try{await this.api('set_today_tasks',{revision:this.data.revision,date:this.data.today,rule_ids:[...ids]});this.data=await this.api('get');this.body();}
    catch(error){try{this.data=await this.api('get');this.body();}catch{}this.notice(errorMessage(error),true);}
    finally{this.pending=false;}
  }
  deviceMaterials(device){
    const ids=new Set();for(const material of Object.values(this.data.settings?.consumables||{}))if((material.device_ids||[]).includes(device.id))ids.add(material.id);
    for(const rule of Object.values(this.data.rules||{}))if(rule.device_id===device.id&&!rule.deleted_at)for(const link of [rule.consumable,...Object.values(rule.consumables_by_step||{})])if(link?.kind==='material')ids.add(link.id);
    return [...ids].map(id=>this.data.settings?.consumables?.[id]).filter(Boolean).sort((a,b)=>a.name.localeCompare(b.name,'de',{sensitivity:'base',numeric:true}));
  }
  deviceMaterialText(device){const names=this.deviceMaterials(device).map(material=>material.name);return names.length?this.tr('Verbrauchsmaterial:')+' '+names.join(', '):'';}
  shoppingNotes(item){return [...new Set([item.notes,item.battery_type?this.data.settings?.battery_notes?.[item.battery_type]:this.data.settings?.consumables?.[item.consumable_id]?.notes].filter(note=>typeof note==='string'&&note.trim()))].join('\n\n');}
  shoppingRow(x){return `<div class="row"><div class="info"><strong>${E(x.name)}</strong>${x.battery_type?`<div class="meta">Vorrat: ${E(x.quantity_remaining??0)} Stück</div>`:''}${this.shoppingNotes(x)?`<p class="small sub shopping-notes" style="white-space:pre-wrap;overflow-wrap:anywhere">${E(this.shoppingNotes(x))}</p>`:''}</div>${x.requested_quantity?`<span class="small sub">${E(x.requested_quantity)} ${E(x.requested_unit||'Stück')}</span>`:''}<div class="task-controls shopping-controls">${this.shopLink(this.shoppingShopUrl(x),x.name)}${this.button('bought','Eingekauft',x.id)}<details class="task-menu"><summary aria-label="${E('Weitere Aktionen für '+x.name)}" title="Weitere Aktionen">⋯</summary><div class="task-menu-actions" role="group" aria-label="Weitere Aktionen">${this.button('editshopping','Bearbeiten',x.id)}${this.button('deleteshopping','Entfernen',x.id)}</div></details></div></div>`;}
  shoppingMatches(item){
    const devices=Object.values(this.data.devices).filter(device=>!device.deleted_at&&(item.battery_type&&device.battery_type===item.battery_type||item.consumable_id&&this.deviceMaterials(device).some(material=>material.id===item.consumable_id)||(this.data.settings?.battery_device_links?.[item.battery_type]||[]).includes(device.id)));
    return this.searchWordsMatch(this.taskQuery,[item.name,item.battery_type,...devices.map(device=>device.name)]);
  }
  filterChanged(key,value){if(this[key]===value)return;this[key]=value;if(this.tab==='devices')this.selected=null;const clear=this.shadowRoot.querySelector('#clearsearch');if(clear)clear.hidden=!(this.searchQuery());this.body();}
  matches(d,text=''){const model=this.data.device_types?.[d.device_type_id];const haystack=searchText(`${d.name} ${text} ${this.data.device_types?.[d.device_type_id]?.name||''} ${model?.manufacturer||d.manufacturer||''} ${model?.model||d.model||''} ${d.battery_type||''}`);if(this.tab!=='devices')return true;return (this.matchesManufacturer(d,this.deviceManufacturer)&&(!this.categoryFilter||this.category(d)===this.categoryFilter))&&(!this.area||(this.area==='__unassigned__'?!d.area?.trim():searchText(d.area)===searchText(this.area)))&&searchText(this.query).split(' ').every(word=>haystack.includes(word))&&this.deviceChangeMatches(d);}
  ruleMaterialLink(r){const step=r.kind==='rotation'&&r.steps?.length?r.steps[(r.rotation_step||0)%r.steps.length]:null;return step&&Object.hasOwn(r.consumables_by_step||{},step)?r.consumables_by_step[step]:r.consumable;}
  taskBatteryDetail(v){
    const r=this.data.rules[v.rule_id]||{},d=this.data.devices[v.device_id]||{};
    const link=this.ruleMaterialLink(r);
    if(!v.automatic_battery&&link?.kind!=='battery'&&!/batterie|lithium/i.test(v.name))return '';
    const raw=String(d.battery_type||''),type=link?.kind==='battery'?link.id:batteryType(raw);
    const quantity=d.battery_quantity??(raw.match(/^(\d+)\s*[×x]/)?.[1])??(type?1:null);
    return (quantity?quantity+' × ':'')+(type||'Batterietyp offen');
  }
  batteryWarning(v){
    const device=this.data.devices[v.device_id],rule=this.data.rules[v.rule_id]||{};
    const change=/wechsel|ersetzen|austausch|erneuern/i.test(v.name||rule.name||'');
    const battery=/batterie|lithium/i.test(v.name||rule.name||'')||rule.consumable?.kind==='battery';
    if(!device||device.deleted_at||device.in_storage||this.archived(device)||device.battery_alert_enabled===false||(!v.automatic_battery&&!(change&&battery)))return null;
    const state=this.batteryState(device);if(!state.low)return null;
    const threshold=this.batteryThreshold();
    return {text:`${state.value} % · ${this.batteryThresholdLabel(threshold)}`,title:threshold.valid?`Warnschwelle aus ${threshold.entity}. Die Warnung gilt strikt unter diesem Wert.`:`${threshold.entity} ist nicht verfügbar oder ungültig; Ersatzschwelle 20 %.`};
  }
  updateBatteryWarnings(){
    if(this.tab==='analysis'&&this.data){
      const tile=this.shadowRoot.querySelector('.settings-metrics [data-id="warnings"]');
      if(tile){
        const warnings=this.lowBatteryDevices(this.data);
        const number=tile.querySelector('.metric-value');
        if(number.textContent!==String(warnings.length)){
          number.textContent=String(warnings.length);
          tile.dataset.tone=warnings.length?'late':'done';
        }
        if(this.openMetric==='warnings'){
          const detail=this.shadowRoot.querySelector('#metric-detail');
          const html=this.metricDetail('warnings',this.tr('Batteriewarnungen'),warnings);
          if(detail&&detail.innerHTML!==html&&!detail.querySelector(":focus")){detail.innerHTML=html;this.translateTree(detail);}
        }
      }
    }
    for(const el of this.shadowRoot.querySelectorAll?.('[data-battery-warning-device]')||[]){
      const warning=this.batteryWarning({device_id:el.dataset.batteryWarningDevice,rule_id:el.dataset.batteryWarningRule,name:el.dataset.batteryWarningName,automatic_battery:el.dataset.batteryWarningAutomatic==='true'});
      const text=this.tr(warning?.text||''),title=this.tr(warning?.title||'');
      if(el.textContent!==text)el.textContent=text;if(el.title!==title)el.title=title;el.hidden=!warning;
    }
    for(const el of this.shadowRoot.querySelectorAll?.('[data-battery-task-value]')||[]){
      const device=this.data.devices[el.dataset.batteryTaskValue],state=device?this.batteryState(device):null;
      const text=this.tr(state?.value!=null?state.value+' %':'Unbekannt');if(el.textContent!==text)el.textContent=text;
    }
  }
  completedOneOff(v){
    const rule=this.data.rules[v.rule_id]||{};
    return rule.kind==='none'?!!rule.last_completed:rule.kind==='date'&&!!rule.due_date&&rule.completed_due_date===rule.due_date;
  }
  completedForNow(v){
    const rule=this.data.rules[v.rule_id]||{},next=v.due;
    return !!rule.last_completed&&['interval','season','rotation'].includes(rule.kind)&&['scheduled','soon','archived'].includes(v.status)&&!!next&&next>this.data.today;
  }
  completedTask(v){
    const rule=this.data.rules[v.rule_id],date=dateText(rule.last_completed)||'Datum unbekannt',next=dateText(v.due),name=rule.kind==='rotation'?rule.name:v.name;
    return `<article class="task-tile completed-task" aria-label="${E(name+' – erledigt')}"><div class="task-content"><div class="task-title">${E(name)}</div><div class="small sub">Nächster Termin: ${E(next)}${rule.kind==='rotation'?'<br>Nächste Aufgabe: '+E(v.name):''}</div></div><div class="task-deadline"><span>Erledigt</span><strong>${E(date)}</strong></div><div class="task-controls">${this.button('rule','Bearbeiten',v.rule_id)}${this.button('deleterule','Entfernen',v.rule_id)}</div></article>`;
  }
  relativeDue(date){
    if(!/^\d{4}-\d{2}-\d{2}$/.test(date))return '';
    const days=(Date.parse(date)-Date.parse(this.data.today))/86400000;
    if(!Number.isInteger(days))return '';
    if(!days)return this.tr('Heute');
    if(days<0){
      const n=-days;
      return {de:n+(n===1?' Tag':' Tage')+' überfällig',en:n+(n===1?' day':' days')+' overdue',fr:n+(n===1?' jour':' jours')+' de retard'}[this.language()];
    }
    if(days>UI_UPCOMING_DAYS)return dateText(date);
    const relative=new Intl.RelativeTimeFormat(this.localeTag(),{numeric:'auto'}).format(days,'day');
    return relative.charAt(0).toUpperCase()+relative.slice(1)+' · '+dateText(date);
  }
  task(v,todayToggle=false,todaySelected=false){
    const r=this.data.rules[v.rule_id]||{},warning=this.batteryWarning(v);
    const observed=v.status==='on_demand'?(v.observed_interval_days!=null?'Beobachteter Abstand: '+v.observed_interval_days+' Tage. Orientierung: '+dateText(v.estimated_due)+'. Maßgeblich bleibt die Geräteanzeige.':'Intervall noch nicht ableitbar: '+(v.observations||0)+' dokumentierte Erledigungen.') : '';
    const note=[r.review_note,this.tr(observed),v.automatic_battery?this.tr(`Die Aufgabe bleibt sichtbar, bis Home Assistant mindestens ${this.batteryThreshold().value} % meldet. ${this.batteryThreshold().valid?'Schwellenwert aus '+this.batteryThreshold().entity+'.':'Schwellenwert-Helfer nicht verfügbar; Ersatzwert 20 %.'} Ein erfasster Wechsel bucht die verwendete Menge aus dem Verbrauchsmaterial ab.`):null].filter(Boolean).join('\n');
    const date=v.due;
    const relative=!v.automatic_battery&&this.relativeDue(date);
    const late=v.status==='overdue';
    const tone=late||(relative&&date<this.data.today)?'late':v.status==='due'||date===this.data.today?'today':
      !date?'none':this.taskGroup(v)==='soon'?'soon':'planned';
    const caption=v.automatic_battery?'Batterie':date?(late?'Überfällig seit':'Fällig'):'Status';
    const dateValue=v.automatic_battery?v.battery_value+' %':date?dateText(date):S[v.status];
    let primary='';
    if(v.automatic_battery)primary=this.button('batterylog','Wechsel erfassen',v.device_id,'class="task-primary"');
    else if(v.status!=='archived'&&!this.completedOneOff(v)){const action=v.status==='planning'||v.status==='measurement_pending'?'rule':'today';const label=v.status==='planning'?'Planen':v.status==='measurement_pending'?'Prüfen':'Erledigt';primary=this.button(action,label,v.rule_id,'class="task-primary"');}
    const more=v.automatic_battery?this.button('device','Bearbeiten',v.device_id)+this.button('deletebattery','Entfernen',v.device_id):this.button('rule','Bearbeiten',v.rule_id)+this.button('completion','Nachtragen',v.rule_id)+this.button('deleterule','Entfernen',v.rule_id);
    const noteText=datesInText(note);
    const inRecord=this.tab==='devices'&&this.selected===v.device_id;
    const todayAttrs=todayToggle?` data-today-task-toggle="${E(this.todayTaskId(v))}" tabindex="0" role="group"`:'';
    return `<article class="task-tile${todaySelected?' today-task-selected':''}"${todayAttrs} aria-label="${E((todayToggle?this.tr('Heute-Aufgaben auswählen')+': ':'')+v.device_name+' – '+v.name)}">${inRecord?'':this.deviceSymbol(this.data.devices[v.device_id]||{name:v.device_name})}<div class="task-content"><div class="task-title">${inRecord?'':this.button('record',v.device_name,v.device_id,'class="device-name"')}<span class="task-action-text">${E(v.name)}${this.taskBatteryDetail(v)?' · '+E(this.taskBatteryDetail(v)):''}</span></div><div class="small sub battery-warning" data-battery-warning-device="${E(v.device_id)}" data-battery-warning-rule="${E(v.rule_id)}" data-battery-warning-name="${E(v.name)}" data-battery-warning-automatic="${!!v.automatic_battery}" title="${E(warning?.title||'')}" ${warning?'':'hidden'}>${E(warning?.text||'')}</div>${note?`<details class="task-card-note"><summary title="${E(noteText)}">${E(noteText)}</summary><p>${E(noteText)}</p></details>`:''}</div><div data-tone="${tone}" class="task-deadline${late?' is-overdue':''}" title="${E(dateValue)}">${relative?'':'<span>'+E(caption)+'</span>'}<strong ${v.automatic_battery?`data-battery-task-value="${E(v.device_id)}"`:''}>${E(relative||dateValue)}</strong></div><div class="task-controls">${primary}<details class="task-menu"><summary aria-label="${E('Weitere Aktionen für '+v.device_name+' – '+v.name)}" title="Weitere Aktionen">⋯</summary><div class="task-menu-actions" role="group" aria-label="Weitere Aktionen">${more}</div></details></div></article>`;
  }
  logRecordedTime(log){const value=log.recorded_at,date=typeof value==='string'&&value.trim()?new Date(value):null;if(!date||!Number.isFinite(date.getTime()))return '<span class="log-time">Uhrzeit unbekannt</span>';const timezone=this.data.timezone||'Europe/Zurich',locale=({de:'de-CH',en:'en-GB',fr:'fr-CH'})[this.language()],time=date.toLocaleTimeString(locale,{timeZone:timezone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}),full=date.toLocaleString(locale,{timeZone:timezone,day:'2-digit',month:'2-digit',year:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});return `<time class="log-time" datetime="${E(date.toISOString())}" title="${E('Erfasst am '+full)}">${E(time)}</time>`;}
  history(l){
    const kind=l.battery_stock_movement?'Batteriewechsel':this.eventTypeLabel(l.kind);
    const date=dateText(l.event_date||l.event_period)||'Datum unbekannt';
    const note=datesInText(l.note||'');
    const hasNote=!!note.trim();
    const text=!hasNote?E(kind):note.length>240?`<details class="history-detail" data-preserve-key="history:${E(l.id)}"><summary><span class="history-preview">${E(note.slice(0,180).replace(/\s+/g,' ').trim())}…</span></summary><p>${E(datesInText(note))}</p></details>`:`<span class="history-note">${E(note)}</span>`;
    return `<div class="history-row"><time class="history-date" ${l.event_date?`datetime="${E(l.event_date)}"`:''}>${E(date)}</time>${hasNote?`<span class="tag">${E(kind)}</span>`:''}<div class="history-text${hasNote?'':' history-single'}">${text}${l.battery_stock_movement?`<span class="small"> · ${E(l.battery_stock_movement.quantity)} × ${E(l.battery_stock_movement.type)}</span>`:''}${l.material_stock_movement?`<span class="small"> · Verbrauch: ${E(l.material_stock_movement.quantity)} ${E(l.material_stock_movement.unit)} ${E(l.material_stock_movement.name)}</span>`:''}${l.cost!=null?`<span class="history-cost">${E(this.currency())} ${Number(l.cost).toFixed(2)}</span>`:''}</div>${this.recordMenu(this.button('editlog','Bearbeiten',l.id,`aria-label="${E('Historieneintrag vom '+date+' bearbeiten')}"`)+this.button('deletelog','Entfernen',l.id,`aria-label="${E('Historieneintrag vom '+date+' entfernen')}"`))}</div>`;
  }
  body(){const el=this.shadowRoot.querySelector('#body');if(!el)return;const d=this.data;let html='';
    if(this.tab==='tasks'){
      const eligible=[...d.views,...this.batteryTasks()].filter(v=>d.devices[v.device_id]&&!d.devices[v.device_id].deleted_at&&!d.devices[v.device_id].in_storage&&!['ok','archived'].includes(v.status)&&this.taskMatches(v,true));
      const rows=eligible.filter(v=>this.taskMatches(v)),todayIds=this.todayTaskIds();
      const today=eligible.filter(v=>todayIds.has(this.todayTaskId(v))).sort((a,b)=>this.taskSort(a,b));
      const now=rows.filter(v=>this.taskGroup(v)==='now'&&!todayIds.has(this.todayTaskId(v))).sort((a,b)=>this.taskSort(a,b));
      const soon=rows.filter(v=>this.taskGroup(v)==='soon').sort((a,b)=>this.taskSort(a,b));
      const planned=rows.filter(v=>this.taskGroup(v)==='planned').sort((a,b)=>this.taskSort(a,b));
      const onDemand=rows.filter(v=>this.taskGroup(v)==='on_demand').sort((a,b)=>this.taskSort(a,b));
      html=`<section class="task-section today-task-section"><h2>Heute erledigen</h2>${this.dailyProgress()}<details class="day-help" ${todayIds.size?'data-preserve-key="day-help"':'open'}><summary aria-label="${E(this.tr('Tagesauswahl erklären'))}">ⓘ</summary><p class="small sub">Klicke auf die Kachel einer Aufgabe unter «Zu erledigen», um sie für heute auszuwählen. Wenn Du sie hier anklickst, wird sie wieder entfernt. Die Auswahl wird um Mitternacht zurückgesetzt.</p></details>${today.length?`<div class="task-grid">${today.map(v=>this.task(v,true,true)).join('')}</div>`:''}</section>`;
      for(const [label,items] of [['Zu erledigen',now],['Bald fällig',soon],['Geplant',planned],['Nach Geräteanzeige',onDemand]]){
        if(!items.length&&!(label==='Zu erledigen'&&this.taskPeriod!=='soon'))continue;
        html+=`<section class="task-section" ${label==='Zu erledigen'?'data-tour-target="tasks-list"':''}><h2>${label}<span class="tag count-tag">${items.length}</span></h2>${items.length?'<div class="task-grid">'+items.map(v=>this.task(v,label==='Zu erledigen',false)).join('')+'</div>':'<p class="task-empty">Keine passenden Aufgaben.</p>'}${label==='Zu erledigen'?this.button('addtask','Aufgabe hinzufügen','','data-tour-target="task-create"'):''}</section>`;
      }
      if(this.taskPeriod==='soon')html+=this.button('addtask','Aufgabe hinzufügen');
      const shopping=Object.values(d.shopping).filter(x=>!x.done&&this.taskPeriod!=='soon'&&this.shoppingMatches(x));
      if(shopping.length||(!this.taskQuery&&this.taskPeriod!=='soon'))html+=`<section class="task-section"><h2>Nachkaufen<span class="tag count-tag">${shopping.length}</span></h2><div class="task-grid">${shopping.map(x=>this.shoppingRow(x)).join('')}</div>${shopping.length?'':'<p class="task-empty">Keine offenen Einkäufe.</p>'}${this.button('shopping','Nachkauf hinzufügen')}</section>`;
      if(!rows.length&&!shopping.length&&!today.length)html+='<p class="task-empty">Keine Aufgaben für diese Auswahl.</p>';
    }
    if(this.tab==='types'){html=`<p class="directory-intro">Hier verwaltest du gemeinsame Angaben wie Foto, Kategorie und Batterietyp. Änderungen am Gerätemodell gelten für alle verknüpften Geräte.</p><div class="device-switches"><div class="actions">${this.button('edittype','Neues Gerätemodell')}${this.button('importphotos','Bilder importieren')}</div>${this.deviceLayoutSwitch(true)}${this.groupSelector()}</div>${this.typePhotoGroups()}${this.typeGallery()}`;}
    if(this.tab==='devices'){if(this.selected&&d.devices[this.selected]){const a=d.devices[this.selected];const allViews=[...d.views,...this.batteryTasks()].filter(v=>v.device_id===a.id),views=allViews.filter(v=>!this.completedOneOff(v)&&!this.completedForNow(v)),completed=allViews.filter(v=>this.completedForNow(v));const logs=Object.values(d.logs).filter(l=>l.device_id===a.id).sort(compareHistory);html=`${this.button('back',this.recordFromTypes?'Zurück zu den Gerätemodellen':'Zurück zur Geräteübersicht','','class="record-back"')}${this.deviceSummary(a)}<div class="split record-layout"><section><h2><span>Aufgaben</span> <span class="tag count-tag">${views.length}</span></h2><div class="record-task-list">${views.map(v=>this.task(v)).join('')||'<p>Keine offenen Aufgaben.</p>'}</div>${completed.length?`<details class="completed-tasks" data-preserve-key="completed-tasks:${E(a.id)}"><summary>Erledigte Aufgaben <span class="tag count-tag">${completed.length}</span></summary><div class="record-task-list">${completed.map(v=>this.completedTask(v)).join('')}</div></details>`:''}</section><section class="timeline">${this.historyHeading(logs)}${logs.map(l=>this.history(l)).join('')||'<p>Noch keine Einträge.</p>'}</section></div>`; }else{html=`<p class="directory-intro">Hier findest du deine einzelnen Geräte mit ihren Bereichen, Aufgaben und ihrer Wartungshistorie.</p><div class="device-switches"><div class="actions">${this.button('device','Neues Gerät','','data-tour-target="device-create"')}${this.button('initialcapture','Import von Home Assistant','','data-tour-target="device-import"')}</div><div class="index-switch" role="group" aria-label="Gerätebestand">${this.button('devicemode','Alle','all',`aria-pressed="${this.deviceMode==='all'}"`)}${this.button('devicemode','Aktiv','active',`aria-pressed="${this.deviceMode==='active'}"`)}${this.button('devicemode','Lager','storage',`aria-pressed="${this.deviceMode==='storage'}"`)}${this.button('devicemode','Archiv','archive',`aria-pressed="${this.deviceMode==='archive'}"`)}${this.button('devicemode','Papierkorb','trash',`aria-pressed="${this.deviceMode==='trash'}"`)}</div>${this.deviceMode==='trash'?'':this.deviceLayoutSwitch()+this.groupSelector()}</div>${['storage','archive','trash'].includes(this.deviceMode)?`<p class="small sub device-mode-hint">${E(this.deviceModeHint(this.deviceMode))}</p>`:''}<div>${this.deviceMode==='trash'?this.trashView(d):this.deviceList(this.deviceMode==='archive')}</div>`;}}
    if(this.tab==='batteries')html=this.inventoryView();
    if(this.tab==='analysis')html=this.settingsMetrics(d);
    if(this.tab==='settings')html=this.settingsView(d);
    if(this.tab==='log'){
      const logs=this.logEntries().filter(l=>!this.logYearFilter||this.logEventYear(l)===this.logYearFilter).filter(l=>{const device=d.devices[l.device_id],title=d.rules[l.rule_id]?.name||'';const text=searchText([device.name,device.area,title,l.note,l.kind,l.battery_stock_movement?'Batterien gewechselt':'',l.battery_stock_movement?.type,l.event_date,l.event_period,dateText(l.event_date||l.event_period)].filter(Boolean).join(' '));return searchText(this.logQuery).split(' ').every(word=>text.includes(word));}).sort(compareHistory);
      let month='';
      html=`<div class="log-list">${logs.map(l=>{
        const current=this.logMonth(l),heading=current===month?'':`<h3>${E(current)}</h3>`;
        month=current;
        const device=d.devices[l.device_id],title=l.battery_stock_movement?'Batterien gewechselt':d.rules[l.rule_id]?.name||this.eventTypeLabel(l.kind);return `${heading}<div class="row log-entry">${this.eventSymbol(l)}<div class="log-date"><span>${E(dateText(l.event_date||l.event_period||'unbekannt'))}</span>${this.logRecordedTime(l)}</div><div class="info">${this.button('record',device.name,device.id,'class="device-name"')} · <strong>${E(title)}</strong>${l.note?`<div class="small sub">${E(datesInText(l.note))}</div>`:''}${l.material_stock_movement?`<div class="small sub">Verbrauch: ${E(l.material_stock_movement.quantity)} ${E(l.material_stock_movement.unit)} ${E(l.material_stock_movement.name)}</div>`:''}${l.battery_stock_movement?`<div class="small sub">${E(l.battery_stock_movement.quantity)} × ${E(l.battery_stock_movement.type)}</div>`:''}</div>${l.cost!=null?`<strong class="log-cost">${E(this.currency())} ${E(this.metricMoney([l]))}</strong>`:''}</div>`;}).join('')||(this.logQuery?'<p>Keine passenden Einträge.</p>':'<p>Noch keine erledigten Aufträge erfasst.</p>')}</div>`;
    }
    if(['analysis','settings'].includes(this.tab))html='<section class="settings-sheet">'+html+'</section>';
    this.batteryTaskKey=JSON.stringify(this.batteryTasks().map(v=>v.device_id));
    if(el._wartungHTML===html){this.translateTree(this.shadowRoot);return;}const state=this.captureBodyState();el.innerHTML=html;el._wartungHTML=html;this.applyPhotoBackgrounds(el);this.loadDetailPhoto(el,this.selected&&this.data.devices[this.selected]?.photo_id);this.translateTree(el);const grouping=this.shadowRoot.querySelector('#group-by');if(grouping)grouping.onchange=()=>{this.groupBy=grouping.value;this.body();};this.bindAssetWidths(el);
    for(const select of el.querySelectorAll('[data-chart-year]')){
      select.onchange=()=>{
        const key=select.dataset.chartYear;
        this.chartYears={...this.chartYears,[key]:select.value};
        this.body();
        el.querySelector(`[data-chart-year="${key}"]`)?.focus({preventScroll:true});
      };
    }
    this.bindMetricDrag(el);this.bindCategoryDrag();this.bindEventTypeDrag();this.bindBatteryThresholdControl();this.bindInlineSettingsForms();for(const menu of el.querySelectorAll('.task-menu'))menu.ontoggle=()=>{if(menu.open)for(const other of el.querySelectorAll('.task-menu[open]'))if(other!==menu)other.open=false;if(!menu.open)this.scheduleBackgroundFlush();};this.restoreBodyState(state);
  }
  updateDeviceStatuses(){const elements=this.shadowRoot.querySelectorAll?.('[data-task-count-device]')||[],counts=elements.length?this.deviceTaskCounts():null;for(const el of elements){const device=this.data.devices[el.dataset.taskCountDevice];if(device){const text=this.tr(this.deviceTaskCount(device,counts));if(el.textContent!==text)el.textContent=text;el.hidden=!text;}}for(const el of this.shadowRoot.querySelectorAll?.('[data-inline-status-device]')||[]){const d=this.data.devices[el.dataset.inlineStatusDevice];if(d){const html=this.inlineStatus(d);if(el.innerHTML!==html)el.innerHTML=html;this.translateTree(el);}}}
  batteryUsageQuantity(device,type){
    const raw=String(device.battery_type||'');
    const quantity=batteryType(raw)===type?Number(device.battery_quantity??raw.match(/^(\d+)\s*[×x]/)?.[1]??1):null;
    return Number.isInteger(quantity)&&quantity>0?quantity:null;
  }
  batteryUsageDeviceLabel(device,type){
    const quantity=this.batteryUsageQuantity(device,type);
    return device.name+' · '+(quantity!==null?quantity+' Batterie'+(quantity===1?'':'n'):'Anzahl nicht erfasst');
  }
  inventoryBatteryUsageText(devices,type){
    const quantities=devices.map(device=>this.batteryUsageQuantity(device,type)),known=quantities.filter(quantity=>quantity!==null),total=known.reduce((sum,quantity)=>sum+quantity,0),missing=quantities.length-known.length;
    const count=devices.length+' Gerät'+(devices.length===1?'':'e');
    if(missing&&!known.length)return count+' · Batterieanzahl nicht erfasst';
    return count+(devices.length===1?' benötigt ':' benötigen ')+(missing?'mindestens ':'')+total+' Batterie'+(total===1?'':'n')+(missing?' · Anzahl bei '+missing+' Gerät'+(missing===1?'':'en')+' nicht erfasst':'');
  }
  batteryInventory(){
    const stock=this.data.settings?.battery_inventory||{};
    const hidden=new Set(this.data.settings?.battery_inventory_hidden_types||[]);
    const types=new Map(Object.keys(stock).filter(type=>!hidden.has(type)&&!/fest.*verbaut/i.test(type)).map(type=>[type,[]]));
    for(const d of Object.values(this.data.devices)){
      if(d.deleted_at||this.archived(d)||!d.battery_type||/nicht dokumentiert|zu klären|unbekannt|fest.*verbaut/i.test(d.battery_type))continue;
      let type=d.battery_type.replace(/^\d+\s*[×x]\s*/,'').trim();
      if(/^CR123A/i.test(type))type='CR123A';
      if(/^9\s*V$/i.test(type))type='9V';
      if(hidden.has(type))continue;
      if(!types.has(type))types.set(type,[]);types.get(type).push(d);
    }
    for(const [type,ids] of Object.entries(this.data.settings?.battery_device_links||{})){
      if(hidden.has(type)||/fest.*verbaut/i.test(type))continue;
      if(!types.has(type))types.set(type,[]);
      for(const id of ids){const device=this.data.devices[id];if(device&&!device.deleted_at&&!types.get(type).some(existing=>existing.id===id))types.get(type).push(device);}
    }
    return [...types].map(([type,devices])=>({type,devices,quantity:stock[type]??1})).sort((a,b)=>a.type.localeCompare(b.type));
  }
  batteryThresholdLimits(){
    const attrs=this._hass?.states?.[this.batteryThresholdEntity()]?.attributes||{};
    const number=(raw,fallback)=>raw!=null&&String(raw).trim()!==''&&Number.isFinite(Number(raw))?Number(raw):fallback;
    const min=Math.max(0,number(attrs.min,0)),max=Math.min(100,number(attrs.max,100)),step=number(attrs.step,1);
    return {min:min<=max?min:0,max:min<=max?max:100,step:step>0?step:1};
  }
  eventTypes(){return {maintenance:'Wartung',repair:'Reparatur',installation:'Installation',replacement:'Ersatz',purchase:'Kauf / Bestellung',inspection:'Prüfung',note:'Notiz',...this.data.settings?.event_types};}
  eventTypeLabel(kind){return this.eventTypes()[kind]||kind||'Wartung';}
  eventTypeOptions(selected){const hidden=this.data.settings?.hidden_event_types||[];const types=this.eventTypes(),order=[...new Set([...(this.data.settings?.event_type_order||[]),...Object.keys(types)])];const options=order.filter(id=>Object.hasOwn(types,id)&&(!hidden.includes(id)||id===selected)).map(id=>[id,types[id]]);if(selected&&!options.some(([id])=>id===selected))options.push([selected,selected]);return options;}
  eventTypesSettings(){const types=this.eventTypeOptions();return `<details class="settings-card settings-event-types"><summary>Ereignisarten bearbeiten <span class="tag count-tag">${types.length}</span></summary><p class="small sub">Am Griff ziehen, um die Reihenfolge zu ändern. Diese Reihenfolge gilt beim Nachtragen und Bearbeiten einer Aufgabe. Änderungen an Bezeichnungen gelten auch für bestehende Einträge. Entfernte Arten bleiben in bisherigen Einträgen erhalten.</p><ul class="event-type-list">${types.map(([id,label])=>{const count=Object.values(this.data.logs||{}).filter(log=>log.kind===id&&!log.deleted_at).length;return `<li class="event-type-order-row" draggable="true" data-event-type-id="${E(id)}"><span class="event-type-drag" tabindex="0" role="button" aria-label="${E(label+': Reihenfolge mit Pfeiltasten ändern oder ziehen')}">⠿</span><span>${E(label)} <span class="small sub">(${count} ${count===1?'Eintrag':'Einträge'})</span></span><div class="actions">${this.button('editeventtype','Umbenennen',id)}${this.button('deleteeventtype','Entfernen',id)}</div></li>`;}).join('')}</ul>${this.button('addeventtype','Ereignisart hinzufügen')}</details>`;}
  trashView(d){const rows=(d.trash||[]).filter(device=>this.matches(device)).sort((a,b)=>a.name.localeCompare(b.name,'de',{sensitivity:'base',numeric:true}));return `<section class="trash-view">${this.button('emptytrash','Papierkorb leeren','',(d.trash||[]).length?'':'disabled')}${rows.length?'<ul class="trash-list" aria-label="Gelöschte Geräte">'+rows.map(a=>`<li><span>${E(a.name)}</span><div class="actions">${this.button('undelete','Wiederherstellen',a.id)}${this.button('purgetrashdevice','Endgültig entfernen',a.id)}</div></li>`).join('')+'</ul>':(d.trash?.length?'<p>Keine passenden Geräte im Papierkorb.</p>':'<p>Der Papierkorb ist leer.</p>')}</section>`;}
  dataCheckResults(){
    if(this.diagnosticsLoading)return '<p class="small sub" role="status">Daten werden geprüft …</p>';
    if(this.diagnosticsError)return '<p class="error" role="alert">'+E(this.diagnosticsError)+'</p>';
    const result=this.diagnostics;if(!result)return '<p class="small sub">Noch keine Prüfung durchgeführt.</p>';
    const issues=result.issues||[],stale=result.revision!==this.data.revision;
    return `<p class="small sub">${E(result.checked_devices)} Geräte und ${E(result.checked_rules)} Aufgaben geprüft · ${issues.length?E(issues.length)+' Hinweise':'Keine Auffälligkeiten gefunden.'}</p>${stale?'<p class="small sub">Daten seit der Prüfung geändert. Bitte erneut prüfen.</p>':''}${issues.length?'<ul class="data-check-list">'+issues.map(issue=>`<li><strong>${E(issue.title)}</strong><p class="small sub">${E(issue.detail)}</p><div class="actions">${(issue.device_ids||[]).filter(id=>this.data.devices[id]).map(id=>this.button('record',this.data.devices[id].name,id,'class="device-name"')).join('')}${issue.rule_id&&this.data.rules[issue.rule_id]?this.button('rule','Aufgabe bearbeiten',issue.rule_id):''}</div></li>`).join('')+'</ul>':''}`;
  }
  dataCheckSettings(){return `<details class="settings-card settings-data-check"><summary>Datenprüfung</summary><p class="small sub">Prüft Home-Assistant-Verknüpfungen, Verbrauchsmaterial-Zuordnungen, Batteriedaten und mögliche doppelte Geräte. Es werden keine Daten verändert.</p><div class="actions settings-actions">${this.button('checkdata','Daten prüfen','','data-check-run '+(this.diagnosticsLoading?'disabled':''))}</div><div data-diagnostics-results aria-live="polite">${this.dataCheckResults()}</div></details>`;}
  renderDataCheck(){const el=this.shadowRoot.querySelector('[data-diagnostics-results]');if(el){el.innerHTML=this.dataCheckResults();this.translateTree(el);}const button=this.shadowRoot.querySelector('[data-check-run]');if(button)button.disabled=!!this.diagnosticsLoading;}
  async runDataCheck(){
    if(this.diagnosticsLoading)return;this.diagnosticsLoading=true;this.diagnosticsError='';this.renderDataCheck();
    try{this.diagnostics=await this.api('diagnose');}catch(e){this.diagnosticsError=errorMessage(e);}finally{this.diagnosticsLoading=false;this.renderDataCheck();}
  }
  currency(){return this.data?.settings?.currency||this.data?.currency||'CHF';}
  batteryThresholdEntity(){return this.data?.settings?.battery_threshold_entity||'input_number.batterien_schwellwert';}
  pendingBatteryHelperSelection(){const entity=this.inlineSettingsDrafts?.helper?.battery_threshold_entity;return typeof entity==='string'&&entity!==this.batteryThresholdEntity();}
  batteryThresholdHint(threshold=this.batteryThreshold()){return this.pendingBatteryHelperSelection()?'Verlasse das Feld, um die geänderte Helfer-Auswahl zu speichern, oder verwirf sie. Der Schieberegler bleibt bis dahin gesperrt.':threshold.valid?'Batterieaufgaben erscheinen unter '+threshold.value+' Prozent. Wird mit Home Assistant synchronisiert.':'Schwellenwert-Helfer nicht verfügbar. Ersatzwert: 20 %. Bearbeiten ist erst wieder möglich, wenn der Helfer verfügbar ist.';}
  preferencesFields(value={},field='all'){
    const entity=value.battery_threshold_entity??this.batteryThresholdEntity(),options=[['input_number.batterien_schwellwert','Standard: Batterien Schwellwert'],...Object.entries(this._hass?.states||{}).filter(([id])=>id.startsWith('input_number.')&&id!=='input_number.batterien_schwellwert').map(([id,state])=>[id,(state.attributes?.friendly_name||id)+' · '+id])];
    if(!options.some(([id])=>id===entity))options.push([entity,entity+' (derzeit nicht verfügbar)']);
    return (field!=='helper'?this.field('currency','Währung (z. B. CHF, EUR, USD)',value.currency??this.currency()).replace('<label>','<label class="currency-label">'):'')+(field!=='currency'?this.field('battery_threshold_entity','Helfer für den Batterieschwellenwert',entity,'text',options):'')+(field==='all'?'<p class="small sub">Währungsänderungen ändern die Anzeige, rechnen vorhandene Beträge aber nicht um. Ein vorhandener Helfer behält seinen Wert; der Standardhelfer wird nur nach deiner Bestätigung angelegt.</p>':'');
  }
  inlineSettingsSavedValues(kind){
    if(kind==='currency')return {currency:this.currency()};
    if(kind==='language')return {language:this.language()};
    if(kind==='helper')return {battery_threshold_entity:this.batteryThresholdEntity()};
    const settings=this.data.settings||{};return {enabled:!!settings.enabled,notification_frequency:settings.notification_frequency||'weekly',weekday:settings.weekday??0,monthday:settings.monthday??1,time:settings.time||'09:00'};
  }
  inlineSettingsState(kind){return {...this.inlineSettingsSavedValues(kind),...this.inlineSettingsDrafts?.[kind]};}
  inlineSettingsValue(name,value){return name==='currency'?String(value??'').trim().toUpperCase():name==='language'?String(value??'de').toLowerCase():name==='enabled'?!!value:['weekday','monthday'].includes(name)?Number(value):String(value??'');}
  inlineSettingsValues(kind,form){
    if(kind==='currency')return {currency:String(form.get('currency')??'')};
    if(kind==='language')return {language:String(form.get('language')??'de')};
    if(kind==='helper')return {battery_threshold_entity:String(form.get('battery_threshold_entity')??'')};
    const current=this.inlineSettingsState(kind);return {enabled:form.has('enabled'),notification_frequency:String(form.get('notification_frequency')??current.notification_frequency),weekday:String(form.get('weekday')??current.weekday),monthday:String(form.get('monthday')??current.monthday),time:String(form.get('time')??'')};
  }
  rememberInlineSettings(kind,values){
    const saved=this.inlineSettingsSavedValues(kind);this.inlineSettingsDrafts||={};const draft=this.inlineSettingsDrafts[kind]||{};
    for(const [name,value] of Object.entries(values)){if(this.inlineSettingsValue(name,value)===this.inlineSettingsValue(name,saved[name]))delete draft[name];else draft[name]=value;}
    if(Object.keys(draft).length)this.inlineSettingsDrafts[kind]=draft;else delete this.inlineSettingsDrafts[kind];
  }
  inlineSettingsActions(kind){const message=this.inlineSettingsMessages?.[kind];return '<div class="actions settings-actions"><button type="reset" tabindex="-1" '+(this.inlineSettingsDrafts?.[kind]?'':'hidden')+'>Verwerfen</button>'+(kind==='schedule'?this.button('digest','Testmeldung anzeigen','','type="button"'):'')+'</div><p class="small'+(message?.error?' errors':'')+'" data-settings-status="'+kind+'" role="status" aria-live="polite">'+E(message?.text||'')+'</p>';}
  generalSettingsCard(d){
    const schedule=this.inlineSettingsState('schedule'),frequency=schedule.notification_frequency;
    const weekday=this.field('weekday','Wochentag',schedule.weekday,'text',['Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag','Sonntag'].map((label,index)=>[index,label])).replace('<label>','<label data-notification-frequency="weekly" '+(frequency==='weekly'?'':'hidden')+'>');
    const monthday=this.field('monthday','Tag im Monat',schedule.monthday,'number').replace('step="any" min="0"','step="1" min="1" max="31"').replace('<label>','<label data-notification-frequency="monthly" '+(frequency==='monthly'?'':'hidden')+'>');
    return '<div class="general-settings-grid"><section class="settings-card"><h2>Batteriewarnung</h2>'+this.batteryThresholdEditor().replace('<h2>Batteriewarnung</h2>','')+'<form data-settings-form="helper" aria-label="Batteriewarnung Helfer"><div class="fields">'+this.preferencesFields(this.inlineSettingsState('helper'),'helper')+'</div>'+this.inlineSettingsActions('helper')+'</form></section><section class="settings-card"><h2>Meldung innerhalb Home Assistant</h2><form data-settings-form="schedule" aria-label="Meldung"><label class="check"><input name="enabled" type="checkbox" '+(schedule.enabled?'checked':'')+'>Meldung in Home Assistant anzeigen</label><div class="fields">'+this.field('notification_frequency','Häufigkeit',frequency,'text',[['daily','Täglich'],['weekly','Wöchentlich'],['monthly','Monatlich']])+weekday+monthday+this.field('time','Lokale Uhrzeit',schedule.time,'time')+'</div><p class="small sub" data-notification-frequency="monthly" '+(frequency==='monthly'?'':'hidden')+'>In kürzeren Monaten wird die Meldung am letzten Tag des Monats angezeigt.</p><p class="small sub">Zeitzone: '+E(d.timezone||'Home Assistant')+'. Die Meldung erscheint als Benachrichtigung innerhalb von Home Assistant.</p>'+this.inlineSettingsActions('schedule')+'</form></section><section class="settings-card regional-settings"><h2>Regionale Einstellungen</h2><form data-settings-form="currency" aria-label="Währung"><div class="fields">'+this.preferencesFields(this.inlineSettingsState('currency'),'currency')+'</div><p class="small sub">Währungsänderungen ändern die Anzeige, rechnen vorhandene Beträge aber nicht um.</p>'+this.inlineSettingsActions('currency')+'</form><div class="regional-settings-divider" aria-hidden="true"></div><form data-settings-form="language" aria-label="Sprache"><div class="fields">'+this.field('language','Sprache',this.inlineSettingsState('language').language,'text',[['de','Deutsch (DE)'],['en','English (EN)'],['fr','Français (FR)']])+'</div><p class="small sub">Standard: Sprache von Home Assistant oder System.</p>'+this.inlineSettingsActions('language')+'</form></section></div>';
  }
  syncNotificationFrequency(form){
    if(form.dataset.settingsForm!=='schedule')return;
    const frequency=form.querySelector('[name=notification_frequency]')?.value||this.inlineSettingsState('schedule').notification_frequency;
    for(const row of form.querySelectorAll('[data-notification-frequency]')){row.hidden=row.dataset.notificationFrequency!==frequency;for(const control of row.querySelectorAll('input,select'))control.disabled=row.hidden;}
  }
  syncInlineSettingsControls(){
    for(const form of this.shadowRoot.querySelectorAll?.('[data-settings-form]')||[]){
      const kind=form.dataset.settingsForm,state=this.inlineSettingsState(kind);
      for(const control of form.querySelectorAll('input,select'))if(this.shadowRoot.activeElement!==control&&!Object.hasOwn(this.inlineSettingsDrafts?.[kind]||{},control.name)){if(control.type==='checkbox')control.checked=!!state[control.name];else control.value=String(state[control.name]??'');}
      const discard=form.querySelector('[type=reset]');if(discard){discard.hidden=!this.inlineSettingsDrafts?.[kind];discard.disabled=!!(this.inlineSettingsQueued||this.pending);}
      const status=form.querySelector('[data-settings-status]'),message=this.inlineSettingsMessages?.[kind];if(status){status.className=message?.error?'small errors':'small';status.textContent=this.tr(message?.text||'');}
      this.syncNotificationFrequency(form);
    }
    this.syncBatteryThresholdControl();
  }
  inlineSettingsMessage(kind,text='',error=false){this.inlineSettingsMessages||={};this.inlineSettingsMessages[kind]={text,error};this.syncInlineSettingsControls();}
  bindInlineSettingsForms(){
    for(const form of this.shadowRoot.querySelectorAll?.('[data-settings-form]')||[]){
      const kind=form.dataset.settingsForm;
      form.oninput=form.onchange=()=>{this.rememberInlineSettings(kind,this.inlineSettingsValues(kind,new FormData(form)));this.inlineSettingsMessage(kind);};
      if(!form._wartungSettingsFocusOutBound){form.addEventListener('focusout',event=>{const name=event.target?.name;if(!name||event.relatedTarget?.type==='reset')return;void this.saveInlineSettings(kind,this.inlineSettingsValues(kind,new FormData(form)),[name]);});form._wartungSettingsFocusOutBound=true;}
      form.onreset=event=>{event.preventDefault();if(this.inlineSettingsQueued||this.pending)return;delete this.inlineSettingsDrafts?.[kind];this.inlineSettingsMessage(kind);this.scheduleBackgroundFlush();};
      form.onsubmit=event=>{event.preventDefault();this.shadowRoot.activeElement?.blur?.();};
    }
    this.syncInlineSettingsControls();
  }
  saveInlineSettings(kind,values,fields=Object.keys(values)){
    this.rememberInlineSettings(kind,values);const requested=Object.fromEntries(fields.filter(name=>Object.hasOwn(values,name)).map(name=>[name,values[name]]));
    this.inlineSettingsQueued=(this.inlineSettingsQueued||0)+1;this.syncInlineSettingsControls();
    const run=async()=>{
      while(this.pending||this.thresholdSaving)await new Promise(resolve=>setTimeout(resolve,30));
      const saved=this.inlineSettingsSavedValues(kind),value=Object.fromEntries(Object.entries(requested).map(([name,entry])=>[name,this.inlineSettingsValue(name,entry)]).filter(([name,entry])=>entry!==this.inlineSettingsValue(name,saved[name])));
      if(kind==='schedule'&&value.notification_frequency==='weekly'&&this.data.settings?.weekday==null)value.weekday=Number(this.inlineSettingsState('schedule').weekday);
      if(!Object.keys(value).length){this.rememberInlineSettings(kind,this.inlineSettingsDrafts?.[kind]||{});this.inlineSettingsMessage(kind);return true;}
      this.inlineSettingsSaving=true;this.pending=true;this.inlineSettingsMessage(kind,'Wird gespeichert …');
      try{
        await this.api(kind==='schedule'?'settings':'preferences',{revision:this.data.revision,value});this.data=await this.api('get');
      this.rememberInlineSettings(kind,this.inlineSettingsDrafts?.[kind]||{});this.inlineSettingsMessage(kind,'Gespeichert.');if(kind==='language'){this.uiLanguage=this.language();this.draw();}else if(this.tab!=='settings')this.body();

        return true;
      }catch(cause){
        let message=errorMessage(cause);if(/Zwischenzeitlich geändert|Daten wurden geändert/.test(cause?.originalMessage||message)){try{this.data=await this.api('get');}catch{}message=this.tr('Die Daten wurden zwischenzeitlich geändert. Deine Eingaben bleiben erhalten. Verlasse das Feld erneut, um es nochmals zu speichern.');}
        this.inlineSettingsMessage(kind,message,true);return false;
      }finally{this.pending=false;this.inlineSettingsSaving=false;}
    };
    const result=(this.inlineSettingsTail||Promise.resolve()).then(run,run).finally(()=>{this.inlineSettingsQueued--;this.syncInlineSettingsControls();this.scheduleBackgroundFlush();});this.inlineSettingsTail=result.catch(()=>false);return result;
  }
  walkthroughSteps(){
    const devices=Object.values(this.data?.devices||{}).filter(device=>!device.deleted_at&&!this.archived(device)&&!device.in_storage).sort((a,b)=>a.name.localeCompare(b.name,'de',{sensitivity:'base',numeric:true}));
    const device=devices.find(item=>item.battery_type&&!/fest.*verbaut/i.test(item.battery_type))||devices[0]||null;
    const hasDevice=!!device;
    const taskViews=(this.data?.views||[]).filter(item=>!item.automatic_battery);
    const task=taskViews.find(item=>!device||item.device_id===device.id)||taskViews[0]||null;
    return [
      {tab:'devices',target:'device-import',title:'Home-Assistant-Geräte importieren',text:'Wähle zuerst die Gerätegruppen für den Import. Prüfe dann in der Vorschau, welche Geräte du übernehmen möchtest. Fehlende Gerätemodelle werden automatisch angelegt.'},
      {tab:'types',target:'tab-types',title:'Gerätemodelle verstehen',text:'Zwei gleiche Fenstersensoren in Küche und Bad teilen sich ein Gerätemodell mit Foto, Kategorie und Batterietyp. Jedes Gerät hat seinen eigenen Bereich, eigene Aufgaben und eine eigene Historie.'},
      {tab:'devices',target:'device-create',title:'Gerät erfassen',text:'Wähle unter «Neues Gerät» ein vorhandenes Gerätemodell oder lege einmalig ein neues an. Unter «Mein Gerät» erfasst du zum Beispiel den Namen «Fenstersensor Küche» und den Bereich «Küche».'},
      {tab:'devices',deviceId:device?.id||null,target:hasDevice?'device-summary':'device-create',title:'Gerätedossier ansehen',text:hasDevice?'Hier siehst du das Gerätedossier mit Stammdaten, Aufgaben und Historie. Im nächsten Schritt geht es zurück zur Aufgabenübersicht.':'Nach dem Anlegen öffnest du ein Gerät, um sein Dossier mit Stammdaten, Aufgaben und Historie anzusehen.'},
      {tab:'tasks',target:'tasks-list',title:'Aufgabenübersicht',text:'In dieser Übersicht findest du fällige, bald fällige und geplante Aufgaben. Öffne im nächsten Schritt eine Aufgabe, um ihre Angaben anzusehen.'},
      {tab:'tasks',target:'tasks-list',title:'Aufgabe öffnen',text:task?'Ein Beispiel aus der Aufgabenliste ist geöffnet. Die Angaben werden hier nur angezeigt; mit «Weiter» kehrst du zur Einführung zurück.':'Hier erscheinen Aufgaben zu deinen Geräten. Wenn noch keine Aufgabe vorhanden ist, kannst du sie in einem Gerätedossier anlegen.',openRule:task?.rule_id||null},
      {tab:'batteries',target:'tab-batteries',title:'Verbrauchsmaterial verwalten',text:'Hier pflegst du Batterietypen und weitere Verbrauchsmaterialien. Bestände, Nachkaufschwellen, Gerätezuordnungen, Notizen und Shop-Links helfen bei der Planung.'},
      {tab:'log',target:'tab-log',title:'Log und Historie',text:'Im Log findest du erledigte Aufgaben und weitere Ereignisse mit Datum, Uhrzeit und Notizen. Über die Suche und den Jahresfilter kannst du Einträge eingrenzen.'},
      {tab:'settings',target:'tab-settings',title:'Einstellungen',text:'Hier passt du Batteriewarnungen, Home-Assistant-Meldungen, Währung und Sprache an. Kategorien und Ereignisarten lassen sich ebenfalls verwalten.'},
      {tab:'devices',target:'tab-devices',title:'Zur Geräteübersicht',text:'Zum Abschluss kehrst du zur Geräteübersicht zurück. Von dort öffnest du jederzeit ein Gerätedossier und setzt die Pflege fort.'}
    ];
  }
  walkthroughStorageKey(){return 'ha_wartung.walkthrough:'+String(this.activeTabUserId||'local');}
  maybeStartWalkthrough(){if(this.walkthroughAutoStarted||!this.data)return;this.walkthroughAutoStarted=true;const empty=!Object.values(this.data.devices||{}).some(device=>!device.deleted_at)&&!Object.values(this.data.rules||{}).some(rule=>!rule.deleted_at);if(!empty)return;try{if(localStorage.getItem(this.walkthroughStorageKey()))return;}catch{}this.startWalkthrough();}
  startWalkthrough(){this.typeManufacturer=this.deviceManufacturer=this.typeQuery='';this.typeCategory='';this.typeMissing='';this.recordFromTypes=false;this.deviceLayout='cards';this.tourStep=0;this.tab='devices';this.selected=null;this.deviceMode='active';this.categoryFilter='';this.area='';this.query='';this.taskPeriod='now';this.taskQuery='';this.persistActiveTab();this.draw();}
  finishWalkthrough(){if(this.dialogOpen)this.close();this.tourStep=null;try{localStorage.setItem(this.walkthroughStorageKey(),'done');}catch{}this.draw();}
  renderWalkthrough(){this.shadowRoot.querySelectorAll('.walkthrough-target').forEach(element=>element.classList.remove('walkthrough-target'));if(!Number.isInteger(this.tourStep))return;const steps=this.walkthroughSteps(),step=steps[this.tourStep];if(!step)return;const target=this.shadowRoot.querySelector(`[data-tour-target="${step.target}"]`);target?.classList.add('walkthrough-target');target?.scrollIntoView({block:'center',behavior:'smooth'});const card=document.createElement('section');card.className='walkthrough-card';card.setAttribute('role','region');card.setAttribute('aria-live','polite');card.setAttribute('aria-label',this.tr('Einführung'));card.innerHTML=`<div class="walkthrough-progress">${this.tourStep+1} / ${steps.length}</div><h2>${E(this.tr(step.title))}</h2><p>${E(this.tr(step.text))}</p><div class="actions">${this.tourStep?`<button type="button" data-action="tour-prev">${E(this.tr('Zurück'))}</button>`:''}${this.tourStep<steps.length-1?`<button type="button" data-action="tour-close">${E(this.tr('Einführung schliessen'))}</button>`:''}<button type="button" class="primary" data-action="tour-next">${E(this.tr(this.tourStep===steps.length-1?'Einführung beenden':'Weiter'))}</button></div>`;if(step.openRule){const dialog=this.shadowRoot.querySelector('dialog');if(dialog?.open){dialog.classList.add('walkthrough-task-preview');dialog.querySelectorAll('input,select,textarea').forEach(field=>field.disabled=true);const submit=dialog.querySelector('button[type=submit]');if(submit)submit.hidden=true;dialog.querySelector('form')?.append(card);return;}}this.shadowRoot.append(card);}
  lowBatteryDevices(d){
    return Object.values(d.devices).filter(device=>!device.deleted_at&&!device.in_storage&&!this.archived(device)
      &&device.battery_alert_enabled!==false&&this.batteryState(device).low);
  }
  metricRows(d){
    const devices=Object.values(d.devices).filter(device=>!device.deleted_at&&!device.in_storage&&!this.archived(device));
    const ids=new Set(devices.map(device=>device.id));
    const rows={devices,due:[],shopping:Object.values(d.shopping||{}).filter(item=>!item.done),
      warnings:this.lowBatteryDevices(d),completed:[],purchases:[],previousCosts:[],costs:[]};
    for(const view of d.views||[]){
      if(!ids.has(view.device_id)||!view.due||['ok','archived'].includes(view.status)||this.completedOneOff(view))continue;
      if(this.taskGroup(view)==='now')rows.due.push(view);
    }
    const year=d.today.slice(0,4);
    for(const log of Object.values(d.logs||{})){
      const device=d.devices[log.device_id];
      if(log.deleted_at||!device||device.deleted_at)continue;
      const priced=!device.hide_from_inventory&&this.hasCost(log);
      if(priced&&log.kind==='purchase'&&ids.has(log.device_id))rows.purchases.push(log);
      const eventYear=this.logEventYear(log);
      if(priced&&log.kind!=='purchase'){
        if(eventYear===year)rows.costs.push(log);
        else if(eventYear===String(Number(year)-1))rows.previousCosts.push(log);
      }
      if(eventYear!==year||log.undone_at)continue;
      if(log.rule_id||log.battery_stock_movement)rows.completed.push(log);
    }
    return rows;
  }
  metricMoney(entries,digits=2){
    const cents=this.costCents(entries);
    return (cents/100).toLocaleString(this.localeTag(),{minimumFractionDigits:digits,maximumFractionDigits:digits});
  }
  chartHeading(kind,title,year,years){
    const name=E(this.tr(title));
    const hint=E(this.tr('Kachel ziehen oder mit Alt und Pfeiltasten verschieben'));
    return `<button type="button" class="metric-handle" title="${hint}" aria-label="${name} · ${hint}" aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"></button><div class="metric-heading"><h2>${name}</h2><select data-chart-year="${kind}" aria-label="${name}"><option value="all"${year==='all'?' selected':''}>${E(this.tr('Alle'))}</option>${years.map(y=>`<option value="${y}"${y===year?' selected':''}>${y}</option>`).join('')}</select></div>`;
  }
  monthlyCharts(d){
    const current=d.today.slice(0,4);
    const logs=Object.values(d.logs||{}).filter(l=>!l.deleted_at&&!l.undone_at&&d.devices[l.device_id]&&!d.devices[l.device_id].deleted_at);
    const years=[...new Set([current,String(Number(current)-1),...logs.map(l=>this.logEventYear(l)).filter(y=>/^\d{4}$/.test(y)&&y<=current)])].sort().reverse();
    const yearFor=key=>this.chartYears?.[key]==='all'||years.includes(this.chartYears?.[key])?this.chartYears[key]:current;
    const tasks=yearFor('tasks'),costs=yearFor('costs');
    const matches=(log,year)=>year==='all'?years.includes(this.logEventYear(log)):this.logEventYear(log)===year;
    const completed=logs.filter(l=>matches(l,tasks)&&(l.rule_id||l.battery_stock_movement));
    const priced=logs.filter(l=>!d.devices[l.device_id].hide_from_inventory&&matches(l,costs)&&this.hasCost(l));
    return this.orderedMetrics([
      ['task-chart',this.yearlyChart(completed,tasks,years)],
      ['cost-chart',this.costChart(priced,costs,years)]
    ],'chartOrder').map(([,html])=>html).join('');
  }
  annualTrend(logs,years,costs){
    const first=Number(years[years.length-1]),last=Number(years[0]);
    const buckets=Array.from({length:last-first+1},()=>costs?[[],[]]:[[]]);
    for(const log of logs){
      const bucket=buckets[Number(this.logEventYear(log))-first];
      if(bucket)bucket[costs&&log.kind!=='purchase'?1:0].push(log);
    }
    const keys=costs?['Anschaffungskosten','Weitere Kosten']:['Erledigte Aufgaben'];
    const points=buckets.map(pair=>pair.map(entries=>costs?this.costCents(entries):entries.length));
    const min=Math.min(0,...points.flat()),max=Math.max(0,...points.flat());
    const y=value=>max===min?128:8+120*(max-value)/(max-min);
    const x=i=>100*(i+.5)/points.length;
    const lines=keys.map((_,j)=>{
      const coords=points.map((values,i)=>x(i)+','+y(values[j])).join(' ');
      const dots=points.map((values,i)=>`<i style="left:${x(i)}%;top:${y(values[j])}px"></i>`).join('');
      return `<div class="series-${j}"><svg viewBox="0 0 100 136" preserveAspectRatio="none"><polyline points="${coords}" fill="none" stroke="currentColor" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>${dots}</div>`;
    }).join('');
    const labels=buckets.map((pair,i)=>{
      const values=pair.map((entries,j)=>`<b class="series-${j}" title="${E(this.tr(keys[j]))}">${costs?E(this.metricMoney(entries,0)):entries.length}</b>`).join('');
      return `<li><strong>${first+i}</strong>${values}</li>`;
    }).join('');
    return `<div class="annual-scroll" tabindex="0"><div style="min-width:${points.length*(costs?70:50)}px">
      <div class="annual-lines" aria-hidden="true" style="--zero:${y(0)}px">${lines}</div>
      <ol style="grid-template-columns:repeat(${points.length},minmax(0,1fr))">${labels}</ol>
    </div></div>`;
  }
  costCents(entries){return entries.reduce((sum,entry)=>sum+Math.round(Number(entry.cost)*100),0);}
  costChart(logs,year,years){
    const buckets=Array.from({length:13},()=>[[],[]]);
    for(const log of logs){
      const m=Math.floor(historySortKey(log)/100)%100;
      buckets[m>0&&m<=12&&this.logMonth(log)!==year?m:0][log.kind==='purchase'?0:1].push(log);
    }
    const cents=entries=>this.costCents(entries);
    const peak=Math.max(1,...buckets.slice(1).flatMap(pair=>pair.map(entries=>Math.abs(cents(entries)))));
    const keys=['Anschaffungskosten','Weitere Kosten'];
    const legend=keys.map((key,i)=>`<span class="series-${i}">${E(this.tr(key))} · ${E(this.currency())} ${E(this.metricMoney(buckets.flatMap(pair=>pair[i]),0))}</span>`).join('');
    const header=`<section class="settings-card year-chart cost-chart" data-id="cost-chart">${this.chartHeading('costs','Kostenübersicht',year,years)}<div class="cost-legend">${legend}</div>`;
    const note=`<p class="small sub">${E(this.tr('Kosten von Geräten mit der Markierung «Im Inventar ausblenden» sind nicht enthalten.'))}</p>`;
    if(year==='all')return `${header}${this.annualTrend(logs,years,true)}${note}</section>`;
    const bars=buckets.slice(1).map((pair,i)=>{
      const month=new Date(Number(year),i,1).toLocaleDateString(this.localeTag(),{month:'short'}).replace('.','');
      const values=pair.map((entries,j)=>`<b class="series-${j}" title="${E(this.tr(keys[j]))}">${entries.length?E(this.metricMoney(entries,0)):'–'}</b>`).join('');
      const bars=pair.map((entries,j)=>`<i class="series-${j}" style="height:${Math.abs(cents(entries))/peak*100}%"></i>`).join('');
      return `<li>${values}<div class="cost-bars" aria-hidden="true">${bars}</div>${E(month)}</li>`;
    }).join('');
    const unknown=buckets[0].map((entries,i)=>entries.length?E(this.tr(keys[i]))+' '+E(this.metricMoney(entries,0)):'').filter(Boolean);
    return `${header}<ol>${bars}</ol>${unknown.length?'<p class="small sub">'+E(this.tr('Monat unbekannt'))+' · '+unknown.join(' · ')+'</p>':''}${note}</section>`;
  }
  yearlyChart(logs,year,years=[year]){
    if(year==='all')return `<section class="settings-card year-chart" data-id="task-chart">${this.chartHeading('tasks','Erledigte Aufgaben',year,years)}${this.annualTrend(logs,years,false)}</section>`;
    const months=Array(12).fill(0);
    for(const log of logs){
      const month=Math.floor(historySortKey(log)/100)%100;
      if(month&&month<=12&&this.logMonth(log)!==year)months[month-1]++;
    }
    const unknown=logs.length-months.reduce((a,b)=>a+b,0),peak=Math.max(1,...months);
    const columns=months.map((count,index)=>{
      const month=new Date(Number(year),index,1).toLocaleDateString(this.localeTag(),{month:'short'}).replace('.','');
      return `<li><b>${count}</b><span style="height:${count/peak*66}px"></span>${E(month)}</li>`;
    }).join('');
    return `<section class="settings-card year-chart" data-id="task-chart">${this.chartHeading('tasks','Erledigte Aufgaben',year,years)}<ol>${columns}</ol>${unknown?`<span class="small sub">${E(this.tr('Monat unbekannt'))} · ${unknown}</span>`:''}</section>`;
  }
  metricOrderKey(key){return (key==='chartOrder'?'ha_wartung.chart_order:':'ha_wartung.metric_order:')+(this.activeTabUserId||'local');}
  orderedMetrics(metrics,key='metricOrder'){
    if(!this[key]){
      try{this[key]=JSON.parse(localStorage.getItem(this.metricOrderKey(key)));}catch{}
      if(!Array.isArray(this[key]))this[key]=[];
    }
    const byId=new Map(metrics.map(m=>[m[0],m]));
    return [...new Set([...this[key],...byId.keys()])].filter(id=>byId.has(id)).map(id=>byId.get(id));
  }
  bindMetricDrag(root){
    this.bindAnalysisOrder(root,'.settings-metrics > button','metricOrder');
    this.bindAnalysisOrder(root,'.year-chart','chartOrder');
  }
  bindAnalysisOrder(root,selector,key){
    const tiles=[...root.querySelectorAll(selector)];
    const handle=tile=>key==='chartOrder'?tile.querySelector('.metric-handle'):tile;
    const move=(tile,target)=>{
      if(!target||tile===target)return;
      const order=tiles.map(t=>t.dataset.id);
      order.splice(tiles.indexOf(tile),1);
      order.splice(tiles.indexOf(target),0,tile.dataset.id);
      this[key]=order;
      try{localStorage.setItem(this.metricOrderKey(key),JSON.stringify(order));}catch{}
      this.body();
      const moved=root.querySelector(`${selector}[data-id="${tile.dataset.id}"]`);
      if(moved)handle(moved).focus({preventScroll:true});
    };
    let source,hover;
    const clearDrag=()=>{
      source?.classList.remove('moving');
      hover?.classList.remove('drop-target');
      source=hover=null;
    };
    for(const tile of tiles){
      const grip=handle(tile);
      grip.draggable=true;
      if(key==='chartOrder')grip.onclick=()=>move(tile,tiles.find(t=>t!==tile));
      tile.ondragstart=e=>{
        if(this.pending){e.preventDefault();return;}
        source=tile;
        e.dataTransfer.effectAllowed='move';
        e.dataTransfer.setData('application/x-wartung-metric',tile.dataset.id);
        tile.classList.add('moving');
      };
      tile.ondragover=e=>{
        if(!source)return;
        e.preventDefault();
        e.dataTransfer.dropEffect='move';
        hover?.classList.remove('drop-target');
        hover=tile;
        if(source!==tile)tile.classList.add('drop-target');
      };
      tile.ondrop=e=>{
        if(!source)return;
        e.preventDefault();
        const from=source;
        clearDrag();
        move(from,tile);
      };
      tile.ondragend=clearDrag;
      grip.onkeydown=e=>{
        if(!e.altKey||!e.key.startsWith('Arrow'))return;
        const columns=tiles.filter(t=>t.offsetTop===tiles[0].offsetTop).length;
        const delta={ArrowLeft:-1,ArrowRight:1,ArrowUp:-columns,ArrowDown:columns}[e.key];
        e.preventDefault();
        move(tile,tiles[tiles.indexOf(tile)+delta]);
      };
      grip.onpointerdown=e=>{
        if(e.button!==0||!e.isPrimary||this.pending)return;
        if(e.pointerType==='mouse'||!e.target.closest('.metric-handle'))return;
        e.preventDefault();
        // Keep the surrounding HA swipe handler from taking over a tile drag.
        e.stopPropagation();
        const {pointerId,clientX,clientY}=e;
        let dragged=false,target;
        tile.setPointerCapture(pointerId);
        tile.onpointermove=event=>{
          if(event.pointerId!==pointerId)return;
          if(!dragged&&Math.hypot(event.clientX-clientX,event.clientY-clientY)<6)return;
          dragged=true;
          tile.classList.add('moving');
          target?.classList.remove('drop-target');
          target=tiles.find(t=>{
            const r=t.getBoundingClientRect();
            return event.clientX>=r.left&&event.clientX<=r.right&&event.clientY>=r.top&&event.clientY<=r.bottom;
          });
          if(target!==tile)target?.classList.add('drop-target');
        };
        tile.onpointerup=tile.onpointercancel=tile.onlostpointercapture=event=>{
          if(event.pointerId!==pointerId)return;
          // Chrome can coalesce pointer moves. Use the actual release position.
          if(event.type==='pointerup')tile.onpointermove(event);
          tile.onpointermove=tile.onpointerup=tile.onpointercancel=tile.onlostpointercapture=null;
          tile.classList.remove('moving');
          target?.classList.remove('drop-target');
          if(!dragged||event.type!=='pointerup')return;
          const suppress=click=>click.stopImmediatePropagation();
          tile.addEventListener('click',suppress,{capture:true,once:true});
          setTimeout(()=>tile.removeEventListener('click',suppress,true),0);
          move(tile,target);
        };
      };
    }
  }
  settingsMetrics(d){
    const rows=this.metricRows(d),year=d.today.slice(0,4);
    const metrics=[
      ['devices','Aktive Geräte','accent','devices'],
      ['due','Jetzt fällige Aufgaben',rows.due.length?'today':'done','tasks'],
      ['shopping','Offene Nachkäufe','violet'],
      ['warnings','Batteriewarnungen',rows.warnings.length?'late':'done'],
      ['completed','Erledigte Aufgaben','done'],
      ['purchases','Anschaffungskosten','planned'],
      ['previousCosts','Weitere Kosten','planned','costs'],
      ['costs','Weitere Kosten','accent']
    ];
    let detail='';
    const hint=E(this.tr('Kachel ziehen oder mit Alt und Pfeiltasten verschieben'));
    const tiles=this.orderedMetrics(metrics).map(([id,label,tone,icon=id])=>{
      const entries=rows[id],money=['purchases','previousCosts','costs'].includes(id),expanded=this.openMetric===id;
      const title=this.tr(label)+(id==='previousCosts'?' '+(Number(year)-1):['completed','costs'].includes(id)?' '+year:'');
      const value=money?this.metricMoney(entries,0):entries.length;
      if(expanded)detail=this.metricDetail(id,title,entries);
      return `<button type="button" data-action="metric" title="${hint}" aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight Alt+ArrowUp Alt+ArrowDown" data-id="${id}" data-tone="${tone}" aria-expanded="${expanded}" aria-controls="metric-detail">
        <span class="metric-label">${E(title)}</span>${this.panelIcon(icon)}<span class="metric-handle" aria-hidden="true"></span>
        <strong class="metric-value${money?' money':''}">${money?'<small>'+E(this.currency())+'</small> ':''}${E(value)}</strong></button>`;
    }).join('');
    return `<div class="settings-metrics">${tiles}</div><section id="metric-detail" class="settings-card" ${detail?'':'hidden'}>${detail}</section>${this.monthlyCharts(d)}`;
  }
  metricDetail(id,title,entries){
    const heading=id==='purchases'?title+' · '+this.tr('Aktive Geräte'):title;
    const head=`<div class="metric-heading"><h2>${E(this.tr(heading))} <span class="tag count-tag">${entries.length}</span></h2>${this.button('metric','Details schliessen',id)}</div>`;
    if(!entries.length)return head+'<p>'+E(this.tr('Keine passenden Einträge.'))+'</p>';
    if(id==='due')return head+'<div class="task-grid">'+entries.sort((a,b)=>this.taskSort(a,b)).map(v=>this.task(v)).join('')+'</div>';
    if(id==='shopping')return head+'<div class="task-grid">'+entries.map(x=>this.shoppingRow(x)).join('')+'</div>';
    const devices=id==='devices'||id==='warnings';
    entries.sort(devices?(a,b)=>a.name.localeCompare(b.name,this.localeTag()):compareHistory);
    return head+entries.map(entry=>{
      const device=devices?entry:this.data.devices[entry.device_id];
      const name=this.button('record',device.name,device.id,'class="device-name"');
      const info=devices?device.area:entry.note||this.data.rules[entry.rule_id]?.name||this.eventTypeLabel(entry.kind);
      const date=devices?'':dateText(entry.event_date||entry.event_period)||this.tr('Datum unbekannt');
      const amount=id==='warnings'?this.batteryState(device).value+' %':
        ['purchases','previousCosts','costs'].includes(id)?this.currency()+' '+this.metricMoney([entry],0):'';
      return `<div class="metric-row"><div>${name}${info?'<div class="small sub">'+E(info)+'</div>':''}</div><div>${E(date)}<strong>${E(amount)}</strong></div></div>`;
    }).join('');
  }
  settingsView(d){return `<section class="settings-card"><h2>Erste Schritte</h2><p>Die Einführung führt vom Home-Assistant-Import über die Gerätemodelle, das Gerätedossier und eine Batterie-Wartungsaufgabe zu Verbrauchsmaterial, Log und Einstellungen. Zum Schluss geht es zurück zur Geräteübersicht.</p><div class="actions settings-actions">${this.button('startwalkthrough','Einführung starten')}</div></section>${this.generalSettingsCard(d)}<details class="settings-card settings-categories"><summary>Kategorien bearbeiten <span class="tag count-tag">${this.categories().length}</span></summary>${this.categoryEditor().replace('<h2>Kategorien</h2>','')}</details>${this.eventTypesSettings()}${this.dataCheckSettings()}<section class="settings-card"><h2>Daten exportieren und importieren</h2><p>Alle Wartungsdaten als JSON-Datei speichern oder aus einer solchen Datei wiederherstellen: Geräte inklusive Archiv und Papierkorb, Aufgaben, Historie, Verbrauchsmaterial und Einstellungen.</p><div class="actions settings-actions">${this.button('export','Daten exportieren')}${this.button('restore','Daten importieren')}</div></section><section class="settings-card"><h2>Daten zurücksetzen</h2><p>Geräte, Aufgaben, Historie und Verbrauchsmaterial zurücksetzen. Kategorien, Ereignisarten und allgemeine Einstellungen bleiben erhalten.</p><div class="actions settings-actions">${this.button('resetalldata','Daten zurücksetzen')}</div></section><p class="small sub settings-version">Version ${E(d.version)} · ${E(d.version_date||'')}</p>`;}
  async readDirectoryFile(file){
    if(!file||typeof file.text!=='function'||!file.size)throw Error('Bitte eine Exportdatei auswählen.');
    if(file.size>200000000)throw Error(this.tr('Ungültige Bildbibliothek.'));
    let value;try{value=JSON.parse(await file.text());}catch{throw Error('Die Datei enthält kein gültiges JSON.');}
    const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
    if(!object(value)||(![1,2].includes(value.schema)||(value.schema===2&&!object(value.device_types)))||!Number.isSafeInteger(value.revision)||value.revision<0||!object(value.settings)||['devices','rules','logs','shopping','imports','operations'].some(key=>!object(value[key])))throw Error('Die Datei ist kein unterstützter vollständiger Wartungs-Manager-Export.');
    return value;
  }
  async initialCapture(){
    this.reg=await this.api('registry');const overview=await this.api('initial_capture_preview');
    this.modal('Sammelerfassung · Gerätegruppen', '<p>Wähle die Gerätegruppen für die Vorschau. Beim Import werden fehlende Gerätemodelle automatisch angelegt.</p>'+overview.types.filter(type=>type.count).map(type=>`<label class="check"><input type="checkbox" name="capture_type" value="${E(type.id)}"><span>${E(type.name)}<br><span class="small sub">${type.existing_count} bereits erfasst · ${type.new_count} neu${type.conflict_count?' · '+type.conflict_count+' mögliche Dubletten':''}</span></span></label>`).join('')+'<p class="small sub">'+E(this.tr('Empfehlung: Falls eine KI an Deine Home Assistant Instanz angeschlossen ist, lass dir die Gerätedaten aus Rechnungen oder anderen Informationsquellen durch die KI anreichern. Sie kann auch Gerätebilder suchen und freistellen.'))+'</p>',async form=>{
      const types=form.getAll('capture_type');if(!types.length)throw Error('Bitte mindestens eine Gerätegruppe auswählen.');
      const preview=await this.api('initial_capture_preview',{types});this.close();
      if(!preview.candidates.length){this.modal('Sammelerfassung · Vorschau','<p>Keine neuen Geräte für diese Auswahl. Bereits erfasste Geräte und mögliche Dubletten werden übersprungen.</p>'+(preview.skipped.length?'<details><summary>'+preview.skipped.length+' übersprungene Geräte anzeigen</summary>'+preview.skipped.map(device=>'<p class="small"><strong>'+E(device.name)+'</strong> · '+E(device.reason)+'</p>').join('')+'</details>':''),()=>this.close(),'Schliessen');return;}
      const rows=preview.candidates.map(device=>`<label class="check" data-bulk-search="${E([device.name,device.area,device.manufacturer,device.model].filter(Boolean).join(' '))}"><input type="checkbox" name="capture_device" value="${E(device.id)}" checked><span><strong>${E(device.name)}</strong><br><span class="small sub">${E([device.area,device.manufacturer,device.model].filter(Boolean).join(' · '))}</span></span></label>`).join('');
      this.modal('Sammelerfassung · Vorschau','<p><strong>'+preview.candidates.length+' neue Geräte</strong> · '+preview.skipped.length+' bereits erfasste oder mögliche Dubletten übersprungen.</p><p class="small sub">Prüfe die Auswahl. Anders benannte manuelle Geräteakten können nicht zuverlässig erkannt werden; wähle solche Geräte hier ab. Ein Textfilter ändert die Auswahl nicht.</p><label>Geräte filtern<input type="search" data-bulk-filter placeholder="Name, Bereich oder Typ"></label>'+rows+(preview.skipped.length?'<details><summary>Übersprungene Geräte anzeigen</summary>'+preview.skipped.map(device=>'<p class="small"><strong>'+E(device.name)+'</strong> · '+E(device.reason)+'</p>').join('')+'</details>':'')+'<label class="check"><input type="checkbox" name="capture_confirm" required>Ich habe die Auswahl geprüft.</label>',async values=>{
        const ids=values.getAll('capture_device');if(!ids.length)throw Error('Bitte mindestens ein neues Gerät auswählen.');if(!values.has('capture_confirm'))throw Error('Bitte die Auswahl bestätigen.');
        const result=await this.change('initial_capture_commit',{types,device_ids:ids,confirmed:true});if(result)this.notice(result.created+' Geräte erfasst.');
      },'Ausgewählte Geräte erfassen');
    },'Vorschau anzeigen');
  }
  batteryThresholdHelperInfo(threshold=this.batteryThreshold()){
    const present=!!this._hass?.states?.[threshold.entity];
    if(threshold.entity==='input_number.batterien_schwellwert')return 'Gespeichert im Home-Assistant-Helfer <code>'+E(threshold.entity)+'</code>. '+(present?'Der vorhandene Wert bleibt erhalten.':'Der Helfer wird nur angelegt, wenn du die Schaltfläche unten betätigst.');
    return 'Gespeichert im Home-Assistant-Helfer <code>'+E(threshold.entity)+'</code>. Der ausgewählte Helfer wird verwendet; sein bestehender Wert bleibt erhalten.';
  }
  batteryThresholdEditor(){
    const threshold=this.batteryThreshold(),limits=this.batteryThresholdLimits(),needsCreate=threshold.entity==='input_number.batterien_schwellwert'&&!this._hass?.states?.[threshold.entity];
    const createButton=needsCreate?'<div class="actions settings-actions">'+this.button('createbatteryhelper','Schwellenwert-Helfer anlegen','','type="button"')+'</div>':'';
    return `<h2>Batteriewarnung</h2><label class="battery-threshold-setting" for="battery-threshold-input"><div class="battery-threshold-value"><input id="battery-threshold-input" type="range" min="${E(limits.min)}" max="${E(limits.max)}" step="${E(limits.step)}" value="${E(threshold.value)}" aria-label="Batterieschwellenwert in Prozent" aria-describedby="battery-threshold-hint" ${threshold.valid&&!this.pendingBatteryHelperSelection()?'':'disabled'}><output id="battery-threshold-output" for="battery-threshold-input">${E(threshold.value)} %</output></div></label><p id="battery-threshold-hint" class="small sub">${E(this.batteryThresholdHint(threshold))}</p><p id="battery-threshold-helper" class="small sub">${this.batteryThresholdHelperInfo(threshold)}</p>${createButton}<p id="battery-threshold-status" class="small" role="status" aria-live="polite">${E(this.helperCheckError||'')}</p>`;
  }
  syncBatteryThresholdControl(){
    const input=this.shadowRoot.querySelector('#battery-threshold-input');if(!input)return;
    const threshold=this.batteryThreshold(),limits=this.batteryThresholdLimits();
    input.min=String(limits.min);input.max=String(limits.max);input.step=String(limits.step);
    input.disabled=!!(this.thresholdSaving||this.inlineSettingsSaving||this.pendingBatteryHelperSelection()||!threshold.valid);
    if(!this.thresholdSaving&&this.shadowRoot.activeElement!==input)input.value=String(threshold.value);
    const output=this.shadowRoot.querySelector('#battery-threshold-output');if(output)output.textContent=input.value+' %';
    this.shadowRoot.querySelector('#battery-threshold-hint').textContent=this.tr(this.batteryThresholdHint(threshold));const info=this.shadowRoot.querySelector('#battery-threshold-helper');if(info){const html=this.batteryThresholdHelperInfo(threshold);const key=this.language()+html;
      if(info._renderedHelper!==key){
        info.innerHTML=html;
        this.translateTree(info);
        info._renderedHelper=key;
      }}const createButton=this.shadowRoot.querySelector('[data-action="createbatteryhelper"]');if(createButton)createButton.hidden=threshold.entity!=='input_number.batterien_schwellwert'||!!this._hass?.states?.[threshold.entity];
  }
  bindBatteryThresholdControl(){
    const input=this.shadowRoot.querySelector('#battery-threshold-input');if(!input)return;
    input.oninput=()=>{this.shadowRoot.querySelector('#battery-threshold-output').textContent=input.value+' %';};
    input.onchange=()=>this.saveBatteryThreshold(input);
    input.onkeydown=event=>{if(event.key==='Enter'){event.preventDefault();input.blur();}};
  }
  async saveBatteryThreshold(input){
    if(this.thresholdSaving||this.inlineSettingsSaving||this.pending||this.pendingBatteryHelperSelection())return;
    const status=this.shadowRoot.querySelector('#battery-threshold-status'),threshold=this.batteryThreshold(),value=Number(input.value);
    status.className='small';
    if(!threshold.valid){status.textContent=this.tr('Der Schwellenwert-Helfer ist nicht verfügbar.');return;}
    if(input.value.trim()===''||!Number.isFinite(value)||!input.checkValidity()){status.className='small errors';status.textContent=this.tr(`Bitte einen Wert zwischen ${input.min} und ${input.max} in Schritten von ${input.step} eingeben.`);return;}
    if(value===threshold.value){status.textContent='';return;}
    this.thresholdSaving=true;input.disabled=true;status.textContent=this.tr('Wird gespeichert …');
    try{
      await this._hass.callService('input_number','set_value',{entity_id:threshold.entity,value});
      status.textContent=this.tr(`Schwellenwert auf ${value} % gespeichert.`);
    }catch(error){status.className='small errors';status.textContent=this.tr(errorMessage(error));}
    finally{this.thresholdSaving=false;input.disabled=!this.batteryThreshold().valid;}
  }
  async createBatteryThresholdHelper(){
    const entity=this.batteryThresholdEntity(),id='batterien_schwellwert',status=this.shadowRoot.querySelector('#battery-threshold-status');
    if(entity!=='input_number.batterien_schwellwert'){this.helperCheckError='Bitte wähle zuerst den Standardhelfer aus, um ihn anzulegen.';if(status)status.textContent=this.tr(this.helperCheckError);return;}
    if(this._hass?.states?.[entity]){this.helperCheckError='Der Helfer ist bereits vorhanden.';if(status)status.textContent=this.tr(this.helperCheckError);return;}
    if(this.helperCreationPromise)return this.helperCreationPromise;
    const button=this.shadowRoot.querySelector('[data-action="createbatteryhelper"]');if(button)button.disabled=true;
    if(status){status.className='small';status.textContent=this.tr('Helfer wird angelegt …');}
    const create=async()=>{
      if(this._hass?.states?.[entity])return false;
      const helpers=await this._hass.callWS({type:'input_number/list'});
      if(helpers.some(helper=>helper.id===id))return false;
      try{const existing=await this._hass.callWS({type:'config/entity_registry/get',entity_id:entity});if(existing)throw Error('Für diese Entitäts-ID existiert bereits ein Eintrag. Bitte prüfe den Helfer in Home Assistant.');}catch(error){if(!['not_found','entity_not_found'].includes(error?.code))throw error;}
      const created=await this._hass.callWS({type:'input_number/create',name:'Batterien Schwellwert',min:0,max:100,step:1,mode:'slider',unit_of_measurement:'%',initial:20,icon:'mdi:battery-alert'});
      if(created.id!==id){await this._hass.callWS({type:'input_number/delete',input_number_id:created.id});const current=await this._hass.callWS({type:'input_number/list'});if(!current.some(helper=>helper.id===id))throw Error('Home Assistant konnte den Helfer nicht unter der vorgesehenen Entitäts-ID anlegen.');}
      return true;
    };
    this.helperCreationPromise=(async()=>{try{
      let created;
      if(globalThis.navigator?.locks)created=await navigator.locks.request('wartungs-manager-battery-helper',create);
      else if(globalThis.__wartungBatteryHelperCreate)created=await globalThis.__wartungBatteryHelperCreate;
      else{globalThis.__wartungBatteryHelperCreate=create();try{created=await globalThis.__wartungBatteryHelperCreate;}finally{delete globalThis.__wartungBatteryHelperCreate;}}
      this.helperCheckError='';if(status)status.textContent=this.tr(created?'Helfer angelegt. Home Assistant aktualisiert die Anzeige.':'Der Helfer ist bereits vorhanden. Home Assistant aktualisiert die Anzeige.');
    }catch(error){this.helperCheckError='Der Batterieschwellenwert-Helfer konnte nicht angelegt werden: '+errorMessage(error);if(status){status.className='small errors';status.textContent=this.tr(this.helperCheckError);}}
    finally{this.helperCreationPromise=null;if(button)button.disabled=false;}})();
    return this.helperCreationPromise;
  }
  batteryThreshold(){
    const entity=this.batteryThresholdEntity();
    const raw=String(this._hass?.states?.[entity]?.state??'').trim();
    const value=raw!==''?Number(raw):NaN;
    const valid=Number.isFinite(value)&&value>=0&&value<=100;
    return {entity,value:valid?value:20,valid};
  }
  batteryThresholdLabel(threshold=this.batteryThreshold()){return `${threshold.valid?'Warnschwelle':'Ersatzschwelle'} ${threshold.value} %`;}
  batteryState(d){
    const entity=d.battery_entity_id;
    const state=entity?this._hass?.states?.[entity]:null;
    const raw=state?.state;
    const value=typeof raw==='string'&&raw.trim()!==''?Number(raw):NaN;
    const percentage=Number.isFinite(value)&&value>=0&&value<=100&&(state?.attributes?.unit_of_measurement==='%'||state?.attributes?.device_class==='battery');
    return {value:percentage?value:null,text:percentage?`Batterie: ${Number(value.toFixed(1))} %`:entity?'Batterie: unbekannt':'Batterie: kein Sensor',low:percentage&&value<this.batteryThreshold().value,title:entity?`Home Assistant: ${entity}${state?.last_updated?' · Aktualisiert: '+dateTimeText(state.last_updated,this.localeTag()):''}`:'Für dieses Gerät ist kein Batteriestand-Sensor zugeordnet.'};
  }
  batteryTasks(){
    if(!this.data)return [];
    return Object.values(this.data.devices).filter(d=>!d.deleted_at&&!d.in_storage&&!this.archived(d)).flatMap(d=>{
      const b=this.batteryState(d);if(!b.low||d.battery_alert_enabled===false)return [];
      const existing=this.data.views.some(v=>v.device_id===d.id&&['due','overdue','soon'].includes(v.status)&&/batterie/i.test(v.name));
      if(existing)return [];
      return [{rule_id:'battery:'+d.id,device_id:d.id,device_name:d.name,area:d.area,name:'Batterien wechseln',status:'due',due:null,automatic_battery:true,battery_value:b.value}];
    });
  }
  batteryReading(state){
    if(state.value===null)return E(this.tr('Unbekannt'));
    return `<span class="battery-meter" style="--level:${state.value}%" data-tone="${state.low?'late':'done'}" aria-hidden="true"></span> ${Number(state.value.toFixed(1))} %`;
  }
  batteryBadge(d){
    if(!d.battery_type&&!d.battery_entity_id)return '';
    const b=this.batteryState(d);
    return `<span class="tag battery-level${b.low?' battery-low':''}" data-battery-device="${E(d.id)}" title="${E(b.title)}">${this.batteryReading(b)}</span>`;
  }
  updateBatteryBadges(){
    for(const el of this.shadowRoot.querySelectorAll?.('[data-battery-device]')||[]){
      const d=this.data.devices[el.dataset.batteryDevice];if(!d)continue;
      const b=this.batteryState(d);el.innerHTML=this.batteryReading(b);el.title=this.tr(b.title);el.classList.toggle('battery-low',b.low);
    }
  }
  linkedDeviceIds(d){
    return [...new Set([...(d.related_devices||[]).map(link=>link.id),...Object.values(this.data.devices).filter(other=>(other.related_devices||[]).some(link=>link.id===d.id)).map(other=>other.id)])].filter(id=>id!==d.id&&this.data.devices[id]&&!this.data.devices[id].deleted_at).sort((a,b)=>this.data.devices[a].name.localeCompare(this.data.devices[b].name,'de',{sensitivity:'base',numeric:true}));
  }
  haDeviceName(d){return this.reg?.devices?.find(device=>device.id===d.ha_device_id)?.name||d.name;}
  relatedDevices(d){
    const links=this.linkedDeviceIds(d).map(id=>this.button('record',this.data.devices[id].name,id,'class="tag device-link-tag"'));
    return `<section class="device-relations"><h3>Verknüpfte Geräte</h3><div class="device-link-tags">${links.join('')||'-'}</div></section>`;
  }
  bindBatteryFields(dialog){
    const battery=dialog.querySelector('[name=battery_type]'),selector=dialog.querySelector('[name=device_type_id]');
    if(!battery&&!selector)return;
    const master=dialog.querySelector('.type-master'),info=dialog.querySelector('[data-type-info]');
    const checkbox=dialog.querySelector('[name=battery_alert_enabled]'),quantity=dialog.querySelector('[name=battery_quantity]');
    let hadBattery;
    const update=()=>{
      const type=this.data.device_types?.[selector?.value];
      if(master)master.disabled=master.hidden=!!type;
      if(info)info.textContent=type?this.typeInfo(type):'';
      const hasType=!!String(type?type.battery_type||'':battery?.value||'').trim();
      if(quantity){quantity.closest('label').hidden=!hasType;quantity.disabled=!hasType;}
      const picker=dialog.querySelector('[name=battery_sensor_id]');
      const hasBattery=picker?.value!=='none'&&(hasType||!!picker?.dataset?.entity||!!picker?.value);
      if(checkbox){
        checkbox.closest('label').hidden=!hasBattery;
        checkbox.disabled=!hasBattery;
        if(!hasBattery)checkbox.checked=false;
        else if(hadBattery===false)checkbox.checked=true;
      }
      hadBattery=hasBattery;
    };
    for(const field of [battery,selector,dialog.querySelector('[name=battery_sensor_id]')])if(field){
      field.addEventListener('input',update);
      field.addEventListener('change',update);
    }
    update();
  }
  relatedDeviceRow(id){
    const target=this.data.devices[id];if(!target||target.deleted_at)return '';
    return `<div class="related-edit-row" data-related-row><div class="related-edit-title"><strong>${E(target.name)}</strong><button type="button" data-related-remove aria-label="${E('Verknüpfung mit '+target.name+' entfernen')}">Entfernen</button></div><input type="hidden" name="related_device_id" value="${E(id)}"></div>`;
  }
  relatedDeviceEditor(d,{compact=false,heading='Verknüpfte Geräte'}={}){
    const ids=this.linkedDeviceIds(d);
    return `<section class="related-editor" data-related-compact="${compact}" aria-label="Verknüpfte Geräte bearbeiten"><h3>${E(this.tr(heading))}</h3>${compact?'':'<p class="small sub">Geräte auswählen und verknüpfen. Änderungen werden mit „Speichern“ übernommen.</p>'}<input type="hidden" name="related_self_id" value="${E(d.id||'')}"><div data-related-rows>${ids.map(id=>this.relatedDeviceRow(id)).join('')}</div><label>Gerät suchen<input type="search" data-related-search placeholder="Gerätename, Bereich oder Typ" autocomplete="off"></label><div data-related-results class="related-search-results" aria-live="polite">${compact?'':'<p class="small sub">Gerätenamen oder Bereich eingeben.</p>'}</div></section>`;
  }
  bindRelatedDeviceEditor(dialog){
    const editor=dialog.querySelector('.related-editor');if(!editor)return;
    const search=editor.querySelector('[data-related-search]'),rows=editor.querySelector('[data-related-rows]'),results=editor.querySelector('[data-related-results]'),self=editor.querySelector('[name=related_self_id]').value;
    const impact=dialog.querySelector('[data-model-impact]');
    const render=()=>{
      if(impact)impact.textContent=this.modelImpact(rows.querySelectorAll('[name=related_device_id]').length);
      const query=searchText(search.value);if(!query){results.innerHTML=editor.dataset.relatedCompact==='true'?'':'<p class="small sub">Gerätenamen oder Bereich eingeben.</p>';return;}
      const selected=new Set([...rows.querySelectorAll('[name=related_device_id]'),...editor.querySelectorAll('[data-related-exclude]')].map(input=>input.value));
      const found=Object.values(this.data.devices).filter(device=>!device.deleted_at&&device.id!==self&&!selected.has(device.id)&&query.split(' ').every(word=>searchText([device.name,device.area,device.manufacturer,device.model].filter(Boolean).join(' ')).includes(word))).sort((a,b)=>a.name.localeCompare(b.name));
      results.innerHTML=found.slice(0,10).map(device=>`<button type="button" data-related-add="${E(device.id)}"><strong>${E(device.name)}</strong><span class="small sub">${E([device.area,device.manufacturer,device.in_storage?'Lager':this.archived(device)?'Archiv':''].filter(Boolean).join(' / '))}</span></button>`).join('')||(found.length?'':'<p class="small sub">Keine weiteren passenden Geräte gefunden.</p>');
      if(found.length>10)results.innerHTML+='<p class="small sub">10 von '+found.length+' Treffern. Bitte die Suche eingrenzen.</p>';
    };
    search.oninput=render;search.onkeydown=event=>{if(event.key==='Enter')event.preventDefault();};
    editor.onclick=event=>{
      const remove=event.target.closest('[data-related-remove]');if(remove){remove.closest('[data-related-row]').remove();render();return;}
      const add=event.target.closest('[data-related-add]');if(!add)return;
      const id=add.dataset.relatedAdd;if([...editor.querySelectorAll('[data-related-exclude]')].some(input=>input.value===id)||id===self||[...rows.querySelectorAll('[name=related_device_id]')].some(input=>input.value===id))return;
      rows.insertAdjacentHTML('beforeend',this.relatedDeviceRow(id));render();rows.lastElementChild?.querySelector('button')?.focus();
    };
  }
  usageDeviceEditor(ids=[],automatic=[],compact=false){
    const auto=new Set(automatic.map(device=>device.id));
    const editor=this.relatedDeviceEditor({related_devices:ids.filter(id=>!auto.has(id)).map(id=>({id}))},{compact})
      .replace('<h3>Verknüpfte Geräte</h3>','<h3>Benötigt für</h3>')
      .replace('Geräte auswählen und verknüpfen. Änderungen werden mit „Speichern“ übernommen.',compact?'':'Geräte auswählen, die dieses Verbrauchsmaterial benötigen. Änderungen werden mit „Speichern“ übernommen.');
    return '<div class="usage-editor">'+editor.replace('<div data-related-rows>',automatic.map(device=>`<input type="hidden" data-related-exclude value="${E(device.id)}">`).join('')+(automatic.length&&!compact?'<p class="small sub">Automatisch über den Batterietyp: '+automatic.map(device=>E(device.name)).join(', ')+'. Diese Zuordnung änderst du in den Gerätedaten.</p>':'')+'<div data-related-rows>')+'</div>';
  }
  batteryTypeEditor(id=null){
    const data=this.data,editing=id!==null,row=editing?this.batteryInventory().find(item=>item.type===id):null;
    if(editing&&!row)throw Error('Batterietyp wurde nicht gefunden.');
    const type=editing?id:'',manual=editing?(data.settings?.battery_device_links?.[id]||[]):[],automatic=editing?row.devices.filter(device=>batteryType(String(device.battery_type||''))===id):[];
    const rechargeable=editing&&data.settings?.battery_rechargeable_types?.includes(id),noRestock=rechargeable||editing&&data.settings?.battery_no_restock?.includes(id);
    const fields='<div class="fields paired-fields battery-type-fields">'+this.field('battery_type','Batterietyp',type)+'<label class="check"><input type="checkbox" name="rechargeable" '+(rechargeable?'checked':'')+'>Akku-Batterie</label>'+this.field('quantity','Bestand in Stück',editing?row.quantity:1,'number').replace('min="0"','min="-100000"')+'</div>'+
      '<div class="fields paired-fields battery-restock-fields">'+this.field('threshold','Nachkaufen bei diesem Bestand oder weniger',editing?(data.settings?.battery_inventory_thresholds?.[id]??1):1,'number')+'<label class="check"><input type="checkbox" name="no_restock" '+(noRestock?'checked':'')+'>Nicht nachkaufen</label></div>'+this.field('notes','Notizen',editing?(data.settings?.battery_notes?.[id]??''):'','textarea')+this.shopField(editing?(data.settings?.battery_shop_urls?.[id]||''):'')+this.usageDeviceEditor(manual,automatic,true);
    this.modal(editing?'Batterietyp bearbeiten':'Batterietyp hinzufügen',fields,f=>{
      const newType=String(f.get('battery_type')||'').trim(),raw=f.get('quantity'),quantity=Number(raw),threshold=Number(f.get('threshold')),isRechargeable=f.get('rechargeable')==='on',suppress=isRechargeable||f.get('no_restock')==='on',notes=String(f.get('notes')??''),shop=this.shopFormValue(f),deviceIds=this.readRelatedDevices(f).map(link=>link.id);
      if(!newType)throw Error('Bitte einen Batterietyp angeben.');
      if(raw===''||!Number.isInteger(quantity)||quantity>(100000)||quantity<(editing?-100000:0))throw Error(editing?'Bitte einen ganzzahligen Bestand angeben.':'Bitte einen gültigen Anfangsbestand angeben.');
      if(f.get('threshold')===''||!Number.isInteger(threshold)||threshold<0||threshold>100000)throw Error('Bitte eine gültige Nachkauf-Schwelle eingeben.');
      if(notes.length>20000)throw Error('Notizen dürfen höchstens 20000 Zeichen enthalten.');
      if(editing)return this.change('edit_battery_type',{type:id,new_type:newType,quantity,threshold,no_restock:suppress,rechargeable:isRechargeable,notes,...shop,device_ids:deviceIds});
      if(this.batteryInventory().some(item=>item.type.toLocaleLowerCase()===newType.toLocaleLowerCase()))throw Error('Dieser Batterietyp existiert bereits. Bitte den Bestand ändern.');
      return this.change('battery_inventory',{stocks:{[newType]:quantity},thresholds:{[newType]:threshold},notes:{[newType]:notes},shop_urls:{[newType]:shop.shop_url},no_restock:{[newType]:suppress},rechargeable:{[newType]:isRechargeable},device_links:{[newType]:deviceIds}});
    },'Speichern',editing?this.button('deletebatterytype','Entfernen',id,'type="button" class="inventory-remove"'):'');
  }
  usageDeviceLinks(ids=[],options={}){
    const devices=[...new Set(ids)].map(id=>this.data.devices[id]).filter(device=>device&&!device.deleted_at);
    const count=devices.length+' Gerät'+(devices.length===1?'':'e');
    const summary=options.inventory?'<span class="inventory-usage-desktop">Benötigt für '+count+'</span><span class="inventory-usage-mobile">'+count+'</span>':'Benötigt für '+count;
    return '<details class="small material-devices'+(options.inventory?' inventory-usage':'')+'"'+(options.inventory?' data-preserve-key="material-usage:'+E(options.key)+'"':'')+'><summary>'+summary+'</summary><div class="usage-device-tags">'+devices.map(device=>this.button('record',device.name,device.id)).join('')+'</div></details>';
  }
  readRelatedDevices(form){
    const ids=form.getAll('related_device_id'),self=form.get('related_self_id'),seen=new Set();
    return ids.map(id=>{const target=this.data.devices[id];if(!target||target.deleted_at||id===self||seen.has(id))throw Error('Bitte unterschiedliche, vorhandene Geräte verknüpfen.');seen.add(id);return {id};});
  }
  categoryEditor(){return '<h2>Kategorien</h2><p class="sub small">Am Griff ziehen, um die Reihenfolge der Gerätekategorien zu ändern. Auf einen Kategorienamen klicken, um die zugeordneten Geräte anzuzeigen.</p><div class="category-order">'+this.categories().map(name=>{const count=Object.values(this.data.devices).filter(d=>!d.deleted_at&&this.category(d)===name).length;return `<div class="category-order-row" draggable="true" data-category-name="${E(name)}"><span class="category-drag event-type-drag" tabindex="0" role="button" aria-label="${E(name+': Reihenfolge mit Pfeiltasten ändern oder ziehen')}">⠿</span><button type="button" class="category-name-link" data-action="showcategory" data-id="${E(name)}" aria-label="Geräte der Kategorie ${E(name)} anzeigen" title="Geräte dieser Kategorie anzeigen">${E(name)} <span class="small sub">(${count} ${count===1?'Gerät':'Geräte'})</span></button><div class="actions">${this.button('renamecategory','Umbenennen',name)}${this.button('deletecategory','Entfernen',name)}</div></div>`;}).join('')+'</div>'+this.button('addcategory','Kategorie hinzufügen');}

  async saveEventTypeOrder(order,focusId){
    try{await this.change('save_event_type_order',{order});}catch{this.body();}finally{const section=this.shadowRoot.querySelector('.settings-event-types');if(section){section.open=true;if(focusId)[...section.querySelectorAll('[data-event-type-id]')].find(row=>row.dataset.eventTypeId===focusId)?.querySelector('.event-type-drag')?.focus();}}
  }
  bindEventTypeDrag(){this.bindSortableList({listSelector:'.event-type-list',rowSelector:'[data-event-type-id]',handleSelector:'.event-type-drag',key:'eventTypeId',mime:'application/x-wartung-event-type',getOrder:()=>this.eventTypeOptions().map(([id])=>id),save:(order,focus)=>this.saveEventTypeOrder(order,focus)});}
  bindSortableList({listSelector,rowSelector,handleSelector,key,mime,getOrder,save}){
    const list=this.shadowRoot.querySelector(listSelector);if(!list)return;
    const rows=[...list.querySelectorAll(rowSelector)];let from=null,target=null,after=false;
    const clear=()=>{from=null;target=null;for(const row of rows)row.classList.remove('dragging','drop-target');};
    const mark=(row,y)=>{target=row;after=y>row.getBoundingClientRect().top+row.getBoundingClientRect().height/2;for(const other of rows)other.classList.toggle('drop-target',other===row);};
    const drop=async()=>{const id=from,to=target?.dataset[key],below=after;clear();if(!id||!to||id===to||this.pending)return;const order=getOrder().filter(key=>key!==id);order.splice(order.indexOf(to)+(below?1:0),0,id);await save(order);};
    for(const row of rows){
      row.ondragstart=event=>{if(this.pending||event.target.closest('button')){event.preventDefault();return;}from=row.dataset[key];event.dataTransfer.setData(mime,from);event.dataTransfer.effectAllowed='move';row.classList.add('dragging');};row.ondragend=clear;
      row.ondragover=event=>{if(!from)return;event.preventDefault();event.dataTransfer.dropEffect='move';mark(row,event.clientY);};row.ondrop=async event=>{if(!from)return;event.preventDefault();mark(row,event.clientY);await drop();};
      const handle=row.querySelector(handleSelector);handle.onkeydown=async event=>{if(!['ArrowUp','ArrowDown'].includes(event.key)||this.pending)return;event.preventDefault();const order=getOrder(),index=order.indexOf(row.dataset[key]),next=index+(event.key==='ArrowUp'?-1:1);if(next<0||next>=order.length)return;[order[index],order[next]]=[order[next],order[index]];await save(order,row.dataset[key]);};
      handle.onpointerdown=event=>{if(event.button!==0||this.pending)return;event.preventDefault();from=row.dataset[key];handle.setPointerCapture(event.pointerId);row.classList.add('dragging');};handle.onpointermove=event=>{if(!from)return;const targetRow=this.shadowRoot.elementFromPoint(event.clientX,event.clientY)?.closest(rowSelector);if(targetRow&&list.contains(targetRow))mark(targetRow,event.clientY);};handle.onpointerup=async event=>{if(!from)return;event.preventDefault();await drop();};handle.onpointercancel=clear;
    }
  }
  async saveCategoryOrder(categories,focusName){
    try{await this.change('save_categories',{categories});}catch{this.body();}finally{const section=this.shadowRoot.querySelector('.settings-categories');if(section){section.open=true;if(focusName)[...section.querySelectorAll('[data-category-name]')].find(row=>row.dataset.categoryName===focusName)?.querySelector('.category-drag')?.focus();}}
  }
  bindCategoryDrag(){this.bindSortableList({listSelector:'.category-order',rowSelector:'[data-category-name]',handleSelector:'.category-drag',key:'categoryName',mime:'application/x-wartung-category',getOrder:()=>this.categories(),save:(order,focus)=>this.saveCategoryOrder(order,focus)});}
  categories(){return this.data?.settings?.device_categories||deviceCategories;}
  resolveCategory(value){let result=value;const aliases=this.data?.settings?.category_aliases||{};const seen=new Set();while(aliases[result]&&!seen.has(result)){seen.add(result);result=aliases[result];}return result;}
  category(d){
    const legacy=({'Türmelder':'Tür- und Fenstermelder','Temperatur und Wetter':'Temperatursensoren','Strom & Smart Home':'Smart Home','Aktoren und Smart Plugs':'Smart Home','Sonos':'Audio und Medien','Audio & Medien':'Audio und Medien','Smart Buttons':'Buttons'})[d.category]||d.category;
    if(!legacy||legacy==='Ohne Kategorie')return 'Ohne Kategorie';
    const resolved=this.resolveCategory(legacy);
    return this.categories().includes(resolved)||deviceCategories.includes(resolved)?resolved:'Ohne Kategorie';
  }
  displayedCategories(){return [...this.categories(),'Ohne Kategorie'];}
  deviceChangeMatches(device){
    const period=this.deviceChangePeriod||'all';if(period==='all')return true;
    const today=this.data.today;if(!/^\d{4}-\d{2}-\d{2}$/.test(today||''))return false;
    const start=new Date(today+'T12:00:00Z');start.setUTCDate(start.getUTCDate()-({today:0,yesterday:1,week:6,month:29}[period]??0));
    const first=start.toISOString().slice(0,10),last=period==='yesterday'?first:today;
    const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:this.data.timezone||'Europe/Zurich',year:'numeric',month:'2-digit',day:'2-digit'});
    return [device.created_at,device.device_updated_at].some(stamp=>{
      if(typeof stamp!=='string'||!/^\d{4}-\d{2}-\d{2}T.*(?:Z|[+-]\d{2}:\d{2})$/.test(stamp))return false;
      const date=new Date(stamp);if(!Number.isFinite(date.getTime()))return false;
      const values=Object.fromEntries(formatter.formatToParts(date).map(part=>[part.type,part.value])),day=values.year+'-'+values.month+'-'+values.day;
      return day>=first&&day<=last;
    });
  }
  deviceTaskCounts(){const counts=new Map();for(const v of [...(this.data.views||[]),...this.batteryTasks()])if(['overdue','due','soon','planning','measurement_pending'].includes(v.status))counts.set(v.device_id,(counts.get(v.device_id)||0)+1);return counts;}
  deviceTaskCount(d,counts){if(this.archived(d))return '';const count=(counts||this.deviceTaskCounts()).get(d.id)||0;return count?count+' '+(count===1?'Aufgabe':'Aufgaben'):'';}
  inlineStatus(d){
    if(!d.battery_type&&!d.battery_entity_id)return '';
    const state=this.batteryState(d);
    const meter=state.value===null?'':`<span class="battery-meter" style="--level:${state.value}%" data-tone="${state.low?'late':'done'}" aria-hidden="true"></span>`;
    return '| '+meter+(state.value===null?E(this.tr(state.text)):E(this.tr('Batterie'))+': <span'+(state.low?' class="due"':'')+'>'+E(state.value)+' %</span>');
  }
  deviceMetadata(d){return [d.area||(d.ha_device_id?'Bereich unbekannt':null),d.battery_type?this.tr('Batterie')+': '+(d.battery_quantity||1)+' × '+d.battery_type:null,this.deviceMaterialText(d)].filter(Boolean).map(E).join(' / ');}
  categoryHue(category){
    let hash=0;
    for(const c of category||'')hash=(hash*31+c.charCodeAt(0))%360;
    return 155+hash%145;
  }
  linkedDeviceIcon(id){
    if(!id)return '';
    const hass=this._hass,device=hass?.devices?.[id];
    const valid=icon=>typeof icon==='string'&&/^[a-z0-9_-]+:[a-z0-9_-]+$/i.test(icon);
    if(valid(device?.icon))return device.icon;
    const entities=hass?.entities;
    if(!entities)return '';
    // Index once per HA registry snapshot, then read current icons only for this device.
    if(this.iconRegistry!==entities){
      this.iconRegistry=entities;
      this.iconEntities=new Map();
      for(const [key,entry] of Object.entries(entities)){
        if(!entry?.device_id||entry.entity_category||entry.disabled_by||entry.hidden_by)continue;
        const entityId=entry.entity_id||key;
        if(!this.iconEntities.has(entry.device_id))this.iconEntities.set(entry.device_id,[]);
        this.iconEntities.get(entry.device_id).push(entityId);
      }
    }
    const icons=new Set();
    for(const entityId of this.iconEntities.get(id)||[]){
      const entry=entities[entityId],attrs=hass.states?.[entityId]?.attributes;
      if(['battery','battery_charging'].includes(attrs?.device_class||entry?.device_class))continue;
      const icon=[entry?.icon,attrs?.icon,entry?.original_icon].find(valid);
      if(icon)icons.add(icon);
    }
    return icons.size===1?[...icons][0]:'';
  }
  deviceSymbol(device){
    const category=this.category(device),name=device.name+' '+category;
    const icon=[[/wetterstation|weather station|station météo/i,'weather'],[/kaffee|coffee|café/i,'coffee'],[/fenster|window|fenêtre/i,'window'],
      [/luftreiniger|air purifier/i,'air'],[/waschmaschine|washing machine/i,'washer'],
      [/tür|door/i,'door-closed'],[/licht|lampe|light/i,'lightbulb-outline'],[/garten|garden/i,'leaf'],
      [/auto|fahrzeug/i,'car-outline'],[/kamera|camera/i,'cctv'],[/sicherheit|security/i,'shield-outline'],
      [/haushalt/i,'home-outline']].find(([pattern])=>pattern.test(name))?.[1]||'devices';
    const linked=this.linkedDeviceIcon(device.ha_device_id);
    const symbol=linked?`<ha-icon icon="${E(linked)}"></ha-icon>`:
      ['weather','coffee','window','air','washer','devices'].includes(icon)?this.panelIcon(icon):`<ha-icon icon="mdi:${icon}"></ha-icon>`;
    const hue={coffee:169,window:258,air:208,washer:208}[icon]??this.categoryHue(category);
    return `<span class="device-symbol" aria-hidden="true" style="--hue:${hue}">${symbol}</span>`;
  }
  deviceLayoutSwitch(types=false){
    const gallery=types?this.typeLayout!=='cards':this.deviceLayout==='gallery';
    const inventory=!types&&this.deviceLayout==='inventory';
    const action=types?'typelayout':'devicelayout';
    return `<div class="index-switch" role="group" aria-label="${E(this.tr(types?'Ansicht der Gerätemodelle':'Geräteansicht'))}">${this.button(action,'Liste','cards',`aria-pressed="${!gallery&&!inventory}"`)}${this.button(action,'Galerie','gallery',`aria-pressed="${gallery}"`)}${types?'':this.button(action,'Inventar','inventory',`aria-pressed="${inventory}"`)}</div>`;
  }
  typeEntries(){
    return Object.entries(this.data.device_types||{}).sort((a,b)=>a[1].name.localeCompare(b[1].name,this.language(),{numeric:true}));
  }
  linkedDetails(item,details){
    const url=this.safeShopUrl(item.device_info_url)||this.safeShopUrl(item.info_url||this.data.device_types?.[item.device_type_id]?.info_url);
    if(!url)return details;
    const label=this.language()==='fr'?'Lien':'Link';
    const link=`<a class="device-info-link" href="${E(url)}" target="_blank" rel="noopener noreferrer" aria-label="${label} – ${E(item.name)}">${label}</a>`;
    return details?`${details} ·&nbsp;${link}`:link;
  }
  typeInfo(type){
    return [type.manufacturer,type.model,type.category,type.battery_type&&`${type.battery_quantity||1} × ${type.battery_type}`].filter(Boolean).join(' · ');
  }
  typeGallery(){
    const groups=new Map();
    for(const device of Object.values(this.data.devices)){
      if(!groups.has(device.device_type_id))groups.set(device.device_type_id,[]);
      groups.get(device.device_type_id).push(device);
    }
    const words=searchText(this.typeQuery||'').split(' ').filter(Boolean);
    const cards=this.typeEntries().map(([id,type])=>{
      if(this.typeCategory&&this.category(type)!==this.typeCategory)return '';
      if(!this.matchesManufacturer(type,this.typeManufacturer))return '';
      const image=this.devicePhoto(type);
      const members=groups.get(id)||[];
      if(this.typeMissing==='device'&&members.length)return '';
      if(this.typeMissing==='image'&&image)return '';
      if(this.typeMissing==='link'&&this.safeShopUrl(type.info_url))return '';
      if(words.length){
        const text=searchText([type.name,this.typeInfo(type),...members.map(d=>d.name)].join(' '));
        if(!words.every(word=>text.includes(word)))return '';
      }
      const links=members.sort((a,b)=>a.name.localeCompare(b.name)).map(d=>this.button('record',d.name,d.id,'class="device-link-tag"')).join('');
      return {category:type.category,manufacturer:type.manufacturer,html:`<article class="gallery-card type-card">
        ${image?`<button type="button" class="gallery-image" data-action="previewtype" data-id="${E(id)}" aria-label="${E(type.name)}" aria-haspopup="dialog">${image}</button>`:'<span class="gallery-image"></span>'}
        <strong>${E(type.name)}</strong><span class="small sub">${this.linkedDetails(type,E(this.typeInfo(type)))}</span>
        <details data-preserve-key="type-${E(id)}"><summary>${members.length} ${E(this.tr(members.length===1?'Gerät':'Geräte'))}</summary>${links}</details>
        ${this.button('edittype','Bearbeiten',id)}
      </article>`};
    }).filter(Boolean);
    if(!cards.length)return '<p>Keine Gerätemodelle.</p>';
    const layout=this.typeLayout==='cards'?'type-list':'device-gallery';
    return this.deviceSections(cards,group=>`<div class="${layout}" lang="${this.language()}">${group.map(card=>card.html).join('')}</div>`);
  }
  currentGrouping(){
    if(this.tab==='types'&&this.groupBy==='area')return 'category';
    return this.groupBy||'category';
  }
  groupSelector(){
    const options=[['none','Keine'],['category','Kategorie'],['manufacturer','Hersteller']];
    if(this.tab==='devices')options.push(['area','Bereich']);
    return `<label class="group-selector">${E(this.tr('Gruppierung'))}<select id="group-by">${options.map(([key,text])=>`<option value="${key}"${key===this.currentGrouping()?' selected':''}>${E(this.tr(text))}</option>`).join('')}</select></label>`;
  }
  deviceSections(rows,render,{collapsible=false}={}){
    if(!rows.length)return '<p>Keine Geräte.</p>';
    if(this.groupBy==='none')return render(rows);
    const grouping=this.currentGrouping(),byMaker=grouping==='manufacturer',byArea=grouping==='area';
    const groups=new Map();
    for(const device of rows){
      const category=byArea?(device.area?.trim()||this.tr('Ohne Bereich')):byMaker?
        (this.manufacturerOf(device)||this.tr('Ohne Hersteller')):
        this.category(device);
      if(!groups.has(category))groups.set(category,[]);
      groups.get(category).push(device);
    }
    const order=byMaker||byArea?[...groups.keys()].sort((a,b)=>a.localeCompare(b,this.localeTag(),{numeric:true})):
      [...new Set([...this.displayedCategories(),...groups.keys()])];
    return order.map((category,index)=>{
      const devices=groups.get(category);
      if(!devices)return '';
      const title=`${E(category)} <span class="tag count-tag">${devices.length}</span>`;
      const key=grouping+':'+category;
      const panelId=collapsible?'inventory-group-'+index:'';
      const heading=collapsible
        ?`<button type="button" class="inventory-toggle" data-group="${E(key)}" aria-expanded="${!this.collapsedInventory?.has(key)}" aria-controls="${panelId}">${title}</button>`
        :title;
      return `<section class="device-category"><h3 class="category-title" style="--hue:${this.categoryHue(category)}">${heading}</h3>${render(devices,panelId)}</section>`;
    }).join('')||'<p>Keine Geräte.</p>';
  }
  deviceGallery(rows){
    const status=d=>this.tr(this.archived(d)?'Archiv':d.in_storage?'Lager':'Aktiv');
    return `<div class="device-gallery" lang="${this.language()}">${rows.map(d=>{
      const photo=this.devicePhoto(d);
      const model=this.data.device_types?.[d.device_type_id]?.name||(photo&&this.data.photos?.[d.photo_id]?.name)||[d.manufacturer,d.model].filter(Boolean).join(' ');
      const details=this.linkedDetails(d,model&&model!==d.name?E(model):'');
      return `<article class="gallery-card gallery-record">
        ${photo?this.photoButton(d,photo,'gallery-image'):'<span class="gallery-image"></span>'}
        <strong><button data-action="record" data-id="${E(d.id)}">${E(d.name)}</button></strong>
        ${details?`<span class="gallery-details">${details}</span>`:''}
        <span class="gallery-status">${E(status(d))}</span>
      </article>`;
    }).join('')}</div>`;
  }
  stockOrder(){return this.assetOrder(true);}
  orderKey(stock){
    return (stock?'ha_wartung.stock_order:':'ha_wartung.inventory_order:')+(this.activeTabUserId||'local');
  }
  assetOrder(stock=false){
    const initial=stock?[0,1,2]:[0,1,2,3,4,5,6];
    const current=stock?this.stockColumnOrder:this.columnOrder;
    if(current)return current;
    try{
      const order=JSON.parse(localStorage.getItem(this.orderKey(stock)));
      if(Array.isArray(order)&&order.length===initial.length&&initial.every(i=>order.includes(i)))return order;
    }catch{}
    return initial;
  }
  inventoryHeading(title,suffix='',index=null,stock=false){
    const sort=this.assetSort||{index:1,dir:1};
    const state=sort.index===index?(sort.dir===1?'ascending':'descending'):'none';
    const attrs=stock?` data-column="${index}"`:index===null?'':` data-column="${index}" aria-sort="${state}" class="${index===0?'asset-count':index>=5?'asset-money':''}"`;
    const text=index===null?title:`<button type="button" class="asset-sort">${title}${suffix}</button>`;
    return `<th scope="col"${attrs}>${text}<span class="asset-grip" role="separator" aria-orientation="vertical" aria-label="${title}" tabindex="0"></span></th>`;
  }
  bindInventoryColumns(root,order){
    const stock=this.tab==='batteries';
    const move=(from,to)=>{
      if(from==null||from===to||!order.includes(from)||!order.includes(to))return;
      const next=order.slice();
      next.splice(order.indexOf(from),1);
      next.splice(order.indexOf(to),0,from);
      if(stock)this.stockColumnOrder=next;else this.columnOrder=next;
      try{localStorage.setItem(this.orderKey(stock),JSON.stringify(next));}catch{}
      this.body();
    };
    for(const th of root.querySelectorAll('.asset-scroll th[data-column]')){
      const index=Number(th.dataset.column),button=th.querySelector('.asset-sort');
      if(!stock)button.onclick=()=>{
        const sort=this.assetSort||{index:1,dir:1};
        this.assetSort={index,dir:sort.index===index?-sort.dir:1};
        const table=[...root.querySelectorAll('.asset-inventory table')].indexOf(th.closest('table'));
        this.body();
        root.querySelectorAll(`th[data-column="${index}"] .asset-sort`)[table]?.focus({preventScroll:true});
      };
      button.onkeydown=e=>{
        if(!e.altKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
        e.preventDefault();
        move(index,order[order.indexOf(index)+(e.key==='ArrowLeft'?-1:1)]);
      };
      // Capture the pointer so a fast drag still ends on the intended column.
      button.onpointerdown=e=>{
        if(!e.isPrimary||e.button!==0)return;
        const start=e.clientX, pointer=e.pointerId;
        let target=null,dragged=false;
        button.setPointerCapture(pointer);
        const track=event=>{
          if(event.pointerId!==pointer)return;
          if(!dragged&&Math.abs(event.clientX-start)<5)return;
          dragged=true;
          const cell=button.getRootNode().elementFromPoint(event.clientX,event.clientY)?.closest('th[data-column]');
          target?.classList.remove('drop-target');
          target=cell?.closest('table')===th.closest('table')&&cell!==th?cell:null;
          target?.classList.add('drop-target');
        };
        button.onpointermove=track;
        button.onpointerup=button.onpointercancel=button.onlostpointercapture=event=>{
          if(event.pointerId!==pointer)return;
          if(event.type==='pointerup')track(event);
          button.onpointermove=button.onpointerup=button.onpointercancel=button.onlostpointercapture=null;
          target?.classList.remove('drop-target');
          if(!dragged||event.type!=='pointerup')return;
          const suppress=click=>click.stopImmediatePropagation();
          button.addEventListener('click',suppress,{capture:true,once:true});
          setTimeout(()=>button.removeEventListener('click',suppress,true),0);
          if(target)move(index,Number(target.dataset.column));
        };
      };
    }
  }
  bindAssetWidths(root){
    const tables=[...root.querySelectorAll('.asset-scroll table')];
    if(!tables.length)return;
    const key=(this.tab==='batteries'?'ha_wartung.stock_widths:':'ha_wartung.inventory_widths:')+(this.activeTabUserId||'local');
    const order=this.tab==='batteries'?this.stockOrder():this.assetOrder();
    this.bindInventoryColumns(root,order);
    const columns=tables.map(table=>[...table.querySelectorAll('col')]);
    for(const toggle of root.querySelectorAll('.inventory-toggle')){
      toggle.onclick=()=>{
        const key=toggle.dataset.group,collapse=toggle.getAttribute('aria-expanded')==='true';
        const collapsed=this.collapsedInventory ||= new Set();
        if(collapse)collapsed.add(key);else collapsed.delete(key);
        toggle.setAttribute('aria-expanded',String(!collapse));
      };
    }
    const apply=widths=>{
      const total=widths.reduce((a,b)=>a+b,0);
      tables.forEach((table,i)=>{
        table.style.width=table.style.minWidth=total+'px';
        columns[i].forEach((col,j)=>{col.style.width=widths[j]+'px';});
      });
    };
    const cache=this.inventoryWidthCache ||= new Map();
    const save=widths=>{
      const byId=widths.map((_,i)=>widths[order.indexOf(i)]);
      cache.set(key,byId);
      try{localStorage.setItem(key,JSON.stringify(byId));}catch{}
    };
    try{
      const widths=cache.get(key)??JSON.parse(localStorage.getItem(key));
      if(Array.isArray(widths)&&widths.length===columns[0].length&&widths.every(w=>Number.isInteger(w)&&w>=48&&w<=4096))apply(order.map(i=>widths[i]));
    }catch{}
    for(const grip of root.querySelectorAll('.asset-grip')){
      const index=grip.parentElement.cellIndex;
      const measure=()=>[...grip.closest('table').querySelectorAll('th')].map(th=>Math.round(th.getBoundingClientRect().width));
      let drag;
      const change=(widths,value)=>{
        widths[index]=Math.max(64,Math.min(4096,Math.round(value)));
        apply(widths);
      };
      grip.onpointerdown=e=>{
        if(e.button!==0||drag)return;
        e.preventDefault();
        const widths=measure();
        drag={id:e.pointerId,x:e.clientX,start:widths[index],widths};
        grip.setPointerCapture(e.pointerId);
        grip.classList.add('dragging');
      };
      grip.onpointermove=e=>{
        if(drag&&e.pointerId===drag.id)change(drag.widths,drag.start+e.clientX-drag.x);
      };
      grip.onlostpointercapture=e=>{
        if(!drag||drag.id!==e.pointerId)return;
        save(drag.widths);
        drag=null;
        grip.classList.remove('dragging');
      };
      grip.onkeydown=e=>{
        if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
        e.preventDefault();
        const widths=measure();
        change(widths,widths[index]+(e.key==='ArrowLeft'?-10:10));
        save(widths);
      };
    }
  }
  hasCost(log){
    return !log.deleted_at&&!log.undone_at&&log.cost!=null&&log.cost!==''&&Number.isFinite(Number(log.cost));
  }
  historyHeading(logs){
    const entries=logs.filter(log=>this.hasCost(log));
    const total=(title,purchase)=>{
      const rows=entries.filter(log=>(log.kind==='purchase')===purchase);
      return `<span>${E(this.tr(title))} <strong>${rows.length?E(this.currency())+' '+E(this.metricMoney(rows)):'–'}</strong></span>`;
    };
    return `<div class="history-heading"><h2>Historie</h2>${total('Anschaffungskosten',true)}${total('Weitere Kosten',false)}</div>`;
  }
  deviceInventory(){
    const rows=Object.values(this.data.devices).filter(d=>{
      if(d.deleted_at||d.hide_from_inventory)return false;
      const mode=this.archived(d)?'archive':d.in_storage?'storage':'active';
      return (this.deviceMode==='all'?mode!=='archive':mode===this.deviceMode)&&this.matches(d);
    });
    if(!rows.length)return '<p>Keine Geräte.</p>';
    const label=s=>E(this.tr(s)), currency=E(this.currency());
    const purchases=new Map(rows.map(d=>[d.id,[]]));
    const extra=new Map(rows.map(d=>[d.id,[]]));
    for(const l of Object.values(this.data.logs||{})){
      if(l.deleted_at||l.undone_at)continue;
      (l.kind==='purchase'?purchases:extra).get(l.device_id)?.push(l);
    }
    const priced=l=>this.hasCost(l);
    const amounts=(devices,source=purchases)=>devices.flatMap(d=>source.get(d.id).filter(priced));
    const money=entries=>entries.length?E(this.metricMoney(entries)):'–';
    const summary=(devices,title)=>{
      const costs=amounts(devices),other=amounts(devices,extra);
      const missing=devices.filter(d=>!purchases.get(d.id).some(priced)).length;
      const countLabel=devices.length+' '+label(devices.length===1?'Gerät':'Geräte');
      return `<div class="asset-total" data-count-label="${countLabel}" data-missing="${missing}"><strong>${label(title)} · ${countLabel}</strong>
        ${missing?`<span>${label('Ohne Kaufpreis')}: ${missing}</span>`:''}
        <strong data-amount="${money(costs)}">${label('Kaufpreis')} · ${costs.length?currency+' '+money(costs):'–'}</strong>
        <strong data-amount="${money(other)}">${label('Weitere Kosten')} · ${other.length?currency+' '+money(other):'–'}</strong></div>`;
    };
    const sections=this.deviceSections(rows,(devices,panelId)=>{
      const models=new Map();
      for(const d of devices){
        const key=d.device_type_id||'device:'+d.id;
        if(!models.has(key))models.set(key,{model:this.data.device_types?.[key]||d,items:[]});
        models.get(key).items.push(d);
      }
      const headings=['Anzahl','Gerätemodell','Hersteller','Typ','Kaufdatum','Kaufpreis','Weitere Kosten'];
      const order=this.assetOrder(),widths=[9,23,14,13,12,13,16];
      const sort=this.assetSort||{index:1,dir:1};
      const collator=new Intl.Collator(this.localeTag(),{numeric:true,sensitivity:'base'});
      const cents=logs=>logs.length?logs.reduce((sum,l)=>sum+Math.round(Number(l.cost)*100),0):null;
      const groups=[...models.values()].map(({model,items})=>{
        const dates=[...new Set(items.flatMap(d=>purchases.get(d.id).map(l=>l.event_date).filter(Boolean)))].sort();
        const costs=amounts(items),otherCosts=amounts(items,extra);
        const values=[items.length,model.name,model.manufacturer,model.model,dates[0],cents(costs),cents(otherCosts)];
        return {model,items,dates,costs,otherCosts,values};
      }).sort((a,b)=>{
        const x=a.values[sort.index],y=b.values[sort.index];
        const missing=v=>v==null||v==='';
        if(missing(x)!==missing(y))return missing(x)?1:-1;
        const diff=typeof x==='number'?x-y:collator.compare(x??'',y??'');
        return sort.dir*diff||collator.compare(a.model.name,b.model.name);
      });
      const lines=groups.map(({model,items,dates,costs,otherCosts})=>{
        const detail=items.map(d=>{
          const logs=purchases.get(d.id),other=extra.get(d.id).filter(priced);
          return `<div><button data-action="record" data-id="${E(d.id)}">${E(d.name)}</button><span>${logs.map(l=>E(dateText(l.event_date||'–'))+' · '+(priced(l)?currency+' '+money([l]):'–')).join('<br>')||'–'}${other.length?'<br>'+label('Weitere Kosten')+' · '+currency+' '+money(other):''}</span></div>`;
        }).join('');
        const cells=[items.length,`<details><summary>${E(model.name)}</summary>${detail}</details>`,
          E(model.manufacturer||'–'),E(model.model||'–'),dates.map(dt=>E(dateText(dt))).join('<br>')||'–',money(costs),money(otherCosts)];
        return `<tr>${order.map(i=>`<td${i===0?' class="asset-count"':i>=5?' class="asset-money"':''}>${cells[i]}</td>`).join('')}</tr>`;
      }).join('');
      const subtotal=this.groupBy==='none'?'':summary(devices,'Zwischensumme');
      return `<div class="asset-scroll"${panelId?` id="${panelId}"`: ''}><table><colgroup>${order.map(i=>`<col style="width:${widths[i]}%">`).join('')}</colgroup><thead><tr>${order.map(i=>this.inventoryHeading(label(headings[i]),i>=5?' ('+currency+')':'',i)).join('')}</tr></thead><tbody>${lines}</tbody></table></div>${subtotal}`;
    },{collapsible:true});
    return `<div class="asset-inventory">${sections}${summary(rows,'Gesamtsumme')}</div>${this.inventoryPdfButton()}`;
  }
  deviceList(archived){
    if(this.deviceLayout==='inventory')return this.deviceInventory();
    const rows=Object.values(this.data.devices).filter(d=>!d.deleted_at&&(this.deviceMode==='all'||this.archived(d)===archived&&(archived||!!d.in_storage===(this.deviceMode==='storage')))&&this.matches(d)).sort((a,b)=>a.name.localeCompare(b.name));
    if(this.deviceLayout==='gallery')return this.deviceSections(rows,devices=>this.deviceGallery(devices));
    const taskCounts=this.deviceTaskCounts(),nextDates=new Map();
    for(const view of this.data.views||[]){
      if(!view.due||['archived','ok'].includes(view.status)||this.completedOneOff(view))continue;
      const previous=nextDates.get(view.device_id);
      if(!previous||previous>view.due)nextDates.set(view.device_id,view.due);
    }
    return this.deviceSections(rows,devices=>`<div class="device-grid">${devices.map(d=>{const metadata=this.linkedDetails(d,[this.deviceMetadata(d),!archived&&!d.in_storage&&nextDates.has(d.id)?E(this.tr('Nächster Termin'))+' · '+E(dateText(nextDates.get(d.id))):''].filter(Boolean).join(' · ')),taskCount=this.deviceTaskCount(d,taskCounts);return `<div class="row" ${nextDates.get(d.id)<this.data.today?'data-overdue="true"':''}><div class="device-card-content"><div class="device-card-heading"><div class="device-card-title">${this.recordImage(d,"list-image")}${this.button('record',d.name,d.id,'class="device-name"')}${d.manufacturer?` <span class="device-manufacturer">| ${E(d.manufacturer)}</span>`:''} <span class="device-inline-status" data-inline-status-device="${E(d.id)}">${this.inlineStatus(d)}</span></div><span class="tag count-tag device-task-count" data-task-count-device="${E(d.id)}" ${taskCount?'':'hidden'}>${E(taskCount)}</span></div>${metadata?`<div class="meta">${metadata}</div>`:''}</div></div>`;}).join('')}</div>`);
  }
  field(name,label,value='',type='text',options=null){if(type==='date'||type==='month')return `<label>${E(label)}<span class="date-input"><input name="${E(name)}" type="text" data-date-format="${type}" value="${E(dateText(value))}" placeholder="${type==='date'?'d.m.yy':'mm.yy'}" inputmode="numeric" autocomplete="off"><span class="date-calendar">▦<input type="${type}" value="${E(value||'')}" data-date-picker="${E(name)}" aria-label="${E(label+' im Kalender wählen')}"></span></span></label>`;return `<label>${E(label)}${options?`<select name="${E(name)}">${options.map(o=>{const [v,l]=Array.isArray(o)?o:[o,o];return `<option value="${E(v)}" ${String(v)===String(value??'')?'selected':''}>${E(l)}</option>`;}).join('')}</select>`:type==='textarea'?`<textarea name="${E(name)}">\n${E(value)}</textarea>`:`<input name="${E(name)}" type="${type}" value="${E(value)}" ${type==='number'?'step="any" min="0"':''}>`}</label>`;}
  photoDevices(d){
    return [...Object.values(d.devices),...(d.trash||[])];
  }
  typePhotoGroups(){
    const typed=new Set(Object.values(this.data.device_types||{}).map(t=>t.photo_id));
    const linked=new Set(this.photoDevices(this.data).map(d=>d.photo_id));
    const unused=[],individual=[];
    for(const entry of this.photoEntries()){
      const [id]=entry;
      if(!typed.has(id))(linked.has(id)?individual:unused).push(entry);
    }
    const group=(key,title,entries)=>`<details class="type-photos" data-preserve-key="${key}">
      <summary>${E(this.tr(title))} <span class="tag">${entries.length}</span></summary>
      ${entries.length?`<div class="photo-gallery" lang="${this.language()}">${entries.map(([id,item])=>`<figure>
        <button type="button" data-action="previewphoto" data-id="${E(id)}" aria-label="${E(item.name)}" aria-haspopup="dialog">${this.devicePhoto({photo_id:id})}</button>
        <figcaption>${E(item.name)}</figcaption></figure>`).join('')}</div>`:`<p class="small sub">${E(this.tr('Alle Bilder sind zugeordnet.'))}</p>`}
    </details>`;
    return group('unused-photos','Bilder ohne Zuordnung',unused)+
      (individual.length?group('individual-photos','Nur einzelnen Geräten zugeordnete Bilder',individual):'');
  }
  photoEntries(){
    return Object.entries(this.data?.photos||{}).sort((a,b)=>a[1].name.localeCompare(b[1].name));
  }
  photoTone(pixels){
    // Ignore transparent padding and faint shadows around cutouts.
    let weight=0,lightness=0;
    for(let i=0;i<pixels.length;i+=4){
      const alpha=pixels[i+3];
      if(alpha<96)continue;
      weight+=alpha;
      lightness+=alpha*(0.2126*pixels[i]+0.7152*pixels[i+1]+0.0722*pixels[i+2]);
    }
    return weight&&lightness/weight>=145?'dark':'light';
  }
  applyPhotoBackgrounds(root){
    const images=root.querySelectorAll('.gallery-image > .record-photo, .record-image > .record-photo, .photo-preview > .record-photo, .list-image > .record-photo');
    if(!images.length)return;
    const cache=this.photoTones??=new Map();
    let context;
    const apply=image=>{
      if(!image.isConnected||!image.naturalWidth)return;
      const src=image.getAttribute('src');
      let tone=cache.get(src);
      if(!tone){
        try{
          if(!context){
            const canvas=document.createElement('canvas');
            canvas.width=canvas.height=32;
            context=canvas.getContext('2d',{willReadFrequently:true});
            if(!context)return;
          }
          context.clearRect(0,0,32,32);
          context.drawImage(image,0,0,32,32);
          tone=this.photoTone(context.getImageData(0,0,32,32).data);
          if(cache.size>=512)cache.delete(cache.keys().next().value);
          cache.set(src,tone);
        }catch{return;} // Keep the neutral background if a thumbnail cannot be sampled.
      }
      image.parentElement.dataset.tone=tone;
    };
    for(const image of images){
      if(image.complete)apply(image);
      else image.addEventListener('load',()=>apply(image),{once:true});
    }
  }
  async loadDetailPhoto(root,id){
    const ref=id&&this.data.photo_details?.[id];
    if(!ref)return;
    const image=root.querySelector('.record-image > img, .photo-preview > img');
    if(!image)return;
    try{
      const {detail}=await this.api('photo_detail',{id,ref});
      if(!image.isConnected||this.data.photo_details?.[id]!==ref)return;
      const src='data:image/webp;base64,'+detail;
      const preload=new Image();
      preload.src=src;
      await preload.decode();
      if(image.isConnected&&this.data.photo_details?.[id]===ref)image.src=src;
    }catch{
      // Keep the preview when the private file is missing or a connection drops.
      if(image.isConnected)this.notice(this.tr('Foto konnte nicht geladen werden.'),true);
    }
  }
  async transferPhotos(items,transfer){
    let next=0,done=0;
    const worker=async()=>{
      while(next<items.length){
        await transfer(items[next++]);
        if(++done%10===0||done===items.length)this.notice(done+' / '+items.length);
      }
    };
    await Promise.all(Array.from({length:Math.min(3,items.length)},worker));
  }
  async upgradePhotos(items){
    const revision=this.data.revision,refs=Object.create(null);
    if(!items.length||new Set(items.map(i=>i.id)).size!==items.length||
       items.some(i=>!this.data.photos?.[i.id]||this.data.photos[i.id].name!==i.name))
      throw Error(this.tr('Ungültige Bildzuordnung.'));
    await this.transferPhotos(items,async({id,src,detail})=>{
      refs[id]=(await this.api('stage_photo',{src,detail})).ref;
    });
    return this.change('upgrade_photos',{revision,refs});
  }
  async exportWithPhotos(){
    const value=await this.api('export');
    const entries=Object.entries(value.photo_details||{});
    if(entries.length){
      value.photo_files={};
      await this.transferPhotos(entries,async([id,ref])=>{
        value.photo_files[ref]=await this.api('photo_detail',{id,ref});
      });
    }
    return value;
  }
  async restoreWithPhotos(value){
    const {photo_files,...directory}=value,revision=this.data.revision;
    if(photo_files){
      await this.transferPhotos([...new Set(Object.values(directory.photo_details||{}))],async ref=>{
        const {src,detail}=photo_files[ref]||{};
        if((await this.api('stage_photo',{src,detail})).ref!==ref)throw Error(this.tr('Ungültige Bildbibliothek.'));
      });
    }
    return this.change('restore',{value:directory,revision});
  }
  devicePhoto(d){
    const src=this.data?.photos?.[d.photo_id]?.src||d.photo_thumbnail;
    return this.validPhoto(src)?`<img class="record-photo" width="96" height="96" alt="" src="${E(src)}">`:'';
  }
  validPhoto(src){
    return typeof src==='string'&&src.length<=40000&&/^data:image\/(?:jpeg;base64,\/9j\/|webp;base64,UklGR|png;base64,iVBORw0KGgo)[A-Za-z0-9+/]+={0,2}$/.test(src);
  }
  matchingPhoto(manufacturer,model){
    const key=value=>String(value||'').trim().toLowerCase();
    if(!key(manufacturer)||!key(model))return '';
    const ids=new Set(Object.values(this.data.devices).filter(d=>d.photo_id&&key(d.manufacturer)===key(manufacturer)&&key(d.model)===key(model)).map(d=>d.photo_id));
    return ids.size===1?[...ids][0]:'';
  }
  bindPhotoField(dialog){
    const select=dialog.querySelector('[name=photo_id]');
    const file=dialog.querySelector('[name=photo_file]');
    if(!file)return;
    const zone=file.closest('[data-photo-drop]'),preview=dialog.querySelector('[data-photo-preview]');
    const original=preview.innerHTML,clear=dialog.querySelector('[name=remove_photo]');
    let manual=false;
    const refresh=()=>{preview.innerHTML=select?.value?this.devicePhoto({photo_id:select.value}):original;};
    refresh();
    const resetFile=()=>{file.value='';file.setCustomValidity('');refresh();};
    if(select)select.onchange=()=>{manual=true;resetFile();if(clear)clear.checked=false;};
    if(clear)clear.onchange=()=>{resetFile();if(clear.checked)preview.replaceChildren();};
    const remove=dialog.querySelector('[data-clear-type-photo]');
    if(remove)remove.onclick=()=>{
      manual=true;
      if(select)select.value='';
      if(clear)clear.checked=true;
      resetFile();
      preview.replaceChildren();
    };
    const invalid=()=>{
      resetFile();
      file.setCustomValidity(this.tr('Foto konnte nicht geladen werden.'));
      file.reportValidity();
    };
    file.onchange=()=>{
      const image=file.files[0];
      if(!image)return resetFile();
      if(!image.size||!['image/png','image/jpeg','image/webp'].includes(image.type))return invalid();
      manual=true;
      file.setCustomValidity('');
      if(clear)clear.checked=false;
      const img=document.createElement('img'),url=URL.createObjectURL(image);
      img.alt=image.name;
      img.onload=()=>URL.revokeObjectURL(url);
      img.onerror=()=>{URL.revokeObjectURL(url);if(file.files[0]===image)invalid();};
      img.src=url;
      preview.replaceChildren(img);
    };
    zone.ondragover=event=>{
      event.preventDefault();
      event.dataTransfer.dropEffect='copy';
      zone.classList.add('drag-over');
    };
    zone.ondragleave=event=>{if(!zone.contains(event.relatedTarget))zone.classList.remove('drag-over');};
    zone.ondrop=event=>{
      event.preventDefault();
      event.stopPropagation();
      zone.classList.remove('drag-over');
      if(event.dataTransfer.files.length!==1)return invalid();
      file.files=event.dataTransfer.files;
      file.dispatchEvent(new Event('change',{bubbles:true}));
    };
    if(!select)return;
    if(preview.hasAttribute('data-suggest')){
      const brand=dialog.querySelector('[name=manufacturer]'),model=dialog.querySelector('[name=model]');
      const suggest=()=>{
        if(manual)return;
        select.value=this.matchingPhoto(brand.value,model.value);
        refresh();
      };
      brand.addEventListener('input',suggest);
      model.addEventListener('input',suggest);
    }
  }
  photoField(device){
    const entries=this.photoEntries();
    return `<div class="photo-field"><span data-photo-preview ${device.id?'':'data-suggest'}>${device.photo_thumbnail?this.devicePhoto(device):''}</span>
      ${entries.length?this.field('photo_id','vorhandene Gerätefotos',device.photo_id||'','text',[['',device.photo_thumbnail?'Aktuelles Foto behalten':'Kein Bild'],...entries.map(([key,item])=>[key,item.name])]):''}
      <label class="photo-drop" data-photo-drop><span>Gerätefoto (optional)</span><span class="small sub">${E(this.tr('Bild hier ablegen oder auswählen'))} · JPG, PNG, WebP</span><input type="file" name="photo_file" accept="image/jpeg,image/png,image/webp"></label>
      ${device.photo_thumbnail?'<input type="hidden" name="keep_legacy" value="1"><label class="check"><input type="checkbox" name="remove_photo">Foto entfernen</label>':''}</div>`;
  }
  async readPhoto(form){
    const file=form.get('photo_file');
    if(!file?.size){
      if(form.get('remove_photo'))return {photo_id:null};
      const id=form.get('photo_id');
      return id===null?{}:id?{photo_id:id}:form.get('keep_legacy')?{}:{photo_id:null};
    }
    let bitmap;
    try{
      if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error();
      bitmap=await createImageBitmap(file);
      const canvas=document.createElement('canvas');
      const render=(size,quality)=>{
        const scale=Math.min(1,size/Math.max(bitmap.width,bitmap.height));
        canvas.width=Math.max(1,Math.round(bitmap.width*scale));
        canvas.height=Math.max(1,Math.round(bitmap.height*scale));
        const context=canvas.getContext('2d');
        context.imageSmoothingQuality='high';
        context.drawImage(bitmap,0,0,canvas.width,canvas.height);
        return canvas.toDataURL('image/webp',quality);
      };
      let detail;
      for(const quality of [.93,.86,.78,.68]){
        const big=render(1200,quality);
        if(!big.startsWith('data:image/webp;base64,'))break;
        if(big.length<=900023){detail=big.split(',')[1];break;}
      }
      // Preserve the legacy thumbnail fallback on WebViews without WebP encoding.
      for(const size of [240,180,128,96,72]){
        const src=render(size,.86);
        if(this.validPhoto(src)){
          const name=file.name.replace(/\.[^.]+$/,'').trim().slice(0,160);
          return {photo_upload:{name:name||form.get('model')||form.get('name'),src,detail}};
        }
      }
      throw Error();
    }catch{throw Error(this.tr('Foto konnte nicht geladen werden.'));}
    finally{bitmap?.close();}
  }
  recordMenu(actions){
    return `<details class="task-menu record-menu"><summary aria-label="Weitere Aktionen" title="Weitere Aktionen">⋯</summary><div class="task-menu-actions">${actions}</div></details>`;
  }
  photoButton(d,image,frame){
    const type=this.data.device_types?.[d.device_type_id];
    const byModel=type&&type.photo_id===d.photo_id&&this.data.photos?.[d.photo_id];
    const action=byModel?'previewtype':this.data.photos?.[d.photo_id]?'previewphoto':'previewthumbnail';
    const id=byModel?d.device_type_id:action==='previewphoto'?d.photo_id:d.id;
    return `<button type="button" class="${frame}" data-action="${action}" data-id="${E(id)}" aria-label="${E(this.tr('Bild vergrössern'))} – ${E(d.name)}" aria-haspopup="dialog">${image}</button>`;
  }
  recordImage(d,frame='record-image'){
    const image=this.devicePhoto(d);
    if(image)return this.photoButton(d,image,frame);
    const symbol=this.deviceSymbol(d);
    return frame==='record-image'?`<div class="record-image">${symbol}</div>`:symbol;
  }
  recordField(label,value,wide=false){
    const text=String(value??'').trim()||'-';
    return `<div${wide?' class="wide"':''}><dt>${E(this.tr(label))}</dt><dd>${E(text)}</dd></div>`;
  }
  recordModel(a){
    const type=this.data.device_types?.[a.device_type_id];
    const model=type||a;
    const materials=this.deviceMaterials(a).map(m=>m.name).join(', ');
    const fields=this.recordField('Hersteller',model.manufacturer)+this.recordField('Typ',model.model)
      +this.recordField('Kategorie',model.category?.trim()&&this.category(model))
      +this.recordField('Batterie',model.battery_type?.trim()&&(model.battery_quantity||1)+' × '+model.battery_type)
      +this.recordField('Verbrauchsmaterial',materials,true);
    const link=this.deviceNotes({info_url:model.info_url});
    return `<section class="record-model">
      <div class="record-heading">
        <h3>${E(type?.name||this.tr('Gerätemodell'))}</h3>
        ${type?this.button('edittype','Gerätemodell',a.device_type_id):''}
      </div>
      <dl>${fields}</dl>
      ${link||`<section class="device-notes"><p>${this.language()==='fr'?'Lien':'Link'}: -</p></section>`}
    </section>`;
  }
  deviceSummary(a){
    const archived=this.archived(a);
    const extra=(!archived&&a.battery_type&&!/fest.*verbaut/i.test(a.battery_type)?this.button('batterylog','Batteriewechsel erfassen',a.id):'')
      +this.button('duplicatedevice','Duplizieren',a.id)+this.button('delete','Entfernen',a.id);
    return `<article class="device-summary" data-tour-target="device-summary">
      <div class="record-identity">
        ${this.recordImage(a)}
        <div class="record-data">
          <div class="record-heading">
            <div><h2>${E(a.name)}</h2>${archived?'<span class="tag">Archiv</span>':''}</div>
            <div class="record-tools">${this.button('device','Gerät',a.id)}${this.recordMenu(extra)}</div>
          </div>
          <dl>
            ${this.recordField('Bereich',a.area)}
            ${this.recordField('Seriennummer',a.serial)}
            <div><dt>${E(this.tr('Batteriestand'))}</dt><dd>${a.battery_entity_id?.trim()?this.batteryBadge(a):'-'}</dd></div>
          </dl>
          <div class="record-links">
            ${a.ha_device_id?`<a class="tag ha-device-link" href="/config/devices/device/${E(a.ha_device_id)}" target="_blank" rel="noopener">${E(this.haDeviceName(a))} (HA)</a>`:`<span class="sub">${E(this.tr('Gerät in Home Assistant'))}: -</span>`}
            ${a.predecessor_id?this.button('record','Vorgänger',a.predecessor_id):''}
            ${a.successor_id?this.button('record','Nachfolger',a.successor_id):''}
          </div>
        </div>
      </div>
      ${this.deviceNotes({notes:a.notes?.trim()?a.notes:'-',info_url:a.device_info_url})}
      ${this.relatedDevices(a)}
      ${this.recordModel(a)}
      ${archived?'':`<div class="record-actions">
        ${this.button('newrule','Neue Aufgabe',a.id,'data-tour-target="device-task-create"')}
        ${this.button('log','Aufgabe nachtragen',a.id)}
      </div>`}
    </article>`;
  }
  deviceNotes(d){
    const notes=typeof d.notes==='string'?d.notes:'',url=this.safeShopUrl(d.info_url);
    if(!notes.trim()&&!url)return '';
    const address=Array.from(url.replace(/^https?:\/\//i,''));
    const label=address.slice(0,20).join('')+(address.length>20?'...':'');
    return `<section class="device-notes" aria-label="Geräteinformationen">${notes.trim()?`<h3>Notizen</h3><p>${E(notes)}</p>`:''}${url?`<p>${this.language()==='fr'?'Lien':'Link'}: <a href="${E(url)}" title="${E(url)}" target="_blank" rel="noopener noreferrer">${E(label)}</a></p>`:''}</section>`;
  }
  deviceBatteryOptions(current=''){
    const types=this.batteryInventory().map(row=>row.type);
    if(current&&!types.includes(current))types.push(current);
    return [['','Keine Batterie'],...types.sort((a,b)=>a.localeCompare(b,'de',{numeric:true})).map(type=>[type,type])];
  }
  manualAreaField(d){
    const areas=Object.entries(this.reg?.area_names||{}).sort((a,b)=>a[1].localeCompare(b[1],this.localeTag(),{numeric:true}));
    const id=d.manual_area_id||'';
    if(id&&!areas.some(([key])=>key===id))areas.push([id,this.tr('Bereich nicht verfügbar')]);
    return this.field('manual_area_id','Bereich',id,'text',[['',this.tr('Kein Bereich')],...areas]);
  }
  typeFields(t={}){
    return `${this.field('type_name','Name des Gerätemodells',t.name||'')}
      <div class="fields">${this.field('manufacturer','Hersteller',t.manufacturer)}${this.field('model','Typ',t.model)}
      ${this.field('category','Kategorie',this.category(t),'text',this.displayedCategories().map(category=>[category,category]))}
      ${this.field('battery_type','Batterietyp',t.battery_type,'text',this.deviceBatteryOptions(t.battery_type))}
      ${this.field('battery_quantity','Anzahl Batterien im Gerät',t.battery_quantity??(t.battery_type?1:''),'number')}</div>
      ${this.field('info_url','Info-Seite (optional)',t.info_url??'','url') }${this.photoField(t)}`;
  }
  readType(f){
    const battery_type=f.get('battery_type')||null;
    return {manufacturer:f.get('manufacturer')||null,model:f.get('model')||null,category:f.get('category')||null,
      battery_type,battery_quantity:battery_type?Number(f.get('battery_quantity')||1):null,info_url:f.get('info_url')||''};
  }
  async changeType(action,payload){
    const state=this.captureBodyState();
    const editButton=()=>[...(this.shadowRoot.querySelector('#body')?.querySelectorAll('button[data-action="edittype"]')||[])]
      .find(button=>button.dataset.id===payload.id);
    const top=payload.id?editButton()?.getBoundingClientRect().top:undefined;
    const result=await this.change(action,payload);
    if(result&&this.tab==='types'){
      this.restoreBodyState(state);
      const button=top==null?null:editButton();
      if(button){
        this.shadowRoot.querySelector('.main').scrollTop+=button.getBoundingClientRect().top-top;
        button.focus({preventScroll:true});
      }
    }
    return result;
  }
  modelImpact(count){
    if(!count)return this.tr('Diesem Gerätemodell ist noch kein Gerät zugeordnet.');
    return this.tr(count===1?'Änderungen an diesem Gerätemodell betreffen ein Gerät.':'Änderungen an diesem Gerätemodell betreffen {n} Geräte.').replace('{n}',String(count));
  }
  editType(id){
    const type=this.data.device_types?.[id]||{},revision=this.data.revision;
    const related_devices=id?Object.values(this.data.devices).filter(d=>d.device_type_id===id).map(d=>({id:d.id})):[];
    const html=`<p class="model-impact" data-model-impact aria-live="polite">${E(this.modelImpact(related_devices.length))}</p>`+
      this.typeFields({...type,id:'type'})+
      (type.photo_id?'<button type="button" data-clear-type-photo>Bild entfernen</button>':'')+
      '<p class="small sub">Neu zugeordnete Geräte wechseln zu diesem Gerätemodell.</p>'+
      this.relatedDeviceEditor({related_devices},{compact:true});
    this.modal(id?'Gerätemodell bearbeiten':'Neues Gerätemodell',html,async f=>{
      const value={name:f.get('type_name').trim(),...this.readType(f),...await this.readPhoto(f)};
      await this.changeType('save_device_type',{id:id||null,revision,value,device_ids:f.getAll('related_device_id')});
    },'Speichern',id?this.button('deletetype','Entfernen',id,'type="button" class="inventory-remove"'):'',!!id);
  }
  confirmTypeRemoval(id){
    const {device_types,revision}=this.data;
    const type=device_types?.[id];
    if(!type)return;
    const count=this.photoDevices(this.data).filter(d=>d.device_type_id===id).length;
    const warning=this.tr('Dieses Gerätemodell endgültig entfernen? Die Geräte verlieren das Bild des Gerätemodells. Das Bild wird gelöscht, wenn kein anderes Gerät und kein anderes Gerätemodell es verwendet. Geräte, weitere Angaben, Aufgaben und Historie bleiben erhalten.');
    this.modal('Gerätemodell entfernen',`<strong>${E(type.name)}</strong><p>${E(this.tr('Zugeordnete Geräte (inkl. Papierkorb)'))} · ${count}</p><p>${E(warning)}</p>`,
      ()=>this.changeType('delete_device_type',{id,revision,confirmed:true}),'Gerätemodell entfernen');
  }
  deviceFields(d={},copy=false){
    const key=d.device_type_id||'',type=this.data.device_types?.[key];
    const choice=copy&&type?`<strong>${E(type.name)}</strong><input type="hidden" name="device_type_id" value="${E(key)}">`:
      this.field('device_type_id','Gerätemodell auswählen',key,'text',[['','Neues Gerätemodell'],...this.typeEntries().map(([id,t])=>[id,t.name])]);
    const master=copy&&type?'':`<fieldset class="type-master" ${key?'hidden disabled':''}>${this.typeFields({...d,name:''})}</fieldset>`;
    return `<fieldset class="device-form-section"><legend>Gerätemodell</legend>
      ${copy&&type?'':'<p class="small sub">Wähle ein vorhandenes Gerätemodell aus oder lege ein neues an.</p>'}
      ${choice}<p class="small sub" data-type-info aria-live="polite"></p>${master}</fieldset>
      <fieldset class="device-form-section"><legend>Mein Gerät</legend>
      <div class="fields">${this.field('name','Gerätename',d.name)}
      ${copy?'':this.field('serial','Seriennummer',d.serial)}
      ${this.manualAreaField(d)}
      ${copy?'':`<label hidden>Bereich<input data-linked-area readonly aria-describedby="area-source"><span class="small sub" id="area-source">Wird von Home Assistant übernommen</span></label>`}
      ${copy?'':`${this.field('device_status','Status',this.archived(d)?'archive':d.in_storage?'storage':'active','text',[['active','Aktiv'],['storage','Lager'],['archive','Archiv'],...(d.id?[['trash','Papierkorb']]:[])])}<p class="small sub device-status-hint" data-device-status-hint aria-live="polite" ${this.archived(d)||d.in_storage?'':'hidden'}>${E(this.deviceStatusHint(this.archived(d)?'archive':d.in_storage?'storage':'active'))}</p><input type="hidden" name="previous_archived_at" value="${E(d.archived_at||'')}">`}</div>
      <div class="device-options"><label class="check" ${(d.battery_type?.trim()||d.battery_entity_id)?'':'hidden'}><input type="checkbox" name="battery_alert_enabled" ${(d.battery_type?.trim()||d.battery_entity_id||d.battery_sensor_id)&&d.battery_alert_enabled!==false?'checked':''} ${(d.battery_type?.trim()||d.battery_entity_id)?'':'disabled'}>Batterieaufgabe unter dem zentralen Schwellenwert (${E(this.batteryThreshold().value)} %) automatisch anzeigen</label>
      ${copy?'':`<label class="check"><input type="checkbox" name="hide_from_inventory" ${d.hide_from_inventory?'checked':''}>${E(this.tr('Im Inventar ausblenden'))}</label>`}</div>
      ${copy?'':this.haDeviceAssignmentFields(d)}${this.field('notes','Notizen',d.notes??'','textarea').replace('<textarea name="notes"','<textarea class="tall-textarea" name="notes"')}
      ${copy?'':this.field('device_info_url','Info-Seite (optional)',d.device_info_url??'','url').replace('type="url"','type="url" maxlength="2048" autocomplete="url"')}
      ${copy?'':this.relatedDeviceEditor(d,{compact:true,heading:d.id?undefined:'Verknüpfte Geräte im Wartungs-Manager'})}</fieldset>`;
  }
  taskMaterial(r){
    const link=this.ruleMaterialLink(r);if(!link)return null;
    if(link.kind==='battery'){const row=this.batteryInventory().find(row=>row.type===link.id);return {name:link.id,unit:'Stück',quantity:Number(this.data.devices[r.device_id]?.battery_quantity||1),stock:row?.quantity,available:!!row};}
    const m=this.data.settings?.consumables?.[link.id];return {name:m?.name||'Entferntes Material',unit:m?.unit||'Einheiten',quantity:link.quantity??1,stock:m?.quantity,available:!!m};
  }
  materialOptions(){return [['','Kein Verbrauchsmaterial'],...this.batteryInventory().map(row=>['battery:'+row.type,this.tr('Batterie')+' · '+row.type]),...Object.values(this.data.settings?.consumables||{}).map(m=>['material:'+m.id,m.name+' ('+m.unit+')'])];}
  ruleMaterialSearchField(name,label,key='',inherit=false){return `<section class="ha-device-assignment" data-rule-material-editor data-inherit="${inherit}"><label>${E(label)}<input type="search" data-rule-material-search placeholder="Batterietyp oder Material suchen" autocomplete="off"></label><input type="hidden" name="${E(name)}" value="${E(key)}"><div class="ha-device-selection"><span data-rule-material-selected class="small" role="status" aria-live="polite"></span><button type="button" data-rule-material-remove>Zuordnung entfernen</button></div><div class="task-device-results" data-rule-material-results role="group" aria-label="Gefundenes Verbrauchsmaterial"></div><p class="small sub" data-rule-material-status role="status" aria-live="polite"></p></section>`;}
  bindRuleMaterialSearch(container){
    const options=this.materialOptions().slice(1).sort((a,b)=>a[1].localeCompare(b[1],'de',{sensitivity:'base',numeric:true}));
    for(const editor of container.querySelectorAll('[data-rule-material-editor]')){
      const input=editor.querySelector('[data-rule-material-search]'),selected=editor.querySelector('input[type=hidden]'),caption=editor.querySelector('[data-rule-material-selected]'),remove=editor.querySelector('[data-rule-material-remove]'),results=editor.querySelector('[data-rule-material-results]'),status=editor.querySelector('[data-rule-material-status]');let matches=[];
      const render=()=>{const current=options.find(option=>option[0]===selected.value);caption.textContent=this.tr(selected.value&&input.value!==current?.[1]?'Zugeordnet: '+(current?current[1]:this.tr('Bisheriges Material (nicht mehr verfügbar)')):editor.dataset.inherit==='true'?'Allgemeine Auswahl':selected.value?'':'Kein Verbrauchsmaterial');remove.hidden=!selected.value;
        const query=current&&input.value===current[1]?'':input.value.trim();matches=query?options.filter(option=>this.searchWordsMatch(query,option)):[];results.innerHTML=matches.slice(0,15).map(([key,label])=>`<button type="button" data-rule-material-choice="${E(key)}" aria-pressed="${selected.value===key}"><strong>${E(label)}</strong></button>`).join('');status.textContent=this.tr(!query?'':!matches.length?'Kein passendes Verbrauchsmaterial gefunden.':matches.length>15?'15 von '+matches.length+' Artikeln. Suche eingrenzen.':'Bitte das passende Verbrauchsmaterial auswählen.');
      };
      const choose=key=>{if(key&&!options.some(option=>option[0]===key))return;selected.value=key;input.value=options.find(option=>option[0]===key)?.[1]||'';render();selected.dispatchEvent(new Event('change',{bubbles:true}));};
      input.onfocus=()=>{const current=options.find(option=>option[0]===selected.value);if(current&&input.value===current[1]){input.value='';render();}};
      input.oninput=render;results.onclick=event=>{const button=event.target.closest('[data-rule-material-choice]');if(button)choose(button.dataset.ruleMaterialChoice);};remove.onclick=()=>choose('');
      input.onkeydown=event=>{if(event.key==='ArrowDown'){event.preventDefault();results.querySelector('button')?.focus();}else if(event.key==='Enter'){event.preventDefault();if(matches.length===1)choose(matches[0][0]);else status.textContent='Bitte einen Artikel aus den Treffern auswählen.';}};if(selected.value)input.value=options.find(option=>option[0]===selected.value)?.[1]||'';render();
    }
  }
  rotationMaterialFields(r,steps=r.steps||[]){return [...new Set(steps)].map(step=>{const link=r.consumables_by_step?.[step],key=link?link.kind+':'+link.id:'';return '<div class="rotation-material-row"><input type="hidden" name="step_material_name" value="'+E(step)+'">'+this.ruleMaterialSearchField('step_material_key',step,key,true)+this.field('step_material_quantity','Menge (Batterien: Anzahl aus Gerät)',link?.quantity??1,'number')+'</div>';}).join('')||'<p class="small sub">Zuerst die Arbeitsschritte der Rotation eingeben.</p>';}
  readStepMaterials(form){const names=form.getAll('step_material_name'),keys=form.getAll('step_material_key'),quantities=form.getAll('step_material_quantity');return Object.fromEntries(names.map((name,index)=>{const key=String(keys[index]||''),split=key.indexOf(':');return [name,key?{kind:key.slice(0,split),id:key.slice(split+1),...(key.startsWith('material:')?{quantity:Number(quantities[index]||1)}:{})}:null];}).filter(([,link])=>link));}
  ruleMaterialFields(r,deviceId){
    const device=this.data.devices?.[deviceId],battery=String(device?.battery_type||'').trim()?batteryType(String(device.battery_type)):'';
    const key=r.consumable?r.consumable.kind+':'+r.consumable.id:battery?'battery:'+battery:'';
    return '<h3>Verbrauchsmaterial</h3>'+this.ruleMaterialSearchField('consumable_key','Bei Erledigung Bestand reduzieren',key)+'<div data-material-quantity>'+this.field('consumable_quantity','Verbrauchsmenge pro Erledigung',r.consumable?.quantity??1,'number')+'</div><p data-battery-quantity-hint class="small sub">Bei Batterien wird die Anzahl aus den Gerätedaten verwendet. Der Abzug wird beim Erledigen abgefragt.</p><div data-rotation-materials><h4>Verbrauchsmaterial je Arbeitsschritt</h4><p class="small sub">Die Zuordnung je Schritt hat Vorrang vor der allgemeinen Auswahl.</p><div data-step-materials>'+this.rotationMaterialFields(r)+'</div></div>';
  }
  bindRuleMaterial(dialog){
    const selected=dialog.querySelector('[name=consumable_key]');if(!selected)return;
    const kind=dialog.querySelector('[name=kind]'),steps=dialog.querySelector('[name=rotation_steps]'),stepRows=dialog.querySelector('[data-step-materials]');
    const update=()=>{const generic=selected.value.startsWith('material:');dialog.querySelector('[data-material-quantity]').hidden=!generic;dialog.querySelector('[name=consumable_quantity]').disabled=!generic;dialog.querySelector('[data-battery-quantity-hint]').hidden=!selected.value.startsWith('battery:');dialog.querySelector('[data-rotation-materials]').hidden=kind.value!=='rotation';for(const row of stepRows.querySelectorAll('.rotation-material-row')){const battery=row.querySelector('[name=step_material_key]').value.startsWith('battery:');row.querySelector('[name=step_material_quantity]').closest('label').hidden=battery;}};
    selected.onchange=update;kind.addEventListener('change',update);stepRows.addEventListener('change',update);this.bindRuleMaterialSearch(dialog);
    steps.addEventListener('change',()=>{const current=this.readStepMaterials(new FormData(dialog.querySelector('form')));stepRows.innerHTML=this.rotationMaterialFields({consumables_by_step:current},steps.value.split('\n').map(s=>s.trim()).filter(Boolean));this.prepareNumberInputs(stepRows);this.bindRuleMaterialSearch(stepRows);update();});update();
  }
  materialConsumptionQuestion(r){const m=this.taskMaterial(r);if(!m)return '';const usable=m.available&&m.stock!=null;return '<section><h3>Verbrauchsmaterial</h3><label class="check"><input type="checkbox" name="consume_material" '+(usable?'checked':'disabled')+'><span>'+E(m.name)+' um '+E(m.quantity)+' '+E(m.unit)+' reduzieren?</span></label><p class="small sub">'+(usable?'Bestand: '+E(m.stock)+' → '+E(Math.round((m.stock-m.quantity)*1e8)/1e8)+'. Für eine Erledigung ohne Abzug Häkchen entfernen.':'Material oder Bestand nicht verfügbar. Die Aufgabe kann ohne Bestandsabzug erledigt werden.')+'</p></section>';}
  ruleKindDefinitions(){return [
    ['none','Ohne','Einmalige Aufgabe ohne Termin und Wiederholung. Nach dem Erledigen bleibt sie in der Historie.','Einmalige Sichtprüfung ohne festen Termin.'],
    ['date','Termin','Einmalige Aufgabe an einem bestimmten Datum. Nach dem Erledigen entsteht kein Folgetermin.','Bäume schneiden am 01.02.27.'],
    ['interval','Intervall / Einplanen','Folgetermin ab tatsächlicher Erledigung plus Monaten und zusätzlichen Tagen. Zum Start einen Termin oder Planmonat angeben; im Planmonat ist sie den ganzen Monat fällig. Ohne Start: «Einplanen». Sind Monate und Tage beide 0, muss nach dem Erledigen erneut geplant werden.','Alle 3 Monate: erledigt 10.01.27 → nächster Termin 10.04.27.'],
    ['season','Jährliche Saison','Jährlicher Kalendertag ab dem ersten Saisonjahr. Optional der nächstgelegene Wochentag, bis zu 3 Tage davor oder danach. Eine Erledigung schliesst den jeweiligen Jahreszyklus ab.','01.11.26 mit Samstag = Sa, 31.10.26 → nächster Termin Sa, 30.10.27.'],
    ['measurement','Messwert','Fällig bei einem gültigen Sensorwert unter der Sensorgrenze. Unbekannt oder nicht verfügbar: «Messwert ausstehend». Sobald die Aufgabe fällig war, erledigt ein späterer neuer Sensorbericht am Zielwert die Aufgabe automatisch.','Akkustand Türschloss unter 30 %: 29 % Aufladen fällig, 30 % nicht.'],
    ['rotation','Wartungsrotation','Arbeitsschritte der Reihe nach, jeweils im Monatsabstand ab der tatsächlichen Erledigung. Nach dem letzten Schritt beginnt die Reihenfolge von vorn.','Reinigen → Entkalken → Prüfen, rotiert in dieser Abfolge alle 2 Monate.'],
    ['on_demand','Nach Geräteanzeige','Keine automatisch berechnete Fälligkeit. Die Regel bleibt für weitere Geräteaufforderungen bestehen; ein beobachteter Abstand dient nur als Orientierung.','Entkalken, wenn die Kaffeemaschine es meldet.']
  ];}
  ruleKindHelp(){return '<section id="rule-kind-help" class="rule-kind-help" data-rule-kind-help role="region" aria-label="Fälligkeitsregeln erklärt" hidden><dl>'+this.ruleKindDefinitions().map(([,label,text,example])=>'<dt>'+E(label)+'</dt><dd>'+E(text)+'<br><span class="sub">Beispiel: '+E(example)+'</span></dd>').join('')+'</dl></section>';}
  ruleFields(r={},deviceId){const device=this.data.devices?.[deviceId],defaultName=!r.id&&String(device?.battery_type||'').trim()?this.tr('Batterie ersetzen'):'';return `${this.field('name','Aufgabe',r.name??defaultName)}<div class="fields rule-schedule-fields">${this.ruleKindField(r.kind||(r.id?'date':'none'))}<div data-kind="date">${this.field('due_date','Plantermin',r.due_date,'date')}</div></div><p class="small sub rule-measurement-help" data-kind="measurement">Verwendet den von Home Assistant gemeldeten Sensorwert. Unbekannte oder nicht verfügbare Werte erscheinen als «Messwert ausstehend». Ein neuer Sensorbericht am Zielwert erledigt die zuvor fällige Aufgabe automatisch.</p>${this.ruleKindHelp()}<div data-kind="none"><p class="small sub">Kein Termin und keine Wiederholung. Nach dem Erledigen ist die Aufgabe abgeschlossen.</p></div><div data-kind="interval" class="fields">${this.field('months','Monate (0 = offen)',r.months||0,'number')}${this.field('days','Zusätzliche Tage',r.days||0,'number')}${this.field('first_due','Erster / einmaliger Plantermin',r.first_due,'date')}${this.field('first_due_period','Alternativ nur erster Planmonat',r.first_due_period,'month')}</div><div data-kind="rotation">${this.field('rotation_steps','Reihenfolge (ein Arbeitsschritt pro Zeile)',(r.steps||[]).join('\n'),'textarea')}${this.field('rotation_months','Monate zwischen den Arbeiten',r.months||2,'number')}${this.field('rotation_first_due','Erster Plantermin',r.first_due,'date')}</div><div data-kind="season" class="fields">${this.field('month','Kalendermonat',r.month||11,'number')}${this.field('day','Kalendertag',r.day||1,'number')}${this.field('first_cycle','Erster Saisonzyklus (Jahr)',r.first_cycle||Number(this.data.today.slice(0,4)),'number')}${this.field('weekday','Termin am nächstgelegenen Wochentag zum Kalendertag',r.weekday??'','text',[['','Genau am Kalendertag'],[0,'Montag'],[1,'Dienstag'],[2,'Mittwoch'],[3,'Donnerstag'],[4,'Freitag'],[5,'Samstag'],[6,'Sonntag']])}</div><div data-kind="measurement">${this.ruleSensorFields(r,deviceId)}<div class="fields">${this.field('threshold','Fällig unter',r.threshold??20,'number')}${this.field('target_value','Zielwert für Erledigung (≥)',r.target_value??r.threshold??20,'number')}</div><p class="small sub">Ein neuer Home-Assistant-Messwert am Zielwert erledigt die Aufgabe automatisch.</p></div>${this.field('review_note','Hinweis / offene Frage',r.review_note,'textarea')}${this.ruleMaterialFields(r,deviceId)}`;}
  ruleKindField(value='date'){
    const definitions=this.ruleKindDefinitions();
    return '<div class="rule-kind-field"><div class="rule-kind-heading"><label for="rule-kind-select">Fälligkeitsregel</label><button type="button" class="rule-kind-help-button" data-rule-kind-help-toggle aria-label="Hilfe zu den Fälligkeitsregeln" title="Fälligkeitsregeln erklären" aria-expanded="false" aria-controls="rule-kind-help"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><path d="M12 11v6m0-10h.01"/></svg></button></div><select id="rule-kind-select" name="kind">'+definitions.map(([id,label])=>'<option value="'+id+'" '+(id===value?'selected':'')+'>'+E(label)+'</option>').join('')+'</select><p class="small sub" data-kind="date">Einmalige Aufgabe an diesem Datum.</p><p class="small sub" data-kind="rotation">Nach Erledigung folgt der nächste Schritt ab dem tatsächlichen Datum. Am Ende beginnt die Reihenfolge erneut.</p></div>';
  }
  closeRuleKindHelp(dialog){
    const help=dialog.querySelector('[data-rule-kind-help]');if(!help||help.hidden)return false;
    help.hidden=true;const button=dialog.querySelector('[data-rule-kind-help-toggle]');button?.setAttribute('aria-expanded','false');button?.focus();return true;
  }
  bindRuleKindHelp(dialog){
    dialog.onkeydown=null;
    const button=dialog.querySelector('[data-rule-kind-help-toggle]'),help=dialog.querySelector('[data-rule-kind-help]');if(!button||!help)return;
    button.onclick=()=>{help.hidden=!help.hidden;button.setAttribute('aria-expanded',String(!help.hidden));};
    dialog.onkeydown=event=>{if(event.key==='Escape'&&this.closeRuleKindHelp(dialog)){event.preventDefault();event.stopPropagation();}};
  }
  prepareNumberInputs(dialog){
    for(const input of dialog.querySelectorAll('input[type=number]')){
      const initial=input.getAttribute('value')??input.value;input.type='text';input.inputMode='decimal';input.lang='en';input.dataset.numberFormat='point';input.setAttribute('role','spinbutton');input.value=decimalInputText(initial);
      for(const bound of ['min','max'])if(input.hasAttribute(bound))input.setAttribute('aria-value'+bound,input.getAttribute(bound));
      const sync=()=>{const value=Number(input.value);if(input.value.trim()&&Number.isFinite(value))input.setAttribute('aria-valuenow',String(value));else input.removeAttribute('aria-valuenow');};
      input.addEventListener('input',()=>{const start=input.selectionStart,end=input.selectionEnd,normalized=decimalInputText(input.value);if(normalized!==input.value){const before=input.value;input.value=normalized;if(start!=null&&end!=null)input.setSelectionRange(decimalInputText(before.slice(0,start)).length,decimalInputText(before.slice(0,end)).length);}sync();});
      input.addEventListener('blur',()=>{input.value=decimalInputText(input.value).trim();sync();});
      input.addEventListener('keydown',event=>{if(!['ArrowUp','ArrowDown'].includes(event.key)||input.disabled||input.readOnly)return;event.preventDefault();const current=Number(decimalInputText(input.value)),step=input.step&&input.step!=='any'?Number(input.step):1;if(!Number.isFinite(current)||!Number.isFinite(step))return;let value=Math.round((current+(event.key==='ArrowUp'?step:-step))*1e10)/1e10;if(input.min!=='')value=Math.max(Number(input.min),value);if(input.max!=='')value=Math.min(Number(input.max),value);input.value=String(value);input.dispatchEvent(new Event('input',{bubbles:true}));});sync();
    }
  }
  normalizeNumberInputs(form){
    for(const input of form.querySelectorAll('[data-number-format=point]')){
      if(input.disabled||input.closest('[hidden]'))continue;
      const text=decimalInputText(input.value).replace(/\s/g,'');if(!text){input.value='';continue;}
      const value=Number(text),label=input.getAttribute('aria-label')||input.closest('label')?.textContent.trim()||'Zahl';
      const invalid=()=>{input.focus();throw Error('Bitte bei „'+label+'“ eine gültige Zahl mit Dezimalpunkt eingeben.');};
      if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(text)||!Number.isFinite(value))invalid();
      if((input.min!==''&&value<Number(input.min))||(input.max!==''&&value>Number(input.max))){input.focus();throw Error('„'+label+'“ muss '+(input.min!==''?'mindestens '+input.min:'')+(input.min!==''&&input.max!==''?' und ':'')+(input.max!==''?'höchstens '+input.max:'')+' sein.');}
      if(input.step&&input.step!=='any'){const steps=(value-Number(input.min||0))/Number(input.step);if(Math.abs(steps-Math.round(steps))>1e-7){input.focus();throw Error('Bitte „'+label+'“ in Schritten von '+input.step+' eingeben.');}}
      input.value=String(value);input.setAttribute('aria-valuenow',input.value);
    }
  }
  modalForm(title,html,save,footer,topActions){
    const controls=`<button type="button" data-action="cancel">${E(this.tr(save===null?'Schliessen':'Abbrechen'))}</button>${save===null?'':`<button class="primary" type="submit">${E(this.tr(save))}</button>`}`;
    const heading=`<h2>${E(title)}</h2>`;
    const errors='<p class="errors" role="alert"></p>';
    const top=topActions?`<div class="edit-heading">${heading}<div class="edit-controls">${controls}</div>${errors}</div>`:heading;
    const bottom=topActions?footer:footer+controls;
    return `<form>${top}${html}${topActions?'':errors}${bottom?`<div class="footer">${bottom}</div>`:''}</form>`;
  }
  modal(title,html,onSave,save='Speichern',footer='',topActions=false){
    const d=this.shadowRoot.querySelector('dialog');
    d.classList.remove('walkthrough-task-preview');
    d.innerHTML=this.modalForm(title,html,save,footer,topActions);
    this.translateTree(d);this.dialogOpen=true;d.showModal();d.scrollTop=0;
    this.prepareNumberInputs(d);this.bindRelatedDeviceEditor(d);this.bindTaskDeviceSearch(d);this.bindHaDeviceSearch(d);this.bindRuleSensorSearch(d);this.bindCompletionDate(d);this.bindDeviceStatusHint(d);this.bindPhotoField(d);this.bindBatteryFields(d);this.bindRuleMaterial(d);this.bindRuleKindHelp(d);this.translateTree(d);d.oncancel=event=>{if(this.closeRuleKindHelp(d)){event.preventDefault();return;}this.dialogOpen=false;this.scheduleBackgroundFlush();};d.querySelector('form').onsubmit=async e=>{e.preventDefault();const b=d.querySelector('[type=submit]');if(!b||b.disabled)return;b.disabled=true;try{this.normalizeNumberInputs(e.target);const values=new FormData(e.target);for(const input of e.target.querySelectorAll('[data-date-format]'))values.set(input.name,dateInputValue(input.value,input.dataset.dateFormat));await onSave(values);}catch(error){d.querySelector('.errors').textContent=this.tr(errorMessage(error));}finally{b.disabled=false;}};d.onclick=event=>{const button=event.target.closest('[data-stock-step]');if(button){const input=d.querySelector('[name=quantity]');const value=Number(input.value);input.value=String(Math.max(Number(input.min||-100000),Math.min(Number(input.max||100000),(Number.isFinite(value)?value:0)+Number(button.dataset.stockStep))));input.dispatchEvent(new Event('input',{bubbles:true}));}};d.oninput=event=>{const input=event.target;if(input.hasAttribute('data-bulk-filter')){const words=searchText(input.value).split(' ');for(const row of d.querySelectorAll('[data-bulk-search]'))row.hidden=!words.every(word=>searchText(row.dataset.bulkSearch).includes(word));}if(input.dataset.datePicker){const text=d.querySelector('[name="'+CSS.escape(input.dataset.datePicker)+'"]');if(text)text.value=dateText(input.value);}};const kind=d.querySelector('[name=kind]');if(kind){const update=()=>d.querySelectorAll('[data-kind]').forEach(el=>el.hidden=el.dataset.kind!==kind.value);kind.onchange=update;update();}}
  close(){this.dialogOpen=false;const dialog=this.shadowRoot.querySelector('dialog');dialog?.classList.remove('walkthrough-task-preview');dialog?.close();this.scheduleBackgroundFlush();}
  haDeviceAssignmentFields(d){return `<section class="ha-device-assignment"><label>Gerät in Home Assistant<input type="search" data-ha-device-search placeholder="Gerätename, Hersteller, Typ oder Bereich suchen" autocomplete="off"></label><input type="hidden" name="ha_device_id" value="${E(d.ha_device_id||'')}"><div class="ha-device-selection"><span data-ha-device-selected class="small" role="status" aria-live="polite"></span><button type="button" data-ha-device-remove>Zuordnung entfernen</button></div><div class="task-device-results" data-ha-device-results role="group" aria-label="Gefundene Home Assistant Geräte"></div><p class="small sub" data-ha-device-status role="status" aria-live="polite"></p><div data-battery-picker hidden><label>${E(this.tr('Batteriesensor'))}<select name="battery_sensor_id" data-original-device="${E(d.ha_device_id||'')}" data-original-sensor="${E(d.battery_sensor_id||'')}" data-resolved="${E(d.battery_entity_id||'')}"></select></label><div class="small sub" role="status" data-battery-preview></div></div></section>`;}
  ruleSensorFields(r,deviceId){return `<section class="ha-device-assignment" data-rule-sensor-editor data-device-id="${E(deviceId)}"><label>${E(this.tr('Sensor (zu diesem Gerät)'))}<select name="sensor_registry_id" data-rule-sensor-select data-selected-id="${E(r.sensor_registry_id||'')}"><option value="">${E(this.tr('Sensor auswählen'))}</option></select></label><div class="ha-device-selection"><span data-rule-sensor-selected class="small" role="status" aria-live="polite"><span>${E(this.tr('Zugeordnet:'))}</span> <strong data-rule-sensor-selected-value class="sensor-highlight"></strong></span><button type="button" data-rule-sensor-remove>${E(this.tr('Zuordnung entfernen'))}</button></div><output data-rule-sensor-value class="small" role="status" aria-live="polite" hidden><span>${E(this.tr('Aktueller Wert:'))}</span> <strong data-rule-sensor-value-text class="sensor-highlight"></strong></output><p class="small sub" data-rule-sensor-status role="status" aria-live="polite"></p></section>`;}
  updateRuleSensorValue(dialog=this.shadowRoot?.querySelector?.('dialog')){
    const output=dialog?.querySelector('[data-rule-sensor-value]'),valueElement=dialog?.querySelector('[data-rule-sensor-value-text]');if(!output||!valueElement)return;
    const id=dialog.querySelector('[name=sensor_registry_id]')?.value;output.hidden=!id;
    if(!id){valueElement.textContent='';return;}
    const sensor=this.reg?.sensors?.find(sensor=>sensor.id===id),state=this._hass?.states?.[sensor?.entity_id];
    const value=String(state?.state??'').trim(),unit=String(state?.attributes?.unit_of_measurement??'').trim();
    const text=!state||!value||state.attributes?.restored===true||value==='unavailable'?'nicht verfügbar':value==='unknown'?'unbekannt':[value,unit].filter(Boolean).join(' ');
    if(valueElement.textContent!==text)valueElement.textContent=text;
  }
  bindRuleSensorSearch(dialog){
    const editor=dialog.querySelector('[data-rule-sensor-editor]');if(!editor)return;
    const selected=editor.querySelector('[data-rule-sensor-select]'),caption=editor.querySelector('[data-rule-sensor-selected]'),captionValue=editor.querySelector('[data-rule-sensor-selected-value]'),remove=editor.querySelector('[data-rule-sensor-remove]'),status=editor.querySelector('[data-rule-sensor-status]');
    const device=this.data.devices[editor.dataset.deviceId]||{},all=this.reg.sensors||[],deviceId=device.ha_device_id,sensors=all.filter(sensor=>!sensor.disabled&&deviceId&&sensor.device_id===deviceId).sort((a,b)=>(a.name||a.entity_id).localeCompare(b.name||b.entity_id,'de',{sensitivity:'base',numeric:true}));
    const initialId=selected.dataset.selectedId||'',initialUnavailable=Boolean(initialId&&!sensors.some(sensor=>sensor.id===initialId));selected.innerHTML=`<option value="">${E(this.tr('Sensor auswählen'))}</option>`+sensors.map(sensor=>`<option value="${E(sensor.id)}">${E(sensor.name||sensor.entity_id)}${sensor.entity_id&&sensor.name!==sensor.entity_id?' · '+E(sensor.entity_id):''}</option>`).join('');selected.value=sensors.some(sensor=>sensor.id===initialId)?initialId:'';
    const render=()=>{const current=sensors.find(sensor=>sensor.id===selected.value);caption.hidden=!current;captionValue.textContent=current?`${current.name||current.entity_id}${current.entity_id&&current.name!==current.entity_id?' · '+current.entity_id:''}`:'';selected.classList.toggle('sensor-assigned',Boolean(current));remove.hidden=!current;this.updateRuleSensorValue(dialog);
      status.textContent=this.tr(!deviceId?'Das Gerät ist keinem Home-Assistant-Gerät zugeordnet.':!sensors.length?'Für dieses Gerät sind keine Sensoren verfügbar.':initialUnavailable?'Der bisherige Sensor ist diesem Gerät nicht zugeordnet.':'');
    };
    selected.onchange=render;remove.onclick=()=>{selected.value='';render();};render();
  }
  completionDateLabel(value){if(value===this.data.today)return 'Heute';const yesterday=new Date(this.data.today+'T12:00:00Z');yesterday.setUTCDate(yesterday.getUTCDate()-1);if(value===yesterday.toISOString().slice(0,10))return 'Gestern';if(this.language()!=='de')return new Intl.DateTimeFormat(this.language(),{weekday:'short',day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(value+'T12:00:00Z'));const day=['So','Mo','Di','Mi','Do','Fr','Sa'][new Date(value+'T12:00:00Z').getUTCDay()];return day+', '+dateText(value);}
  completionDateFields(){return `<div class="completion-date-stepper" role="group" aria-label="Erledigungsdatum"><button type="button" data-completion-step="-1" aria-label="Einen Tag früher">−</button><span class="completion-date-picker"><output data-completion-date aria-live="polite">Heute</output><input type="date" data-completion-picker aria-label="Erledigungsdatum im Kalender auswählen" title="Datum im Kalender auswählen" min="1900-01-01" max="${E(this.data.today)}" value="${E(this.data.today)}"></span><button type="button" data-completion-step="1" aria-label="Einen Tag später" disabled>+</button><input type="hidden" name="event_date" value="${E(this.data.today)}"></div>`;}
  bindCompletionDate(dialog){const group=dialog.querySelector('.completion-date-stepper');if(!group)return;const input=group.querySelector('[name=event_date]'),output=group.querySelector('[data-completion-date]'),picker=group.querySelector('[data-completion-picker]'),plus=group.querySelector('[data-completion-step="1"]'),minus=group.querySelector('[data-completion-step="-1"]');const update=value=>{if(!value||value>this.data.today||value<'1900-01-01'){picker.value=input.value;return;}input.value=picker.value=value;output.textContent=this.tr(this.completionDateLabel(value));plus.disabled=value>=this.data.today;minus.disabled=value<='1900-01-01';};picker.oninput=picker.onchange=()=>update(picker.value);for(const button of group.querySelectorAll('[data-completion-step]'))button.onclick=()=>{const date=new Date(input.value+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+Number(button.dataset.completionStep));update(date.toISOString().slice(0,10));};}
  syncBatteryPicker(dialog,deviceId){
    const picker=dialog.querySelector('[name=battery_sensor_id]');
    if(!picker||picker.dataset.bound===deviceId)return;
    const preview=dialog.querySelector('[data-battery-preview]');
    const choices=this.data?.battery_sensors?.[deviceId]||[];
    const original=deviceId===picker.dataset.originalDevice;
    const saved=original?picker.dataset.originalSensor:'';
    picker.dataset.bound=deviceId;
    picker.closest('[data-battery-picker]').hidden=!deviceId;
    const option=(id,label)=>`<option value="${E(id)}">${E(label)}</option>`;
    picker.innerHTML=option('',this.tr('Automatisch erkennen'))+option('none',this.tr('Kein Batteriesensor'))+
      choices.map(s=>option(s.id,s.entity_id)).join('')+
      (saved&&saved!=='none'&&!choices.some(s=>s.id===saved)?option(saved,this.tr('Sensor nicht verfügbar')):'');
    picker.value=saved||'';
    picker.onchange=()=>{
      const automatic=original&&!saved&&picker.dataset.resolved||choices[0]?.entity_id;
      const id=picker.value?choices.find(s=>s.id===picker.value)?.entity_id:automatic;
      picker.dataset.entity=id||'';
      const value=id?this.batteryState({battery_entity_id:id}).value:null;
      preview.textContent=id?id+' · '+(value===null?this.tr('Unbekannt'):Number(value.toFixed(1))+' %'):
        this.tr(picker.value&&picker.value!=='none'?'Sensor nicht verfügbar':'Kein Batteriesensor');

    };
    if(picker.dispatchEvent)picker.dispatchEvent(new Event('change'));
    else picker.onchange();
  }
  bindHaDeviceSearch(dialog){
    const input=dialog.querySelector('[data-ha-device-search]');if(!input)return;
    const selected=dialog.querySelector('[name=ha_device_id]'),caption=dialog.querySelector('[data-ha-device-selected]'),remove=dialog.querySelector('[data-ha-device-remove]'),results=dialog.querySelector('[data-ha-device-results]'),status=dialog.querySelector('[data-ha-device-status]');
    const devices=(this.reg.devices||[]).filter(device=>!device.disabled).sort((a,b)=>a.name.localeCompare(b.name,'de',{sensitivity:'base',numeric:true}));let matches=[];
    const area=dialog.querySelector('[name=manual_area_id]');
    const linkedArea=dialog.querySelector('[data-linked-area]');
    const render=()=>{
      this.syncBatteryPicker(dialog,selected.value);
      const current=(this.reg.devices||[]).find(device=>device.id===selected.value);
      if(area&&linkedArea){
        area.disabled=!!selected.value;
        area.closest('label').hidden=area.disabled;
        linkedArea.closest('label').hidden=!area.disabled;
        linkedArea.value=current?(current.area||this.tr('Kein Bereich')):this.tr('Bereich nicht verfügbar');
      }
      caption.textContent=this.tr(selected.value?'Zugeordnet: '+(current?.name||this.tr('Bisheriges Gerät (in Home Assistant nicht gefunden)')):'Keine Zuordnung · Manuelles Gerät');remove.hidden=!selected.value;
      const query=input.value.trim();matches=query?devices.filter(device=>this.searchWordsMatch(query,[device.name,device.manufacturer,device.model,device.area])):[];results.innerHTML=matches.slice(0,15).map(device=>`<button type="button" data-ha-device-choice="${E(device.id)}" aria-pressed="${selected.value===device.id}"><strong>${E(device.name)}</strong>${[device.manufacturer,device.model,device.area].filter(Boolean).length?`<span class="small sub">${[device.manufacturer,device.model,device.area].filter(Boolean).map(E).join(' / ')}</span>`:''}</button>`).join('');status.textContent=this.tr(!query?'':!matches.length?'Keine passenden Home Assistant Geräte gefunden.':matches.length>15?'15 von '+matches.length+' Geräten. Suche eingrenzen.':'Bitte das passende Gerät auswählen.');
    };
    const choose=id=>{
      const device=devices.find(device=>device.id===id);if(!device)return;
      selected.value=id;input.value='';render();
      const selector=dialog.querySelector('[name=device_type_id]');
      if(!selector||selector.value||!device.manufacturer||!device.model||dialog.querySelector('[name=category]')?.value!=='Ohne Kategorie')return;
      if(['type_name','manufacturer','model','battery_type','photo_id','info_url','photo_file'].some(name=>dialog.querySelector('[name='+name+']')?.value))return;
      const types=this.typeEntries().filter(([,t])=>['manufacturer','model'].every(k=>searchText(t[k])===searchText(device[k])));
      if(types.length===1){selector.value=types[0][0];selector.dispatchEvent(new Event('change'));}
    };
    input.oninput=render;results.onclick=event=>{const button=event.target.closest('[data-ha-device-choice]');if(button)choose(button.dataset.haDeviceChoice);};remove.onclick=()=>{selected.value='';input.value='';render();};
    input.onkeydown=event=>{if(event.key==='ArrowDown'){event.preventDefault();results.querySelector('button')?.focus();}else if(event.key==='Enter'&&input.value.trim()){event.preventDefault();if(matches.length===1)choose(matches[0].id);else status.textContent='Bitte ein Gerät aus den Treffern auswählen.';}};render();
  }
  bindTaskDeviceSearch(dialog){
    const input=dialog.querySelector('[data-task-device-search]');if(!input)return;
    const results=dialog.querySelector('[data-task-device-results]'),selected=dialog.querySelector('[name=device_id]'),status=dialog.querySelector('[data-task-device-status]');
    const devices=Object.values(this.data.devices).filter(device=>!device.deleted_at&&!device.in_storage&&!this.archived(device)).sort((a,b)=>a.name.localeCompare(b.name,'de',{sensitivity:'base',numeric:true}));let matches=[];
    const render=()=>{matches=devices.filter(device=>this.searchWordsMatch(input.value,[device.name,device.area,device.manufacturer,device.model]));results.innerHTML=matches.slice(0,15).map(device=>`<button type="button" data-task-device-choice="${E(device.id)}" aria-pressed="${selected.value===device.id}"><strong>${E(device.name)}</strong>${[device.area,device.model].filter(Boolean).length?`<span class="small sub">${[device.area,device.model].filter(Boolean).map(E).join(' / ')}</span>`:''}</button>`).join('');status.textContent=this.tr(selected.value?'Ausgewählt: '+devices.find(device=>device.id===selected.value).name:!matches.length?'Keine passenden Geräte gefunden.':matches.length>15?'15 von '+matches.length+' Geräten. Suche eingrenzen.':'Bitte ein Gerät auswählen.');};
    const choose=id=>{const device=devices.find(device=>device.id===id);if(!device)return;selected.value=id;input.value=device.name;render();};
    results.onclick=event=>{const button=event.target.closest('[data-task-device-choice]');if(button)choose(button.dataset.taskDeviceChoice);};
    input.oninput=()=>{selected.value='';render();};input.onkeydown=event=>{if(event.key==='ArrowDown'){event.preventDefault();results.querySelector('button')?.focus();}else if(event.key==='Enter'&&!selected.value&&matches.length===1){event.preventDefault();choose(matches[0].id);}};render();
  }
  deviceModeHint(status){return status==='trash'?'Geräte im Papierkorb erscheinen nicht in Aufgaben oder Meldungen. Ihre Historie bleibt wiederherstellbar. Beim Leeren des Papierkorbs werden die Geräte samt Aufgaben und Historie endgültig entfernt.':this.deviceStatusHint(status);}
  deviceStatusHint(status){return status==='trash'?'Beim Speichern wird das Gerät samt Aufgaben und Historie in den Papierkorb verschoben. Es erscheint nicht mehr in Aufgaben oder Meldungen und kann unter Geräte → Papierkorb wiederhergestellt werden.':status==='storage'?'Lagergeräte sind noch vorhanden, aber aktuell nicht im Einsatz. Sie können später wieder aktiviert werden. Automatische Aufgaben und Meldungen sind ausgesetzt.':status==='archive'?'Archivierte Geräte sind dauerhaft ausser Betrieb, zum Beispiel verkauft, entsorgt oder ersetzt. Geräteakte und Historie bleiben erhalten; automatische Aufgaben und Meldungen entfallen.':'';}
  bindDeviceStatusHint(dialog){const select=dialog.querySelector('[name=device_status]'),hint=dialog.querySelector('[data-device-status-hint]');if(!select||!hint)return;const update=()=>{hint.textContent=this.tr(this.deviceStatusHint(select.value));hint.hidden=!hint.textContent;};select.oninput=select.onchange=update;update();}
  readDevice(f){
    const status=f.get('device_status')||'active';
    if(!['active','storage','archive','trash'].includes(status))throw Error('Bitte einen gültigen Gerätestatus auswählen.');
    const key=f.get('device_type_id');
    const result={device_status:status,manual_area_id:f.get('ha_device_id')?null:f.get('manual_area_id')||null,
      notes:String(f.get('notes')??''),related_devices:this.readRelatedDevices(f),
      ...Object.fromEntries(['name','serial','ha_device_id'].map(k=>[k,f.get(k)||null])),
      battery_alert_enabled:f.get('battery_alert_enabled')==='on'};
    result.hide_from_inventory=f.get('hide_from_inventory')==='on';
    if(f.get('device_info_url')!=null){
      result.device_info_url=String(f.get('device_info_url')??'').trim();
      if(result.device_info_url&&!this.safeShopUrl(result.device_info_url))throw Error(this.tr('Bitte eine gültige HTTP- oder HTTPS-Adresse ohne Zugangsdaten eingeben.'));
    }
    if(f.get('battery_sensor_id')!=null)result.battery_sensor_id=f.get('battery_sensor_id')||null;
    if(key)return {...result,device_type_id:key};
    const fields=this.readType(f);
    if(!fields.battery_type&&!result.ha_device_id)result.battery_alert_enabled=false;
    if(f.get('type_name')!=null)result.new_type_name=f.get('type_name').trim()||[fields.manufacturer,fields.model].filter(Boolean).join(' ')||result.name;
    return {...result,...fields};
  }
  readRule(f){const kind=f.get('kind');const key=String(f.get('consumable_key')||''),split=key.indexOf(':');const r={consumables_by_step:kind==='rotation'?this.readStepMaterials(f):{},consumable:key?{kind:key.slice(0,split),id:key.slice(split+1),...(key.startsWith('material:')?{quantity:Number(f.get('consumable_quantity')||1)}:{})}:null,name:f.get('name'),kind,review_note:f.get('review_note')||''};if(kind==='date')r.due_date=f.get('due_date')||null;if(kind==='interval')Object.assign(r,{months:Number(f.get('months')),days:Number(f.get('days')),first_due:f.get('first_due')||null,first_due_period:f.get('first_due_period')||null});if(kind==='rotation')Object.assign(r,{steps:String(f.get('rotation_steps')||'').split('\n').map(s=>s.trim()).filter(Boolean),months:Number(f.get('rotation_months')),first_due:f.get('rotation_first_due')||null});if(kind==='season')Object.assign(r,{month:Number(f.get('month')),day:Number(f.get('day')),first_cycle:Number(f.get('first_cycle')),weekday:f.get('weekday')===''||f.get('weekday')===null?null:Number(f.get('weekday'))});if(kind==='measurement')Object.assign(r,{sensor_registry_id:f.get('sensor_registry_id'),threshold:Number(f.get('threshold')),target_value:Number(f.get('target_value'))});return r;}
  async act(action,id){const data=this.data;
    if(action==='startwalkthrough'){this.startWalkthrough();return;}
    if(action==='tour-close'){this.finishWalkthrough();return;}
    if(action==='tour-next'){const steps=this.walkthroughSteps();if(this.tourStep>=steps.length-1)this.finishWalkthrough();else{if(this.dialogOpen)this.close();this.tourStep++;const step=steps[this.tourStep];this.tab=step.tab;this.selected=step.deviceId||null;this.persistActiveTab();this.draw();if(step.openRule)this.act('rule',step.openRule).then(()=>this.renderWalkthrough());}return;}
    if(action==='tour-prev'){const steps=this.walkthroughSteps();if(this.dialogOpen)this.close();this.tourStep=Math.max(0,(this.tourStep||0)-1);const step=steps[this.tourStep];this.tab=step.tab;this.selected=step.deviceId||null;this.persistActiveTab();this.draw();if(step.openRule)this.act('rule',step.openRule).then(()=>this.renderWalkthrough());return;}
    if(action==='createbatteryhelper'){await this.createBatteryThresholdHelper();return;}
    if(action==='checkdata'){await this.runDataCheck();return;}
    if(action==='dismissundo'){this.clearCompletionUndo(id);return;}
    if(action==='undocomplete'){
      if(this.pending||this.undoEntry?.id!==id)return;
      const result=await this.change('undo_completion',{id});
      if(result){this.clearCompletionUndo(id);this.notice('Erledigung rückgängig gemacht.');}return;
    }
    if(action==='initialcapture'){await this.initialCapture();return;}
    if(action==='sidebarmenu'){this.dispatchEvent(new CustomEvent('hass-toggle-menu',{bubbles:true,composed:true}));return;}
    if(action==='logpurchases'){
      this.includePurchases=!this.includePurchases;
      const toggle=this.shadowRoot.querySelector('[data-action="logpurchases"]');
      if(toggle){
        toggle.setAttribute('aria-pressed',String(this.includePurchases));
        toggle.textContent=this.includePurchases?'Käufe ausblenden':'Käufe anzeigen';
        this.translateTree(toggle);
      }
      this.syncLogYearFilter();this.body();return;
    }
    if(action==='metric'){
      if(!['devices','due','shopping','warnings','completed','purchases','previousCosts','costs'].includes(id))return;
      this.openMetric=this.openMetric===id?null:id;
      this.body();
      const target=this.openMetric?this.shadowRoot.querySelector('#metric-detail'):this.shadowRoot.querySelector('.settings-metrics button[data-id="'+id+'"]');
      if(this.openMetric)target?.setAttribute('tabindex','-1');
      target?.focus({preventScroll:true});
      target?.scrollIntoView({block:this.openMetric?'start':'nearest'});
      return;
    }
    if(action==='tab'){this.recordFromTypes=false;this.openMetric=null;this.tab=id;this.persistActiveTab();this.selected=null;this.draw();return;}
    if(action==='showcategory'){this.recordFromTypes=false;this.tab='devices';this.persistActiveTab();this.selected=null;this.categoryFilter=this.resolveCategory(id);this.deviceManufacturer=this.query='';this.area='';this.deviceChangePeriod='all';this.deviceMode='active';this.draw();return;}
    if(action==='inventorypdf'){await this.downloadInventoryPdf();return;}
    if(action==='inventorylayout'){this.inventoryLayout=id==='list'?'list':'cards';this.body();return;}
    if(action==='inventoryassignment'){if(['all','with','without'].includes(id))this.filterChanged('inventoryAssignment',id);return;}
    if(action==='deletetype'){this.confirmTypeRemoval(id);return;}
    if(action==='edittype'){this.editType(id);return;}
    if(action==='devicelayout'||action==='typelayout'){
      if(action==='typelayout')this.typeLayout=id==='gallery'?'gallery':'cards';
      else{
        if(id==='inventory'&&this.deviceLayout!=='inventory')this.deviceMode='all';
        if(id!=='inventory'&&this.deviceMode==='all')this.deviceMode='active';
        this.deviceLayout=['inventory','gallery'].includes(id)?id:'cards';
      }
      this.body();
      this.shadowRoot.querySelector(`button[data-action="${action}"][aria-pressed="true"]`)?.focus({preventScroll:true});
      return;
    }
    if(action==='devicemode'){this.deviceMode=['all','archive','storage','trash'].includes(id)?id:'active';this.selected=null;this.body();return;}
    if(action==='clearsearch'){this[this.searchKey()]='';const input=this.shadowRoot.querySelector('#search');input.value='';this.shadowRoot.querySelector('#clearsearch').hidden=true;this.body();input.focus();return;}
    if(action==='cancel'){this.close();return;}
    if(action==='record'){this.recordFromTypes=this.tab==='types';this.tab='devices';this.persistActiveTab();this.selected=id;this.draw();return;}
    if(action==='back'){this.selected=null;if(this.recordFromTypes)return this.act('tab','types');this.body();return;}
    if(action==='duplicatedevice'){
      const source=data.devices[id];if(!source||source.deleted_at)throw Error('Dieses Gerät kann nicht dupliziert werden.');
      const names=new Set(Object.values(data.devices).map(device=>(device.name||'').trim().toLocaleLowerCase()));let name=source.name+' (Kopie)',number=2;while(names.has(name.toLocaleLowerCase())){name=source.name+' (Kopie '+number+')';number++;}
      const operation_id=operationId();
      this.modal('Gerät duplizieren','<p class="small sub">Die Kopie wird als aktives Gerät angelegt. Seriennummer, Home-Assistant-Zuordnung, Geräteverknüpfungen, Aufgaben und Historie werden nicht übernommen.</p>'+this.deviceFields({...source,name},true),async form=>{
        const parsed=this.readDevice(form),value=Object.fromEntries(['name','manufacturer','model','category','manual_area_id','notes','battery_type','battery_quantity','battery_alert_enabled'].map(key=>[key,parsed[key]]));if(value.name===name)delete value.name;
        const result=await this.change('duplicate_device',{id,value,operation_id});if(!result)return;this.deviceMode='active';this.selected=result.id;this.body();
      },'Duplikat anlegen');return;
    }
    if(action==='device'){const d=data.devices[id]||{};this.modal(id?'Gerät bearbeiten':'Gerät anlegen',this.deviceFields(d),async f=>{const value=this.readDevice(f);if(!value.device_type_id)Object.assign(value,await this.readPhoto(f));await this.change('save_device',{value:{...value,...(id?{id}:{})}});this.deviceMode=value.device_status;if(value.device_status==='trash')this.selected=null;this.body();},'Speichern','',!!id);return;}
    if(action==='addtask'){
      const devices=Object.values(data.devices).filter(device=>!device.deleted_at&&!device.in_storage&&!this.archived(device)).sort((a,b)=>a.name.localeCompare(b.name,'de',{sensitivity:'base',numeric:true}));
      if(!devices.length)throw Error('Bitte zuerst ein Gerät anlegen.');
      this.modal('Aufgabe hinzufügen','<label>Gerät suchen<input type="search" data-task-device-search placeholder="Gerätename, Bereich oder Typ" autocomplete="off"></label><input type="hidden" name="device_id"><div class="task-device-results" data-task-device-results role="group" aria-label="Gefundene Geräte"></div><p class="small sub" data-task-device-status role="status" aria-live="polite"></p>',async form=>{const deviceId=form.get('device_id');if(!devices.some(device=>device.id===deviceId))throw Error('Bitte ein Gerät auswählen.');this.close();await this.act('newrule',deviceId);},'Weiter');return;
    }
    if(action==='rule'||action==='newrule'){const r=data.rules[id]||{};const deviceId=r.device_id||id;this.modal('Wartungsaufgabe',this.ruleFields(r,deviceId),f=>this.change('save_rule',{value:{...this.readRule(f),device_id:deviceId,...(r.id?{id:r.id}:{})}}));return;}
    if(action==='today'||action==='completion'){const r=data.rules[id],v=data.views.find(v=>v.rule_id===id);const operation_id=operationId();this.modal('Erledigung erfassen','<p><strong>'+E(v?.name||r.name)+'</strong></p>'+(r.review_note?.trim()?'<p class="sub" translate="no" style="white-space:pre-wrap;overflow-wrap:anywhere">'+E(r.review_note)+'</p>':'')+this.materialConsumptionQuestion(r)+this.completionDateFields()+(r.kind==='season'?this.field('cycle','Zuordnung zum Saisonzyklus',v.cycle,'number'):'')+this.field('note','Notiz','','textarea')+this.field('cost','Kosten in '+this.currency()+' (optional)','','number')+(r.kind==='measurement'?this.field('measurement','Neue Messung bestätigen (optional)','','number'):''),async f=>{await this.change('complete',{rule_id:id,operation_id,consume_material:f.has('consume_material'),event_date:f.get('event_date'),note:r.kind==='rotation'?f.get('note'):[r.name,f.get('note')].filter(Boolean).join(' — '),cost:f.get('cost')===''?null:Number(f.get('cost')),cycle:r.kind==='season'?Number(f.get('cycle')):r.kind==='rotation'?v.cycle:null,...(f.get('measurement')!==null&&f.get('measurement')!==''?{measurement:Number(f.get('measurement'))}:{})});},'Erledigung speichern');return;}
    if(action==='deleterule'){
      const r=data.rules[id];if(!r)throw Error('Aufgabe wurde nicht gefunden.');
      const device=data.devices[r.device_id];
      this.modal('Aufgabe entfernen',`<p>Die Aufgabe «${E(r.name)}» für ${E(device.name)} entfernen?</p><p>Die Geräteakte und die bisherigen Historieneinträge bleiben erhalten. Die Aufgabe erscheint danach nicht mehr in der Aufgabenliste oder Wochenmeldung.</p>`,
        ()=>this.change('delete_rule',{id,confirmed:true}),'Aufgabe entfernen');return;
    }
    if(action==='deletebattery'){
      const device=data.devices[id];if(!device)throw Error('Gerät wurde nicht gefunden.');
      this.modal('Batterieaufgabe entfernen',`<p>Die automatische Batterieaufgabe für ${E(device.name)} deaktivieren?</p><p>Der Batteriestand bleibt sichtbar. Du kannst die automatische Aufgabe in den Stammdaten des Geräts wieder einschalten.</p>`,()=>this.change('save_device',{value:{id,battery_alert_enabled:false}}),'Aufgabe entfernen');return;
    }
    if(action==='material'){
      const m=data.settings?.consumables?.[id]||{};
      this.modal('Verbrauchsmaterial',this.field('name','Bezeichnung',m.name||'')+this.field('unit','Einheit (z. B. Säcke, kg, Stück)',m.unit||'Stück')+this.field('quantity','Aktueller Bestand (leer = unbekannt)',m.quantity??'','number').replace('min="0"','min="-100000" max="100000"')+this.field('threshold','Nachkaufen bei diesem Bestand oder weniger',m.threshold??1,'number')+this.field('notes','Notizen',m.notes??'','textarea')+this.shopField(m.shop_url||'')+this.usageDeviceEditor(m.device_ids||[]),f=>this.change('save_consumable',{value:{id:m.id||operationId(),name:f.get('name'),unit:f.get('unit'),quantity:f.get('quantity')===''?null:Number(f.get('quantity')),threshold:Number(f.get('threshold')),notes:String(f.get('notes')??''),...this.shopFormValue(f),device_ids:this.readRelatedDevices(f).map(link=>link.id)}}),'Speichern',m.id?this.button('deletematerial','Entfernen',m.id,'type="button" class="inventory-remove"'):'');return;
    }
    if(action==='editbatterytype'){
      this.batteryTypeEditor(id);return;
    }
    if(action==='deletematerial'){
      const material=data.settings?.consumables?.[id];if(!material)throw Error('Verbrauchsmaterial wurde nicht gefunden.');
      const linked=Object.values(data.rules).filter(rule=>[rule.consumable,...Object.values(rule.consumables_by_step||{})].some(link=>link?.kind==='material'&&link.id===id)).length;
      this.modal('Verbrauchsmaterial entfernen','<p>«'+E(material.name)+'» aus dem Verbrauchsmaterial entfernen?</p>'+(linked?'<p>'+linked+' verknüpfte Aufgabe(n) verlieren diese Materialzuordnung. Die Aufgaben selbst bleiben erhalten.</p>':'')+'<p>Offene Nachkäufe werden geschlossen. Bisherige Bestandsbuchungen und die Historie bleiben erhalten.</p>',()=>this.change('delete_consumable',{id,confirmed:true}),'Entfernen');return;
    }
    if(action==='materialstock'){
      const m=data.settings?.consumables?.[id];if(!m)return;
      this.modal('Bestand ändern',`<p>${E(m.name)} · ${E(m.unit)}</p><div class="stock-stepper"><button type="button" data-stock-step="-1" aria-label="Bestand verringern">−</button><input name="quantity" type="number" min="-100000" max="100000" step="any" value="${E(m.quantity??0)}" aria-label="Bestand"><button type="button" data-stock-step="1" aria-label="Bestand erhöhen">+</button></div>`,f=>this.change('save_consumable',{value:{...m,quantity:Number(f.get('quantity'))}}));return;
    }
    if(action==='addbatterytype'){
      this.batteryTypeEditor();return;
    }
    if(action==='deletebatterytype'){
      this.modal('Batterietyp entfernen',`<p>«${E(id)}» aus dem Verbrauchsmaterial entfernen?</p><p>Geräteangaben und bisherige Batteriewechsel bleiben erhalten. Du kannst den Typ später wieder hinzufügen.</p>`,()=>this.change('battery_inventory',{remove_types:[id]}),'Batterietyp entfernen');return;
    }
    if(action==='batterystock'){
      const row=this.batteryInventory().find(row=>row.type===id);if(!row)throw Error('Batterietyp wurde nicht gefunden.');
      this.modal('Batteriebestand ändern',`<p>${E(row.type)}</p>`+`<div class="stock-stepper"><button type="button" data-stock-step="-1" aria-label="Bestand um eins verringern">−</button><input name="quantity" type="number" step="1" min="-100000" max="100000" value="${E(row.quantity)}" aria-label="Bestand in Stück"><button type="button" data-stock-step="1" aria-label="Bestand um eins erhöhen">+</button></div>`,f=>{const raw=f.get('quantity'),quantity=Number(raw);if(raw===''||!Number.isInteger(quantity)||quantity< -100000||quantity>100000)throw Error('Bitte eine ganze Zahl zwischen -100000 und 100000 eingeben.');return this.change('battery_inventory',{stocks:{[id]:quantity}});});return;
    }
    if(action==='batterylog'){
      const device=data.devices[id];if(!device)throw Error('Gerät wurde nicht gefunden.');
      const operation_id=operationId();const inventory=this.batteryInventory();
      const type=String(device.battery_type||'').replace(/^\d+\s*[×x]\s*/,'').replace(/^CR123A.*$/i,'CR123A');
      const quantity=device.battery_quantity||Number(String(device.battery_type||'').match(/^(\d+)\s*[×x]/)?.[1]||1);
      this.modal('Batteriewechsel erfassen',this.completionDateFields()+this.field('battery_type','Verwendeter Batterietyp',type,'text',[['','Batterietyp auswählen'],...inventory.map(row=>[row.type,`${row.type} (Bestand: ${row.quantity})`])])+this.field('battery_quantity','Verwendete Anzahl',quantity,'number')+this.field('note','Beschreibung',this.tr('Batterien gewechselt'),'textarea')+this.field('cost','Kosten in '+this.currency()+' (optional)','','number')+'<p class="small">Die verwendete Anzahl wird beim Speichern vom Bestand abgezogen. Negative Bestände zeigen fehlende Mengen an.</p>',
        f=>{const quantity=Number(f.get('battery_quantity'));if(!f.get('battery_type'))throw Error('Bitte den Batterietyp auswählen.');if(!Number.isInteger(quantity)||quantity<1||quantity>1000)throw Error('Bitte eine ganze Anzahl zwischen 1 und 1000 angeben.');return this.change('battery_replacement',{operation_id,value:{device_id:id,event_date:f.get('event_date'),battery_type:f.get('battery_type'),battery_quantity:quantity,note:f.get('note'),cost:f.get('cost')===''?null:Number(f.get('cost'))}});});return;
    }
    if(action==='deletelog'){
      const l=data.logs[id];if(!l)throw Error('Historieneintrag wurde nicht gefunden.');
      this.modal('Historieneintrag entfernen',`<p>Den Eintrag «${E(l.note||l.kind)}» vom ${E(dateText(l.event_date||l.event_period||'unbekannten Datum'))} entfernen?</p>${l.battery_stock_movement?'<p>Die gebuchte Batteriemenge wird dem Bestand wieder gutgeschrieben.</p>':''}${l.material_stock_movement?'<p>Die gebuchte Verbrauchsmenge wird dem Bestand wieder gutgeschrieben.</p>':''}${l.rule_id?'<p>Die verknüpfte Aufgabe und ihre Fälligkeit werden anhand der verbleibenden Historie aktualisiert.</p>':''}`,
        ()=>this.change('delete_log',{id,confirmed:true}),'Eintrag entfernen');return;
    }
    if(action==='editlog'){
      const l=data.logs[id];if(!l)throw Error('Historieneintrag wurde nicht gefunden.');
      const linked=!!l.rule_id;
      this.modal('Historieneintrag bearbeiten',
        '<div class="fields history-date-fields">'+this.field('event_date','Ereignisdatum (optional)',l.event_date,'date')+
        this.field('event_period','Zeitraum, falls genaues Datum unbekannt',l.event_period,/^\d{4}-\d{2}$/.test(l.event_period||'')?'month':'text')+'</div>'+
        this.field('kind','Ereignis',l.kind||'maintenance','text',this.eventTypeOptions(l.kind))+
        this.field('note','Beschreibung',l.note,'textarea').replace('<textarea name="note"','<textarea class="tall-textarea" name="note"')+
        this.field('cost','Kosten in '+this.currency()+' (optional)',l.cost??'','number')+
        (l.edited_at?`<p class="small sub edit-meta">Zuletzt bearbeitet: ${E(dateTimeText(l.edited_at,this.localeTag()))}</p>`:'')+
        (linked?'<p class="small">Diese Wartung ist mit einer Aufgabe verknüpft. Eine Datumskorrektur aktualisiert deren Fälligkeit; der Saison- oder Rotationszyklus bleibt erhalten.</p>':''),
        f=>this.change('edit_log',{id,value:{event_date:f.get('event_date')||null,event_period:f.get('event_period')||null,kind:f.get('kind'),note:f.get('note'),cost:f.get('cost')===''?null:Number(f.get('cost'))}}));
      return;
    }
    if(action==='log'){this.modal('Aufgabe nachtragen',this.field('event_date','Ereignisdatum',data.today,'date')+this.field('kind','Ereignis',this.eventTypeOptions()[0]?.[0]||'maintenance','text',this.eventTypeOptions())+this.field('note','Beschreibung','','textarea')+this.field('cost','Kosten in '+this.currency()+' (optional)','','number'),f=>this.change('add_log',{value:{device_id:id,event_date:f.get('event_date'),kind:f.get('kind'),note:f.get('note'),cost:f.get('cost')===''?null:Number(f.get('cost'))}}));return;}
    if(action==='delete'){
      const device=data.devices[id];if(!device)throw Error('Gerät wurde nicht gefunden.');
      const apply=async archive=>{await this.change(archive?'archive_device':'delete_device',archive?{id,date:data.today}:{id,confirmed:true});this.selected=null;this.deviceMode=archive?'archive':'trash';this.body();};
      if(this.archived(device)){this.modal('Gerät entfernen','<p><strong>'+E(device.name)+'</strong></p><p>Das archivierte Gerät in den Papierkorb legen? Beim Leeren des Papierkorbs werden Geräteakte, Aufgaben und Historie endgültig gelöscht.</p>',()=>apply(false),'Entfernen');return;}
      this.modal('In den Papierkorb legen oder archivieren?','<p><strong>'+E(device.name)+'</strong></p><p>Im Archiv bleibt die Geräteakte mit Historie für dauerhaft ausser Betrieb genommene Geräte erhalten. Im Papierkorb wird sie beim Leeren endgültig gelöscht.</p><p class="small sub">Das Gerät erscheint in beiden Fällen nicht mehr in der aktiven Aufgabenliste.</p>',()=>apply(false),'In den Papierkorb legen');
      const dialog=this.shadowRoot.querySelector('dialog'),archive=document.createElement('button');archive.type='button';archive.textContent=this.tr('Archivieren');archive.onclick=async()=>{if(this.pending)return;archive.disabled=true;try{await apply(true);}catch(error){dialog.querySelector('.errors').textContent=this.tr(errorMessage(error));}finally{archive.disabled=false;}};dialog.querySelector('.footer').insertBefore(archive,dialog.querySelector('[type=submit]'));return;
    }
    if(action==='addeventtype'||action==='editeventtype'){this.modal(action==='addeventtype'?'Ereignisart hinzufügen':'Ereignisart umbenennen',this.field('name','Bezeichnung',id?this.eventTypeLabel(id):''),form=>this.change('save_event_type',{...(id?{id}:{}),name:form.get('name')}));return;}
    if(action==='deleteeventtype'){const count=Object.values(data.logs).filter(log=>log.kind===id&&!log.deleted_at).length;this.modal('Ereignisart entfernen','<p>«'+E(this.eventTypeLabel(id))+'» aus der Auswahl entfernen?</p><p>'+count+' bestehende Einträge behalten diese Ereignisart.</p>',()=>this.change('delete_event_type',{id,confirmed:true}),'Entfernen');return;}
    if(action==='deletecategory'){
      const devices=Object.values(data.devices).filter(d=>!d.deleted_at&&this.category(d)===id);
      this.modal('Kategorie entfernen',`<p>Die Kategorie «${E(id)}» entfernen?</p><p>${devices.length?`${devices.length} ${devices.length===1?'Gerät ist':'Geräte sind'} zugeordnet. Diese Geräte bleiben erhalten und stehen danach unter „Ohne Kategorie“.`:'Dieser Kategorie sind keine Geräte zugeordnet.'}</p><label class="check"><input name="confirm" type="checkbox" required>Kategorie entfernen bestätigen</label>`,f=>{if(!f.has('confirm'))throw Error('Bitte das Entfernen bestätigen.');return this.change('delete_category',{name:id,device_ids:devices.map(d=>d.id),confirmed:true});},'Kategorie entfernen');return;
    }
    if(action==='renamecategory'){
      this.modal('Kategorie umbenennen',this.field('name','Name',id),f=>{const name=String(f.get('name')||'').trim();if(!name)throw Error('Bitte einen Namen eingeben.');return this.change('save_categories',{categories:this.categories().map(value=>value===id?name:value),rename:{from:id,to:name}});});return;
    }
    if(action==='addcategory'){
      this.modal('Kategorie hinzufügen',this.field('name','Name'),f=>{const name=String(f.get('name')||'').trim();if(!name)throw Error('Bitte einen Namen eingeben.');return this.change('save_categories',{categories:[...this.categories(),name]});});return;
    }
    if(action==='emptytrash'){
      const count=(data.trash||[]).length;if(!count)return;
      this.modal('Papierkorb endgültig leeren',`<p>${E(count)} gelöschte Geräte samt ihren Aufgaben und ihrer Historie endgültig aus dem Wartungsverzeichnis entfernen?</p><p>Danach können diese Geräte hier nicht mehr wiederhergestellt werden.</p><label class="check"><input type="checkbox" name="confirm" required>Endgültiges Entfernen bestätigen</label>`,f=>{if(f.get('confirm')!=='on')throw Error('Bitte das endgültige Entfernen bestätigen.');return this.change('purge_trash',{confirmed:true});},'Endgültig entfernen');return;
    }
    if(action==='purgetrashdevice'){
      const device=(data.trash||[]).find(device=>device.id===id);if(!device)throw Error('Gerät ist nicht im Papierkorb.');
      this.modal('Gerät endgültig entfernen','<p>«'+E(device.name)+'» samt Aufgaben und Historie endgültig entfernen?</p><p>Danach ist keine Wiederherstellung im Wartungs-Manager möglich. Andere Geräte im Papierkorb bleiben erhalten.</p><label class="check"><input type="checkbox" name="confirm" required>Endgültiges Entfernen bestätigen</label>',form=>{if(!form.has('confirm'))throw Error('Bitte das endgültige Entfernen bestätigen.');return this.change('purge_trash_device',{id,confirmed:true});},'Endgültig entfernen');return;
    }
    if(action==='undelete'){await this.change('restore_device',{id});return;}
    if(action==='requestpurchase'){
      const battery=id.startsWith('battery:'),key=id.slice(id.indexOf(':')+1),material=battery?null:data.settings?.consumables?.[key];
      if(!battery&&!material)throw Error('Verbrauchsmaterial wurde nicht gefunden.');
      if(battery&&data.settings?.battery_no_restock?.includes(key))throw Error('Für diesen Batterietyp ist Nachkaufen deaktiviert.');
      const name=battery?'Batterien '+key:material.name,unit=battery?'Stück':material.unit;
      const existing=Object.values(data.shopping).find(x=>!x.done&&(battery?x.battery_type===key:x.consumable_id===key));
      this.modal('Nachkaufauftrag erfassen',`<p>${E(name)}</p><p class="small sub">Erscheint unter Aufgaben → Nachkaufen.</p>`+this.field('quantity','Gewünschte Menge in '+unit,existing?.requested_quantity??1,'number'),f=>{
        const quantity=Number(f.get('quantity'));if(!Number.isFinite(quantity)||quantity<=0||quantity>100000||(battery&&!Number.isInteger(quantity)))throw Error('Bitte eine gültige positive Menge eingeben.');
        return this.change('save_shopping',{value:{...(existing||{}),id:existing?.id||(battery?'battery-stock:':'consumable:')+key,name:name+' nachkaufen',done:false,requested_quantity:quantity,requested_unit:unit,...(battery?{battery_type:key,battery_inventory_auto:true}:{consumable_id:key})}});
      },'Nachkaufauftrag speichern');return;
    }
    if(action==='deleteshopping'){
      const item=data.shopping[id];if(!item)return;
      this.modal('Nachkaufauftrag entfernen','<p>«'+E(item.name)+'» entfernen?</p><p class="small sub">Der Bestand bleibt unverändert. Bei erneutem Bedarf kann wieder ein automatischer Nachkaufauftrag entstehen.</p>',()=>this.change('save_shopping',{value:{id,done:true,cancelled_at:new Date().toISOString(),cancelled_reason:'Nachkaufauftrag gelöscht'}}),'Entfernen');return;
    }
    if(action==='editshopping'){
      const item=data.shopping[id];if(!item||item.done)throw Error('Nachkaufauftrag wurde nicht gefunden oder ist bereits erledigt.');
      const linked=!!(item.battery_type||item.consumable_id),unit=item.battery_type?'Stück':data.settings?.consumables?.[item.consumable_id]?.unit||item.requested_unit||'Stück';
      this.modal('Nachkaufauftrag bearbeiten',(linked?'<p>'+E(item.name)+' · '+E(unit)+'</p>':this.field('name','Bezeichnung',item.name))+this.field('quantity','Gewünschte Menge'+(linked?' in '+unit:' (optional)'),item.requested_quantity??(linked?1:''),'number')+(linked?'':this.field('unit','Einheit',unit))+this.field('notes','Notizen',this.shoppingNotes(item),'textarea')+(linked?'<p class="small sub">Diese Notizen gelten auch für das verknüpfte Verbrauchsmaterial.</p>':''),form=>{const name=linked?item.name:String(form.get('name')||'').trim(),raw=String(form.get('quantity')||'').trim(),quantity=raw===''?null:Number(raw);if(!name)throw Error('Bitte eine Bezeichnung angeben.');if(linked&&quantity===null||quantity!==null&&(!Number.isFinite(quantity)||quantity<=0||quantity>100000||item.battery_type&&!Number.isInteger(quantity)))throw Error('Bitte eine gültige positive Nachkaufmenge eingeben.');return this.change('save_shopping',{value:{id,name,notes:String(form.get('notes')??''),requested_quantity:quantity,requested_unit:linked?unit:String(form.get('unit')||'Stück').trim()||'Stück'}});});return;
    }
    if(action==='shopping'){this.modal('Nachkauf hinzufügen',this.field('name','Bezeichnung'),f=>this.change('save_shopping',{value:{name:f.get('name'),done:false}}));return;}
    if(action==='bought'){
      const item=data.shopping[id];if(!item)return;
      if(item.battery_type||item.consumable_id){const operation_id=operationId();this.modal('Einkauf erfassen',`<p>${E(item.battery_type||item.name)} · Nachgekaufte Menge (${E(item.battery_type?'Stück':data.settings.consumables[item.consumable_id]?.unit||'Stück')})</p><div class="stock-stepper"><button type="button" data-stock-step="-1" aria-label="Menge verringern">−</button><input name="quantity" type="number" min="${item.battery_type?1:0.001}" max="100000" step="${item.battery_type?1:'any'}" value="${E(item.requested_quantity||1)}" required aria-label="Nachgekaufte Menge"><button type="button" data-stock-step="1" aria-label="Menge erhöhen">+</button></div>`,f=>{const quantity=Number(f.get('quantity'));if(!Number.isFinite(quantity)||quantity<=0||quantity>100000||(item.battery_type&&!Number.isInteger(quantity)))throw Error('Bitte eine gültige positive Nachkaufmenge eingeben.');return this.change(item.battery_type?'battery_purchase':'consumable_purchase',{id,quantity,operation_id});},'Einkauf buchen');}
      else await this.change('save_shopping',{value:{id,done:true}});return;
    }
    if(action==='digest'){const r=await this.api('test_digest');this.notice(`Testmeldung in Home Assistant angezeigt (${r.tasks} Aufgaben).`);return;}
    if(action==='resetalldata'){
      this.modal('Daten zurücksetzen','<p class="error" role="alert"><strong>Alle Geräte-, Aufgaben- und Verbrauchsmaterialdaten werden endgültig gelöscht. Kategorien, Ereignisarten und allgemeine Einstellungen bleiben erhalten.</strong></p><p>Gelöscht werden alle Geräte inklusive Lager, Archiv und Papierkorb, Aufgaben, Historie, Nachkaufaufträge, Batterietypen und weiteres Verbrauchsmaterial mit Beständen, Nachkaufgrenzen und Notizen. Auch Geräteverknüpfungen, Materialzuordnungen, Importzuordnungen, Buchungsdaten und die interne Rückfallkopie werden entfernt.</p><p>Erhalten bleiben Kategorien und Ereignisarten mit Bezeichnungen und Reihenfolge sowie übrige Einstellungen wie Wochenmeldung und Batterieschwellenwert. Die Integration mit Design und Symbol, alle Home-Assistant-Geräte, Helfer, Entitäten und Automationen, Originalnotizen in Evernote und bereits heruntergeladene Exportdateien bleiben unverändert.</p><p>Diese Aktion kann in der App nicht rückgängig gemacht werden. Exportiere vorher deine Daten, wenn du sie wiederherstellen möchtest.</p>'+this.field('confirmation','Zur Bestätigung DATEN ZURÜCKSETZEN eingeben')+'<label class="check"><input type="checkbox" name="confirm" required>Ich möchte die genannten Geräte-, Aufgaben- und Verbrauchsmaterialdaten endgültig löschen</label>',async form=>{if(!form.has('confirm')||form.get('confirmation')!=='DATEN ZURÜCKSETZEN')throw Error('Bitte die Warnung bestätigen und DATEN ZURÜCKSETZEN exakt eingeben.');await this.change('reset_all_data',{confirmed:true,confirmation:form.get('confirmation')});this.selected=null;this.query=this.taskQuery=this.inventoryQuery=this.logQuery=this.logYearFilter=this.area=this.deviceManufacturer=this.typeManufacturer=this.categoryFilter='';this.inventoryAssignment='all';this.deviceMode='active';this.deviceChangePeriod='all';this.draw();},'Daten endgültig zurücksetzen');return;
    }
    if(action==='previewthumbnail'){
      const device=data.devices[id],image=device&&this.devicePhoto(device);
      if(image){
        this.modal(device.name,`<div class="photo-preview">${image}</div>`,null,null);
        this.applyPhotoBackgrounds(this.shadowRoot.querySelector('dialog'));
      }
      return;
    }
    if(['previewtype','previewphoto','removephoto'].includes(action)){
      const type=action==='previewtype'?data.device_types?.[id]:null;
      const photoId=action==='previewtype'?type?.photo_id:id;
      const photo=data.photos?.[photoId];
      if(!photo)return;
      const devices=this.photoDevices(data).filter(device=>device.photo_id===photoId).length;
      const types=Object.values(data.device_types||{}).filter(t=>t.photo_id===photoId).length;
      const usage=`<p>${E(this.tr('Gerätemodelle'))} · ${types}<br>${E(this.tr('Zugeordnete Geräte (inkl. Papierkorb)'))} · ${devices}</p>`;
      const remove=types||devices?'Bild überall entfernen':'Bild entfernen';
      if(action!=='removephoto'){
        this.modal(type?.name||photo.name,`<div class="photo-preview">${this.devicePhoto({photo_id:photoId})}</div>${usage}`,null,null,
          this.button('removephoto',remove,photoId,'type="button" class="photo-remove"'));
        const dialog=this.shadowRoot.querySelector('dialog');
        this.applyPhotoBackgrounds(dialog);
        this.loadDetailPhoto(dialog,photoId);
      }else{
        const warning=this.tr('Dieses Bild endgültig aus der Bibliothek, allen Gerätemodellen und Geräteakten entfernen? Geräte und Historie bleiben erhalten.');
        this.modal(remove,`<strong>${E(photo.name)}</strong>${usage}<p>${E(warning)}</p>`,async()=>{
          const state=this.captureBodyState();
          if(await this.change('delete_photo',{id:photoId,confirmed:true,revision:data.revision}))this.restoreBodyState(state);
        },remove);
      }
      return;
    }
    if(action==='importphotos'){
      this.modal('Bilder importieren',`<p>${E(this.tr('Nur die enthaltenen Bildzuordnungen werden ersetzt. Alle weiteren Gerätedaten bleiben erhalten.'))}</p>
        <label>${E(this.tr('Bildbibliothek'))} (JSON)<input type="file" name="library" accept=".json" required></label>`,async f=>{
        const file=f.get('library');
        if(!file?.size||file.size>200000000)throw Error(this.tr('Ungültige Bildbibliothek.'));
        const value=JSON.parse(await file.text());
        if(value?.format==='ha_wartung.photos.hd.1'&&Array.isArray(value.photos))return this.upgradePhotos(value.photos);
        if(file.size>950000||value?.format!=='ha_wartung.photos.1'||!Array.isArray(value.photos))throw Error(this.tr('Ungültige Bildbibliothek.'));
        await this.change('import_photos',{value});
      },'Bilder importieren');
      return;
    }
    if(action==='export'){const exportData=await this.exportWithPhotos();const u=URL.createObjectURL(new Blob([JSON.stringify(exportData,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=u;a.download=`Wartungs-Manager-${data.today}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000);return;}
    if(action==='restore'){
      this.modal('Daten importieren','<p>Wähle eine zuvor exportierte JSON-Datei. Anschliessend kannst du den Inhalt prüfen.</p><label>Exportdatei<input type="file" name="file" accept="application/json,.json" required></label>',async form=>{
        const value=await this.readDirectoryFile(form.get('file')),devices=Object.values(value.devices),materials=value.settings.consumables||{},batteries=value.settings.battery_inventory||{};
        const summary='<p><strong>'+devices.length+' Geräte</strong>, davon '+devices.filter(d=>d.deleted_at).length+' im Papierkorb und '+devices.filter(d=>!d.deleted_at&&(d.archived||d.archived_at)).length+' im Archiv.</p><p>'+Object.keys(value.rules).length+' Aufgaben · '+Object.keys(value.logs).length+' Historieneinträge · '+Object.keys(batteries).length+' Batterietypen · '+Object.keys(materials).length+' weitere Verbrauchsmaterialien.</p>';
        this.close();this.modal('Datenimport bestätigen',summary+'<p class="error" role="alert"><strong>Achtung: Alle bestehenden Wartungsdaten werden gelöscht und durch die Daten aus der Datei ersetzt.</strong></p><p>Dies betrifft Geräte inklusive Archiv und Papierkorb, Aufgaben, Historie, Verbrauchsmaterial und Einstellungen. Home-Assistant-Geräte und deren Konfiguration werden nicht verändert.</p><label class="check"><input type="checkbox" name="confirm" required>Ich bestätige, dass alle bestehenden Wartungsdaten gelöscht und durch die Daten aus der Datei ersetzt werden</label>',async confirmation=>{if(!confirmation.has('confirm'))throw Error('Bitte das Ersetzen der Daten bestätigen.');await this.restoreWithPhotos(value);this.selected=null;},'Daten importieren');
      },'Datei prüfen');return;
    }
  }
}
// Mount only the panel's completion form. No panel navigation, polling or settings writes.
class WartungCompletion extends WartungPanel {
  connectedCallback() {}
  async openTask(hass, task, data) {
    this._hass = hass;
    this.data = data;
    this.task = task;
    this.shadowRoot.innerHTML = `${this.panelStyles()}<style>:host{display:contents}</style><dialog></dialog>`;
    const dialog = this.shadowRoot.querySelector('dialog');
    dialog.setAttribute('aria-label', this.tr('Erledigung erfassen'));
    dialog.addEventListener('close', () => this.dispatchEvent(new Event('finished')), {once:true});
    await this.act('completion', task.task_id);
    dialog.querySelector('[data-action=cancel]').onclick = () => this.close();
    dialog.addEventListener('cancel', event => { if (this.pending) event.preventDefault(); }, true);
  }
  async change(action, payload) {
    if (this.pending || !this.isConnected || !this.dialogOpen || action !== 'complete') return;
    this.pending = true;
    const cancel = this.shadowRoot.querySelector('[data-action=cancel]');
    cancel.disabled = true;
    try {
      const occurrence_id = this.task.occurrence_id;
      await this.api(action, {...payload, revision:this.data.revision,
        occurrence_id, operation_id:'board:' + occurrence_id});
      this.close();
    } finally {
      this.pending = false;
      cancel.disabled = false;
    }
  }
}
if(!customElements.get('ha-wartung-completion'))customElements.define('ha-wartung-completion',WartungCompletion);
if(!customElements.get('ha-wartung-panel'))customElements.define('ha-wartung-panel',WartungPanel);
