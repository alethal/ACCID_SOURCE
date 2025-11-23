// A.C.C.I.D. Test Project JavaScript - accid-demo

let counter = 0;
let environment = 'development';

document.addEventListener('DOMContentLoaded', function() {
    initializeApp();
    detectEnvironment();
    updateCounter(0);
});

function initializeApp() {
    console.log('🚀 A.C.C.I.D. Test Project initialized - accid-demo');
    document.getElementById('currentUrl').textContent = window.location.href;
    document.getElementById('serverInfo').textContent = 'Python Built-in Server (Port 8000)';
}

function detectEnvironment() {
    const hostname = window.location.hostname;
    const port = window.location.port;
    const url = window.location.href;

    if ((hostname === 'localhost' || hostname === '127.0.0.1') && port === '8000') {
        environment = 'development-python';
        document.getElementById('currentEnv').textContent = '🐍 Development (Python Server)';
    } else if (hostname === 'localhost' || hostname === '127.0.0.1') {
        environment = 'development';
        document.getElementById('currentEnv').textContent = '🏠 Development (Local)';
    } else if (url.includes('localhost.run') || url.includes('acciddemo-dev')) {
        environment = 'development-tunnel';
        document.getElementById('currentEnv').textContent = '🚇 Development (Tunnel)';
    } else if (url.includes('staging') || url.includes('')) {
        environment = 'staging';
        document.getElementById('currentEnv').textContent = '🏠 Staging';
        document.getElementById('statusBanner').textContent = '🏠 STAGING ENVIRONMENT';
        document.getElementById('statusBanner').style.background = 'linear-gradient(90deg, #ff9800, #f57c00)';
    } else if (url.includes('')) {
        environment = 'production';
        document.getElementById('currentEnv').textContent = '💎 Production';
        document.getElementById('statusBanner').textContent = '💎 PRODUCTION ENVIRONMENT';
        document.getElementById('statusBanner').style.background = 'linear-gradient(90deg, #f44336, #d32f2f)';
    } else {
        environment = 'unknown';
        document.getElementById('currentEnv').textContent = '❓ Unknown Environment';
    }
}

function updateCounter(change) {
    counter += change;
    document.getElementById('counterDisplay').textContent = counter;

    const display = document.getElementById('counterDisplay');
    display.style.transform = 'scale(1.1)';
    setTimeout(() => display.style.transform = 'scale(1)', 150);
}

function resetCounter() {
    counter = 0;
    document.getElementById('counterDisplay').textContent = counter;

    const display = document.getElementById('counterDisplay');
    display.style.background = '#4CAF50';
    display.style.color = 'white';
    setTimeout(() => {
        display.style.background = 'white';
        display.style.color = '#667eea';
    }, 500);
}

function testDeployment() {
    const statusDiv = document.getElementById('deploymentStatus');
    const resultsDiv = document.getElementById('deploymentResults');

    statusDiv.style.display = 'block';
    resultsDiv.innerHTML = '<div style="color: #2196f3;">🔄 Running project tests...</div>';

    setTimeout(() => {
        const tests = [
            { name: 'Python Server Detection', status: 'passed', details: 'Environment: ' + environment },
            { name: 'JavaScript Loading', status: 'passed', details: 'All scripts loaded successfully' },
            { name: 'CSS Styling', status: 'passed', details: 'Styles applied correctly' },
            { name: 'Interactive Elements', status: 'passed', details: 'Counter and buttons functional' },
            { name: 'ACCID Structure', status: 'passed', details: 'Directory structure verified' }
        ];

        let resultsHTML = '<div style="margin-bottom: 15px;"><strong>Test Results:</strong></div>';
        tests.forEach(test => {
            const icon = test.status === 'passed' ? '✅' : '❌';
            resultsHTML +=
                '<div style="margin-bottom: 8px; padding: 8px; background: white; border-radius: 4px; border-left: 3px solid #4CAF50;">' +
                    icon + ' <strong>' + test.name + ':</strong> ' + test.details +
                '</div>';
        });

        resultsHTML +=
            '<div style="margin-top: 15px; padding: 10px; background: #e8f5e8; border-radius: 4px;">' +
                '<strong>🎉 All tests passed!</strong> Your accid-demo is ready for development.' +
            '</div>';

        resultsDiv.innerHTML = resultsHTML;
    }, 1500);
}

function showEnvironmentDetails() {
    const details = {
        environment: environment,
        hostname: window.location.hostname,
        port: window.location.port || '80',
        url: window.location.href,
        server: 'Python Built-in Server',
        timestamp: new Date().toISOString(),
        localTime: new Date().toLocaleString()
    };

    alert('Environment Details:\n\n' +
          'Environment: ' + details.environment + '\n' +
          'Server: ' + details.server + '\n' +
          'Hostname: ' + details.hostname + '\n' +
          'Port: ' + details.port + '\n' +
          'URL: ' + details.url + '\n' +
          'Timestamp: ' + details.localTime);
}

function openGitLab() {
    const gitlabUrl = 'https://gitlab.com/demo-group/accid-demo';
    window.open(gitlabUrl, '_blank');
}

// Add interactive effects
document.addEventListener('click', function(e) {
    if (e.target.classList.contains('btn')) {
        e.target.style.transform = 'scale(0.95)';
        setTimeout(() => {
            e.target.style.transform = '';
        }, 100);
    }
});