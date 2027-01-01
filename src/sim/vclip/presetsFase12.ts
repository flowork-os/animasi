import type { VClipAction } from './types.ts';

/**
 * Fase 12 action catalog metadata (59 new actions: 34 duo + 25 solo).
 * Note: tie_shoelaces (#56), roll_car_window (#60), exit_tunnel_light (#62) already exist in VCLIP_ACTIONS.
 */
export const FASE12_VCLIP_ACTIONS: readonly { id: VClipAction; label: string; usesCar?: boolean; duoOnly?: boolean }[] = [
  // A. Duo rides & fun (13)
  { id: 'duo_ferris_ride', label: 'Naik Bianglala Berdua', duoOnly: true },
  { id: 'duo_roller_coaster', label: 'Naik Roller Coaster Berdua', duoOnly: true },
  { id: 'duo_carousel', label: 'Naik Komidi Putar Berdua', duoOnly: true },
  { id: 'duo_hot_air_balloon', label: 'Naik Balon Udara Berdua', duoOnly: true },
  { id: 'duo_tandem_bike', label: 'Sepeda Tandem Berdua', duoOnly: true },
  { id: 'duo_ferry_deck', label: 'Dek Kapal Feri Berdua', duoOnly: true },
  { id: 'duo_fly_kite', label: 'Main Layang-Layang Berdua', duoOnly: true },
  { id: 'duo_snow_play', label: 'Main Salju Berdua', duoOnly: true },
  { id: 'duo_night_bbq', label: 'BBQ Malam Berdua', duoOnly: true },
  { id: 'duo_claw_machine', label: 'Mesin Capit Boneka Berdua', duoOnly: true },
  { id: 'duo_night_market', label: 'Pasar Malam Lampion Berdua', duoOnly: true },
  { id: 'duo_karaoke', label: 'Karaoke Panggung Berdua', duoOnly: true },
  { id: 'duo_skating_pair', label: 'Skuter / Skate Berdua', duoOnly: true },
  // B. Duo romantic & sweet (9)
  { id: 'duo_share_earphone', label: 'Berbagi Satu Earphone', duoOnly: true },
  { id: 'duo_love_lock', label: 'Pasang Gembok Cinta', duoOnly: true },
  { id: 'duo_wish_ribbon', label: 'Ikat Pita Harapan', duoOnly: true },
  { id: 'duo_string_dance', label: 'Dansa Bawah Lampu String', duoOnly: true },
  { id: 'duo_meteor_shower', label: 'Nonton Hujan Meteor', duoOnly: true },
  { id: 'duo_wipe_rain', label: 'Menyeka Hujan di Rambut', duoOnly: true },
  { id: 'duo_share_jacket', label: 'Berbagi Jaket Hangat', duoOnly: true },
  { id: 'duo_draw_sand', label: 'Menulis di Pasir Pantai', duoOnly: true },
  { id: 'duo_release_lantern', label: 'Melepas Lampion Berdua', duoOnly: true },
  // C. Duo conflict & drama (6)
  { id: 'duo_grab_hand', label: 'Menahan Tangan Pergi', duoOnly: true },
  { id: 'duo_throw_ring', label: 'Lempar Cincin ke Meja', duoOnly: true },
  { id: 'duo_door_apart', label: 'Pintu Memisahkan Kita', duoOnly: true },
  { id: 'duo_brush_past', label: 'Berpapasan & Terdiam', duoOnly: true },
  { id: 'duo_rain_argue', label: 'Bertengkar di Hujan', duoOnly: true },
  { id: 'duo_turn_off_light', label: 'Matikan Lampu & Pergi', duoOnly: true },
  // D. Duo support & farewell (6)
  { id: 'duo_pinky_promise', label: 'Janji Kelingking', duoOnly: true },
  { id: 'duo_pull_train', label: 'Tarik Masuk Kereta', duoOnly: true },
  { id: 'duo_walk_gate', label: 'Antar Sampai Gerbang', duoOnly: true },
  { id: 'duo_stairs_rest', label: 'Duduk di Tangga Darurat', duoOnly: true },
  { id: 'duo_release_balloon', label: 'Lepas Balon Bersama', duoOnly: true },
  { id: 'duo_back_lean', label: 'Bersandar Punggung Kompak', duoOnly: true },
  // E. Solo melancholic & longing (7)
  { id: 'wait_bus_rain', label: 'Tunggu Bus di Halte Hujan' },
  { id: 'foggy_window_write', label: 'Tulis Nama di Kaca Berembun' },
  { id: 'cliff_watch', label: 'Menatap Laut dari Tebing' },
  { id: 'wait_phone_call', label: 'Menunggu Panggilan di Sofa' },
  { id: 'cold_glass_bar', label: 'Gelas Dingin di Meja Kosong' },
  { id: 'look_calendar', label: 'Melihat Kalender Bertanda' },
  { id: 'bridge_night_stand', label: 'Berdiri di Jembatan Malam' },
  // F. Solo conflict burst (6)
  { id: 'toss_phone_bed', label: 'Lempar Ponsel ke Sofa' },
  { id: 'push_chair', label: 'Mendorong Kursi Jatuh' },
  { id: 'crumple_paper', label: 'Meremas Kertas Lirik' },
  { id: 'drop_photo_frame', label: 'Menjatuhkan Bingkai Foto' },
  { id: 'kneel_exhausted', label: 'Berlutut Kehabisan Tenaga' },
  { id: 'grip_fence_rain', label: 'Menggenggam Pagar di Hujan' },
  // G. Solo calm & nostalgic (7)
  { id: 'play_vinyl', label: 'Putar Piringan Hitam Vinyl' },
  { id: 'brew_pourover', label: 'Seduh Kopi Pour-Over' },
  { id: 'light_candle', label: 'Nyalakan Lilin Aromaterapi' },
  { id: 'read_hammock', label: 'Baca Buku di Hammock' },
  { id: 'fly_kite_solo', label: 'Terbangkan Layang Sendiri' },
  { id: 'feed_stray_cat', label: 'Beri Makan Kucing Taman' },
  { id: 'dip_feet_water', label: 'Celup Kaki di Tepi Air' },
  // H. Solo hope & rising (5 new)
  { id: 'open_gate_out', label: 'Buka Gerbang Keluar Rumah' },
  { id: 'climb_rooftop_stairs', label: 'Naik Tangga Menuju Atap' },
  { id: 'tag_suitcase', label: 'Tempel Stiker Tiket Koper' },
  { id: 'stand_boat_bow', label: 'Berdiri di Haluan Kapal' },
  { id: 'turn_on_lamp', label: 'Nyalakan Lampu Meja Baru' },
];
