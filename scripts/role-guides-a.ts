/**
 * Contenus des cahiers de recettes — partie A :
 * Admin Club, Admin Ligue Provinciale, Trésorier.
 * Consommé par scripts/generate-role-guides.ts.
 */
import { h2, h3, body, lead, bullet, step, note, spacer, dataTable } from "./guide-lib"
import type { Block, RoleGuideConfig } from "./role-guides-types"

function scenario(titre: string, objectif: string, etapes: string[], resultat: string): Block[] {
  return [
    h3(`Scénario — ${titre}`),
    lead("Objectif :", objectif),
    ...etapes.map((s, i) => step(i + 1, s)),
    bullet(`**Résultat attendu :** ${resultat}`),
    spacer(),
  ]
}

function faqItems(items: [string, string][]): Block[] {
  return items.flatMap(([q, a]) => [h3(q), body(a)])
}

function circuit(mine: { club?: boolean; province?: boolean; tresorier?: boolean }) {
  return [
    { text: "Le **club** saisit la fiche du joueur (identité, catégorie, poste, photo, pièces) : statut **Brouillon**.", mine: mine.club },
    { text: "Le **club** soumet le dossier à sa ligue provinciale : statut **Soumis**.", mine: mine.club },
    { text: "La **ligue provinciale** contrôle le dossier et l'envoie au Secrétaire Général : statut **Approuvé Province**.", mine: mine.province },
    { text: "Le **Secrétaire Général** transmet le dossier au **Trésorier** : demande de paiement.", mine: false },
    { text: "Le **Trésorier** certifie le paiement : mention **Payé** ou **Exempté**.", mine: mine.tresorier },
    { text: "Le **Secrétaire Général** approuve le dossier : statut **Approuvé LINAB**.", mine: false },
    { text: "Le **Président de la LINAB** délivre la licence officielle : statut **Licencié**, numéro attribué et carte PDF générée.", mine: false },
  ]
}

// ────────────────────────── Admin Club ──────────────────────────

