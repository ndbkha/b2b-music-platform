const fs = require('node:fs/promises');
const path = require('node:path');

const migrationPath = process.env.CERTIFICATE_MIGRATION_PATH || path.resolve(
    __dirname, '../../../db-init/migrations/2026-11-18-certificate-revocation.sql',
);

async function ensureCertificateSchema(database, { apply = false } = {}) {
    return database.withTransaction(async client => {
        // Multiple development processes must not apply the same DDL concurrently.
        await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', ['b2b-certificate-revocation']);
        const result = await client.query(`SELECT
            to_regclass('certificates') IS NOT NULL AS table_exists,
            (SELECT COUNT(*) = 3 FROM information_schema.columns
             WHERE table_schema = current_schema() AND table_name = 'certificates'
               AND column_name IN ('revoked_at', 'revoked_by', 'revoked_reason'))
            AND EXISTS (SELECT 1 FROM pg_constraint
                WHERE conrelid = to_regclass('certificates') AND conname = 'chk_certificates_revocation') AS ready`);
        const schema = result.rows[0];
        if (!schema?.table_exists) throw new Error('Database is not initialized: certificates table is missing.');
        if (schema.ready) return false;
        if (!apply) throw new Error('Certificate database migration is required. Run npm run migrate before starting production.');
        const sql = await fs.readFile(migrationPath, 'utf8');
        await client.query(sql);
        return true;
    });
}

async function ensureLicensingSchema(database, { apply = false } = {}) {
    return database.withTransaction(async client => {
        await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', ['b2b-license-plans-v1']);
        const result = await client.query("SELECT to_regclass('license_orders') IS NOT NULL AS ready");
        if (result.rows[0]?.ready) return false;
        if (!apply) throw new Error('License plan migration required. Run npm run migrate.');
        await client.query(await fs.readFile(path.join(path.dirname(migrationPath), '2026-11-25-license-plans.sql'), 'utf8'));
        return true;
    });
}
async function ensureRightsSchema(database, { apply = false } = {}) {
    return database.withTransaction(async client => {
        await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', ['b2b-rights-compliance-v1']);
        const ready = await client.query("SELECT to_regclass('active_stream_leases') IS NOT NULL AS ready");
        if (ready.rows[0]?.ready) return false;
        if (!apply) throw new Error('Rights compliance migration required. Run npm run migrate.');
        await client.query(await fs.readFile(path.join(path.dirname(migrationPath), '2026-11-26-rights-compliance.sql'), 'utf8'));
        return true;
    });
}
module.exports = { ensureCertificateSchema, ensureLicensingSchema, ensureRightsSchema };

if (require.main === module) {
    const db = require('./db');
    (async () => [
        await ensureCertificateSchema(db, { apply: true }),
        await ensureLicensingSchema(db, { apply: true }),
        await ensureRightsSchema(db, { apply: true }),
    ])()
        .then(changes => console.log(changes.some(Boolean) ? 'Database migrations applied; existing data preserved.' : 'Database schemas are up to date.'))
        .catch(error => { console.error('Migration failed:', error.message); process.exitCode = 1; })
        .finally(() => db.pool.end());
}
