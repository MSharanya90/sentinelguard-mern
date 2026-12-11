import { useCallback, useEffect, useState } from 'react';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

async function apiRequest(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers
    }
  });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error?.message || `Request failed (${response.status})`);
  }
  return payload.data;
}

function MetricCard({ label, value, note, accent }) {
  return (
    <article className={`metric-card ${accent || ''}`}>
      <span className="metric-label">{label}</span>
      <strong className="metric-value">{value}</strong>
      <span className="metric-note">{note}</span>
    </article>
  );
}

function EnvironmentBadge({ value }) {
  return <span className={`badge environment ${value || 'dev'}`}>{value || 'dev'}</span>;
}

function SeverityBadge({ value }) {
  return <span className={`badge severity ${value?.toLowerCase()}`}>{value}</span>;
}

export default function App() {
  const [stats, setStats] = useState(null);
  const [endpoints, setEndpoints] = useState([]);
  const [findings, setFindings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [severity, setSeverity] = useState('');
  const [status, setStatus] = useState('');
  const [endpointForm, setEndpointForm] = useState({
    name: '',
    baseUrl: '',
    method: 'GET',
    environment: 'prod',
    owner: '',
    authType: 'None'
  });
  const [findingForm, setFindingForm] = useState({
    endpointId: '',
    title: '',
    severity: 'Medium',
    category: 'Other',
    owaspCategory: '',
    remediation: ''
  });

  const loadDashboard = useCallback(async ({ showLoading = false } = {}) => {
    if (showLoading) setLoading(true);
    try {
      const findingQuery = new URLSearchParams();
      if (severity) findingQuery.set('severity', severity);
      if (status) findingQuery.set('status', status);
      if (search.trim()) findingQuery.set('search', search.trim());
      const [nextStats, nextEndpoints, nextFindings] = await Promise.all([
        apiRequest('/stats'),
        apiRequest('/endpoints'),
        apiRequest(`/findings${findingQuery.size ? `?${findingQuery}` : ''}`)
      ]);
      setStats(nextStats);
      setEndpoints(nextEndpoints);
      setFindings(nextFindings);
      setError('');
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, [search, severity, status]);

  useEffect(() => {
    const timer = window.setTimeout(() => loadDashboard({ showLoading: true }), 250);
    return () => window.clearTimeout(timer);
  }, [loadDashboard]);

  async function runAction(key, action) {
    setBusy(key);
    setError('');
    try {
      await action();
      await loadDashboard();
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy('');
    }
  }

  async function addEndpoint(event) {
    event.preventDefault();
    await runAction('endpoint-create', async () => {
      await apiRequest('/endpoints', {
        method: 'POST',
        body: JSON.stringify(endpointForm)
      });
      setEndpointForm({
        name: '',
        baseUrl: '',
        method: 'GET',
        environment: 'prod',
        owner: '',
        authType: 'None'
      });
    });
  }

  async function addFinding(event) {
    event.preventDefault();
    await runAction('finding-create', async () => {
      await apiRequest('/findings', {
        method: 'POST',
        body: JSON.stringify(findingForm)
      });
      setFindingForm({
        endpointId: '',
        title: '',
        severity: 'Medium',
        category: 'Other',
        owaspCategory: '',
        remediation: ''
      });
    });
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="SentinelGuard home">
          <span className="brand-mark" aria-hidden="true">S</span>
          <span>Sentinel<span className="brand-accent">Guard</span></span>
        </a>
        <div className="topbar-right">
          <span className="topbar-label">API SECURITY &amp; HEALTH</span>
          <span className={`connection-indicator ${error ? 'disconnected' : ''}`}><i /> {error ? 'API unavailable' : loading ? 'Connecting…' : 'Connected'}</span>
        </div>
      </header>

      <section className="page-heading">
        <div>
          <p className="eyebrow">SECURITY OPERATIONS / OVERVIEW</p>
          <h1>API security command center</h1>
          <p className="welcome-copy">Monitor endpoint health and keep your security findings moving.</p>
        </div>
        <div className="heading-date">{new Date().toLocaleDateString(undefined, {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
          year: 'numeric'
        })}</div>
      </section>

      {error && <div className="alert" role="alert"><span>{error}</span><button onClick={() => setError('')} aria-label="Dismiss error">×</button></div>}

      <section className="metrics-grid" aria-label="Security metrics">
        <MetricCard label="MONITORED ENDPOINTS" value={loading || !stats ? '—' : stats.totalEndpoints} note="Across all environments" />
        <MetricCard label="OPEN HIGH-IMPACT" value={loading || !stats ? '—' : stats.openCriticalHigh} note="Critical and high severity" accent="danger" />
        <MetricCard label="RESOLUTION RATE" value={loading || !stats ? '—' : `${stats.resolutionRate}%`} note={`${stats?.resolvedFindings ?? '—'} findings resolved`} accent="success" />
        <MetricCard label="TOTAL FINDINGS" value={loading || !stats ? '—' : stats.totalFindings} note="Tracked across your APIs" />
      </section>

      <section className="workspace-grid">
        <div className="panel endpoint-panel">
          <div className="panel-heading">
            <div><p className="section-kicker">INVENTORY</p><h2>Endpoint manager</h2></div>
            <span className="count-pill">{endpoints.length} monitored</span>
          </div>

          <form className="form-grid endpoint-form" onSubmit={addEndpoint}>
            <label>Endpoint name<input required maxLength="120" placeholder="Payments API" value={endpointForm.name} onChange={event => setEndpointForm({ ...endpointForm, name: event.target.value })} /></label>
            <label>Base URL<input required type="url" placeholder="https://api.example.com" value={endpointForm.baseUrl} onChange={event => setEndpointForm({ ...endpointForm, baseUrl: event.target.value })} /></label>
            <label>Environment<select value={endpointForm.environment} onChange={event => setEndpointForm({ ...endpointForm, environment: event.target.value })}><option value="prod">Production</option><option value="staging">Staging</option><option value="dev">Development</option></select></label>
            <label>Method<select value={endpointForm.method} onChange={event => setEndpointForm({ ...endpointForm, method: event.target.value })}>{['GET', 'HEAD', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'].map(method => <option key={method}>{method}</option>)}</select></label>
            <label>Owner<input maxLength="120" placeholder="Team or owner" value={endpointForm.owner} onChange={event => setEndpointForm({ ...endpointForm, owner: event.target.value })} /></label>
            <label>Auth type<input maxLength="80" placeholder="None, OAuth2..." value={endpointForm.authType} onChange={event => setEndpointForm({ ...endpointForm, authType: event.target.value })} /></label>
            <button className="button primary full-row" type="submit" disabled={busy === 'endpoint-create'}>{busy === 'endpoint-create' ? 'Adding endpoint…' : '+ Add endpoint'}</button>
          </form>

          <div className="list-heading"><h3>Registered endpoints</h3><span>{endpoints.length} total</span></div>
          {loading && endpoints.length === 0 ? <p className="empty-state">Loading endpoints…</p> : endpoints.length === 0 ? <p className="empty-state">{error ? 'Endpoint list unavailable until the API connection is restored.' : 'No endpoints yet. Add one above to begin monitoring.'}</p> : (
            <div className="endpoint-list">
              {endpoints.map(endpoint => (
                <article className="endpoint-row" key={endpoint._id}>
                  <div className="endpoint-symbol" aria-hidden="true">↗</div>
                  <div className="endpoint-details">
                    <div className="endpoint-title">{endpoint.name} <EnvironmentBadge value={endpoint.environment} /></div>
                    <span className="endpoint-url">{endpoint.baseUrl}</span>
                    <span className="endpoint-meta">{endpoint.method || 'GET'} · {endpoint.authType || 'None'} auth{endpoint.owner ? ` · ${endpoint.owner}` : ''}</span>
                  </div>
                  <div className="endpoint-health">
                    <span className={`health-dot ${endpoint.lastStatusCode >= 200 && endpoint.lastStatusCode < 400 ? 'online' : endpoint.lastCheckedAt ? 'offline' : ''}`} />
                    <span>{endpoint.lastCheckedAt ? `${endpoint.lastStatusCode || '—'} · ${endpoint.latencyMs} ms` : 'Not checked'}</span>
                  </div>
                  <button className="button secondary probe-button" disabled={busy === `probe-${endpoint._id}`} onClick={() => runAction(`probe-${endpoint._id}`, () => apiRequest(`/endpoints/${endpoint._id}/probe`, { method: 'POST' }))}>{busy === `probe-${endpoint._id}` ? 'Checking…' : 'Probe'}</button>
                </article>
              ))}
            </div>
          )}
        </div>

        <div className="panel triage-panel">
          <div className="panel-heading">
            <div><p className="section-kicker">RESPONSE</p><h2>Finding triage</h2></div>
            <span className="count-pill">{findings.length} findings</span>
          </div>

          <form className="form-grid finding-form" onSubmit={addFinding}>
            <label className="full-row">Finding title<input required maxLength="200" placeholder="Describe the security issue" value={findingForm.title} onChange={event => setFindingForm({ ...findingForm, title: event.target.value })} /></label>
            <label>Endpoint<select required value={findingForm.endpointId} onChange={event => setFindingForm({ ...findingForm, endpointId: event.target.value })}><option value="">Select endpoint</option>{endpoints.map(endpoint => <option key={endpoint._id} value={endpoint._id}>{endpoint.name}</option>)}</select></label>
            <label>Severity<select value={findingForm.severity} onChange={event => setFindingForm({ ...findingForm, severity: event.target.value })}>{['Critical', 'High', 'Medium', 'Low'].map(item => <option key={item}>{item}</option>)}</select></label>
            <label>Category<select value={findingForm.category} onChange={event => setFindingForm({ ...findingForm, category: event.target.value })}>{['BOLA', 'Missing Security Headers', 'Rate Limiting', 'Auth Misconfiguration', 'Latency', 'Other'].map(item => <option key={item}>{item}</option>)}</select></label>
            <label>OWASP category<input maxLength="120" placeholder="e.g. A01:2021" value={findingForm.owaspCategory} onChange={event => setFindingForm({ ...findingForm, owaspCategory: event.target.value })} /></label>
            <label className="full-row">Remediation notes<textarea rows="2" maxLength="4000" placeholder="Recommended fix or follow-up" value={findingForm.remediation} onChange={event => setFindingForm({ ...findingForm, remediation: event.target.value })} /></label>
            <button className="button primary full-row" type="submit" disabled={busy === 'finding-create' || endpoints.length === 0}>{busy === 'finding-create' ? 'Creating finding…' : '+ Create finding'}</button>
          </form>

          <div className="triage-toolbar">
            <div className="list-heading"><h3>Findings</h3><span>Review and update status</span></div>
            <div className="filters">
              <input aria-label="Search findings" placeholder="Search findings" value={search} onChange={event => setSearch(event.target.value)} />
              <select aria-label="Filter severity" value={severity} onChange={event => setSeverity(event.target.value)}><option value="">All severity</option>{['Critical', 'High', 'Medium', 'Low'].map(item => <option key={item}>{item}</option>)}</select>
              <select aria-label="Filter status" value={status} onChange={event => setStatus(event.target.value)}><option value="">All status</option>{['Open', 'Investigating', 'Resolved'].map(item => <option key={item}>{item}</option>)}</select>
            </div>
          </div>

          {loading && findings.length === 0 ? <p className="empty-state">Loading findings…</p> : findings.length === 0 ? <p className="empty-state">{error ? 'Findings unavailable until the API connection is restored.' : 'No findings match these filters. Add a finding or adjust the search.'}</p> : (
            <div className="finding-list">
              {findings.map(finding => (
                <article className="finding-row" key={finding._id}>
                  <div className={`finding-priority ${finding.severity?.toLowerCase()}`} />
                  <div className="finding-details">
                    <div className="finding-title">{finding.title}</div>
                    <div className="finding-meta">{finding.endpointId?.name || 'Endpoint'} <span>·</span> {finding.category} {finding.owaspCategory && <><span>·</span> {finding.owaspCategory}</>}</div>
                    {finding.remediation && <div className="finding-remediation">{finding.remediation}</div>}
                  </div>
                  <SeverityBadge value={finding.severity} />
                  <select className={`status-select ${finding.status?.toLowerCase()}`} aria-label={`Status for ${finding.title}`} value={finding.status} disabled={busy === `finding-${finding._id}`} onChange={event => runAction(`finding-${finding._id}`, () => apiRequest(`/findings/${finding._id}`, { method: 'PATCH', body: JSON.stringify({ status: event.target.value }) }))}>{['Open', 'Investigating', 'Resolved'].map(item => <option key={item}>{item}</option>)}</select>
                  <button className="icon-button" aria-label={`Delete ${finding.title}`} disabled={busy === `delete-${finding._id}`} onClick={() => runAction(`delete-${finding._id}`, () => apiRequest(`/findings/${finding._id}`, { method: 'DELETE' }))}>×</button>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>
      <footer className="footer-note">Probes only connect to public HTTP(S) hosts. Private and reserved network destinations are blocked.</footer>
    </main>
  );
}