export const clubGuide: RoleGuideConfig = {
  file: "GUIDE_ADMIN_CLUB_LINAB.docx",
  roleName: "Admin Club",
  titleLines: ["ADMIN CLUB"],
  subtitle: "Inscrire vos joueurs et suivre leurs licences, pas à pas",
  mission:
    "créer et compléter les dossiers d'inscription de vos joueurs (photo, pièces justificatives), puis les soumettre à votre ligue provinciale et suivre leur avancement jusqu'à la licence officielle.",
  perimetre: [
    "**Un seul club, le vôtre.** Chaque dossier créé est rattaché automatiquement à votre club : vous ne voyez ni ne pouvez toucher aux autres clubs.",
    "**Créer des dossiers joueurs complets** : identité, catégorie, poste, photo d'identité, pièce d'identité, acte de naissance.",
    "**Éditer ou supprimer** un dossier tant qu'il est au statut Brouillon (ou Rejeté, après l'avoir repris).",
    "**Soumettre** un dossier à votre ligue provinciale dès qu'il est complet.",
    "**Suivre** l'avancement en temps réel : bordereau d'inscription PDF, badges de statut, carte de licence PDF finale.",
  ],
  interdits: [
    "Modifier ou supprimer un dossier dès qu'il a été soumis : le dossier est verrouillé côté serveur, pas seulement à l'écran.",
    "Valider un paiement, transmettre au SG, approuver ou délivrer une licence : ces étapes appartiennent à la province, au Secrétaire Général, au Trésorier et au Président.",
    "Rejeter un dossier : seul le Secrétaire Général dispose du rejet. En revanche, vous pouvez reprendre un dossier rejeté.",
    "Gérer les comptes utilisateurs, les clubs ou les ligues provinciales (rôle Admin Technique).",
  ],
  circuitIntro:
    "Voici les 7 étapes de la vie d'une licence. Les étapes marquées ➤ sont les vôtres ; les autres vous permettent de savoir à tout moment où en est votre dossier.",
  circuitSteps: circuit({ club: true }),
  circuitNote: {
    kind: "info",
    text:
      "Dès la création, chaque joueur reçoit automatiquement son numéro d'immatriculation définitif (format **GAB-XXXXXXXXXX-A26**) et un **bordereau d'inscription PDF** est généré. Ces deux éléments restent attachés au dossier pendant tout le circuit.",
  },
  pages: [
    h2("Tableau de bord — Mon Club"),
    body("Votre page d'accueil résume la vie de l'effectif et donne accès aux deux actions principales."),
    bullet("**Fiche club :** nom du club, ligue provinciale de rattachement, président et entraîneur désignés."),
    bullet("**Cinq compteurs :** Effectif total · Brouillons · Soumis · En attente paiement (chez le trésorier) · Approuvés."),
    bullet("**Activité récente :** derniers événements liés à votre club (créations, changements de statut, licences délivrées)."),
    bullet("**Boutons :** «+ Ajouter un Joueur» et «Voir mes joueurs»."),
    spacer(60),
    h2("Mes Joueurs"),
    body(
      "La liste complète de votre effectif, avec recherche par nom et filtre «Tous les statuts». Chaque ligne affiche l'immatriculation, le joueur, le club, la ligue provinciale, la catégorie, le statut et les actions disponibles."
    ),
    dataTable(
      ["Statut du dossier", "Actions disponibles"],
      [3200, 6300],
      [
        ["Brouillon", "Soumettre · Editer · Suppr. · Bordereau"],
        ["Rejeté", "Reprendre (retour en Brouillon) · Editer · Suppr. · Bordereau"],
        ["Soumis / Approuvé Province", "Consultation seule · Bordereau · badge «Envoyé au SG» dès transmission"],
        ["Chez le trésorier / Approuvé LINAB", "Consultation seule · Bordereau"],
        ["Licencié", "Consultation seule · Bordereau · lien PDF (carte de licence)"],
      ]
    ),
    spacer(60),
    note("astuce", "Le lien **Bordereau** reste disponible pendant tout le cycle : c'est le PDF d'inscription officiel FEGABAB — LINAB, utile pour vos archives et vos vérifications."),
    spacer(60),
    h2("Nouveau Joueur — la fiche d'inscription"),
    bullet("**Informations personnelles :** Prénom* et Nom*, Date de naissance*, Nationalité («Gabonaise» par défaut), Catégorie (Senior Men / Senior Women / Junior U20 / Cadet U18 / Minime U16 / Poussin U14), Poste (Meneur PG, Arrière SG, Ailier SF, Ailier-fort PF, Pivot C), Date de qualification, Téléphone, Email, Taille (cm), Poids (kg)."),
    bullet("**Photo & documents :** Photo d'identité, Pièce d'identité et Acte de naissance — images ou PDF, téléversés automatiquement avec aperçu pour la photo."),
    body(
      "À l'enregistrement («Enregistrer le joueur») : le dossier est créé au statut Brouillon, reçoit son immatriculation définitive et son bordereau PDF. Un message «Joueur créé avec succès» confirme l'opération."
    ),
    spacer(60),
    h2("Modifier un Joueur"),
    body("La fiche de modification reprend exactement les champs de création ; les documents déjà présents sont affichés et tagués «Actuelle» / «Actuel». Le bouton «Enregistrer les modifications» n'existe que pour un dossier encore au statut Brouillon : toute tentative sur un dossier soumis est refusée par le serveur."),
  ],
  scenarios: [
    scenario(
      "Inscrire un nouveau joueur",
      "créer le dossier complet d'un joueur qui arrive au club.",
      [
        "Connectez-vous puis cliquez sur **Ajouter un Joueur** dans le menu de gauche.",
        "Renseignez au minimum Prénom*, Nom* et Date de naissance*, puis choisissez Catégorie et Poste.",
        "Joignez la photo d'identité et, si disponible, la pièce d'identité et l'acte de naissance.",
        "Cliquez sur **«Enregistrer le joueur»**.",
      ],
      "message «Joueur créé avec succès», nouvelle ligne en statut **Brouillon** dans Mes Joueurs, immatriculation GAB-… attribuée et lien Bordereau disponible."
    ),
    scenario(
      "Compléter puis soumettre un dossier",
      "transmettre à la ligue provinciale un dossier prêt à être contrôlé.",
      [
        "Dans **Mes Joueurs**, cliquez sur **Editer** (crayon) pour ajouter les documents manquants, puis enregistrez.",
        "De retour dans la liste, cliquez sur **Soumettre** sur la ligne du joueur.",
      ],
      "le statut passe à **Soumis** ; les boutons Editer et Suppr. disparaissent : le dossier est verrouillé et attend le contrôle de la province."
    ),
    scenario(
      "Reprendre un dossier rejeté",
      "corriger un dossier refusé par le Secrétaire Général puis le resoumettre.",
      [
        "Repérez le joueur au badge rouge **Rejeté**, cliquez sur **Reprendre**.",
        "Le statut repasse à **Brouillon** : cliquez sur **Editer**, corrigez les informations signalées, enregistrez.",
        "Cliquez à nouveau sur **Soumettre**.",
      ],
      "le dossier repart dans le circuit au statut **Soumis**, avec le même numéro d'immatriculation."
    ),
    scenario(
      "Suivre un dossier jusqu'à la licence",
      "savoir lire les statuts pour situer un dossier sans appeler personne.",
      [
        "Ouvrez **Mes Joueurs** et observez le badge de statut : Soumis → Approuvé Province (+ badge «Envoyé au SG») → Approuvé LINAB.",
        "Quand le badge devient vert **Licencié**, cliquez sur le lien **PDF** de la ligne.",
      ],
      "la carte officielle de licence s'ouvre/télécharge : numéro LINAB-AAAA-#####, photo, QR code de vérification."
    ),
  ],
  faq: faqItems([
    [
      "Pourquoi je ne peux plus modifier un joueur ?",
      "Dès que le dossier est soumis, il est gelé pour garantir la traçabilité du contrôle. Seuls un rejet du SG (bouton Reprendre côté club) ou une intervention technique peuvent rouvrir la fiche.",
    ],
    [
      "Comment corriger une erreur sur un dossier déjà soumis ?",
      "Contactez votre ligue provinciale : elle peut demander au Secrétaire Général de rejeter le dossier. Il repasse en Brouillon, vous le corrigez et vous le resoumettez.",
    ],
    [
      "Que signifie le badge «Envoyé au SG» ?",
      "La ligue provinciale a transmis le dossier au Secrétaire Général. Le dossier n'est plus entre vos mains ni celles de la province.",
    ],
    [
      "À quoi sert le compteur «En attente paiement» du tableau de bord ?",
      "Il compte vos dossiers actuellement chez le Trésorier, dont le paiement n'a pas encore été certifié (Payé ou Exempté).",
    ],
    [
      "Puis-je inscrire un joueur directement dans un autre club ?",
      "Non. Le rattachement se fait automatiquement à votre club. Tout transfert relève de l'Admin Technique.",
    ],
    [
      "Puis-je supprimer un joueur ?",
      "Uniquement aux statuts Brouillon ou Rejeté, via le lien rouge «Suppr.» suivi d'une confirmation. Un dossier soumis ne peut pas être supprimé.",
    ],
    [
      "Mot de passe perdu ?",
      "Demandez à l'Admin Technique de générer un mot de passe provisoire ; personnalisez-le dès la prochaine connexion.",
    ],
  ]),
  glossaire: [
    ["Dossier", "La fiche d'inscription d'un joueur et ses pièces, suivie de sa création jusqu'à la licence."],
    ["Brouillon", "Statut initial : le dossier reste modifiable et supprimable par le club."],
    ["Soumettre", "Transmettre le dossier du club à la ligue provinciale (statut Soumis) ; verrouille définitivement la fiche."],
    ["Immatriculation", "Numéro unique et définitif du joueur (GAB-XXXXXXXXXX-A26), attribué automatiquement à la création."],
    ["Bordereau", "PDF récapitulatif d'inscription FEGABAB — LINAB généré automatiquement, téléchargeable depuis la liste."],
    ["Catégorie", "Senior Men/Women, Junior U20, Cadet U18, Minime U16, Poussin U14."],
    ["Poste", "Meneur (PG), Arrière (SG), Ailier (SF), Ailier-fort (PF), Pivot (C)."],
    ["Approuvé Province", "La ligue provinciale a contrôlé le dossier et l'a transmis au Secrétaire Général."],
    ["Chez le trésorier", "Le SG a demandé le paiement ; le dossier attend la mention Payé ou Exempté."],
    ["Licencié", "Le Président a délivré la licence : numéro LINAB et carte PDF disponibles."],
    ["Rejeté", "Le SG a refusé le dossier ; utilisez «Reprendre» pour corriger et resoumettre."],
    ["SG", "Secrétaire Général de la LINAB : instruit les dossiers entre province, trésorerie et présidence."],
  ],
}

