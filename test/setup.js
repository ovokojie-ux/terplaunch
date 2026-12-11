// Loaded before every test file (npm test uses --import). Tests set process.env at the top of their file,
// but ES imports run first, so the server's config was already read by then and tests used the real
// database in data/. Setting these here, before anything is imported, keeps every test in memory.
process.env.DB_PATH ??= ':memory:';
process.env.SCHEDULER ??= '0';
