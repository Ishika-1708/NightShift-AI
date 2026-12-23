
import ReactMarkdown from 'react-markdown'
import { useState, useEffect, useCallback } from 'react'
import './App.css'

// Convert GitHub's flat file list into a nested folder structure.
function buildTree(files) {
  const root = { name: 'root', type: 'tree', children: {} }

  files.forEach((file) => {
    const parts = file.path.split('/')
    let current = root

    parts.forEach((part, index) => {
      if (!current.children[part]) {
        current.children[part] = {
          name: part,
          type: index === parts.length - 1 ? file.type : 'tree',
          children: {},
        }
      }

      current = current.children[part]

      if (index === parts.length - 1) {
        current.type = file.type
      }
    })
  })

  return root
}

// Individual expandable folder or file.
function TreeNode({ node, depth = 0 }) {
  const [expanded, setExpanded] = useState(depth === 0)

  const isFolder = node.type === 'tree'
  const children = Object.values(node.children || {})

  return (
    <div>
      <button
        className="tree-item"
        style={{ paddingLeft: `${depth * 20 + 10}px` }}
        onClick={() => isFolder && setExpanded(!expanded)}
        disabled={!isFolder}
      >
        <span>{isFolder ? (expanded ? '📂' : '📁') : '📄'}</span>
        <span>{node.name}</span>
        {isFolder && (
          <span className="tree-arrow">{expanded ? '−' : '+'}</span>
        )}
      </button>

      {isFolder && expanded && children.map((child) => (
        <TreeNode key={child.name} node={child} depth={depth + 1} />
      ))}
    </div>
  )
}

