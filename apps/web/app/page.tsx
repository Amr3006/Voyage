import { Atlas } from "./atlas";
import Account from "./account";
export default function Page() {
  return (
    <main>
      <section>
        <div className="brand">
          <svg viewBox="0 0 42 42" width="38" aria-hidden="true">
            <circle cx="21" cy="21" r="19" fill="none" stroke="currentColor" />
            <path d="M30 7 25 25 12 35 17 17Z" fill="currentColor" />
            <path d="m17 17 8 8-13 10Z" fill="#A3532F" />
          </svg>
          Voyage
        </div>
        <Account />
      </section>
      <Atlas />
    </main>
  );
}
