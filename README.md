# V4V Music Player

Stream sats to artists while you listen. Value for Value music playback with Lightning payments.

**Live demo**: [music.maximumsats.com](https://music.maximumsats.com)

## Features

- **Stream sats** — Automatically pay 1 sat/min to artists while listening (toggle on/off)
- **Boost** — One-time tips: 10, 100, or 1,000 sats
- **Value splits** — Distribute payments across multiple recipients by percentage
- **Lightning Address** — Pay any Lightning Address via LNURL-pay
- **Custom tracks** — Add your own tracks with audio URL and Lightning Address
- **WebLN** — Works with Alby and any WebLN-compatible wallet
- **Zero dependencies** — Single-file Cloudflare Worker, $0 hosting

## How It Works

1. Connect your Alby (or WebLN) wallet
2. Add tracks with the artist's Lightning Address
3. Play music and enable streaming to auto-pay while listening
4. Hit the Boost button for one-time tips

Payments are sent via LNURL-pay through the artist's Lightning Address. Value splits let you distribute payments to multiple recipients (artist, producer, label) by percentage.

## Architecture

```
Browser (HTML5 Audio + WebLN)
  ├── Audio playback (native HTML5)
  ├── Payment streaming (1 sat/min via setInterval)
  └── Boost payments (on-demand)

CF Worker (/lnurlp proxy)
  ├── Lightning Address → LNURL-pay resolution
  └── Invoice fetching (CORS-safe proxy)
```

Single `index.js` file serves both the HTML frontend and the LNURL proxy API. No build step, no npm, no framework.

## Deploy Your Own

```bash
# Clone
git clone https://github.com/joelklabo/v4v-music-player
cd v4v-music-player

# Deploy to Cloudflare Workers
npx wrangler deploy
```

Edit `wrangler.toml` to change the custom domain route.

## Value Splits

When adding a track, you can specify multiple recipients:

```
Producer,producer@getalby.com,30
Artist,artist@getalby.com,50
Label,label@getalby.com,20
```

Splits are normalized to sum to 100%. Each recipient receives their proportion of every stream payment and boost.

## Tech Stack

- HTML5 Audio API for playback
- WebLN for Lightning wallet interaction
- LNURL-pay for Lightning Address payments
- Cloudflare Workers for hosting and CORS proxy
- No external JavaScript dependencies

## License

MIT
