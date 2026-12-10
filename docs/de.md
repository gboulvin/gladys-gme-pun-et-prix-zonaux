# GME – PUN et prix zonaux

Stündliche italienische Strompreise (PUN und Marktzonen) vom GME, für indexierte Tarife.

## Installation

1. Öffnen Sie in Gladys **Integrationen** und dann den Store für externe Integrationen.
2. Suchen Sie **GME – PUN et prix zonaux** und klicken Sie auf **Installieren**.
3. Warten Sie, bis der Container gestartet ist: Die Integration erscheint in der Liste.

## Konfiguration

Öffnen Sie den Tab **Konfiguration**. Es ist kein Konto nötig; die Daten sind die vom GME veröffentlichten Day-Ahead-Preise (MGP) in EUR/MWh, angezeigt in EUR/kWh.

- **Marktzone**: Zone für den Sensor „Zonenpreis“ (NORD, CNOR, CSUD, SUD, CALA, SICI, SARD oder nur PUN).
- **Schwelle für niedrigen Preis**: EUR/kWh, unter der der Auslöser „PUN unter Schwelle“ feuert (0 deaktiviert ihn).
- **Aktualisierungsintervall**: wie oft die Preise aktualisiert werden (60 bis 3600 s).
- **Adresse der Preisquelle**: HTTPS-Adresse der Tagesdatei, `{date}` wird durch JJJJMMTT ersetzt. Nur ändern, wenn das GME die Datei verschiebt. Die Schaltfläche **Preisquelle testen** prüft sie.

## Nutzung

Fügen Sie das Gerät **GME – PUN** im Tab „Erkennung“ hinzu. Es hat vier Sensoren in EUR/kWh: aktueller PUN, Zonenpreis, Tagesmittel und PUN der nächsten Stunde. Die Stunden folgen der italienischen Zeit. Die Preise für morgen erscheinen meist gegen 13 Uhr italienischer Zeit.

## Szenen und Dashboards

- **Auslöser „PUN unter Schwelle“**: feuert, wenn der aktuelle PUN unter die Schwelle fällt; Filter Nacht (23-7 Uhr) oder Tag. Variablen: `period`, `price`, `hour`.
- **Auslöser „Preise für morgen veröffentlicht“**: feuert einmal, wenn die Preise für morgen erscheinen. Variablen: `min_price`, `max_price`, `average_price`.
- **Aktion „Preis aktualisieren und lesen“**: aktualisiert die Preise und liefert `pun_price`, `zone_price` und `hour` an die folgenden Aktionen.
- **Widget „PUN-Preise“**: PUN und Zonenpreis live, Tageskurve, günstigste und teuerste Stunde, Status von morgen und Aktualisieren-Schaltfläche.

## Grenzen

Nach einem Neustart kann der Auslöser „unter Schwelle“ einmal erneut feuern. Tage mit 23 oder 25 Stunden werden nicht besonders behandelt.

## Hilfe

Eine Frage oder ein Problem? Fragen Sie im [Gladys-Community-Forum](https://community.gladysassistant.com) oder eröffnen Sie ein Issue im [GitHub-Repository](https://github.com/gboulvin/gladys-gme-pun-et-prix-zonaux/issues).
