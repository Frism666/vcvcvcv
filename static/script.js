document.addEventListener('DOMContentLoaded', () => {
    const copyBox = document.getElementById('copyBox');
    const copyMsg = document.getElementById('copyMsg');
    const verifyForm = document.getElementById('verifyForm');
    const statusLog = document.getElementById('statusLog');
    const sheerIdInput = document.getElementById('sheerIdUrl');

    // Copy to Clipboard Functionality
    copyBox.addEventListener('click', () => {
        const textToCopy = "card.kxblog.top";
        navigator.clipboard.writeText(textToCopy).then(() => {
            copyMsg.style.opacity = '1';
            setTimeout(() => {
                copyMsg.style.opacity = '0';
            }, 2000);
        }).catch(err => {
            console.error('Failed to copy: ', err);
            // Fallback for non-secure contexts
            copyMsg.textContent = "Copy failed (browser restriction)";
            copyMsg.style.opacity = '1';
        });
    });

    // Verification Logic (REAL BACKEND)
    verifyForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        
        const sheerId = sheerIdInput.value.trim();

        if (!sheerId) {
            log("Error: Missing SHEERID URL.", "text-red-500");
            return;
        }

        // Disable inputs
        setInputsDisabled(true);
        
        // Logs
        log("Initiating handshake protocol...", "text-yellow-500");
        await wait(500);
        log("Connecting to verification node (Proxy)...", "text-yellow-500");
        await wait(500);
        log(`Analyzing Target: ${sheerId.substring(0, 30)}...`, "text-gray-500");
        
        try {
            const response = await fetch('/api/check_status', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ url: sheerId })
            });
            
            const result = await response.json();
            
            if (response.ok) {
                if (result.status === 'success') {
                    log(`SUCCESS: ${result.message}`, "text-green-500 font-bold");
                    log(result.details, "text-green-400");
                    alert("VERIFICATION SUCCESS!");
                } else if (result.status === 'pending_docs') {
                    log(`WARNING: ${result.message}`, "text-orange-500 font-bold");
                    log(result.details, "text-orange-400");
                } else {
                    log(`INFO: ${result.message}`, "text-blue-500");
                    log(result.details, "text-blue-400");
                }
            } else {
                log(`FAILURE: Server Error - ${result.message}`, "text-red-500 font-bold");
            }
            
        } catch (error) {
            log(`CRITICAL ERROR: Connection failed - ${error.message}`, "text-red-600 font-bold");
        } finally {
            log("> Session terminated.", "text-gray-500");
            log("> Waiting for input_", "text-gray-400");
            setInputsDisabled(false);
        }
    });

    function log(message, className = "text-gray-400") {
        const p = document.createElement('p');
        p.className = className;
        p.innerText = `> ${message}`;
        
        // Remove the blinking cursor line if it exists
        const oldCursor = statusLog.querySelector('.cursor-blink');
        if (oldCursor) {
            oldCursor.parentElement.remove();
        }

        statusLog.appendChild(p);
        statusLog.scrollTop = statusLog.scrollHeight;
    }

    function setInputsDisabled(state) {
        sheerIdInput.disabled = state;
        verifyForm.querySelector('button').disabled = state;
        
        if (state) {
            verifyForm.querySelector('button').classList.add('opacity-50', 'cursor-not-allowed');
        } else {
            verifyForm.querySelector('button').classList.remove('opacity-50', 'cursor-not-allowed');
        }
    }
    
    function wait(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
});
