import dotenv from "dotenv";
dotenv.config();

if(!process.env.MONGO_URI) {
  throw new Error("MONGO_URI is not defined in the environment variables");
}

if(!process.env.PORT) {
  throw new Error("PORT is not defined in the environment variables");
}

if(!process.env.jwtSecret) {
  throw new Error("jwtSecret is not defined in the environment variables");
}

if(!process.env.google_client_Id) {
  throw new Error("google_client_Id is not defined in the environment variables");
}

if(!process.env.google_client_Secret) {
  throw new Error("google_client_Secret is not defined in the environment variables");
}

if(!process.env.google_refresh_token) {
  throw new Error("google_refresh_token is not defined in the environment variables");
}

if(!process.env.google_user) {
  throw new Error("google_user is not defined in the environment variables");
}

const config = {
  MONGO_URI: process.env.MONGO_URI,
  PORT: process.env.PORT || 3000,
  jwtSecret: process.env.jwtSecret,
  google_client_Id: process.env.google_client_Id,
  google_client_Secret: process.env.google_client_Secret,
  google_refresh_token: process.env.google_refresh_token,
  google_user: process.env.google_user,
};

export default config;