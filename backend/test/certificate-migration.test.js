const { test } = require('node:test');
const assert = require('node:assert/strict');
const { ensureCertificateSchema } = require('../src/config/migrate');

function database(schemaReady, tableExists = true) {
  const statements = [];
  return { statements, withTransaction: async callback => callback({
    query: async sql => {
      statements.push(sql);
      if (sql.includes('information_schema.columns')) return { rows: [{ ready: schemaReady, table_exists: tableExists }] };
      return { rows: [] };
    },
  }) };
}

test('an older development database receives the additive revocation migration', async () => {
  const db = database(false);
  assert.equal(await ensureCertificateSchema(db, { apply: true }), true);
  const ddl = db.statements.find(sql => sql.includes('ALTER TABLE certificates'));
  assert.ok(ddl);
  for (const name of ['revoked_at', 'revoked_by', 'revoked_reason']) assert.ok(ddl.includes(name));
  assert.doesNotMatch(ddl, /DROP TABLE|TRUNCATE|DELETE FROM|INSERT INTO users/i);
});

test('an up-to-date database is left unchanged on repeated starts', async () => {
  const db = database(true);
  assert.equal(await ensureCertificateSchema(db, { apply: true }), false);
  assert.equal(db.statements.some(sql => sql.includes('ALTER TABLE')), false);
});

test('production reports a missing migration without applying DDL automatically', async () => {
  const db = database(false);
  await assert.rejects(ensureCertificateSchema(db, { apply: false }), /npm run migrate/);
  assert.equal(db.statements.some(sql => sql.includes('ALTER TABLE')), false);
});

test('a missing database table is reported without creating or resetting user data', async () => {
  const db = database(false, false);
  await assert.rejects(ensureCertificateSchema(db, { apply: true }), /not initialized/);
  assert.equal(db.statements.some(sql => sql.includes('ALTER TABLE')), false);
});
