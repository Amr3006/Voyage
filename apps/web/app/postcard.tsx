import Image from "next/image";
import summit from "../../mobile/assets/summit.jpg";
import ridge from "../../mobile/assets/ridge.jpg";

// Decorative journal covers, independent of the traveller's destination.
export function Postcard({
  variant = 0,
  hero = false,
}: {
  variant?: number;
  hero?: boolean;
}) {
  return (
    <Image
      className="print"
      src={variant % 2 ? ridge : summit}
      alt=""
      unoptimized
      loading={hero ? "eager" : "lazy"}
    />
  );
}
