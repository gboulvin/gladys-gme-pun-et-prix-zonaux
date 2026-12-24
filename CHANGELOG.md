# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-10

### Added

- First version of the GME – PUN et prix zonaux integration (cloud, Italy): the **GME – PUN** device with four EUR/kWh sensors (current PUN, zone price, daily average, next hour), read from the GME day-ahead market (MGP) prices.
- Scene triggers "PUN below threshold" (night/day filter) and "Tomorrow prices published", scene action "Refresh and read the price", and the "PUN prices" dashboard widget.
- Configuration: market zone, low price threshold, refresh interval and price source address, with a "Test the price source" button.
- Manifest, messages, widget and documentation in English, French, German and Spanish.

### Changed

- `@gladysassistant/integration-sdk` checked: already at the latest version (0.16.1).

### Removed

- The template's demo devices, weather example, demo scene entries and widget.

[Unreleased]: https://github.com/gboulvin/gladys-gme-pun-et-prix-zonaux/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-gme-pun-et-prix-zonaux/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-gme-pun-et-prix-zonaux/releases/tag/v1.1.0
