exports.up = (pgm) => {
  pgm.createTable("store_settings", {
    id: {
      type: "varchar(32)",
      primaryKey: true,
      check: "id = 'default'",
    },
    sales_paused: {
      type: "boolean",
      notNull: true,
      default: false,
    },
    updated_by: {
      type: "uuid",
      references: "users",
      onDelete: "SET NULL",
      notNull: false,
    },
    updated_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("timezone('utc', now())"),
    },
  });

  pgm.sql(
    "INSERT INTO store_settings (id, sales_paused) VALUES ('default', false) ON CONFLICT (id) DO NOTHING;",
  );
};

exports.down = false;
