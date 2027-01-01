# Les notifications de Petite Fée

Un site fermé ne peut pas se réveiller tout seul. Ce mini-service garde **le prochain message** et l'envoie à l'heure dite aux téléphones abonnés. Il tient dans l'offre gratuite de Cloudflare.

[![Installer sur Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/lokmanel/Nour/tree/main/service)

1. Touchez le bouton, créez un compte Cloudflare gratuit si besoin, puis laissez les réglages proposés et validez.
2. Ouvrez l'adresse obtenue (elle finit par `.workers.dev`) et touchez « Copier l'adresse ».
3. Dans Petite Fée : Réglages, Notifications, collez l'adresse. Le second téléphone la reçoit tout seul.

Aucun code secret à gérer : le service fabrique ses clés à son premier démarrage et les garde.

## Ce qu'il voit

L'heure du prochain message, l'adresse technique des téléphones abonnés, et un texte chiffré qu'il ne peut pas lire : la clé reste dans le carnet des parents. Il n'accepte que les demandes venant du site de l'app (`ORIGINE` dans `wrangler.jsonc`).