// ────────────────────────── Admin Ligue Provinciale ──────────────────────────

export const provinceGuide: RoleGuideConfig = {
  file: "GUIDE_ADMIN_PROVINCE_LINAB.docx",
  roleName: "Admin Ligue Provinciale",
  titleLines: ["LIGUE PROVINCIALE"],
  subtitle: "Contrôler les dossiers des clubs et les transmettre au Secrétaire Général",
  mission:
    "contrôler les dossiers soumis par les clubs de votre ligue provinciale et les transmettre au Secrétaire Général de la LINAB, tout en gardant une vision claire des clubs, des joueurs et des licenciés de votre territoire.",
  perimetre: [
    "**Votre province uniquement.** Clubs, joueurs et licences sont filtrés sur votre ligue provinciale côté serveur.",
    "**Consulter** la liste de vos clubs (nom, code, effectif) et tous les joueurs de vos clubs, tous statuts confondus.",
    "**Transmettre au SG** («Envoyer au SG») chaque dossier Soumis dont le contrôle est satisfaisant : c'est votre unique action d'écriture, et elle vaut validation de la province (statut Approuvé Province, horodatage de l'envoi).",
    "**Suivre** les licences délivrées aux joueurs de votre province (numéro, date d'expiration).",
  ],
  interdits: [
    "Créer, modifier ou supprimer un club ou un joueur : vos pages Clubs et Joueurs sont en lecture seule (la gestion des clubs relève de l'Admin Technique).",
    "Rejeter un dossier : ce pouvoir appartient exclusivement au Secrétaire Général.",
    "Valider un paiement (Trésorier) ou délivrer une licence (Président).",
    "Agir hors de votre province : la plateforme refuse la transmission si le joueur n'appartient pas à vos clubs.",
  ],
  circuitIntro:
    "Vous intervenez à l'étape 3 du parcours : entre la soumission par les clubs et l'instruction nationale menée par le Secrétaire Général.",
  circuitSteps: circuit({ province: true }),
  circuitNote: {
    kind: "attention",
    text:
      "Vous ne pouvez pas rejeter un dossier. Si une pièce manque ou qu'une information est erronée, **ne transmettez pas** : demandez au club de préparer la correction et alertez le SG, qui seul peut renvoyer le dossier au club.",
  },
  pages: [
    h2("Tableau de bord — Ligue Provinciale"),
    bullet("**Trois indicateurs :** Clubs (nombre) · Joueurs (tous clubs confondus) · Licenciés, avec le détail des dossiers actifs."),
    bullet("**Activité récente** limitée à votre province : créations, transmissions, licences."),
    body("Cette page est entièrement en lecture seule : elle vous donne la photographie de votre territoire."),
    spacer(60),
    h2("Mes Clubs"),
    body("Vos clubs apparaissent sous forme de cartes : écusson, nom, code du club et nombre de joueurs. Aucun bouton de création ou de modification n'existe sur cette page — la gestion des clubs est centralisée chez l'Admin Technique."),
    spacer(60),
    h2("Joueurs de la Ligue Provinciale"),
    body("Tous les joueurs de vos clubs, avec recherche par nom et filtre par statut. C'est ici que se joue votre rôle :"),
    bullet("Le bouton **«Envoyer au SG»** n'apparaît que sur les dossiers au statut **Soumis** jamais transmis."),
    bullet("Après l'envoi, le statut passe à **Approuvé Province** et le badge bleu «Envoyé au SG» apparaît pour tout le monde (vous comme les clubs)."),
    note("info", "La plateforme vérifie pour vous : appartenance à votre province, statut Soumis obligatoire, impossibilité d'envoyer deux fois le même dossier. Toute anomalie est refusée avec un message explicite."),
    spacer(60),
    h2("Licences"),
    body("Le registre des licences obtenues par les joueurs de votre province : joueur, club, numéro (LINAB-AAAA-#####), date d'expiration. Page strictement consultative."),
  ],
  scenarios: [
    scenario(
      "Contrôler puis transmettre un dossier au SG",
      "valider la conformité d'un dossier soumis et le faire monter au niveau national.",
      [
        "Ouvrez **Joueurs**, filtrez le statut sur **Soumis**.",
        "Contrôlez le dossier : cohérence de la fiche, catégorie, poste, pièces jointes (le club peut vous présenter le bordereau PDF).",
        "Si tout est conforme, cliquez sur **«Envoyer au SG»**.",
      ],
      "message «Dossier envoyé à l'administration LINAB», statut basculé en **Approuvé Province**, badge «Envoyé au SG» visible par le club."
    ),
    scenario(
      "Bloquer poliment un dossier incomplet",
      "éviter qu'un dossier non conforme remonte au SG.",
      [
        "Ne cliquez PAS sur «Envoyer au SG» : tant qu'il n'est pas transmis, le dossier reste visible en statut Soumis.",
        "Contactez le club pour signaler les corrections nécessaires.",
        "Alertez le Secrétaire Général si le club traîne : lui seul pourra rejeter le dossier pour le débloquer.",
      ],
      "le dossier demeure en statut Soumis, sans horodatage d'envoi : rien ne remonte au niveau national avant correction."
    ),
    scenario(
      "Suivre les licenciés de la province",
      "vérifier que les licences de votre territoire sont bien délivrées et valides.",
      [
        "Ouvrez le menu **Licences**.",
        "Parcourez les lignes : joueur, club, numéro de licence, date d'expiration.",
      ],
      "chaque licence listée porte un numéro LINAB-AAAA-##### et une date d'expiration à un an ; aucune action n'est requise."
    ),
  ],
  faq: faqItems([
    [
      "Puis-je créer un club ou corriger directement un joueur ?",
      "Non. Vos pages sont en lecture seule. La création/modification des clubs relève de l'Admin Technique ; la correction d'une fiche soumise suppose un rejet par le SG puis une correction par le club.",
    ],
    [
      "Comment renvoyer un dossier au club ?",
      "Vous n'avez pas ce pouvoir : seul le Secrétaire Général peut rejeter (retour en Brouillon côté club) ou retourner un dossier déjà approuvé.",
    ],
    [
      "Le bouton «Envoyer au SG» n'apparaît pas sur un dossier, pourquoi ?",
      "Il n'est visible que pour un dossier au statut Soumis jamais transmis. Sinon, le dossier est soit encore Brouillon (à traiter par le club), soit déjà parti (badge «Envoyé au SG»).",
    ],
    [
      "J'ai envoyé un dossier par erreur, comment annuler ?",
      "Vous ne pouvez pas annuler vous-même. Contactez immédiatement le SG : il pourra rejeter le dossier (le club le reprendra) selon l'avancement.",
    ],
    [
      "Pourquoi le statut dit «Approuvé Province» alors que je n'ai rien fait d'autre qu'envoyer ?",
      "L'envoi au SG vaut validation officielle de votre ligue : il fait passer le statut à Approuvé Province et horodate votre contrôle.",
    ],
    [
      "Puis-je voir où en sont les paiements ?",
      "Non, cette information appartient au Trésorier et au SG. Vos indicateurs couvrent les clubs, joueurs et licenciés.",
    ],
  ]),
  glossaire: [
    ["Ligue provinciale", "Échelon régional (9 provinces) qui contrôle les dossiers de ses clubs avant le niveau national."],
    ["Code club", "Identifiant court affiché sur chaque carte de club (ex. EST-1)."],
    ["Envoyer au SG", "Unique action du rôle : transmission contrôlée et horodatée du dossier au Secrétaire Général."],
    ["Approuvé Province", "Statut obtenu juste après l'envoi au SG ; matérialise la validation provinciale."],
    ["Badge «Envoyé au SG»", "Indicateur bleu visible par la province et le club une fois le dossier transmis."],
    ["SG", "Secrétaire Général de la LINAB : instruction nationale, transmission au trésorier, approbation."],
    ["Trésorier", "Certifie le paiement des droits de licence (Payé / Exempté)."],
    ["Dossier actif", "Dossier en cours de traitement (ni brouillon, ni rejeté, ni licencié)."],
    ["Licence", "Titre officiel numéroté LINAB-AAAA-#####, valable un an, délivré par le Président."],
    ["Immatriculation", "Numéro définitif du joueur (GAB-XXXXXXXXXX-A26), attribué dès la création du dossier."],
    ["Lecture seule", "Page consultable mais dépourvue de toute action d'écriture."],
    ["Admin Technique", "Administrateur national : utilisateurs, clubs, provinces, championnats."],
  ],
}

