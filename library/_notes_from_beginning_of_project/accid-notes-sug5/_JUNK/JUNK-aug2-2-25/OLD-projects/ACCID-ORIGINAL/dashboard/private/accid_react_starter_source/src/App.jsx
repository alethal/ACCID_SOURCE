import { useState } from 'react'
import reactLogo from './assets/react.svg'
import accidLogo from './assets/accid-ani5.svg'
import viteLogo from '/vite.svg'
import './App.css'

function Accordion({ title, children, icon = "🚪" }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="accordion-item">
      <button
        className="accordion-header"
        onClick={() => setIsOpen(!isOpen)}
      >
        {icon} {title}
        <span className={`door-icon ${isOpen ? 'open' : ''}`}>{icon}</span>
      </button>
      <div className={`accordion-content ${isOpen ? 'active' : ''}`}>
        {children}
      </div>
    </div>
  );
}

function App() {
  const [count, setCount] = useState(0)
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <div>
         <h1><span>ACCID REACT STARTER</span></h1>
        <div>
          <a href="#">
            <img src={accidLogo} className="logo accidlogo" alt="ACCID logo" />
          </a>
        </div>
      </div>

      <h2>Vite + React</h2>
      <a href="https://vite.dev" target="_blank">
        <img src={viteLogo} className="logo" alt="Vite logo" />
      </a>
      <a href="https://react.dev" target="_blank">
        <img src={reactLogo} className="logo react" alt="React logo" />
      </a>

      <div className="card">
        <button onClick={() => setCount((count) => count + 1)}>
          count is {count}
        </button>
        <p>
          Edit <code>src/App.jsx</code> and save to test HMR
        </p>
      </div>

     <div className="accordion">
          <button
            className="accordion-header mystical-trigger"
            onClick={() => setIsOpen(!isOpen)}
          >
            <h3>ACCID allows you to walk through the door to an alternate reality...</h3>
            <span className={`door-icon ${isOpen ? 'open' : ''}`}>🚪</span>
          </button>

          <div className={`accordion-content ${isOpen ? 'active' : ''}`}>
            <div>
              <h2>Grab the source here: ⬇️ <a href="accid_react_starter_source.zip">accid_react_starter_source.zip</a></h2>

              <h3>Configured for:</h3>
              <ul>
                <li>🟢 Node 18.14 Compatible</li>
                <li>⚛️ React 18</li>
                <li>⚡ Vite 5 (fast and stable)</li>
              </ul>
              <h3>User the configurations above & Turn on, Tune in, Build Stuff</h3>
              <pre><code>cd react-start-build-src</code></pre>
              <pre><code>npm install  # Only needed once!</code></pre>
                  <p>Standard Vite workflow (unchanged):</p>
                  <p>npm run dev       # Development server</p>
                  <p>npm run build     # Production build (/flap-dev/ paths)</p>
                  <p>npm run preview   # Preview production build</p>
                  <p>npm run test      # Run tests</p>
                  <p>npm run lint      # Lint code</p>
                  <p>ACCID integration (enhanced):</p>
                  <p>npm run built-in-preview  # Build for preview + copy (/ paths)</p>
                  <p>npm run build-preview     # Just build for preview</p>
                  <p>npm run copy-to-preview   # Just copy existing dist</p>
              <div className="built-in-preview-wrap">
                <h3> Preview your build - without deploying anywhere!</h3>
              <h5>builds and copies to /public/built-in-preview</h5>
              <pre><code> npm run built-in-preview</code></pre>
              <p> - or -</p>
              <pre><code>npm run build && npm run copy-to-preview</code></pre>
              <h5>copies /dist to /public/built-in-preview</h5>
              </div>

              <h4>Make your changes to src/ files</h4>
              <h5>Auto-reloads on every change (serves from src/, not dist/)</h5>
              <pre><code>npm run dev</code></pre>

              <h4>Create /dist folder for production</h4>
              <pre><code>npm run build</code></pre>


              <h4>Make your changes to src/ files</h4>
              <h5>Watch for changes and auto-rebuild</h5>
              <pre><code>npm run build -- --watch</code></pre>

            </div>
          </div>
        </div>
      <p className="read-the-docs">
        Click on the Vite and React logos to learn more
      </p>
    </>
  )
}

export default App