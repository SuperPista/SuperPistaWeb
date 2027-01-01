exports.up = (pgm) => {
  pgm.addColumns("orders", {
    // Etapa operacional após a confirmação do pagamento, refletida na página
    // pública do pedido (/pedido/[id]) e controlada pelo painel administrativo.
    fulfillment_status: {
      type: "varchar(32)",
      notNull: true,
      default: "awaiting_production",
      check:
        "fulfillment_status IN ('awaiting_production', 'in_production', 'shipped', 'delivered')",
    },

    tracking_code: {
      type: "varchar(64)",
      notNull: false,
    },

    tracking_url: {
      type: "text",
      notNull: false,
    },

    carrier: {
      type: "varchar(64)",
      notNull: false,
    },

    // Anotações privadas da operação: nunca saem em order.toPublic().
    internal_notes: {
      type: "text",
      notNull: false,
    },

    shipped_at: {
      type: "timestamptz",
      notNull: false,
    },

    delivered_at: {
      type: "timestamptz",
      notNull: false,
    },

    shipping_email_sent_at: {
      type: "timestamptz",
      notNull: false,
    },
  });
};

exports.down = false;
