// --- AUDIO ENGINE ---
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function playBeep() {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const oscillator = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();
    
    oscillator.type = 'square';
    oscillator.frequency.setValueAtTime(1000, audioCtx.currentTime); 
    gainNode.gain.setValueAtTime(0.1, audioCtx.currentTime);
    
    oscillator.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    
    oscillator.start();
    oscillator.stop(audioCtx.currentTime + 3);
}

// --- TRANSLATIONS ---
const translations = {
    en: {
        title: "Bharat E-Voting",
        subtitle: "Election Commission of India",
        queue_msg: "Live Queue:",
        voters_waiting: "Waiting",
        auth_header: "Voter Authentication",
        label_epic: "Voter ID Number",
        label_aadhaar: "Aadhaar Number",
        otp_msg: "OTP sent to linked mobile. (Demo: 1234)",
        btn_verify: "Send OTP",
        btn_login: "Unlock EVM",
        step_id: "Identify",
        step_vote: "Vote",
        step_verify: "Verify",
        party_1: "National Progress Party",
        party_2: "United People's Front",
        party_3: "Future India Alliance",
        nota_desc: "None of the Above",
        ec_title: "ELECTION COMMISSION",
        vote_recorded: "VOTE SUCCESSFUL",
        cert_text: "This digital receipt certifies that",
        cert_success: "has successfully exercised their right to vote.",
        contrast: "Contrast"
    },
    hi: {
        title: "भारत ई-वोटिंग",
        subtitle: "भारत निर्वाचन आयोग",
        queue_msg: "कतार की स्थिति:",
        voters_waiting: "प्रतीक्षारत",
        auth_header: "मतदाता पहचान",
        label_epic: "मतदाता पहचान पत्र संख्या",
        label_aadhaar: "आधार संख्या",
        otp_msg: "ओटीपी भेजा गया। (डेमो: 1234)",
        btn_verify: "ओटीपी भेजें",
        btn_login: "ईवीएम अनलॉक करें",
        step_id: "पहचान",
        step_vote: "मतदान",
        step_verify: "सत्यापन",
        party_1: "राष्ट्रीय प्रगति दल",
        party_2: "संयुक्त जन मोर्चा",
        party_3: "भविष्य भारत गठबंधन",
        nota_desc: "इनमें से कोई नहीं",
        ec_title: "भारत निर्वाचन आयोग",
        vote_recorded: "मतदान सफल",
        cert_text: "यह डिजिटल रसीद प्रमाणित करती है कि",
        cert_success: "ने अपने मताधिकार का सफलतापूर्वक प्रयोग किया है।",
        contrast: "कंट्रास्ट"
    }
};

// --- UTILS ---
function setLanguage(lang) {
    document.querySelectorAll('.lang-btn').forEach(btn => btn.classList.remove('active'));
    event.target.classList.add('active');
    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (translations[lang][key]) el.innerText = translations[lang][key];
    });
}

function updateProgress(stepNumber) {
    document.querySelectorAll('.step').forEach((el, index) => {
        if (index + 1 <= stepNumber) el.classList.add('active');
        else el.classList.remove('active');
    });
}

function showToast(msg, type = 'normal') {
    const box = document.getElementById('toast-box');
    const div = document.createElement('div');
    div.className = `toast ${type}`;
    div.innerText = msg;
    box.appendChild(div);
    setTimeout(() => {
        div.style.opacity = '0';
        setTimeout(() => div.remove(), 300);
    }, 3000);
}

// --- QUEUE ---
let queueCount = 142; 
function updateQueue() {
    if(queueCount > 0) queueCount--;
    document.getElementById('queue-count').innerText = queueCount;
}

// --- AUTH ---
function initiateVerification() {
    const voterId = document.getElementById('voter-id').value.trim();
    const aadhaar = document.getElementById('aadhaar').value.trim();
    if (!voterId || aadhaar.length < 12) {
        showToast("Invalid Credentials!", "error");
        return;
    }
    const votedList = JSON.parse(localStorage.getItem('votedList')) || [];
    if (votedList.includes(voterId)) {
        showToast("Access Denied: Already Voted.", "error");
        return;
    }
    document.getElementById('verify-btn').classList.add('hidden');
    document.getElementById('otp-section').classList.remove('hidden');
    document.getElementById('login-btn').classList.remove('hidden');
    showToast("OTP Sent", "success");
}

function validateLogin() {
    const otp = document.getElementById('otp-input').value;
    if (otp === "1234") {
        const voterId = document.getElementById('voter-id').value;
        sessionStorage.setItem('currentVoterId', voterId);
        document.getElementById('registration-form').classList.add('hidden');
        document.getElementById('voting-panel').classList.remove('hidden');
        updateProgress(2);
        document.getElementById('cu-lamp').className = "status-lamp ready";
        document.getElementById('cu-text').innerText = "READY TO VOTE";
        showToast("Booth Unlocked", "success");
    } else {
        showToast("Incorrect OTP", "error");
    }
}