// ────────────────────────── Trésorier ──────────────────────────

export const treasurerGuide: RoleGuideConfig = {
  file: "GUIDE_TRESORIER_LINAB.docx",
  roleName: "Trésorier",
  titleLines: ["TRÉSORIER"],
  subtitle: "Certifier les paiements des dossiers transmis par le Secrétaire Général",
  mission:
    "certifier le règlement des droits de licence : pour chaque dossier transmis par le Secrétaire Général, porter la mention Payé, Exempté ou Rejeté. C'est ce feu vert financier qui autorise l'approbation finale LINAB.",
  perimetre: [
    "**Vue nationale.** Vous voyez tous les dossiers formellement transmis par le SG, toutes provinces confondues — et rien d'autre.",
    "**Porter le statut de paiement** via trois boutons : Marquer Payé, Rejeter, Exempter (tant que le paiement n'est pas déjà certifié).",
    "**Télécharger le bordereau** d'inscription de chaque dossier pour vos contrôles et vos pièces comptables.",
    "**Trésorier Adjoint :** mêmes pages et filtres, mais aucune modification possible (boutons masqués ET action refusée côté serveur).",
  ],
  interdits: [
    "Traiter un dossier non transmis : la file n'affiche que les dossiers porteurs de l'horodatage de transmission du SG.",
    "Changer le statut d'un dossier (Soumis, Approuvé…) ou délivrer une licence : rôles réservés au SG et au Président.",
    "Corriger un paiement déjà certifié : **Payé** et **Exempté** sont définitifs — plus aucun bouton, et le serveur refuse toute nouvelle modification.",
    "Gérer des montants : la plateforme ne stocke aucun tarif ; le statut de paiement est purement qualitatif (l'encaissement se fait hors plateforme).",
  ],
  circuitIntro:
    "Vous intervenez à l'étape 5, sur demande expresse du Secrétaire Général : sans votre certification, aucun dossier ne peut être approuvé.",
  circuitSteps: circuit({ tresorier: true }),
  circuitNote: {
    kind: "attention",
    text:
      "Marquer **Payé** ou **Exempté** est irréversible. Prenez le réflexe d'ouvrir le bordereau et de vérifier le dossier AVANT de cliquer. Une erreur devra être corrigée par l'Admin Technique.",
  },
  pages: [
    h2("Tableau de bord Trésorier"),
    bullet("**Quatre indicateurs nationaux :** Clubs · Dossiers soumis (transmis par le SG) · En attente de paiement · Paiements validés."),
    bullet("**Activité récente** globale : chaque certification laisse une trace nominative et horodatée."),
    spacer(60),
    h2("Validation des Paiements"),
    body("Votre file de travail : recherche par nom, filtre «Tous les paiements» (En attente / Payé / Rejeté / Exempté). Chaque ligne affiche le joueur avec son immatriculation, le club, la catégorie, le badge de paiement et les actions."),
    dataTable(
      ["Badge paiement", "Signification", "Modifiable ?"],
      [1900, 4900, 2700],
      [
        ["En attente", "Dossier transmis par le SG, règlement pas encore certifié.", "Oui"],
        ["Payé", "Droits réglés — certification définitive, horodatée à votre nom.", "Non"],
        ["Exempté", "Dispense certifiée de paiement (définitive).", "Non"],
        ["Rejeté", "Règlement refusé/non conforme ; reste dans la file.", "Oui (Payé/Exempté ensuite)"],
      ]
    ),
    spacer(60),
    bullet("**Chip bleu «Transmis par LINAB» :** rappelle que le dossier a bien été mandaté par le SG."),
    bullet("**Lien Bordereau :** ouvre le PDF d'inscription FEGABAB — LINAB du joueur."),
    note("info", "Un dossier non encore transmis par le SG n'apparaît jamais dans votre file, même s'il existe déjà dans le système."),
  ],
  scenarios: [
    scenario(
      "Certifier un paiement reçu",
      "donner le feu vert financier à un dossier après encaissement.",
      [
        "Ouvrez **Validation des Paiements** et filtrez sur **En attente**.",
        "Ouvrez le **Bordereau** du dossier et vérifiez l'identité du joueur.",
        "Après encaissement, cliquez sur **«Marquer Payé»**.",
      ],
      "message «Statut de paiement mis à jour», badge vert **Payé**, boutons retirés : le dossier apparaît côté SG comme «prêt à valider»."
    ),
    scenario(
      "Exempter un joueur dispensé de frais",
      "certifier une dispense (dirigeant, bénévole, cas prévu par l'instance).",
      [
        "Retrouvez le dossier dans la file (recherche ou filtre En attente).",
        "Cliquez sur **«Exempter»**.",
      ],
      "badge indigo **Exempté**, certification définitive : le SG peut approuver le dossier exactement comme après un Payé."
    ),
    scenario(
      "Refuser un règlement non conforme",
      "signaler un problème de paiement sans perdre le dossier de vue.",
      [
        "Sur la ligne concernée, cliquez sur **«Rejeter»**.",
        "Informez le Secrétaire Général du motif.",
      ],
      "badge rouge **Rejeté** ; le dossier reste dans la file et pourra passer à Payé ou Exempté dès régularisation."
    ),
    scenario(
      "Trésorier Adjoint : contrôle en lecture seule",
      "préparer le travail du titulaire sans modifier quoi que ce soit.",
      [
        "Connectez-vous avec le compte Trésorier Adjoint.",
        "Parcourez la file, testez la recherche, le filtre et le téléchargement des bordereaux.",
      ],
      "les trois boutons d'action (Marquer Payé / Rejeter / Exempter) n'apparaissent pas ; toute manipulation technique serait de toute façon refusée par le serveur."
    ),
  ],
  faq: faqItems([
    [
      "Un dossier dont on m'a parlé n'apparaît pas dans ma file ?",
      "Il n'a probablement pas encore été transmis par le SG. Seule la transmission crée le dossier dans votre file de traitement.",
    ],
    [
      "Je me suis trompé : j'ai cliqué Payé au lieu d'Exempté (ou l'inverse).",
      "La certification est définitive depuis l'interface. Contactez l'Admin Technique : seule une intervention technique peut corriger la mention.",
    ],
    [
      "Quelle différence entre Payé et Exempté ?",
      "Aucune pour la suite du circuit : les deux débloquent l'approbation du SG. Exempté signifie dispense certifiée de paiement.",
    ],
    [
      "Les montants et tarifs sont-ils gérés quelque part ?",
      "Non. La plateforme ne stocke aucun montant ; elle trace uniquement la certification qualitative du paiement.",
    ],
    [
      "Le Trésorier Adjoint peut-il valider à ma place ?",
      "Non. La restriction est double : boutons masqués à l'écran ET refus serveur systématique.",
    ],
    [
      "Que se passe-t-il après mon «Marquer Payé» ?",
      "Le SG voit le dossier en attente d'approbation ; une fois approuvé (Approuvé LINAB), le Président délivre la licence.",
    ],
    [
      "Puis-je revenir sur un Rejeté ?",
      "Oui : les mentions En attente et Rejeté restent modifiables. Seules Payé et Exempté verrouillent.",
    ],
  ]),
  glossaire: [
    ["File de traitement", "Liste des dossiers transmis par le SG, seule source de travail du trésorier."],
    ["Transmission", "Action du SG qui mandate officiellement un dossier vers la trésorerie (horodatage)."],
    ["Statut de paiement", "Mention qualitative portée sur le dossier : En attente, Payé, Rejeté, Exempté."],
    ["En attente", "Règlement pas encore certifié ; état initial à réception du dossier."],
    ["Payé", "Droits de licence réglés ; certification définitive et nominative."],
    ["Exempté", "Dispense certifiée de paiement ; effet identique au Payé sur le circuit."],
    ["Rejeté", "Règlement refusé ou non conforme ; mention modifiable ultérieurement."],
    ["Bordereau", "PDF d'inscription FEGABAB — LINAB servant de pièce de contrôle."],
    ["«Transmis par LINAB»", "Chip bleu confirmant le mandat du SG sur le dossier."],
    ["Certification irréversible", "Principe clé : Payé et Exempté ne peuvent jamais être modifiés depuis l'interface."],
    ["Trésorier Adjoint", "Suppléant en consultation pure : même vue, aucune écriture."],
    ["SG", "Secrétaire Général : seul habilité à alimenter votre file de traitement."],
  ],
}
