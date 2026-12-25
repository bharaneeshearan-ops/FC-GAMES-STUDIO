// Your self-hosted game file server (tusd + cloudflared tunnel, running on your PC).
//
// IMPORTANT: if you're using a "quick tunnel" (cloudflared tunnel --url ...), this URL
// changes every single time you restart cloudflared. Update it here whenever that happens,
// or publishing/installing games will fail.
export const GAME_FILE_SERVER_URL = "https://howard-decimal-joined-classroom.trycloudflare.com";