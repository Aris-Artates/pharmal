# PharmaL

Find out which pharmacy near you has a medicine, and what it costs there. PharmaL is an app for shoppers, a portal where pharmacies keep their own prices, and the API behind both. It is set in the Philippines.

**[Website](https://aris-artates.github.io/pharmal/)** · **[Try the app in your browser](https://aris-artates.github.io/pharmal/app/)** · **[Try the pharmacy portal](https://aris-artates.github.io/pharmal/portal/sign-in/)** · **[Download for Android](https://github.com/Aris-Artates/pharmal/releases/latest/download/pharmal.apk)**

<img src="docs/how-it-works.gif" width="400" height="500" alt="Someone searches for Biogesic, filters the pharmacies that have it and looks at them on a map. Then one of those pharmacies lowers its price, and the shopper sees the new one.">

This is a portfolio project. The pharmacies, their owners and every price are made up, so don’t count on them when you need medicine.

## What it does

For shoppers, without an account:

- Search by brand or generic name, misspelled or not. Biogesic finds every paracetamol.
- See the nearest or the cheapest first, with the price per tablet and how long ago the pharmacy checked it.
- Filter by type, distance, price and pharmacy, and compare what is left on a map.

For pharmacies:

- Change a price, press Enter, and you are on the next one. Every change can be undone, and a likely slip gets a question back.
- Keep track of stock, and of prices that nobody has checked for a month.
- Put each branch on the map at its front door, and go live when it is ready.

## How it is built

```mermaid
flowchart LR
  app["Shopper app<br>Expo, React Native"] --> contracts
  portal["Pharmacy portal<br>Next.js"] --> contracts
  contracts["Shared contract<br>Zod schemas and client"] --> api["API<br>NestJS"]
  api --> db[("PostgreSQL<br>PostGIS")]
  contracts -. "public demo" .-> demo["The same rules<br>in the browser"]
```

All of it is TypeScript, in one repository:

| Folder               | What it holds                                                                |
| -------------------- | ---------------------------------------------------------------------------- |
| `apps/mobile`        | Shopper app for Android, iPhone and the web                                  |
| `apps/web`           | Landing page and pharmacy portal, built to plain files                       |
| `apps/api`           | API, with sign-in by Better Auth and queries by Drizzle                      |
| `packages/contracts` | What the API accepts and returns, and the client that both apps call it with |
| `packages/db`        | Database schema, sample data and the local database                          |
| `packages/demo`      | Does the API’s job on the visitor’s own device, for the public demo          |
| `packages/matching`  | Matches typed names to medicines, including brands and misspellings          |
| `packages/map`       | The map that both apps show                                                  |
| `packages/sample`    | The made-up pharmacies                                                       |

Some choices worth a look:

- **The database keeps pharmacies apart, not the code.** Each portal request says which pharmacy it is for, and PostgreSQL’s row-level security hides every other pharmacy’s rows, even from a query that forgets to. See section 5 of [`schema.sql`](packages/db/schema.sql).
- **The demo behaves like the real thing.** GitHub Pages can’t run a server, so there the apps talk to `packages/demo` instead. [The same tests](apps/api/test/behaviour.test.ts) run against that and the real API.
- **Suggestions don’t wait for the network.** The app downloads the medicine names once and matches them on the device.
- **A script makes the film above.** [`film.ts`](scripts/film/film.ts) uses the real app and portal in a browser whose clock it controls, moves a camera between them, and saves every frame. When the design changes, it films it again.

## Run it yourself

You need [Node.js](https://nodejs.org) 24.3 or later. The database comes with it, so there is nothing else to install and nothing to configure.

```sh
npm install
npm run dev
```

The first start creates the database, so give it a minute or two. Then open:

| What            | Where                                |
| --------------- | ------------------------------------ |
| Landing page    | http://localhost:3000                |
| Shopper app     | http://localhost:8081                |
| Pharmacy portal | http://localhost:3000/portal/sign-in |
| API             | http://localhost:4000/api/cities     |

| Command              | What it does                                                               |
| -------------------- | -------------------------------------------------------------------------- |
| `npm test`           | Runs the tests of the code, the API and the database, on throwaway data    |
| `npm run site:build` | Builds the public demo into `site/`                                        |
| `npm run site:serve` | Shows that build at http://localhost:4173/pharmal/                         |
| `npm run test:e2e`   | Tries that build in Chrome, on a computer screen and a phone’s             |
| `npm run typecheck`  | Checks types in every folder                                               |
| `npm run lint`       | Looks for likely mistakes                                                  |
| `npm run format`     | Formats the code                                                           |
| `npm run db:reset`   | Deletes the local database; the next start makes a new one. Stop dev first |

### Publishing

GitHub does it. Every push to `main` is checked and then goes to the website. A tag such as `v1.0.1` also builds the Android app, tries it on an emulator and adds it to the releases, signed with the key that [`android-key.ts`](scripts/android-key.ts) made.

A live site with the real API needs these settings:

| Setting               | For | Meaning                                                |
| --------------------- | --- | ------------------------------------------------------ |
| `DATABASE_URL`        | API | PostgreSQL address, signing in as `pharmal_api`        |
| `AUTH_SECRET`         | API | 32 or more random characters                           |
| `PORTAL_URL`          | API | The portal’s address                                   |
| `EXPO_PUBLIC_API_URL` | App | The API’s address without `/api`, set when building it |

Signing in without a password works only while the database is on your own computer, or in the demo.

## Credits

PharmaL is a collaboration between [Aris-Artates](https://github.com/Aris-Artates) and [f1shest](https://github.com/f1shest) (chienlie20xx@gmail.com).

- Maps by [OpenFreeMap](https://openfreemap.org), with data from [OpenStreetMap](https://www.openstreetmap.org/copyright).
- The typeface is [Atkinson Hyperlegible Next](https://www.brailleinstitute.org/freefont/) by the Braille Institute, under the [Open Font License](apps/mobile/assets/fonts/OFL.txt). The headlines of the website are in [Passion One](https://fonts.google.com/specimen/Passion+One) by Fontstage, under [the same licence](apps/web/src/app/fonts/OFL-headline.txt). Neither has a peso sign, so [a script](scripts/add-peso-sign.py) drew one from the P of each.
- The medicines are real and their brand names belong to their makers, who have nothing to do with this project. The ones at Duterteh Drugstore are the exception: Cocainol, Shabuprofen and the rest are a joke about ordinary medicine.
