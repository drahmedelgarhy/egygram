-- Egygram v15: Crisp 1-2 Word Global Gift Names (Synced across Web, iOS & Android)
do $$
begin
  update public.gift_catalog set name = 'وردة' where id = 'gift-velvet-rose';
  update public.gift_catalog set name = 'قهوة' where id = 'gift-royal-coffee';
  update public.gift_catalog set name = 'ياقوت' where id = 'gift-ruby-heart';
  update public.gift_catalog set name = 'عطر' where id = 'gift-emerald-perfume';
  update public.gift_catalog set name = 'خاتم ألماس' where id = 'gift-diamond-ring';
  update public.gift_catalog set name = 'أسد ذهبي' where id = 'gift-golden-lion';
  update public.gift_catalog set name = 'صقر' where id = 'gift-royal-falcon';
  update public.gift_catalog set name = 'تاج ملكي' where id = 'gift-royal-crown';
  update public.gift_catalog set name = 'ساعة سويسرية' where id = 'gift-luxury-watch';
  update public.gift_catalog set name = 'فيراري' where id = 'gift-ferrari-gt';
  update public.gift_catalog set name = 'لامبورجيني' where id = 'gift-lamborghini-svj';
  update public.gift_catalog set name = 'عنقاء' where id = 'gift-mythic-phoenix';
  update public.gift_catalog set name = 'طائرة خاصة' where id = 'gift-private-jet';
  update public.gift_catalog set name = 'هرم الجيزة' where id = 'gift-cyber-pyramid';
  update public.gift_catalog set name = 'بوجاتي' where id = 'gift-bugatti-hyper';
  update public.gift_catalog set name = 'قصر' where id = 'gift-imperial-palace';
end $$;
