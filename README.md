# SpotArchive

A simple tool to download and archive your Spotify data (Playlists, Liked Songs, Top Artists/Tracks) using the stats.fm `spotify.js` library.

## Setup

1. **Create a Spotify App:**
   - Go to [Spotify Developer Dashboard](https://developer.spotify.com/dashboard/).
   - Log in and click "Create App".
   - Name it "SpotArchive" or anything you like.
   - Initial setup can be generic.
   - **Important:** In the app settings, add a **Redirect URI**:
     `http://127.0.0.1:8888/callback`
   - Save the settings.

2. **Get Credentials:**
   - Copy the **Client ID** and **Client Secret** from your app dashboard.

3. **Configure Environment:**
   - Create a file named `.env` in this directory (copy `.env.example` if available).
   - Add your credentials:
     ```env
     SPOTIFY_CLIENT_ID=your_client_id_here
     SPOTIFY_CLIENT_SECRET=your_client_secret_here
     SPOTIFY_REDIRECT_URI=http://127.0.0.1:8888/callback
     ```

4. **Install Dependencies:**
   ```bash
   npm install
   ```

## Usage

Run the archive tool:

```bash
npm start
```

### First Run
- The tool will print a URL to your console.
- Open the URL in your browser.
- Authorize the app.
- You will be redirected to `http://127.0.0.1:8888/callback?code=...` (This verify page might fail to load in browser, that's fine).
- Copy the code from the URL (the part after `code=`).
- Paste it into the console prompt.

### Subsequent Runs
- The tool saves your tokens to `.spotify_tokens.json`.
- It will automatically refresh or reuse tokens.

## Output

Your data will be saved in the `data/` directory:
- `data/profile.json` - Your profile info.
- `data/saved_tracks.json` - All your Liked Songs.
- `data/playlists_meta.json` - List of all your playlists.
- `data/playlists/*.json` - Detailed track lists for each playlist.
- `data/top_artists.json` - Your top artists.
- `data/top_tracks.json` - Your top tracks.

## Troubleshooting
- If you get a 401 error, try deleting `.spotify_tokens.json` to force re-authentication.
