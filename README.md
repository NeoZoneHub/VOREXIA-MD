```{=html}
<p align="center">
```
`<img src="https://img.shields.io/badge/V%C3%98R%CE%9EXIA-WhatsApp%20Automation-111827?style=for-the-badge&logo=whatsapp&logoColor=25D366" alt="VØRΞXIA — WhatsApp Automation">`{=html}
```{=html}
</p>
```
```{=html}
<h1 align="center">
```
VØRΞXIA
```{=html}
</h1>
```
```{=html}
<p align="center">
```
`<strong>`{=html}Bot WhatsApp multifonctionnel, modulaire et
évolutif`</strong>`{=html}`<br>`{=html} Automatisez vos conversations,
administrez vos communautés et développez vos propres fonctionnalités.
```{=html}
</p>
```
```{=html}
<p align="center">
```
`<img src="https://img.shields.io/badge/Node.js-%3E%3D%2018.17.0-339933?style=flat-square&logo=nodedotjs&logoColor=white" alt="Node.js 18.17+">`{=html}
`<img src="https://img.shields.io/badge/WhatsApp-Baileys-25D366?style=flat-square&logo=whatsapp&logoColor=white" alt="WhatsApp Baileys">`{=html}
`<img src="https://img.shields.io/badge/License-MIT-blue?style=flat-square" alt="Licence MIT">`{=html}
```{=html}
</p>
```

------------------------------------------------------------------------

## Présentation

**VØRΞXIA** est un bot WhatsApp développé par **DIGITAL CREW 243**. Il
fournit une base logicielle ouverte, structurée et extensible permettant
de concevoir un assistant WhatsApp adapté à différents cas d'usage.

Son architecture modulaire couvre la gestion des conversations privées
et des groupes, les chaînes WhatsApp (*Newsletters*), les commandes
personnalisées, les automatisations, les hooks, les permissions ainsi
que plusieurs outils intégrés.

VØRΞXIA s'adresse aussi bien aux développeurs souhaitant créer leurs
propres fonctionnalités qu'aux administrateurs qui veulent automatiser
certaines tâches et centraliser la gestion de leurs communautés.

## Fonctionnalités

### Messages et système de commandes

-   Architecture de commandes modulaire : une commande par fichier
    JavaScript.
-   Préfixe configurable, avec `.` comme préfixe par défaut.
-   Alias personnalisables pour les commandes.
-   Gestion des rôles et des autorisations : propriétaire, sudoers et
    utilisateurs bloqués.
-   Modes de fonctionnement public et privé.
-   Gestion centralisée des erreurs et retours explicites.

### Administration des groupes

-   Messages de bienvenue configurables à l'arrivée d'un membre.
-   Messages de départ automatiques.
-   Mise en cache des métadonnées des groupes.
-   Résolution des identifiants `@lid` lorsque les informations
    nécessaires sont disponibles.
-   Prise en charge des mentions de membres.

### Chaînes WhatsApp (Newsletters)

-   Suivi des chaînes configurées.
-   Envoi de messages et de médias vers les chaînes.
-   Programmation de publications à une date et une heure définies.
-   Prise en charge de différents formats : images, vidéos, fichiers
    audio et documents.

### Hooks et traitement des messages

-   Exécution de scripts avant le traitement des commandes.
-   Possibilité d'intercepter un message et d'indiquer qu'il a déjà été
    traité.
-   Point d'extension adapté aux journaux, filtres et traitements
    transverses.

### Automatisation et planification

-   Planificateur intégré pour vérifier les publications en attente
    toutes les 60 secondes.
-   Possibilité de déclencher l'envoi d'une publication sans attendre
    son échéance.
-   Mise en cache des publications envoyées afin de limiter les
    doublons.

### Assistant IA

-   Activation et désactivation à la demande.
-   Déclenchement des réponses à partir d'un mot-clé configurable.
-   Indicateur de saisie pendant la préparation d'une réponse.

### Sécurité et contrôle d'accès

