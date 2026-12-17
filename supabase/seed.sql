-- Crystal People (Lite) — Idempotent Seed Data
-- 20 Indian cold-chain employees across 5 departments
-- 4 months of review history: Sep, Oct, Nov (20/20) and Dec 2026 (16/20, 4 pending)

insert into public.employees (employee_code, name, role_title, department)
values
  ('CG-001', 'Rajesh Verma', 'Shift Lead', 'Cold Room A'),
  ('CG-002', 'Manoj Yadav', 'Cold Room Operator', 'Cold Room A'),
  ('CG-003', 'Suresh Nair', 'Forklift Operator', 'Cold Room A'),
  ('CG-004', 'Deepak Kumar', 'Cold Room Operator', 'Cold Room A'),
  ('CG-005', 'Vikram Singh', 'Shift Lead', 'Cold Room B'),
  ('CG-006', 'Arjun Patel', 'Cold Room Operator', 'Cold Room B'),
  ('CG-007', 'Ramesh Chauhan', 'Forklift Operator', 'Cold Room B'),
  ('CG-008', 'Karthik Reddy', 'Cold Room Operator', 'Cold Room B'),
  ('CG-009', 'Priya Sharma', 'Dispatch Coordinator', 'Dispatch'),
  ('CG-010', 'Amit Deshmukh', 'Dispatch Coordinator', 'Dispatch'),
  ('CG-011', 'Sanjay Gupta', 'Forklift Operator', 'Dispatch'),
  ('CG-012', 'Neha Kulkarni', 'Dispatch Coordinator', 'Dispatch'),
  ('CG-013', 'Ananya Iyer', 'Inventory Clerk', 'Inventory'),
  ('CG-014', 'Rohit Sharma', 'Inventory Clerk', 'Inventory'),
  ('CG-015', 'Pooja Joshi', 'Inventory Clerk', 'Inventory'),
  ('CG-016', 'Vivek Mishra', 'Forklift Operator', 'Inventory'),
  ('CG-017', 'Meera Krishnan', 'QC Inspector', 'Quality Control'),
  ('CG-018', 'Harish Chandra', 'QC Inspector', 'Quality Control'),
  ('CG-019', 'Sunita Devi', 'QC Inspector', 'Quality Control'),
  ('CG-020', 'Kunal Bansal', 'QC Inspector', 'Quality Control')
on conflict (employee_code) do update
set
  name = excluded.name,
  role_title = excluded.role_title,
  department = excluded.department;

