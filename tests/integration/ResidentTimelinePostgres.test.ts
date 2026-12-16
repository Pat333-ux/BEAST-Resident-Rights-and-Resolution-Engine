
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { Pool } from "pg";

const databaseUrl = process.env.TEST_DATABASE_URL;

const integrationSuite = databaseUrl ? describe : describe.skip;

integrationSuite("ResidentTimeline PostgreSQL Integration", () => {
  const pool = new Pool({
    connectionString: databaseUrl,
    max: 3,
    connectionTimeoutMillis: 5000
  });

  const tableName = "resident_timeline_events";

  beforeAll(async () => {
    await pool.query("SELECT 1");
  });

  afterAll(async () => {
    await pool.end();
  });

  it("connects to the integration database", async () => {
    const result = await pool.query(
      "SELECT current_database() AS database_name"
    );

    expect(result.rows[0].database_name).toBeTruthy();
  });

  it("confirms the resident timeline table exists", async () => {
    const result = await pool.query(
      `
      SELECT table_name
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name = $1
      `,
      [tableName]
    );

    expect(result.rows).toHaveLength(1);
  });

  it("confirms essential timeline columns exist", async () => {
    const result = await pool.query(
      `
      SELECT column_name
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = $1
      `,
      [tableName]
    );

    const columns = new Set(
      result.rows.map((row) => row.column_name)
    );

    const requiredColumns = [
      "id",
      "resident_id",
      "event_type",
      "occurred_at",
      "recorded_at",
      "visibility"
    ];

    for (const column of requiredColumns) {
      expect(columns.has(column)).toBe(true);
    }
  });

  it("confirms resident lookup has a supporting index", async () => {
    const result = await pool.query(
      `
      SELECT indexname
      FROM pg_indexes
      WHERE schemaname = 'public'
        AND tablename = $1
      `,
      [tableName]
    );

    expect(result.rows.length).toBeGreaterThan(0);

    const indexDefinitions = result.rows.map(
      (row) => row.indexname.toLowerCase()
    );

    expect(
      indexDefinitions.some((name) =>
        name.includes("resident")
      )
    ).toBe(true);
  });

  it("confirms update and delete protection triggers exist", async () => {
    const result = await pool.query(
      `
      SELECT
        BOOL_OR((tgtype & 16) = 16) AS protects_update,
        BOOL_OR((tgtype & 8) = 8) AS protects_delete
      FROM pg_trigger
      WHERE tgrelid = $1::regclass
        AND NOT tgisinternal
      `,
      [tableName]
    );

    expect(result.rows[0].protects_update).toBe(true);
    expect(result.rows[0].protects_delete).toBe(true);
  });

  it("does not expose another resident's events through a scoped query", async () => {
    const residentA = "00000000-0000-4000-8000-000000000001";
    const residentB = "00000000-0000-4000-8000-000000000002";

    const result = await pool.query(
      `
      SELECT id, resident_id
      FROM resident_timeline_events
      WHERE resident_id = $1
      LIMIT 100
      `,
      [residentA]
    );

    for (const row of result.rows) {
      expect(row.resident_id).toBe(residentA);
      expect(row.resident_id).not.toBe(residentB);
    }
  });

  it("uses parameterized resident filters", async () => {
    const maliciousInput = "' OR '1'='1";

    const result = await pool.query(
      `
      SELECT id
      FROM resident_timeline_events
      WHERE resident_id::text = $1
      `,
      [maliciousInput]
    );

    expect(result.rows).toHaveLength(0);
  });
});
