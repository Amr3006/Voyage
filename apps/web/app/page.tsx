import { connection } from "next/server";
import Account from "./account";
export default async function Page() {
  await connection();
  return (
    <Account
      googleId={process.env.GOOGLE_WEB_CLIENT_ID}
      webOrigin={process.env.WEB_ORIGIN || "http://localhost:3001"}
      realtime={process.env.REALTIME_ORIGIN || "http://127.0.0.1:3000"}
    />
  );
}
