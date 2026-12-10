function recordAuditLog(db, actorUserId, action, entityType, entityId = null, metadata = {}) {
  db.prepare(
    `INSERT INTO audit_logs (actor_user_id, action, entity_type, entity_id, metadata_json)
     VALUES (?, ?, ?, ?, ?)`,
  ).run(
    actorUserId || null,
    action,
    entityType,
    entityId,
    JSON.stringify(metadata || {}),
  );
}

module.exports = { recordAuditLog };
