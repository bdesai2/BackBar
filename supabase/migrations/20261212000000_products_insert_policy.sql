-- Allow signed-in users to add products that aren't in the shared catalog yet.
-- New rows must be unconfirmed; only the owner (via SQL editor / service role)
-- can mark a product confirmed. Existing rows can't be edited or deleted by clients.

create policy "products_insert_authenticated"
  on products for insert
  to authenticated
  with check (confirmed = false);
