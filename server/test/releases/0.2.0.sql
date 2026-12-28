PRAGMA application_id = 1162101849;
PRAGMA user_version = 1;
CREATE TABLE devices (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      status TEXT NOT NULL CHECK (status IN ('pending', 'approved', 'locked')),
      number TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      seen_at INTEGER NOT NULL
    ) STRICT;
CREATE TABLE entries (
      id TEXT PRIMARY KEY,
      seq INTEGER NOT NULL UNIQUE,
      updated_at INTEGER NOT NULL,
      device_id TEXT NOT NULL,
      body TEXT NOT NULL
    ) STRICT;
CREATE TABLE history (
      id INTEGER PRIMARY KEY,
      entry_id TEXT NOT NULL,
      updated_at INTEGER NOT NULL,
      device_id TEXT NOT NULL,
      body TEXT NOT NULL,
      stored_at INTEGER NOT NULL
    ) STRICT;
CREATE TABLE meta (key TEXT PRIMARY KEY, value TEXT NOT NULL) STRICT;
CREATE INDEX history_entry ON history (entry_id);
INSERT INTO devices VALUES ('7bdf50b4-7a7f-4342-b652-1e8b5983515b', 'iPhone Mama', '80d528a46e3a4741bd912d71c080a4324e5f88cbcca81a4670373e2c13a3ad11', 'approved', '7948', 1798492005773, 1798492005773);
INSERT INTO devices VALUES ('ac9b3b79-2bad-4ac5-a8b5-c2436b0db6e5', 'Papa''s iPhone', '6e41d3a3946cc486e19c4515bc58180df56bcaa7f46f20bab15cc8005f93b84c', 'approved', '5621', 1798492005785, 1798492005785);
INSERT INTO devices VALUES ('6ceb8270-c864-4e32-a110-09845183749e', 'Altes iPad', 'ec8160eeb2da65dba5743a45a091f6dd6a110e6c7739882315f1913538193262', 'locked', '1667', 1798492005791, 1798492005791);
INSERT INTO devices VALUES ('b40473c2-369a-41e8-b965-2cee64f9e36b', 'Neues Handy', '93259ca2fd53528411bf04ab6ad17555b336087554dbeff4ff0642e56780997f', 'pending', '5931', 1798492005797, 1798492005797);
INSERT INTO entries VALUES ('entry-000000', 1, 1760000000000, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000000","type":"toilet","at":1760000000000,"createdAt":1760000000000,"updatedAt":1760000000000,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000001', 41, 1760000001001, 'ac9b3b79-2bad-4ac5-a8b5-c2436b0db6e5', '{"id":"entry-000001","type":"seizure","at":1760000060000,"createdAt":1760000000000,"updatedAt":1760000001001,"values":{"size":"small","note":"it''s shorter"}}');
INSERT INTO entries VALUES ('entry-000002', 3, 1760000000002, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000002","type":"toilet","at":1760000120000,"createdAt":1760000000000,"updatedAt":1760000000002,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000003', 4, 1760000000003, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000003","type":"seizure","at":1760000180000,"createdAt":1760000000000,"updatedAt":1760000000003,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 3 – müde, „ruhig“ 😴"},"deletedAt":1760000000003}');
INSERT INTO entries VALUES ('entry-000004', 5, 1760000000004, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000004","type":"toilet","at":1760000240000,"createdAt":1760000000000,"updatedAt":1760000000004,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000005', 6, 1760000000005, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000005","type":"seizure","at":1760000300000,"createdAt":1760000000000,"updatedAt":1760000000005,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 5 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000006', 7, 1760000000006, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000006","type":"toilet","at":1760000360000,"createdAt":1760000000000,"updatedAt":1760000000006,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000007', 8, 1760000000007, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000007","type":"seizure","at":1760000420000,"createdAt":1760000000000,"updatedAt":1760000000007,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 7 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000008', 9, 1760000000008, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000008","type":"toilet","at":1760000480000,"createdAt":1760000000000,"updatedAt":1760000000008,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000009', 10, 1760000000009, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000009","type":"seizure","at":1760000540000,"createdAt":1760000000000,"updatedAt":1760000000009,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 9 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000010', 11, 1760000000010, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000010","type":"toilet","at":1760000600000,"createdAt":1760000000000,"updatedAt":1760000000010,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000011', 12, 1760000000011, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000011","type":"seizure","at":1760000660000,"createdAt":1760000000000,"updatedAt":1760000000011,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 11 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000012', 13, 1760000000012, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000012","type":"toilet","at":1760000720000,"createdAt":1760000000000,"updatedAt":1760000000012,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000013', 14, 1760000000013, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000013","type":"seizure","at":1760000780000,"createdAt":1760000000000,"updatedAt":1760000000013,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 13 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000014', 15, 1760000000014, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000014","type":"toilet","at":1760000840000,"createdAt":1760000000000,"updatedAt":1760000000014,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000015', 16, 1760000000015, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000015","type":"seizure","at":1760000900000,"createdAt":1760000000000,"updatedAt":1760000000015,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 15 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000016', 17, 1760000000016, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000016","type":"toilet","at":1760000960000,"createdAt":1760000000000,"updatedAt":1760000000016,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000017', 18, 1760000000017, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000017","type":"seizure","at":1760001020000,"createdAt":1760000000000,"updatedAt":1760000000017,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 17 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000018', 19, 1760000000018, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000018","type":"toilet","at":1760001080000,"createdAt":1760000000000,"updatedAt":1760000000018,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000019', 20, 1760000000019, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000019","type":"seizure","at":1760001140000,"createdAt":1760000000000,"updatedAt":1760000000019,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 19 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000020', 21, 1760000000020, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000020","type":"toilet","at":1760001200000,"createdAt":1760000000000,"updatedAt":1760000000020,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000021', 22, 1760000000021, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000021","type":"seizure","at":1760001260000,"createdAt":1760000000000,"updatedAt":1760000000021,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 21 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000022', 23, 1760000000022, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000022","type":"toilet","at":1760001320000,"createdAt":1760000000000,"updatedAt":1760000000022,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000023', 24, 1760000000023, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000023","type":"seizure","at":1760001380000,"createdAt":1760000000000,"updatedAt":1760000000023,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 23 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000024', 25, 1760000000024, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000024","type":"toilet","at":1760001440000,"createdAt":1760000000000,"updatedAt":1760000000024,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000025', 26, 1760000000025, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000025","type":"seizure","at":1760001500000,"createdAt":1760000000000,"updatedAt":1760000000025,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 25 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000026', 27, 1760000000026, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000026","type":"toilet","at":1760001560000,"createdAt":1760000000000,"updatedAt":1760000000026,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000027', 28, 1760000000027, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000027","type":"seizure","at":1760001620000,"createdAt":1760000000000,"updatedAt":1760000000027,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 27 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000028', 29, 1760000000028, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000028","type":"toilet","at":1760001680000,"createdAt":1760000000000,"updatedAt":1760000000028,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000029', 30, 1760000000029, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000029","type":"seizure","at":1760001740000,"createdAt":1760000000000,"updatedAt":1760000000029,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 29 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000030', 31, 1760000000030, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000030","type":"toilet","at":1760001800000,"createdAt":1760000000000,"updatedAt":1760000000030,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000031', 32, 1760000000031, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000031","type":"seizure","at":1760001860000,"createdAt":1760000000000,"updatedAt":1760000000031,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 31 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000032', 33, 1760000000032, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000032","type":"toilet","at":1760001920000,"createdAt":1760000000000,"updatedAt":1760000000032,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000033', 34, 1760000000033, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000033","type":"seizure","at":1760001980000,"createdAt":1760000000000,"updatedAt":1760000000033,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 33 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000034', 35, 1760000000034, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000034","type":"toilet","at":1760002040000,"createdAt":1760000000000,"updatedAt":1760000000034,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000035', 36, 1760000000035, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000035","type":"seizure","at":1760002100000,"createdAt":1760000000000,"updatedAt":1760000000035,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 35 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000036', 37, 1760000000036, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000036","type":"toilet","at":1760002160000,"createdAt":1760000000000,"updatedAt":1760000000036,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000037', 38, 1760000000037, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000037","type":"seizure","at":1760002220000,"createdAt":1760000000000,"updatedAt":1760000000037,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 37 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000038', 39, 1760000000038, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000038","type":"toilet","at":1760002280000,"createdAt":1760000000000,"updatedAt":1760000000038,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000039', 40, 1760000000039, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000039","type":"seizure","at":1760002340000,"createdAt":1760000000000,"updatedAt":1760000000039,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 39 – müde, „ruhig“ 😴"}}');
INSERT INTO history VALUES (1, 'entry-000001', 1760000000001, '7bdf50b4-7a7f-4342-b652-1e8b5983515b', '{"id":"entry-000001","type":"seizure","at":1760000060000,"createdAt":1760000000000,"updatedAt":1760000000001,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 1 – müde, „ruhig“ 😴"}}', 1798492005804);
INSERT INTO history VALUES (2, 'entry-000005', 5, 'ac9b3b79-2bad-4ac5-a8b5-c2436b0db6e5', '{"id":"entry-000005","type":"seizure","at":1760000300000,"createdAt":1760000000000,"updatedAt":5,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 5 – müde, „ruhig“ 😴"}}', 1798492005804);
INSERT INTO meta VALUES ('epoch', '65829201-e3b2-4d3b-9311-3d3b7b8baa0c');
INSERT INTO meta VALUES ('app_version', '0.2.0');
INSERT INTO meta VALUES ('setup_open', '0');
