import { SpotifyAPI } from '@statsfm/spotify.js';
import 'dotenv/config';
import fs from 'fs/promises';
import path from 'path';
import readline from 'readline';
import axios from 'axios';
import querystring from 'querystring';

/* configuration */
const TOKEN_PATH = path.join(process.cwd(), '.spotify_tokens.json');
const DATA_DIR = path.join(process.cwd(), 'data');
const REDIRECT_URI = process.env.SPOTIFY_REDIRECT_URI || 'http://localhost:8888/callback';

const SCOPES = [
  'user-read-private',
  'user-read-email',
  'user-library-read',
  'playlist-read-private',
  'playlist-read-collaborative',
  'user-follow-read',
  'user-top-read',
  'user-read-recently-played'
];

/* Helper functions */
async function loadTokens() {
  try {
    const data = await fs.readFile(TOKEN_PATH, 'utf-8');
    return JSON.parse(data);
  } catch (error) {
    return null;
  }
}

async function saveTokens(tokens: any) {
  // Ensure we keep existing fields if we are just updating access token
  let existing = {};
  try { existing = JSON.parse(await fs.readFile(TOKEN_PATH, 'utf-8')); } catch {}
  
  const newTokens = { ...existing, ...tokens };
  await fs.writeFile(TOKEN_PATH, JSON.stringify(newTokens, null, 2));
  console.log('Tokens saved to .spotify_tokens.json');
}

function askQuestion(query: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise(resolve => rl.question(query, ans => {
    rl.close();
    resolve(ans);
  }));
}

async function authenticate(clientId: string, clientSecret: string) {
  const scopeString = SCOPES.join(' ');
  const authUrl = 'https://accounts.spotify.com/authorize?' +
    querystring.stringify({
      response_type: 'code',
      client_id: clientId,
      scope: scopeString,
      redirect_uri: REDIRECT_URI,
      show_dialog: true
    });

  console.log('\nPlease authorize the app by visiting this URL:\n');
  console.log(authUrl);
  console.log('\nAfter authorizing, you will be redirected to a URL like:', REDIRECT_URI + '?code=...');
  
  const code = await askQuestion('\nEnter the code from the URL: ');

  try {
    const response = await axios.post('https://accounts.spotify.com/api/token', 
      querystring.stringify({
        code: code,
        redirect_uri: REDIRECT_URI,
        grant_type: 'authorization_code'
      }), {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': 'Basic ' + Buffer.from(clientId + ':' + clientSecret).toString('base64')
      }
    });
 
    const tokens = response.data;
    tokens.expires_at = Date.now() + tokens.expires_in * 1000;
    
    await saveTokens(tokens);
    return tokens;
  } catch (error: any) {
    console.error('Error exchanging code for token:', error.response ? error.response.data : error.message);
    throw error;
  }
}

/* Pagination Helper */
async function exhaust(fetcher: (opts: { attempt: number, offset: number, limit: number }) => Promise<any>, description: string) {
  const items: any[] = [];
  let offset = 0;
  const limit = 50;
  let attempt = 0;

  while (true) {
    process.stdout.write(`\rFetching ${description}... ${items.length} items`);
    try {
      const page = await fetcher({ attempt, offset, limit });
      if (!page || !page.items || page.items.length === 0) break;
      
      items.push(...page.items);
      
      if (!page.next) break;
      offset += limit;
      attempt++;
    } catch (e: any) {
      if (e.status === 429) {
        const retryAfter = (e.headers && e.headers['retry-after']) ? parseInt(e.headers['retry-after']) : 5;
        console.log(`\nRate limited. Waiting ${retryAfter}s...`);
        await new Promise(r => setTimeout(r, retryAfter * 1000));
        continue;
      } else {
        console.error(`\nError fetching ${description} page at offset ${offset}:`, e.message);
        break; // or throw
      }
    }
  }
  console.log(`\nFinished fetching ${description}: ${items.length} items total.`);
  return items;
}

