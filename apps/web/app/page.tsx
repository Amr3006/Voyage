import { connection } from "next/server";
import Account from "./account";
export default async function Page() {
  await connection();
  return (
    <Account
      realtime={process.env.REALTIME_ORIGIN || "http://127.0.0.1:3000"}
    />
  );
}
