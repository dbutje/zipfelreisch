export interface TextFieldDef {
  key: TextKey;
  label: string;
  multiline?: boolean;
  hint?: string;
}

export interface TextCategoryDef {
  id: string;
  title: string;
  description: string;
  fields: TextFieldDef[];
}

export const DEFAULT_TEXTS_NL = {
  // Algemeen & Navigatie
  'app.loading': '// TERMINAL INITIALISEREN...',
  'app.footerRight': '🐸 {{AgencyName}} // DIGITALE ESCAPE ROOM TERMINAL',
  'nav.briefing': 'Briefing',
  'nav.puzzles': 'Puzzels',
  'nav.dossiers': 'Dossiers',
  'nav.archive': 'Eregalerij',
  'nav.admin': 'Beheer CMS',
  'nav.adminBadge': 'ADMIN',
  'nav.previewMode': 'Voorbeeldmodus',
  'nav.previewBanner':
    'BEZOEKERSVOORBEELD ACTIEF — Je bekijkt de terminal nu zoals een gewone deelnemer.',
  'nav.previewReset': 'Reset Voortgang',
  'nav.previewExit': 'Voorbeeld Sluiten & Terug naar Beheer',
  'nav.changePasswordTitle': 'Mijn Wachtwoord Wijzigen',
  'nav.logoutTitle': 'Uitloggen uit Terminal',
  'nav.mobilePassword': 'Wachtwoord',
  'nav.mobileLogout': 'Uitloggen',
  'role.admin': 'Beheerder',
  'role.operative': 'Agent',
  'role.guest': 'Gast',

  // Wachtwoord Wijzigen Venster
  'passModal.tag': '// ACCOUNTBEVEILIGING',
  'passModal.title': 'Persoonlijk Wachtwoord Wijzigen',
  'passModal.currentLabel': 'Huidig Wachtwoord',
  'passModal.newLabel': 'Nieuw Wachtwoord (min. 4 tekens)',
  'passModal.cancel': 'Annuleren',
  'passModal.submit': 'Wachtwoord Opslaan',
  'passModal.saving': 'Opslaan...',

  // Inlogpagina
  'login.gateSuffix': 'BEVEILIGINGSPOORT',
  'login.directiveHeader': '// GEHEIME OPDRACHT',
  'login.overseerBadge': 'OPPERLEIDER // {{AgencyName}}',
  'login.overseerSubtitle':
    'Wayfarer Zonnebril • Cubaanse Sigaar • Gouden Voetbalketting • Duitse Bierpul',
  'login.identityTag': 'IDENTITEITSVERIFICATIE',
  'login.cardTitle': '{{AgencyName}} Inloggen',
  'login.adminIssuedNotice':
    '🔒 Accounts worden uitsluitend aangemaakt door de beheerder. Log in met je toegewezen naam en wachtwoord. Na het inloggen kun je je wachtwoord op elk moment wijzigen.',
  'login.usernameLabel': 'Naam / Codenaam',
  'login.usernamePlaceholder': 'Vul je toegewezen naam in...',
  'login.passwordLabel': 'Persoonlijk Wachtwoord',
  'login.passwordPlaceholder': 'Vul je wachtwoord in...',
  'login.submit': 'TOEGANG TOT TERMINAL',
  'login.authenticating': 'VERIFIËREN...',
  'login.demoHeader': 'SNEL INLOGGEN VOOR TESTEN',
  'login.demoHideable': '(Uit te zetten in Beheer)',
  'login.demoDesc':
    'Test het wisselen tussen twee vrienden om Persoonlijke Puzzels en Gezamenlijke Consensus-kluizen te ervaren:',
  'login.demoFriend1': '🐸 Vriend 1:',
  'login.demoFriend2': '🍺 Vriend 2:',
  'login.demoAdmin': '👑 Inloggen als Beheerder (Admin CMS)',

  // Startpagina / Briefing
  'home.operativeLabel': 'AGENT:',
  'home.directivePrefix': '// MISSIE-INSTRUCTIE VAN {{AgencyName}}',
  'home.enterPuzzles': 'Open Puzzelterminal',
  'home.inspectDossiers': 'Bekijk Dossiers',
  'home.patronLabel': 'OPPERBEVELHEBBER',
  'home.patronValue': '{{AgencyName}}',
  'home.telemetryHeading': 'Missiestatus & Onderzoeksoverzicht',
  'home.telemetrySync': 'LIVE GESYNCHRONISEERD',
  'home.cardStatusTag': '// HUIDIGE OPERATIESTATUS',
  'home.cardStatusSub': 'Toegangsniveau: Actieve Agent',
  'home.cardDossiersTag': '// ONTGRENDELDE DOSSIERS',
  'home.cardDossiersUnit': 'Dossiers',
  'home.cardDossiersGlobalSub': 'Gedeelde Groepskluizen Open',
  'home.cardPuzzlesTag': '// ONTSLEUTELINGSPROTOCOLLEN',
  'home.cardPuzzlesUnit': 'Opgelost',
  'home.cardPuzzlesRemaining': 'Actieve Uitdagingen Resterend',
  'home.cardProgressTag': '// ALGEHELE VOORTGANG',
  'home.cardProgressSub': 'Wordt automatisch bijgewerkt bij ontgrendelen',
  'home.dossiersHeading': 'Geheime Dossiers',
  'home.viewAllDossiers': 'Alle Dossiers',
  'home.badgeUnlocked': 'ONTGRENDELD',
  'home.badgeLocked': 'VERGRENDELD',
  'home.badgeConsensus': 'CONSENSUS-SLOT',
  'home.badgeGlobal': 'GROEPSKLUIS',
  'home.badgeIndividual': 'INDIVIDUEEL',
  'home.badgePersonalized': 'PERSOONLIJK',
  'home.firstUnlockedBy': 'Als eerste geopend door',
  'home.readDossier': 'Lees Dossier',
  'home.enterPassword': 'Wachtwoord Invullen',
  'home.solvePrefix': 'Los op:',
  'home.puzzlesHeading': 'Actieve Puzzels',
  'home.allProtocols': 'Alle Puzzels',
  'home.forUser': 'VOOR',
  'home.firstShort': 'Eerste:',
  'home.badgeSolved': 'OPGELOST',
  'home.badgeDecrypt': 'ONTSLEUTEL',
  'home.feedHeading': 'LIVE DOORBRAAK-OVERZICHT',
  'home.hallOfFameLink': 'Eregalerij →',

  // Aftelklok
  'countdown.days': 'DAGEN',
  'countdown.hours': 'UREN',
  'countdown.minutes': 'MINUTEN',
  'countdown.seconds': 'SECONDEN',

  // Puzzelpagina
  'puzzles.badge': '{{AgencyName}} ONTSLEUTELINGSTERMINAL',
  'puzzles.title': 'Missies, Raadsels & Persoonlijke Uitdagingen',
  'puzzles.subtitle':
    'Los groepspuzzels en je eigen Persoonlijke Puzzel op om je persoonlijke sleutel te bemachtigen.',
  'puzzles.crackedLabel': 'PUZZELS GEKRAAKT',
  'puzzles.filterAll': 'Alles',
  'puzzles.filterPersonal': 'Persoonlijk',
  'puzzles.filterUnsolved': 'Onopgelost',
  'puzzles.filterSolved': 'Opgelost',
  'puzzles.loading': '// VERSLEUTELDE PUZZELS LADEN...',
  'puzzles.empty': 'Geen puzzels gevonden voor dit filter.',
  'puzzles.badgeGated': 'GEBLOKKEERD',
  'puzzles.badgeEncrypted': 'VERSLEUTELD',
  'puzzles.protocolLabel': 'PROTOCOL',
  'puzzles.lockedUntil': '🔒 Vergrendeld totdat [{{title}}] is ontgrendeld.',
  'puzzles.mediaImage': 'Afbeelding',
  'puzzles.mediaAudio': 'Audio',
  'puzzles.mediaVideo': 'Video',
  'puzzles.mediaFiles': 'Bestanden',
  'puzzles.mediaHints': 'Hints',
  'puzzles.unlocksLabel': 'Ontgrendelt:',
  'puzzles.personalLabel': 'Jouw Persoonlijke Puzzel',
  'puzzles.firstBloodUnclaimed': 'Nog niemand heeft deze gekraakt',
  'puzzles.openButton': 'Openen →',
  'puzzles.reviewButton': 'Bekijken →',

  // Puzzel Oplosvenster (Modal)
  'solver.firstSolvedBy': 'Als eerste opgelost door:',
  'solver.firstBloodUnclaimed': 'NOG NIET GEKRAAKT — Wees de eerste die deze puzzel oplost!',
  'solver.unlocksGlobal': 'Gedeeld voor hele groep',
  'solver.unlocksIndividual': 'Individueel',
  'solver.transmissionHeader': '// VERSLEUTELD BERICHT & INSTRUCTIES',
  'solver.attemptsLogged': 'POGINGEN:',
  'solver.visualEvidence': '// VISUEEL BEWIJSMATERIAAL',
  'solver.audioTitle': 'Onderschepte Audio-opname',
  'solver.videoTitle': 'Video-briefing',
  'solver.attachmentsHeader': '// GEHEIME BIJLAGEN',
  'solver.hintsTitle': 'TACTISCHE HINTS ({{count}} BESCHIKBAAR)',
  'solver.revealHint': 'Toon Hint #{{num}}',
  'solver.hintLabel': 'HINT #{{num}}:',
  'solver.answerLabelSolved': '// PUZZEL AL OPGELOST (JE KUNT HIERONDER OPNIEUW TESTEN)',
  'solver.answerLabel': '// VUL ONTSLEUTELINGSCODE / ANTWOORD IN',
  'solver.answerPlaceholder': 'Typ je antwoord (hoofdletterongevoelig)...',
  'solver.verifyButton': 'CONTROLEER ANTWOORD',
  'solver.verifying': 'CONTROLEREN...',
  'solver.rewardHeader': 'ONTSLEUTELD // BELONING & INFORMATIE',
  'solver.explanationHeader': '// UITLEG VAN DE CODE:',
  'solver.nextClueHeader': '// VOLGENDE AANWIJZING / OPDRACHT:',
  'solver.unlockedGlobalTag': '🌍 GROEPSDOSSIER ONTGRENDELD',
  'solver.unlockedIndividualTag': '🔓 INDIVIDUEEL DOSSIER ONTGRENDELD',
  'solver.missionStatusUpdated': '📡 MISSIESTATUS BIJGEWERKT:',
  'solver.openUnlockedDossier': 'Open Ontgrendeld Dossier',
  'solver.revealedDossierTag': '👁️ NIEUW DOSSIER ZICHTBAAR GEWORDEN',
  'solver.viewDossier': 'Bekijk Dossier',
  'solver.revealedPuzzleTag': '🧩 NIEUWE PUZZEL ONTDEKT',
  'solver.openDiscoveredPuzzle': 'Open Ontdekte Puzzel',

  // Dossierpagina
  'sections.badge': 'GEHEIME {{AgencyName}} ARCHIEVEN',
  'sections.title': 'Dossiers & Beveiligde Secties',
  'sections.subtitle':
    'Ondersteunt Individuele Dossiers, Gedeelde Groepskluizen, Persoonlijke Dossiers en Consensus-kluizen (waarbij elke vriend zijn eigen sleutel moet invoeren).',
  'sections.loading': '// TOEGANGSNIVEAU CONTROLEREN...',
  'sections.directoryHeader': '// DOSSIEROVERZICHT',
  'sections.unlockedWord': 'ONTGRENDELD',
  'sections.filePrefix': 'DOSSIER',
  'sections.selectPrompt': 'Selecteer een dossier uit het overzicht.',
  'sections.restrictedTag': 'TOEGANG BEPERKT // GEHEIM DOSSIER',
  'sections.assignedTo': 'TOEGEWEZEN AAN',
  'sections.consensusTitle': 'GEZAMENLIJK CONSENSUS-SLOT',
  'sections.consensusDesc':
    'Dit dossier gaat PAS open nadat elke vereiste vriend zijn of haar persoonlijke wachtwoord (uit de Persoonlijke Puzzel) heeft ingevuld!',
  'sections.consensusChecklist': 'STATUS PERSOONLIJKE SLEUTELS',
  'sections.verifiedWord': 'GEVERIFIEERD',
  'sections.keyEntered': '✓ SLEUTEL INGEVULD',
  'sections.awaitingKey': '🔒 WACHT OP SLEUTEL',
  'sections.consensusSelfDone':
    '✅ Jouw persoonlijke wachtwoord is al goedgekeurd! Nog even wachten tot de overige vrienden hun sleutel invullen.',
  'sections.globalTitle': 'GEDEELDE GROEPSKLUIS',
  'sections.globalDesc':
    'Zodra de eerste vriend dit dossier ontgrendelt, wordt het automatisch geopend voor de hele groep en wordt vastgelegd wie de eerste was!',
  'sections.individualTitle': 'INDIVIDUEEL DOSSIER',
  'sections.individualDesc':
    'Elke vriend moet dit dossier op zijn eigen account ontgrendelen door de gekoppelde puzzel op te lossen of het directe wachtwoord in te vullen.',
  'sections.firstInfiltrated': '🏆 Als eerste geopend door',
  'sections.enterConsensusBtn': 'Vul Jouw Persoonlijke Sleutel In',
  'sections.enterPasswordBtn': 'Vul Dossierwachtwoord In',
  'sections.solveRequiredPuzzle': 'Los Vereiste Puzzel Op:',
  'sections.declassifiedTag': 'VRIJGEGEVEN // TOEGANG VERLEEND',
  'sections.consensusVaultBadge': 'CONSENSUS-KLUIS',
  'sections.globalVaultBadge': 'GROEPSKLUIS',
  'sections.individualBadge': 'INDIVIDUELE TOEGANG',
  'sections.personalForYouBadge': 'SPECIAAL VOOR JOU',
  'sections.unlockedByLabel': 'ONTGRENDELD DOOR:',
  'sections.photoEvidenceHeader': '// VRIJGEGEVEN FOTOBEWIIJS',
  'sections.cluesHeader': '// BELANGRIJKE AANWIJZINGEN & GEGEVENS',
  'sections.videoHeader': '// BIJGEVOEGDE VIDEO-BRIEFING',
  'sections.docsHeader': '// DOWNLOADBARE DOSSIERBESTANDEN',
  'sections.embeddedPuzzlesHeader': '// GEKOPPELDE PUZZELS IN DIT DOSSIER',
  'sections.solveArrow': 'LOS OP →',

  // Dossier Ontgrendelvenster (Modal)
  'unlockModal.tag': '// BEVEILIGINGSPOORT DOSSIER',
  'unlockModal.consensusBold': 'GEZAMENLIJK CONSENSUS-SLOT:',
  'unlockModal.consensusText':
    'Gaat PAS open nadat elke vereiste vriend zijn persoonlijke wachtwoord uit de Persoonlijke Puzzel heeft ingevuld!',
  'unlockModal.globalBold': 'GEDEELDE GROEPSKLUIS:',
  'unlockModal.globalText':
    'Als je dit dossier ontgrendelt, opent het voor alle vrienden en kom je als eerste oplosser in de Eregalerij!',
  'unlockModal.individualBold': 'INDIVIDUELE TOEGANG:',
  'unlockModal.individualText':
    'Elke vriend moet dit dossier op zijn eigen account ontgrendelen.',
  'unlockModal.keyStatusHeader': '// SLEUTELSTATUS AGENTEN',
  'unlockModal.keysEntered': 'SLEUTELS INGEVULD',
  'unlockModal.keyVerified': '✓ GOEDGEKEURD',
  'unlockModal.keyPending': '🔒 WACHTEND',
  'unlockModal.consensusInputLabel': 'VUL JOUW PERSOONLIJKE CONSENSUS-WACHTWOORD IN',
  'unlockModal.passwordInputLabel': 'VUL HET DOSSIERWACHTWOORD IN',
  'unlockModal.consensusPlaceholder': 'Vul het wachtwoord uit jouw Persoonlijke Puzzel in...',
  'unlockModal.passwordPlaceholder': 'Vul het geheime wachtwoord in...',
  'unlockModal.close': 'Sluiten',
  'unlockModal.verifying': 'CONTROLEREN...',
  'unlockModal.submitConsensus': 'DIEN PERSOONLIJKE SLEUTEL IN',
  'unlockModal.submitPassword': 'ONTGRENDEL DOSSIER',

  // Eregalerij / Archief Pagina
  'archive.badge': '{{AgencyName}} ARCHIEF & EREGALERIJ',
  'archive.title': '{{AgencyName}} Eregalerij',
  'archive.subtitle':
    'Elke groepsdoorbraak en elke als eerste gekraakte puzzel wordt voor altijd vastgelegd in het archief.',
  'archive.standingsHeading': 'Voortgang & Eerste Oplossers',
  'archive.registeredCount': 'Deelnemers Geregistreerd',
  'archive.lastActive': 'Laatst actief:',
  'archive.firstBloodLabel': 'Eerste Oplosser',
  'archive.puzzlesWord': 'Puzzels',
  'archive.dossiersWord': 'Dossiers',
  'archive.timelineHeading': 'Chronologisch Logboek',
  'archive.totemBadge': 'OFFICIEEL EMBLEEM // {{AgencyName}}',
  'archive.totemTitle': 'Anatomie van de Mascotte',
  'archive.totemIntro':
    'Elke deelnemer van {{AgencyName}} is verbonden door de vier heilige relikwieën op het officiële overzicht:',
  'archive.relic1Title': 'Zonnebril (Wayfarer):',
  'archive.relic1Desc': 'Pikzwarte tactische zonnebril voor geheime veldoperaties.',
  'archive.relic2Title': 'Sigaar (Dikke Cubaan):',
  'archive.relic2Desc': 'Gloeiende punt die de versleutelingsterminal verlicht.',
  'archive.relic3Title': 'Gouden Ketting & Voetbalhanger:',
  'archive.relic3Desc': 'Zware gouden schakelketting met voetbalmedaillon.',
  'archive.relic4Title': 'Duitse Bierpul:',
  'archive.relic4Desc': 'Grote glazen pul gevuld met goudgeel bier en een stevige schuimkraag.',

  // Interactieve Puzzelwidgets (Gedeelde labels)
  'widget.helperLockedTitle': 'Hulpmiddel Vergrendeld',
  'widget.helperUnlockBtn': 'Toon Ontsleutelhulp',
  'widget.helperHideBtn': 'Verberg Hulpmiddel',
  'widget.helperAttemptsLeft': 'Ontgrendelt na nog {{count}} foute poging(en)',
  'widget.helperTimeLeft': 'of over {{time}}',
  'widget.clearAnswer': 'Wissen',
  'widget.resetWidget': 'Opnieuw',
} as const;

