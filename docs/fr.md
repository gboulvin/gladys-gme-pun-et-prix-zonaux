# GME – PUN et prix zonaux

Prix horaires de l'électricité italienne (PUN et zones de marché) du GME, pour les offres indexées.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes.
2. Cherchez **GME – PUN et prix zonaux** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur : l'intégration apparaît dans la liste.

## Configuration

Ouvrez l'onglet **Configuration**. Aucun compte n'est nécessaire ; les données sont les prix du marché J-1 (MGP) publiés par le GME, en EUR/MWh et affichés en EUR/kWh.

- **Zone de marché** : zone qui alimente le capteur « Prix de zone » (NORD, CNOR, CSUD, SUD, CALA, SICI, SARD, ou PUN seul).
- **Seuil de prix bas** : EUR/kWh sous lequel le déclencheur « PUN sous le seuil » part (0 le désactive).
- **Intervalle de rafraîchissement** : fréquence de mise à jour des prix (60 à 3600 s).
- **Adresse de la source des prix** : adresse HTTPS du fichier du jour, `{date}` étant remplacé par AAAAMMJJ. À changer seulement si le GME déplace le fichier. Le bouton **Tester la source de prix** la vérifie.

## Utilisation

Ajoutez l'appareil **GME – PUN** depuis l'onglet de découverte. Il a quatre capteurs en EUR/kWh : PUN actuel, prix de zone, moyenne du jour et PUN de l'heure suivante. Les heures suivent l'heure italienne. Les prix de demain sont en général publiés vers 13 h, heure italienne.

## Scènes et tableaux de bord

- **Déclencheur « PUN sous le seuil »** : part quand le PUN actuel passe sous le seuil ; filtre nuit (23 h-7 h) ou jour. Variables : `period`, `price`, `hour`.
- **Déclencheur « Prix de demain publiés »** : part une fois quand les prix de demain apparaissent. Variables : `min_price`, `max_price`, `average_price`.
- **Action « Actualiser et lire le prix »** : actualise les prix et renvoie `pun_price`, `zone_price` et `hour` aux actions suivantes.
- **Widget « Prix PUN »** : PUN et prix de zone en direct, courbe du jour, heures la moins et la plus chère, état de demain et bouton d'actualisation.

## Limites

Après un redémarrage, le déclencheur « sous le seuil » peut repartir une fois. Les jours à 23 ou 25 heures n'ont pas de traitement particulier.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-gme-pun-et-prix-zonaux/issues).
