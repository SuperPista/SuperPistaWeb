exports.up = (pgm) => {
  pgm.addColumns("activation_codes", {
    // E-mail opcional para vincular códigos avulsos (sem pedido) à conta
    // do cliente em "Meus códigos".
    customer_email: {
      type: "varchar(254)",
      notNull: false,
    },

    // Observação administrativa interna (ex.: cortesia, reposição, venda externa).
    note: {
      type: "text",
      notNull: false,
    },

    // Quando preenchido, o código fica bloqueado para novas ativações e para
    // validação online em GET /api/v1/app/check-access.
    revoked_at: {
      type: "timestamptz",
      notNull: false,
    },
  });

  pgm.sql(`
    CREATE INDEX activation_codes_customer_email_lower_idx
    ON activation_codes (LOWER(customer_email))
    WHERE customer_email IS NOT NULL;
  `);
};

exports.down = false;