export type TextKey = keyof typeof DEFAULT_TEXTS_NL;

export const TEXT_CATEGORIES: TextCategoryDef[] = [
  {
    id: 'general',
    title: 'Algemeen, Navigatie & Rollen',
    description: 'Menuknoppen, voettekst, laadscherm en gebruikersrollen.',
    fields: [
      { key: 'nav.briefing', label: 'Menu: Briefing' },
      { key: 'nav.puzzles', label: 'Menu: Puzzels' },
      { key: 'nav.dossiers', label: 'Menu: Dossiers' },
      { key: 'nav.archive', label: 'Menu: Eregalerij' },
      { key: 'nav.admin', label: 'Menu: Beheer CMS' },
      { key: 'nav.previewMode', label: 'Knop: Voorbeeldmodus' },
      { key: 'nav.previewBanner', label: 'Voorbeeldmodus Balktekst' },
      { key: 'app.loading', label: 'Laadscherm Tekst' },
      { key: 'app.footerRight', label: 'Voettekst Rechts ({{AgencyName}})' },
      { key: 'role.admin', label: 'Rolnaam: Admin' },
      { key: 'role.operative', label: 'Rolnaam: Deelnemer / Agent' },
      { key: 'role.guest', label: 'Rolnaam: Gast' },
    ],
  },
  {
    id: 'login',
    title: 'Inlogpagina',
    description: 'Alle koppen, labels en meldingen op het inlogscherm.',
    fields: [
      { key: 'login.gateSuffix', label: 'Label naast Inlichtingendienst (bovenaan)' },
      { key: 'login.directiveHeader', label: 'Kop boven Introbericht' },
      { key: 'login.overseerBadge', label: 'Badge op Hoofdafbeelding ({{AgencyName}})' },
      { key: 'login.overseerSubtitle', label: 'Ondertitel op Hoofdafbeelding' },
      { key: 'login.identityTag', label: 'Label boven Inlogtitel' },
      { key: 'login.cardTitle', label: 'Inlogkaart Titel ({{AgencyName}})' },
      { key: 'login.adminIssuedNotice', label: 'Uitleg over Accounts', multiline: true },
      { key: 'login.usernameLabel', label: 'Veldlabel Gebruikersnaam' },
      { key: 'login.usernamePlaceholder', label: 'Placeholder Gebruikersnaam' },
      { key: 'login.passwordLabel', label: 'Veldlabel Wachtwoord' },
      { key: 'login.passwordPlaceholder', label: 'Placeholder Wachtwoord' },
      { key: 'login.submit', label: 'Inlogknop Tekst' },
      { key: 'login.demoHeader', label: 'Test-inlog Koptekst' },
      { key: 'login.demoDesc', label: 'Test-inlog Beschrijving', multiline: true },
    ],
  },
  {
    id: 'home',
    title: 'Startpagina / Briefing',
    description: 'Knoppen, statistiekkaarten en sectiekoppen op de hoofdpagina.',
    fields: [
      { key: 'home.operativeLabel', label: 'Label voor Gebruikersnaam' },
      { key: 'home.directivePrefix', label: 'Kop boven Missie-instructie ({{AgencyName}})' },
      { key: 'home.enterPuzzles', label: 'Hoofdknop naar Puzzels' },
      { key: 'home.inspectDossiers', label: 'Knop naar Dossiers' },
      { key: 'home.patronLabel', label: 'Label rechtsonder op Hoofdafbeelding' },
      { key: 'home.patronValue', label: 'Naam rechtsonder op Hoofdafbeelding ({{AgencyName}})' },
      { key: 'home.telemetryHeading', label: 'Titel Missiestatus Sectie' },
      { key: 'home.telemetrySync', label: 'Rechterlabel Missiestatus' },
      { key: 'home.cardStatusTag', label: 'Kaart 1: Statustitel' },
      { key: 'home.cardStatusSub', label: 'Kaart 1: Ondertitel' },
      { key: 'home.cardDossiersTag', label: 'Kaart 2: Dossiertitel' },
      { key: 'home.cardPuzzlesTag', label: 'Kaart 3: Puzzeltitel' },
      { key: 'home.cardProgressTag', label: 'Kaart 4: Voortgangstitel' },
      { key: 'home.cardProgressSub', label: 'Kaart 4: Ondertitel' },
      { key: 'home.dossiersHeading', label: 'Kop Geheime Dossiers' },
      { key: 'home.puzzlesHeading', label: 'Kop Actieve Puzzels' },
      { key: 'home.feedHeading', label: 'Kop Live Overzicht' },
      { key: 'home.hallOfFameLink', label: 'Link naar Eregalerij' },
      { key: 'countdown.days', label: 'Aftelklok: Dagen' },
      { key: 'countdown.hours', label: 'Aftelklok: Uren' },
      { key: 'countdown.minutes', label: 'Aftelklok: Minuten' },
      { key: 'countdown.seconds', label: 'Aftelklok: Seconden' },
    ],
  },
  {
    id: 'puzzles',
    title: 'Puzzelpagina & Oplosvenster',
    description: 'Teksten voor het puzzeloverzicht, filters en het oplosvenster.',
    fields: [
      { key: 'puzzles.badge', label: 'Bovenschrift Puzzelpagina ({{AgencyName}})' },
      { key: 'puzzles.title', label: 'Hoofdtitel Puzzelpagina' },
      { key: 'puzzles.subtitle', label: 'Ondertitel Puzzelpagina', multiline: true },
      { key: 'puzzles.crackedLabel', label: 'Tellerlabel (Puzzels Gekraakt)' },
      { key: 'solver.firstBloodUnclaimed', label: 'Melding Nog Niet Gekraakt' },
      { key: 'solver.transmissionHeader', label: 'Kop boven Puzzelinstructies' },
      { key: 'solver.answerLabel', label: 'Label boven Antwoordveld' },
      { key: 'solver.answerPlaceholder', label: 'Placeholder Antwoordveld' },
      { key: 'solver.verifyButton', label: 'Knop Antwoord Controleren' },
      { key: 'solver.rewardHeader', label: 'Kop Beloning na Oplossen' },
      { key: 'solver.openUnlockedDossier', label: 'Knop Open Ontgrendeld Dossier' },
    ],
  },
  {
    id: 'sections',
    title: 'Dossiers & Ontgrendelvenster',
    description: 'Alle koppen en uitlegteksten op de Dossiers-pagina en wachtwoordpop-up.',
    fields: [
      { key: 'sections.badge', label: 'Bovenschrift Dossiers ({{AgencyName}})' },
      { key: 'sections.title', label: 'Hoofdtitel Dossiers' },
      { key: 'sections.subtitle', label: 'Ondertitel Dossiers', multiline: true },
      { key: 'sections.restrictedTag', label: 'Label Vergrendeld Dossier' },
      { key: 'sections.consensusTitle', label: 'Titel Consensus-uitleg' },
      { key: 'sections.consensusDesc', label: 'Tekst Consensus-uitleg', multiline: true },
      { key: 'sections.globalTitle', label: 'Titel Groepskluis-uitleg' },
      { key: 'sections.globalDesc', label: 'Tekst Groepskluis-uitleg', multiline: true },
      { key: 'sections.individualTitle', label: 'Titel Individueel Dossier' },
      { key: 'sections.individualDesc', label: 'Tekst Individueel Dossier', multiline: true },
      { key: 'sections.declassifiedTag', label: 'Label Ontgrendeld Dossier' },
      { key: 'sections.embeddedPuzzlesHeader', label: 'Kop Gekoppelde Puzzels' },
      { key: 'unlockModal.tag', label: 'Wachtwoordvenster Kopje' },
      { key: 'unlockModal.passwordInputLabel', label: 'Wachtwoordveld Label' },
      { key: 'unlockModal.submitPassword', label: 'Knop Ontgrendel Dossier' },
    ],
  },
  {
    id: 'archive',
    title: 'Eregalerij & Mascotte-profiel',
    description: 'Teksten voor het scorebord, het logboek en de mascottekaart.',
    fields: [
      { key: 'archive.badge', label: 'Bovenschrift Eregalerij ({{AgencyName}})' },
      { key: 'archive.title', label: 'Hoofdtitel Eregalerij ({{AgencyName}})' },
      { key: 'archive.subtitle', label: 'Ondertitel Eregalerij', multiline: true },
      { key: 'archive.standingsHeading', label: 'Titel Scorebord' },
      { key: 'archive.timelineHeading', label: 'Titel Chronologisch Logboek' },
      { key: 'archive.totemBadge', label: 'Mascotte Badge ({{AgencyName}})' },
      { key: 'archive.totemTitle', label: 'Mascotte Titel' },
      { key: 'archive.totemIntro', label: 'Mascotte Introductie ({{AgencyName}})', multiline: true },
      { key: 'archive.relic1Title', label: 'Relikwie 1 Titel' },
      { key: 'archive.relic1Desc', label: 'Relikwie 1 Beschrijving' },
      { key: 'archive.relic2Title', label: 'Relikwie 2 Titel' },
      { key: 'archive.relic2Desc', label: 'Relikwie 2 Beschrijving' },
      { key: 'archive.relic3Title', label: 'Relikwie 3 Titel' },
      { key: 'archive.relic3Desc', label: 'Relikwie 3 Beschrijving' },
      { key: 'archive.relic4Title', label: 'Relikwie 4 Titel' },
      { key: 'archive.relic4Desc', label: 'Relikwie 4 Beschrijving' },
    ],
  },
];

