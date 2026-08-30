# YT-Auth

A full-stack JWT authentication system with email OTP verification, session management, and refresh token rotation built with Express 5, MongoDB, and Nodemailer.

## Features

- User registration with email OTP verification
- JWT-based authentication (access + refresh tokens)
- Database-backed session management (multiple devices)
- Token rotation on refresh
- Logout from single session or all sessions
- Gmail SMTP via OAuth2 for sending OTP emails
- Cookie-based refresh token storage (httpOnly, secure)

## Tech Stack

- **Runtime:** Node.js (ES Modules)
- **Framework:** Express 5
- **Database:** MongoDB (Mongoose ODM)
- **Auth:** JWT (jsonwebtoken)
- **Email:** Nodemailer (Gmail SMTP + OAuth2)
- **Other:** cookie-parser, morgan, dotenv

## Project Structure

```
YT-Auth/
├── .env                          # Environment variables (create from .env.example)
├── .env.example                  # Environment variable template
├── package.json
├── server.js                     # Entry point
├── postman/
│   └── auth.postman_collection.json
└── src/
    ├── app.js                    # Express app setup
    ├── config/
    │   ├── config.js             # Env variable loader & validator
    │   └── database.js           # MongoDB connection
    ├── controllers/
    │   └── auth.controller.js    # Auth logic
    ├── models/
    │   ├── user.model.js         # User schema
    │   ├── session.model.js      # Session schema
    │   └── otp.model.js          # OTP schema
    ├── routes/
    │   └── auth.route.js         # Route definitions
    ├── services/
    │   └── email.service.js      # Nodemailer transport
    └── utils/
        └── utils.js              # OTP generation + HTML template
```

## Prerequisites

- Node.js >= 18
- MongoDB Atlas account (or local MongoDB)
- Gmail account with OAuth2 credentials

## Environment Variables

Copy `.env.example` to `.env` and fill in:

| Variable | Description |
|---|---|
| `MONGO_URI` | MongoDB connection string |
| `PORT` | Server port (default: 3000) |
| `jwtSecret` | Secret key for signing JWTs |
| `google_client_Id` | Google OAuth2 client ID |
| `google_client_Secret` | Google OAuth2 client secret |
| `google_refresh_token` | Google OAuth2 refresh token |
| `google_user` | Gmail address used as SMTP sender |

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` with your actual credentials.

### 3. Google OAuth2 Setup (for Gmail SMTP)

#### Step 1: Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click the project dropdown at the top left
3. Click **New Project**
4. Enter a project name (e.g., `yt-auth-smtp`)
5. Click **Create**

#### Step 2: Enable the Gmail API

1. In the Google Cloud Console, go to **APIs & Services** > **Library**
2. Search for **Gmail API**
3. Click on **Gmail API**
4. Click **Enable**

#### Step 3: Configure OAuth Consent Screen

1. Go to **APIs & Services** > **OAuth consent screen**
2. Select **External** user type (unless you have a Google Workspace org)
3. Click **Create**
4. Fill in the required fields:
   - **App name:** anything you want (e.g., `YT Auth Mailer`)
   - **User support email:** your Gmail address
   - **Developer contact email:** your Gmail address
5. Click **Save and Continue**
6. On the **Scopes** page, click **Add or Remove Scopes**, add the following scope:

   ```
   https://mail.google.com/
   ```

   > This gives full Gmail access for sending emails via SMTP. You can also add `https://www.googleapis.com/auth/gmail.send` for send-only access.

7. Click **Save and Continue**
8. On the **Test users** page, click **Add Users** and add your own Gmail address
9. Click **Save and Continue**
10. On the **Summary** page, click **Back to Dashboard**

#### Step 4: Create OAuth2 Credentials

1. Go to **APIs & Services** > **Credentials**
2. Click **Create Credentials** > **OAuth client ID**
3. Select **Web application** as the application type
4. Give it a name (e.g., `yt-auth-client`)
5. Under **Authorized redirect URIs**, click **Add URI** and add:

   ```
   https://developers.google.com/oauthplayground
   ```

