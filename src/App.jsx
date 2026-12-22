import ReactMarkdown from 'react-markdown'
import { useState } from 'react'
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
          <a>Maintenance Runs</a>
          <a>Agents</a>
          <a>Activity Logs</a>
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

        <section className="run-card">
          <h2>Start a maintenance run</h2>
          <p>Connect a GitHub repository to inspect and analyze its code.</p>

          <label>Repository URL</label>

          <div className="repo-input">
            <input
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
