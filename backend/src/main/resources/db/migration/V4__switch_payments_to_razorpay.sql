-- V4: Switch the payments table from Stripe naming to Razorpay naming.
-- Razorpay's flow uses two distinct IDs: an Order (created upfront, before
-- the user pays) and a Payment (created once they actually pay against
-- that order) — hence two columns, where Stripe only needed one
-- (PaymentIntent covers both roles in Stripe's model).

ALTER TABLE payments RENAME COLUMN stripe_payment_intent_id TO razorpay_order_id;
ALTER TABLE payments ADD COLUMN razorpay_payment_id VARCHAR(255);
