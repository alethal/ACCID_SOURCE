import { useState } from 'react'
import reactLogo from './assets/react.svg'
import accidLogo from './assets/accid-ani6.svg'
import viteLogo from '/vite.svg'
import bloobhBg2 from './assets/blooby_blue_10s_pingpong.webp'
import "@fontsource/jetbrains-mono"; // Defaults to weight 400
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
      {/* ACCID Next Steps Burst */}
      <div id="accid-next-steps" style={{
        position: 'fixed',
        top: '20px',
        right: '20px',
        background: '#007bff',
        color: 'white',
        padding: '16px',
        borderRadius: '8px',
        zIndex: 1000,
        maxWidth: '300px'
      }}>
        <h4>🎯 Next Steps</h4>
        <p>1. <a href="http://localhost:5051/project/CURRENT_PROJECT" style={{color: 'white'}}>📦 Build & Deploy</a></p>
        <p>2. <a href="http://localhost:5051/project/CURRENT_PROJECT" style={{color: 'white'}}>🔧 Project Dashboard</a></p>
        <p>3. <button onClick={(e) => e.target.closest('#accid-next-steps').remove()} style={{
          background: 'none',
          border: '1px solid white',
          color: 'white',
          padding: '4px 8px',
          borderRadius: '4px'
        }}>✕ Got it</button></p>
      </div>

      <div>
         <h1><span>A.C.C.I.D. REACT STARTER</span></h1>
         <div className="subtitle">Automated Code Creation, Integration & Deployment</div>
        <div className="logoWrapper">
          <a href="#" className="mask1">
           <img src={bloobhBg2} className="logo accidlogo" alt="ACCID logo" />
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
          <button className="accordion-header mystical-trigger" onClick={() => setIsOpen(!isOpen)}>
            <h3>ACCID allows you to walk through the door to an alternate reality...</h3>
            <span className={`door-icon ${isOpen ? 'open' : ''}`}>🚪</span>
          </button>

          <div className={`accordion-content ${isOpen ? 'active' : ''}`}>
            <div>
              <h2>Use this project & Turn on, Tune in, Build Stuff</h2>
              <p>WORKS BEST WITH:</p>
              <p>Node: 20.17.0 and NPM 10.8.2</p>
              <h3>Standard Vite Workflows (unchanged)</h3>
              <pre><code>cd react-start-build-src</code></pre>
              <pre><code>npm install  # Only needed once!</code></pre>
                              <h4>Make your changes to src/ files</h4>
              <h5>Auto-reloads on every change (serves from src/, not dist/)</h5>
               <pre><code>npm run dev</code></pre>
              <h4>Create /dist folder for production</h4>
              <pre><code>npm run build</code></pre>
                  <p>npm run preview   (Preview production build)</p>
                  <p>npm run test      (Run tests)</p>
                  <p>npm run lint      (Lint code)</p>
             <div className="built-in-preview-wrap">
              <h2>Enhancd A.C.C.I.D Features</h2>
               <h4>View production build w/o a deploy:</h4>
              <pre><code>npm run accid</code></pre>
              <p>&amp;</p>
              <pre><code>npm run build</code></pre>
               <h4>  Link available on{" "}
  <a href="http://localhost:9847/" target="_blank" className="accidLink" rel="noreferrer">
    project dashboard
  </a>.</h4>
             </div>
            </div>
          </div>
        </div>
    </>
  )
}

export default App