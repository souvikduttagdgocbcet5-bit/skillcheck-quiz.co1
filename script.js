const API_BASE_URL = "https://skillcheck-quiz-co1.onrender.com";
const FALLBACK_QUESTIONS = [
    {
        id: 1,
        subject: "Computer",
        question: "Which data structure uses LIFO (Last In, First Out)?",
        options: ["Queue", "Stack", "Linked List", "Binary Tree"],
        correctIndex: 1
    },
    {
        id: 2,
        subject: "Computer",
        question: "What is the time complexity of Binary Search on a sorted array?",
        options: ["O(n)", "O(n log n)", "O(log n)", "O(1)"],
        correctIndex: 2
    },
    {
        id: 3,
        subject: "Computer",
        question: "Which keyword is used to prevent method overriding in Java?",
        options: ["static", "abstract", "final", "const"],
        correctIndex: 2
    },
    {
        id: 4,
        subject: "Computer",
        question: "Which HTTP method is typically used to submit form data to a server?",
        options: ["GET", "POST", "DELETE", "HEAD"],
        correctIndex: 1
    },
    {
        id: 5,
        subject: "Computer",
        question: "In SQL, which clause is used to filter grouped records?",
        options: ["WHERE", "ORDER BY", "GROUP BY", "HAVING"],
        correctIndex: 3
    },
    {
        id: 6,
        subject: "Computer",
        question: "Which protocol resolves an IP address to a MAC address on a local network?",
        options: ["DNS", "ARP", "DHCP", "FTP"],
        correctIndex: 1
    },
    {
        id: 7,
        subject: "Computer",
        question: "Which sorting algorithm guarantees a worst-case time complexity of O(n log n)?",
        options: ["Bubble Sort", "Insertion Sort", "Merge Sort", "Selection Sort"],
        correctIndex: 2
    },
    {
        id: 8,
        subject: "Computer",
        question: "In OOP, what is the ability of a single method or interface to behave differently based on context?",
        options: ["Encapsulation", "Polymorphism", "Abstraction", "Serialization"],
        correctIndex: 1
    },
    {
        id: 9,
        subject: "Computer",
        question: "Which memory type is volatile and loses its stored data when power is turned off?",
        options: ["ROM", "SSD", "RAM", "Flash Drive"],
        correctIndex: 2
    },
    {
        id: 10,
        subject: "Computer",
        question: "Which layer of the OSI model is responsible for logical addressing and routing?",
        options: ["Data Link Layer", "Network Layer", "Transport Layer", "Session Layer"],
        correctIndex: 1
    }
];

let questions = [];
let currentIndex = 0;
let userAnswers = [];
let studentName = "";
let timerInterval;
let secondsRemaining = 180; // 3 minutes for 10 questions

const startScreen = document.getElementById("start-screen");
const quizScreen = document.getElementById("quiz-screen");
const resultScreen = document.getElementById("result-screen");
const timerBadge = document.getElementById("timer-badge");
const timeLeftSpan = document.getElementById("time-left");

// Sync start screen question count (10 MCQs) & timer (03:00) on load
(function syncStartScreenInfo() {
    const totalCount = FALLBACK_QUESTIONS.length;
    const totalTileVal = document.querySelector(".bento-stats .bento-tile .tile-value");
    if (totalTileVal) {
        totalTileVal.innerHTML = `${String(totalCount).padStart(2, "0")} <span class="tile-unit">MCQs</span>`;
    }
    const timeTileVal = document.querySelectorAll(".bento-stats .bento-tile .tile-value")[2];
    if (timeTileVal) {
        timeTileVal.textContent = "03:00";
    }
    timeLeftSpan.textContent = "03:00";
})();

