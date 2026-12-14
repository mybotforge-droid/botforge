-- Additional bot pickers from public/avatars/botforge-avatar-*.png

INSERT INTO public.bot_avatars (name, image_url, sort_order)
SELECT name, image_url, sort_order
FROM (
  VALUES
    ('Cyan Smile', '/avatars/botforge-avatar-01-cyan-smile.png', 6),
    ('White Purple', '/avatars/botforge-avatar-02-white-purple.png', 7),
    ('Blue Visor', '/avatars/botforge-avatar-03-blue-visor.png', 8),
    ('Purple Cat', '/avatars/botforge-avatar-04-purple-cat.png', 9),
    ('White Cyan', '/avatars/botforge-avatar-05-white-cyan.png', 10),
    ('Orange Armor', '/avatars/botforge-avatar-06-orange-armor.png', 11)
) AS rows(name, image_url, sort_order)
WHERE NOT EXISTS (
  SELECT 1
  FROM public.bot_avatars b
  WHERE b.image_url = rows.image_url
);