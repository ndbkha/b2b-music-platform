const { test } = require("node:test");
const assert = require("node:assert/strict");
const db = require("../src/config/db");
const SubscriptionModel = require("../src/models/subscription.model");

test("active subscription lookup enforces current start and end dates", async () => {
    const originalQuery = db.query;
    const originalSync = SubscriptionModel.syncLifecycle;
    let statement;
    let parameters;
    try {
        SubscriptionModel.syncLifecycle = async () => {};
        db.query = async (sql, params) => {
            statement = sql;
            parameters = params;
            return { rows: [] };
        };
        assert.equal(await SubscriptionModel.findActiveSubscription(2, 42), null);
        assert.deepEqual(parameters, [2, 42]);
        assert.match(statement, /status\s*=\s*'ACTIVE'/);
        assert.match(statement, /start_date\s*<=\s*CURRENT_TIMESTAMP/);
        assert.match(statement, /end_date\s*>\s*CURRENT_TIMESTAMP/);
    } finally {
        db.query = originalQuery;
        SubscriptionModel.syncLifecycle = originalSync;
    }
});
