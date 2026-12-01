export const DEMO_USER = {
  username: 'qa.reviewer',
  role: 'admin',
  full_name: 'QA Reviewer (Synthetic Demo)',
}

const PHASES = [
  { id: 1, name: 'IQ', status: 'COMPLETED', description: 'Installation Qualification — runtime & database baseline checks', started_at: '2026-08-01T09:00:00Z' },
  { id: 2, name: 'OQ', status: 'IN_PROGRESS', description: 'Operational Qualification — role permissions, audit trail & validation rules', started_at: '2026-08-10T10:00:00Z' },
  { id: 3, name: 'PQ', status: 'PLANNED', description: 'Performance Qualification — end-to-end synthetic workflow sign-off', started_at: null },
]

const REQUIREMENTS = [
  { id: 1, code: 'URS-001', title: 'Server-side UTC audit trail', description: 'Every mutating request logs an immutable audit row with UTC timestamp.', priority: 'Critical', category: 'ALCOA+', phase: 'OQ' },
  { id: 2, code: 'URS-002', title: 'Role-based access control', description: 'Protected endpoints enforce JWT bearer authentication and role boundaries.', priority: 'High', category: 'Security', phase: 'OQ' },
  { id: 3, code: 'URS-003', title: 'Database schema integrity', description: 'SQLite WAL schema and foreign-key constraints are initialized cleanly.', priority: 'High', category: 'Infrastructure', phase: 'IQ' },
  { id: 4, code: 'URS-004', title: 'End-to-end RTM export', description: 'Requirements map deterministically to test cases and latest execution evidence.', priority: 'Medium', category: 'Traceability', phase: 'PQ' },
]

const TEST_CASES = [
  { id: 1, code: 'TC-IQ-001', title: 'Verify database tables & WAL mode', description: 'Confirm schema initialization and foreign keys', test_type: 'Automated', requirement_id: 3, requirement_code: 'URS-003', requirement_title: 'Database schema integrity', requirement_phase: 'IQ' },
  { id: 2, code: 'TC-OQ-001', title: 'Verify UTC audit entry on write', description: 'POST execution and inspect audit_log timestamp', test_type: 'Integration', requirement_id: 1, requirement_code: 'URS-001', requirement_title: 'Server-side UTC audit trail', requirement_phase: 'OQ' },
  { id: 3, code: 'TC-OQ-002', title: 'Verify 401/403 without valid JWT', description: 'Reject unauthenticated write requests', test_type: 'Security', requirement_id: 2, requirement_code: 'URS-002', requirement_title: 'Role-based access control', requirement_phase: 'OQ' },
  { id: 4, code: 'TC-PQ-001', title: 'Verify full RTM coverage export', description: 'Confirm coverage calculation across IQ/OQ/PQ', test_type: 'E2E', requirement_id: 4, requirement_code: 'URS-004', requirement_title: 'End-to-end RTM export', requirement_phase: 'PQ' },
]

let EXECUTIONS = [
  { id: 1, test_case_id: 1, phase_id: 1, result: 'PASS', actual_result: 'WAL mode verified', evidence_ref: 'EVD-IQ-001', notes: 'All tables present', executed_by: 'qa.reviewer', executed_at: '2026-08-02T11:00:00Z' },
  { id: 2, test_case_id: 2, phase_id: 2, result: 'PASS', actual_result: 'Audit row created', evidence_ref: 'EVD-OQ-001', notes: 'UTC timestamp verified', executed_by: 'qa.reviewer', executed_at: '2026-08-12T14:20:00Z' },
  { id: 3, test_case_id: 3, phase_id: 2, result: 'FAIL', actual_result: 'Legacy route missing token check', evidence_ref: 'EVD-OQ-002', notes: 'Linked to DEV-001', executed_by: 'qa.reviewer', executed_at: '2026-08-13T16:10:00Z' },
]

let DEVIATIONS = [
  { id: 1, title: 'Legacy endpoint lacked role guard', description: 'Found during TC-OQ-002 security validation', severity: 'Major', status: 'OPEN', assigned_to: 'eng.lead', capa_ref: '', resolution_notes: '', created_at: '2026-08-13T16:15:00Z' },
]