// Start Assessment
document.getElementById("start-btn").addEventListener("click", async () => {
    const nameInput = document.getElementById("student-name").value.trim();
    if (!nameInput) {
        alert("Please enter your full name before launching the assessment.");
        return;
    }
    studentName = nameInput;

    try {
        const res = await fetch(`${API_BASE_URL}/api/questions`)
        if (!res.ok) throw new Error("Failed to fetch questions");
        const serverQuestions = await res.json();
        questions = serverQuestions.map((q, idx) => ({
            ...q,
            subject: q.subject || FALLBACK_QUESTIONS[idx]?.subject || "Computer",
            correctIndex: FALLBACK_QUESTIONS[idx]?.correctIndex ?? 0
        }));
    } catch (err) {
        questions = FALLBACK_QUESTIONS.map(q => ({ ...q }));
    }

    userAnswers = new Array(questions.length).fill(-1);
    currentIndex = 0;

    document.getElementById("student-display").textContent = studentName;
    const initials = studentName
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map(part => part[0].toUpperCase())
        .join("");
    document.getElementById("candidate-avatar").textContent = initials || "ST";

    startScreen.classList.add("hidden");
    quizScreen.classList.remove("hidden");
    timerBadge.classList.remove("hidden");

    renderQuestion();
    startTimer();
});

// Render Active Question & Sidebar Palette
function renderQuestion() {
    const q = questions[currentIndex];
    const total = questions.length;
    const pct = Math.round(((currentIndex + 1) / total) * 100);
    const subjectName = (q.subject || "Computer").toUpperCase();

    document.getElementById("question-counter").textContent =
        `${subjectName} • QUESTION ${String(currentIndex + 1).padStart(2, "0")} OF ${String(total).padStart(2, "0")}`;
    document.getElementById("progress-percent").textContent = `${pct}% Complete`;
    document.getElementById("progress-fill").style.width = `${pct}%`;
    document.getElementById("question-text").textContent = q.question;

    const optionsContainer = document.getElementById("options-container");
    optionsContainer.innerHTML = "";

    const letters = ["A", "B", "C", "D"];
    q.options.forEach((optText, idx) => {
        const btn = document.createElement("button");
        btn.className = "option-btn";
        if (userAnswers[currentIndex] === idx) {
            btn.classList.add("selected");
        }

        btn.innerHTML = `
            <span class="option-letter">${letters[idx]}</span>
            <span>${optText}</span>
        `;

        btn.addEventListener("click", () => {
            userAnswers[currentIndex] = idx;
            renderQuestion();
        });

        optionsContainer.appendChild(btn);
    });

    renderPalette();

    document.getElementById("prev-btn").disabled = currentIndex === 0;
    if (currentIndex === total - 1) {
        document.getElementById("next-btn").classList.add("hidden");
        document.getElementById("submit-btn").classList.remove("hidden");
    } else {
        document.getElementById("next-btn").classList.remove("hidden");
        document.getElementById("submit-btn").classList.add("hidden");
    }
}

function renderPalette() {
    const palette = document.getElementById("question-palette");
    palette.innerHTML = "";

    const answeredTotal = userAnswers.filter(ans => ans !== -1).length;
    document.getElementById("answered-count").textContent = `${answeredTotal}/${questions.length} Answered`;

    questions.forEach((q, idx) => {
        const btn = document.createElement("button");
        btn.className = "pal-btn";
        btn.textContent = idx + 1;
        btn.title = `${q.subject || "Computer"} - Q${idx + 1}`;

        if (idx === currentIndex) {
            btn.classList.add("current");
        } else if (userAnswers[idx] !== -1) {
            btn.classList.add("answered");
        }

        btn.addEventListener("click", () => {
            currentIndex = idx;
            renderQuestion();
        });

        palette.appendChild(btn);
    });
}

// Navigation Buttons
document.getElementById("prev-btn").addEventListener("click", () => {
    if (currentIndex > 0) {
        currentIndex--;
        renderQuestion();
    }
});

document.getElementById("next-btn").addEventListener("click", () => {
    if (currentIndex < questions.length - 1) {
        currentIndex++;
        renderQuestion();
    }
});

