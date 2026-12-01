-- Preserve every existing amount and date. Future records may be captured before discovery.
ALTER TABLE leads MODIFY estimated_budget DECIMAL(18,2) NULL DEFAULT NULL;
ALTER TABLE deals MODIFY value DECIMAL(18,2) NULL DEFAULT NULL,
                  MODIFY expected_close DATE NULL DEFAULT NULL;