// --- VOTING ---
let isVotingLocked = false;
function castVote(btnElement, partyName, symbol) {
    if (isVotingLocked) return;
    isVotingLocked = true;
    btnElement.classList.add('pressed');
    btnElement.querySelector('.led-indicator').classList.add('on');
    document.getElementById('cu-lamp').className = "status-lamp busy";
    document.getElementById('cu-text').innerText = "RECORDING...";
    playBeep();
    const slip = document.getElementById('paper-slip');
    document.getElementById('vvpat-symbol').innerText = symbol;
    document.getElementById('vvpat-name').innerText = partyName;
    slip.classList.remove('hidden');
    slip.classList.add('animate-slip');
    setTimeout(() => confirmVoteInDb(partyName), 3000); 
}

function confirmVoteInDb(partyName) {
    const voterId = sessionStorage.getItem('currentVoterId');
    let voteCounts = JSON.parse(localStorage.getItem('voteCounts')) || {};
    voteCounts[partyName] = (voteCounts[partyName] || 0) + 1;
    localStorage.setItem('voteCounts', JSON.stringify(voteCounts));
    let votedList = JSON.parse(localStorage.getItem('votedList')) || [];
    votedList.push(voterId);
    localStorage.setItem('votedList', JSON.stringify(votedList));
    updateQueue();
    updateProgress(3);
    document.getElementById('voting-panel').classList.add('hidden');
    document.getElementById('success-msg').classList.remove('hidden');
    document.getElementById('cert-voter-id').innerText = "ID: " + voterId;
    document.getElementById('vote-time').innerText = new Date().toLocaleString();
}

// --- ADMIN SECURITY (HASHING) ---

// 1. This function creates a digital fingerprint (SHA-256 Hash) of the input
async function sha256(message) {
    const msgBuffer = new TextEncoder().encode(message);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

window.addEventListener('load', () => {
    if (localStorage.getItem('highContrast') === 'true') document.body.classList.add('high-contrast');
});
function toggleContrast() {
    const isContrast = document.body.classList.toggle('high-contrast');
    localStorage.setItem('highContrast', isContrast);
}
function toggleAdminPanel() {
    const panel = document.getElementById('admin-overlay');
    panel.classList.toggle('hidden');
    document.getElementById('admin-password').value = ''; 
    document.getElementById('admin-login').classList.remove('hidden');
    document.getElementById('admin-dashboard').classList.add('hidden');
}

// 2. Updated Check Function using Hash
async function checkAdminPassword() {
    const input = document.getElementById('admin-password');
    const enteredPin = input.value;

    // This is the SHA-256 Hash of ""
    const correctHash = "240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9";

    const enteredHash = await sha256(enteredPin);

    if (enteredHash === correctHash) {
        document.getElementById('admin-login').classList.add('hidden');
        document.getElementById('admin-dashboard').classList.remove('hidden');
        loadStats();
        showToast("Admin Dashboard Unlocked", "success");
    } else {
        input.classList.add('error-shake');
        setTimeout(() => input.classList.remove('error-shake'), 400);
        showToast("Access Denied: Invalid PIN", "error"); 
    }
}

function loadStats() {
    const votes = JSON.parse(localStorage.getItem('voteCounts')) || {};
    const chart = document.getElementById('results-chart');
    chart.innerHTML = '';
    let total = 0, max = -1, winner = "No Data";
    for (let p in votes) {
        total += votes[p];
        if (votes[p] > max) { max = votes[p]; winner = p; }
    }
    document.getElementById('total-votes-display').innerText = total;
    document.getElementById('leading-candidate').innerText = total === 0 ? "---" : winner;
    if (total === 0) {
        chart.innerHTML = "<p style='text-align:center; color:#888;'>No votes cast yet.</p>";
        return;
    }
    for (let p in votes) {
        let pct = Math.round((votes[p] / total) * 100);
        chart.innerHTML += `
            <div class="bar-row">
                <div class="bar-label">
                    <span>${p}</span> <span>${votes[p]} (${pct}%)</span>
                </div>
                <div class="progress-bg">
                    <div class="progress-fill" style="width:${pct}%"></div>
                </div>
            </div>`;
    }
}
function resetElection() {
    if(confirm("WARNING: Delete all records?")) { 
        localStorage.clear(); 
        showToast("System Reset Successfully", "success");
        setTimeout(() => location.reload(), 1000);
    }
}