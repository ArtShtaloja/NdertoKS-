ALTER TABLE expenses
    ADD CONSTRAINT fk_expenses_invoice FOREIGN KEY (invoice_id) REFERENCES documents (id);