6. Click **Create**
7. Copy the **Client ID** and **Client Secret** — add them to your `.env` file:

   ```
   google_client_Id=your_client_id_here
   google_client_Secret=your_client_secret_here
   ```

#### Step 5: Get the Refresh Token using OAuth Playground

1. Go to [OAuth Playground](https://developers.google.com/oauthplayground/)
2. Click the **gear icon** (Settings) in the top right
3. Check **Use your own OAuth credentials**
4. Paste your **Client ID** and **Client Secret**
5. Click **Close**
6. In the left panel, find and select:

   ```
   Gmail API v1 > https://mail.google.com/
   ```

   Or manually enter the scope and click **Authorize APIs**

7. Click **Authorize APIs**
8. Sign in with the Gmail account you added as a test user
9. Click **Allow** to grant permissions
10. You will be redirected back to OAuth Playground
11. Click **Exchange authorization code for tokens**
12. Copy the **Refresh Token** from the response
13. Add it to your `.env` file:

    ```
    google_refresh_token=your_refresh_token_here
    ```

#### Step 6: Set Your Gmail Address

Add the Gmail address you used for OAuth to `.env`:

```
google_user=your_gmail_address@gmail.com
```

#### Final `.env` File

```
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<dbname>?retryWrites=true&w=majority
PORT=3000
jwtSecret=your_jwt_secret_here
google_client_Id=your_client_id_here
google_client_Secret=your_client_secret_here
google_refresh_token=your_refresh_token_here
google_user=your_gmail_address@gmail.com
```

> **Note:** The Gmail account must have **2-Step Verification enabled** for OAuth2 SMTP to work. If 2FA is not enabled, Google may block the sign-in attempt.

### 4. Start the server

```bash
# Development (with auto-reload)
npm run dev

# Production
node server.js
```

## API Endpoints

All routes are prefixed with `/api/auth`.

### Register

```
POST /api/auth/register
Content-Type: application/json

{
  "username": "johndoe",
  "email": "john@example.com",
  "password": "secret123"
}
```

Response: `201 Created`
```json
{
  "message": "User registered successfully. Please verify your email.",
  "user": { "username": "johndoe", "email": "john@example.com", "verified": false }
}
```

An OTP is sent to the registered email.

---

### Verify Email

```
GET /api/auth/verify-email?email=john@example.com&otp=123456
```

Response: `200 OK`
```json
{
  "message": "Email verified successfully",
  "user": { "username": "johndoe", "email": "john@example.com", "verified": true }
}
```

---

### Login

```
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "secret123"
}
```

Response: `200 OK`
```json
{
  "accessToken": "<jwt_access_token>"
}
```

Sets `refreshToken` as an httpOnly cookie.

---

### Get Profile

```
GET /api/auth/getme
Authorization: Bearer <access_token>
```

Response: `200 OK`
```json
{
  "user": { "username": "johndoe", "email": "john@example.com", "verified": true }
}
```

---

### Refresh Token

```
GET /api/auth/refresh-token
Cookie: refreshToken=<refresh_token>
```

Response: `200 OK`
```json
{
  "accessToken": "<new_access_token>"
}
```

Rotates the refresh token (old one is invalidated, new one set as cookie).

---

### Logout

```
POST /api/auth/logout
Cookie: refreshToken=<refresh_token>
```

Response: `200 OK`
```json
{
  "message": "Logged out successfully"
}
```

---

### Logout All Sessions

```
POST /api/auth/logoutAll
Cookie: refreshToken=<refresh_token>
```

Response: `200 OK`
```json
{
  "message": "Logged out of all sessions successfully"
}
```

## Authentication Flow

1. **Register** -> OTP sent to email
2. **Verify Email** -> OTP validated, account activated
3. **Login** -> Returns access token (15 min), sets refresh token cookie (7 days)
4. **Access protected routes** -> Send `Authorization: Bearer <access_token>` header
5. **Refresh** -> When access token expires, call `/refresh-token` with the cookie
6. **Logout** -> Revokes the session in the database

## Testing with Postman

A Postman collection is included at `postman/auth.postman_collection.json`. Import it into Postman to test all endpoints.

## License

ISC
