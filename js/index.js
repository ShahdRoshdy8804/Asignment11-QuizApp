import { Quiz } from "./quiz.js";

// ============================================
// DOM Elements
// ============================================

const quizOptionsForm = document.getElementById("quizOptions");

const playerNameInput = document.getElementById("playerName");

const categoryInput = document.getElementById("categoryMenu");

const difficultyInput = document.getElementById("difficultyOptions");

const questionsNumberInput = document.getElementById("questionsNumber");

const startQuizBtn = document.getElementById("startQuiz");

const questionsContainer =
    document.getElementById("questionsContainer") ||
    document.querySelector(".questions-container");

// ============================================
// Global Variables
// ============================================

let currentQuiz = null;
let isStarting = false;
let lastQuizOptions = null;
let errorTimeout = null;

// ============================================
// Check Required Elements
// ============================================

if (
    !quizOptionsForm ||
    !playerNameInput ||
    !categoryInput ||
    !difficultyInput ||
    !questionsNumberInput ||
    !startQuizBtn ||
    !questionsContainer
) {
    console.error(
        "QuizMaster Error: One or more required HTML elements were not found."
    );
} else {
    init();
}

// ============================================
// Form Validation
// ============================================

function validateForm() {
    removeFormError();

    const playerName = playerNameInput.value.trim();

    const questionsNumber = Number(
        questionsNumberInput.value
    );

    if (playerName.length > 20) {
        showFormError(
            "Player name must not exceed 20 characters."
        );

        playerNameInput.focus();

        return false;
    }

    if (
        questionsNumberInput.value.trim() === "" ||
        !Number.isInteger(questionsNumber) ||
        questionsNumber < 1 ||
        questionsNumber > 50
    ) {
        showFormError(
            "Please enter a number of questions between 1 and 50."
        );

        questionsNumberInput.focus();

        return false;
    }

    return true;
}

// ============================================
// Show Form Error
// ============================================

function showFormError(message) {
    removeFormError();

    const errorElement = document.createElement("div");

    errorElement.className = "form-error";

    errorElement.textContent = message;

    quizOptionsForm.appendChild(errorElement);

    errorTimeout = setTimeout(() => {
        errorElement.remove();
    }, 4000);
}

// ============================================
// Remove Form Error
// ============================================

function removeFormError() {
    clearTimeout(errorTimeout);

    const existingError = quizOptionsForm.querySelector(
        ".form-error"
    );

    if (existingError) {
        existingError.remove();
    }
}

// ============================================
// Loading Screen
// ============================================

function showLoading() {
    quizOptionsForm.style.display = "none";

    questionsContainer.innerHTML = `
        <div class="loading-overlay">

            <div class="loading-spinner"></div>

            <p class="loading-text">
                Loading Questions...
            </p>

        </div>
    `;
}

// ============================================
// Hide Loading
// ============================================

function hideLoading() {
    questionsContainer.innerHTML = "";
}

// ============================================
// Error Screen
// ============================================

function showError(message) {
    quizOptionsForm.style.display = "none";

    questionsContainer.innerHTML = `
        <div class="game-card error-card">

            <div class="error-icon">
                <i class="fa-solid fa-triangle-exclamation"></i>
            </div>

            <h3 class="error-title">
                Oops! Something went wrong
            </h3>

            <p class="error-message"></p>

            <button class="btn-play retry-btn">
                <i class="fa-solid fa-rotate-right"></i>
                Try Again
            </button>

            <button class="btn-restart back-btn">
                Back to Setup
            </button>

        </div>
    `;

    questionsContainer.querySelector(
        ".error-message"
    ).textContent = message;
}

// ============================================
// Read Custom Select Value
// ============================================

function getSelectValue(hiddenInput, selectId, defaultValue = "") {
    const selectElement = document.getElementById(selectId);

    return (
        hiddenInput?.value ||
        selectElement?.dataset.value ||
        defaultValue
    );
}

// ============================================
// Reset Custom Select
// ============================================

