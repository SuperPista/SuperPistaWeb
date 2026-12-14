exports.up = (pgm) => {
  pgm.addColumns("audit_logs", {
    target_order_id: {
      type: "uuid",
      references: "orders",
      onDelete: "SET NULL",
      notNull: false,
    },
    metadata: {
      type: "jsonb",
      notNull: false,
    },
  });

  pgm.createIndex("audit_logs", "target_order_id");
};

exports.down = false;
