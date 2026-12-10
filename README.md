# Courtbook

Courtbook is a badminton scorebook. You keep a profile on this device, log singles and doubles matches, and publish a page other people can open.

![Courtbook scorebook with a logged match](docs/courtbook.png)

## Features

- Create a profile with your name, a public handle, and an optional club and city. The book stays in this browser, so opening it again on the same device brings that profile back.
- Log a singles or doubles match as best of 3.
- End a game at any score both sides agree on. The side ahead takes the game. A level score does not finish a game.
- Read wins, losses, streaks, and the full match list on your profile.
- Publish the profile. The share link is `/p/your-handle`. Publishing again updates that same link. Changing the handle removes the previous one.

## Tech stack

- [Next.js](https://nextjs.org/) (App Router) and React
- TypeScript
- Tailwind CSS
- Browser `localStorage` for your private scorebook
- A JSON file on the machine running the app for published profiles

No accounts, API keys, or paid services. Nothing in this repo needs a `.env` file.

## Run it

You need Node.js 22.

```bash
npm install
npm run dev
```

Open [http://localhost:43123](http://localhost:43123).

```bash
npm test
npm run lint
npm run typecheck
npm run build
npm start
```

`npm start` serves the production build on port 3000.

Matches live in this browser. The public copy is written to `data/profiles.json` on the machine running the server. That file is not committed. A host that throws the filesystem away between requests will not keep published profiles. Run it as a long-lived Node server when you want share links to last.

## Licence

[MIT](LICENSE)
