-- Egygram v5: 16 Curated Studio 3D Gifts (5 Stars to 1,000 Stars)
do $$
begin
  insert into public.gift_catalog (id, name, stars_cost, tier, total_edition, remaining_stock, accent_color)
  values
    ('gift-velvet-rose', 'الوردة المخملية', 5, 'classic', null, null, '#D63B4E'),
    ('gift-glass-heart', 'القلب الزجاجي', 10, 'classic', null, null, '#E55B7A'),
    ('gift-latte-cup', 'فنجان لاتيه بالرغوة', 15, 'classic', null, null, '#8B6F56'),
    ('gift-party-cupcake', 'كب كيك الاحتفال', 25, 'classic', null, null, '#D19A45'),
    ('gift-plush-bear', 'دبدوب القلوب', 35, 'classic', null, null, '#A47148'),
    ('gift-luxury-bouquet', 'باقة الزهور الفاخرة', 50, 'classic', null, null, '#C0394B'),
    ('gift-crystal-perfume', 'العطر الملكي الزجاجي', 75, 'classic', null, null, '#C89B3C'),
    ('gift-diamond-ring', 'خاتم الألماس الملكي', 100, 'limited', 1000, 1000, '#2C4A7E'),
    ('gift-vip-sunglasses', 'نظارة النجوم الذهبية', 150, 'limited', 800, 800, '#2B629B'),
    ('gift-champion-trophy', 'كأس البطولة الذهبي', 200, 'limited', 600, 600, '#C5922E'),
    ('gift-space-rocket', 'صاروخ الفضاء السريع', 250, 'limited', 500, 500, '#3674B5'),
    ('gift-royal-crown', 'تاج الملك المرصع', 350, 'limited', 400, 400, '#C5922E'),
    ('gift-celestial-diamond', 'الماسة السماوية النقية', 500, 'premium', 250, 250, '#7AA9D6'),
    ('gift-hyper-car', 'السيارة الرياضية الفاخرة', 650, 'premium', 150, 150, '#6B7280'),
    ('gift-luxury-yacht', 'يخت البحر الأحمر الفاخر', 800, 'premium', 100, 100, '#2D8A9C'),
    ('gift-golden-lion', 'الأسد الذهبي الملكي', 1000, 'premium', 50, 50, '#B8862D')
  on conflict (id) do update
  set name = excluded.name,
      stars_cost = excluded.stars_cost,
      tier = excluded.tier,
      total_edition = coalesce(public.gift_catalog.total_edition, excluded.total_edition),
      remaining_stock = coalesce(public.gift_catalog.remaining_stock, excluded.remaining_stock),
      accent_color = excluded.accent_color;
end $$;
