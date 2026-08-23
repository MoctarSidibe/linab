/**
 * Contenus des cahiers de recettes — partie B :
 * Secrétaire Général, Président de la LINAB.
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

function circuit(mine: { sg?: boolean; president?: boolean }) {
  return [
    { text: "Le **club** saisit la fiche du joueur (identité, catégorie, poste, photo, pièces) : statut **Brouillon**.", mine: false },
    { text: "Le **club** soumet le dossier à sa ligue provinciale : statut **Soumis**.", mine: false },
    { text: "La **ligue provinciale** contrôle le dossier et l'envoie au Secrétaire Général : statut **Approuvé Province**.", mine: false },
    { text: "Le **Secrétaire Général** transmet le dossier au **Trésorier** : demande de paiement.", mine: mine.sg },
    { text: "Le **Trésorier** certifie le paiement : mention **Payé** ou **Exempté**.", mine: false },
    { text: "Le **Secrétaire Général** approuve le dossier : statut **Approuvé LINAB**.", mine: mine.sg },
    { text: "Le **Président de la LINAB** délivre la licence officielle : statut **Licencié**, numéro attribué et carte PDF générée.", mine: mine.president },
  ]
}

// ────────────────────────── Secrétaire Général ──────────────────────────

export const sgGuide: RoleGuideConfig = {
  file: "GUIDE_SECRETAIRE_GENERAL_LINAB.docx",
  roleName: "Secrétaire Général",
  titleLines: ["SECRÉTAIRE GÉNÉRAL"],
  subtitle: "Instruire les dossiers, piloter le paiement et approuver les licences",
  mission:
    "instruire les dossiers venus des provinces : les transmettre au Trésorier pour paiement, puis — une fois le paiement certifié — donner l'approbation finale LINAB, rejeter les dossiers non conformes ou renvoyer un dossier à la province.",
  perimetre: [
    "**Vue nationale.** Tous les joueurs du Gabon, toutes ligues provinciales et tous statuts confondus.",
    "**Transmettre au Trésorier** chaque dossier Approuvé Province : c'est vous qui déclenchez la demande de paiement.",
    "**Approuver** (statut Approuvé LINAB) un dossier dont le paiement est certifié Payé ou Exempté.",
    "**Rejeter** un dossier non conforme (le club pourra le reprendre en Brouillon) et **Retourner** à la province un dossier déjà approuvé.",
    "**Superviser** l'ensemble du circuit depuis votre tableau de bord et consulter le registre des licences.",
  ],
  interdits: [
    "Valider un paiement : seul le Trésorier porte les mentions Payé / Exempté ; votre approbation exige sa certification.",
    "Approuver un dossier incomplet : la plateforme exige les trois conditions (province, transmission trésorier, paiement) et refuse toute approbation prématurée.",
    "Déléguer vos actions : le SG Adjoint voit tout mais ne peut rien actionner (lecture seule stricte, vérifiée côté serveur).",
    "Délivrer les licences : dernière étape réservée au Président de la LINAB.",
  ],
  circuitIntro:
    "Vous êtes le pivot du circuit : vous intervenez deux fois, à l'étape 4 (mandater la trésorerie) et à l'étape 6 (approuver après paiement). Vous disposez aussi du rejet et du retour.",
  circuitSteps: circuit({ sg: true }),
  circuitNote: {
    kind: "attention",
    text:
      "Trois conditions doivent être réunies avant toute approbation : **dossier envoyé par la province**, **transmis au trésorier par vos soins**, **paiement certifié Payé ou Exempté**. Il manque une seule de ces conditions ? Le serveur refuse l'approbation avec un message précis.",
  },
  pages: [
    h2("Tableau de bord"),
    bullet("**Dossiers des provinces** : reçus des provinces, à transmettre au trésorier."),
    bullet("**Chez le trésorier** : transmis, en attente de certification du paiement."),
    bullet("**Prêts à valider** : paiement certifié, approbation possible dès maintenant."),
    bullet("**Dossiers actifs** : tous les dossiers en cours de traitement."),
    body("Une carte «Circuit de validation» rappelle les quatre relais (Province → SG → Trésorier → SG → Président), suivie de l'activité récente nationale."),
    spacer(60),
    h2("Tous les Joueurs"),
    body("La liste nationale avec recherche par nom, filtre «Tous les statuts», bordereaux téléchargeables et indicateur ambre «Transmis au trésorier» sur les dossiers mandatés. Vos boutons apparaissent selon l'état exact du dossier :"),
    dataTable(
      ["État du dossier", "Vos boutons"],
      [4200, 5300],
      [
        ["Approuvé Province, non transmis", "«Transmettre au trésorier»"],
        ["Approuvé Province, transmis, paiement non certifié", "Aucun — en attente du trésorier"],
        ["Approuvé Province, transmis + Payé ou Exempté", "«Approuver» ✓ et «Rejeter» ✗"],
        ["Approuvé LINAB", "«Retourner» (renvoi vers la province)"],
        ["Autres statuts (Brouillon, Soumis, Licencié…)", "Consultation seule"],
      ]
    ),
    spacer(60),
    note("info", "Après transmission, le bouton disparaît volontairement : le dossier attend la certification du Trésorier. Il réapparaîtra avec «Approuver / Rejeter» dès que le paiement sera Payé ou Exempté."),
    spacer(60),
    h2("Licences"),
    body("Registre national des licences délivrées : joueur, club, ligue provinciale, numéro LINAB-AAAA-#####, date d'expiration. Consultation seule — la délivrance appartient au Président."),
  ],
  scenarios: [
    scenario(
      "Transmettre un dossier au trésorier",
      "mandater la trésorerie pour qu'elle encaisse les droits de licence.",
      [
        "Ouvrez **Joueurs** et repérez un dossier au badge violet **Approuvé Province** sans indicateur «Transmis au trésorier».",
        "Contrôlez la cohérence du dossier si besoin via son Bordereau.",
        "Cliquez sur **«Transmettre au trésorier»**.",
      ],
      "message «Dossier transmis au trésorier», indicateur ambre affiché, dossier comptabilisé dans «Chez le trésorier» au tableau de bord."
    ),
    scenario(
      "Approuver un dossier dont le paiement est certifié",
      "donner l'approbation officielle LINAB après paiement.",
      [
        "Filtrez les dossiers **Approuvé Province** portant l'indicateur «Transmis au trésorier».",
        "Vérifiez que le paiement est bien certifié (sinon aucun bouton n'apparaît).",
        "Cliquez sur **«Approuver»**.",
      ],
      "statut basculé en teal **Approuvé LINAB** ; le dossier entre dans la file de délivrance du Président."
    ),
    scenario(
      "Rejeter un dossier non conforme",
      "renvoyer un dossier au club pour correction complète.",
      [
        "Sur le dossier concerné (paiement certifié mais information erronée détectée tardivement, ou dossier inacceptable), cliquez sur **«Rejeter»**.",
        "Précisez au club le motif et les corrections attendues.",
      ],
      "badge rouge **Rejeté** ; côté club, le bouton **Reprendre** permet de revenir en Brouillon, corriger et resoumettre."
    ),
    scenario(
      "Retourner un dossier déjà approuvé",
      "rétrograder exceptionnellement un dossier Approuvé LINAB vers la province.",
      [
        "Sur un dossier au statut **Approuvé LINAB**, cliquez sur **«Retourner»**.",
        "Informez la ligue provinciale du motif de ce retour.",
      ],
      "le dossier repasse au statut **Approuvé Province** ; pour relancer un cycle complet de paiement, coordonnez-vous avec l'Admin Technique."
    ),
  ],
  faq: faqItems([
    [
      "Pourquoi le bouton «Approuver» n'apparaît-il pas ?",
      "L'une des trois conditions manque : envoi province (horodatage), transmission trésorier (votre action), paiement certifié Payé/Exempté. Tant qu'elles ne sont pas réunies, aucune approbation n'est proposée.",
    ],
    [
      "J'ai transmis au trésorier et le bouton a disparu, est-ce normal ?",
      "Oui. Le dossier attend la certification du paiement. Il reviendra avec «Approuver / Rejeter» dès que le Trésorier aura cliqué Marquer Payé ou Exempter.",
    ],
    [
      "Quelle différence entre Rejeter et Retourner ?",
      "Rejeter renvoie le dossier au club en Brouillon (correction complète). Retourner rétrograde un dossier déjà approuvé vers Approuvé Province : usage exceptionnel d'instruction.",
    ],
    [
      "Mon adjoint peut-il transmettre ou approuver à ma place ?",
      "Non. Le SG Adjoint dispose de la même vue, sans aucun bouton d'action ; le serveur refuse également ses requêtes.",
    ],
    [
      "Puis-je corriger directement une fiche joueur ?",
      "Non, le contenu est gelé après soumission. Pour une erreur matérielle : rejeter, laisser le club corriger, puis resoumission et nouveau circuit.",
    ],
    [
      "Qui attribue les numéros de licence ?",
      "Le Président, à la délivrance : format LINAB-AAAA-##### avec séquence nationale automatique.",
    ],
  ]),
  glossaire: [
    ["Instruction", "Examen d'un dossier par le SG avant transmission ou approbation."],
    ["Transmission", "Mandat donné au Trésorier de recouvrer les droits (horodatage nominatif)."],
    ["Chez le trésorier", "Phase pendant laquelle le paiement doit être certifié."],
    ["Certification", "Mention Payé ou Exempté posée par le Trésorier ; préalable indispensable à l'approbation."],
    ["Approbation LINAB", "Votre feu vert final (statut Approuvé LINAB) qui ouvre la délivrance."],
    ["Rejet", "Renvoi du dossier au club en Brouillon pour correction."],
    ["Retour", "Rétrogradation d'un dossier Approuvé LINAB vers Approuvé Province."],
    ["Circuit de validation", "Chaîne officielle : Club → Province → SG → Trésorier → SG → Président."],
    ["Dossiers actifs", "Ensemble des dossiers en cours (hors brouillons, rejets et licenciés)."],
    ["SG Adjoint", "Suppléant en lecture seule : même vue, aucune action."],
    ["Immatriculation", "Numéro définitif du joueur (GAB-XXXXXXXXXX-A26)."],
    ["Licence", "Titre officiel LINAB-AAAA-##### valable un an, délivré par le Président."],
  ],
}

// ────────────────────────── Président de la LINAB ──────────────────────────

export const presidentGuide: RoleGuideConfig = {
  file: "GUIDE_PRESIDENT_LINAB.docx",
  roleName: "Président de la LINAB",
  titleLines: ["PRÉSIDENT"],
  subtitle: "Prévisualiser et délivrer les licences officielles LINAB",
  mission:
    "délivrer les licences officielles aux joueurs approuvés par le Secrétaire Général : prévisualiser la carte, confirmer la délivrance — numéro LINAB-AAAA-#####, validité un an, carte PDF avec QR code de vérification.",
  perimetre: [
    "**Page Délivrance** : la file nationale des dossiers Approuvé LINAB, avec aperçu fidèle de la carte avant confirmation.",
    "**Délévrer** : attribution automatique du numéro de licence, génération de la carte PDF et horodatage nominatif.",
    "**Contrôler** : tableau de bord (en attente / licenciés / délivrées), registre des licences, régénération d'un PDF.",
    "**Vice-Président :** même consultation et même aperçu, mais délivrance interdite (rôle d'observation).",
  ],
  interdits: [
    "Délévrer un dossier non approuvé par le SG : la file n'expose que les Approuvé LINAB et le serveur refuse tout autre passage.",
    "Intervenir en amont : ni paiements, ni transmissions, ni rejets — chaque maillon garde son rôle.",
    "Pour le Vice-Président : toute tentative de délivrance échoue avec le message «Transition non autorisée…» — consultez, ne confirmez pas.",
    "Modifier une fiche joueur : les données imprimées viennent du dossier ; corrections à faire remonter en amont.",
  ],
  circuitIntro:
    "Vous êtes l'étape 7, l'ultime : sans vous, aucun joueur n'est licencié. Votre page Délivrance transforme un dossier approuvé en titre officiel.",
  circuitSteps: circuit({ president: true }),
  circuitNote: {
    kind: "info",
    text:
      "À la confirmation de délivrance, la plateforme crée automatiquement le **numéro de licence** (séquence nationale LINAB-{année}-{5 chiffres}), fixe la **validité à un an**, génère la **carte PDF** avec QR code et journalise l'émission à votre nom.",
  },
  pages: [
    h2("Tableau de bord — Direction"),
    bullet("**En attente de licence** : joueurs approuvés par le SG, prêts pour la délivrance."),
    bullet("**Joueurs licenciés** : total historique des licences actives au statut Licencié."),
    bullet("**Licences délivrées** : nombre de titres émis dans le registre."),
    bullet("**Dernières licences émises** : les dix dernières cartes, nom + numéro."),
    spacer(60),
    h2("Délivrance"),
    body("La file de travail : recherche par nom ou immatriculation, colonnes Joueur / Immatriculation / Club / Ligue Prov. / Catégorie. Deux boutons par ligne ouvrent le même aperçu :"),
    bullet("**«Aperçu»** : modale «Aperçu de la Licence» reproduisant la carte officielle — bandeau doré, logos LINAB et FEGABAB, NOM, PRÉNOM, NÉ(E) LE, NATIONALITÉ, CLUB, CATÉGORIE, IMMATRICULATION, POSTE, validité et futur numéro."),
    bullet("**«Délivrer»** : même modale, bouton d'action **«Confirmer la Délivrance»**."),
    note("attention", "La confirmation est immédiate et définitive : le numéro est consommé, la ligne quitte la file. Vérifiez l'orthographe et le club dans l'aperçu AVANT de confirmer."),
    spacer(60),
    h2("Licences (registre)"),
    body("Toutes les licences émises : joueur, club, ligue provinciale, numéro, date d'expiration, accès à la carte publique du joueur. La page complémentaire «Licences Officielles» (/dashboard/federation/licenses) permet en outre au Président de régénérer un PDF de licence."),
  ],
  scenarios: [
    scenario(
      "Délévrer une première licence",
      "transformer un dossier approuvé en titre officiel.",
      [
        "Ouvrez la page **Délivrance** et retrouvez le joueur (recherche par nom ou immatriculation).",
        "Cliquez sur **«Aperçu»** : contrôlez nom, prénom, club, catégorie sur la carte simulée.",
        "Tout est conforme ? Cliquez sur **«Confirmer la Délivrance»**.",
      ],
      "message «Licence délivrée avec succès», ligne retirée de la file, numéro LINAB-2026-XXXXX attribué, carte PDF générée, compteurs mis à jour."
    ),
    scenario(
      "Contrôler avant de délévrer",
      "éviter toute erreur sur un titre officiel.",
      [
        "Dans l'aperçu, vérifiez l'homonymie (deux joueurs peuvent porter le même nom : fiez-vous à l'immatriculation).",
        "Vérifiez la catégorie (Senior/Junior…) et le club affichés.",
        "En cas de doute, ne confirmez pas : signalez le dossier au Secrétaire Général, seul habilité à rejeter ou retourner le dossier pour correction.",
      ],
      "aucune délivrance erronée ; les dossiers douteux repartent en instruction sans consommer de numéro."
    ),
    scenario(
      "Retrouver et rediffuser une licence délivrée",
      "fournir à nouveau une carte déjà émise.",
      [
        "Ouvrez le registre **Licences** (ou «Licences Officielles») et retrouvez le joueur.",
        "Notez le numéro et la date d'expiration affichés.",
        "Depuis la liste des joueurs licenciés, utilisez le lien **PDF** ; en cas de besoin, régénérez la carte depuis «Licences Officielles» (bouton PDF, réservé au Président).",
      ],
      "la carte PDF correspondante s'ouvre/télécharge, identique à l'originale (même numéro)."
    ),
    scenario(
      "Vice-Président : revue en lecture seule",
      "préparer la décision du titulaire sans engager la fédération.",
      [
        "Connectez-vous avec le compte Vice-Président et ouvrez **Délivrance**.",
        "Parcourez la file et lancez librement les aperçus.",
      ],
      "toute confirmation de délivrance serait refusée par le serveur («Transition non autorisée…») : le rôle observe et prépare, le Président confirme."
    ),
  ],
  faq: faqItems([
    [
      "Que se passe-t-il exactement quand je confirme la délivrance ?",
      "Attribution automatique du numéro (séquence nationale), validité fixée à un an, génération de la carte PDF avec QR code pointant vers la carte publique du joueur, et journalisation nominative de l'émission.",
    ],
    [
      "Puis-je annuler ou corriger une délivrance confirmée ?",
      "Non depuis l'interface : contactez l'Admin Technique. C'est pourquoi l'aperçu avant confirmation est systématique.",
    ],
    [
      "La carte comporte une erreur (nom mal orthographié, mauvais club) ?",
      "Les données proviennent de la fiche du dossier. Faites rejeter/retourner le dossier par le SG pour correction en amont, puis délivrez la version corrigée.",
    ],
    [
      "Quelle est la durée de validité d'une licence ?",
      "Un an à compter de l'émission ; la date d'expiration figure dans le registre des licences.",
    ],
    [
      "Deux joueurs peuvent-ils recevoir le même numéro ?",
      "Non. La séquence LINAB-AAAA-##### est unique et nationale, attribuée dans l'ordre des délivrances.",
    ],
    [
      "La file Délivrance est vide, est-ce normal ?",
      "Oui : le message «Aucun joueur en attente de licence» signifie que tous les dossiers approuvés ont été traités. Les prochains arriveront après approbation du SG.",
    ],
    [
      "Le Vice-Président peut-il signer à ma place ?",
      "Non. Son rôle est strictement consultatif, y compris sur la page Délivrance.",
    ],
  ]),
  glossaire: [
    ["Délivrance", "Acte officiel de remise de la licence : confirmation du Président sur un dossier approuvé."],
    ["File Délivrance", "Liste des dossiers Approuvé LINAB en attente de leur titre."],
    ["Licence officielle", "Carte CR80 aux couleurs LINAB/FEGABAB : photo, identité, club, catégorie, numéro."],
    ["Numéro de licence", "Identifiant unique LINAB-{année}-{5 chiffres}, séquence nationale automatique."],
    ["Validité", "Durée d'un an courant de l'émission à la date d'expiration inscrite au registre."],
    ["QR code", "Code imprimé sur la carte, renvoyant vers la carte publique vérifiable du joueur."],
    ["Carte publique", "Page /player/{id} consultable hors connexion authentifiée via le QR code."],
    ["Registre", "Historique complet des licences émises (numéro, expiration, club)."],
    ["Approuvé LINAB", "Statut préalable obligatoire : l'approbation du SG conditionne la délivrance."],
    ["Régénération PDF", "Réimpression de la carte à l'identique, réservée au Président."],
    ["Vice-Président", "Observateur national : mêmes vues, aucune délivrance possible."],
    ["Horodatage", "Traçabilité nominative et datée de chaque délivrance."],
  ],
}
