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
INSERT INTO devices VALUES ('e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', 'iPhone Mama', '7baa3c15280e52f89c96388a7dcfed0ae4089d22f4d18a2a962e5214ccd8d1b4', 'approved', '6970', 1798478616834, 1798478616834);
INSERT INTO devices VALUES ('37ebdda6-c6df-4ee8-970d-1a7a5dc3e91e', 'Papa''s iPhone', '930122d84c4d9a2667f24190e1fcdc6b93fa4d916b71d6c6d383be3201e5bf11', 'approved', '7920', 1798478616846, 1798478616846);
INSERT INTO devices VALUES ('579397d6-0750-44e8-ab02-0fe595870959', 'Altes iPad', '8e06b303a3038765ed9f1b7d67865338e8e0ccc71f5b3680f8a9343a6745a221', 'locked', '6573', 1798478616856, 1798478616856);
INSERT INTO devices VALUES ('783faddb-5bc8-4d94-89a9-d52dc936bb45', 'Neues Handy', 'bbb5df3a12fa23d3509d3f29e18bb8d9058caf71564d437e0f46f7d10a7cd266', 'pending', '8934', 1798478616869, 1798478616869);
INSERT INTO entries VALUES ('entry-000000', 1, 1760000000000, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000000","type":"toilet","at":1760000000000,"createdAt":1760000000000,"updatedAt":1760000000000,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000001', 41, 1760000001001, '37ebdda6-c6df-4ee8-970d-1a7a5dc3e91e', '{"id":"entry-000001","type":"seizure","at":1760000060000,"createdAt":1760000000000,"updatedAt":1760000001001,"values":{"size":"small","note":"it''s shorter"}}');
INSERT INTO entries VALUES ('entry-000002', 3, 1760000000002, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000002","type":"toilet","at":1760000120000,"createdAt":1760000000000,"updatedAt":1760000000002,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000003', 4, 1760000000003, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000003","type":"seizure","at":1760000180000,"createdAt":1760000000000,"updatedAt":1760000000003,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 3 – müde, „ruhig“ 😴"},"deletedAt":1760000000003}');
INSERT INTO entries VALUES ('entry-000004', 5, 1760000000004, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000004","type":"toilet","at":1760000240000,"createdAt":1760000000000,"updatedAt":1760000000004,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000005', 6, 1760000000005, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000005","type":"seizure","at":1760000300000,"createdAt":1760000000000,"updatedAt":1760000000005,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 5 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000006', 7, 1760000000006, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000006","type":"toilet","at":1760000360000,"createdAt":1760000000000,"updatedAt":1760000000006,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000007', 8, 1760000000007, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000007","type":"seizure","at":1760000420000,"createdAt":1760000000000,"updatedAt":1760000000007,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 7 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000008', 9, 1760000000008, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000008","type":"toilet","at":1760000480000,"createdAt":1760000000000,"updatedAt":1760000000008,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000009', 10, 1760000000009, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000009","type":"seizure","at":1760000540000,"createdAt":1760000000000,"updatedAt":1760000000009,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 9 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000010', 11, 1760000000010, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000010","type":"toilet","at":1760000600000,"createdAt":1760000000000,"updatedAt":1760000000010,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000011', 12, 1760000000011, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000011","type":"seizure","at":1760000660000,"createdAt":1760000000000,"updatedAt":1760000000011,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 11 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000012', 13, 1760000000012, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000012","type":"toilet","at":1760000720000,"createdAt":1760000000000,"updatedAt":1760000000012,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000013', 14, 1760000000013, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000013","type":"seizure","at":1760000780000,"createdAt":1760000000000,"updatedAt":1760000000013,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 13 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000014', 15, 1760000000014, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000014","type":"toilet","at":1760000840000,"createdAt":1760000000000,"updatedAt":1760000000014,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000015', 16, 1760000000015, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000015","type":"seizure","at":1760000900000,"createdAt":1760000000000,"updatedAt":1760000000015,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 15 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000016', 17, 1760000000016, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000016","type":"toilet","at":1760000960000,"createdAt":1760000000000,"updatedAt":1760000000016,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000017', 18, 1760000000017, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000017","type":"seizure","at":1760001020000,"createdAt":1760000000000,"updatedAt":1760000000017,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 17 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000018', 19, 1760000000018, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000018","type":"toilet","at":1760001080000,"createdAt":1760000000000,"updatedAt":1760000000018,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000019', 20, 1760000000019, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000019","type":"seizure","at":1760001140000,"createdAt":1760000000000,"updatedAt":1760000000019,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 19 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000020', 21, 1760000000020, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000020","type":"toilet","at":1760001200000,"createdAt":1760000000000,"updatedAt":1760000000020,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000021', 22, 1760000000021, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000021","type":"seizure","at":1760001260000,"createdAt":1760000000000,"updatedAt":1760000000021,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 21 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000022', 23, 1760000000022, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000022","type":"toilet","at":1760001320000,"createdAt":1760000000000,"updatedAt":1760000000022,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000023', 24, 1760000000023, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000023","type":"seizure","at":1760001380000,"createdAt":1760000000000,"updatedAt":1760000000023,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 23 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000024', 25, 1760000000024, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000024","type":"toilet","at":1760001440000,"createdAt":1760000000000,"updatedAt":1760000000024,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000025', 26, 1760000000025, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000025","type":"seizure","at":1760001500000,"createdAt":1760000000000,"updatedAt":1760000000025,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 25 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000026', 27, 1760000000026, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000026","type":"toilet","at":1760001560000,"createdAt":1760000000000,"updatedAt":1760000000026,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000027', 28, 1760000000027, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000027","type":"seizure","at":1760001620000,"createdAt":1760000000000,"updatedAt":1760000000027,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 27 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000028', 29, 1760000000028, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000028","type":"toilet","at":1760001680000,"createdAt":1760000000000,"updatedAt":1760000000028,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000029', 30, 1760000000029, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000029","type":"seizure","at":1760001740000,"createdAt":1760000000000,"updatedAt":1760000000029,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 29 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000030', 31, 1760000000030, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000030","type":"toilet","at":1760001800000,"createdAt":1760000000000,"updatedAt":1760000000030,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000031', 32, 1760000000031, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000031","type":"seizure","at":1760001860000,"createdAt":1760000000000,"updatedAt":1760000000031,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 31 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000032', 33, 1760000000032, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000032","type":"toilet","at":1760001920000,"createdAt":1760000000000,"updatedAt":1760000000032,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000033', 34, 1760000000033, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000033","type":"seizure","at":1760001980000,"createdAt":1760000000000,"updatedAt":1760000000033,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 33 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000034', 35, 1760000000034, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000034","type":"toilet","at":1760002040000,"createdAt":1760000000000,"updatedAt":1760000000034,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000035', 36, 1760000000035, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000035","type":"seizure","at":1760002100000,"createdAt":1760000000000,"updatedAt":1760000000035,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 35 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000036', 37, 1760000000036, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000036","type":"toilet","at":1760002160000,"createdAt":1760000000000,"updatedAt":1760000000036,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000037', 38, 1760000000037, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000037","type":"seizure","at":1760002220000,"createdAt":1760000000000,"updatedAt":1760000000037,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 37 – müde, „ruhig“ 😴"}}');
INSERT INTO entries VALUES ('entry-000038', 39, 1760000000038, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000038","type":"toilet","at":1760002280000,"createdAt":1760000000000,"updatedAt":1760000000038,"values":{"method":"catheter","diaper":true,"urine":2,"urineNote":"","stool":5,"position":"wet"}}');
INSERT INTO entries VALUES ('entry-000039', 40, 1760000000039, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000039","type":"seizure","at":1760002340000,"createdAt":1760000000000,"updatedAt":1760000000039,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 39 – müde, „ruhig“ 😴"}}');
INSERT INTO history VALUES (1, 'entry-000001', 1760000000001, 'e5cb0cd9-dfd1-4e48-8e11-7bf2c46cea70', '{"id":"entry-000001","type":"seizure","at":1760000060000,"createdAt":1760000000000,"updatedAt":1760000000001,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 1 – müde, „ruhig“ 😴"}}', 1798478616884);
INSERT INTO history VALUES (2, 'entry-000005', 5, '37ebdda6-c6df-4ee8-970d-1a7a5dc3e91e', '{"id":"entry-000005","type":"seizure","at":1760000300000,"createdAt":1760000000000,"updatedAt":5,"values":{"size":"big","state":"awake","duration":90,"note":"Nr. 5 – müde, „ruhig“ 😴"}}', 1798478616884);
INSERT INTO meta VALUES ('epoch', '57a90c67-4439-4d15-a6bc-c345c3985199');
INSERT INTO meta VALUES ('app_version', '0.1.0');
INSERT INTO meta VALUES ('setup_open', '0');
