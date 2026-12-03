# 0001 — Durée de conservation des demandes de devis

- **Statut** : accepté
- **Date** : 2026-12-02
- **Ticket** : SST-22

## Contexte

Le formulaire de devis collecte des données personnelles : nom, société,
téléphone, email et message, avec le consentement RGPD du visiteur. Le RGPD
impose une durée de conservation limitée et connue à l'avance.

Pour des prospects, la CNIL recommande de conserver les données **3 ans à
compter du dernier contact** venant du prospect.

## Décision

1. **Une demande de devis est conservée 3 ans à compter de sa date de création**
   (`created_at`). La demande elle-même est le dernier contact du prospect.
2. Passé ce délai, la demande est **supprimée** : la ligne entière de
   `quote_requests`, pas seulement les champs personnels.
3. Si la demande aboutit à une relation commerciale (commande, client), les
   données relèvent alors d'autres règles (gestion client, obligations
   comptables), hors du périmètre de ce document.
4. La date de création sert aussi de **preuve de la date du consentement**
   (cahier des charges) : elle est conservée tant que la demande l'est.

### Données qui ne sont pas conservées

- **Adresse IP** : utilisée seulement pour limiter les envois (5 demandes par
  visiteur toutes les 10 minutes). Elle reste dans la mémoire de l'API au plus
  10 minutes et n'est jamais enregistrée en base ni dans les logs.
- **Champ piège `website`** (anti-spam) : jamais enregistré. Une demande où il
  est rempli est ignorée.
- **Logs de l'API** : ils ne contiennent ni nom ni email ; seulement le numéro
  de la demande en cas d'échec d'envoi d'email.

## Conséquences

- **À faire (ticket à créer)** : suppression automatique des demandes de plus
  de 3 ans, par exemple une tâche planifiée quotidienne (`@nestjs/schedule`)
  qui supprime `quote_requests` où `created_at < now() - 3 ans`. L'index sur
  `created_at` existe déjà. Tant que cette tâche n'existe pas, la purge doit
  être faite à la main.
- **Les emails** envoyés à SST contiennent aussi ces données : la boîte de SST
  doit suivre la même durée de conservation (purge manuelle ou règle de la
  messagerie).
- **La page `/confidentialite`** (SST-25) indique cette durée de 3 ans, la
  finalité (répondre à la demande de devis), les destinataires et comment
  exercer ses droits. Toute modification de cette décision doit y être reportée.

## Note technique liée : l'IP du visiteur

Le formulaire passe par le serveur Next, qui transmet l'IP du visiteur à l'API
(en-têtes `X-Client-IP` + `X-Internal-Token`). Next lit cette IP dans
`X-Forwarded-For`. En production, **l'hébergeur placé devant Next doit
écraser cet en-tête** (c'est le cas de Vercel ou d'un Nginx bien configuré).
Sinon, un robot pourrait envoyer un faux `X-Forwarded-For` pour contourner la
limite.
