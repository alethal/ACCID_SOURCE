// Drunk Compass - Personal Navigator
(function(){
    const compassHTML = `
        <div id="drunk-compass" style="position: fixed; top: 50px; left: 50px; width: 200px; height: 200px; z-index: 999999; perspective: 800px; transition: top 0.8s ease-out, transform 0.3s ease-out;">
            <div style="position: absolute; top: 50%; left: 50%; width: 8px; height: 8px; background: #667eea; border-radius: 50%; transform: translate(-50%, -50%); z-index: 10; box-shadow: 0 0 10px rgba(102, 126, 234, 0.5);"></div>
            <div id="compass-words"></div>
            <div id="compass-message"></div>
        </div>
    `;

    document.body.insertAdjacentHTML('beforeend', compassHTML);

    const compassEl = document.getElementById('drunk-compass');
    const container = document.getElementById('compass-words');
    const messageEl = document.getElementById('compass-message');
    const center = { x: 100, y: 100 };

    async function loadUserCompass() {
        try {
            const config = await fetch('../accid_dropper.json?_=' + Date.now(), { cache: 'no-cache' }).then(r => r.json());

            if (!config.compass?.enabled) {
                compassEl.style.display = 'none';
                return;
            }

            let compassData;
            const userState = config.user?.state || 'guest';

            switch(userState) {
                case 'logged_in':
                    compassData = {
                        message: `Your Galleries 📸`,
                        projects: config.user.galleries || []
                    };
                    break;
                case 'invited':
                    compassData = {
                        message: `Galleries from ${config.user.invitedBy} 🎁`,
                        projects: config.user.sharedGalleries || []
                    };
                    break;
                default:
                    compassData = {
                        message: "Welcome to ACCID! 👋",
                        projects: [
                            {name: "Grid Demo", target: "demo-grid", color: "#667eea"},
                            {name: "Timeline", target: "demo-timeline", color: "#764ba2"},
                            {name: "Location", target: "demo-location", color: "#4CAF50"},
                            {name: "Sign Up", target: "signup", color: "#FF6B6B"}
                        ]
                    };
            }

            if (compassData.message) showWelcomeMessage(compassData.message);

            compassData.projects.forEach((proj, i) => {
                proj.angle = (360 / compassData.projects.length) * i;
                proj.distance = 60 + (i % 3) * 5;
                createOrbitingWord(proj, i);
            });

            startOrbitalMotion();
            makeItFeelAlive();

        } catch (err) {
            console.warn('Compass failed:', err);
        }
    }

    function showWelcomeMessage(message) {
        messageEl.textContent = message;
        messageEl.style.cssText = `position: absolute; top: -35px; left: 50%; transform: translateX(-50%); font-size: 11px; color: #667eea; white-space: nowrap; font-weight: 500; opacity: 0; animation: fadeIn 1s forwards;`;
        if (!document.getElementById('compass-fade')) {
            const style = document.createElement('style');
            style.id = 'compass-fade';
            style.textContent = '@keyframes fadeIn { to { opacity: 1; } }';
            document.head.appendChild(style);
        }
    }

    function createOrbitingWord(proj, index) {
        const word = document.createElement('div');
        word.className = 'compass-word';
        word.textContent = proj.name;
        word.dataset.target = proj.target;
        word.dataset.angle = proj.angle;
        word.dataset.baseDistance = proj.distance;
        word.dataset.phase = index * (Math.PI / 2);
        word.style.cssText = `position: absolute; color: ${proj.color}; font-weight: 600; font-size: 16px; white-space: nowrap; cursor: pointer; transition: font-size 0.3s; transform-style: preserve-3d; user-select: none;`;

        word.addEventListener('click', () => {
            const target = proj.target.startsWith('demo-') ? `../demos/${proj.target.replace('demo-', '')}/` : `../${proj.target}/`;
            window.location.href = target;
        });

        word.addEventListener('mouseenter', () => { word.style.fontSize = '20px'; word.style.fontWeight = '700'; });
        word.addEventListener('mouseleave', () => { word.style.fontSize = '16px'; word.style.fontWeight = '600'; });

        container.appendChild(word);
    }

    function startOrbitalMotion() {
        const words = document.querySelectorAll('.compass-word');
        let time = 0;

        function animate() {
            time += 0.01;
            words.forEach(word => {
                const angle = parseFloat(word.dataset.angle) * (Math.PI / 180) + time;
                const phase = parseFloat(word.dataset.phase);
                const baseDistance = parseFloat(word.dataset.baseDistance);
                const breathe = Math.sin(time * 2 + phase) * 15;
                const distance = baseDistance + breathe;
                const x = center.x + Math.cos(angle) * distance;
                const y = center.y + Math.sin(angle) * distance;
                const z = Math.sin(time * 1.5 + phase) * 40;

                word.style.left = x + 'px';
                word.style.top = y + 'px';
                word.style.transform = `translate(-50%, -50%) translateZ(${z}px)`;

                const scale = 1 + (z / 200);
                const opacity = 0.6 + (z / 100);
                word.style.opacity = Math.max(0.4, Math.min(1, opacity));
                word.style.fontSize = (16 * scale) + 'px';
            });
            requestAnimationFrame(animate);
        }
        animate();
    }

    function makeItFeelAlive() {
        window.addEventListener('scroll', () => {
            const scrollPercent = window.scrollY / (document.body.scrollHeight - window.innerHeight);
            compassEl.style.top = (50 + scrollPercent * 20) + 'px';
        });

        document.addEventListener('mousemove', (e) => {
            const rect = compassEl.getBoundingClientRect();
            const compassX = rect.left + rect.width / 2;
            const compassY = rect.top + rect.height / 2;
            const dx = e.clientX - compassX;
            const dy = e.clientY - compassY;
            const distance = Math.sqrt(dx * dx + dy * dy);

            if (distance < 150) {
                compassEl.style.transform = `translate(${-(dx / distance) * 5}px, ${-(dy / distance) * 5}px)`;
            } else {
                compassEl.style.transform = 'translate(0, 0)';
            }
        });
    }

    loadUserCompass();
})();
