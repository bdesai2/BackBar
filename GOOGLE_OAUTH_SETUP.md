# Google OAuth Setup Guide

## Overview
The Neon Bar app now supports Google Sign-In. This guide walks you through the setup process.

## Step 1: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Click the project dropdown at the top
3. Click **NEW PROJECT**
4. Name: `Neon Bar` (or your preference)
5. Click **CREATE**
6. Wait for the project to be created, then select it

## Step 2: Enable the Google+ API

1. In the left sidebar, click **APIs & Services** → **Library**
2. Search for `Google+ API`
3. Click the result and click **ENABLE**

## Step 3: Create OAuth 2.0 Credentials

1. Go to **APIs & Services** → **Credentials** (left sidebar)
2. Click **+ CREATE CREDENTIALS** → **OAuth client ID**
3. If prompted to create an OAuth consent screen first:
   - Choose **External** as User Type
   - Click **CREATE**
   - Fill in:
     - **App name**: Neon Bar
     - **User support email**: Your email
     - **Developer contact**: Your email
   - Click **SAVE AND CONTINUE**
   - Skip optional scopes, click **SAVE AND CONTINUE**
   - Click **BACK TO DASHBOARD**

4. Click **+ CREATE CREDENTIALS** → **OAuth client ID** again
5. Choose **Web application**
6. Name: `Neon Bar Web Client`
7. Add **Authorized redirect URIs**:
   - `http://localhost:5173/auth/callback` (for local development)
   - `https://your-project-id.supabase.co/auth/v1/callback` (replace with your actual Supabase project ID)
8. Click **CREATE**
9. Copy the **Client ID** and **Client Secret** (you'll need these)

## Step 4: Add Credentials to Supabase

1. Go to your [Supabase Dashboard](https://app.supabase.com)
2. Select your project
3. Go to **Authentication** → **Providers** (left sidebar)
4. Find **Google** and toggle it **ON**
5. Paste your Google OAuth credentials:
   - **Client ID**: (from Step 3)
   - **Client Secret**: (from Step 3)
6. Click **SAVE**

## Step 5: Test the App

1. Start the dev server:
   ```bash
   npm run dev
   ```

2. Open `http://localhost:5173`

3. Click **Sign in with Google** on the login or signup page

4. You'll be redirected to Google login → back to the app → dashboard

## Troubleshooting

| Issue | Solution |
|-------|----------|
| "Redirect URI mismatch" | Make sure the redirect URI in Google Cloud Console **exactly** matches what Supabase shows. Check for `http://` vs `https://`, and trailing slashes. |
| "Invalid Client ID" | Double-check Client ID and Client Secret are copied correctly with no extra spaces. |
| Stuck on "Signing you in..." | Check browser console for errors. Verify Supabase credentials in `.env.local`. |
| Google sign-in button doesn't work | Make sure Google provider is enabled in Supabase Authentication settings. |

## For Production

When you deploy:
1. Add your production URL to Google Cloud Console authorized redirect URIs:
   - `https://yourdomain.com/auth/callback`
2. Update `.env` with production Supabase URL
3. Test again before going live

## What's Implemented

✅ Google Sign-In button on login/signup pages
✅ OAuth callback handler (`/auth/callback`)
✅ Auto-redirect to dashboard after Google auth
✅ Session persists across page reloads
✅ Works with both email/password and Google auth in the same account
