const db = require("../config/db");

const PUBLIC_USER_FIELDS = `
  id, email, full_name, role, is_active,
  business_name, tax_code, business_address,
  artist_name, bank_name, bank_account_number,
  created_at, updated_at
`;

const UserModel = {
    async findById(id) {
        const result = await db.query(`SELECT ${PUBLIC_USER_FIELDS} FROM users WHERE id = $1`, [id]);
        return result.rows[0] || null;
    },

    async findActiveById(id) {
        const result = await db.query(`SELECT ${PUBLIC_USER_FIELDS} FROM users WHERE id = $1 AND is_active = TRUE`, [
            id,
        ]);
        return result.rows[0] || null;
    },

    async findByEmailWithPassword(email) {
        const result = await db.query("SELECT * FROM users WHERE email = $1", [email.toLowerCase().trim()]);
        return result.rows[0] || null;
    },

    async existsByEmail(email) {
        const result = await db.query("SELECT id FROM users WHERE email = $1", [email.toLowerCase().trim()]);
        return result.rowCount > 0;
    },

    async getPasswordHashById(id) {
        const result = await db.query("SELECT password_hash FROM users WHERE id = $1", [id]);
        return result.rows[0]?.password_hash || null;
    },

    async create({
        email,
        passwordHash,
        fullName,
        role,
        businessName = null,
        taxCode = null,
        businessAddress = null,
        artistName = null,
        bankName = null,
        bankAccountNumber = null,
    }) {
        const result = await db.query(
            `INSERT INTO users (
        email, password_hash, full_name, role, is_active,
        business_name, tax_code, business_address,
        artist_name, bank_name, bank_account_number
      )
      VALUES ($1, $2, $3, $4, TRUE, $5, $6, $7, $8, $9, $10)
      RETURNING ${PUBLIC_USER_FIELDS}`,
            [
                email.toLowerCase().trim(),
                passwordHash,
                fullName.trim(),
                role,
                businessName,
                taxCode,
                businessAddress,
                artistName,
                bankName,
                bankAccountNumber,
            ],
        );
        return result.rows[0];
    },

    async updateProfile(
        userId,
        { fullName, businessName, taxCode, businessAddress, artistName, bankName, bankAccountNumber },
    ) {
        const result = await db.query(
            `UPDATE users
       SET full_name = COALESCE($1, full_name),
           business_name = COALESCE($2, business_name),
           tax_code = COALESCE($3, tax_code),
           business_address = COALESCE($4, business_address),
           artist_name = COALESCE($5, artist_name),
           bank_name = COALESCE($6, bank_name),
           bank_account_number = COALESCE($7, bank_account_number),
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $8
       RETURNING ${PUBLIC_USER_FIELDS}`,
            [fullName, businessName, taxCode, businessAddress, artistName, bankName, bankAccountNumber, userId],
        );
        return result.rows[0] || null;
    },

    async updatePassword(userId, newPasswordHash) {
        await db.query("UPDATE users SET password_hash = $1, updated_at = CURRENT_TIMESTAMP WHERE id = $2", [
            newPasswordHash,
            userId,
        ]);
    },

    async setActiveStatus(userId, isActive) {
        const result = await db.query(
            `UPDATE users
       SET is_active = $1, updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING ${PUBLIC_USER_FIELDS}`,
            [isActive, userId],
        );
        return result.rows[0] || null;
    },

    async findAllForAdmin({ role = "", isActive = undefined, search = "" }) {
        const result = await db.query(
            `SELECT ${PUBLIC_USER_FIELDS}
       FROM users
       WHERE ($1 = '' OR role = UPPER($1))
         AND ($2::BOOLEAN IS NULL OR is_active = $2::BOOLEAN)
         AND ($3 = '' OR email ILIKE '%' || $3 || '%' OR full_name ILIKE '%' || $3 || '%' OR COALESCE(business_name, '') ILIKE '%' || $3 || '%')
       ORDER BY created_at DESC`,
            [
                role.trim(),
                isActive === undefined || isActive === "" ? null : isActive === "true" || isActive === true,
                search.trim(),
            ],
        );
        return result.rows;
    },
};

module.exports = UserModel;