let AUDIT_LOG = [
  { id: 1, created_at: '2026-08-13T16:15:00Z', actor: 'qa.reviewer', action: 'POST /api/deviations', table_affected: 'deviations', record_id: '1', status_code: 201, latency_ms: 14 },
  { id: 2, created_at: '2026-08-13T16:10:00Z', actor: 'qa.reviewer', action: 'POST /api/executions', table_affected: 'executions', record_id: '3', status_code: 201, latency_ms: 18 },
  { id: 3, created_at: '2026-08-12T14:20:00Z', actor: 'qa.reviewer', action: 'POST /api/executions', table_affected: 'executions', record_id: '2', status_code: 201, latency_ms: 11 },
]

function buildSummary() {
  const passed = EXECUTIONS.filter(e => e.result === 'PASS').length
  const failed = EXECUTIONS.filter(e => e.result === 'FAIL').length
  const blocked = EXECUTIONS.filter(e => e.result === 'BLOCKED').length
  const executedIds = new Set(EXECUTIONS.map(e => e.test_case_id))
  return {
    requirements: REQUIREMENTS.length,
    test_cases: TEST_CASES.length,
    test_coverage_pct: Math.round((executedIds.size / TEST_CASES.length) * 100),
    open_deviations: DEVIATIONS.filter(d => d.status !== 'RESOLVED' && d.status !== 'CLOSED').length,
    executions: { total: EXECUTIONS.length, passed, failed, blocked },
  }
}

function buildRTM() {
  return REQUIREMENTS.map(req => {
    const tcs = TEST_CASES.filter(tc => tc.requirement_id === req.id).map(tc => {
      const hits = EXECUTIONS.filter(e => e.test_case_id === tc.id).sort((a, b) => b.id - a.id)
      return { ...tc, latest_execution: hits[0] ?? null }
    })
    const covered = tcs.filter(tc => tc.latest_execution).length
    return {
      ...req,
      test_cases: tcs,
      coverage_pct: tcs.length ? Math.round((covered / tcs.length) * 100) : 0,
    }
  })
}

export const demoClient = {
  fetchSummary: async () => buildSummary(),
  fetchPhases: async () => [...PHASES],
  fetchRequirements: async () => [...REQUIREMENTS],
  fetchTestCases: async () => [...TEST_CASES],
  fetchExecutions: async () => [...EXECUTIONS],
  fetchDeviations: async () => [...DEVIATIONS],
  fetchAuditLog: async () => [...AUDIT_LOG],
  fetchRTM: async () => buildRTM(),
  createExecution: async (body) => {
    const id = EXECUTIONS.length + 1
    const item = { id, ...body, executed_by: DEMO_USER.username, executed_at: new Date().toISOString() }
    EXECUTIONS = [item, ...EXECUTIONS]
    AUDIT_LOG = [{ id: AUDIT_LOG.length + 1, created_at: item.executed_at, actor: DEMO_USER.username, action: 'POST /api/executions', table_affected: 'executions', record_id: String(id), status_code: 201, latency_ms: 9 }, ...AUDIT_LOG]
    return item
  },
  createDeviation: async (body) => {
    const id = DEVIATIONS.length + 1
    const item = { id, ...body, status: 'OPEN', capa_ref: '', resolution_notes: '', created_at: new Date().toISOString() }
    DEVIATIONS = [item, ...DEVIATIONS]
    AUDIT_LOG = [{ id: AUDIT_LOG.length + 1, created_at: item.created_at, actor: DEMO_USER.username, action: 'POST /api/deviations', table_affected: 'deviations', record_id: String(id), status_code: 201, latency_ms: 12 }, ...AUDIT_LOG]
    return item
  },
  resolveDeviation: async (id, body) => {
    DEVIATIONS = DEVIATIONS.map(d => (d.id === id ? { ...d, ...body, status: 'RESOLVED' } : d))
    AUDIT_LOG = [{ id: AUDIT_LOG.length + 1, created_at: new Date().toISOString(), actor: DEMO_USER.username, action: `PATCH /api/deviations/${id}/resolve`, table_affected: 'deviations', record_id: String(id), status_code: 200, latency_ms: 8 }, ...AUDIT_LOG]
    return DEVIATIONS.find(d => d.id === id)
  },
}
