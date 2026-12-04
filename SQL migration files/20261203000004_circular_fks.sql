-- Migration: 004 — Circular Foreign Keys
-- Project: CRM-4-Rinat
-- פותר את ה-FKs המעגליים: treatments ↔ vouchers ↔ receipts
-- ============================================================

-- treatments ← voucher_id → vouchers
ALTER TABLE treatments
  ADD COLUMN voucher_id UUID REFERENCES vouchers(id),
  ADD COLUMN package_id UUID REFERENCES packages(id),
  ADD COLUMN receipt_id UUID REFERENCES receipts(id);

COMMENT ON COLUMN treatments.voucher_id IS 'מאוכלס רק כאשר payment_method = שובר';
COMMENT ON COLUMN treatments.package_id IS 'מאוכלס רק כאשר payment_method = חבילה';
COMMENT ON COLUMN treatments.receipt_id IS 'FK לקבלה שהופקה עבור טיפול זה';

-- vouchers ← treatment_id → treatments
ALTER TABLE vouchers
  ADD COLUMN treatment_id UUID REFERENCES treatments(id);

COMMENT ON COLUMN vouchers.treatment_id IS 'הטיפול שבו נוצל השובר';

-- receipts ← treatment_id → treatments
ALTER TABLE receipts
  ADD COLUMN treatment_id UUID REFERENCES treatments(id);

COMMENT ON COLUMN receipts.treatment_id IS 'הטיפול עבורו הופקה הקבלה';
