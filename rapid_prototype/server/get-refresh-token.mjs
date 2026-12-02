// One-time script to get a fresh Google OAuth2 refresh token.
// Run with: node get-refresh-token.mjs
// Make sure your Express server is NOT running (this uses port 3000).

import "dotenv/config";
import { google } from "googleapis";
import http from "http";
import { URL } from "url";

const oAuth2Client = new google.auth.OAuth2(
  process.env.GOOGLE_CLIENT_ID,
  process.env.GOOGLE_CLIENT_SECRET,
  "http://localhost:3000/oauth2callback"
);

const authUrl = oAuth2Client.generateAuthUrl({
  access_type: "offline",
  prompt: "consent", // forces Google to return a fresh refresh_token
  scope: [
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/drive",
  ],
});

console.log("\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━");
console.log("Step 1 — Open this URL in your browser:\n");
console.log(authUrl);
console.log("\nStep 2 — Sign in with your Google account and allow access.");
console.log("Step 3 — You'll be redirected to localhost (may show error, that's fine).");
console.log("Step 4 — Check this terminal for your new GOOGLE_REFRESH_TOKEN.");
console.log("━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n");

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, "http://localhost:3000");
  const code = urlObj.searchParams.get("code");

  if (!code) {
    res.writeHead(400);
    res.end("Missing code — try the auth URL again.");
    return;
  }

  try {
    const { tokens } = await oAuth2Client.getToken(code);

    res.writeHead(200, { "Content-Type": "text/html" });
    res.end("<h2>✅ Success! Check your terminal for the refresh token.</h2>");

    console.log("✅ Got your refresh token!\n");
    console.log("Copy this line into your .env file:\n");
    console.log(`GOOGLE_REFRESH_TOKEN=${tokens.refresh_token}\n`);

    server.close();
    process.exit(0);
  } catch (err) {
    console.error("Error exchanging code:", err.message);
    res.writeHead(500);
    res.end("Error: " + err.message);
  }
});

server.listen(3000, () => {
  console.log("Waiting for OAuth callback on http://localhost:3000 ...\n");
});