function App() {
  const [repoUrl, setRepoUrl] = useState('')
  const [message, setMessage] = useState('')
  const [repository, setRepository] = useState(null)
  const [fileStructure, setFileStructure] = useState([])
  const [totalItems, setTotalItems] = useState(0)
  const [treeTruncated, setTreeTruncated] = useState(false)

  const [loading, setLoading] = useState(false)
  const [analyzing, setAnalyzing] = useState(false)
  const [analysis, setAnalysis] = useState('')
  const [analysisInfo, setAnalysisInfo] = useState(null)

  // Maintenance dashboard state
  const [maintenance, setMaintenance] = useState({
    running: false,
    run_id: null,
    repo_url: null,
    started_at: null,
    completed_cycles: 0,
    last_result: null,
    last_error: null,
  })

  const [maintenanceLogs, setMaintenanceLogs] = useState([])
  const [maintenanceLoading, setMaintenanceLoading] = useState(false)
  const [intervalSeconds, setIntervalSeconds] = useState(300)
  const [durationSeconds, setDurationSeconds] = useState(21600)
  const [maintenanceMessage, setMaintenanceMessage] = useState('')

  const clearResults = () => {
    setRepository(null)
    setFileStructure([])
    setTotalItems(0)
    setTreeTruncated(false)
    setAnalysis('')
    setAnalysisInfo(null)
  }

  const validateRepoUrl = () => {
    const value = repoUrl.trim()

    if (!/^https:\/\/github\.com\/[^/]+\/[^/]+\/?$/.test(value.replace(/\.git$/, ''))) {
      setMessage('Please enter a valid GitHub repository URL.')
      return false
    }

    return true
  }

  // Inspect a GitHub repository.
  const handleStartRun = async () => {
    if (!validateRepoUrl()) return

    clearResults()

    try {
      setLoading(true)
      setMessage('Inspecting GitHub repository...')

      const response = await fetch('http://127.0.0.1:8000/api/runs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repo_url: repoUrl.trim() }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Repository inspection failed.')
      }

      setRepository(data.repository)
      setFileStructure(data.file_structure || [])
      setTotalItems(data.total_items || 0)
      setTreeTruncated(data.tree_truncated || false)
      setMessage('Repository successfully inspected.')
    } catch (error) {
      setMessage(error.message || 'Could not connect to the backend.')
    } finally {
      setLoading(false)
    }
  }

  // Analyze the repository with Omega.
  const handleAnalyze = async () => {
    if (!validateRepoUrl()) return

    setAnalysis('')
    setAnalysisInfo(null)

    try {
      setAnalyzing(true)
      setMessage('Omega is analyzing your repository. This may take a little while...')

      const response = await fetch('http://127.0.0.1:8000/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ repo_url: repoUrl.trim() }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'AI analysis failed.')
      }

      setRepository(data.repository)
      setAnalysis(data.analysis)
      setAnalysisInfo({
        model: data.model,
        sourceFiles: data.source_files_count,
        commit: data.commit_sha,
      })
      setMessage('AI repository analysis completed successfully.')
    } catch (error) {
      setMessage(error.message || 'Could not complete AI analysis.')
    } finally {
      setAnalyzing(false)
    }
  }

  // Retrieve current maintenance status and logs.
  const refreshMaintenance = useCallback(async () => {
    try {
      const [statusResponse, logsResponse] = await Promise.all([
        fetch('http://127.0.0.1:8000/api/maintenance/status'),
        fetch('http://127.0.0.1:8000/api/maintenance/logs'),
      ])

      if (!statusResponse.ok || !logsResponse.ok) {
        throw new Error('Could not retrieve maintenance information.')
      }

      const statusData = await statusResponse.json()
      const logsData = await logsResponse.json()

      setMaintenance(statusData)
      setMaintenanceLogs(logsData.logs || [])
    } catch (error) {
      console.error('Maintenance refresh failed:', error)
    }
  }, [])

  // Automatically refresh maintenance information every five seconds.
  useEffect(() => {
    refreshMaintenance()

    const timer = setInterval(refreshMaintenance, 5000)

    return () => clearInterval(timer)
  }, [refreshMaintenance])

  // Start an unattended maintenance session.
  const handleStartMaintenance = async () => {
    if (!validateRepoUrl()) return

    try {
      setMaintenanceLoading(true)
      setMaintenanceMessage('Validating repository and starting maintenance...')

      const response = await fetch(
        'http://127.0.0.1:8000/api/maintenance/start',
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            repo_url: repoUrl.trim(),
            interval_seconds: Number(intervalSeconds),
            duration_seconds: Number(durationSeconds),
          }),
        }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Could not start maintenance.')
      }

      setMaintenanceMessage(data.message)
      await refreshMaintenance()
    } catch (error) {
      setMaintenanceMessage(error.message)
    } finally {
      setMaintenanceLoading(false)
    }
  }

  // Stop the active maintenance session.
  const handleStopMaintenance = async () => {
    try {
      setMaintenanceLoading(true)

      const response = await fetch(
        'http://127.0.0.1:8000/api/maintenance/stop',
        { method: 'POST' }
      )

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.detail || 'Could not stop maintenance.')
      }

      setMaintenanceMessage(data.message)
      await refreshMaintenance()
    } catch (error) {
      setMaintenanceMessage(error.message)
    } finally {
      setMaintenanceLoading(false)
    }
  }

  const formatDate = (value) => {
    if (!value) return 'Not available'
    return new Date(value).toLocaleString()
  }

  const folderCount = fileStructure.filter(
    (item) => item.type === 'tree'
  ).length

  const fileCount = fileStructure.filter(
    (item) => item.type === 'blob'
  ).length

  const tree = buildTree(fileStructure)
  const busy = loading || analyzing

  return (
    <div className="app">
      <aside className="sidebar">
        <h2>NightShift<span> AI</span></h2>
        <p className="nav-label">WORKSPACE</p>

        <nav>
          <a className="active">Overview</a>
          <a href="#maintenance">Maintenance Runs</a>
          <a href="#activity">Activity Logs</a>
        </nav>

        <div className="sidebar-bottom">
          Autonomous Engineering
          <small>Overnight maintenance system</small>
        </div>
      </aside>

      <main className="main">
        <header>
          <span>Workspace / Overview</span>
          <span className="status">● System ready</span>
        </header>

        <section className="welcome">
          <p className="eyebrow">AUTONOMOUS ENGINEERING PLATFORM</p>
          <h1>Good evening.</h1>
          <p>
            Let your AI engineering team handle repetitive
            software maintenance while you focus on building.
          </p>
        </section>

        {/* Repository inspection and AI analysis */}
        <section className="run-card">
          <h2>Start a maintenance run</h2>
          <p>Connect a GitHub repository to inspect and analyze its code.</p>

          <label htmlFor="repo-url">Repository URL</label>

          <div className="repo-input">
            <input
              id="repo-url"
              type="url"
              value={repoUrl}
              onChange={(e) => {
                setRepoUrl(e.target.value)
                setMessage('')
                clearResults()
              }}
              placeholder="https://github.com/username/repository"
            />

            <button onClick={handleStartRun} disabled={busy}>
              {loading ? 'Inspecting...' : 'Inspect repository'}
            </button>
          </div>

          <button
            className="analyze-button"
            onClick={handleAnalyze}
            disabled={busy || !repoUrl.trim()}
          >
            {analyzing ? 'Omega is analyzing...' : '✦ Analyze with AI'}
          </button>

          {busy && (
            <div className="analysis-progress">
              <span className="loading-dot" />
              {analyzing
                ? 'Omega is reviewing the supplied source files. Please wait...'
                : 'Retrieving repository information...'}
            </div>
          )}

          {message && !busy && (
            <p className="run-message">{message}</p>
          )}

          {repository && (
            <>
              <div className="repository-result">
                <h3>{repository.name}</h3>
                <p>{repository.description || 'No description available.'}</p>

                <div className="repo-stats">
                  <div>
                    <strong>{repository.language || 'N/A'}</strong>
                    <small>Language</small>
                  </div>

                  <div>
                    <strong>{repository.stars.toLocaleString()}</strong>
                    <small>Stars</small>
                  </div>

                  <div>
                    <strong>{repository.default_branch}</strong>
                    <small>Default branch</small>
                  </div>
                </div>

                <a href={repository.url} target="_blank" rel="noreferrer">
                  View on GitHub ↗
                </a>
              </div>

              {fileStructure.length > 0 && (
                <div className="file-explorer">
                  <div className="explorer-header">
                    <div>
                      <h3>Repository structure</h3>
                      <p>Files and folders discovered in this repository</p>
                    </div>
                    <span>{totalItems} items</span>
                  </div>

                  <div className="file-counts">
                    <span>📁 {folderCount} folders</span>
                    <span>📄 {fileCount} files</span>
                  </div>

                  {treeTruncated && (
                    <p className="tree-warning">
                      GitHub returned a truncated file tree. This is a partial listing.
                    </p>
                  )}

                  <div className="tree-container">
                    {Object.values(tree.children).map((node) => (
                      <TreeNode key={node.name} node={node} />
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* Overnight maintenance dashboard */}
        <section className="maintenance-section" id="maintenance">
          <div className="maintenance-heading">
            <div>
              <p className="eyebrow">AUTONOMOUS OPERATIONS</p>
              <h2>Overnight Maintenance</h2>
              <p>Run repeated AI-powered repository inspections.</p>
            </div>

            <span className={`maintenance-badge ${maintenance.running ? 'running' : 'idle'}`}>
              {maintenance.running ? '● Running' : '● Idle'}
            </span>
          </div>

          <div className="maintenance-config">
            <div>
              <label htmlFor="analysis-interval">Analysis interval</label>
              <select
                id="analysis-interval"
                value={intervalSeconds}
                onChange={(e) => setIntervalSeconds(Number(e.target.value))}
                disabled={maintenance.running}
              >
                <option value={30}>30 seconds (testing)</option>
                <option value={60}>1 minute</option>
                <option value={300}>5 minutes</option>
                <option value={600}>10 minutes</option>
                <option value={1800}>30 minutes</option>
              </select>
            </div>

            <div>
              <label htmlFor="session-duration">Session duration</label>
              <select
                id="session-duration"
                value={durationSeconds}
                onChange={(e) => setDurationSeconds(Number(e.target.value))}
                disabled={maintenance.running}
              >
                <option value={60}>1 minute (testing)</option>
                <option value={300}>5 minutes (testing)</option>
                <option value={3600}>1 hour</option>
                <option value={10800}>3 hours</option>
                <option value={21600}>6 hours</option>
              </select>
            </div>
          </div>

          <div className="maintenance-actions">
            <button
              onClick={handleStartMaintenance}
              disabled={maintenance.running || maintenanceLoading || !repoUrl.trim()}
            >
              {maintenanceLoading ? 'Please wait...' : 'Start unattended run'}
            </button>

            <button
              className="stop-button"
              onClick={handleStopMaintenance}
              disabled={!maintenance.running || maintenanceLoading}
            >
              Stop session
            </button>
          </div>

          {maintenanceMessage && (
            <p className="maintenance-message">{maintenanceMessage}</p>
          )}

          <div className="maintenance-stats">
            <div>
              <strong>{maintenance.completed_cycles}</strong>
              <small>Completed cycles</small>
            </div>

            <div>
              <strong>{maintenance.running ? 'Active' : 'Inactive'}</strong>
              <small>Session status</small>
            </div>

            <div>
              <strong>{maintenance.run_id ? maintenance.run_id.slice(0, 8) : '—'}</strong>
              <small>Run ID</small>
            </div>
          </div>

          <div className="maintenance-details">
            <p><strong>Repository:</strong> {maintenance.repo_url || 'No active repository'}</p>
            <p><strong>Started:</strong> {formatDate(maintenance.started_at)}</p>
          </div>

          {maintenance.last_error && (
            <div className="maintenance-error">
              <strong>Latest error</strong>
              <p>{maintenance.last_error}</p>
            </div>
          )}

          {maintenance.last_result && (
            <div className="maintenance-result">
              <h3>Latest maintenance result</h3>
              <p>
                {typeof maintenance.last_result === 'string'
                  ? maintenance.last_result
                  : maintenance.last_result.analysis ||
                    JSON.stringify(maintenance.last_result, null, 2)}
              </p>
            </div>
          )}

          <div className="maintenance-logs" id="activity">
            <div className="explorer-header">
              <div>
                <h3>Activity logs</h3>
                <p>Latest recorded maintenance events</p>
              </div>
              <span>{maintenanceLogs.length} events</span>
            </div>

            {maintenanceLogs.length === 0 ? (
              <p>No maintenance events recorded yet.</p>
            ) : (
              [...maintenanceLogs].reverse().map((log, index) => (
                <div className="log-entry" key={`${log.run_id}-${log.timestamp}-${index}`}>
                  <div>
                    <strong>{log.event?.replaceAll('_', ' ')}</strong>
                    <small>{formatDate(log.timestamp)}</small>
                  </div>

                  <span>
                    {log.cycle ? `Cycle ${log.cycle}` : log.error || log.run_id?.slice(0, 8) || ''}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>

        {/* Omega AI analysis report */}
        {analysis && (
          <section className="analysis-section">
            <div className="analysis-heading">
              <div>
                <p className="eyebrow">OMEGA AGENT REPORT</p>
                <h2>Repository Analysis</h2>
              </div>
              <span className="analysis-status">● Completed</span>
            </div>

            <div className="analysis-metadata">
              <div>
                <strong>{analysisInfo.sourceFiles}</strong>
                <small>Source files analyzed</small>
              </div>

              <div>
                <strong>{analysisInfo.model}</strong>
                <small>AI model</small>
              </div>

              <div>
                <strong>{analysisInfo.commit.slice(0, 7)}</strong>
                <small>Commit analyzed</small>
              </div>
            </div>

            <div className="analysis-report">
              <ReactMarkdown>{analysis}</ReactMarkdown>
            </div>
          </section>
        )}

        <section className="activity">
          <h2>Agent activity</h2>
          {analysis ? (
            <>
              <p>Omega completed a repository analysis.</p>
              <p>{analysisInfo.sourceFiles} source files were supplied for review.</p>
            </>
          ) : (
            <>
              <p>No completed AI analysis yet.</p>
              <p>Your agent activity will appear here once an analysis finishes.</p>
            </>
          )}
        </section>
      </main>
    </div>
  )
}

export default App
