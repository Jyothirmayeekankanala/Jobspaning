-- One statement only: the Neon HTTP driver runs a single statement per query.
-- The ad is copied in, because JobSearch removes ads after the deadline.
CREATE TABLE IF NOT EXISTS applications (
  ad_id            text PRIMARY KEY,
  headline         text NOT NULL,
  employer         text,
  url              text,
  contacts         jsonb NOT NULL DEFAULT '[]',
  description_html text NOT NULL DEFAULT '',
  status           text NOT NULL DEFAULT 'applied' CHECK (status IN ('applied', 'next_steps', 'gone')),
  applied_at       timestamptz NOT NULL DEFAULT now()
);