export const PUZZLE_TYPE_LABELS_NL: Record<string, string> = {
  Riddle: 'Raadsel',
  'Personalized Puzzle': 'Persoonlijke Puzzel',
  Anagram: 'Anagram',
  Cryptogram: 'Cryptogram',
  'Caesar Cipher': 'Caesar-cijfer',
  'Pigpen Cipher': 'Vrijmetselaarscode (Pigpen)',
  'Morse Code': 'Morsecode',
  Binary: 'Binair (0 & 1)',
  'Letter to Music Note Cipher': 'Letter-naar-Muzieknoot Code',
  'Number to Music Note Cipher': 'Cijfer-naar-Muzieknoot Code',
  Cryptex: 'Cryptex (5 Wielen)',
  Sudoku: 'Sudoku',
  'Numerical Puzzle': 'Cijferpuzzel / Kluis',
  'Hidden Message': 'Verborgen Boodschap (UV)',
  'Spot the Difference': 'Zoek de Verschillen',
  'Polybius Square': 'Polybius-vierkant',
  'Frequency Tuner': 'Frequentiestemmer',
  'Word Puzzle': 'Woordpuzzel',
  'Image-Based Puzzle': 'Afbeeldingspuzzel',
  'Text Question': 'Tekstvraag',
  'Password Challenge': 'Wachtwoord-uitdaging',
  'Custom Puzzle': 'Aangepaste Puzzel',
};

