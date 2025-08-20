# SmartSuite Webhook Integration Guide

This guide explains how to set up webhooks to sync Stripe payment data back to SmartSuite using the metadata stored in Stripe checkout sessions.

## Stripe Metadata Structure

When a payment is processed, the following metadata is stored in the Stripe checkout session:

### Core Data
- `transaction_id`: Unique transaction identifier
- `order_id`: SmartSuite Order ID (can have duplicates)
- `amount_cents`: Payment amount in cents
- `customer_name`: Customer's full name
- `customer_email`: Customer's email address
- `payment_type`: "card" or "us_bank_account"

### Tag Information
- `tag_count`: Number of tags assigned
- `tag_ids`: Comma-separated tag IDs
- `tag_names`: Comma-separated tag names
- `tag_colors`: Comma-separated tag colors
- `tag_1_id`, `tag_1_name`, `tag_1_color`, `tag_1_is_system`: Individual tag details (up to 10 tags)

### Sync Information
- `sync_to_smartsuite`: Always "true"
- `last_updated`: ISO timestamp of last update
- `sync_source`: Source of the sync ("checkout" or "admin_manual")
- `created_at`: Invoice creation timestamp

## Webhook Events to Monitor

Set up webhooks for these Stripe events:

1. **checkout.session.completed** - Payment successful
2. **checkout.session.async_payment_succeeded** - Async payment (bank transfers) succeeded
3. **checkout.session.async_payment_failed** - Payment failed

## SmartSuite Webhook Setup

### 1. Create Webhook Endpoint in SmartSuite

Create a webhook endpoint that can receive POST requests from Stripe.

### 2. Process Webhook Data

Here's a sample structure for processing the webhook data:

\`\`\`javascript
// Sample webhook handler for SmartSuite
function handleStripeWebhook(event) {
  const session = event.data.object;
  const metadata = session.metadata;
  
  // Extract core information
  const orderData = {
    transaction_id: metadata.transaction_id,
    order_id: metadata.order_id,
    amount: parseInt(metadata.amount_cents) / 100,
    customer_name: metadata.customer_name,
    customer_email: metadata.customer_email,
    payment_method: metadata.payment_type,
    payment_status: session.payment_status,
    paid_at: new Date().toISOString()
  };
  
  // Extract tag information
  const tags = [];
  if (metadata.tag_names) {
    const tagNames = metadata.tag_names.split(',');
    const tagColors = metadata.tag_colors.split(',');
    const tagIds = metadata.tag_ids.split(',');
    
    for (let i = 0; i < tagNames.length; i++) {
      tags.push({
        id: tagIds[i],
        name: tagNames[i],
        color: tagColors[i]
      });
    }
  }
  
  // Update SmartSuite record
  updateSmartSuiteRecord(metadata.order_id, {
    ...orderData,
    tags: tags
  });
}
\`\`\`

### 3. Update SmartSuite Records

Use the Order ID to find and update the corresponding record in SmartSuite:

\`\`\`javascript
async function updateSmartSuiteRecord(orderId, paymentData) {
  // Find record by Order ID
  const record = await smartsuite.findRecord({
    field: 'order_id',
    value: orderId
  });
  
  if (record) {
    // Update payment status and information
    await smartsuite.updateRecord(record.id, {
      payment_status: 'paid',
      transaction_id: paymentData.transaction_id,
      payment_amount: paymentData.amount,
      customer_name: paymentData.customer_name,
      customer_email: paymentData.customer_email,
      payment_method: paymentData.payment_method,
      paid_at: paymentData.paid_at,
      tags: paymentData.tags
    });
  }
}
\`\`\`

## Testing the Integration

### 1. Create Test Invoice
1. Go to `/admin` in your application
2. Create a test invoice with a SmartSuite Order ID
3. Add some tags to the invoice

### 2. Process Test Payment
1. Use Stripe's test card numbers
2. Complete the payment process
3. Check the Stripe dashboard for the session metadata

### 3. Verify Webhook Data
1. Check your webhook endpoint logs
2. Verify all metadata is being received correctly
3. Confirm SmartSuite records are being updated

## Metadata Limits and Considerations

- Stripe metadata has a limit of 500 characters per key and 40 keys maximum
- We store up to 10 individual tags to stay within limits
- For more than 10 tags, use the comma-separated `tag_names` field
- All metadata values are strings, so convert numbers as needed

## Manual Sync Feature

Admins can manually sync changes to Stripe:

1. Edit an invoice in the admin panel
2. Modify Order ID or tags
3. Click "Sync to Stripe" to update metadata
4. SmartSuite webhooks will receive the updated data

## Troubleshooting

### Common Issues

1. **Missing metadata**: Ensure the invoice was created after the metadata update
2. **Webhook not firing**: Check Stripe webhook configuration and endpoint URL
3. **SmartSuite not updating**: Verify Order ID matching and API permissions

### Debug Information

Check the webhook logs for:
- Complete metadata object
- Transaction ID and Order ID values
- Tag information structure
- Sync flags and timestamps

## Security Considerations

- Verify webhook signatures from Stripe
- Validate Order IDs exist in SmartSuite before updating
- Log all webhook activities for audit purposes
- Use HTTPS for all webhook endpoints

This integration ensures that all payment data, including Order IDs and tags, flows seamlessly from your payment system back to SmartSuite for complete record keeping.
\`\`\`

Now let's update the database migration to include an updated_at column:
