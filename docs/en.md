# GME – PUN et prix zonaux

Hourly Italian electricity prices (PUN and market zones) from the GME, for indexed tariffs.

## Installation

1. In Gladys, open **Integrations**, then the external integrations store.
2. Search for **GME – PUN et prix zonaux** and click **Install**.
3. Wait for the container to start: the integration shows up in the list.

## Configuration

Open the **Configuration** tab. No account is needed; the data are the day-ahead market prices (MGP) published by the GME, in EUR/MWh and shown in EUR/kWh.

- **Market zone**: zone feeding the "Zone price" sensor (NORD, CNOR, CSUD, SUD, CALA, SICI, SARD, or PUN only).
- **Low price threshold**: EUR/kWh under which the "PUN below threshold" trigger fires (0 disables it).
- **Refresh interval**: how often prices are refreshed (60 to 3600 s).
- **Price source address**: HTTPS address of the daily file, `{date}` being replaced with YYYYMMDD. Change it only if the GME moves the file. The **Test the price source** button checks it.

## Usage

Add the **GME – PUN** device from the discovery tab. It has four sensors in EUR/kWh: current PUN, zone price, PUN average of the day and PUN of the next hour. Hours follow Italian time. Tomorrow's prices are usually published around 13:00 Italian time.

## Scenes and dashboards

- **Trigger "PUN below threshold"**: fires when the current PUN goes below the threshold; filter on night (23:00-07:00) or day. Variables: `period`, `price`, `hour`.
- **Trigger "Tomorrow prices published"**: fires once when tomorrow's prices appear. Variables: `min_price`, `max_price`, `average_price`.
- **Action "Refresh and read the price"**: refreshes the prices and returns `pun_price`, `zone_price` and `hour` to the following actions.
- **Widget "PUN prices"**: live PUN and zone price, curve of the day, cheapest and priciest hours, tomorrow status and a refresh button.

## Limits

After a restart, the "below threshold" trigger can fire again once. Days with 23 or 25 hours get no special handling.

## Help

A question or a problem? Ask on the [Gladys community forum](https://community.gladysassistant.com) or open an issue on the [GitHub repository](https://github.com/gboulvin/gladys-gme-pun-et-prix-zonaux/issues).
