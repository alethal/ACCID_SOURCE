async function quitACCID() {
    if (!confirm('Quit ACCID?\n\nThis will shut down the server and close all projects.')) {
        return;
    }

    try {
        await fetch('/api/system/shutdown', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        });

        document.body.innerHTML = `
            <div style="
                display: flex;
                align-items: center;
                justify-content: center;
                height: 100vh;
                font-family: system-ui;
                flex-direction: column;
                gap: 20px;
            ">
                <h1>👋 ACCID Server Stopped</h1>
                <p>You can close this browser window now.</p>
            </div>
        `;

        setTimeout(() => window.close(), 1000);

    } catch (error) {
        document.body.innerHTML = `
            <div style="
                display: flex;
                align-items: center;
                justify-content: center;
                height: 100vh;
                font-family: system-ui;
                flex-direction: column;
                gap: 20px;
            ">
                <h1>👋 ACCID Server Stopped</h1>
                <p>You can close this browser window now.</p>
            </div>
        `;
    }
}
