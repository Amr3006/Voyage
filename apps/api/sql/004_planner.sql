CREATE TABLE saved_places (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  trip_id            uuid NOT NULL REFERENCES trips(id) ON DELETE CASCADE,
  provider           text NOT NULL DEFAULT 'manual' CHECK (provider IN ('manual','osm','photon','nominatim','geonames')),
  provider_place_id  text,
  name               text NOT NULL CHECK (char_length(name) BETWEEN 1 AND 160),
  category           text,
  address            text,
  lat                double precision NOT NULL CHECK (lat BETWEEN -90 AND 90),
  lng                double precision NOT NULL CHECK (lng BETWEEN -180 AND 180),
  website            text,
  phone              text,
  opening_hours      text,
  note               text,
  tags               text[] NOT NULL DEFAULT '{}',
  added_by           uuid NOT NULL REFERENCES users(id),
  version            integer NOT NULL DEFAULT 1,
  field_clocks       jsonb NOT NULL DEFAULT '{}',
  created_at         timestamptz NOT NULL DEFAULT now(),
  updated_at         timestamptz NOT NULL DEFAULT now(),
  deleted_at         timestamptz
);
CREATE UNIQUE INDEX saved_places_provider_uq ON saved_places (trip_id, provider, provider_place_id)
  WHERE provider_place_id IS NOT NULL AND deleted_at IS NULL;
CREATE INDEX saved_places_trip_idx ON saved_places (trip_id) WHERE deleted_at IS NULL;

ALTER TABLE saved_places ADD UNIQUE(trip_id,id), ADD CHECK(cardinality(tags)<=10);
ALTER TABLE itinerary_items ADD FOREIGN KEY(trip_id,saved_place_id)
 REFERENCES saved_places(trip_id,id) ON DELETE SET NULL (saved_place_id);
CREATE INDEX itinerary_deleted_idx ON itinerary_items(deleted_at) WHERE deleted_at IS NOT NULL;
