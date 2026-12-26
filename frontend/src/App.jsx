import { useEffect, useState } from 'react'
import axios from 'axios'
import './App.css'

const api = axios.create({ baseURL: 'http://localhost:5000/api' })

async function fetchDashboardData() {
  const [environmentResponse, reportResponse] = await Promise.all([
    api.get('/environments'),
    api.get('/reports'),
  ])

  if (!Array.isArray(environmentResponse.data) || !Array.isArray(reportResponse.data)) {
    throw new Error('The API returned an unexpected response.')
  }

  return {
    environments: environmentResponse.data,
    reports: reportResponse.data,
  }
}

function getErrorMessage(error) {
  return error.response?.data?.error || error.message || 'Something went wrong.'
}

function maskEnvironmentVariable(value) {
  const separator = value.indexOf('=')
  return separator === -1
    ? 'Environment variable'
    : `${value.slice(0, separator)}=••••••`
}

function formatDate(value) {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? 'Date unavailable'
    : new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date)
}

function App() {
  const [environments, setEnvironments] = useState([])
  const [reports, setReports] = useState([])
  const [environmentName, setEnvironmentName] = useState('')
  const [environmentVariables, setEnvironmentVariables] = useState('')
  const [sourceEnvId, setSourceEnvId] = useState('')
  const [targetEnvId, setTargetEnvId] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  async function refreshDashboard() {
    const data = await fetchDashboardData()
    setEnvironments(data.environments)
    setReports(data.reports)
  }

  useEffect(() => {
    let active = true

    fetchDashboardData()
      .then(({ environments: loadedEnvironments, reports: loadedReports }) => {
        if (active) {
          setEnvironments(loadedEnvironments)
          setReports(loadedReports)
        }
      })
      .catch((error) => {
        if (active) {
          setErrorMessage(`Unable to load dashboard data: ${getErrorMessage(error)}`)
        }
      })
      .finally(() => {
        if (active) {
          setIsLoading(false)
        }
      })

    return () => {
      active = false
    }
  }, [])

  const selectedSourceEnvId = environments.some(environment => environment._id === sourceEnvId)
    ? sourceEnvId
    : environments[0]?._id || ''
  const selectedTargetEnvId = environments.some(
    environment => environment._id === targetEnvId && environment._id !== selectedSourceEnvId,
  )
    ? targetEnvId
    : environments.find(environment => environment._id !== selectedSourceEnvId)?._id || ''

  async function handleCreateEnvironment(event) {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')
    setIsSubmitting(true)

    const envVars = environmentVariables
      .split('\n')
      .map(value => value.trim())
      .filter(Boolean)

    try {
      await api.post('/environments', {
        name: environmentName.trim(),
        envVars,
      })
      setEnvironmentName('')
      setEnvironmentVariables('')
      await refreshDashboard()
      setSuccessMessage('Environment created.')
    } catch (error) {
      setErrorMessage(`Unable to create environment: ${getErrorMessage(error)}`)
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleCompare(event) {
    event.preventDefault()
    setErrorMessage('')
    setSuccessMessage('')
    setIsSubmitting(true)

    try {
      await api.post('/reports/compare', {
        sourceEnvId: selectedSourceEnvId,
        targetEnvId: selectedTargetEnvId,
      })
      await refreshDashboard()
      setSuccessMessage('Drift report created.')
    } catch (error) {
      setErrorMessage(`Unable to compare environments: ${getErrorMessage(error)}`)
    } finally {
      setIsSubmitting(false)
    }
  }

  async function handleDeleteReport(reportId) {
    setErrorMessage('')
    setSuccessMessage('')
    setIsSubmitting(true)

    try {
      await api.delete(`/reports/${reportId}`)
      await refreshDashboard()
      setSuccessMessage('Report deleted.')
    } catch (error) {
      setErrorMessage(`Unable to delete report: ${getErrorMessage(error)}`)
    } finally {
      setIsSubmitting(false)
    }
  }

  const latestReport = reports[0]

  return (
    <main className="dashboard">
      <header className="topbar">
        <a className="brand" href="/" aria-label="Parity home">
          <span className="brand-mark" aria-hidden="true">P</span>
          <span>parity<span className="brand-period">.</span></span>
        </a>
        <div className="connection-state">
          <span className="connection-dot" />
          Local API
        </div>
      </header>

      <section className="page-heading">
        <div>
          <p className="eyebrow">ENVIRONMENT CONTROL CENTER</p>
          <h1>Configuration parity, at a glance.</h1>
          <p className="page-description">
            Compare environment variables across your stack and catch drift before it ships.
          </p>
        </div>
        <button
          className="button button-secondary refresh-button"
          type="button"
          onClick={() => {
            setErrorMessage('')
            refreshDashboard().catch((error) => {
              setErrorMessage(`Unable to refresh dashboard: ${getErrorMessage(error)}`)
            })
          }}
          disabled={isLoading || isSubmitting}
        >
          <span aria-hidden="true">↻</span>
          Refresh
        </button>
      </section>

      {errorMessage && <p className="notice notice-error" role="alert">{errorMessage}</p>}
      {successMessage && <p className="notice notice-success" role="status">{successMessage}</p>}

      <section className="overview-grid" aria-label="Dashboard overview">
        <article className="overview-card">
          <div className="overview-icon icon-environments" aria-hidden="true">E</div>
          <div>
            <p className="card-label">Environments</p>
            <p className="card-value">{isLoading ? '—' : environments.length}</p>
          </div>
          <span className="overview-caption">tracked</span>
        </article>
        <article className="overview-card">
          <div className="overview-icon icon-reports" aria-hidden="true">R</div>
          <div>
            <p className="card-label">Saved reports</p>
            <p className="card-value">{isLoading ? '—' : reports.length}</p>
          </div>
          <span className="overview-caption">comparisons</span>
        </article>
        <article className="overview-card overview-card-latest">
          <div className="overview-icon icon-latest" aria-hidden="true">↗</div>
          <div>
            <p className="card-label">Latest comparison</p>
            <p className="card-value card-value-latest">
              {latestReport ? `${latestReport.sourceEnv} → ${latestReport.targetEnv}` : 'No reports yet'}
            </p>
          </div>
          <span className="overview-caption">
            {latestReport ? formatDate(latestReport.createdAt) : 'Run your first comparison'}
          </span>
        </article>
      </section>

      <section className="workspace-grid">
        <article className="panel">
          <div className="panel-heading">
            <div className="panel-icon" aria-hidden="true">＋</div>
            <div>
              <p className="eyebrow">ENVIRONMENT SETUP</p>
              <h2>Add an environment</h2>
            </div>
          </div>
          <form className="stack-form" onSubmit={handleCreateEnvironment}>
            <label htmlFor="environment-name">Environment name</label>
            <input
              id="environment-name"
              name="name"
              type="text"
              placeholder="e.g. Production"
              value={environmentName}
              onChange={event => setEnvironmentName(event.target.value)}
              required
              maxLength={100}
            />
            <label htmlFor="environment-vars">
              Variables <span className="label-hint">one per line</span>
            </label>
            <textarea
              id="environment-vars"
              name="envVars"
              placeholder={'DATABASE_URL=postgres://...\nAPP_ENV=production'}
              rows={5}
              value={environmentVariables}
              onChange={event => setEnvironmentVariables(event.target.value)}
            />
            <button className="button button-primary" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : '＋  Save environment'}
            </button>
          </form>

          <div className="environment-list">
            <div className="list-heading">
              <h3>Your environments</h3>
              <span className="item-count">{environments.length}</span>
            </div>
            {isLoading ? (
              <p className="empty-copy">Loading environments…</p>
            ) : environments.length === 0 ? (
              <p className="empty-copy">No environments yet. Add one above to get started.</p>
            ) : (
              <ul className="environment-items">
                {environments.map((environment) => (
                  <li className="environment-item" key={environment._id}>
                    <span className="environment-avatar" aria-hidden="true">
                      {(environment.name || '?').slice(0, 1).toUpperCase()}
                    </span>
                    <div className="environment-details">
                      <strong>{environment.name}</strong>
                      <span>
                        {Array.isArray(environment.envVars) ? environment.envVars.length : 0} variables
                      </span>
                    </div>
                    <div className="variable-tags" aria-label="Variable names">
                      {(Array.isArray(environment.envVars) ? environment.envVars : [])
                        .slice(0, 2)
                        .map((value, index) => (
                          <span className="variable-tag" key={`${environment._id}-${index}`}>
                            {maskEnvironmentVariable(value)}
                          </span>
                        ))}
                      {environment.envVars?.length > 2 && (
                        <span className="variable-tag variable-tag-more">
                          +{environment.envVars.length - 2}
                        </span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </article>

        <article className="panel compare-panel">
          <div className="panel-heading">
            <div className="panel-icon panel-icon-compare" aria-hidden="true">⇄</div>
            <div>
              <p className="eyebrow">DRIFT DETECTION</p>
              <h2>Compare environments</h2>
            </div>
          </div>
          <p className="panel-description">
            Find variables that are missing or unexpectedly present between two environments.
          </p>
          <form className="compare-form" onSubmit={handleCompare}>
            <label htmlFor="source-environment">Source environment</label>
            <select
              id="source-environment"
              value={selectedSourceEnvId}
              onChange={event => setSourceEnvId(event.target.value)}
              disabled={environments.length === 0}
              required
            >
              <option value="" disabled>Select a source</option>
              {environments.map(environment => (
                <option key={environment._id} value={environment._id}>{environment.name}</option>
              ))}
            </select>
            <div className="compare-direction" aria-hidden="true">
              <span />
              <span className="direction-icon">↓</span>
              <span />
            </div>
            <label htmlFor="target-environment">Target environment</label>
            <select
              id="target-environment"
              value={selectedTargetEnvId}
              onChange={event => setTargetEnvId(event.target.value)}
              disabled={environments.length < 2}
              required
            >
              <option value="" disabled>Select a target</option>
              {environments.map(environment => (
                <option
                  key={environment._id}
                  value={environment._id}
                  disabled={environment._id === selectedSourceEnvId}
                >
                  {environment.name}
                </option>
              ))}
            </select>
            <div className="compare-summary">
              <span className="summary-check" aria-hidden="true">✓</span>
              <span>We’ll identify missing and extra variables for you.</span>
            </div>
            <button
              className="button button-primary compare-button"
              type="submit"
              disabled={
                isSubmitting
                || environments.length < 2
                || !selectedSourceEnvId
                || !selectedTargetEnvId
              }
            >
              {isSubmitting ? 'Comparing…' : 'Compare environments'}
              <span aria-hidden="true">→</span>
            </button>
            {environments.length < 2 && (
              <p className="form-hint">Add at least two environments to run a comparison.</p>
            )}
          </form>
        </article>
      </section>

      <section className="panel reports-panel">
        <div className="reports-heading">
          <div className="panel-heading">
            <div className="panel-icon panel-icon-reports" aria-hidden="true">▤</div>
            <div>
              <p className="eyebrow">COMPARISON HISTORY</p>
              <h2>Saved drift reports</h2>
            </div>
          </div>
          <span className="report-total">{reports.length} reports</span>
        </div>

        {isLoading ? (
          <p className="empty-copy reports-empty">Loading reports…</p>
        ) : reports.length === 0 ? (
          <p className="empty-copy reports-empty">
            No saved reports yet. Compare two environments to see drift details here.
          </p>
        ) : (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">Comparison</th>
                  <th scope="col">Missing in target</th>
                  <th scope="col">Extra in target</th>
                  <th scope="col">Created</th>
                  <th scope="col"><span className="visually-hidden">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {reports.map((report) => {
                  const missing = Array.isArray(report.missingInTarget) ? report.missingInTarget : []
                  const extra = Array.isArray(report.extraInTarget) ? report.extraInTarget : []

                  return (
                    <tr key={report._id}>
                      <td>
                        <div className="comparison-names">
                          <span>{report.sourceEnv}</span>
                          <span className="comparison-arrow" aria-hidden="true">→</span>
                          <span>{report.targetEnv}</span>
                        </div>
                        <span className="comparison-meta">
                          {missing.length + extra.length === 0
                            ? 'In sync'
                            : `${missing.length + extra.length} differences`}
                        </span>
                      </td>
                      <td>
                        {missing.length === 0 ? (
                          <span className="table-muted">None</span>
                        ) : (
                          <div className="difference-list">
                            {missing.slice(0, 3).map((value, index) => (
                              <span className="difference-chip chip-missing" key={`${index}-${value}`}>
                                {maskEnvironmentVariable(value)}
                              </span>
                            ))}
                            {missing.length > 3 && <span className="difference-more">+{missing.length - 3} more</span>}
                          </div>
                        )}
                      </td>
                      <td>
                        {extra.length === 0 ? (
                          <span className="table-muted">None</span>
                        ) : (
                          <div className="difference-list">
                            {extra.slice(0, 3).map((value, index) => (
                              <span className="difference-chip chip-extra" key={`${index}-${value}`}>
                                {maskEnvironmentVariable(value)}
                              </span>
                            ))}
                            {extra.length > 3 && <span className="difference-more">+{extra.length - 3} more</span>}
                          </div>
                        )}
                      </td>
                      <td className="date-cell">{formatDate(report.createdAt)}</td>
                      <td className="action-cell">
                        <button
                          className="button-delete"
                          type="button"
                          onClick={() => handleDeleteReport(report._id)}
                          disabled={isSubmitting}
                          aria-label={`Delete report comparing ${report.sourceEnv} to ${report.targetEnv}`}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <footer className="footer">
        <span>Parity</span>
        <span>Environment drift, made visible.</span>
      </footer>
    </main>
  )
}

export default App
