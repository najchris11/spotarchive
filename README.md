# SpotArchive

A tool to archive and visualize your Spotify library. It downloads your saved tracks, albums, playlists, followed artists, top items, and recently played history via the Spotify API, then provides a web-based viewer to browse everything locally.

## Features

- **Archive** your full Spotify library to local JSON files
  - Saved tracks, saved albums, playlists (with full track listings)
  - Followed artists, top artists/tracks, recently played
  - Profile info
- **Visualize** your library with a local web app
  - Browse tracks, albums, and playlists
  - Search and filter across your library
  - Album variant merging (deluxe/remastered/etc. grouped together)
  - Track-to-playlist cross-referencing

## Spotify API Notice

Spotify periodically updates their Web API, including deprecating endpoints and changing scopes or rate limits. If you encounter unexpected errors, check the [Spotify Web API documentation](https://developer.spotify.com/documentation/web-api) for the latest changes.

## Setup

1. **Create a Spotify App:**
   - Go to the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard/).
   - Log in and click "Create App".
   - In the app settings, add a **Redirect URI**: `http://127.0.0.1:8888/callback`
   - Save the settings.

2. **Get Credentials:**
   - Copy the **Client ID** and **Client Secret** from your app dashboard.

3. **Configure Environment:**
   - Copy `.env.example` to `.env` and fill in your credentials:

     ```env
     SPOTIFY_CLIENT_ID=your_client_id_here
     SPOTIFY_CLIENT_SECRET=your_client_secret_here
     SPOTIFY_REDIRECT_URI=http://127.0.0.1:8888/callback
     ```

4. **Install Dependencies:**

   ```bash
   npm install
   cd web && npm install
   ```

## Usage

### Archiving Your Data

```bash
npm run archive
```

On the first run, the tool will print an authorization URL. Open it in your browser, authorize the app, then copy the `code` parameter from the redirect URL and paste it into the console. On subsequent runs, tokens are reused automatically from `.spotify_tokens.json`.

Your raw data is saved to the `data/` directory:

| File | Contents |
| ---- | -------- |
| `profile.json` | Your profile info |
| `saved_tracks.json` | All liked songs |
| `saved_albums.json` | All saved albums |
| `playlists_meta.json` | Playlist metadata |
| `playlists/*.json` | Full track listing per playlist |
| `top_artists.json` | Your top artists |
| `top_tracks.json` | Your top tracks |
| `followed_artists.json` | Artists you follow |
| `recently_played.json` | Last 50 played tracks (API limit) |

### Viewing Your Library

Start the development server (this preprocesses the data and launches the web app):

```bash
npm run dev
```

Or build for production:

```bash
npm run build
```

The preprocessor (`npm run prepare-data`) strips large fields like `available_markets` from the raw data and outputs lean JSON files to `web/public/data/`, reducing the dataset from ~30MB+ down to ~4MB.

## Troubleshooting

- **401 errors:** Delete `.spotify_tokens.json` and re-run `npm run archive` to re-authenticate.
- **Rate limiting:** The tool handles 429 responses automatically with retry delays.
- **Missing data:** Some endpoints require specific OAuth scopes. If data is missing, delete `.spotify_tokens.json` and re-authorize to ensure all scopes are granted.

## License

ISC
