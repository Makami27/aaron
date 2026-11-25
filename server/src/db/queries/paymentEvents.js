// All SQL about received payment webhooks.

// Returns false if this event is already here. If another copy is being handled right now, the
// INSERT waits for that transaction to finish before deciding.
export async function insertPaymentEvent(client, { event, data }) {
  const { rowCount } = await client.query(
    `INSERT INTO payment_events (event_type, transaction_id, reference, payload)
     VALUES ($1, $2, $3, $4)
     ON CONFLICT (event_type, transaction_id) DO NOTHING`,
    [event, String(data.id), data.reference, { event, data }],
  );
  return rowCount === 1;
}
