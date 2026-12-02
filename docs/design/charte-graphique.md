# Charte graphique SST — page d'accueil (SST-23)

Maquette validée : `docs/design/maquette-accueil.html` (référence visuelle).
Lien de la maquette interactive : https://claude.ai/artifact/PToNiyhH9URskMdfkdJBGt

## Style
Propre, sérieux, professionnel. Bleu marine + doré, repris du logo. Fond clair, cartes blanches.
Pas de dégradés, pas d'emoji. Mobile-first.

## Couleurs (design tokens à déclarer dans Tailwind v4, via @theme dans globals.css)

| Token | Valeur | Usage |
|---|---|---|
| `navy` | `#0B2540` | Accroche (hero), bloc devis, textes forts |
| `navy-900` | `#071A2E` | Pied de page |
| `navy-700` | `#163A5F` | Fond des emplacements d'image sur marine |
| `gold` | `#C9A04E` | Boutons principaux (texte `navy` dessus), bordures d'accent |
| `gold-light` | `#D8B46A` | Petits titres sur fond marine, cadre de la photo |
| `gold-dark` | `#8A6420` | Petits textes dorés et icônes sur fond clair (contraste AA) |
| `ink` | `#0F1B2A` | Texte principal |
| `muted` | `#4A5868` | Texte secondaire |
| `bg` | `#F5F6F4` | Fond de page |
| `line` | `#E2E6EA` | Bordures des cartes |
| `on-navy` | `#C9D6E3` | Texte secondaire sur fond marine |

Règle d'accessibilité : jamais de doré clair (`gold`, `gold-light`) pour du petit texte sur fond blanc → utiliser `gold-dark`.

## Typographie
- Titres : **Saira** (600, 700) — proche des lettres du logo
- Texte : **Inter** (400, 500, 600)
- Chargées avec `next/font/google` (pas de lien Google Fonts dans le HTML)

## Composants
- Bouton principal : fond `gold`, texte `navy`, gras, `rounded-lg`, padding 15×26
- Bouton secondaire : contour `#5B7590` sur marine (ou `navy` sur clair), texte blanc / navy
- Carte : fond blanc, bordure `line`, `rounded-xl` ; cartes « activités » avec bordure haute 4px `gold`
- Petit titre de section : majuscules, espacement 0.1em, 13px, `gold-dark` (sur clair) ou `gold-light` (sur marine)

## Structure de la page d'accueil (dans l'ordre)
1. **En-tête** blanc (commun à tout le site → layout) : logo à gauche, menu (Activités, Catalogue, Réalisations, Contact), bouton « Demander un devis » → `/devis`. Menu burger sur mobile.
2. **Accroche** sur fond marine : petit titre « Trading de métaux depuis le Maroc », H1 « Ferraille recyclée et acier, du Maroc vers le monde entier. », texte, boutons « Demander un devis » et « Voir le catalogue », photo du port à droite (cadre doré).
3. **Bandeau engagements** (fond blanc) : Qualité contrôlée · Trading international · Un interlocuteur dédié.
4. **Nos activités** : 3 cartes — Ferraille recyclée · Tôles et bobines · Négociation pour usines.
5. **Catalogue** : les catégories **lues depuis l'API** (`GET /categories`), lien vers `/catalogue`.
6. **Comment ça marche** : 3 étapes numérotées (01, 02, 03).
7. **Réalisations** : 3 cartes avec emplacements `[PHOTO]`, `[CLIENT ou PROJET]` (en attente de vraies données).
8. **Groupe SST** : encart « Une marque du groupe SST : SnapCool ».
9. **Appel au devis** sur fond marine : « Un projet ? Parlons-en. » + boutons devis et WhatsApp (`[NUMÉRO WHATSAPP]` à fournir).
10. **Pied de page** marine (commun → layout) : coordonnées `[À FOURNIR]`, liens mentions légales et confidentialité.

## Images
- `apps/web/public/images/logo-sst.png` : logo (fond blanc)
- `apps/web/public/images/hero-port.png` : photo de l'accroche (grappin + cargo)
- Afficher avec `next/image` (optimisation automatique : taille, format, chargement différé)
- Texte alternatif (`alt`) obligatoire

## Contenus à ne pas inventer
Chiffres, délai de devis, références clients, coordonnées : garder des emplacements `[ENTRE CROCHETS]`.
