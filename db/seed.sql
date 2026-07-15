-- ============================================
-- SpeakDesk — seed.sql
-- CATATAN: buat user auth dulu lewat Supabase Dashboard
-- (Authentication > Users > Add user), lalu ganti UUID di bawah
-- dengan UUID user yang terbentuk.
-- ============================================

-- GANTI UUID INI:
-- dosen@udb.ac.id      -> 00000000-0000-0000-0000-000000000001
-- mhs1@student.udb.ac.id -> 00000000-0000-0000-0000-000000000002
-- mhs2@student.udb.ac.id -> 00000000-0000-0000-0000-000000000003

insert into profiles (id, full_name, nim, role) values
  ('00000000-0000-0000-0000-000000000001', 'Dosen ESP', null, 'lecturer'),
  ('00000000-0000-0000-0000-000000000002', 'Mahasiswa Satu', '230101001', 'student'),
  ('00000000-0000-0000-0000-000000000003', 'Mahasiswa Dua', '230101002', 'student');

insert into units (id, title, scenario_type, description, prompt, audio_path, order_index, is_published, created_by) values
  ('10000000-0000-0000-0000-000000000001',
   'Bug Report Call',
   'debugging',
   'Seorang klien menelepon melaporkan error saat login ke aplikasi. Dengarkan keluhannya, lalu respons sebagai developer.',
   'You are the developer. Respond to the client: acknowledge the issue, explain one possible cause of the login error, and tell them what you will do next.',
   'scenarios/dummy-1.mp3', 1, true,
   '00000000-0000-0000-0000-000000000001'),
  ('10000000-0000-0000-0000-000000000002',
   'Daily Standup Update',
   'project_update',
   'Tim mengadakan daily standup. Dengarkan update rekan timmu, lalu sampaikan progres pekerjaanmu sendiri.',
   'It is your turn in the standup. Briefly report: what you finished yesterday, what you will work on today, and one blocker you have.',
   'scenarios/dummy-2.mp3', 2, true,
   '00000000-0000-0000-0000-000000000001');

insert into questions (id, unit_id, question_text, order_index) values
  ('20000000-0000-0000-0000-000000000001',
   '10000000-0000-0000-0000-000000000001',
   'What problem is the client reporting?', 1),
  ('20000000-0000-0000-0000-000000000002',
   '10000000-0000-0000-0000-000000000001',
   'What does the client want the developer to do?', 2);

insert into question_options (question_id, option_text, is_correct) values
  ('20000000-0000-0000-0000-000000000001', 'The app crashes when uploading files', false),
  ('20000000-0000-0000-0000-000000000001', 'Users cannot log in to the application', true),
  ('20000000-0000-0000-0000-000000000001', 'The website loads too slowly', false),
  ('20000000-0000-0000-0000-000000000001', 'The payment feature is broken', false),
  ('20000000-0000-0000-0000-000000000002', 'Ignore the issue until next week', false),
  ('20000000-0000-0000-0000-000000000002', 'Investigate and fix the problem soon', true),
  ('20000000-0000-0000-0000-000000000002', 'Delete the user accounts', false),
  ('20000000-0000-0000-0000-000000000002', 'Redesign the whole application', false);
