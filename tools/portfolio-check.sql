-- Compare the actual demo after a logical backup, including allocation and cursor.
WITH bill AS (
 SELECT e.id, e.trip_id, e.version, e.amount_minor, e.base_amount_minor,
        sum(s.share_minor) AS shares, sum(s.base_share_minor) AS converted
 FROM expenses e JOIN expense_splits s ON s.expense_id=e.id
 WHERE e.title='Rail passes' AND e.currency='JPY' GROUP BY e.id
), net AS (
 SELECT m.id, coalesce((SELECT sum(base_amount_minor) FROM expenses WHERE paid_by_member_id=m.id),0)
 - coalesce((SELECT sum(base_share_minor) FROM expense_splits WHERE member_id=m.id),0)
 + coalesce((SELECT sum(amount_minor) FROM settlements WHERE from_member_id=m.id AND status='confirmed'),0)
 - coalesce((SELECT sum(amount_minor) FROM settlements WHERE to_member_id=m.id AND status='confirmed'),0) AS amount
 FROM trip_members m JOIN bill ON bill.trip_id=m.trip_id
)
SELECT bill.id,bill.version,t.change_seq,t.version,(SELECT array_agg(amount ORDER BY id) FROM net)
FROM bill JOIN trips t ON t.id=bill.trip_id
WHERE shares=amount_minor AND shares=10000 AND converted=base_amount_minor AND converted=6700
AND t.base_currency='USD' AND (SELECT sum(amount) FROM net)=0
AND (SELECT count(*) FROM settlements WHERE trip_id=t.id AND status='confirmed')=1
AND (SELECT count(*) FROM itinerary_items WHERE trip_id=t.id)=4;
