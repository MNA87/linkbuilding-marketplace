-- Core-update-artikel (NL): het stond nog niet officieel live, dus geen
-- melding dat de eerste versie naar verkeer keek. Weg: de "Bijgewerkt op
-- 16 december"-alinea; de veelgestelde vraag over verkeer noemt de tuinsite
-- als voorbeeld uit eigen data i.p.v. "in onze eerste versie". Op blok-id,
-- zodat een andere aanpassing in het CMS blijft staan.
UPDATE "BlogPost" p
SET "content" = (
  SELECT COALESCE(jsonb_agg(
    CASE WHEN e->>'id' = 'shvjpnl7'
      THEN jsonb_set(e, '{text}', to_jsonb(replace(e->>'text',
        'In onze eerste versie leek een tuinsite 26 procent te verliezen, terwijl hij juist',
        'Een voorbeeld uit onze eigen data: een tuinsite leek op geschat verkeer 26 procent te verliezen, terwijl hij juist')))
      ELSE e END
    ORDER BY ord), '[]'::jsonb)
  FROM jsonb_array_elements(p."content") WITH ORDINALITY AS t(e, ord)
  WHERE NOT (e->>'id' = 'pa4k0e3o' AND e->>'text' LIKE '*Bijgewerkt op 16 december 2026.*%')
),
"updatedAt" = NOW()
WHERE p."id" = 'blog_core_update_nov_2026';