document.getElementById("submit-btn").addEventListener("click", submitQuiz);

// Countdown Timer (3 Minutes)
function startTimer() {
    clearInterval(timerInterval);
    secondsRemaining = 180;
    updateTimerDisplay();
    timerInterval = setInterval(() => {
        secondsRemaining--;
        updateTimerDisplay();
        if (secondsRemaining <= 0) {
            clearInterval(timerInterval);
            alert("Time is up! Submitting your assessment automatically.");
            submitQuiz();
        }
    }, 1000);
}

function updateTimerDisplay() {
    const mins = String(Math.floor(secondsRemaining / 60)).padStart(2, "0");
    const secs = String(secondsRemaining % 60).padStart(2, "0");
    timeLeftSpan.textContent = `${mins}:${secs}`;
}

// Submit Answers to Java Backend
async function submitQuiz() {
    clearInterval(timerInterval);
    timerBadge.classList.add("hidden");

    const payload = {
        studentName: studentName,
        answers: userAnswers
    };

    try {
        const res = await fetch((`${API_BASE_URL}/api/submit`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        if (!res.ok) throw new Error("Submission failed");
        const result = await res.json();
        showResults(result);
    } catch (err) {
        alert("Failed to submit quiz to Java server. Make sure QuizServer is running on port 8080!");
    }
}

// Display Executive Scorecard
function showResults(result) {
    quizScreen.classList.add("hidden");
    resultScreen.classList.remove("hidden");

    const statusBadge = document.getElementById("status-badge");
    const passFailText = document.getElementById("pass-fail-text");
    const gaugeRing = document.getElementById("gauge-ring");

    if (result.passed) {
        statusBadge.textContent = "PASSED • CERTIFIED";
        statusBadge.className = "verdict-pill pass";
        document.getElementById("result-greeting").textContent = `Well done, ${result.studentName}!`;
        passFailText.textContent = "Passed";
        passFailText.style.color = "#10b981";
        gaugeRing.style.stroke = "#10b981";
    } else {
        statusBadge.textContent = "NEEDS IMPROVEMENT";
        statusBadge.className = "verdict-pill fail";
        document.getElementById("result-greeting").textContent = `Keep practicing, ${result.studentName}!`;
        passFailText.textContent = "Failed";
        passFailText.style.color = "#f43f5e";
        gaugeRing.style.stroke = "#f43f5e";
    }

    document.getElementById("score-percentage").textContent = `${result.percentage}%`;
    document.getElementById("score-fraction").textContent = `${result.score} / ${result.total}`;

    const circumference = 364.4;
    const offset = circumference - (result.percentage / 100) * circumference;
    requestAnimationFrame(() => {
        gaugeRing.style.strokeDashoffset = offset;
    });

    const reviewContainer = document.getElementById("review-container");
    reviewContainer.innerHTML = "";

    result.details.forEach((item, index) => {
        const div = document.createElement("div");
        div.className = `review-item ${item.isCorrect ? "correct" : "wrong"}`;
        div.innerHTML = `
            <div class="review-q"><span class="subject-tag">[Computer]</span> ${index + 1}. ${item.question}</div>
            <div class="review-ans">
                <span>Your Answer: <strong>${item.userAnswer}</strong></span>
                <span>${item.isCorrect ? "✅ Correct" : `❌ Correct Answer: <strong>${item.correctAnswer}</strong>`}</span>
            </div>
        `;
        reviewContainer.appendChild(div);
    });
}

// Retake Assessment
document.getElementById("restart-btn").addEventListener("click", () => {
    document.getElementById("gauge-ring").style.strokeDashoffset = 364.4;
    resultScreen.classList.add("hidden");
    startScreen.classList.remove("hidden");
    timerBadge.classList.remove("hidden");
    timeLeftSpan.textContent = "03:00";
});
