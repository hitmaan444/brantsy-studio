-- Starting content: the packages and portfolio the site shows today.
-- Run after schema.sql, once. Edit everything later from /admin.

insert into public.packages (sort, name, price, price_prefix, price_suffix, delivery, bar, blurb, tag, highlight) values
 (1, 'Start site',     '400 ₾',          'from ', '',       '1–2 days',  12,  'One page that moves. Perfect to get online fast.', '', false),
 (2, 'Business site',  '1,000–2,000 ₾',  '',      '',       '3–5 days',  35,  'Several pages, your menu or services, contact and map.', 'MOST PICKED', true),
 (3, 'Premium motion', '2,500 ₾',        'from ', '',       '1–2 weeks', 100, 'Full scroll story, custom animation from top to bottom.', '', false),
 (4, 'Care plan',      '50–150 ₾',       '',      '/month', 'Ongoing',   100, 'Updates, fixes and hosting help after launch.', '', false);

insert into public.portfolio (sort, title, kind, tag, url, art, bg, fg) values
 (1, 'iraklijaparize.com',   'Actor portfolio',          'Client',  'https://iraklijaparize.com',         'Actor|portfolio',  '#111111', '#f6ecd6'),
 (2, 'Metropol: Kavtaradze', 'Real-estate landing page', 'Client',  'https://www.facebook.com/metropol.ge', 'Metropol',        '#1d2a3a', '#e8d9b8'),
 (3, 'Forge Gym',            'Gym',                      'Concept', 'https://hitmaan444.github.io/gym-demo/', 'FORGE',           '#ff5a1f', '#111111'),
 (4, 'Harlow & Sons',        'Barbershop',               'Concept', 'https://hitmaan444.github.io/barbershop-demo/', 'Harlow|& Sons',   '#2f4a3a', '#f3e7cf'),
 (5, 'Ember Roasters',       'Coffee',                   'Concept', 'https://hitmaan444.github.io/cafe-demo/', 'Ember|Roasters',  '#5b3420', '#f3d9b4'),
 (6, 'Smile Studio',         'Dental',                   'Concept', 'https://hitmaan444.github.io/dental-demo/', 'Smile|Studio',    '#bfe6ff', '#0d3550');