-   Propriétaire principal défini à partir d'un numéro.
-   Gestion des sudoers et de leurs autorisations.
-   Contrôle d'accès selon le mode public ou privé.
-   Gestion des reconnexions de la session WhatsApp.

### Outils intégrés

-   Recherche et téléchargement d'applications Android au moyen de
    commandes dédiées.
-   Vérification de connexions TLS et de paramètres SNI.
-   Récupération de listes de SNI publics.
-   Recherche d'informations sur les mangas.
-   Outils liés aux stickers, aux médias et aux téléchargements.

> La disponibilité de chaque outil dépend de son implémentation, de ses
> dépendances et des services externes auxquels il fait appel.

## Architecture du projet

``` text
VOREXIA-MD/
├── index.js                 # Point d’entrée : connexion, planificateur et gestionnaire
├── commands/                # Commandes : un module JavaScript par commande
│   ├── menu.js
│   ├── sni.js
│   ├── getsni.js
│   ├── manga.js
│   ├── apk.js
│   └── ...
├── hooks/                   # Modules exécutés avant le traitement des commandes
│   ├── loader.js
│   └── viewonce.js
├── data/                    # Configuration et données persistantes au format JSON
│   ├── projects.json
│   ├── bot-config.json
│   ├── aliases.json
│   ├── sudo.json
│   ├── welcome.json
│   ├── ia-state.json
│   └── sent_cache.json
├── sessionData/             # Données de session WhatsApp générées à l’exécution
├── temp/                    # Fichiers temporaires
└── package.json             # Métadonnées et dépendances du projet
```

## Installation

### Prérequis

-   **Node.js** version `18.17.0` ou supérieure.
-   **npm** ou **pnpm**.
-   Un compte WhatsApp. L'utilisation d'un numéro dédié est recommandée.

### 1. Cloner le dépôt

``` bash
git clone https://github.com/NeoZoneHub/VOREXIA-MD.git
cd VOREXIA-MD
```

### 2. Installer les dépendances

Avec npm :

``` bash
npm install
```

Ou avec pnpm :

``` bash
pnpm install
```

### 3. Démarrer le bot

``` bash
npm start
```

### 4. Associer le compte WhatsApp

Lors du premier démarrage, suivez les instructions affichées dans le
terminal pour associer votre compte.

Sur WhatsApp :

1.  Ouvrez **Appareils connectés**.
2.  Sélectionnez **Associer un appareil**.
3.  Choisissez l'association à l'aide d'un numéro de téléphone, si cette
    option est proposée.
4.  Saisissez le code d'association affiché par le bot.

Conservez les données de session générées : elles permettent au bot de
retrouver son authentification lors des prochains démarrages.

## Développer une commande

Le système charge automatiquement les commandes présentes dans le
répertoire `commands/` au démarrage.

Pour ajouter une commande, créez par exemple le fichier
`commands/ping.js` :

``` js
export const meta = {
    name: 'ping',
    description: 'Vérifie la disponibilité du bot',
    usage: '.ping',
    category: 'Général'
};

export default async function(
    sock,
    from,
    args,
    sender,
    isGroup,
    isNewsletter,
    messages,
    commands
) {
    await sock.sendMessage(from, {
        text: '🏓 Pong !'
    });
}
```

La propriété `meta` décrit la commande et permet au système de
l'identifier. La fonction exportée par défaut contient son traitement.

Après avoir créé ou modifié une commande, redémarrez le bot si le
chargeur ne prend pas en charge le rechargement à chaud.

## Développer un hook

Les hooks sont placés dans `hooks/`. Chaque module doit exposer une
fonction `execute(context)` compatible avec le chargeur du projet.

Un hook peut analyser ou traiter un message avant que le gestionnaire
principal ne poursuive son exécution. Lorsqu'un hook retourne `true`, le
message est considéré comme traité et n'est pas transmis aux étapes
suivantes.

Utilisez les hooks pour les traitements transverses, par exemple la
journalisation, le filtrage ou certaines automatisations.