export function getPuzzleTypeLabel(type: string): string {
  return PUZZLE_TYPE_LABELS_NL[type] || type;
}

export interface TemplateVariableDef {
  key: string;
  token: string;
  category: 'Identiteit & Groep' | 'Voortgang & Statistieken' | 'Eregalerij' | 'Datum, Tijd & Aftelklok';
  description: string;
}

export const TEMPLATE_VARIABLES_META: TemplateVariableDef[] = [
  // Identiteit & Groep
  {
    key: 'agentName',
    token: '{{agentName}}',
    category: 'Identiteit & Groep',
    description: 'Codenaam / gebruikersnaam van de ingelogde agent.',
  },
  {
    key: 'agentRole',
    token: '{{agentRole}}',
    category: 'Identiteit & Groep',
    description: 'Rol van de ingelogde gebruiker (Beheerder, Agent of Gast).',
  },
  {
    key: 'AgencyName',
    token: '{{AgencyName}}',
    category: 'Identiteit & Groep',
    description: 'Naam van de inlichtingendienst (Intelligence Agency) die de agenten heeft ingeschakeld.',
  },
  {
    key: 'groupName',
    token: '{{groupName}}',
    category: 'Identiteit & Groep',
    description: 'Naam van de criminele organisatie die jullie proberen te pakken in de campagne.',
  },
  {
    key: 'siteTitle',
    token: '{{siteTitle}}',
    category: 'Identiteit & Groep',
    description: 'De ingestelde hoofdtitel van de website.',
  },
  {
    key: 'missionStatus',
    token: '{{missionStatus}}',
    category: 'Identiteit & Groep',
    description: 'Het huidige Missiestatus Indicator Label.',
  },

  // Voortgang & Statistieken
  {
    key: 'progressPercent',
    token: '{{progressPercent}}',
    category: 'Voortgang & Statistieken',
    description: 'Totale voortgang van de ingelogde agent in procenten (incl. %).',
  },
  {
    key: 'solvedPuzzles',
    token: '{{solvedPuzzles}}',
    category: 'Voortgang & Statistieken',
    description: 'Aantal puzzels dat deze agent al heeft opgelost.',
  },
  {
    key: 'totalPuzzles',
    token: '{{totalPuzzles}}',
    category: 'Voortgang & Statistieken',
    description: 'Totaal aantal zichtbare puzzels voor deze agent.',
  },
  {
    key: 'remainingPuzzles',
    token: '{{remainingPuzzles}}',
    category: 'Voortgang & Statistieken',
    description: 'Aantal puzzels dat deze agent nog moet oplossen.',
  },
  {
    key: 'unlockedDossiers',
    token: '{{unlockedDossiers}}',
    category: 'Voortgang & Statistieken',
    description: 'Aantal dossiers dat deze agent heeft ontgrendeld.',
  },
  {
    key: 'totalDossiers',
    token: '{{totalDossiers}}',
    category: 'Voortgang & Statistieken',
    description: 'Totaal aantal zichtbare dossiers voor deze agent.',
  },
  {
    key: 'remainingDossiers',
    token: '{{remainingDossiers}}',
    category: 'Voortgang & Statistieken',
    description: 'Aantal dossiers dat nog vergrendeld is voor deze agent.',
  },
  {
    key: 'globalDossiers',
    token: '{{globalDossiers}}',
    category: 'Voortgang & Statistieken',
    description: 'Aantal gedeelde groepskluizen die al zijn geopend.',
  },

  // Eregalerij
  {
    key: 'topAgent',
    token: '{{topAgent}}',
    category: 'Eregalerij',
    description: 'Naam van de huidige #1 agent op de Eregalerij.',
  },
  {
    key: 'agentRank',
    token: '{{agentRank}}',
    category: 'Eregalerij',
    description: 'Huidige positie van de ingelogde agent op de ranglijst (bijv. #1).',
  },
  {
    key: 'totalAgents',
    token: '{{totalAgents}}',
    category: 'Eregalerij',
    description: 'Totaal aantal deelnemers in de Eregalerij.',
  },

  // Datum, Tijd & Aftelklok
  {
    key: 'greeting',
    token: '{{greeting}}',
    category: 'Datum, Tijd & Aftelklok',
    description: 'Automatische begroeting op basis van het tijdstip (Goedemorgen / Goedemiddag / Goedenavond).',
  },
  {
    key: 'today',
    token: '{{today}}',
    category: 'Datum, Tijd & Aftelklok',
    description: 'Huidige datum in het Nederlands (bijv. 1 december 2026).',
  },
  {
    key: 'daysUntilDeparture',
    token: '{{daysUntilDeparture}}',
    category: 'Datum, Tijd & Aftelklok',
    description: 'Aantal dagen tot de ingestelde vertrekdatum (of "onbekend" als er geen datum is).',
  },
  {
    key: 'departureDate',
    token: '{{departureDate}}',
    category: 'Datum, Tijd & Aftelklok',
    description: 'De ingestelde vertrekdatum in leesbaar Nederlands (of "Nog geheim").',
  },
];

export function interpolateVariables(
  text: string | null | undefined,
  vars: Record<string, string | number>
): string {
  if (!text) return '';
  let result = text;
  for (const [k, v] of Object.entries(vars)) {
    result = result.split(`{{${k}}}`).join(String(v));
  }
  return result;
}

export function resolveSiteText(
  customTexts: Record<string, string> | undefined,
  key: TextKey,
  vars?: Record<string, string | number>
): string {
  const customVal = customTexts?.[key];
  const raw: string =
    customVal !== undefined && customVal.trim().length > 0 ? customVal : DEFAULT_TEXTS_NL[key];

  return vars ? interpolateVariables(raw, vars) : raw;
}