with seed_reviews (employee_code, review_month, output_quality, attendance, teamwork, comment) as (
  values
    -- ==================== SEPTEMBER 2026 (20/20) ====================
    ('CG-001', date '2026-09-01', 4, 5, 4, 'Strong command of blast-freezer staging and crew briefing throughout September.'),
    ('CG-002', date '2026-09-01', 4, 4, 4, 'Consistent temperature monitoring on Chamber 2 and timely pallet logging.'),
    ('CG-003', date '2026-09-01', 4, 4, 4, 'Safe reach-truck handling inside narrow cold aisles with zero rack scrapes.'),
    ('CG-004', date '2026-09-01', 4, 4, 4, 'Maintained -20C door-seal discipline and assisted new loaders smoothly.'),
    ('CG-005', date '2026-09-01', 4, 5, 4, 'Solid shift planning for chilled dairy and pharma zones during peak inbound.'),
    ('CG-006', date '2026-09-01', 4, 4, 4, 'Good pallet rotation and reliable attendance across morning shifts.'),
    ('CG-007', date '2026-09-01', 4, 4, 4, 'Steady forklift turnaround from Cold Room B staging lanes to bay 3.'),
    ('CG-008', date '2026-09-01', 3, 4, 3, 'Accurate bin placement overall; still building speed on barcode handheld scans.'),
    ('CG-009', date '2026-09-01', 4, 5, 4, 'Very punctual on early reefer dispatch windows and clean manifest handoffs.'),
    ('CG-010', date '2026-09-01', 4, 4, 4, 'Handled Mumbai-Pune route manifests accurately with zero missed seal numbers.'),
    ('CG-011', date '2026-09-01', 3, 4, 4, 'Reliable bay loading support; occasionally needs reminder on dock chock checks.'),
    ('CG-012', date '2026-09-01', 4, 5, 4, 'Proactive carrier coordination that cut average reefer dwell time noticeably.'),
    ('CG-013', date '2026-09-01', 5, 5, 4, 'Zero variance on weekly frozen seafood cycle counts and crisp FEFO tracking.'),
    ('CG-014', date '2026-09-01', 4, 4, 4, 'Clean GRN entries and quick reconciliation of short-shipped cartons.'),
    ('CG-015', date '2026-09-01', 4, 4, 3, 'Accurate batch expiry tagging; can communicate faster with dispatch on holds.'),
    ('CG-016', date '2026-09-01', 4, 4, 4, 'Good put-away pace and neat pallet wrapping in high-bay racks.'),
    ('CG-017', date '2026-09-01', 4, 5, 4, 'Thorough incoming pulp-temp checks and crisp rejection documentation.'),
    ('CG-018', date '2026-09-01', 4, 4, 4, 'Consistent calibration logs for digital probes across all bays.'),
    ('CG-019', date '2026-09-01', 4, 4, 4, 'Good hygiene audit compliance and clear feedback to packing floor.'),
    ('CG-020', date '2026-09-01', 3, 4, 4, 'Solid basic swab checks; learning advanced cold-chain CAPA reporting.'),

    -- ==================== OCTOBER 2026 (20/20) ====================
    ('CG-001', date '2026-10-01', 4, 4, 4, 'Handled festive frozen-food surge well; flagged minor defrost timing drift early.'),
    ('CG-002', date '2026-10-01', 4, 4, 4, 'Reliable chamber checks and clean frost-clearance around evaporator fans.'),
    ('CG-003', date '2026-10-01', 4, 4, 4, 'Fast staging during double-truck arrivals with zero pallet damage.'),
    ('CG-004', date '2026-10-01', 3, 4, 4, 'Solid work on Chamber 1; slight slowdown while waiting for bay sign-offs.'),
    ('CG-005', date '2026-10-01', 4, 5, 4, 'Kept Cold Room B FIFO discipline intact during heavy festive stock buildup.'),
    ('CG-006', date '2026-10-01', 4, 4, 4, 'Met daily put-away targets and helped cross-check ice-cream batch codes.'),
    ('CG-007', date '2026-10-01', 4, 4, 3, 'Good lift productivity; minor friction during shift overlap with dispatch.'),
    ('CG-008', date '2026-10-01', 3, 4, 3, 'Steady accuracy; becoming more confident with high-rack retrieval.'),
    ('CG-009', date '2026-10-01', 4, 4, 5, 'Great teamwork coordinating urgent festive reefer slots with Cold Room leads.'),
    ('CG-010', date '2026-10-01', 4, 4, 4, 'Zero dispatch paperwork errors across high-volume October outbound loads.'),
    ('CG-011', date '2026-10-01', 4, 4, 4, 'Improved dock turnaround speed and maintained clean battery-charging logs.'),
    ('CG-012', date '2026-10-01', 5, 5, 4, 'Outstanding coordination under festive pressure; zero missed cut-off windows.'),
    ('CG-013', date '2026-10-01', 5, 5, 4, 'Maintained 99.8% stock accuracy through festive rush and trained temporary staff.'),
    ('CG-014', date '2026-10-01', 4, 4, 4, 'Promptly resolved two vendor ASN mismatches before inbound unloading.'),
    ('CG-015', date '2026-10-01', 4, 4, 4, 'Better coordination with QC on quarantine holds this month.'),
    ('CG-016', date '2026-10-01', 4, 4, 4, 'Consistent pallet consolidation freeing up 12 extra frozen bay slots.'),
    ('CG-017', date '2026-10-01', 5, 4, 4, 'Caught a borderline reefer pre-cool issue before loading, saving dairy stock.'),
    ('CG-018', date '2026-10-01', 4, 4, 4, 'Reliable hourly data-logger audits and prompt corrective alerts.'),
    ('CG-019', date '2026-10-01', 4, 4, 4, 'Consistent FSSAI documentation and clean cold-antechamber checks.'),
    ('CG-020', date '2026-10-01', 4, 4, 4, 'Faster turnaround on incoming produce inspections and clearer defect photos.'),

    -- ==================== NOVEMBER 2026 (20/20) ====================
    ('CG-001', date '2026-11-01', 4, 4, 3, 'Good operational output, though the 6 AM shift handover stalled twice waiting for loading-bay temperature checks.'),
    ('CG-002', date '2026-11-01', 4, 4, 3, 'Solid chamber logging, but morning 6 AM handover late hota hai because loading-bay temp sheet is not ready.'),
    ('CG-003', date '2026-11-01', 4, 4, 3, 'Forklift staging is sharp once started, yet 6 AM shift handover confusion left pallets waiting outside bay 2.'),
    ('CG-004', date '2026-11-01', 3, 4, 3, 'Lost 25 minutes on three mornings waiting for loading-bay temperature checks during 6 AM handover.'),
    ('CG-005', date '2026-11-01', 4, 5, 4, 'Steady Cold Room B supervision and strong support for new shift operators.'),
    ('CG-006', date '2026-11-01', 3, 4, 2, 'Rushed pallet stacking twice and argued with night-shift loaders over incomplete handover notes.'),
    ('CG-007', date '2026-11-01', 4, 4, 4, 'Smooth reach-truck throughput and zero aisle congestion incidents.'),
    ('CG-008', date '2026-11-01', 4, 4, 4, 'Clear jump in speed and teamwork; voluntarily helped clear Chamber 4 backlog.'),
    ('CG-009', date '2026-11-01', 3, 2, 4, 'Three late arrivals on morning dispatch slots caused delayed gate passes; good attitude when on floor.'),
    ('CG-010', date '2026-11-01', 4, 4, 4, 'Covered morning dispatch desk smoothly when teammates arrived late.'),
    ('CG-011', date '2026-11-01', 4, 4, 4, 'Consistent bay loading and timely pre-cool verification before seal closure.'),
    ('CG-012', date '2026-11-01', 5, 4, 5, 'Consistently leads daily dispatch huddles and keeps cold-chain transit docs spotless.'),
    ('CG-013', date '2026-11-01', 5, 5, 5, 'Perfect cycle count accuracy and proactive alerts on near-expiry butter lots.'),
    ('CG-014', date '2026-11-01', 4, 4, 4, 'Clean ERP bin updates and fast support during weekend stock reconciliation.'),
    ('CG-015', date '2026-11-01', 4, 4, 4, 'Steady batch release tracking and clear labeling on hold cages.'),
    ('CG-016', date '2026-11-01', 4, 4, 4, 'Zero pallet wrap failures and disciplined dock-to-rack movement.'),
    ('CG-017', date '2026-11-01', 4, 5, 4, 'Detailed reefer temperature audits and helpful coaching for junior inspectors.'),
    ('CG-018', date '2026-11-01', 4, 4, 4, 'Punctual dock checks and zero missed hourly telemetry reviews.'),
    ('CG-019', date '2026-11-01', 4, 4, 4, 'Maintained clean sanitation records across chilled packaging area.'),
    ('CG-020', date '2026-11-01', 4, 4, 4, 'Good improvement in sampling speed and clear QC hold tags.'),

    -- ==================== DECEMBER 2026 (16/20, 4 PENDING: CG-007, CG-011, CG-015, CG-019) ====================
    ('CG-001', date '2026-12-01', 4, 4, 3, 'Crew output is solid, but 6 AM shift handover delays continue whenever loading-bay temperature checks run behind.'),
    ('CG-002', date '2026-12-01', 4, 4, 3, 'Chamber work is on track; 6 AM handover mein roz confusion aur delay hota hai waiting for bay temperature sign-off.'),
    ('CG-003', date '2026-12-01', 4, 4, 3, 'Forklift runs are clean, though we still lose 20 mins at 6 AM handover waiting for loading-bay temp checks.'),
    ('CG-004', date '2026-12-01', 3, 4, 3, 'Good cold-room discipline overall; 6 AM shift handover late hota hai because bay temperature check team is tied up.'),
    ('CG-005', date '2026-12-01', 4, 5, 4, 'Reliable supervision of Cold Room B and clean transition into winter peak dispatches.'),
    ('CG-006', date '2026-12-01', 2, 4, 2, 'Two mislabeled frozen dairy pallets this month and growing friction with forklift crew during peak staging.'),
    ('CG-008', date '2026-12-01', 5, 4, 5, 'Remarkable growth — zero scan errors, fast put-away, and actively mentoring newer operators.'),
    ('CG-009', date '2026-12-01', 3, 1, 3, 'Four unplanned absences and three late arrivals disrupted early-morning reefer dispatch windows despite decent floor work.'),
    ('CG-010', date '2026-12-01', 4, 4, 4, 'Stepped up to cover early dispatch gates smoothly with accurate e-way bill handoffs.'),
    ('CG-012', date '2026-12-01', 5, 5, 4, 'Top-tier reliability across all December reefer dispatches and zero customer temperature complaints.'),
    ('CG-013', date '2026-12-01', 5, 5, 5, 'Benchmark inventory discipline — 100% FEFO accuracy and zero discrepancies across 4,000+ frozen cases.'),
    ('CG-014', date '2026-12-01', 4, 4, 4, 'Consistent daily stock audits and smooth coordination with inbound receiving.'),
    ('CG-016', date '2026-12-01', 4, 5, 4, 'Dependable attendance and careful handling of high-value frozen seafood pallets.'),
    ('CG-017', date '2026-12-01', 5, 4, 5, 'Exemplary cold-chain vigilance; spotted two faulty door seals early and coordinated swift repairs.'),
    ('CG-018', date '2026-12-01', 4, 4, 4, 'Steady probe calibration checks and timely release sign-offs for outbound dairy.'),
    ('CG-020', date '2026-12-01', 4, 4, 4, 'Growing confidence in independent QC sign-offs and clear defect reporting.')
)
insert into public.reviews (employee_id, review_month, output_quality, attendance, teamwork, comment)
select
  e.id,
  sr.review_month,
  sr.output_quality,
  sr.attendance,
  sr.teamwork,
  sr.comment
from seed_reviews sr
join public.employees e on e.employee_code = sr.employee_code
on conflict (employee_id, review_month) do update
set
  output_quality = excluded.output_quality,
  attendance = excluded.attendance,
  teamwork = excluded.teamwork,
  comment = excluded.comment,
  updated_at = now();
