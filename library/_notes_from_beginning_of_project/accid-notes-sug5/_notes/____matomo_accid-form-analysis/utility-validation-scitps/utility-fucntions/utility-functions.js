



<script>




    function selectPROJECT_TYPE(type) {
        // map types to panel IDs
        const panels = {
            standard: document.getElementById('standardFields'),
            react: document.getElementById('reactFields'),
        };

        document.querySelector(`[data-type="${type}"]`).classList.add('selected');

        setFieldValue('PROJECT_TYPE', type);

        // activate the one you want, deactivate the other
        for (const [key, el] of Object.entries(panels)) {
            if (!el) continue;
            el.classList.toggle('is-active', key === type);
        }

        // optional: also toggle your `.selected` style on the buttons
        document
            .querySelectorAll('.project-type')
            .forEach(btn => {
                btn.classList.toggle(
                    'selected',
                    btn.getAttribute('data-type') === type
                );
            });
    }

    </script>


<script>


    // ===== HELPER FUNCTIONS =====
    function showSetupInstructions(config) {
        const setupInstructions = document.getElementById('setupInstructions');
        if (setupInstructions) {
            setupInstructions.innerHTML = `
            <div class="command-box">
                <div class="command-title">Run this command in your terminal from the /ACCID root directory.</div>
                <div class="command-line">
                    <code>chmod +x dashboard/private/setup_accid_script.sh && bash dashboard/private/setup_accid_script.sh</code>
                </div>
                 <button onclick="copyToClipboard('chmod +x dashboard/private/setup_accid_script.sh && bash dashboard/private/setup_accid_script.sh')" class="copy-btn">Copy</button>
            </div>
        `;
            setupInstructions.style.display = 'block';
            setupInstructions.scrollIntoView({ behavior: 'smooth' });
        }
    }

    function copyToClipboard(text) {
        navigator.clipboard.writeText(text).then(() => {
            alert('Command copied to clipboard!');
        }).catch(err => {
            console.error('Failed to copy: ', err);
        });
    }

    function showInstructions() {
        const instructionsDiv = document.getElementById('instructions');
        if (instructionsDiv) {
            instructionsDiv.style.display = 'block';
            const button = document.querySelector('.macos-button');
            if (button) {
                button.innerHTML = '✨ HIDE INSTRUCTIONS ✨';
                button.onclick = closeInstructions;
            }
        }
    }

    function closeInstructions() {
        const instructionsDiv = document.getElementById('instructions');
        if (instructionsDiv) {
            instructionsDiv.style.display = 'none';
            const button = document.querySelector('.macos-button');
            if (button) {
                button.innerHTML = '<span> MACOS USERS:</span> You have 1 extra step to ensure success!';
                button.onclick = showInstructions;
            }
        }
    }



    function showInstructionsBtm() {
        const instructionsDiv = document.getElementById('instructionsBtm');
        if (instructionsDiv) {
            instructionsDiv.style.display = 'block';
            const button = document.querySelector('.macos-button-bottom');
            if (button) {
                button.innerHTML = '✨ HIDE INSTRUCTIONS ✨';
                button.onclick = closeInstructionsBtm;
            }
        }
    }

    function closeInstructionsBtm() {
        const instructionsDiv = document.getElementById('instructionsBtm');
        if (instructionsDiv) {
            instructionsDiv.style.display = 'none';
            const button = document.querySelector('.macos-button-bottom');
            if (button) {
                button.innerHTML = '<span> MACOS USERS:</span> You have 1 extra step to ensure success!';
                button.onclick = showInstructionsBtm;
            }
        }
    }


            function hideSSHTestEntry() {
                const SSHTestEntry = document.getElementById('ssh-testing-entry');
                if (SSHTestEntry) {
                    SSHTestEntry.style.display = 'block';
                    const button = document.querySelector('.macos-button');
                    if (button) {
                        button.innerHTML = '<span> MACOS USERS:</span> You have 1 extra step to ensure success!';
                        button.onclick = showInstructions;
                    }
                }
            }



        function showSSHLiveEntry() {
            const SSHLiveEntryDiv = document.getElementById('ssh-live-entry');
            if (SSHLiveEntryDiv) {
                SSHLiveEntryDiv.style.display = 'block';
                const button = document.querySelector('.macos-button');
                if (button) {
                    button.innerHTML = '<span> MACOS USERS:</span> You have 1 extra step to ensure success!';
                    button.onclick = showInstructions;
                }
            }
        }




</script>



























