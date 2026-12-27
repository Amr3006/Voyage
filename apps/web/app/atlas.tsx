import { Postcard } from "./postcard";

export function Atlas() {
  return (
    <aside className="expedition" aria-hidden="true">
      <Postcard hero />
      <footer>
        <small>Voyage &nbsp; / &nbsp; Alpine series &nbsp; 01</small>
        <h2>First light</h2>
        <span>Above the clouds in the Pennine Alps</span>
      </footer>
    </aside>
  );
}