/* Direct API pagination helpers (for endpoints not in @statsfm/spotify.js) */
async function exhaustApi(accessToken: string, initialUrl: string, description: string) {
  const items: any[] = [];
  let url: string | null = initialUrl;

  while (url) {
    process.stdout.write(`\rFetching ${description}... ${items.length} items`);
    try {
      const res: { data: any } = await axios.get(url, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      items.push(...res.data.items);
      url = res.data.next;
    } catch (e: any) {
      if (e.response?.status === 429) {
        const retryAfter = parseInt(e.response.headers['retry-after'] || '5');
        console.log(`\nRate limited. Waiting ${retryAfter}s...`);
        await new Promise(r => setTimeout(r, retryAfter * 1000));
        continue;
      }
      console.error(`\nError fetching ${description}:`, e.message);
      break;
    }
  }
  console.log(`\nFinished fetching ${description}: ${items.length} items total.`);
  return items;
}

async function exhaustCursor(accessToken: string, initialUrl: string, description: string) {
  const items: any[] = [];
  let url: string | null = initialUrl;

  while (url) {
    process.stdout.write(`\rFetching ${description}... ${items.length} items`);
    try {
      const res: { data: any } = await axios.get(url, {
        headers: { Authorization: `Bearer ${accessToken}` }
      });
      const artists: any = res.data.artists;
      items.push(...artists.items);
      url = artists.cursors?.after
        ? `https://api.spotify.com/v1/me/following?type=artist&limit=50&after=${artists.cursors.after}`
        : null;
    } catch (e: any) {
      if (e.response?.status === 429) {
        const retryAfter = parseInt(e.response.headers['retry-after'] || '5');
        console.log(`\nRate limited. Waiting ${retryAfter}s...`);
        await new Promise(r => setTimeout(r, retryAfter * 1000));
        continue;
      }
      console.error(`\nError fetching ${description}:`, e.message);
      break;
    }
  }
  console.log(`\nFinished fetching ${description}: ${items.length} items total.`);
  return items;
}

/* Main logic */
async function start() {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const clientSecret = process.env.SPOTIFY_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    console.error('Error: Please set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in .env file');
    process.exit(1);
  }

  // Ensure data dir
  await fs.mkdir(DATA_DIR, { recursive: true });

  let tokens = await loadTokens();
  
  if (!tokens) {
    console.log('No tokens found. Starting authentication flow...');
    tokens = await authenticate(clientId, clientSecret);
  } else {
      console.log('Loaded tokens from file.');
      // Simple expiry check logic could go here, but relying on library or re-auth if 401
  }

  // Note: We do NOT pass redirectUri to SpotifyAPI constructor if it doesn't support it in types
  const client: any = new SpotifyAPI({
    clientCredentials: {
      clientId,
      clientSecret
    },
    accessToken: tokens.access_token,
    refreshToken: tokens.refresh_token
  });
  
  // Test and Download
  try {
    const me = await client.me.get();
    console.log(`\nLogged in as: ${me.display_name} (${me.id})`);
    
    // Save profile
    await fs.writeFile(path.join(DATA_DIR, 'profile.json'), JSON.stringify(me, null, 2));

    // 1. Saved Tracks
    console.log('\n--- 1. Downloading Saved Tracks ---');
    const savedTracks = await exhaust(
      opts => client.me.savedTracks({ limit: opts.limit, offset: opts.offset }), 
      'saved tracks'
    );
    await fs.writeFile(path.join(DATA_DIR, 'saved_tracks.json'), JSON.stringify(savedTracks, null, 2));

    // 2. Playlists
    console.log('\n--- 2. Downloading Playlists ---');
    const playlists = await exhaust(
      opts => client.me.playlists({ limit: opts.limit, offset: opts.offset }), 
      'playlists'
    );
    await fs.writeFile(path.join(DATA_DIR, 'playlists_meta.json'), JSON.stringify(playlists, null, 2));

    // 3. Detailed Playlist Tracks
    console.log('\n--- 3. Downloading Playlist Tracks ---');
    // For each playlist, get tracks
    const playlistDir = path.join(DATA_DIR, 'playlists');
    await fs.mkdir(playlistDir, { recursive: true });

    for (const pl of playlists) {
        console.log(`Downloading tracks for playlist: ${pl.name} (${pl.id})`);
        
        // Skip if 0 tracks? No, might verify.
        const items = await exhaust(
            opts => client.playlist.items(pl.id, { limit: opts.limit, offset: opts.offset }),
            `tracks for ${pl.name}`
        );
        
        // Sanitize filename
        const safeName = pl.name.replace(/[^a-z0-9]/gi, '_').substring(0, 50);
        await fs.writeFile(path.join(playlistDir, `${safeName}_${pl.id}.json`), JSON.stringify(items, null, 2));
    }
    
    // 4. Top Artists/Tracks
    console.log('\n--- 4. Downloading Top Items ---');
    try {
        const topArtists = await exhaust(opts => client.me.top.artists({ limit: opts.limit, offset: opts.offset }), 'top artists');
        await fs.writeFile(path.join(DATA_DIR, 'top_artists.json'), JSON.stringify(topArtists, null, 2));

        const topTracks = await exhaust(opts => client.me.top.tracks({ limit: opts.limit, offset: opts.offset }), 'top tracks');
        await fs.writeFile(path.join(DATA_DIR, 'top_tracks.json'), JSON.stringify(topTracks, null, 2));
    } catch(e) {
        console.log('Could not fetch top items (maybe scope missing?)', e);
    }

    // 5. Saved Albums (direct API - not in @statsfm/spotify.js)
    console.log('\n--- 5. Downloading Saved Albums ---');
    try {
        const savedAlbums = await exhaustApi(tokens.access_token, 'https://api.spotify.com/v1/me/albums?limit=50', 'saved albums');
        await fs.writeFile(path.join(DATA_DIR, 'saved_albums.json'), JSON.stringify(savedAlbums, null, 2));
    } catch(e) {
        console.log('Could not fetch saved albums:', e);
    }

    // 6. Followed Artists (direct API - cursor-based pagination)
    console.log('\n--- 6. Downloading Followed Artists ---');
    try {
        const followedArtists = await exhaustCursor(tokens.access_token, 'https://api.spotify.com/v1/me/following?type=artist&limit=50', 'followed artists');
        await fs.writeFile(path.join(DATA_DIR, 'followed_artists.json'), JSON.stringify(followedArtists, null, 2));
    } catch(e) {
        console.log('Could not fetch followed artists:', e);
    }

    // 7. Recently Played (max 50 from Spotify API)
    console.log('\n--- 7. Downloading Recently Played ---');
    try {
        const res = await axios.get('https://api.spotify.com/v1/me/player/recently-played?limit=50', {
            headers: { Authorization: `Bearer ${tokens.access_token}` }
        });
        await fs.writeFile(path.join(DATA_DIR, 'recently_played.json'), JSON.stringify(res.data.items, null, 2));
        console.log(`Fetched ${res.data.items.length} recently played tracks.`);
    } catch(e) {
        console.log('Could not fetch recently played:', e);
    }

    console.log('\n--- Archive Complete! ---');
    console.log(`Data saved to ${DATA_DIR}`);

  } catch (error: any) {
    if (error.status === 401) {
        console.error('Authentication failed (401). Token might be expired.');
        console.log('Please delete .spotify_tokens.json and try again.');
    } else {
        console.error('An error occurred:', error);
    }
  }
}

start();
