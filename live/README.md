# OpenCities live

A small server that lets people who roam the same map see each other's avatars and send an emoji. It runs on Cloudflare's free plan, with [PartyServer](https://github.com/cloudflare/partykit) and Durable Objects.

- **One room for each map**, such as `us/new-york`, for up to 50 people, so friends in the same city always meet. Whoever comes next roams alone until someone leaves.
- **Private rooms.** Someone who chooses Private gets a room of their own, such as `us/new-york~0k3n8s2d9f4g7h1j`. Its code is 16 random letters and digits, made in the browser. Its owner comes in with a secret code that the browser keeps, and the room's name is made from that code, so the name alone opens nothing. Each press of Invite makes a link that lets new people in for 10 minutes, and anybody in the room can make one. Whoever came in can stay, and gets random digits to come back with for 12 hours, on the next map too. The room's door keeps only those random digits and when they were made. A private room has the same limits, and it is never counted or listed.
- **Shared rides.** One person asks for a ride or offers one, and the other must say yes within 30 seconds. They must be within 80 meters, and there must be a free seat. Either can end it at any time. When the driver changes to another ride, everybody who has a seat on it stays, and on foot nobody does. When the driver goes on to the next map, the riders are told which, and a random ticket that only they hold seats them together again there.
- **At most 2 avatars from one browser**, on all maps together. Each browser makes a random id the first time it connects, keeps it on the device and sends it along. So a whole classroom on one Wi-Fi gets in.
- **At most 100 people from one internet address**, on all maps together, and 60 joins a minute. This only stops a flood, because anyone can make up a new id. A browser that sends no id is counted with its address only.
- **What it passes on:** an avatar, a spot in the 3D city, how someone gets around, whose ride they are on, the number of a name from a fixed list, and one emoji from another. `src/rules.ts` checks every message. Nothing anyone typed can get through. Keep it that way.
- **How many people are there:** a plain request to `/` answers with a number for each map that has people. The maps report to one counter, and the site asks it through `/api/here`, which everybody shares for 30 seconds.
- **What it keeps:** someone's last spot stays with their connection, and is gone when they leave. To count the people from one address, it keeps random ids under a short code made from the address, which hundreds of addresses share, and deletes them when they leave. It counts the avatars of one browser the same way, under a code made from the id that the browser sent. The id itself is kept nowhere, and it never goes on to the room or to other people. It also keeps how many people are on each map, which is only a number.
- **When it is down or over its daily limit,** the site works as usual, without other people.

## Run it

`npm run live` starts it at `ws://localhost:8787`. Start the site beside it with `NEXT_PUBLIC_LIVE_URL=ws://localhost:8787 npm run dev`, and open a city in two windows. `npm run crowd -w opencities-live -- us/new-york 11` adds 11 pretend people.

## Use it on your own site

It is off until you set it up, so forks connect to nothing.

1. Put your site's address in `ORIGINS` in `wrangler.jsonc`.
2. Run `npx wrangler login`, then `npm run deploy -w opencities-live`.
3. Set `NEXT_PUBLIC_LIVE_URL` to the address it prints, starting with `wss://`, and build the site again.

On opencities.dev, `.github/workflows/deploy-live.yml` tests and deploys it whenever it changes on `main`.

To turn it off, remove that variable and build again.
