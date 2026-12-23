import { useState } from "react";

export function Avatar({
  name,
  url,
  color,
}: {
  name: string;
  url: string | null;
  color?: string;
}) {
  return (
    <span className="avatar" data-color={color} aria-hidden="true">
      {Array.from(name.trim())[0]}
      {url && /^https:\/\//i.test(url) && <Photo key={url} url={url} />}
    </span>
  );
}

function Photo({ url }: { url: string }) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  if (failed) return null;
  return (
    <img
      alt=""
      src={url}
      referrerPolicy="no-referrer"
      onLoad={() => setLoaded(true)}
      hidden={!loaded}
      onError={() => setFailed(true)}
    />
  );
}