## Configuration

La configuration du bot est principalement organisée dans le répertoire
`data/`.

  Fichier             Rôle
  ------------------- -------------------------------------------------
  `bot-config.json`   Mode de fonctionnement et préfixe des commandes
  `aliases.json`      Alias associés aux commandes
  `sudo.json`         Utilisateurs sudoers et permissions
  `welcome.json`      Messages de bienvenue et de départ par groupe
  `ia-state.json`     État de l'assistant IA
  `projects.json`     Publications programmées vers les chaînes
  `sent_cache.json`   Cache des publications déjà envoyées

**Conseil :** effectuez une sauvegarde du répertoire `data/` avant toute
modification importante. Vérifiez également la syntaxe JSON après chaque
édition.

## Quelques commandes disponibles

  -----------------------------------------------------------------------
  Commande                            Description
  ----------------------------------- -----------------------------------
  `.menu`                             Affiche le menu des commandes
                                      disponibles

  `.sni <domaine> [ip]`               Effectue un test lié à une
                                      connexion TLS/SNI

  `.getsni`                           Récupère une liste de SNI publics

  `.manga <nom>`                      Recherche des informations sur un
                                      manga

  `.apk <nom_ou_package>`             Recherche une application Android à
                                      partir de son nom ou de son
                                      identifiant
  -----------------------------------------------------------------------

La liste exacte des commandes dépend des modules présents dans
`commands/`.

## Sécurité et recommandations

-   **Ne publiez jamais `sessionData/`.** Ce répertoire contient des
    données d'authentification permettant de retrouver la session
    WhatsApp.
-   Ne partagez pas de jetons, clés API, mots de passe ou autres
    informations confidentielles.
-   Utilisez de préférence un numéro dédié au bot.
-   Réservez les commandes sensibles au propriétaire et aux utilisateurs
    autorisés.
-   Sauvegardez régulièrement `data/` et conservez les sauvegardes dans
    un emplacement privé.
-   Vérifiez les dépendances et les sources des modules ajoutés au
    projet.
-   Respectez les conditions d'utilisation de WhatsApp ainsi que la
    législation applicable.

## Avertissement

VØRΞXIA s'appuie sur une bibliothèque WhatsApp non officielle,
**`@whiskeysockets/baileys`**.

L'utilisation de clients non officiels peut entraîner des restrictions
ou la suspension du compte WhatsApp associé. Le fonctionnement du projet
dépend également des évolutions des services WhatsApp et de ses
dépendances.

**L'utilisation de VØRΞXIA relève de votre responsabilité.** Aucune
garantie de disponibilité permanente ou d'absence de restriction de
compte ne peut être fournie.

## Contribution

Les contributions et améliorations sont les bienvenues.

1.  Effectuez un *fork* du dépôt.

2.  Créez une branche dédiée :

    ``` bash
    git checkout -b feature/ma-fonctionnalite
    ```

3.  Implémentez et testez vos modifications.

4.  Créez un commit clair :

    ``` bash
    git commit -m "feat: ajouter ma fonctionnalité"
    ```

5.  Envoyez votre branche vers votre fork :

    ``` bash
    git push origin feature/ma-fonctionnalite
    ```

6.  Ouvrez une *Pull Request* en décrivant les changements apportés.

## Crédits

**VØRΞXIA** est développé par **DIGITAL CREW 243**.

*Innovate · Automate · Simplify*

**VØRΞXIA \| YOUR DIGITAL ASSISTANT**

## Licence

Ce projet est distribué sous licence **MIT**. Consultez le fichier
`LICENSE` du dépôt pour connaître les conditions applicables.

------------------------------------------------------------------------

```{=html}
<p align="center">
```
`<strong>`{=html}⚡ VØRΞXIA --- Votre base, vos règles, votre bot.
⚡`</strong>`{=html}`<br>`{=html} `<sub>`{=html}Construit pour évoluer.
Conçu pour durer.`</sub>`{=html}
```{=html}
</p>
```
