-- Egygram v6: 16 Genuine Multi-Frame 3D Animated Gifts (5 Stars to 1,000 Stars)
do $$
begin
  insert into public.gift_catalog (id, name, stars_cost, tier, total_edition, remaining_stock, accent_color)
  values
    ('gift-sparkling-heart', 'قلب متلألئ', 5, 'classic', null, null, '#E11D48'),
    ('gift-fire-flame', 'شعلة الحماس', 10, 'classic', null, null, '#F97316'),
    ('gift-hot-coffee', 'قهوة ساخنة', 15, 'classic', null, null, '#94A3B8'),
    ('gift-heart-ribbon', 'هدية القلب', 25, 'classic', null, null, '#E11D48'),
    ('gift-teddy-bear', 'دبدوب تليجرام', 35, 'classic', null, null, '#D97706'),
    ('gift-party-popper', 'احتفال النجوم', 50, 'classic', null, null, '#38BDF8'),
    ('gift-birthday-cake', 'كعكة الاحتفال', 75, 'classic', null, null, '#F59E0B'),
    ('gift-heart-fire', 'قلب اللهب', 100, 'limited', 1000, 1000, '#F97316'),
    ('gift-crystal-ball', 'الكرة الكريستالية', 150, 'limited', 800, 800, '#8B5CF6'),
    ('gift-unicorn', 'وحيد القرن', 200, 'limited', 600, 600, '#EC4899'),
    ('gift-space-rocket', 'صاروخ الفضاء', 250, 'limited', 500, 500, '#EF4444'),
    ('gift-glowing-star', 'النجمة المتوهجة', 350, 'limited', 400, 400, '#EAB308'),
    ('gift-racing-car', 'سيارة السباق', 500, 'premium', 250, 250, '#EF4444'),
    ('gift-luxury-yacht', 'اليخت الفاخر', 650, 'premium', 150, 150, '#0EA5E9'),
    ('gift-galaxy-planet', 'كوكب المجرة', 800, 'premium', 100, 100, '#F59E0B'),
    ('gift-golden-lion', 'الأسد الملكي', 1000, 'premium', 50, 50, '#D97706')
  on conflict (id) do update
  set name = excluded.name,
      stars_cost = excluded.stars_cost,
      tier = excluded.tier,
      total_edition = coalesce(public.gift_catalog.total_edition, excluded.total_edition),
      remaining_stock = coalesce(public.gift_catalog.remaining_stock, excluded.remaining_stock),
      accent_color = excluded.accent_color;
end $$;
