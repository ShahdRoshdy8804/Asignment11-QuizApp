import { Question } from "./question.js";

export class Quiz {
    constructor(options = {}) {
        this.container = options.container;

        this.playerName = options.playerName || "Player";

        this.category = options.category || "";
        this.difficulty = options.difficulty || "easy";

        this.questionsNumber = options.questionsNumber || 10;

        this.questions = [];

        this.currentQuestionIndex = 0;

        this.score = 0;

        this.currentQuestion = null;

        this.nextQuestionTimeout = null;

        this.highScoresKey = "quizMasterHighScores";
    }

    buildApiUrl() {
    const url = new URL("https://opentdb.com/api.php");

    url.searchParams.set("amount", this.questionsNumber);

    url.searchParams.set("difficulty", this.difficulty);

    if (this.category) {
        url.searchParams.set("category", this.category);
    }

    console.log("API URL:", url.toString());

    return url.toString();
}

    async fetchQuestions() {
        const response = await fetch(this.buildApiUrl());

        if (!response.ok) {
            throw new Error(
                "Unable to connect to the server. Please try again."
            );
        }

        const data = await response.json();

        if (data.response_code !== 0) {
            const errors = {
                1: "Not enough questions found for these settings.",
                2: "Invalid API parameters.",
                3: "Session token not found.",
                4: "No more questions available.",
                5: "Too many requests. Please wait a few seconds."
            };

            throw new Error(
                errors[data.response_code] ||
                "Unable to load questions."
            );
        }

        if (!data.results || data.results.length === 0) {
            throw new Error("No questions were found.");
        }

        this.questions = data.results;

        return this.questions;
    }

    start() {
        this.currentQuestionIndex = 0;
        this.score = 0;

        this.displayQuestion();
    }

    displayQuestion() {
        if (this.currentQuestionIndex >= this.questions.length) {
            this.endQuiz();
            return;
        }

        if (this.currentQuestion) {
            this.currentQuestion.destroy();
        }

        const questionData =
            this.questions[this.currentQuestionIndex];

        this.currentQuestion = new Question(
            this.container,
            questionData,
            {
                questionNumber: this.currentQuestionIndex + 1,

                totalQuestions: this.questions.length,

                score: this.score,

                onAnswer: (isCorrect) => {
                    this.handleAnswer(isCorrect);
                },

                onTimeUp: () => {
                    this.moveToNextQuestion();
                }
            }
        );

        this.currentQuestion.render();
    }

    handleAnswer(isCorrect) {
        if (isCorrect) {
            this.score++;
        }

        const scoreElement = this.container.querySelector(
            ".score-item-value"
        );

        if (scoreElement) {
            scoreElement.textContent = this.score;
        }

        this.moveToNextQuestion();
    }

    moveToNextQuestion() {
        clearTimeout(this.nextQuestionTimeout);

        this.nextQuestionTimeout = setTimeout(() => {
            this.currentQuestionIndex++;

            this.displayQuestion();
        }, 1500);
    }

    getPercentage() {
        return Math.round(
            (this.score / this.questions.length) * 100
        );
    }

    getHighScores() {
        try {
            return JSON.parse(
                localStorage.getItem(this.highScoresKey)
            ) || [];
        } catch {
            return [];
        }
    }

    saveHighScore() {
        const highScores = this.getHighScores();

        highScores.push({
            name: this.playerName,
            score: this.score,
            total: this.questions.length,
            percentage: this.getPercentage(),
            date: new Date().toLocaleDateString()
        });

        highScores.sort((a, b) => {
            if (b.score !== a.score) {
                return b.score - a.score;
            }

            return b.percentage - a.percentage;
        });

        localStorage.setItem(
            this.highScoresKey,
            JSON.stringify(highScores.slice(0, 10))
        );
    }

    escapeHTML(value) {
        return String(value).replace(/[&<>"']/g, character => {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            };

            return entities[character];
        });
    }

    displayLeaderboard() {
        const highScores = this.getHighScores();

        if (highScores.length === 0) {
            return `
                <p class="empty-leaderboard">
                    No scores yet.
                </p>
            `;
        }

        return highScores.map((item, index) => `
            <div class="leaderboard-item">

                <span class="leaderboard-rank">
                    ${index + 1}
                </span>

                <span class="leaderboard-name">
                    ${this.escapeHTML(item.name)}
                </span>

                <span class="leaderboard-score">
                    ${item.score}/${item.total}
                </span>

            </div>
        `).join("");
    }

    endQuiz() {
        if (this.currentQuestion) {
            this.currentQuestion.destroy();
            this.currentQuestion = null;
        }

        clearTimeout(this.nextQuestionTimeout);

        this.saveHighScore();

        const percentage = this.getPercentage();

        let resultMessage = "Keep Practicing!";

        if (percentage >= 80) {
            resultMessage = "Excellent Work!";
        } else if (percentage >= 60) {
            resultMessage = "Good Job!";
        }

        this.container.innerHTML = `
            <div class="game-card results-card">

                <div class="results-icon">
                    <i class="fa-solid fa-trophy"></i>
                </div>

                <h2 class="results-title">
                    Quiz Completed!
                </h2>

                <p class="results-message">
                    ${resultMessage}
                </p>

                <p class="results-player">
                    Well done, ${this.escapeHTML(this.playerName)}!
                </p>

                <div class="results-score">
                    <span class="score-number">
                        ${this.score}
                    </span>

                    <span class="score-total">
                        / ${this.questions.length}
                    </span>
                </div>

                <p class="results-percentage">
                    ${percentage}%
                </p>

                <div class="leaderboard">

                    <h3>Leaderboard</h3>

                    ${this.displayLeaderboard()}

                </div>

                <button class="btn-play btn-restart">
                    <i class="fa-solid fa-rotate-right"></i>
                    Play Again
                </button>

            </div>
        `;
    }
}