function resetCustomSelect(selectId, hiddenInput, value, label) {
    if (hiddenInput) {
        hiddenInput.value = value;
    }

    const selectElement = document.getElementById(selectId);

    if (!selectElement) return;

    selectElement.dataset.value = value;

    const textElement = selectElement.querySelector(
        ".custom-select-text"
    );

    if (textElement) {
        textElement.textContent = label;
    }

    selectElement.querySelectorAll(
        ".custom-select-option"
    ).forEach(option => {
        option.classList.remove("selected");

        if (option.dataset.value === value) {
            option.classList.add("selected");
        }
    });
}

// ============================================
// Reset Application
// ============================================

function resetToStart() {
    if (currentQuiz?.currentQuestion) {
        currentQuiz.currentQuestion.destroy();
    }

    currentQuiz = null;

    lastQuizOptions = null;

    isStarting = false;

    clearTimeout(errorTimeout);

    quizOptionsForm.reset();

    playerNameInput.value = "";

    questionsNumberInput.value = "10";

    resetCustomSelect(
        "categorySelect",
        categoryInput,
        "",
        "Random Category"
    );

    resetCustomSelect(
        "difficultySelect",
        difficultyInput,
        "easy",
        "Easy Mode"
    );

    removeFormError();

    questionsContainer.innerHTML = "";

    quizOptionsForm.style.display = "";

    startQuizBtn.disabled = false;

    startQuizBtn.innerHTML = `
        <i class="fa-solid fa-play"></i>
        Start Game
    `;
}

// ============================================
// Start Quiz
// ============================================

async function startQuiz(options = null) {
    if (isStarting) return;

    let quizOptions;

    if (options) {
        quizOptions = options;
    } else {
        if (!validateForm()) return;

        quizOptions = {
            playerName: playerNameInput.value.trim() || "Player",

            category: getSelectValue(
                categoryInput,
                "categorySelect",
                ""
            ),

            difficulty: getSelectValue(
                difficultyInput,
                "difficultySelect",
                "easy"
            ),

            questionsNumber: Number(
                questionsNumberInput.value
            )
        };

        lastQuizOptions = quizOptions;
    }

    console.log("Quiz Options:", quizOptions);
    isStarting = true;

    startQuizBtn.disabled = true;

    showLoading();

    try {
        currentQuiz = new Quiz({
            container: questionsContainer,

            playerName: quizOptions.playerName,

            category: quizOptions.category,

            difficulty: quizOptions.difficulty,

            questionsNumber: quizOptions.questionsNumber
        });

        await currentQuiz.fetchQuestions();

        hideLoading();

        currentQuiz.start();

    } catch (error) {
        console.error("Quiz Error:", error);

        showError(
            error.message ||
            "Failed to load questions. Please try again."
        );

    } finally {
        isStarting = false;

        startQuizBtn.disabled = false;
    }
}

// ============================================
// Event Listeners
// ============================================

function addEventListeners() {

    startQuizBtn.addEventListener("click", () => {
        startQuiz();
    });

    questionsNumberInput.addEventListener("keydown", event => {
        if (event.key === "Enter") {
            event.preventDefault();

            startQuiz();
        }
    });

    playerNameInput.addEventListener("input", removeFormError);

    questionsNumberInput.addEventListener("input", removeFormError);

    questionsContainer.addEventListener("click", event => {
        const retryBtn = event.target.closest(".retry-btn");

        const restartBtn = event.target.closest(
            ".btn-restart, .back-btn"
        );

        if (retryBtn && lastQuizOptions) {
            startQuiz(lastQuizOptions);
            return;
        }

        if (restartBtn) {
            resetToStart();
        }
    });
}

// ============================================
// Initialize Application
// ============================================

function init() {
    questionsContainer.innerHTML = "";

    quizOptionsForm.style.display = "";

    startQuizBtn.disabled = false;

    addEventListeners();

    console.log("QuizMaster initialized successfully.");
}